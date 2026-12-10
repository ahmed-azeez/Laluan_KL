"""Generate Android launcher icons and splash screens for the Capacitor app."""
import glob, os
from PIL import Image, ImageDraw
RES = os.path.join(os.path.dirname(__file__), '..', '..', 'android', 'app', 'src', 'main', 'res')

def art(n, inset=0.0):
    S = n * 4; im = Image.new('RGBA', (S, S), '#2a3890'); d = ImageDraw.Draw(im)
    o = S * inset; k = S - 2 * o
    P = lambda x, y: (o + x * k, o + y * k)
    d.ellipse((*P(0.55, -0.45), *P(1.45, 0.45)), fill='#dc1e36')
    w = int(k * 0.07)
    d.line([P(0.2, 0.32), P(0.2, 0.62), P(0.38, 0.8), P(0.8, 0.8)], fill='#fece02', width=w, joint='curve')
    d.line([P(0.38, 0.22), P(0.38, 0.5), P(0.55, 0.66), P(0.8, 0.66)], fill='#ffffff', width=w, joint='curve')
    d.line([P(0.58, 0.36), P(0.8, 0.36)], fill='#7fbd41', width=w)
    for x, y in [(0.38, 0.5), (0.38, 0.8), (0.8, 0.66)]:
        cx, cy = P(x, y); r = k * 0.06
        d.ellipse((cx - r, cy - r, cx + r, cy + r), fill='#fff', outline='#2e2e2e', width=int(k * 0.018))
    return im.resize((n, n), Image.LANCZOS)

for f in glob.glob(os.path.join(RES, 'mipmap-*', '*.png')):
    n = Image.open(f).size[0]
    if f.endswith('ic_launcher_foreground.png'):
        art(n, inset=0.17).save(f)            # keep artwork inside the adaptive-icon safe zone
    elif f.endswith('ic_launcher_round.png'):
        im = art(n); m = Image.new('L', (n * 4, n * 4), 0); ImageDraw.Draw(m).ellipse((0, 0, n * 4, n * 4), fill=255)
        im.putalpha(m.resize((n, n), Image.LANCZOS)); im.save(f)
    else:
        art(n).save(f)
for f in glob.glob(os.path.join(RES, 'drawable*', 'splash.png')):
    w, h = Image.open(f).size
    im = Image.new('RGB', (w, h), '#ffffff'); s = int(min(w, h) * 0.28)
    ic = art(s); m = Image.new('L', (s, s), 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, s - 1, s - 1), radius=s // 5, fill=255)
    im.paste(ic, ((w - s) // 2, (h - s) // 2), m); im.save(f)
print('icons done')
