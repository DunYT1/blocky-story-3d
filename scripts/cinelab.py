"""Cinematic test lab: render the camera / look demonstrations in engine/cinelab.js.

  python cinelab.py <lab_dir> [suites|all] [--clips] [--fps 60] [--quality standard] [--no-qc]

Copies the engine into <lab_dir>/web (every run, so the lab always tests the current engine), then per suite:
  sheets/<suite>.jpg   contact sheet (1 frame per shot; 3 per shot for moving suites: start / middle / end)
  clips/<suite>.mp4    with --clips: the suite rendered at --fps and blended to 30 fps (motion blur from the blend)
  qc/<suite>.json      the QC scan (framing, safe zones, collisions, composition warnings)
Suites: sizes angles moves lenses focus track shake compose dialogue light color post direct. Browser tests: node cinetest.mjs <lab_dir>.
"""
import json, os, re, shutil, subprocess, sys
from pathlib import Path
HERE = Path(__file__).resolve().parent; ENGINE = HERE.parent / 'engine'; PY = sys.executable
ALL = 'refine sizes angles moves lenses focus track shake compose dialogue light color post direct'.split()
MOVING = {'moves', 'track', 'shake', 'focus', 'lenses'}
a = sys.argv[1:]
if not a: sys.exit(__doc__)
lab = Path(a[0]).resolve(); suites = ALL if len(a) < 2 or a[1].startswith('--') or a[1] == 'all' else a[1].split(',')
opt = lambda k, d: a[a.index(k) + 1] if k in a else d
fps = int(opt('--fps', 60)); quality = opt('--quality', 'standard')
web = lab / 'web'; shutil.copytree(ENGINE, web, dirs_exist_ok=True)
cfg = {'name': 'cinelab', 'format': 'short', 'captionsOn': False, 'quality': quality, 'safeZone': 'shorts', 'out_fps': 30, 'workers': 3}
for p in (lab / 'config.json', web / 'config.json'): p.write_text(json.dumps(cfg, indent=1))
for d in ('sheets', 'clips', 'qc', 'stills'): (lab / d).mkdir(exist_ok=True)

def node(script, *args, page):
    r = subprocess.run(['node', str(HERE / script), str(lab), *map(str, args)], capture_output=True, text=True, env={**os.environ, 'PAGE': page})
    if r.returncode: print(r.stdout[-3000:], r.stderr[-3000:]); sys.exit(f'{script} failed ({page})')
    return r.stdout
report = {}
for s in suites:
    page = f'index.html?story=cinelab.js&suite={s}' + ('&safe=1' if s == 'compose' else '')
    shots = json.loads(re.search(r'shots (\[.*\])', node('render.mjs', 'stills', '0', lab / 'stills' / '_probe', page=page)).group(1))
    ts = []
    for a0, b0, *_ in shots: ts += [a0 + (b0 - a0) * k for k in ((.08, .5, .92) if s in MOVING else (.5,))]
    out = lab / 'stills' / s; shutil.rmtree(out, ignore_errors=True)
    node('render.mjs', 'stills', ','.join(f'{t:.3f}' for t in ts), out, page=page)
    subprocess.run([PY, str(HERE / 'sheet.py'), str(out), str(lab / 'sheets' / f'{s}.jpg'), '9' if s in MOVING else '6', '240' if s in MOVING else '300'], check=True, capture_output=True)
    rep = {'shots': len(shots), 'seconds': shots[-1][1]}
    if '--no-qc' not in a:
        q = node('qc.mjs', '.25', page=page); shutil.copy(lab / 'check' / 'qc.json', lab / 'qc' / f'{s}.json'); rep['qc'] = q.strip().splitlines()[0]
    if '--clips' in a:
        shutil.rmtree(lab / 'frames', ignore_errors=True); o = node('render.mjs', 'frames', fps, page=page)
        rep['ms_per_frame'] = float(re.search(r'([\d.]+) ms/frame', o).group(1)); blend = max(1, fps // 30)
        vf = (f"tmix=frames={blend}:weights={' '.join(['1'] * blend)}," if blend > 1 else '') + 'fps=30,format=yuv420p'
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-framerate', str(fps), '-i', str(lab / 'frames' / 'f%05d.jpg'), '-vf', vf, '-c:v', 'libx264', '-crf', '20', '-preset', 'medium', str(lab / 'clips' / f'{s}.mp4')], check=True)
        shutil.rmtree(lab / 'frames', ignore_errors=True)
    report[s] = rep; print(s, json.dumps(rep), flush=True)
(lab / 'lab_report.json').write_text(json.dumps(report, indent=1)); print('sheets in', lab / 'sheets')
