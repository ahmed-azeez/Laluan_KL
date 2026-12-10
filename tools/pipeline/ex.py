import pymupdf as fitz, sys, json, collections
doc=fitz.open(sys.argv[1]); p=doc[0]
dr=p.get_drawings()
Y0,Y1=215,1470
out=[]
for i,d in enumerate(dr):
    r=d['rect']
    if r.y1<Y0 or r.y0>Y1: continue
    segs=[]
    cur=None
    def P(pt): return (round(pt.x,2),round(pt.y,2))
    for it in d['items']:
        k=it[0]
        if k=='l':
            a,b=P(it[1]),P(it[2])
            if cur!=a: segs.append(['M',a])
            segs.append(['L',b]); cur=b
        elif k=='c':
            a,c1,c2,b=P(it[1]),P(it[2]),P(it[3]),P(it[4])
            if cur!=a: segs.append(['M',a])
            segs.append(['C',c1,c2,b]); cur=b
        elif k=='re':
            rr=it[1]; pts=[(rr.x0,rr.y0),(rr.x1,rr.y0),(rr.x1,rr.y1),(rr.x0,rr.y1)]
            pts=[(round(x,2),round(y,2)) for x,y in pts]
            segs.append(['M',pts[0]]);[segs.append(['L',q]) for q in pts[1:]];segs.append(['Z']);cur=None
        elif k=='qu':
            q=it[1]; pts=[P(q.ul),P(q.ur),P(q.lr),P(q.ll)]
            segs.append(['M',pts[0]]);[segs.append(['L',x]) for x in pts[1:]];segs.append(['Z']);cur=None
    out.append(dict(i=i,type=d['type'],fill=d.get('fill'),color=d.get('color'),width=d.get('width'),eo=d.get('even_odd'),rect=[r.x0,r.y0,r.x1,r.y1],segs=segs,nitems=len(d['items']),kinds=''.join(it[0][0] for it in d['items']),fo=d.get('fill_opacity'),cap=d.get('lineCap'),join=d.get('lineJoin'),closePath=d.get('closePath')))
json.dump(out,open('draw.json','w'))
print(len(out))
imgs=p.get_images(); print('images',len(imgs))
for b in p.get_image_info(): print(b['bbox'])
