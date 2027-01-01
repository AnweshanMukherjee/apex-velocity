"""Helpers shared by the road vehicles. y is forward (game -z), z is up."""
from lib import *

PAINT, GLASS, TRIM, RUBBER = M('paint'), M('glass'), M('carbon'), M('rubber')
CHROME, ALLOY, STEEL, BRAKE = M('chrome'), M('alloy'), M('steel'), M('brake')
LAMP, AMBER, WHITE, LEATHER, YELLOW = M('headlight'), M('indicator'), M('white'), M('leather'), M('yellow')

def interp(table, t):
    """Piecewise-linear lookup in [(t, value...)]; returns the tuple of values."""
    if t <= table[0][0]: return table[0][1:]
    for a, b in zip(table, table[1:]):
        if t <= b[0]:
            k = (t - a[0]) / (b[0] - a[0])
            return tuple(p + (q - p) * k for p, q in zip(a[1:], b[1:]))
    return table[-1][1:]

def sheet(name, ys, row, mat, nx=16, thick=0.0, parent=None):
    """Surface spanning the vehicle: row(y, u) with u from -1 to 1 gives (x, y, z)."""
    v = [row(y, -1 + 2 * i / nx) for y in ys for i in range(nx + 1)]
    f = [(j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i) for j in range(len(ys) - 1) for i in range(nx)]
    o = obj(name, v, f, mat, parent)
    if thick:
        md = o.modifiers.new('solid', 'SOLIDIFY'); md.thickness = thick
    return o

def span(a, b, n):
    return [a + (b - a) * i / n for i in range(n + 1)]

def wheel(index, x, y, r, width, spokes=5):
    """Road wheel with tread grooves, dished alloy face, nuts and brake disc."""
    hub = empty('wheel%d' % index, (x, y, r))
    w, rim, side = width / 2, r * .66, 1 if x >= 0 else -1
    if x == 0: side = 1
    revolve('tyre%d' % index, [(-w * .8, rim), (-w, rim + (r - rim) * .35), (-w * .97, r * .93), (-w * .75, r), (-w * .36, r), (-w * .3, r - .012), (-w * .24, r),
        (w * .24, r), (w * .3, r - .012), (w * .36, r), (w * .75, r), (w * .97, r * .93), (w, rim + (r - rim) * .35), (w * .8, rim)], RUBBER, 40, parent=hub)
    revolve('barrel%d' % index, [(-w * .82, rim), (-w * .82, rim * .88), (w * .82, rim * .88), (w * .82, rim), (w * .7, rim * .94), (-w * .7, rim * .94)], ALLOY, 40, parent=hub, smooth=False)
    for s in ([side] if x else [-1, 1]):
        revolve('lip%d' % index, [(-.008, rim * .93), (-.008, rim * 1.02), (.008, rim * 1.02), (.008, rim * .93)], CHROME, 40, s * w * .82, hub)
        revolve('disc%d' % index, [(-.006, 0), (-.006, rim * .68), (.006, rim * .68), (.006, 0)], STEEL, 32, s * w * .15, hub, False)
        for i in range(spokes):
            a = math.tau * i / spokes
            for d in (-.09, .09):
                tube('spoke%d' % index, [(s * w * .55, math.cos(a + d * .4) * r * .13, math.sin(a + d * .4) * r * .13), (s * w * .76, math.cos(a + d) * rim * .9, math.sin(a + d) * rim * .9)], r * .036, ALLOY, hub, 3, [1.3, 1])
            revolve('nut%d' % index, [(-.012, 0), (-.012, r * .027), (.012, r * .027), (.012, 0)], STEEL, 8, s * w * .7, hub, False).location = (0, math.cos(a + .6) * r * .11, math.sin(a + .6) * r * .11)
        revolve('cap%d' % index, [(-.02, 0), (-.02, r * .15), (.012, r * .14), (.026, r * .06), (.03, 0)] if s > 0 else [(.02, 0), (.02, r * .15), (-.012, r * .14), (-.026, r * .06), (-.03, 0)], CHROME, 24, s * w * .62, hub)
