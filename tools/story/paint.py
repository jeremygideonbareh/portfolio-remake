"""Turns the Khasi hills photo into the painting on the storybook's last page.
python tools/story/paint.py  (needs opencv-python, numpy, pillow)
Writes public/images/story/hills-painted.webp (whole photo, for the hand-over)
and launch-left / launch-right (the two walls, colour in rgb and ink in alpha)."""
import os, cv2, numpy as np
from PIL import Image
R = os.path.abspath(os.path.join(os.path.dirname(__file__), '../..'))
src = cv2.cvtColor(np.array(Image.open(os.path.join(R, 'public/images/scenes/khasi-hills.webp')).convert('RGB')), cv2.COLOR_RGB2BGR)
H, W = src.shape[:2]
ms = cv2.pyrMeanShiftFiltering(cv2.bilateralFilter(src, 9, 60, 9), 14, 26)
wash = cv2.edgePreservingFilter(ms, flags=1, sigma_s=24, sigma_r=0.35).astype(np.float32) / 255
hsv = cv2.cvtColor(wash, cv2.COLOR_BGR2HSV); hsv[..., 1] = np.clip(hsv[..., 1] * 0.8, 0, 1); hsv[..., 2] = np.clip(hsv[..., 2] ** 0.72 * 0.7 + 0.3, 0, 1)
wash = cv2.cvtColor(hsv, cv2.COLOR_HSV2BGR)
rng = np.random.default_rng(5)
def noise(s):
    n = cv2.resize(rng.random((max(2, H // s), max(2, W // s))).astype(np.float32), (W, H), interpolation=cv2.INTER_CUBIC); return n - n.mean()
wash = np.clip(wash * (1 + noise(90)[..., None] * 0.04 + noise(22)[..., None] * 0.03), 0, 1)
# pen lines: difference of gaussians on the smoothed picture
g = cv2.cvtColor(ms, cv2.COLOR_BGR2GRAY).astype(np.float32) / 255
g = cv2.GaussianBlur(g, (0, 0), 1.0)
d = cv2.GaussianBlur(g, (0, 0), 1.1) - cv2.GaussianBlur(g, (0, 0), 2.4)
ink = np.clip((-d - 0.008) / 0.03, 0, 1)
n, lab, st, _ = cv2.connectedComponentsWithStats((ink > 0.25).astype(np.uint8), connectivity=8)
keep = np.isin(lab, np.where(st[:, cv2.CC_STAT_AREA] > 45)[0][1:]); ink = cv2.GaussianBlur(ink * keep, (0, 0), 0.6) * 0.8
INK = np.array([0x4b, 0x30, 0x26], np.float32) / 255  # BGR of the book's pen
full = wash * (1 - ink[..., None]) + INK * ink[..., None]
out = os.path.join(R, 'public/images/story'); rgb = lambda a: cv2.cvtColor((a * 255).round().astype(np.uint8), cv2.COLOR_BGR2RGB)
Image.fromarray(rgb(full)).save(os.path.join(out, 'hills-painted.webp'), quality=72, method=6)
Y0 = (H - W // 2) // 2  # the 2:1 strip that becomes the two walls
for name, x in (('launch-left', 0), ('launch-right', W // 2)):
    a = np.dstack([rgb(wash[Y0:Y0 + W // 2, x:x + W // 2]), (128 + ink[Y0:Y0 + W // 2, x:x + W // 2] * 127).astype(np.uint8)])
    Image.fromarray(a, 'RGBA').resize((896, 896), Image.LANCZOS).save(os.path.join(out, name + '.webp'), quality=72, alpha_quality=70, method=6, exact=True)
print(W, H, 'strip y', Y0, {f: os.path.getsize(os.path.join(out, f)) // 1024 for f in ('hills-painted.webp', 'launch-left.webp', 'launch-right.webp')})
