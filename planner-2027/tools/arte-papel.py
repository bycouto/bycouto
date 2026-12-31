"""Papel amassado proprio, feito por conta (nenhuma foto). Uso: papel.py saida.png [semente]"""
import sys, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates
W, H = 1684, 1191; r = np.random.default_rng(int(sys.argv[2]) if len(sys.argv) > 2 else 27)
Y, X = np.mgrid[0:H, 0:W].astype(np.float32)
def noise(s, n=1): a = gaussian_filter(r.standard_normal((H, W)).astype(np.float32), s, mode='wrap'); return a / a.std() * n
# as dobras ondulam de leve
X2, Y2 = X + noise(45, 9) + noise(12, 2), Y + noise(45, 9) + noise(12, 2)
hgt = np.zeros((H, W), np.float32)
# centros de amassado, de onde as dobras irradiam
C = [(r.uniform(-.05, 1.05) * W, r.uniform(-.05, 1.05) * H) for _ in range(9)]
def fold(cx, cy, a, L, S, amp):
    u = (X2 - cx) * np.cos(a) + (Y2 - cy) * np.sin(a); v = -(X2 - cx) * np.sin(a) + (Y2 - cy) * np.cos(a)
    w = np.exp(-(np.abs(u) / L) ** 3 - np.abs(v) / S)
    return amp * np.sqrt(v * v + 1.2) * w
for cx, cy in C:
    for _ in range(r.integers(9, 15)):
        a = r.uniform(0, 2 * np.pi); L = r.uniform(60, 260); k = r.uniform(.5, 1.0)
        hgt += fold(cx + np.cos(a) * L * k, cy + np.sin(a) * L * k, a, L, r.uniform(16, 60), r.choice([-1, 1]) * r.uniform(.35, 1))
for _ in range(70): hgt += fold(r.uniform(0, W), r.uniform(0, H), r.uniform(0, np.pi), r.uniform(40, 200), r.uniform(12, 45), r.choice([-1, 1]) * r.uniform(.2, .7))
for _ in range(7): hgt += fold(r.uniform(0, W), r.uniform(0, H), r.choice([0, np.pi / 2]) + r.normal(0, .12), r.uniform(400, 900), r.uniform(25, 60), r.choice([-1, 1]) * r.uniform(.3, .55))
hgt += noise(60, 7) + noise(22, 1.6)
gy, gx = np.gradient(gaussian_filter(hgt, .8)); s = -(gx * .55 + gy * .83); s = np.tanh(s / (2.2 * s.std())) ; s = s / s.std()
s = s + noise(90, .45) + noise(1.1, .22) + noise(5, .16) + r.standard_normal((H, W)) * .16; s = (s - s.mean()) / s.std()
base = np.array([[220.4, 220.4, 220.4]]); img = np.clip(s[..., None] * 8.4 + base, 150, 250)
Image.fromarray(img.astype(np.uint8)).save(sys.argv[1])
