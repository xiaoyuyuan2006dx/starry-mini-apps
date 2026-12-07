"""Build the original sky, eight planet materials and application mark."""
from pathlib import Path
import math
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import map_coordinates

OUT = Path(__file__).resolve().parents[1] / "dist" / "art"


def noise(shape, rng, x, y):
    grid = rng.uniform(-1, 1, size=shape).astype("f")
    return map_coordinates(grid, [y, x], order=3, mode="grid-wrap", prefilter=True)


def ramp(value, colors):
    steps = np.linspace(0, 1, len(colors))
    return np.stack([np.interp(value, steps, np.array(colors)[:, i]) for i in range(3)], -1)


def sky():
    rng = np.random.default_rng(191257)
    w, h = 1480, 980
    y, x = np.mgrid[0:h, 0:w].astype("f")
    a, b = x / w, y / h
    cloud = sum(noise((90, 90), rng, x / s + 3, y / s + 7) * v
                for s, v in [(195, .48), (84, .28), (34, .15), (12, .07), (4, .025)])
    ridge = .75 - .44 * a + .055 * np.sin(a * 8 + 1.8) + .047 * cloud
    dust = np.exp(-((b - ridge) / .14)**2) * np.clip(.36 + cloud, 0, 1)
    broad = np.exp(-(((a - .35) / .44)**2 + ((b - .52) / .51)**2))
    edge = np.clip(1 - .9 * ((a - .52)**2 + (b - .55)**2), .63, 1)
    raw = np.array([7., 15., 23.]) + broad[..., None] * [6, 13, 17]
    raw += dust[..., None] * [12, 22, 24] + cloud[..., None] * [1.6, 2.5, 3.]
    raw = raw * edge[..., None] + rng.normal(0, .6, (h, w, 1))
    im = Image.fromarray(np.uint8(np.clip(raw, 0, 255))).convert("RGB")
    d = ImageDraw.Draw(im, "RGBA")
    for i in range(3200):
        xx, yy = rng.integers(w), rng.integers(h)
        if i > 1500 and rng.random() > dust[yy, xx] * 1.4:
            continue
        alpha = int(rng.uniform(17, 104))
        r = rng.random()
        c = (164, 197, 208, alpha) if r < .83 else (233, 199, 149, alpha)
        if r > .975:
            d.line((xx - 3, yy, xx + 3, yy), fill=(*c[:3], 44))
            d.line((xx, yy - 3, xx, yy + 3), fill=(*c[:3], 44))
            d.point((xx, yy), fill=(230, 234, 220, 185))
        elif r > .86:
            d.ellipse((xx, yy, xx + 1, yy + 1), fill=c)
        else:
            d.point((xx, yy), fill=c)
    im.save(OUT / "sky.webp", quality=89, method=6)


palettes = [
    [(28, 73, 82), (66, 132, 140), (123, 177, 175), (199, 218, 194), (237, 225, 186)],
    [(65, 43, 48), (145, 86, 66), (199, 132, 85), (228, 175, 126), (244, 209, 153)],
    [(46, 65, 97), (84, 114, 148), (128, 162, 182), (197, 205, 200), (225, 224, 203)],
    [(59, 51, 80), (116, 98, 133), (167, 138, 157), (212, 185, 180), (238, 211, 174)],
    [(38, 75, 67), (83, 132, 96), (143, 174, 126), (194, 198, 141), (237, 215, 168)],
    [(69, 37, 47), (146, 72, 77), (198, 113, 97), (220, 159, 124), (245, 206, 157)],
    [(35, 58, 79), (65, 107, 139), (110, 156, 177), (180, 200, 201), (224, 223, 204)],
    [(77, 73, 72), (143, 137, 123), (186, 182, 158), (222, 209, 168), (245, 225, 185)],
]


def planet(i, surface=None, destination=None):
    rng = np.random.default_rng(681 + i * 712)
    rad = 251
    w, h = 940, 622
    py, px = np.mgrid[0:h, 0:w].astype("f")
    x, y = (px - (w - 1) / 2) / rad, (py - (h - 1) / 2) / rad
    r2 = x*x + y*y
    z = np.sqrt(np.maximum(0, 1 - r2))
    sphere = np.clip((1 - np.sqrt(r2)) * rad + .5, 0, 1)
    angle = math.radians([-19, 14, -26, 18, -15, -20, 22, -13][i])
    u = x * math.cos(angle) + y * math.sin(angle)
    v = -x * math.sin(angle) + y * math.cos(angle)
    q = [.27, .30, .20, .32, .22, .33, .28, .19][i]
    lat = np.arcsin(np.clip(v * math.sqrt(1 - q*q) - z*q, -1, 1))
    lon = np.arctan2(u, z * math.sqrt(1 - q*q) + v*q + 1e-6)
    s, t = lon.copy(), lat.copy()
    # Twist the cloud bands around anticyclones on the visible hemisphere.
    for cx, cy, radius, sign in [(-.49, .11, .225, 1), (.20, -.38, .16, -1),
                                  (.57, .20, .26, -1), (-.84, -.62, .12, 1),
                                  (-.06, .46, .13, 1), (.10, -.85, .11, -1)]:
        dx, dy = (s - cx - .04 * np.sin(i)), (t - cy)
        tangle = sign * 3.9 * np.exp(-(dx*dx/.99 + dy*dy*1.9) / (radius*radius))
        s, t = cx + .04*np.sin(i) + dx*np.cos(tangle) - dy*np.sin(tangle), cy + dx*np.sin(tangle) + dy*np.cos(tangle)
    n1 = noise((60, 64), rng, s * 3 + 24, t * 4 + 26)
    n2 = noise((80, 80), rng, s * 8 + n1 * 1.2, t * 10 + n1 * 1.8)
    n3 = noise((90, 90), rng, s * 23 + n2 * 1.3, t * 31 + n2 * 1.6)
    fine = noise((149, 211), rng, s * 69 + n3 * 1.2, t * 107 + n3)
    field = t + .046*n1 + .015*n2 + .005*n3
    stripe = .13*np.sin(field*18 + i) + .073*np.sin(field*45 + .5*n1) + .034*np.sin(field*120 + n2)
    val = .52 + stripe + .12*n1 + .067*n2 + .065*n3 + .034*fine + .09*np.sin(t*5.3 - .4)
    if i in (1, 4, 6):
        ridges = np.abs(np.sin(7.4*n1 + 1.5*n2 + .64*n3))
        val = .48 + .25*n1 + .13*n2 + .06*n3 + .038*fine + .12*(1-ridges)**3
        # An oblique chain of impact basins, drawn in surface coordinates.
        for _ in range(25):
            cx, cy = rng.uniform(-1.52, 1.42), rng.uniform(-1.18, 1.08)
            radius = rng.uniform(.015, .105)
            dx, dy = (lon-cx)*np.cos(cy), lat-cy
            distance = np.sqrt(dx*dx + dy*dy)/radius
            val += .16*np.exp(-((distance-1)/.11)**2)*(-.55*dx/radius-.8*dy/radius) - .039*np.exp(-(distance/.76)**4)
    soil = ramp(np.clip(val, 0, 1), palettes[i])
    light = np.array([-.58, -.57, .53])
    light /= np.linalg.norm(light)
    nl = x*light[0] + y*light[1] + z*light[2]
    shade = .109 + .90 * np.maximum(nl, 0)**.72 + .055*np.maximum(0, nl+.22)
    k = math.sqrt(1-q*q)/q
    lu = light[0]*math.cos(angle) + light[1]*math.sin(angle)
    lv = -light[0]*math.sin(angle) + light[1]*math.cos(angle)
    ray = (v*k-z)/(light[2]-lv*k)
    intersect = np.sqrt((u+ray*lu)**2 + ((v+ray*lv)/q)**2)
    outer = [1.78, 1.53, 1.75, 1.62, 1.39, 1.72, 1.49, 1.80][i]
    inner = [1.20, 1.40, 1.43, 1.20, 1.31, 1.38, 1.32, 1.19][i]
    density = np.clip((intersect-inner)*27, 0, 1)*np.clip((outer-intersect)*31, 0, 1)
    shade *= 1-.27*density*(ray>0)
    col = soil * shade[..., None]
    col += (np.maximum(0,1-z)**3 * np.clip((nl+.21)*1.3, .07, 1))[..., None] * [42, 64, 67]
    if surface is not None:
        col = surface(x, y, z, light, shade)
    ring_r = np.sqrt(u*u + (v/q)**2)
    ring_d = (ring_r-inner)/(outer-inner)
    stripes = .53 + .21*np.sin(ring_d*41) + .12*np.sin(ring_d*132+.2) + .09*np.sin(ring_d*315)
    stripes -= .54 * np.exp(-((ring_d-.64)/.029)**2) + .31*np.exp(-((ring_d-.20)/.014)**2)
    ring_a = np.clip((ring_r-inner)*rad*.9, 0, 1) * np.clip((outer-ring_r)*rad*.9, 0, 1) * np.clip(stripes+.14, .035, .90)
    ring_a *= np.where(r2<1, np.clip((v*k-z)*94+.5, 0, 1), 1)
    color_mix = np.clip(.25+.39*(1-ring_d)+.24*np.sin(ring_d*14), 0, 1)
    warm = np.array([221, 199, 158])
    cool = np.asarray(palettes[i][2])*.85
    ring_col = cool + (warm-cool)*color_mix[...,None]
    # Planetary shadow falls across the far side of the ring.
    ring_z = v*k
    projected = x*light[0] + y*light[1] + ring_z*light[2]
    shadow_distance = np.sqrt(np.maximum(0,x*x+y*y+ring_z*ring_z-projected*projected))
    ring_light = 1 - .72*(1-np.clip((shadow_distance-.93)/.12, 0, 1))*(projected<0)
    ring_col *= (ring_light*(.87+.17*np.clip(stripes, 0, 1)))[..., None]
    alpha = ring_a + sphere*(1-ring_a)
    rgb = (ring_col*ring_a[...,None] + col*(sphere*(1-ring_a))[...,None]) / np.maximum(alpha[...,None], .00001)
    rgba = np.dstack([np.clip(rgb, 0, 255), alpha*255]).astype(np.uint8)
    Image.fromarray(rgba).save(destination or OUT / f"body-{i+1}.webp", quality=88,
                               alpha_quality=94, method=6)


def mark():
    scale = 6
    image = Image.new("RGBA", (80*scale, 80*scale))
    draw = ImageDraw.Draw(image)

    def loop(start, end, rx, ry, tilt, color, width):
        points = []
        rotation = math.radians(tilt)
        for i in range(181):
            a = math.radians(start + (end-start)*i/180)
            x, y = rx*math.cos(a), ry*math.sin(a)
            px = 40 + x*math.cos(rotation) - y*math.sin(rotation)
            py = 40 + x*math.sin(rotation) + y*math.cos(rotation)
            points.append((round(px*scale), round(py*scale)))
        draw.line(points, fill=color, width=round(width*scale), joint="curve")

    loop(18, 319, 25, 25, 0, "#e8ece0", 3.5)
    loop(37, 342, 37.5, 10.2, -42, "#ffae70", 3.3)
    for x, y, radius in [(64, 16, 3.5), (40, 40, 3)]:
        bounds = ((x-radius)*scale, (y-radius)*scale, (x+radius)*scale, (y+radius)*scale)
        draw.ellipse(bounds, fill="#ffbd86")
    image.resize((128, 128), Image.Resampling.LANCZOS).save(OUT / "mark.png")


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    sky()
    for index in range(8):
        planet(index)
    mark()
