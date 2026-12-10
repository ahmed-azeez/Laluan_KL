import json, numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import dijkstra
R=json.load(open('named.json'))
S=4
def rdp(pts,eps):
    if len(pts)<3: return pts
    a,b=np.array(pts[0]),np.array(pts[-1]); ab=b-a; L=np.hypot(*ab)
    dmax=0;idx=0
    for i in range(1,len(pts)-1):
        p=np.array(pts[i])
        d=abs(ab[0]*(p-a)[1]-ab[1]*(p-a)[0])/L if L>0 else np.hypot(*(p-a))
        if d>dmax: dmax,idx=d,i
    if dmax>eps: return rdp(pts[:idx+1],eps)[:-1]+rdp(pts[idx:],eps)
    return [pts[0],pts[-1]]
segs={}
for k,lst in R.items():
    P=np.load(f'sk_{k}.npy'); n=len(P)
    idx={(x,y):i for i,(x,y) in enumerate(P)}
    r=[];cc=[];w=[]
    for i,(x,y) in enumerate(P):
        for dx in(-1,0,1):
            for dy in (-1,0,1):
                if (dx or dy) and (x+dx,y+dy) in idx:
                    r.append(i);cc.append(idx[(x+dx,y+dy)]);w.append((dx*dx+dy*dy)**.5)
    G=coo_matrix((w,(r,cc)),shape=(n,n)).tocsr()
    sn=[int(np.argmin(((P/S-np.array(m))**2).sum(1))) for _,m in lst]
    out=[]
    for a,b,(na,ma),(nb,mb) in zip(sn,sn[1:],lst,lst[1:]):
        dist,pred=dijkstra(G,indices=[a],return_predecessors=True)
        path=[b]
        while path[-1]!=a and path[-1]>=0: path.append(pred[0][path[-1]])
        path=path[::-1]
        pts=[tuple(P[i]/S) for i in path]
        pts=rdp(pts,0.35)
        pts=[tuple(ma)]+pts[1:-1]+[tuple(mb)]
        out.append([[round(x,1),round(y,1)] for x,y in pts])
        if dist[0][b]/S>700: print('long',k,na,nb,dist[0][b]/S)
    segs[k]=out
json.dump(segs,open('segs.json','w'))
print(sum(len(p) for v in segs.values() for p in v))
