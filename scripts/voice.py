"""Voice a Blocky Story 3D project and write the word timings the film is cut to.

usage:  python voice.py <project>            (reads <project>/script.txt and config.json)
        python voice.py <project> --timing-only   (re-run alignment on an existing vo/voice.wav)

config.json keys (all optional):
  lang      "en" | "ar"                       default "en"
  engine    "kokoro" | "edge" | "file"        default kokoro for en, edge for ar
            file = you put any recording at vo/raw.wav (ElevenLabs, your own voice, Voicebox...)
  voice     kokoro: am_liam / am_michael / am_adam / af_bella ...   edge: ar-SA-HamedNeural, ar-IQ-BasselNeural, ar-EG-ShakirNeural, en-US-GuyNeural ...
  speed     kokoro speed (default 1.18, about 3.9 words/s)
  rate      edge rate, e.g. "+6%" (default "+6%")
  maxGap    longest pause kept between phrases in seconds (default 0.18)
  lead      silence before the first word (default 0.12)
  voices    character voices for dialogue lines, e.g. {"sam": {"engine": "edge", "voice": "...", "rate": "+10%"}}
Dialogue: a script line starting with [name] is spoken by that character in their own voice, e.g.
  [sam] Wait... something's not right.
Each word in timing.json gets a 4th field with the speaker ('' = narrator); life(a, t, {talk: 'sam'}) moves only on those words.
Output: vo/voice.wav (48 kHz), web/timing.json {lang, words: [[script_word, start, end], ...], dur, env (mouth loudness, 50/s)}
Words keep the SCRIPT spelling (numbers, names, Arabic diacritics), timed by whisper.
"""
import json, os, re, subprocess, sys, difflib, shutil
from pathlib import Path
import numpy as np, soundfile as sf
from scipy.signal import resample_poly

_LP = Path(__file__).resolve().parent.parent / 'local.json'   # machine-specific paths, never committed (see local.example.json)
LOCAL = json.loads(_LP.read_text('utf-8')) if _LP.exists() else {}
TD = Path(os.environ.get('BS3D_TOOLS') or LOCAL.get('tools') or Path.home() / 'bs3d-tools')   # the folder holding kokoro/ and whisper-cpp/
TOOLS = {
    'kokoro_py': os.environ.get('BS3D_KOKORO_PY', str(TD / 'kokoro/.venv/Scripts/python.exe')),
    'kokoro_say': os.environ.get('BS3D_KOKORO_SAY', str(TD / 'kokoro/say.py')),
    'whisper': os.environ.get('BS3D_WHISPER', str(TD / 'whisper-cpp/Release/whisper-cli.exe')),
    'whisper_model': os.environ.get('BS3D_WHISPER_MODEL', str(TD / 'whisper-cpp/models/ggml-large-v3-turbo.bin')),
}
def need(*keys):
    for k in keys:
        if not Path(TOOLS[k]).exists(): sys.exit(f'missing {k}: {TOOLS[k]}  (set BS3D_TOOLS, or BS3D_{k.upper()})')
SR = 48000
try: sys.stdout.reconfigure(encoding='utf-8')
except Exception: pass
proj = Path(sys.argv[1]).resolve(); cfg = json.loads((proj / 'config.json').read_text(encoding='utf-8')) if (proj / 'config.json').exists() else {}
lang = cfg.get('lang', 'en'); engine = cfg.get('engine', 'edge' if lang == 'ar' else 'kokoro')
vo = proj / 'vo'; vo.mkdir(exist_ok=True)
script = (proj / 'script.txt').read_text(encoding='utf-8').strip()
# segments: [speaker, text]; '' is the narrator, '[name] ...' lines are a character's dialogue; lines starting with # are notes
SEG = []
for ln in script.splitlines():
    ln = ln.strip()
    if not ln or ln.startswith('#'): continue
    m = re.match(r'^\[(\w+)\]\s*(.*)$', ln); who, t = (m.group(1).lower(), m.group(2)) if m else ('', ln)
    if SEG and SEG[-1][0] == who: SEG[-1][1] += ' ' + t
    else: SEG.append([who, t])
SEG = [[w, re.sub(r'\s+', ' ', t).strip()] for w, t in SEG if t.strip()]
text = ' '.join(t for _, t in SEG)
WHO = [w for w, t in SEG for _ in t.split(' ')]   # speaker of each script word
CHAR_VOICES = {}   # built-in character voices; a project's config "voices" adds its own

def run(cmd, **kw):
    r = subprocess.run(cmd, capture_output=True, text=True, encoding='utf-8', errors='replace', **kw)
    if r.returncode: print(r.stdout[-2000:], r.stderr[-2000:]); sys.exit(f'failed: {cmd if isinstance(cmd, str) else " ".join(map(str, cmd))}')
    return r

def load(p):
    a, sr = sf.read(str(p), always_2d=True); a = a.mean(1)
    return resample_poly(a, SR, sr) if sr != SR else a

if '--timing-only' not in sys.argv:
    raw = vo / 'raw.wav'
    def edge(voice, rate, t, out):
        (vo / '_text.txt').write_text(t, encoding='utf-8')
        for k in range(4):   # the Edge service sometimes returns no audio; a retry fixes it
            r = subprocess.run([sys.executable, '-m', 'edge_tts', '--voice', voice, f'--rate={rate}', '--file', str(vo / '_text.txt'), '--write-media', str(out)], capture_output=True, text=True, encoding='utf-8', errors='replace')
            if not r.returncode and out.exists() and out.stat().st_size: return
        print(r.stderr[-1500:]); sys.exit(f'edge-tts failed 4 times for {voice} (needs internet)')
    def speak(c, t, out):   # one segment -> out (wav, 48 kHz mono)
        e = c.get('engine', 'edge' if lang == 'ar' else 'kokoro')
        if e == 'kokoro':
            need('kokoro_py', 'kokoro_say')
            (vo / '_lines.json').write_text(json.dumps([{'id': out.stem, 'text': t}]), encoding='utf-8')
            run([TOOLS['kokoro_py'], TOOLS['kokoro_say'], str(vo / '_lines.json'), str(vo), c.get('voice', 'am_liam'), str(c.get('speed', 1.18))])
        elif e == 'edge':
            edge(c.get('voice', 'ar-SA-HamedNeural' if lang == 'ar' else 'en-US-GuyNeural'), c.get('rate', '+6%'), t, out.with_suffix('.mp3'))
            run(['ffmpeg', '-v', 'error', '-y', '-i', str(out.with_suffix('.mp3')), '-ar', '48000', '-ac', '1', str(out)])
        else: sys.exit('unknown engine ' + e)
    if engine == 'file':
        if not raw.exists(): sys.exit(f'engine "file": put your recording at {raw}')
    else:
        CV = {**CHAR_VOICES, **cfg.get('voices', {})}; parts = []
        for k, (who, t) in enumerate(SEG):
            c = cfg if not who else CV.get(who) or sys.exit(f'no voice for [{who}]: add it to "voices" in config.json')
            speak({**c, 'engine': c.get('engine', engine)} if not who else c, t, vo / f'_seg{k}.wav')
            parts += [load(vo / f'_seg{k}.wav'), np.zeros(int(.3 * SR))]
        sf.write(str(raw), np.concatenate(parts), SR)
    # trim, squeeze long pauses, lead-in
    a = load(raw); n = int(SR * .01); e = np.array([np.sqrt(np.mean(a[i * n:(i + 1) * n] ** 2)) for i in range(len(a) // n)])
    thr = e.max() * .025; v = e > thr; on = np.where(v)[0]
    a = a[max(0, on[0] * n - int(.03 * SR)):(on[-1] + 1) * n + int(.12 * SR)]; e = e[max(0, on[0] - 3):on[-1] + 13]; v = e > thr
    MAX = float(cfg.get('maxGap', .18)); out = []; i = 0; k = len(v)
    while i < k:
        j = i
        while j < k and v[j] == v[i]: j += 1
        seg = a[i * n:j * n]
        if not v[i] and 0 < i and j < k and (j - i) * n > MAX * SR: h = int(MAX * SR) // 2; seg = np.concatenate([seg[:h], seg[-h:]])
        out.append(seg); i = j
    out.append(a[k * n:])
    x = np.concatenate([np.zeros(int(float(cfg.get('lead', .12)) * SR))] + out); x *= .5 / np.abs(x).max()
    sf.write(str(vo / 'voice.wav'), x, SR, subtype='PCM_24')

# ---------- word timings: whisper words, then align the script's own words onto them ----------
(proj / 'web').mkdir(exist_ok=True); (proj / 'web' / 'config.json').write_text(json.dumps(cfg, ensure_ascii=False), encoding='utf-8')
need('whisper', 'whisper_model')
if not (vo / 'voice.wav').exists(): sys.exit(f'no {vo / "voice.wav"}: run voice.py without --timing-only first')
x = load(vo / 'voice.wav'); sf.write(str(vo / 'v16.wav'), resample_poly(x, 1, 3), 16000)
def heard(prompt):
    run([TOOLS['whisper'], '-m', TOOLS['whisper_model'], '-l', lang, '-f', str(vo / 'v16.wav'), '-ml', '1', '-sow', '-mc', '0', '-oj', '-of', str(vo / 'words')] + (['--prompt', text[:200]] if prompt else []))
    d = json.loads((vo / 'words.json').read_text(encoding='utf-8'))
    H = []   # heard words: merge sub-word pieces (pieces without a leading space join the previous word)
    for s in d['transcription']:
        t = s['text']; a0, a1 = s['offsets']['from'] / 1000, s['offsets']['to'] / 1000
        if not t.strip(): continue
        if H and not t.startswith(' '): H[-1][0] += t.strip(); H[-1][2] = a1
        else: H.append([t.strip(), a0, a1])
    return H
H = heard(text.isascii())
# the prompt can make whisper skip the opening lines; if it heard far fewer words than the script has, try again without it
if text.isascii() and len(H) < .7 * len(text.split(' ')): print('whisper skipped words with the prompt: retrying without it'); H = heard(False)
def norm(w):
    w = re.sub(r'[\u064B-\u0652\u0640]', '', w.lower()); w = re.sub('[أإآ]', 'ا', w).replace('ة', 'ه').replace('ى', 'ي')
    return re.sub(r'[^\w]', '', w)
S = text.split(' '); sn = [norm(w) for w in S]; hn = [norm(h[0]) for h in H]
T = [None] * len(S)
for blk in difflib.SequenceMatcher(None, sn, hn, autojunk=False).get_opcodes():
    tag, i1, i2, j1, j2 = blk
    if tag == 'equal':
        for k in range(i2 - i1): T[i1 + k] = (H[j1 + k][1], H[j1 + k][2])
    elif tag == 'replace' and j2 > j1:   # spread the heard span over the script words
        s0, s1 = H[j1][1], H[j2 - 1][2]
        for k in range(i2 - i1): T[i1 + k] = (s0 + (s1 - s0) * k / (i2 - i1), s0 + (s1 - s0) * (k + 1) / (i2 - i1))
# fill words whisper missed by interpolation
for i in range(len(S)):
    if T[i] is None:
        p = next((T[j][1] for j in range(i - 1, -1, -1) if T[j]), .1); q = next((T[j][0] for j in range(i + 1, len(S)) if T[j]), len(x) / SR - .1)
        T[i] = (p, max(p + .05, q))
W = [[S[i], round(T[i][0], 3), round(T[i][1], 3)] + ([WHO[i]] if WHO[i] else []) for i in range(len(S))]
for i in range(len(W) - 1): W[i][2] = min(W[i][2], W[i + 1][1])
matched = sum(1 for b in difflib.SequenceMatcher(None, sn, hn, autojunk=False).get_matching_blocks() for _ in range(b.size))
(proj / 'web').mkdir(exist_ok=True)
# mouth envelope: voice loudness 50 times a second as digits 0-9, so mouths open with the real syllables
m = x if x.ndim == 1 else x.mean(1); rms = np.sqrt(np.mean(m[:len(m) // 960 * 960].reshape(-1, 960) ** 2, 1)); ref = np.percentile(rms[rms > rms.max() * .02], 95) if (rms > 0).any() else 1
env = ''.join(str(int(v)) for v in np.clip((rms / ref) ** .7 * 9, 0, 9).round())
(proj / 'web' / 'timing.json').write_text(json.dumps({'lang': lang, 'words': W, 'dur': len(x) / SR, 'env': env, 'envHz': 50}, ensure_ascii=False), encoding='utf-8')
dur = len(x) / SR; wps = len(S) / (W[-1][2] - W[0][1])
print(f'voice {dur:.2f} s, {len(S)} words, {wps:.2f} words/s, whisper matched {matched}/{len(S)} script words')
for i, w in enumerate(W): print(f'{i:3d} {w[1]:6.2f} {w[0]}' + (f'  [{w[3]}]' if len(w) > 3 else ''))
