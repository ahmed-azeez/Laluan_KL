from PIL import Image, ImageDraw
for n in (192,512):
    S=n*4; im=Image.new('RGB',(S,S),'#2a3890'); d=ImageDraw.Draw(im)
    d.ellipse((S*0.55,-S*0.45,S*1.45,S*0.45),fill='#dc1e36')
    w=int(S*0.07)
    cols=['#e7742d','#dc1e36','#007940','#fece02']
    d.line([(S*0.2,S*0.32),(S*0.2,S*0.62),(S*0.38,S*0.8),(S*0.8,S*0.8)],fill='#fece02',width=w,joint='curve')
    d.line([(S*0.38,S*0.22),(S*0.38,S*0.5),(S*0.55,S*0.66),(S*0.8,S*0.66)],fill='#ffffff',width=w,joint='curve')
    d.line([(S*0.58,S*0.36),(S*0.8,S*0.36)],fill='#7fbd41',width=w)
    for x,y in [(S*0.38,S*0.5),(S*0.38,S*0.8),(S*0.8,S*0.66)]:
        r=S*0.06; d.ellipse((x-r,y-r,x+r,y+r),fill='#fff',outline='#2e2e2e',width=int(S*0.018))
    im.resize((n,n),Image.LANCZOS).save(f'app/icon-{n}.png')
