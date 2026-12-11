"""Assemble the static site in web/ from tools/src and the extracted map data."""
import os, shutil
H = os.path.dirname(os.path.abspath(__file__))
src, pipe, out = os.path.join(H, 'src'), os.path.join(H, 'pipeline'), os.path.join(H, '..', 'web')
r = lambda *p: open(os.path.join(*p), encoding='utf-8').read()
t = r(src, 'template.html')
t = t.replace('/*CSS*/', r(src, 'style.css')).replace('/*BASE*/', r(pipe, 'base_paths.txt'))
t = t.replace('/*DATA*/', r(pipe, 'data.js') + '\nconst GEO=' + r(pipe, 'geo.json').strip() + ';').replace('/*JS*/', r(src, 'app.js'))
os.makedirs(out, exist_ok=True)
open(os.path.join(out, 'index.html'), 'w', encoding='utf-8').write(t)
for f in ['sw.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png']:
    shutil.copy(os.path.join(src, f), os.path.join(out, f))
print('web/index.html', len(t), 'bytes')
