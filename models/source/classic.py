"""Classic roadster. Usage: python3 classic.py OUT.glb TRIANGLES"""
from lib import *

PAINT = M('paint')
WHITE = M('white')
CARBON = M('carbon')
RUBBER = M('rubber')
ALLOY = M('alloy')
STEEL = M('steel')
GOLD = M('gold')
TITAN = M('titanium')
ENGINE = M('engine')
LEATHER = M('leather')
GLASS = M('screen')
LAMP = M('headlight')
TAIL = M('tail')
AMBER = M('indicator')

CHROME = M('chrome')

def wheel(name, y, width, front):
    """Wire-spoked wheel."""
    hub = empty(name, (0, y, .31))
    R, w = .31, width / 2
    prof = [(-w * .7, .232), (-w * .98, .255), (-w, .272), (-w * .82, .294), (-w * .45, .307), (0, R), (w * .45, .307), (w * .82, .294), (w, .272), (w * .98, .255), (w * .7, .232), (0, .236)]
    revolve(name + 'Tyre', prof, RUBBER, 72, parent=hub)
    for k in (-.4, 0, .4):
        tube(name + 'Rib', [(k * w, math.cos(a) * (R - abs(k) * .006), math.sin(a) * (R - abs(k) * .006)) for a in [i * math.tau / 24 for i in range(24)]], .0025, CARBON, hub, 4, closed=True)
    revolve(name + 'Rim', [(-w * .8, .236), (-w * .8, .22), (-w * .4, .212), (w * .4, .212), (w * .8, .22), (w * .8, .236), (w * .6, .228), (-w * .6, .228)], CHROME, 64, parent=hub, smooth=False)
    for i in range(36):
        a = math.tau * i / 36; side = 1 if i % 2 else -1; b = a + (.75 if i % 4 < 2 else -.75)
        tube(name + 'Spoke', [(side * .05, math.cos(a) * .055, math.sin(a) * .055), (side * .008, math.cos(b) * .215, math.sin(b) * .215)], .0028, STEEL, hub, 2)
    revolve(name + 'Hub', [(-.062, .02), (-.062, .066), (-.04, .066), (-.03, .042), (.03, .042), (.04, .066), (.062, .066), (.062, .02)], ALLOY, 32, parent=hub)
    revolve(name + 'Drum', [(-.012, 0), (-.012, .085), (.012, .085), (.012, 0)], ALLOY, 32, -.05 if front else .05, hub)

wheel('wheelFront', .71, .095, True)
wheel('wheelRear', -.71, .115, False)

def fender(name, y, a0, a1, r=.345, w=.075):
    """Deep steel mudguard following the tyre."""
    sections = []
    for i in range(9):
        a = a0 + (a1 - a0) * i / 8
        sections.append((y + math.cos(a) * r, .31 + math.sin(a) * r, w * (.75 if i in (0, 8) else 1), .018, .006, 2.2))
    loft(name, sections, PAINT, 14, 2)
fender('frontGuard', .71, math.radians(28), math.radians(158))
fender('rearGuard', -.71, math.radians(32), math.radians(176), .35, .085)

for s in (-1, 1):
    X = s * .085
    tube('fork', [(X, .71, .31), (X, .565, .68)], .03, ALLOY)
    tube('stanchion', [(X, .575, .65), (X, .475, .92)], .019, CHROME)
    tube('shroud', [(X, .52, .80), (X, .475, .92)], .028, PAINT)
    tube('cradle', [(s * .045, .45, .86), (s * .11, .33, .55), (s * .115, .22, .28), (s * .12, -.16, .27), (s * .115, -.24, .5)], .019, CARBON)
    tube('backbone', [(s * .03, .46, .91), (s * .07, .1, .80), (s * .09, -.3, .76), (s * .08, -.86, .79)], .018, CARBON)
    tube('swingarm', [(s * .095, -.2, .42), (s * .095, -.71, .31)], .024, CARBON)
    tube('shockBody', [(s * .13, -.71, .33), (s * .135, -.59, .56)], .022, CHROME)
    for i in range(9):
        z = .54 + i * .026; y = -.605 + i * .0125
        tube('spring', [(s * .135 + math.cos(a) * .034, y + math.sin(a) * .034, z + .004 * a) for a in [k * math.tau / 10 for k in range(10)]], .006, STEEL, res=3, closed=True)
    tube('shockTop', [(s * .135, -.59, .56), (s * .11, -.5, .77)], .014, CHROME)
    tube('bar', [(0, .47, .965), (s * .12, .46, .975), (s * .22, .425, 1.04), (s * .33, .40, 1.045)], .013, CHROME)
    tube('grip', [(s * .27, .41, 1.044), (s * .37, .395, 1.046)], .022, RUBBER)
    tube('lever', [(s * .25, .455, 1.05), (s * .32, .465, 1.046), (s * .36, .43, 1.04)], .006, CHROME)
    tube('mirrorStalk', [(s * .2, .43, 1.035), (s * .27, .47, 1.12), (s * .31, .46, 1.18)], .006, CHROME)
    loft('mirror', [(.445, 1.19, .03, .02, .02, 2), (.465, 1.19, .062, .044, .044, 2), (.487, 1.19, .03, .02, .02, 2)], CHROME, 16, 1).location.x = s * .31
    tube('indStalk', [(s * .04, .60, .83), (s * .14, .61, .83)], .008, CHROME)
    ball('indicatorF', (.06, .075, .055), (s * .165, .61, .83), AMBER, 16)
    tube('indStalkR', [(s * .04, -.93, .72), (s * .13, -.94, .72)], .008, CHROME)
    ball('indicatorR', (.06, .075, .055), (s * .155, -.94, .72), AMBER, 16)
    tube('peg', [(s * .12, .02, .36), (s * .25, .02, .36)], .016, RUBBER)
    tube('pillionPeg', [(s * .1, -.42, .5), (s * .2, -.43, .48)], .012, RUBBER)
    loft('sideBox', [(-.12, .60, .012, .06, .07, 3), (-.22, .60, .032, .095, .1, 3), (-.38, .61, .022, .07, .075, 3)], PAINT, 14, 2).location.x = s * .125
    revolve('badge', [(-.004, 0), (-.004, .03), (.004, .03), (.004, 0)], CHROME, 24, s * .16).location = (0, -.23, .61)
    tube('tankCoach', [(s * .152, .34, .975), (s * .182, .16, .968), (s * .14, -.02, .93)], .004, STEEL)
    ball('kneePad', (.02, .2, .09), (s * .158, .06, .92), RUBBER, 18)

# air-cooled single: finned barrel, head, round covers
loft('crankcase', [(-.16, .37, .08, .08, .08, 3), (0, .36, .12, .11, .1, 3), (.18, .36, .08, .07, .08, 2.5)], ENGINE, 16, 2)
for s, r in ((-1, .1), (1, .085)):
    revolve('cover', [(-.018, 0), (-.018, r), (.006, r), (.022, r * .7), (.028, 0)] if s > 0 else [(.018, 0), (.018, r), (-.006, r), (-.022, r * .7), (-.028, 0)], CHROME, 40, s * .14).location = (0, -.03, .37)
    for i in range(6):
        a = math.tau * i / 6
        ball('bolt', (.014, .014, .014), (s * .165, -.03 + math.cos(a) * r * .84, .37 + math.sin(a) * r * .84), STEEL, 8)
tube('barrel', [(0, .06, .43), (0, .12, .66)], .062, ENGINE)
for i in range(11):
    z = .47 + i * .022; y = .072 + i * .0047
    r = .098 if i < 8 else .11
    loft('fin', [(y - r, z + r * .2, r * .45, .004, .004, 4), (y, z, r * 1.25, .004, .004, 2.5), (y + r, z - r * .2, r * .45, .004, .004, 4)], ALLOY, 16, 0)
tube('plugWire', [(.07, .14, .68), (.13, .22, .66), (.07, .3, .78)], .006, RUBBER)
ball('carb', (.08, .09, .09), (0, -.06, .53), ALLOY)
tube('intake', [(0, -.08, .53), (0, -.2, .58)], .035, RUBBER)
# chain case, chain, exhaust
loft('chainCase', [(-.76, .31, .012, .05, .05, 2.5), (-.45, .34, .014, .05, .06, 2.5), (-.08, .37, .018, .07, .07, 2.5)], CARBON, 12, 2).location.x = -.115
tube('header', [(.05, .16, .67), (.1, .32, .58), (.14, .33, .32), (.16, .12, .24), (.17, -.22, .25)], .025, CHROME)
loft('muffler', [(-1.0, .33, .03, .03, .03, 2), (-.94, .325, .056, .056, .056, 2), (-.4, .27, .048, .048, .048, 2), (-.2, .255, .028, .028, .028, 2)], CHROME, 18, 2).location.x = .175
ball('outlet', (.045, .02, .045), (.175, -1.0, .33), CARBON)
# teardrop tank, stitched saddle, lamps
loft('tank', [(.44, .90, .045, .04, .06, 2), (.32, .93, .14, .095, .1, 2.2), (.14, .93, .165, .105, .1, 2.2), (-.02, .89, .11, .075, .07, 2.2), (-.1, .86, .05, .025, .03, 2)], PAINT, 20, 2)
revolve('filler', [(-.036, 0), (-.036, .016), (.036, .016), (.036, 0)], CHROME, 24).rotation_euler = (0, math.radians(90), 0)
bpy.data.objects['filler'].location = (0, .21, 1.03)
loft('seat', [(-.09, .84, .06, .02, .03, 3), (-.2, .835, .115, .036, .04, 3), (-.45, .85, .125, .038, .04, 3), (-.68, .86, .1, .036, .03, 3), (-.74, .855, .05, .02, .02, 3)], LEATHER, 16, 2)
for i in range(8):
    tube('pleat', [(-.1, -.19 - i * .06, .868 + i * .003), (0, -.19 - i * .06, .878 + i * .003), (.1, -.19 - i * .06, .868 + i * .003)], .003, RUBBER)
tube('grabRail', [(-.1, -.66, .84), (-.08, -.82, .88), (.08, -.82, .88), (.1, -.66, .84)], .012, CHROME)
loft('headBucket', [(.50, .87, .03, .03, .03, 2), (.57, .875, .095, .095, .095, 2), (.66, .88, .115, .115, .115, 2)], PAINT, 24, 2)
loft('headRim', [(.655, .88, .12, .12, .12, 2), (.685, .88, .118, .118, .118, 2)], CHROME, 24, 1)
ball('headlight', (.205, .055, .205), (0, .69, .88), LAMP, 28)
loft('speedo', [(.50, .99, .045, .03, .03, 2), (.54, 1.01, .055, .035, .02, 2)], CHROME, 20, 1)
ball('tail', (.11, .05, .065), (0, -1.06, .66), TAIL)
loft('tailHousing', [(-1.0, .665, .05, .03, .03, 3), (-1.05, .66, .065, .042, .042, 3)], CHROME, 16, 1)
box('plate', (.18, .008, .11), (0, -1.065, .56), WHITE, (.15, 0, 0), .003)
export(sys.argv[1], int(sys.argv[2]))
