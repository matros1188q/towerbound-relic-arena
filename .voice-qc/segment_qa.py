"""Independent final-encoding QA: exact complete scene by decoded contiguous source boundaries.
Never infer text from source metadata. Every audible clause must be independently ASR-verified
from the actual final MP3, with silence checked between clauses and no omitted audio.
"""
import numpy as np
def validate(decoded,original_parts,gap,canonical,expected_parts,qa,match):
    assert len(original_parts)==len(expected_parts)>0
    assert match(canonical,' '.join(expected_parts))
    n=sum(len(x) for x in original_parts)+(len(original_parts)-1)*gap
    if abs(len(decoded)-n)>1152:
        print('SEGMENT QA HELD length',len(decoded),n,flush=True);return None,None,None
    facts=[];pos=0;heard=[]
    for i,(part,expected) in enumerate(zip(original_parts,expected_parts)):
        end=pos+len(part)
        # Exact decode coverage incl any encoder padding at the tail.
        hi=len(decoded) if i==len(original_parts)-1 else end
        region=decoded[pos:hi]
        if len(region)<len(part)-1152:return None,None,None
        # Boundary signal must remain correctly aligned and essentially same.
        common=min(len(region),len(part));a=region[:common];b=part[:common]
        corr=float(np.dot(a,b)/(np.linalg.norm(a)*np.linalg.norm(b)+1e-10))
        if corr<.92:
            print('SEGMENT QA HELD waveform',i,corr,flush=True);return None,None,None
        model,got=qa(region,expected)
        if model is None or not match(expected,got):
            print('SEGMENT QA HELD decoded clause',i,repr(expected),repr(got),flush=True);return None,None,None
        heard.append(got);facts.append({'start_sample':pos,'end_sample':hi,'model':model,'asr':got,'expected':expected,'waveform_correlation':round(corr,4)})
        if i<len(original_parts)-1:
            silence=decoded[end:end+gap]
            if len(silence)!=gap or np.sqrt(np.mean(silence[480:-480]**2))>.006:
                print('SEGMENT QA HELD gap',i,flush=True);return None,None,None
        pos=end+gap
    transcript=' '.join(heard)
    if not match(canonical,transcript):return None,None,None
    return 'independent-decoded-mp3-contiguous-clause-asr',transcript,facts
