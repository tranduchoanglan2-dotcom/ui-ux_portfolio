"""Slice long Figma case-study exports into lazy-loadable, responsive images.

Usage (Python 3.10+, Pillow with AVIF + WebP, numpy):
    python tools/slice_case_study.py <folder with band PNGs> [project ...]
    python tools/slice_case_study.py --meta [project ...]   # alt text / colours only

Exporting the bands from Figma: a 1920-wide frame taller than ~21800px cannot be
exported in one piece at 1.5x (32768px cap). Export it in vertical pieces that
overlap by a few hundred px (e.g. clone the frame into a clipped frame offset by
-y), name them <id>_<y>.png and list them under "bands" in case-studies.json.
A frame made of stacked pictures (Winni: 15 image rectangles) can be exported one
picture per band instead: crop each export to a height divisible by 3 (whole, even
Figma px) and list them back to back; the seam between two touching bands is
always a valid cut.

A project whose source is only 1920 wide (Parakeet: pictures saved from Behance) sets
"scale": 1 and its own "widths" up to 1920, so nothing is upscaled. Stitch the pictures
into one PNG first (crop to 1920 wide, back to back) and list it as a single band at 0.

Input:  tools/case-studies.json — per project: Figma height, band PNGs exported
        at 1.5x (2880px wide) with their top offset in Figma px, and readable text
        used for the alt text.
Output: assets/case/<id>/<nn>-<width>.avif|.webp  (widths from the JSON)
        assets/js/case-studies.js                (manifest read by project.js)

Cuts are only made where the picture is vertically flat for a few pixels
(background between blocks), so stacked slices are seamless at any width.
"""
import json
import os
import sys

import numpy as np
from PIL import Image

Image.MAX_IMAGE_PIXELS = None

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SCALE = 1.5          # band export scale
DESIGN_W = 1920      # Figma frame width
TARGET, MIN_H, MAX_H = 1600, 1000, 2400   # slice heights in Figma px
FLAT = 6             # rows (at 1.5x) that must be identical around a cut
TOL = 3              # max channel difference between those rows
AVIF_Q, WEBP_Q = 60, 80


def load_band(path):
    im = Image.open(path)
    if im.mode == 'RGBA' and im.getextrema()[3][0] < 255:
        bg = Image.new('RGBA', im.size, (255, 255, 255, 255))
        bg.alpha_composite(im)
        im = bg
    return np.asarray(im.convert('RGB'))


def flat_rows(arr):
    """bool per row r: row r equals row r-1 (within TOL)."""
    same = np.zeros(arr.shape[0], dtype=bool)
    step = 1500
    for a in range(1, arr.shape[0], step):
        b = min(arr.shape[0], a + step)
        d = np.abs(arr[a:b].astype(np.int16) - arr[a - 1:b - 1].astype(np.int16)).max(axis=(1, 2))
        same[a:b] = d <= TOL
    return same


def cut_candidates(same, y0, scale=SCALE):
    """Figma y (even) where a cut is invisible: FLAT identical rows on both sides."""
    win = 2 * FLAT - 1               # rows r-FLAT+1 … r+FLAT-1 all equal their predecessor
    run = np.convolve(same.astype(np.int32), np.ones(win, dtype=np.int32), 'same')
    g0 = round(y0 * scale)
    period = round(2 * scale)        # Figma y even → a whole row at this scale (3 at 1.5x, 2 at 1x)
    out = []
    for r in np.nonzero(run == win)[0]:
        if FLAT <= r < len(same) - FLAT and (g0 + r) % period == 0:
            out.append(int((g0 + r) // period * 2))
    return out


def choose_cuts(cands, height, bands):
    """Greedy cuts near TARGET; a slice never straddles a band edge."""
    edges = [(y0, y0 + h) for (_, y0, h) in bands]
    cands = sorted(set(c for c in cands if 0 < c < height))
    cuts, s = [0], 0
    while height - s > MAX_H or s < edges[-1][0]:
        band = next(e for e in reversed(edges) if e[0] <= s)
        limit = min(band[1], height)
        window = [c for c in cands if s + MIN_H <= c <= min(s + MAX_H, limit)]
        if not window:                       # longer slice
            window = [c for c in cands if s + MIN_H <= c <= limit][:1]
        if not window:                       # shorter slice, right before the band edge
            window = [c for c in cands if s + 200 <= c <= limit][-1:]
        if not window:
            nxt = limit if limit < height else s + TARGET
            print(f'  ! forced cut at {nxt}')
            window = [nxt - nxt % 2]
        e = min(window, key=lambda c: abs(c - (s + TARGET)))
        cuts.append(e)
        s = e
    cuts.append(height)
    return cuts


def dominant(img):
    """Most common colour (placeholder while the slice loads): bucket, then average the bucket."""
    t = np.asarray(img.convert('RGB').resize((64, max(1, round(64 * img.height / img.width))), Image.BOX)).reshape(-1, 3)
    q = t // 12
    vals, inv, counts = np.unique(q, axis=0, return_inverse=True, return_counts=True)
    r, g, b = t[inv.ravel() == counts.argmax()].mean(axis=0).round().astype(int)
    return '#%02x%02x%02x' % (r, g, b)


def alt_text(text, y0, y1, title):
    parts = [t for (y, t) in text if y0 <= y < y1]
    s = ' '.join(parts).strip()
    if not s:
        return f'{title} case study, continued'
    if len(s) > 420:
        s = s[:420].rsplit(' ', 1)[0] + '…'
    return s


def build(pid, spec, src_dir, widths, manifest):
    print(f'[{pid}]')
    height, scale = spec['height'], spec.get('scale', SCALE)
    widths = spec.get('widths', widths)
    bands, cands = [], []
    for fname, y0 in spec['bands']:
        arr = load_band(os.path.join(src_dir, fname))
        assert arr.shape[1] == round(DESIGN_W * scale), (fname, arr.shape)
        h = arr.shape[0] / scale
        bands.append((arr, y0, h))
        cands += cut_candidates(flat_rows(arr), y0, scale)
        print(f'  band {fname}: {arr.shape[1]}x{arr.shape[0]} y{y0}..{y0 + h:.0f}')
    # bands that touch (separate pictures stacked, e.g. Winni) can always be cut at the seam
    for (_, ya, ha), (_, yb, _) in zip(bands, bands[1:]):
        if abs(ya + ha - yb) < 0.5:
            cands.append(int(round(yb)))
    cuts = choose_cuts(cands, height, bands)
    out_dir = os.path.join(ROOT, 'assets', 'case', pid)
    os.makedirs(out_dir, exist_ok=True)
    for f in os.listdir(out_dir):
        if f.endswith(('.avif', '.webp')):
            os.remove(os.path.join(out_dir, f))
    slices, total = [], 0
    title = spec.get('title', pid)
    for i, (a, b) in enumerate(zip(cuts, cuts[1:]), 1):
        arr, y0, h = next(x for x in reversed(bands) if x[1] <= a and b <= x[1] + x[2] + 0.5)
        r0, r1 = round((a - y0) * scale), round(min(b, y0 + h) * scale - y0 * scale)
        img = Image.fromarray(arr[r0:r1])
        name = f'{i:02d}'
        for w in widths:
            im = img if w == img.width else img.resize((w, round(img.height * w / img.width)), Image.LANCZOS)
            pa = os.path.join(out_dir, f'{name}-{w}.avif')
            pw = os.path.join(out_dir, f'{name}-{w}.webp')
            im.save(pa, 'AVIF', quality=AVIF_Q, speed=6)
            im.save(pw, 'WEBP', quality=WEBP_Q, method=6)
            total += os.path.getsize(pa)
        slices.append({'h': b - a, 'bg': dominant(img), 'alt': alt_text(spec['text'], a, b, title)})
        print(f'  {name}: y{a}..{b} ({b - a}px)')
    manifest[pid] = {'w': DESIGN_W, 'slices': slices}
    if 'widths' in spec:             # project.js falls back to the shared widths
        manifest[pid]['widths'] = widths
    print(f'  {len(slices)} slices, AVIF all widths {total // 1024} KB')


def refresh_meta(pid, spec, manifest):
    """--meta: recompute alt text + colours from the existing slices (no PNGs, no re-encode)."""
    y = 0
    for i, s in enumerate(manifest[pid]['slices'], 1):
        img = Image.open(os.path.join(ROOT, 'assets', 'case', pid, f'{i:02d}-960.webp'))
        s['bg'] = dominant(img)
        s['alt'] = alt_text(spec['text'], y, y + s['h'], spec.get('title', pid))
        y += s['h']
    print(f'[{pid}] meta refreshed ({len(manifest[pid]["slices"])} slices)')


def main():
    args = sys.argv[1:]
    meta_only = '--meta' in args
    args = [a for a in args if a != '--meta']
    src_dir = None if meta_only else args.pop(0)
    only = args
    cfg = json.load(open(os.path.join(ROOT, 'tools', 'case-studies.json'), encoding='utf-8'))
    out_js = os.path.join(ROOT, 'assets', 'js', 'case-studies.js')
    manifest = {}
    if os.path.exists(out_js):           # keep projects not rebuilt this run
        txt = open(out_js, encoding='utf-8').read()
        manifest = json.loads(txt[txt.index('{', txt.index('window.CASE_STUDIES')):txt.rindex('}') + 1])['studies']
    for pid, spec in cfg['projects'].items():
        if only and pid not in only:
            continue
        if meta_only:
            refresh_meta(pid, spec, manifest)
        else:
            build(pid, spec, src_dir, cfg['widths'], manifest)
    data = {'widths': cfg['widths'], 'studies': manifest}
    with open(out_js, 'w', encoding='utf-8') as f:
        f.write('/* Generated by tools/slice_case_study.py — do not edit by hand.\n'
                '   Case-study slices exported from Figma (section "Projects" 3221:59684; Winni 3297:62356;\n'
                '   Parakeet from Behance).\n'
                '   assets/case/<id>/<nn>-<width>.avif|webp; h = slice height in Figma px (frame 1920 wide). */\n')
        f.write('window.CASE_STUDIES = ')
        json.dump(data, f, ensure_ascii=False, separators=(',', ':'))
        f.write(';\n')
    print('wrote', out_js)


if __name__ == '__main__':
    main()
