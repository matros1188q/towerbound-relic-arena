import json,sys,pathlib,subprocess,re
root=pathlib.Path('.');orig=json.load(open('corpus.json'));r=json.load(open('results/redesign/verified.json'))
extra=pathlib.Path('results/redesign-extra/verified.json');r+=json.load(open(extra)) if extra.exists() else []
roles={'duelist-female-a':('duelist','female'),'duelist-female-b':('duelist','female'),'elemental-female-a':('elemental','female'),'elemental-female-c':('elemental','female'),'destroyer-male-b':('destroyer','male'),'destroyer-male-c':('destroyer','male')}
choices=sys.argv[1:];assert 0<len(choices)<=3 and len(set(roles[id] for id in choices))==len(choices)
rows=[];refs={};reference_canon=[]
phrases={
('duelist','base'):['Готов сыграть в мою игру?','Готов сыграть… в мою игру?'],
('duelist','dual_swords'):['Следи за клинками. Или хотя бы за одним.','Следи за клинками… Или хотя бы за одним!'],
('duelist','sword_shield'):['Я парирую удар — и отвечу красиво.','Я пари́рую удар… и отвечу красиво!'],
('duelist','rapier'):['Какая честь! Позволь мне первый выпад.','Какая честь… Позволь мне первый выпад!'],
('elemental','base'):['Сама природа откликается на мой голос.','Сама природа… откликается на мой голос.'],
('elemental','darkness'):['Ночь укроет меня своим плащом.','Ночь укро́ет меня… своим плащом.'],
('elemental','water'):['Вода знает путь даже сквозь камень.','Вода знает путь — да́же сквозь камень.'],
('elemental','earth'):['Я подниму горы — из глубин земли.','Я подниму го́ры из глубин земли.'],
('destroyer','base'):['Кто осмелится встать на моём пути?','Кто осме́лится... встать на моём пути?'],
('destroyer','fists'):['Сталь не нужна. Моих кулаков достаточно.','Сталь не нужна! Моих кулако́в достаточно.'],
('destroyer','greatsword'):['Один взмах моего меча… расколит камень.','Один взмах моего меча раско́лет камень.','Один взмах моего меча расколет камень.'],
('destroyer','wand_shield'):['Руны на щите выдержат любой удар.','Ру́ны на щите выдержат — любой удар.']}
for i,id in enumerate(choices):
 cl,g=roles[id];a=next(x for x in r if x['id']==id);ref='redesign:'+id;refs[ref]={'file':f'redesign-{id}.mp3','text':a['text'],'sha256':a['sha256'],'class':cl,'gender':g}
 for x in orig['rows']:
  if (x['class'],x['gender'])!=(cl,g):continue
  if x['text']==a['text']:
   reference_canon.append({'canonicalId':x['id'],'candidateId':id,'source':a['branch'],'sha256':a['sha256'],'text':a['text']});continue
  for j,tts in enumerate(phrases[cl,x['branch']]):
   z=dict(x,id=x['id']+f':{id}:take-{j+1}',canonicalId=x['id'],ref=ref,shard=i,tts_text=tts,tempo=1.0,variant=id);z.pop('eventId',None);rows.append(z)
D=pathlib.Path('redesign-picked');D.mkdir(exist_ok=True);(D/'corpus.json').write_text(json.dumps({'refs':refs,'rows':rows,'referenceCanon':reference_canon},ensure_ascii=False,indent=2));assert len(reference_canon)==len(choices)
p=pathlib.Path('revision-acting/render.py').read_text().replace('0<=shard<4',f'0<=shard<{len(choices)}').replace('==32 and len(refs)==4',f'=={len(rows)} and len(refs)=={len(choices)}').replace('seed=5197913','seed=5199981').replace('temperature=.76 if attempt==0 else .64','temperature=.74 if attempt==0 else .65').replace('user-approved synthetic Qwen reference','original synthetic Qwen design reference, audition only');(D/'render.py').write_text(p)
# Unique isolated source + results branches when different choices are made later.
suffix='-'.join(choices);branch=f'hero-selection-picked-{suffix}'
for n in ['setup.sh','publish.sh','voice-role-production.yml']:
 p=pathlib.Path('revision-acting',n).read_text().replace('hero-selection-acting',branch).replace('shard: [0, 1, 2, 3]',f'shard: {list(range(len(choices)))}').replace('max-parallel: 4',f'max-parallel: {len(choices)}').replace('natural acting and pauses','provisional new actor voice specialist auditions');(D/n).write_text(p)
print(branch)
