import json
R=json.load(open('named.json')); S=json.load(open('segs.json'))
def hexc(f): return '#%02x%02x%02x'%tuple(round(v*255) for v in f)
C={'KTM1':(0.091,0.276,0.555),'KTM2':(0.757,0.124,0.198),'AG':(0.905,0.455,0.143),'SP':(0.475,0.14,0.185),'KJ':(0.863,0.118,0.212),'KE':(0.579,0.213,0.557),'KT':(0.003,0.647,0.71),'MR':(0.497,0.741,0.257),'KG':(0.0,0.475,0.251),'SKY':(0.47,0.443,0.178),'SA':(0.22,0.703,0.895),'PY':(0.998,0.808,0.008),'BRT':(0.061,0.278,0.205)}
META=[('KTM1','1','KTM Batu Caves – Pulau Sebang','KTM Komuter',True,4.0),
('KTM2','2','KTM Tanjung Malim – Pelabuhan Klang','KTM Komuter',True,4.0),
('AG','3','LRT Ampang Line','LRT',False,2.2),
('SP','4','LRT Sri Petaling Line','LRT',True,2.2),
('KJ','5','LRT Kelana Jaya Line','LRT',True,2.2),
('KE','6','ERL KLIA Ekspres','ERL',True,None),
('KT','7','ERL KLIA Transit','ERL',True,None),
('MR','8','KL Monorail Line','Monorail',False,2.0),
('KG','9','MRT Kajang Line','MRT',True,2.4),
('SKY','10','KTM Skypark Link','KTM',True,None),
('SA','11','LRT Shah Alam Line','LRT',True,2.3),
('PY','12','MRT Putrajaya Line','MRT',True,2.4),
('BRT','B1','BRT Sunway Line','BRT',True,2.5)]
SEGT={'KE':[28,3],'KT':[8,13,6,9,3],'SKY':[18,10]}  # minutes per hop after orientation
lines=[]
for k,no,name,kind,rev,mps in META:
    st=[[n,round(x,1),round(y,1)] for n,(x,y) in R[k]]
    sg=S[k]
    if rev:
        st=st[::-1]; sg=[p[::-1] for p in sg[::-1]]
    t=SEGT.get(k) or [mps]*(len(st)-1)
    assert len(t)==len(st)-1,(k,len(t),len(st))
    lines.append(dict(id=k,no=no,name=name,kind=kind,color=hexc(C[k]),st=st,seg=sg,t=t))
for l in lines: print(l['id'],l['st'][0][0],'->',l['st'][-1][0])
LINKS=[['Kuala Lumpur','Pasar Seni'],['Bank Negara','Bandaraya'],['Putra','PWTC'],['Sultan Ismail','Medan Tuanku'],['Dang Wangi','Bukit Nanas'],['Kepong Sentral','Sri Damansara Timur'],['Setia Jaya','Sunway-Setia Jaya'],['Muzium Negara','KL Sentral']]
open('data.js','w').write('const LINES='+json.dumps(lines,separators=(',',':'))+';\nconst LINKS='+json.dumps(LINKS)+';\n')
