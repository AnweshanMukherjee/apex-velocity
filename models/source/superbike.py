"""Superbike. Usage: python3 superbike.py OUT.glb TRIANGLES"""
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

def flank(y, z):
    """Half width of the fairing: widest at the radiator, drawn in at the nose and belly."""
    return max(.05, .215 - .30 * max(0, y - .50) ** 1.25 - .55 * max(0, z - .80) - .30 * max(0, .45 - z) - .12 * max(0, .15 - y))

def wheel(name, y, width, front):
    hub = empty(name, (0, y, 0.31))
    R, w = 0.31, width / 2
    # tyre: rounded crown, sidewalls tucked into the rim
    prof = [(-w * .72, .218), (-w * .98, .245), (-w, .268), (-w * .84, .291), (-w * .52, .305), (0, R),
            (w * .52, .305), (w * .84, .291), (w, .268), (w * .98, .245), (w * .72, .218), (0, .222)]
    revolve(name + 'Tyre', prof, RUBBER, 72, parent=hub)
    for side in (-1, 1):  # tread grooves
        for i in range(22):
            a = 2 * math.pi * (i + (0.5 if side > 0 else 0)) / 22
            pts = [(side * w * f, math.cos(a + d) * r, math.sin(a + d) * r) for f, d, r in ((.12, 0, R + .0006), (.46, .055, .3065), (.8, .12, .2945))]
            tube(name + 'Groove', pts, .0032, CARBON, hub, 4)
    revolve(name + 'Rim', [(-w * .74, .222), (-w * .74, .205), (-w * .5, .196), (w * .5, .196), (w * .74, .205), (w * .74, .222), (w * .62, .214), (-w * .62, .214)], ALLOY, 64, parent=hub, smooth=False)
    for side in (-1, 1):
        revolve(name + 'Lip', [(-.004, .219), (-.004, .227), (.004, .227), (.004, .219)], PAINT, 72, side * w * .72, hub)
    revolve(name + 'Hub', [(-w * .7, .02), (-w * .7, .045), (-w * .35, .058), (w * .35, .058), (w * .7, .045), (w * .7, .02)], ALLOY, 32, parent=hub)
    for i in range(5):  # twin spokes
        for off, turn in ((-.085, .05), (.085, -.05)):
            a = 2 * math.pi * i / 5
            p = [(0, math.cos(a + d) * r, math.sin(a + d) * r) for d, r in ((off * 2.2, .05), (off + turn, .125), (off, .2))]
            tube(name + 'Spoke', p, .012, ALLOY, hub, 8, [1.35, .95, 1.15])
    for side in ([-1, 1] if front else [-1]):
        x = side * (w * .74 + .006)
        revolve(name + 'Disc', [(-.003, .105), (-.003, .168), (.003, .168), (.003, .105)], STEEL, 64, x, hub, False)
        for i in range(24):
            a = 2 * math.pi * i / 24; r = .137 + (.014 if i % 2 else -.012)
            revolve(name + 'Drill', [(-.0036, 0), (-.0036, .008), (.0036, .008), (.0036, 0)], CARBON, 10, x, hub).location = (0, math.cos(a) * r, math.sin(a) * r)
        for i in range(6):
            a = 2 * math.pi * i / 6
            tube(name + 'Carrier', [(x, math.cos(a) * .05, math.sin(a) * .05), (x, math.cos(a + .3) * .108, math.sin(a + .3) * .108)], .008, GOLD, hub, 4)
    return hub

wheel('wheelFront', .71, .12, True)
wheel('wheelRear', -.71, .18, False)

for s in (-1, 1):
    X = s * .098
    # upside-down forks, axle lugs and radial calipers
    tube('forkOuter', [(X, .625, .60), (X, .49, .97)], .031, GOLD)
    tube('forkSlider', [(X, .715, .295), (X, .62, .615)], .022, STEEL)
    box('axleLug', (.045, .06, .085), (X, .71, .32), ALLOY, (.32, 0, 0), .012)
    box('caliper', (.042, .06, .115), (s * .085, .565, .33), GOLD, (-.35, 0, 0), .016)
    tube('brakeLine', [(s * .09, .57, .39), (s * .13, .66, .58), (s * .1, .55, .93)], .004, CARBON)
    # twin-spar frame
    tube('spar', [(s * .07, .47, .93), (s * .155, .22, .8), (s * .15, -.08, .66), (s * .11, -.24, .5)], .036, ALLOY, taper=[1, 1.35, 1.2, 1])
    tube('subframe', [(s * .11, -.18, .68), (s * .09, -.48, .82), (s * .05, -.8, .92)], .014, ALLOY)
    # swingarm with its chain adjuster
    loft('swingarm', [(-.75, .31, .018, .028, .028, 4), (-.55, .345, .024, .04, .04, 4), (-.15, .42, .028, .062, .062, 4)], ALLOY, 10, 1).location.x = s * .112
    revolve('axleNut', [(-.02, 0), (-.02, .028), (.02, .028), (.02, 0)], STEEL, 8, s * .14, smooth=False).location = (0, -.71, .31)
    # rider pegs and rearsets
    tube('rearset', [(s * .13, -.24, .52), (s * .17, -.31, .43), (s * .23, -.3, .43)], .012, STEEL)
    tube('pillionPeg', [(s * .1, -.45, .76), (s * .15, -.5, .62), (s * .19, -.5, .62)], .01, STEEL)
    # clip-on bars, grips, levers
    tube('bar', [(X, .50, .955), (s * .25, .47, .945), (s * .33, .44, .935)], .016, CARBON)
    tube('grip', [(s * .27, .46, .943), (s * .355, .432, .932)], .022, RUBBER)
    tube('lever', [(s * .24, .52, .945), (s * .31, .52, .94), (s * .35, .49, .935)], .006, STEEL)
    box('switchgear', (.05, .045, .045), (s * .245, .472, .946), CARBON, bevel=.01)
    # mirrors on aero stalks
    tube('mirrorStalk', [(s * .14, .70, .99), (s * .245, .665, 1.055), (s * .29, .655, 1.075)], .01, CARBON)
    loft('mirror', [(.625, 1.085, .02, .012, .012, 2.4), (.655, 1.085, .07, .035, .03, 2.6), (.69, 1.083, .045, .022, .02, 2.4)], PAINT, 12, 2).location.x = s * .31
    loft('mirrorGlass', [(.618, 1.085, .045, .022, .02, 2.6), (.628, 1.085, .055, .027, .023, 2.6)], STEEL, 12, 1).location.x = s * .31
    # indicators
    tube('indicator', [(s * .13, -.9, .82), (s * .185, -.91, .815)], .016, AMBER)
    # headlight slits
    loft('headlight', [(.915, .875, .01, .008, .008, 2), (.90, .885, .044, .018, .012, 3), (.855, .895, .04, .016, .012, 3)], LAMP, 10, 2).location.x = s * .064
    # full fairing: upper panel with a sharp nose, lower panel down into the belly
    panel('upper', [(.93, .875), (.80, .975), (.55, .985), (.33, .875), (.10, .80), (.00, .63), (.25, .60), (.47, .70), (.70, .74), (.88, .82)], flank, s, PAINT)
    panel('lower', [(.46, .675), (.24, .575), (-.03, .595), (-.13, .40), (-.08, .24), (.12, .185), (.36, .24), (.47, .43)], flank, s, CARBON)
    panel('blade', [(.72, .735), (.46, .685), (.24, .54), (.06, .33), (.18, .31), (.43, .45), (.60, .62)], lambda y, z: flank(y, z) + .012, s, PAINT)
    panel('flash', [(.78, .885), (.50, .875), (.20, .755), (.07, .65), (.30, .72), (.55, .81)], lambda y, z: flank(y, z) + .009, s, WHITE, .004)
    for i in range(3):
        box('vent', (.008, .016, .095), (s * (flank(.40 - i * .045, .52) + .018), .42 - i * .045, .50 + i * .012), CARBON, (-.6, 0, 0), .003)
    # tail side panels with a hard crease
    panel('tailSide', [(-.14, .80), (-.40, .875), (-.70, .945), (-.99, 1.0), (-.93, .915), (-.66, .84), (-.36, .74), (-.18, .70)], lambda y, z: max(.022, .135 + .11 * min(0, y + .45) - .15 * max(0, z - .86)), s, PAINT)
    # radiator shrouds and frame plugs
    revolve('frameSlider', [(-.018, 0), (-.018, .026), (.018, .018), (.018, 0)], CARBON, 16, s * .22).location = (0, .12, .52)

# engine: crankcase, finned cylinder head, clutch and generator covers
loft('crankcase', [(-.2, .40, .10, .09, .09, 4), (-.02, .38, .15, .12, .11, 4), (.22, .40, .13, .11, .1, 3.5)], ENGINE, 16, 1)
loft('cylinders', [(.02, .56, .13, .10, .1, 5), (.2, .58, .14, .12, .12, 5), (.33, .56, .11, .08, .1, 4)], ENGINE, 16, 1)
for i in range(7):
    box('fin', (.305, .19, .007), (0, .18 + i * .004, .49 + i * .027), ENGINE, (-.35, 0, 0), .003)
for s, r in ((-1, .092), (1, .08)):
    revolve('engineCover', [(-.02, 0), (-.02, r), (0, r), (.02, r * .72), (.026, 0)] if s > 0 else [(.02, 0), (.02, r), (0, r), (-.02, r * .72), (-.026, 0)], CARBON, 40, s * .165).location = (0, -.05, .41)
    for i in range(8):
        a = 2 * math.pi * i / 8
        revolve('bolt', [(-.004, 0), (-.004, .007), (.004, .007), (.004, 0)], STEEL, 6, s * .188, smooth=False).location = (0, -.05 + math.cos(a) * r * .84, .41 + math.sin(a) * r * .84)
box('radiator', (.34, .035, .22), (0, .40, .68), CARBON, (-.3, 0, 0), .006)
for i in range(11):
    box('radiatorSlat', (.32, .006, .004), (0, .42 + (i - 5) * .0056, .68 + (i - 5) * .019), ALLOY, (-.3, 0, 0), .001)
# chain and sprockets
revolve('sprocket', [(-.004, .03), (-.004, .1), (.004, .1), (.004, .03)], STEEL, 22, -.115, smooth=False).location = (0, -.71, .31)
tube('chain', [(-.125, -.71, .413), (-.125, -.45, .42), (-.125, -.17, .452), (-.125, -.12, .41), (-.125, -.17, .372), (-.125, -.45, .27), (-.125, -.71, .207), (-.125, -.815, .31)], .011, ENGINE, closed=True)
# exhaust: four headers into a titanium link and an angular silencer
for i in range(4):
    x = -.09 + i * .06
    tube('header', [(x, .29, .52), (x, .42, .40), (x * .85, .33, .23), (x * .4 + .06, .05, .19)], .019, TITAN)
tube('link', [(.07, .06, .19), (.11, -.2, .22), (.16, -.42, .34), (.19, -.55, .43)], .038, TITAN)
loft('silencer', [(-.80, .54, .03, .032, .032, 3), (-.77, .532, .048, .055, .055, 3.5), (-.60, .47, .048, .052, .052, 3.5), (-.52, .43, .03, .032, .032, 2.5)], TITAN, 16, 2).location.x = .192
revolve('muzzle', [(-.03, 0), (-.03, 0)], CARBON, 3)
bpy.data.objects.remove(bpy.data.objects['muzzle'])
loft('silencerTip', [(-.818, .546, .024, .026, .026, 3), (-.794, .538, .036, .04, .04, 3.5)], CARBON, 16, 1).location.x = .192

# bodywork
loft('nose', [(y, z, max(.012, flank(y, z) - .006), u, d, 2.6) for y, z, u, d in ((.928, .875, .008, .01), (.88, .89, .04, .045), (.80, .90, .062, .07), (.66, .91, .07, .08), (.50, .90, .05, .06))], PAINT, 18, 2)
loft('screenGlass', [(.80, .985, .09, .012, .004, 2.6), (.70, 1.06, .105, .028, .004, 2.2), (.575, 1.14, .075, .02, .004, 2.2), (.54, 1.155, .035, .008, .004, 2)], GLASS, 16, 2)
loft('chinSpoiler', [(.72, .74, .02, .012, .012, 2), (.62, .70, .11, .02, .02, 3), (.48, .68, .09, .018, .018, 3)], CARBON, 12, 2)
loft('tank', [(.43, .90, .07, .06, .08, 2.4), (.30, .955, .15, .095, .13, 2.3), (.10, .955, .17, .11, .14, 2.3), (-.06, .87, .13, .07, .10, 2.4), (-.14, .81, .09, .04, .06, 2.4)], PAINT, 18, 2)
loft('tankStripe', [(.42, .958, .012, .006, .004, 2), (.28, 1.049, .035, .006, .004, 2), (.10, 1.065, .042, .006, .004, 2), (-.04, .944, .016, .006, .004, 2)], WHITE, 10, 2)
revolve('fillerCap', [(-.034, 0), (-.034, .02), (.034, .02), (.034, 0)], STEEL, 24).rotation_euler = (0, math.radians(90), 0)
bpy.data.objects['fillerCap'].location = (0, .19, 1.035)
loft('seat', [(-.10, .82, .08, .03, .04, 3), (-.24, .81, .12, .036, .04, 3), (-.40, .835, .11, .036, .04, 3), (-.46, .865, .08, .03, .03, 3)], LEATHER, 14, 2)
loft('pillion', [(-.52, .935, .07, .024, .02, 3), (-.64, .955, .075, .026, .02, 3), (-.76, .97, .045, .018, .014, 3)], LEATHER, 12, 2)
loft('tail', [(-.20, .755, .09, .03, .05, 4), (-.45, .82, .115, .04, .05, 4), (-.66, .875, .08, .04, .035, 4), (-.85, .935, .04, .025, .02, 3), (-.96, .965, .012, .008, .006, 2)], PAINT, 16, 2)
loft('tailLamp', [(-.968, .93, .012, .008, .008, 2), (-.945, .92, .05, .017, .014, 2.6), (-.90, .90, .046, .012, .012, 2.6)], TAIL, 12, 2)
loft('bellyPan', [(-.14, .25, .03, .025, .02, 3), (.06, .23, .14, .075, .06, 3), (.30, .27, .15, .07, .07, 3), (.46, .38, .07, .03, .03, 2.6)], CARBON, 16, 2)
# guards, clocks, yoke, plate
loft('frontGuard', [(.52, .585, .035, .012, .01, 2.4), (.62, .645, .066, .02, .016, 2.6), (.76, .655, .068, .02, .016, 2.6), (.90, .59, .05, .014, .012, 2.4), (.97, .52, .018, .006, .006, 2)], PAINT, 14, 2)
loft('rearHugger', [(-.48, .585, .06, .012, .012, 3), (-.66, .655, .085, .016, .012, 3), (-.84, .625, .065, .012, .01, 3)], CARBON, 12, 2)
box('yoke', (.25, .07, .035), (0, .50, .975), ALLOY, (-.33, 0, 0), .014)
box('clocks', (.13, .03, .07), (0, .60, 1.02), CARBON, (-.75, 0, 0), .012)
tube('plateArm', [(0, -.78, .86), (0, -.93, .74), (0, -1.0, .70)], .016, CARBON)
box('plate', (.17, .008, .11), (0, -1.01, .66), WHITE, (.2, 0, 0), .003)

export(sys.argv[1], int(sys.argv[2]))
