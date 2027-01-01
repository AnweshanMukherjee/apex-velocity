"""Indian auto rickshaw. Usage: python3 auto.py OUT.glb TRIANGLES"""
from vlib import *

def flank(y, z):
    return .71 - .22 * max(0, y - .5) - .02 * max(0, z - .8)

rear = [(-1.24, .50), (-1.26, 1.20), (-.58, 1.24), (-.52, .80), (-.12, .74), (-.1, .42)]
for s in (-1, 1):
    panel('tub', [(-1.24, .62), (-1.26, 1.20), (-.56, 1.24), (-.50, .80), (.70, .76), (.84, 1.18), (1.06, 1.12), (1.14, .72), (.96, .40), (-.3, .36), (-.42, .40)] + [(-.78 - .38 * math.cos(a), .34 + .38 * math.sin(a)) for a in span(.25, math.pi - .25, 10)][::-1], flank, s, PAINT, .02, .08)
    tube('stripe', [(s * (flank(y, .68) + .016), y, .68) for y in span(-.4, 1.04, 6)], .018, YELLOW)
    tube('arch', [(s * .72, -.78 - .39 * math.cos(a), .34 + .39 * math.sin(a)) for a in span(.2, math.pi - .2, 10)], .022, TRIM)
    # hood frame, grab rails and canvas quarter panels
    tube('frontPost', [(s * .6, .84, 1.16), (s * .61, .70, 1.55), (s * .6, .58, 1.92)], .022, TRIM)
    tube('midPost', [(s * .69, -.52, 1.2), (s * .66, -.48, 1.95)], .02, TRIM)
    tube('rail', [(s * .71, .68, .8), (s * .72, .1, 1.02), (s * .71, -.5, 1.18)], .016, CHROME)
    panel('quarter', [(-1.24, 1.2), (-1.18, 1.86), (-.5, 1.93), (-.54, 1.22)], lambda y, z: .695 - .1 * max(0, z - 1.5), s, YELLOW, .014, .1)
    tube('mirrorArm', [(s * .6, .82, 1.3), (s * .8, .88, 1.42)], .01, TRIM)
    loft('mirror', [(.86, 1.45, .04, .06, .06, 3), (.895, 1.45, .055, .08, .08, 3)], TRIM, 14, 1).location.x = s * .82
    box('tailLamp', (.14, .04, .2), (s * .55, -1.28, .92), BRAKE, bevel=.025)
    box('tailInd', (.14, .04, .07), (s * .55, -1.28, 1.08), AMBER, bevel=.02)
    box('frontInd', (.08, .05, .07), (s * .42, 1.14, .98), AMBER, bevel=.02)

sheet('back', span(.5, 1.22, 8), lambda z, u: (u * .70, -1.25 - .03 * (1 - u * u), z), PAINT, 16, .012)
sheet('backHood', span(1.2, 1.88, 8), lambda z, u: (u * (.70 - .1 * max(0, z - 1.5)), -1.23 + .06 * max(0, z - 1.2) - .03 * (1 - u * u), z), YELLOW, 16, .012)
box('rearWindow', (.72, .02, .26), (0, -1.24, 1.55), GLASS, bevel=.05)
# canopy with a soft crown and a front visor
ROOF = [(-1.2, 1.84), (-.9, 2.02), (0, 2.08), (.55, 2.02), (.78, 1.90)]
sheet('canopy', span(-1.2, .78, 18), lambda y, u: (u * .70, y, interp(ROOF, y)[0] + .08 * (1 - u * u) - .06 * abs(u) ** 8), YELLOW, 18, .02)
for y in (-.45, .2, .6):
    tube('bow', [(u * .715, y, interp(ROOF, y)[0] + .08 * (1 - u * u) - .05 * abs(u) ** 8) for u in span(-1, 1, 8)], .012, TRIM)
sheet('dash', span(.86, 1.12, 5), lambda y, u: (u * (flank(y, 1.1) - .02), y, 1.17 - (y - .86) * .3 + .03 * (1 - u * u)), PAINT, 12, .012)
sheet('apron', span(.40, 1.14, 10), lambda z, u: (u * (.34 + .18 * max(0, .9 - z)), 1.10 + .08 * (1 - u * u) - .3 * max(0, .6 - z), z), PAINT, 14, .012)
sheet('floor', span(-1.2, .95, 10), lambda y, u: (u * .66, y, .40), TRIM)
# windscreen, frame and wiper
sheet('screen', span(1.2, 1.86, 8), lambda z, u: (u * .56, .86 - (z - 1.2) * .38 + .05 * (1 - u * u), z), GLASS, 14)
tube('screenFrame', [(x, .86 - (z - 1.2) * .38, z) for x, z in [(-.57, 1.19), (-.57, 1.86), (0, 1.89), (.57, 1.86), (.57, 1.19), (0, 1.18)]], .024, TRIM, res=1, closed=True)
tube('wiper', [(0, .93, 1.21), (.24, .84, 1.5)], .008, TRIM)
# passenger bench, driver's saddle, handlebar, meter
box('bench', (1.16, .38, .16), (0, -.72, .90), LEATHER, bevel=.06)
box('benchBack', (1.16, .14, .5), (0, -.98, 1.18), LEATHER, (.12, 0, 0), .06)
box('benchBase', (1.2, .42, .3), (0, -.75, .66), PAINT, bevel=.03)
box('saddle', (.42, .36, .13), (0, .14, .92), LEATHER, bevel=.05)
box('saddleBase', (.46, .34, .44), (0, .14, .62), TRIM, bevel=.04)
tube('column', [(0, .98, .6), (0, .78, 1.12)], .03, TRIM)
tube('bars', [(-.3, .66, 1.16), (-.16, .77, 1.14), (.16, .77, 1.14), (.3, .66, 1.16)], .018, CHROME)
for s in (-1, 1):
    tube('grip', [(s * .27, .68, 1.157), (s * .34, .63, 1.166)], .027, RUBBER)
box('meter', (.13, .09, .12), (-.44, .88, 1.30), STEEL, bevel=.02)
# front end: headlamp, bumper, mudguard, fork; rear engine bay
revolve('lampShell', [(-.07, 0), (-.07, .1), (.05, .12), (.06, 0)], CHROME, 28).rotation_euler = (0, 0, math.pi / 2)
bpy.data.objects['lampShell'].location = (0, 1.20, 1.00)
ball('lamp', (.19, .06, .19), (0, 1.27, 1.0), LAMP, 28)
for s in (-1, 1):
    tube('fork', [(s * .11, 1.22, .34), (s * .09, 1.08, .82)], .028, CHROME)
loft('frontGuard', [(.93, .55, .09, .02, .01, 2.4), (1.04, .70, .13, .05, .02, 2.6), (1.22, .73, .13, .05, .02, 2.6), (1.40, .62, .11, .025, .012, 2.4)], PAINT, 18, 2)
tube('bumper', [(-.5, 1.06, .46), (-.2, 1.22, .46), (.2, 1.22, .46), (.5, 1.06, .46)], .025, CHROME)
tube('rearBumper', [(-.72, -1.22, .46), (-.6, -1.34, .46), (.6, -1.34, .46), (.72, -1.22, .46)], .025, CHROME)
for i in range(7):
    box('louvre', (.74, .02, .022), (0, -1.285, .60 + i * .042), TRIM, bevel=.006)
box('plate', (.44, .012, .16), (0, -1.30, 1.10), YELLOW, bevel=.004)
tube('exhaust', [(-.4, -1.1, .36), (-.42, -1.36, .36)], .035, CHROME)
wheel(0, -.66, -.78, .34, .2, 4)
wheel(1, .66, -.78, .34, .2, 4)
wheel(2, 0, 1.22, .34, .16, 4)
export(sys.argv[1], int(sys.argv[2]))
