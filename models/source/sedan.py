"""Saloon car. Usage: python3 sedan.py OUT.glb TRIANGLES"""
from vlib import *

W = .93
# y, belt-line height, half width
HULL = [(-2.16, .84, .70), (-2.05, .98, .82), (-1.6, 1.04, .90), (-1.0, 1.05, .93), (0, 1.05, .93), (.9, 1.02, .93), (1.3, .99, .92), (1.8, .90, .86), (2.08, .80, .74), (2.16, .68, .66)]
top = lambda y: interp(HULL, y)[0]
half = lambda y: interp(HULL, y)[1]

def flank(y, z):
    """Body side: bulging at the waist, tucked in at the sill and shoulder, with a sharp crease."""
    belt = top(y)
    k = (z - .34) / (belt - .34)
    swell = 1 - .09 * max(0, .35 - k) / .35 - .075 * max(0, k - .72) / .28 + (.018 if .58 < k < .68 else 0)
    return half(y) * swell

outline = [(2.14, .40), (2.16, .68), (2.08, .79)] + [(y, top(y)) for y in (1.8, 1.3, .9, 0, -1.0, -1.6, -2.05)] + [(-2.16, .84), (-2.14, .36)]
for cy in (-1.34, 1.34):  # wheel arches, walked rear to front
    outline += [(cy - .48, .32)] + [(cy - .48 * math.cos(a), .40 + .48 * math.sin(a)) for a in span(0, math.pi, 14)] + [(cy + .48, .32)]
for s in (-1, 1):
    panel('side', outline, flank, s, PAINT, .02, .09)
    for cy in (-1.34, 1.34):
        tube('arch', [(s * (flank(cy - .49 * math.cos(a), .4 + .49 * math.sin(a)) + .006), cy - .49 * math.cos(a), .40 + .49 * math.sin(a)) for a in span(0, math.pi, 10)], .022, TRIM)
        tube('liner', [(s * .6, cy - .5 * math.cos(a), .40 + .5 * math.sin(a)) for a in span(0, math.pi, 8)], .09, TRIM)
    # door gaps, handles, belt moulding, sill, mirrors
    for y in (.93, -.05, -.98):
        tube('gap', [(s * (flank(y, z) + .002), y + (z - .7) * .06, z) for z in span(.44, top(y) - .02, 6)], .004, TRIM)
    for y in (.16, -.75):
        box('handle', (.035, .17, .036), (s * (flank(y, .9) + .012), y, .9), CHROME, bevel=.012)
    tube('belt', [(s * (flank(y, top(y) - .005) + .006), y, top(y) - .005) for y in span(-1.5, 1.1, 10)], .012, CHROME)
    tube('sill', [(s * (half(y) - .06), y, .35) for y in span(-.85, .85, 4)], .05, TRIM)
    tube('mirrorArm', [(s * .86, .86, 1.06), (s * 1.02, .84, 1.12)], .022, TRIM)
    loft('mirror', [(.78, 1.15, .04, .04, .04, 2.5), (.83, 1.15, .1, .065, .055, 2.8), (.9, 1.145, .06, .04, .04, 2.4)], PAINT, 14, 2).location.x = s * 1.07
    box('mirrorGlass', (.16, .008, .09), (s * 1.07, .778, 1.15), STEEL, bevel=.003)
    tube('mirrorInd', [(s * 1.0, .905, 1.14), (s * 1.16, .87, 1.14)], .008, AMBER)

# bonnet, boot lid and scuttle with a raised centre
def deck(y, u):
    return (u * (flank(y, top(y)) - .004), y, top(y) + .055 * (1 - u * u) - .004 + (.012 if .38 < abs(u) < .52 and y > .95 else 0))
sheet('bonnet', span(.86, 2.08, 14), deck, PAINT)
sheet('boot', span(-2.06, -1.3, 8), deck, PAINT)
sheet('shelf', span(-1.32, .9, 10), lambda y, u: (u * (flank(y, top(y)) - .004), y, top(y) - .01), TRIM)
# front and rear faces and underside
def face(name, y_of, z0, z1, width, mat):
    sheet(name, span(z0, z1, 8), lambda z, u: (u * width(z), y_of(z, u), z), mat)
face('nose', lambda z, u: 2.17 - .07 * u * u - max(0, z - .68) * .6, .34, .80, lambda z: .66 + .02 * (.8 - z), PAINT)
face('tailFace', lambda z, u: -2.17 + .05 * u * u, .34, .90, lambda z: .70, PAINT)
sheet('floor', span(-2.1, 2.1, 12), lambda y, u: (u * .6, y, .33), TRIM)
sheet('cornerF', span(.34, .8, 6), lambda z, u: ((.66 if u > 0 else -.66) + (.02 if u > 0 else -.02) * abs(u), 2.1 - max(0, z - .68) * .6, z), PAINT, 2)

# glasshouse: windscreen, rear screen and side glass, then roof and pillars
ROOF = [(-1.38, 1.02, .82), (-1.1, 1.24, .76), (-.72, 1.52, .69), (-.35, 1.63, .66), (.15, 1.65, .66), (.45, 1.60, .67), (.75, 1.40, .72), (1.08, 1.04, .82)]
roofz = lambda y: interp(ROOF, y)[0]
roofw = lambda y: interp(ROOF, y)[1]
def cabin(y, u):
    a = abs(u)
    if a < .8:
        return (u / .8 * roofw(y), y, roofz(y) + .045 * (1 - (u / .8) ** 2))
    k = (a - .8) / .2
    base = .87
    return (math.copysign(roofw(y) + (base - roofw(y)) * k, u), y, roofz(y) + (min(roofz(y), top(y)) - roofz(y)) * k)
sheet('glasshouse', span(-1.38, 1.08, 30), cabin, GLASS, 20)
sheet('roof', span(-.62, .34, 12), lambda y, u: ((cabin(y, u * .8)[0]) * 1.012, y, cabin(y, u * .8)[2] + .008), PAINT, 16, .012)
for s in (-1, 1):
    tube('aPillar', [(cabin(y, s)[0] * (1 - .2 * (y > 10)), y, cabin(y, s * .8)[2]) if False else (s * roofw(y) * 1.005, y, roofz(y)) for y in (1.08, .75, .45, .15, -.35, -.72, -1.1, -1.38)], .026, PAINT)
    tube('bPillar', [(s * .865, .0, 1.03), (s * .67, .02, 1.64)], .04, TRIM)
    tube('cPillar', [(s * .865, -.95, 1.04), (s * .73, -.88, 1.38)], .06, PAINT)
    tube('wiper', [(s * .55, 1.07, 1.08), (s * .06, .93, 1.22)], .008, TRIM)
    box('seat', (.38, .14, .5), (s * .36, -.05, 1.12), LEATHER, (.18, 0, 0), .06)
    # lamps
    loft('headlamp', [(2.06, .70, .13, .055, .05, 3), (2.145, .69, .15, .06, .055, 3), (2.16, .69, .11, .04, .036, 3)], LAMP, 16, 1).location.x = s * .5
    loft('headSurround', [(2.03, .70, .17, .08, .072, 4), (2.14, .69, .175, .08, .07, 4)], CHROME, 16, 1).location.x = s * .5
    box('frontInd', (.08, .03, .07), (s * .69, 2.09, .69), AMBER, bevel=.015)
    box('tailLamp', (.34, .05, .13), (s * .52, -2.18, .82), BRAKE, bevel=.025)
    box('reverse', (.1, .05, .05), (s * .34, -2.185, .78), WHITE, bevel=.012)
    box('fog', (.17, .05, .07), (s * .55, 2.16, .44), LAMP, bevel=.02)
for i in range(5):
    tube('grille', [(-.3, 2.185, .58 + i * .045), (.3, 2.185, .58 + i * .045)], .008, CHROME)
box('grilleBack', (.66, .03, .26), (0, 2.16, .67), TRIM, bevel=.03)
revolve('badge', [(-.004, 0), (-.004, .045), (.004, .045), (.004, 0)], CHROME, 24).rotation_euler = (0, 0, math.pi / 2)
bpy.data.objects['badge'].location = (0, 2.2, .76)
for y, k in ((2.12, 1), (-2.12, -1)):
    loft('bumper', [(y - .12, .45, .84, .1, .1, 5), (y, .45, .86, .11, .12, 5), (y + .08 * k, .45, .66, .07, .09, 4)] if k > 0 else [(y - .08, .45, .66, .07, .09, 4), (y, .45, .86, .11, .12, 5), (y + .12, .45, .84, .1, .1, 5)], TRIM, 24, 1)
    box('plate', (.52, .012, .13), (0, y + .095 * k, .50 if k > 0 else .66), WHITE if k > 0 else YELLOW, bevel=.004)
tube('exhaust', [(.5, -1.9, .34), (.52, -2.24, .34)], .045, CHROME)
tube('antenna', [(.3, -.55, 1.68), (.34, -.85, 1.86)], .007, TRIM)
for i, (x, y) in enumerate([(-.82, -1.34), (.82, -1.34), (-.82, 1.34), (.82, 1.34)]):
    wheel(i, x, y, .39, .27)
export(sys.argv[1], int(sys.argv[2]))
