import json, numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import dijkstra, connected_components
D=json.load(open('draw.json'))
L={'KTM1':(0.091,0.276,0.555),'KTM2':(0.757,0.124,0.198),'AG':(0.905,0.455,0.143),'SP':(0.475,0.14,0.185),'KJ':(0.863,0.118,0.212),'KE':(0.579,0.213,0.557),'KT':(0.003,0.647,0.71),'MR':(0.497,0.741,0.257),'KG':(0.0,0.475,0.251),'SKY':(0.47,0.443,0.178),'SA':(0.22,0.703,0.895),'PY':(0.998,0.808,0.008),'BRT':(0.061,0.278,0.205)}
def near(f,c,t=0.02): return f and all(abs(a-b)<t for a,b in zip(f,c))
S=4
out={}
for k,c in L.items():
    mk=[]
    for d in D:
        x0,y0,x1,y1=d['rect']; w,h=x1-x0,y1-y0
        if d['kinds']=='cccc' and abs(w-h)<0.5 and 7<w<10 and near(d['fill'],c,0.012):
            mk.append(((x0+x1)/2,(y0+y1)/2))
    # dedupe
    u=[]
    for m in mk:
        if all(abs(m[0]-q[0])+abs(m[1]-q[1])>2 for q in u): u.append(m)
    mk=u
    P=np.load(f'sk_{k}.npy'); n=len(P)
    idx={(x,y):i for i,(x,y) in enumerate(P)}
    r=[];cc=[];w=[]
    for i,(x,y) in enumerate(P):
        for dx in(-1,0,1):
            for dy in (-1,0,1):
                if (dx or dy) and (x+dx,y+dy) in idx:
                    r.append(i);cc.append(idx[(x+dx,y+dy)]);w.append((dx*dx+dy*dy)**.5)
    G=coo_matrix((w,(r,cc)),shape=(n,n)).tocsr()
    ncomp,lab=connected_components(G)
    deg=np.diff(G.indptr)
    ends=np.nonzero(deg==1)[0]
    # farthest end pair via two dijkstra
    d0=dijkstra(G,indices=[ends[0]])[0]; d0[np.isinf(d0)]=-1
    a=ends[np.argmax(d0[ends])]
    da=dijkstra(G,indices=[a])[0]
    snaps=[]
    for m in mk:
        j=np.argmin(((P/S-np.array(m))**2).sum(1)); snaps.append((da[j],m,j))
    snaps.sort()
    print(k,'markers',len(mk),'comps',ncomp,'start',P[a]/S)
    for t,m,j in snaps: print('   %.0f,%.0f  d=%.0f'%(m[0],m[1],t/S))
    out[k]=[[round(m[0],2),round(m[1],2)] for t,m,j in snaps]
json.dump(out,open('markers.json','w'))
