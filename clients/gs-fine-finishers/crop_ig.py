"""Crop GS Instagram screenshots to just the photo. Usage: python crop_ig.py <photos dir>"""
import glob, os, sys, json
import numpy as np
from PIL import Image
B = sys.argv[1]
S = 3456 / 1400
BOX = (int(300 * S), int(118 * S), int(730 * S), int(884 * S))  # IG post media panel in a full-screen grab

def edge_trim(a):
    g = a.mean(axis=2)
    lightfrac_c = (g > 232).mean(axis=0); darkfrac_c = (g < 22).mean(axis=0)
    lightfrac_r = (g > 232).mean(axis=1); darkfrac_r = (g < 22).mean(axis=1)
    bad_c = (lightfrac_c > .8) | (darkfrac_c > .97)
    bad_r = (lightfrac_r > .9) | (darkfrac_r > .97)
    good_c = np.where(~bad_c)[0]; good_r = np.where(~bad_r)[0]
    if len(good_c) < 50 or len(good_r) < 50: return a
    # keep the largest continuous run of good rows (drops letterbox bands and UI strips)
    def longest(ix):
        runs, start = [], ix[0]
        for p, q in zip(ix, ix[1:]):
            if q != p + 1: runs.append((start, p)); start = q
        runs.append((start, ix[-1]))
        return max(runs, key=lambda r: r[1] - r[0])
    r0, r1 = longest(good_r); c0, c1 = longest(good_c)
    return a[r0:r1 + 1, c0:c1 + 1]

log = {}
for f in sorted(glob.glob(f'{B}/raw/gs-ig-*.png')):
    n = os.path.basename(f)[:-4]
    im = Image.open(f).convert('RGB'); a = np.asarray(im)
    full = im.size == (3456, 2234)
    if full:
        a = a[BOX[1]:BOX[3], BOX[0]:BOX[2]]
    a = edge_trim(a)
    if full and a.shape[0] > 1700:  # photo fills the panel: drop IG's corner icons
        a = a[:-90]
    Image.fromarray(a).save(f'{B}/cropped/{n}.png')
    log[n] = {'source': 'full-screen' if full else 'self-cropped', 'w': int(a.shape[1]), 'h': int(a.shape[0])}
json.dump(log, open(f'{B}/review/crop-log.json', 'w'), indent=1)
print(min(log.items(), key=lambda kv: kv[1]['w'] * kv[1]['h']))
