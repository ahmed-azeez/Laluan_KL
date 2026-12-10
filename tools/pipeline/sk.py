import json, numpy as np
from PIL import Image, ImageDraw
from skimage.morphology import skeletonize
D={d['i']:d for d in json.load(open('draw.json'))}
TR={'KTM1':199,'KTM2':198,'AG':1053,'SP':952,'KJ':957,'KE':945,'KT':917,'MR':958,'KG':75,'SKY':200,'SA':[76,1749],'PY':2705,'BRT':107}
S=4
def flat(segs):
    polys=[];cur=[]
    for s in segs:
        if s[0]=='M':
            if len(cur)>2: polys.append(cur)
            cur=[tuple(s[1])]
        elif s[0]=='L': cur.append(tuple(s[1]))
        elif s[0]=='C':
            p0=np.array(cur[-1]);c1,c2,p3=map(np.array,s[1:])
            for t in np.linspace(0,1,12)[1:]:
                q=(1-t)**3*p0+3*(1-t)**2*t*c1+3*(1-t)*t*t*c2+t**3*p3; cur.append(tuple(q))
        elif s[0]=='Z': pass
    if len(cur)>2: polys.append(cur)
    return polys
W,H=1191,1701
res={}
for k,ids in TR.items():
    ids=ids if isinstance(ids,list) else [ids]
    im=Image.new('L',(W*S,H*S),0); d=ImageDraw.Draw(im)
    for i in ids:
        for poly in flat(D[i]['segs']):
            d.polygon([(x*S,y*S) for x,y in poly],fill=255)
    a=np.array(im)>0
    sk=skeletonize(a)
    ys,xs=np.nonzero(sk)
    # stroke width estimate
    print(k,a.sum()/max(1,sk.sum())/S, len(xs))
    np.save(f'sk_{k}.npy',np.stack([xs,ys],1))
