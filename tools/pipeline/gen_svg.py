import json
D=json.load(open('draw.json'))
TR={199:'KTM1',198:'KTM2',1053:'AG',952:'SP',957:'KJ',945:'KE',917:'KT',958:'MR',75:'KG',200:'SKY',76:'SA',1749:'SA',2705:'PY',107:'BRT'}
def hexc(f): return '#%02x%02x%02x'%tuple(round(v*255) for v in f)
def fmt(v): 
    s=('%.1f'%v).rstrip('0').rstrip('.'); return s if s!='-0' else '0'
def P(p): return fmt(p[0])+' '+fmt(p[1])
out=[];skipped=0
X0,Y0,X1,Y1=15,225,1180,1465
for d in D:
    x0,y0,x1,y1=d['rect']
    if y1>Y1 or y0<Y0: skipped+=1; continue
    if (x1-x0)>1000: skipped+=1; continue
    parts=[]
    for s in d['segs']:
        if s[0]=='M': parts.append('M'+P(s[1]))
        elif s[0]=='L': parts.append('L'+P(s[1]))
        elif s[0]=='C': parts.append('C'+P(s[1])+' '+P(s[2])+' '+P(s[3]))
        elif s[0]=='Z': parts.append('Z')
    dd=''.join(parts)
    attrs=f' fill="{hexc(d["fill"])}"'
    if d['eo']: attrs+=' fill-rule="evenodd"'
    if d['i'] in TR: attrs+=f' class="trk" data-l="{TR[d["i"]]}"'
    out.append(f'<path{attrs} d="{dd}"/>')
print('skipped',skipped,len(out))
svg=f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{X0} {Y0} {X1-X0} {Y1-Y0}"><rect x="{X0}" y="{Y0}" width="{X1-X0}" height="{Y1-Y0}" fill="#fff"/>'+''.join(out)+'</svg>'
open('base.svg','w').write(svg)
open('base_paths.txt','w').write(''.join(out))
print(len(svg))
