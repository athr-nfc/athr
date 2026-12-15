#!/usr/bin/env python3
"""Draw the four Pairs Edition card faces (front/back, his/hers).

Geometry comes from the live studio overlay, measured in the browser:
  header  x 42.1%  y 22.6%   photo  x 8.1..37.7%  y 25.6..84.3%
  name    y 46.1%  date y 66.5%  addr y 82.4%   (left edge 42.1%)
Card is 1.5 : 1, same as #card-flipper.
"""
import math
from PIL import Image, ImageDraw, ImageFilter
import numpy as np

W, H = 1800, 1200
SS = 3                      # supersample factor
w, h = W * SS, H * SS

CREAM = (251, 247, 242)
PAPER = (253, 252, 240)
INK = (42, 33, 28)
TERRA = (180, 85, 45)       # #B4552D, the site accent
BOY = ((14, 24, 48), (30, 58, 138), (59, 130, 246))     # deep navy -> blue
GIRL = ((43, 12, 28), (127, 29, 63), (219, 39, 119))    # plum -> rose


def px(fx, fy=None):
    if fy is None:
        return fx * w
    return (fx * w, fy * h)


def box(x0, y0, x1, y1):
    return (x0 * w, y0 * h, x1 * w, y1 * h)


def grad(dark, light, glow):
    """Diagonal gradient plus a soft radial highlight, as a float array."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    t = (xx / w * 0.65 + yy / h * 0.35)
    t = (t - t.min()) / (t.max() - t.min())
    t = t ** 0.9
    out = np.zeros((h, w, 3), np.float32)
    for i in range(3):
        out[..., i] = dark[i] + (light[i] - dark[i]) * t
    # radial glow, top right
    cx, cy, rad = w * 0.80, h * 0.10, w * 0.62
    d = np.sqrt((xx - cx) ** 2 + (yy - cy) ** 2) / rad
    g = np.clip(1 - d, 0, 1) ** 2.0 * 0.55
    for i in range(3):
        out[..., i] = out[..., i] + (glow[i] - out[..., i]) * g
    return out


def stripes(arr, colour=(255, 255, 255), alpha=0.055, period=26, width=13, angle=115):
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    a = math.radians(angle)
    s = (xx * math.cos(a) + yy * math.sin(a))
    s = np.mod(s, period * SS)
    band = (s < width * SS).astype(np.float32)
    band = np.clip(band, 0, 1)[..., None]
    return arr * (1 - band * alpha) + np.array(colour, np.float32) * band * alpha


def vignette(arr, amount=0.18):
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    nx = (xx / w - 0.5) * 2
    ny = (yy / h - 0.5) * 2
    r = np.sqrt(nx ** 2 + ny ** 2) / 1.414
    v = 1 - amount * (r ** 2.2)
    return arr * v[..., None]


def rounded(draw, box, radius, fill=None, outline=None, width=1):
    draw.rounded_rectangle(box, radius=radius, fill=fill, outline=outline, width=width)


def star(draw, cx, cy, outer, inner, fill, points=5, rotation=-90):
    pts = []
    for i in range(points * 2):
        r = outer if i % 2 == 0 else inner
        a = math.radians(rotation + i * 180 / points)
        pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    draw.polygon(pts, fill=fill)


def shadow_layer(size, box, radius, blur=18, offset=(0, 10), alpha=90):
    sh = Image.new("L", size, 0)
    d = ImageDraw.Draw(sh)
    b = (box[0] + offset[0], box[1] + offset[1], box[2] + offset[0], box[3] + offset[1])
    d.rounded_rectangle(b, radius=radius, fill=alpha)
    return sh.filter(ImageFilter.GaussianBlur(blur))


def front(side):
    dark, light, glow = BOY if side == "bf" else GIRL
    arr = grad(dark, light, glow)
    arr = stripes(arr, alpha=0.042)
    arr = vignette(arr, 0.20)
    img = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), "RGB").convert("RGBA")

    # photo mat with a soft shadow
    mat = box(0.070, 0.240, 0.390, 0.860)
    sh = shadow_layer((w, h), mat, int(px(0.012)), blur=int(px(0.010)), offset=(0, int(px(0.006))), alpha=110)
    shadow = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    shadow.putalpha(sh)
    img = Image.alpha_composite(img, shadow)

    d = ImageDraw.Draw(img, "RGBA")
    rounded(d, mat, int(px(0.011)), fill=CREAM + (255,))
    # the photo itself lands here; the mat shows as its border
    rounded(d, box(0.081, 0.256, 0.377, 0.843), int(px(0.004)),
            outline=TERRA + (150,), width=max(2, int(px(0.0016))))

    # inner frame
    rounded(d, box(0.030, 0.045, 0.970, 0.955), int(px(0.016)),
            outline=CREAM + (56,), width=max(2, int(px(0.0016))))

    # header rule, under "BOYFRIEND ID:"
    d.line([px(0.421, 0.340), px(0.690, 0.340)], fill=CREAM + (120,), width=max(2, int(px(0.0018))))
    # the three data rules, under name / date / place
    for y in (0.578, 0.758, 0.908):
        d.line([px(0.421, y), px(0.935, y)], fill=CREAM + (105,), width=max(2, int(px(0.0012))))

    # seal
    cx, cy, r = 0.880 * w, 0.176 * h, 0.043 * w
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=TERRA + (235,))
    d.ellipse([cx - r, cy - r, cx + r, cy + r], outline=CREAM + (200,), width=max(2, int(px(0.0018))))
    d.ellipse([cx - r * 0.86, cy - r * 0.86, cx + r * 0.86, cy + r * 0.86],
              outline=CREAM + (110,), width=max(1, int(px(0.0009))))
    star(d, cx, cy, r * 0.52, r * 0.21, CREAM + (240,))

    return img.convert("RGB").resize((W, H), Image.LANCZOS)


def back(side):
    tint = (30, 58, 138) if side == "bf" else (194, 24, 91)
    # paper
    yy = np.mgrid[0:h, 0:w][0].astype(np.float32) / h
    arr = np.zeros((h, w, 3), np.float32)
    for i in range(3):
        arr[..., i] = PAPER[i] + (246 - PAPER[i]) * (yy ** 1.2) - 0
    arr = stripes(arr, colour=(120, 80, 60), alpha=0.022, period=30, width=6, angle=115)
    img = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), "RGB").convert("RGBA")
    d = ImageDraw.Draw(img, "RGBA")

    # inner frame
    rounded(d, box(0.032, 0.048, 0.968, 0.952), int(px(0.016)),
            outline=INK + (40,), width=max(2, int(px(0.0016))))

    # rule under "SIDE B IDENTITY"
    d.line([px(0.230, 0.212), px(0.770, 0.212)], fill=INK + (38,), width=max(2, int(px(0.0016))))
    d.line([px(0.470, 0.226), px(0.530, 0.226)], fill=tint + (170,), width=max(2, int(px(0.0022))))

    # embossed star, low contrast, centre right: gives the empty back a centre
    wm = Image.new("L", (w, h), 0)
    wd = ImageDraw.Draw(wm)
    star(wd, 0.66 * w, 0.52 * h, 0.13 * w, 0.055 * w, 255)
    wm = wm.filter(ImageFilter.GaussianBlur(int(px(0.0022))))
    tint_layer = Image.new("RGBA", (w, h), TERRA + (0,))
    tint_layer.putalpha(wm.point(lambda v: int(v * 0.055)))
    img = Image.alpha_composite(img, tint_layer)
    d = ImageDraw.Draw(img, "RGBA")

    # footer rule with a small star, so the paper reads as printed
    d.line([px(0.220, 0.905), px(0.780, 0.905)], fill=INK + (26,), width=max(2, int(px(0.0012))))
    star(d, 0.5 * w, 0.905 * h, 0.013 * w, 0.0052 * w, TERRA + (120,))

    # small seal, bottom right
    cx, cy, r = 0.895 * w, 0.855 * h, 0.030 * w
    d.ellipse([cx - r, cy - r, cx + r, cy + r], outline=TERRA + (150,), width=max(2, int(px(0.0018))))
    star(d, cx, cy, r * 0.50, r * 0.20, TERRA + (150,))

    return img.convert("RGB").resize((W, H), Image.LANCZOS)


if __name__ == "__main__":
    out = "/downloads/athar_faces"
    for side in ("bf", "gf"):
        f = front(side)
        b = back(side)
        f.save(f"{out}/{side}_front.png", optimize=True)
        b.save(f"{out}/{side}_back.png", optimize=True)
        # display-resolution copies for the live preview
        f.resize((900, 600), Image.LANCZOS).save(f"{out}/{side}_front_900.png", optimize=True)
        b.resize((900, 600), Image.LANCZOS).save(f"{out}/{side}_back_900.png", optimize=True)
        print(side, "done")
