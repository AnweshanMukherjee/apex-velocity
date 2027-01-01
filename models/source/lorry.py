"""Goods lorry. Usage: python3 lorry.py OUT.glb TRIANGLES"""
from vlib import *

CARGO = M('cargo')
# cab
FRONT = [(.85, 3.22), (1.15, 3.38), (1.75, 3.37), (1.9, 3.33), (2.75, 3.12), (2.9, 2.98), (2.99, 2.7)]
nose = lambda z: interp(FRONT, z)[0]
def flank(y, z):
    return 1.21 - .06 * max(0, z - 1.9) / 1.1 - .05 * max(0, y - 3.0) / .38
for s in (-1, 1):
    panel('cabSide', [(1.15, .72), (1.15, 2.98), (2.75, 2.98), (2.92, 2.88), (3.12, 2.72), (3.33, 1.9), (3.37, 1.15), (3.22, .85)] + [(2.35 + .7 * math.cos(a), .58 + .7 * math.sin(a)) for a in span(.2, math.pi - .2, 12)], flank, s, PAINT, .03, .14)
    panel('window', [(1.72, 1.98), (1.72, 2.74), (2.72, 2.74), (3.04, 2.0)], lambda y, z: flank(y, z) + .012, s, GLASS, .01, .2)
    tube('doorGap', [(s * (flank(y, z) + .008), y, z) for y, z in [(1.55, .95), (1.55, 2.85), (2.85, 2.85), (3.15, 1.9), (3.12, 1.2)]], .008, TRIM, res=1)
    box('doorHandle', (.05, .22, .06), (s * 1.25, 1.8, 1.72), CHROME, bevel=.02)
    box('step', (.28, .6, .07), (s * 1.1, 1.65, .6), STEEL, bevel=.02)
    tube('arch', [(s * 1.23, 2.35 - .71 * math.cos(a), .58 + .71 * math.sin(a)) for a in span(.15, math.pi - .15, 12)], .045, TRIM)
    for z, y in ((2.72, 3.05), (1.7, 3.33)):
        tube('mirrorArm', [(s * 1.18, y - .1, z), (s * 1.52, y + .12, 2.35)], .025, TRIM)
    loft('mirror', [(3.12, 2.35, .06, .2, .2, 4), (3.22, 2.35, .08, .23, .23, 4)], TRIM, 16, 1).location.x = s * 1.54
    box('headlamp', (.36, .06, .17), (s * .82, 3.44, 1.08), LAMP, bevel=.03)
    box('indicator', (.14, .06, .17), (s * 1.09, 3.42, 1.08), AMBER, bevel=.03)
    box('tailLamp', (.34, .06, .17), (s * .95, -2.84, .95), BRAKE, bevel=.02)
    box('flap', (.6, .05, .55), (s * .95, -2.72, .42), RUBBER, bevel=.01)
    box('marker', (.1, .05, .06), (s * 1.16, 2.93, 3.0), AMBER, bevel=.015)
sheet('front', span(.85, 2.99, 20), lambda z, u: (u * (flank(nose(z), z) + .002), nose(z) + .05 * (1 - u * u), z), PAINT, 20, .015)
sheet('windscreen', span(1.88, 2.78, 8), lambda z, u: (u * 1.04, nose(z) + .05 * (1 - u * u) + .045, z), GLASS, 20)
sheet('roof', span(1.15, 2.75, 10), lambda y, u: (u * flank(y, 2.98), y, 2.98 + .07 * (1 - u * u)), PAINT, 14)
sheet('cabBack', span(.72, 2.98, 10), lambda z, u: (u * flank(1.16, z), 1.15, z), PAINT, 10)
tube('screenSeal', [(x, nose(z) + .05 * (1 - (x / 1.17) ** 2) + .05, z) for x, z in [(-1.05, 1.88), (-1.03, 2.76), (0, 2.79), (1.03, 2.76), (1.05, 1.88), (0, 1.85)]], .022, TRIM, res=1, closed=True)
tube('screenBar', [(0, nose(1.9) + .1, 1.9), (0, nose(2.76) + .1, 2.76)], .016, TRIM)
for s in (-1, 1):
    tube('wiper', [(s * .6, nose(1.9) + .11, 1.88), (s * .16, nose(2.3) + .12, 2.34)], .012, TRIM)
box('grillePanel', (1.34, .05, .46), (0, 3.41, 1.4), TRIM, bevel=.04)
for i in range(5):
    tube('slat', [(-.62, 3.45, 1.24 + i * .085), (.62, 3.45, 1.24 + i * .085)], .017, CHROME)
box('visor', (2.2, .24, .07), (0, 3.04, 2.88), TRIM, (-.25, 0, 0), .02)
box('bumper', (2.46, .24, .3), (0, 3.34, .8), STEEL, bevel=.07)
box('plate', (.6, .012, .16), (0, 3.47, .8), YELLOW, bevel=.004)
# cargo body: ribbed sides, frame rails, rear doors with locking bars
box('cargo', (2.5, 3.6, 2.1), (0, -.95, 2.1), CARGO, bevel=.03)
for y in span(-2.5, .6, 10):
    for s in (-1, 1):
        box('rib', (.05, .1, 1.95), (s * 1.265, y, 2.1), CARGO, bevel=.015)
for z in (1.08, 3.14):
    for s in (-1, 1):
        box('railSide', (.08, 3.68, .13), (s * 1.26, -.95, z), PAINT, bevel=.02)
    for y in (-2.76, .86):
        box('railEnd', (2.6, .08, .13), (0, y, z), PAINT, bevel=.02)
for s in (-1, 1):
    for y in (-2.76, .86):
        box('corner', (.12, .12, 2.18), (s * 1.24, y, 2.11), PAINT, bevel=.025)
box('doorSplit', (.025, .02, 1.95), (0, -2.76, 2.1), TRIM, bevel=.004)
for x in (-.75, -.28, .28, .75):
    tube('lockBar', [(x, -2.79, 1.12), (x, -2.79, 3.08)], .02, STEEL)
    box('lockHandle', (.2, .03, .04), (x + .08, -2.82, 1.7), STEEL, bevel=.008)
    for z in (1.16, 3.04):
        box('keeper', (.09, .05, .06), (x, -2.79, z), STEEL, bevel=.01)
box('plateRear', (.6, .012, .16), (0, -2.86, .78), YELLOW, bevel=.004)
box('underrun', (2.4, .1, .14), (0, -2.76, .68), STEEL, bevel=.03)
for s in (-1, 1):
    box('chassis', (.14, 5.5, .24), (s * .5, .1, .86), TRIM, bevel=.02)
    box('sideGuard', (.04, 1.5, .08), (s * 1.18, .35, .62), STEEL, bevel=.012)
tube('fuelTank', [(-.9, -.1, .64), (-.9, .9, .64)], .27, STEEL, res=1)
for y in (.1, .7):
    tube('strap', [(-.9 + math.cos(a) * .278, y, .64 + math.sin(a) * .278) for a in span(0, math.tau, 12)[:-1]], .016, TRIM, closed=True)
tube('stack', [(.95, 1.02, .6), (.98, 1.02, 3.1)], .07, CHROME)
i = 0
for s in (-1, 1):
    for y, w in ((2.35, .34), (-.9, .42), (-2.05, .42)):
        wheel(i, s * 1.08, y, .55, w, 6); i += 1
export(sys.argv[1], int(sys.argv[2]))
