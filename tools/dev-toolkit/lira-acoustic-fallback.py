import json,glob,pathlib,subprocess,numpy as np
from sklearn.preprocessing import StandardScaler
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score,balanced_accuracy_score,classification_report
import argparse
parser=argparse.ArgumentParser();parser.add_argument('--root',default='.');parser.add_argument('--out',required=True);args=parser.parse_args()
r=pathlib.Path(args.root);v={};manifest={}
TRAIN=['chat-05ea62b4e18e5d442736', 'chat-6e40cc55834e417f9b0d', 'chat-95daa234bd3defd94364', 'chat-a282261aba6b359aa887', 'chat-d2afb6c11e363cd5c7f3', 'cursed_chest_offer', 'lira_branch_shaman_dark_gods', 'lira_chapter_170_pen', 'portal_offer']
HOLDOUT=['chat-033c4bbbef0db59b9609', 'chat-8836d0d7598f23fae90b', 'chat-bc608f73b57ad2e2f3a9', 'lira_bond_135_choice', 'lowhp', 'route_portal_destroyed', 'route_portal_protect', 'route_treasure_path']
for f in r.glob('assets/voice/lira/visemes-*.json'):v.update(json.load(open(f)))
for f in ['lira-voice-manifest.js','lira-chat-voice-manifest.js']:
 s=(r/f).read_text();manifest.update(json.loads(s[s.index('{'):s.rindex('}')+1])['lines'])
freq=[250,500,750,1000,1250,1500,1750,2000,2500,3000,3500];N=320;w=.5-.5*np.cos(2*np.pi*np.arange(N)/(N-1));cs=np.cos(2*np.pi*np.array(freq)[:,None]*np.arange(N)/8000);sn=np.sin(2*np.pi*np.array(freq)[:,None]*np.arange(N)/8000)
features=[];labels=[];groups=[];base=[]
for id,entry in v.items():
 if id not in TRAIN+HOLDOUT:continue
 p=r/'assets/voice/lira'/manifest[id]['file']
 if not p.exists():raise FileNotFoundError(p)
 a=np.frombuffer(subprocess.check_output(['ffmpeg','-v','error','-i',str(p),'-f','f32le','-ac','1','-ar','8000','-']),dtype='<f4');cues=entry[1]
 for k,(t,label) in enumerate(cues):
  end=cues[k+1][0] if k+1<len(cues) else entry[2]
  if end-t<3:continue
  off=int((t+end)*40);off=max(160,min(len(a)-160,off));x=a[off-160:off+160];
  if len(x)!=N:continue
  rms=np.sqrt(np.mean(x*x));level=np.clip((rms-.011)/(rms+.065)*1.24,0,1);z=(np.diff(np.signbit(x))!=0).mean();xx=x*w;P=(cs@xx)**2+(sn@xx)**2;feat=[float(level),float(z)]+np.log((P+1e-5)/(P.sum()+1e-4)).tolist();features.append(feat);labels.append(label);groups.append(id);base.append('D' if level>.64 else 'C' if level>.32 else 'B' if level>.08 else 'X')
X=np.array(features);Y=np.array(labels);G=np.array(groups);B=np.array(base);ids=sorted(set(G));test=set(HOLDOUT);tr=~np.isin(G,list(test));te=~tr
print('clips',len(ids),'train',len(set(G[tr])),len(Y[tr]),'holdout',len(set(G[te])),len(Y[te]));print('baseline',accuracy_score(Y[te],B[te]),balanced_accuracy_score(Y[te],B[te]))
sc=StandardScaler().fit(X[tr]);clf=LogisticRegression(max_iter=500,C=.6,class_weight='balanced').fit(sc.transform(X[tr]),Y[tr]);pred=clf.predict(sc.transform(X[te]));print('model',accuracy_score(Y[te],pred),balanced_accuracy_score(Y[te],pred));print(classification_report(Y[te],pred,zero_division=0));print('baseline report',classification_report(Y[te],B[te],zero_division=0));json.dump({'freq':freq,'mean':sc.mean_.tolist(),'scale':sc.scale_.tolist(),'classes':clf.classes_.tolist(),'coef':clf.coef_.tolist(),'intercept':clf.intercept_.tolist(),'training':sorted(set(G[tr])),'holdout':sorted(set(G[te]))},open(args.out,'w'))
