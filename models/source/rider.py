"""Rider parts: helmet, torso, hips, limbs, gloves and boots. Usage: python3 rider.py OUT.glb TRIANGLES"""
from lib import *

JACKET, JEANS, HELMET = M('jacket'), M('jeans'), M('helmet')
VISOR, LEATHER, DARK, STRIPE, STEEL = M('visor'), M('leather'), M('carbon'), M('stripe'), M('steel')

def lathe(name, rows, mat, parent, n=28, squash=1.0, folds=()):
    """Turn (z, radius) rows about the vertical axis; folds are (z, depth) creases in cloth."""
    v, f = [], []
    for k, (z, r) in enumerate(rows):
        for i in range(n):
            a = math.tau * i / n
            rr = r + sum(d * math.exp(-((z - c - .012 * math.sin(a * 3 + c * 40)) / .016) ** 2) for c, d in folds)
            v.append((math.cos(a) * rr, math.sin(a) * rr * squash, z))
    for k in range(len(rows) - 1):
        for i in range(n):
            a = k * n + i; b = k * n + (i + 1) % n
            f.append((a, b, b + n, a + n))
    f.append(tuple(range(n))[::-1]); f.append(tuple((len(rows) - 1) * n + i for i in range(n)))
    return obj(name, v, f, mat, parent)

def limb(name, top, bottom, mat, pad, cuff):
    """One unit long: +0.5 is the body end, -0.5 the far end."""
    p = empty(name, (0, 0, 0))
    rows = []
    for i in range(41):
        t = i / 40
        r = bottom + (top - bottom) * t + math.sin(t * math.pi) * .01
        cap = min(1, math.sqrt(max(0, (t + .04) / .14)), math.sqrt(max(0, (1.04 - t) / .14)))
        rows.append(((t - .5) * 1.08, r * cap))
    lathe(name + 'Cloth', rows, mat, p, folds=((-.36, .006), (-.29, -.004), (.3, .005), (.37, -.004), (.02, .003)))
    for z in (-.4, .4):  # stitched seams
        lathe(name + 'Seam', [(z - .006, bottom + (top - bottom) * (z + .5) + .011), (z + .006, bottom + (top - bottom) * (z + .5) + .011)], DARK, p)
    if pad:
        lathe(name + 'Armour', [(-.48, bottom + .004), (-.45, bottom + .018), (-.36, bottom + .02), (-.32, bottom + .006)], LEATHER, p)
    if cuff:
        lathe(name + 'Cuff', [(-.53, bottom * .9), (-.52, bottom + .008), (-.47, bottom + .01), (-.46, bottom * .9)], LEATHER, p)

limb('upperArm', .105, .076, JACKET, False, False)
limb('foreArm', .078, .052, JACKET, True, True)
limb('thigh', .13, .087, JEANS, False, False)
limb('shin', .09, .063, JEANS, True, True)

# torso: back is -Y, neck is +Z
chest = empty('chest', (0, 0, 0))
loft_rows = [(-.52, .15, .11), (-.40, .185, .13), (-.22, .175, .12), (-.05, .19, .13), (.14, .235, .15), (.30, .285, .155), (.40, .27, .135), (.47, .16, .11), (.52, .07, .075)]
v, f, n = [], [], 32
for z, w, d in loft_rows:
    for i in range(n):
        a = math.tau * i / n; c, s = math.cos(a), math.sin(a)
        v.append((math.copysign(abs(c) ** .8, c) * w, math.copysign(abs(s) ** .8, s) * d, z))
for k in range(len(loft_rows) - 1):
    for i in range(n):
        a = k * n + i; b = k * n + (i + 1) % n
        f.append((a, b, b + n, a + n))
f += [tuple(range(n))[::-1], tuple((len(loft_rows) - 1) * n + i for i in range(n))]
obj('torso', v, f, JACKET, chest, True, 1)

def back(z):
    """Depth of the jacket's back at height z."""
    for (z0, _, d0), (z1, _, d1) in zip(loft_rows, loft_rows[1:]):
        if z0 <= z <= z1:
            return d0 + (d1 - d0) * (z - z0) / (z1 - z0)
    return .1

# moulded hump, spine protector plates, reflective bands, shoulder armour, seams, collar, belt
ball('hump', (.17, .09, .2), (0, -.135, .25), LEATHER, 24, chest)
for i in range(6):
    z = .1 - i * .07
    loft('plate', [(-back(z) - .012, z, .03, .012, .012, 3), (-back(z) + .004, z, .075 - i * .004, .028, .028, 3)], LEATHER, 14, 1, chest)
for s in (-1, 1):
    ball('shoulder', (.15, .19, .11), (s * .225, -.01, .37), LEATHER, 24, chest)
    ball('shoulderCap', (.09, .12, .05), (s * .245, -.015, .42), DARK, 16, chest)
    tube('seam', [(s * .06, -back(.42) + .005, .44), (s * .13, -back(.2) - .004, .2), (s * .09, -back(-.1) - .004, -.1), (s * .12, -back(-.4) - .004, -.4)], .005, DARK, chest)
    tube('band', [(s * .09, -back(.17) - .006, .17), (s * .19, -back(.17) + .03, .18)], .011, STRIPE, chest)
    tube('zip', [(s * .09, back(.4) + .002, .42), (s * .03, back(.0) + .004, 0), (s * .02, back(-.4) + .002, -.44)], .004, STEEL, chest)
tube('collar', [(math.cos(a) * .082, math.sin(a) * .082, .515) for a in [i * math.tau / 10 for i in range(10)]], .022, DARK, chest, closed=True)
tube('belt', [(math.cos(a) * .17, math.sin(a) * .123, -.42) for a in [i * math.tau / 16 for i in range(16)]], .02, LEATHER, chest, closed=True)
lathe('neck', [(.48, .062), (.62, .058)], DARK, chest)

hips = empty('hips', (0, 0, 0))
loft('pelvis', [(-.15, .0, .1, .06, .08, 3), (-.07, .0, .175, .1, .11, 2.6), (.06, .0, .165, .11, .11, 2.6), (.16, -.01, .11, .07, .08, 2.5)], JEANS, 20, 2, hips)
for s in (-1, 1):
    loft('pocket', [(-.165, .0, .04, .04, .04, 4), (-.14, .0, .05, .05, .05, 4)], JEANS, 14, 1, hips)
    bpy.context.scene.collection.objects[-1].location.x = s * .08

# helmet, facing +Y
head = empty('helmet', (0, 0, 0))

def shell(lon, lat, grow=1.0):
    front = max(0, math.sin(lon))
    chin = 1 + .11 * front * max(0, -math.sin(lat))
    x = math.cos(lat) * math.cos(lon) * .198 * grow
    y = math.cos(lat) * math.sin(lon) * .222 * chin * grow
    z = math.sin(lat) * .196 * grow
    return (x, y, max(z, -.15 + .025 * -math.sin(lon) * 1))

def patch(name, lon0, lon1, lat0, lat1, mat, grow, nu=40, nv=12):
    v = [shell(lon0 + (lon1 - lon0) * i / nu, lat0 + (lat1 - lat0) * j / nv, grow) for j in range(nv + 1) for i in range(nu + 1)]
    f = [(j * (nu + 1) + i, j * (nu + 1) + i + 1, (j + 1) * (nu + 1) + i + 1, (j + 1) * (nu + 1) + i) for j in range(nv) for i in range(nu)]
    return obj(name, v, f, mat, head)

patch('shell', 0, math.tau, -1.45, math.pi / 2, HELMET, 1.0, 56, 30)
patch('visorSeal', math.radians(16), math.radians(164), -.25, .37, DARK, 1.012)
patch('visor', math.radians(21), math.radians(159), -.19, .31, VISOR, 1.026)
patch('stripe', math.radians(262), math.radians(278), -.3, 1.5, STRIPE, 1.008, 6, 30)
patch('crest', math.radians(82), math.radians(98), .42, 1.5, STRIPE, 1.008, 6, 20)
for lon in (248, 292):
    patch('flash', math.radians(lon - 5), math.radians(lon + 5), -.2, .9, DARK, 1.01, 4, 20)
for s in (-1, 1):
    ball('pivot', (.018, .065, .065), (s * .197, .045, .02), DARK, 20, head)
    ball('screw', (.012, .022, .022), (s * .207, .045, .02), STEEL, 12, head)
    for i in range(3):
        box('vent', (.016, .05, .007), (s * .04, -.15 - i * .018, .135 - i * .03), DARK, (.65, 0, 0), .003, head)
    box('chinVent', (.035, .012, .016), (s * .045, .232, -.095), DARK, (0, 0, -s * .2), .004, head)
loft('spoiler', [(-.245, .065, .03, .006, .006, 2), (-.2, .08, .085, .018, .02, 2.5), (-.14, .095, .07, .01, .02, 2.5)], DARK, 14, 1, head)
tube('neckRoll', [(math.cos(a) * .13, math.sin(a) * .145 - .01, -.15) for a in [i * math.tau / 16 for i in range(16)]], .022, LEATHER, head, closed=True)

# glove wrapped round a bar along X
hand = empty('hand', (0, 0, 0))
loft('palm', [(-.085, .012, .042, .028, .028, 2.6), (-.04, .022, .056, .032, .026, 2.6), (.012, .03, .058, .028, .022, 3)], LEATHER, 16, 2, hand)
for i in range(4):
    x = -.043 + i * .029
    tube('finger', [(x, .0, .045), (x, .036, .032), (x, .045, -.005), (x, .022, -.033)], .0145, LEATHER, hand, 5, [1.05, 1, .92, .8])
    ball('knuckle', (.022, .03, .018), (x, .018, .054), DARK, 12, hand)
tube('thumb', [(.05, -.035, .0), (.045, .005, -.034), (.015, .025, -.036)], .017, LEATHER, hand, 5)
loft('wrist', [(-.12, .01, .045, .036, .036, 2.4), (-.078, .012, .047, .033, .033, 2.4)], DARK, 16, 1, hand)

# boot: toe points +Y
boot = empty('boot', (0, 0, 0))
loft('foot', [(-.09, -.025, .055, .055, .055, 2.5), (-.02, -.02, .07, .075, .06, 2.8), (.08, -.04, .068, .05, .042, 2.8), (.17, -.052, .055, .032, .03, 2.4)], LEATHER, 18, 2, boot)
loft('sole', [(-.105, -.082, .056, .012, .016, 4), (.04, -.083, .068, .012, .016, 4), (.178, -.082, .05, .012, .014, 3)], M('rubber'), 16, 1, boot)
lathe('ankle', [(-.02, .066), (.06, .068), (.12, .074), (.135, .06)], LEATHER, boot)
for z in (.035, .09):
    tube('strap', [(math.cos(a) * .072, math.sin(a) * .072, z) for a in [i * math.tau / 10 for i in range(10)]], .008, DARK, boot, closed=True)
ball('toeSlider', (.025, .07, .035), (.062, .09, -.055), STEEL, 14, boot)

export(sys.argv[1], int(sys.argv[2]))
