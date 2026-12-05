"""Before/after comparison sheet: frames with the same file name in two folders, side by side.

  python cinecompare.py <before_dir> <after_dir> <out.jpg> [--only t_1.20,t_3.40] [--title "..."] [--cols 3] [--w 270]

Identical names = identical timestamps of the same story, so environments, characters, poses and resolution match; only the engine differs.
"""
import os, sys
from PIL import Image, ImageDraw, ImageFont
a = sys.argv[1:]
if len(a) < 3: sys.exit(__doc__)
B, A, out = a[0], a[1], a[2]
opt = lambda k, d: a[a.index(k) + 1] if k in a else d
cols, w = int(opt('--cols', 3)), int(opt('--w', 270)); only = opt('--only', ''); title = opt('--title', '')
key = lambda n: float(n[2:-4]) if n.startswith('t_') else 0
names = sorted((n for n in os.listdir(B) if n.endswith('.jpg') and os.path.exists(os.path.join(A, n))), key=key)
if only: keep = set(x if x.endswith('.jpg') else x + '.jpg' for x in only.split(',')); names = [n for n in names if n in keep]
if not names: sys.exit('no matching frames')
im0 = Image.open(os.path.join(B, names[0])); h = int(w * im0.height / im0.width); hdr, top = 34, 46 if title else 0
font = ImageFont.truetype(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'engine', 'fonts', 'Poppins-ExtraBold.ttf'), 18); tf = ImageFont.truetype(font.path, 24)
rows = (len(names) + cols - 1) // cols; tw = int(tf.getlength(title)) + 20 if title else 0
S = Image.new('RGB', (max(cols * (2 * w + 12), tw), top + rows * (h + hdr)), (18, 18, 22)); d = ImageDraw.Draw(S)
if title: d.text((10, 10), title, fill='white', font=tf)
for i, n in enumerate(names):
    x, y = (i % cols) * (2 * w + 12), top + (i // cols) * (h + hdr)
    for j, (src, lab, col) in enumerate(((B, 'BEFORE', '#ff8a7a'), (A, 'AFTER', '#7affa8'))):
        S.paste(Image.open(os.path.join(src, n)).resize((w, h)), (x + j * w, y + hdr)); d.text((x + j * w + 6, y + 6), f'{lab}  {n[2:-4]} s', fill=col, font=font)
S.save(out, quality=88); print(out, len(names), 'pairs')
