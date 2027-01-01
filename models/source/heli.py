"""Police helicopter airframe (rotor discs and lamps stay in the game). Usage: python3 heli.py OUT.glb TRIANGLES"""
from vlib import *

HULL, ENGINE = M('hull'), M('engine')
POD = [(-1.95, -.18, .02, .02, .02), (-1.75, -.16, .42, .34, .30), (-1.3, -.07, .74, .68, .55), (-.6, .0, .94, .88, .72), (.2, .03, .92, .9, .70), (.9, .10, .70, .72, .52), (1.5, .20, .36, .40, .28), (1.95, .25, .20, .22, .18)]
loft('pod', [(-y, z, w, u, d, 2.3) for y, z, w, u, d in POD][::-1], HULL, 40, 2)

def skin(y, a, grow=1.012):
    """Point on the pod surface; y forward, a measured from the right side upwards."""
    z, w, u, d = interp(POD, -y)
    c, s = math.cos(a), math.sin(a)
    return (math.copysign(abs(c) ** .87, c) * w * grow, y, z + math.copysign(abs(s) ** .87, s) * (u if s >= 0 else d) * grow)

def glazing(name, y0, y1, a0, a1):
    sheet(name, span(y0, y1, 14), lambda y, u: skin(y, a0 + (a1 - a0) * (u + 1) / 2, 1.018), GLASS, 20)
    for a in (a0, a1):
        tube(name + 'Frame', [skin(y, a, 1.022) for y in span(y0, y1, 8)], .022, HULL)
    for y in (y0, y1):
        tube(name + 'Post', [skin(y, a, 1.022) for a in span(a0, a1, 10)], .022, HULL)

glazing('screenL', .55, 1.80, math.radians(94), math.radians(178))
glazing('screenR', .55, 1.80, math.radians(2), math.radians(86))
glazing('chinL', .95, 1.72, math.radians(196), math.radians(246))
glazing('chinR', .95, 1.72, math.radians(294), math.radians(344))
for s, a in ((1, math.radians(8)), (-1, math.radians(132))):
    glazing('door', -.28, .42, a, a + math.radians(40))
    glazing('cabinRear', -.85, -.4, a + math.radians(3), a + math.radians(36))
for s in (-1, 1):
    tube('belt', [skin(y, math.pi / 2 - s * (math.pi / 2 + .22), 1.015) for y in span(-1.6, 1.5, 14)], .05, WHITE)
    for y in (.48, -.34):
        tube('doorGap', [skin(y, math.pi / 2 - s * a, 1.006) for a in span(.35, 2.5, 12)], .008, TRIM)
    box('doorHandle', (.05, .16, .05), (s * .95, -.2, -.1), CHROME, bevel=.015)
# engine cowling, intakes, exhausts and mast with its hub and links
loft('cowl', [(-1.25, .82, .2, .1, .1, 3), (-.8, .90, .42, .24, .2, 3.4), (.35, .93, .46, .27, .22, 3.4), (.75, .84, .3, .14, .12, 3)], HULL, 24, 2)
for s in (-1, 1):
    loft('intake', [(.5, .93, .09, .09, .09, 3), (.72, .93, .11, .11, .11, 3)], TRIM, 16, 1).location.x = s * .33
    tube('exhaust', [(s * .28, -1.05, .93), (s * .36, -1.45, 1.02)], .12, ENGINE, res=2)
    for i in range(4):
        box('louvre', (.02, .3, .018), (s * .47, -.25, .8 + i * .055), TRIM, bevel=.004)
tube('mast', [(0, 0, 1.12), (0, 0, 1.46)], .08, CHROME, res=1)
ball('hub', (.36, .36, .14), (0, 0, 1.44), STEEL, 24)
for i in range(4):
    a = math.tau * i / 4 + .4
    tube('pitchLink', [(math.cos(a) * .2, math.sin(a) * .2, 1.16), (math.cos(a) * .17, math.sin(a) * .17, 1.43)], .015, STEEL, res=1)
# tail boom, tailplane, fins, tail gearbox and guard
tube('boom', [(0, -1.6, .22), (0, -3.2, .27), (0, -4.75, .34)], .3, HULL, taper=[1, .65, .38])
loft('tailplane', [(-4.22, .27, .95, .022, .022, 2), (-4.05, .27, 1.02, .04, .03, 2), (-3.82, .27, .9, .012, .012, 2)], HULL, 24, 1)
for s in (-1, 1):
    panel('endplate', [(-4.28, -.02), (-4.2, .62), (-3.9, .55), (-3.84, .1)], lambda y, z: .99, s, WHITE, .035, .1)
panel('fin', [(-4.45, .35), (-5.0, 1.5), (-5.18, 1.48), (-4.9, .3), (-5.02, -.28), (-4.8, -.28), (-4.55, .2)], lambda y, z: .04, 1, WHITE, .08, .1)
ball('gearbox', (.18, .24, .24), (.12, -4.75, .45), STEEL, 20)
for z in (.22, .34):
    tube('driveCover', [(0, -1.8, z + .28), (0, -4.5, z + .14)], .022, HULL)
# skids, struts and step
for s in (-1, 1):
    X = s * .92
    tube('skid', [(X, 1.72, -.98), (X, 1.42, -1.2), (X, .6, -1.25), (X, -1.4, -1.24)], .055, ENGINE)
    for y in (.62, -.62):
        tube('strut', [(s * .5, y, -.55), (s * .82, y, -.92), (X, y, -1.23)], .048, ENGINE)
    tube('step', [(X * 1.05, .75, -.96), (X * 1.05, -.6, -.96)], .028, STEEL, res=1)
# searchlight gimbal, antennae, pitot
tube('yoke', [(-.22, 1.0, -.72), (-.24, 1.0, -.92), (.24, 1.0, -.92), (.22, 1.0, -.72)], .03, TRIM, res=1)
ball('searchlight', (.42, .40, .36), (0, 1.0, -.93), CHROME, 28)
ball('lens', (.26, .24, .1), (0, 1.03, -1.09), LAMP, 24)
ball('camera', (.24, .24, .22), (0, 1.55, -.62), TRIM, 20)
for y in (-2.4, -3.4):
    tube('whip', [(0, y, .5), (0, y - .18, .86)], .012, TRIM, res=1)
tube('pitot', [(.18, 1.7, -.38), (.2, 2.05, -.4)], .012, STEEL, res=1)
ball('beacon', (.12, .12, .09), (0, -4.6, .7), BRAKE, 14)
export(sys.argv[1], int(sys.argv[2]))
