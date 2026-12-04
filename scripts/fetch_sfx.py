"""Download the shared SFX library listed in assets/sfx/SOURCES.tsv (Mixkit, free licence) as 48 kHz stereo wav.

  python fetch_sfx.py            fetch only missing files
  python fetch_sfx.py --force    re-fetch everything
"""
import subprocess, sys, urllib.request
from pathlib import Path
LIB = Path(__file__).resolve().parent.parent / 'assets' / 'sfx'
force = '--force' in sys.argv; bad = 0
for line in (LIB / 'SOURCES.tsv').read_text(encoding='utf-8').splitlines():
    if not line.strip(): continue
    name, mid, title = line.split('\t')
    out = LIB / f'{name}.wav'
    if out.exists() and not force: continue
    out.parent.mkdir(parents=True, exist_ok=True); tmp = out.with_suffix('.mp3')
    try:
        req = urllib.request.Request(f'https://assets.mixkit.co/active_storage/sfx/{mid}/{mid}-preview.mp3', headers={'User-Agent': 'Mozilla/5.0'})
        tmp.write_bytes(urllib.request.urlopen(req, timeout=60).read())
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(tmp), '-ar', '48000', '-ac', '2', str(out)], check=True)
        print('ok  ', name, f'(Mixkit {mid}: {title})')
    except Exception as e: bad += 1; print('FAIL', name, e)
    finally: tmp.unlink(missing_ok=True)
# the examples' own Mixkit sounds (sfx/m<id>.mp3 in their cues.json) are not shipped either: fetch them the same way
import re
for cues in (LIB.parent.parent / 'examples').glob('*/cues.json'):
    for mid in sorted(set(re.findall(r'sfx/m(\d+)\.mp3', cues.read_text(encoding='utf-8')))):
        out = cues.parent / 'sfx' / f'm{mid}.mp3'
        if out.exists() and not force: continue
        out.parent.mkdir(exist_ok=True)
        try:
            req = urllib.request.Request(f'https://assets.mixkit.co/active_storage/sfx/{mid}/{mid}-preview.mp3', headers={'User-Agent': 'Mozilla/5.0'})
            out.write_bytes(urllib.request.urlopen(req, timeout=60).read()); print('ok  ', out.relative_to(LIB.parent.parent))
        except Exception as e: bad += 1; print('FAIL', out.name, e)
sys.exit(1 if bad else 0)
