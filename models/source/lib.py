"""Shared Blender modelling helpers. Models face +Y with Z up (glTF: -Z forward, Y up)."""
import bpy, bmesh, math, sys, json, struct
from mathutils import Vector
from mathutils.geometry import delaunay_2d_cdt

bpy.ops.wm.read_factory_settings(use_empty=True)
ROOT = bpy.context.scene.collection
MATS = {}

def M(name):
    """Materials carry only a name: the game supplies the real shader for each name."""
    if name not in MATS:
        MATS[name] = bpy.data.materials.new(name)
    return MATS[name]

def obj(name, verts, faces, mat, parent=None, smooth=True, subdiv=0, bevel=0.0):
    me = bpy.data.meshes.new(name); me.from_pydata(verts, [], faces)
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    me.materials.append(mat)
    for p in me.polygons: p.use_smooth = smooth
    o = bpy.data.objects.new(name, me); ROOT.objects.link(o)
    if parent: o.parent = parent
    if bevel:
        md = o.modifiers.new('bevel', 'BEVEL'); md.width = bevel; md.segments = 2; md.limit_method = 'ANGLE'
    if subdiv:
        md = o.modifiers.new('smooth', 'SUBSURF'); md.levels = md.render_levels = subdiv
    return o

def loft(name, sections, mat, n=16, subdiv=2, parent=None, crease_ends=True):
    """Skin superellipse cross-sections (y, z, half width, half up, half down, squareness)."""
    v, f = [], []
    for y, z, w, up, down, p in sections:
        for i in range(n):
            a = 2 * math.pi * i / n; c, s = math.cos(a), math.sin(a)
            x = math.copysign(abs(c) ** (2 / p), c) * w
            h = math.copysign(abs(s) ** (2 / p), s) * (up if s >= 0 else down)
            v.append((x, y, z + h))
    for k in range(len(sections) - 1):
        for i in range(n):
            a = k * n + i; b = k * n + (i + 1) % n
            f.append((a, b, b + n, a + n))
    f.append(tuple(range(n))[::-1]); f.append(tuple((len(sections) - 1) * n + i for i in range(n)))
    return obj(name, v, f, mat, parent, True, subdiv)

def tube(name, points, r, mat, parent=None, res=10, taper=None, closed=False):
    """Smooth round bar through the points."""
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = 3
    cu.use_fill_caps = True; cu.resolution_u = res
    sp = cu.splines.new('BEZIER'); sp.bezier_points.add(len(points) - 1)
    for i, (bp, p) in enumerate(zip(sp.bezier_points, points)):
        bp.co = p; bp.handle_left_type = bp.handle_right_type = 'AUTO'
        if taper: bp.radius = taper[i]
    sp.use_cyclic_u = closed
    cu.materials.append(mat)
    o = bpy.data.objects.new(name, cu); ROOT.objects.link(o)
    if parent: o.parent = parent
    return o

def revolve(name, profile, mat, n=64, x=0.0, parent=None, smooth=True, bevel=0.0):
    """Turn a closed (axial, radius) profile around the X axle."""
    v, f, m = [], [], len(profile)
    for i in range(n):
        a = 2 * math.pi * i / n
        for ax, r in profile:
            v.append((x + ax, math.cos(a) * r, math.sin(a) * r))
    for i in range(n):
        for j in range(m):
            a = i * m + j; b = i * m + (j + 1) % m; c = ((i + 1) % n) * m + (j + 1) % m; d = ((i + 1) % n) * m + j
            f.append((a, b, c, d))
    return obj(name, v, f, mat, parent, smooth, 0, bevel)

def box(name, size, at, mat, rot=(0, 0, 0), bevel=0.008, parent=None):
    sx, sy, sz = (s / 2 for s in size)
    v = [(x * sx, y * sy, z * sz) for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)]
    f = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
    o = obj(name, v, f, mat, parent, True, 0, bevel); o.location = at; o.rotation_euler = rot
    return o

def empty(name, at):
    o = bpy.data.objects.new(name, None); ROOT.objects.link(o); o.location = at
    return o


def panel(name, outline, xfun, side, mat, thick=.012, step=.035, parent=None):
    """Curved body panel: a side-view outline (y, z) wrapped onto the surface x = xfun(y, z)."""
    pts = []
    for i, a in enumerate(outline):
        b = outline[(i + 1) % len(outline)]
        n = max(1, int(math.dist(a, b) / step))
        pts += [(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n) for k in range(n)]
    border = len(pts)
    ys, zs = [p[0] for p in outline], [p[1] for p in outline]

    def inside(y, z):
        hit = False
        for i in range(border):
            (y1, z1), (y2, z2) = pts[i], pts[(i + 1) % border]
            if (z1 > z) != (z2 > z) and y < (y2 - y1) * (z - z1) / (z2 - z1) + y1:
                hit = not hit
        return hit

    row, z = 0, min(zs) + step * .6
    while z < max(zs):
        y = min(ys) + step * (.5 if row % 2 else 1)
        while y < max(ys):
            if inside(y, z) and min(math.dist((y, z), p) for p in pts[:border]) > step * .55:
                pts.append((y, z))
            y += step
        z += step * .866; row += 1
    edges = [(i, (i + 1) % border) for i in range(border)]
    co, _, faces, *_ = delaunay_2d_cdt([Vector(p) for p in pts], edges, [list(range(border))], 1, 1e-6)
    v = [(side * xfun(p.x, p.y), p.x, p.y) for p in co]
    o = obj(name, v, [tuple(f) for f in faces], mat, parent)
    md = o.modifiers.new('solid', 'SOLIDIFY'); md.thickness = thick; md.offset = 0
    b = o.modifiers.new('bevel', 'BEVEL'); b.width = .004; b.segments = 2; b.limit_method = 'ANGLE'
    return o

def ball(name, size, at, mat, n=20, parent=None, rot=(0, 0, 0)):
    """Ellipsoid of full size (x, y, z)."""
    sx, sy, sz = (s / 2 for s in size)
    v, f, m = [], [], n // 2
    for j in range(m + 1):
        t = math.pi * j / m - math.pi / 2
        for i in range(n):
            a = 2 * math.pi * i / n
            v.append((math.cos(t) * math.cos(a) * sx, math.cos(t) * math.sin(a) * sy, math.sin(t) * sz))
    for j in range(m):
        for i in range(n):
            a = j * n + i; b = j * n + (i + 1) % n
            f.append((a, b, b + n, a + n))
    o = obj(name, v, f, mat, parent); o.location = at; o.rotation_euler = rot
    return o

def export(path, budget):
    """Bake to meshes, join by node and material, simplify to the triangle budget, write a compact GLB."""
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    groups = {}
    for o in [o for o in ROOT.objects if o.type in ('MESH', 'CURVE')]:
        me = bpy.data.meshes.new_from_object(o.evaluated_get(dg))
        parent = o.parent
        me.transform(parent.matrix_world.inverted() @ o.matrix_world if parent else o.matrix_world)
        groups.setdefault((parent.name if parent else 'body', me.materials[0].name), []).append(me)
    out = []
    for (node, mat), meshes in groups.items():
        bm = bmesh.new()
        for me in meshes: bm.from_mesh(me)
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
        bmesh.ops.triangulate(bm, faces=bm.faces)
        me = bpy.data.meshes.new(node + mat); bm.to_mesh(me); bm.free()
        out.append((node, mat, me))
    total = sum(len(me.polygons) for _, _, me in out)
    ratio = min(1.0, budget / total)
    nodes = {}
    for node, mat, me in out:
        o = bpy.data.objects.new('tmp', me); ROOT.objects.link(o)
        if ratio < 1 and len(me.polygons) > 120:
            md = o.modifiers.new('d', 'DECIMATE'); md.ratio = ratio
        dg = bpy.context.evaluated_depsgraph_get()
        low = bpy.data.meshes.new_from_object(o.evaluated_get(dg))
        bpy.data.objects.remove(o)
        # hard edges stay hard, curved surfaces stay smooth
        bm = bmesh.new(); bm.from_mesh(low)
        for f in bm.faces: f.smooth = True
        for e in bm.edges: e.smooth = len(e.link_faces) == 2 and e.calc_face_angle(0) < math.radians(42)
        bm.to_mesh(low); bm.free()
        nodes.setdefault(node, []).append((mat, low))
    parents = {o.name: tuple(o.location) for o in ROOT.objects if o.type == 'EMPTY'}
    write_glb(path, nodes, parents)

def write_glb(path, nodes, places):
    """Minimal GLB with quantised attributes (KHR_mesh_quantization)."""
    doc = {'asset': {'version': '2.0'}, 'extensionsUsed': ['KHR_mesh_quantization'], 'extensionsRequired': ['KHR_mesh_quantization'],
           'scene': 0, 'scenes': [{'nodes': []}], 'nodes': [], 'meshes': [], 'materials': [], 'accessors': [], 'bufferViews': []}
    blob, names, total = bytearray(), [], 0

    def view(data, stride=None, target=34962):
        while len(blob) % 4: blob.append(0)
        v = {'buffer': 0, 'byteOffset': len(blob), 'byteLength': len(data), 'target': target}
        if stride: v['byteStride'] = stride
        blob.extend(data); doc['bufferViews'].append(v)
        return len(doc['bufferViews']) - 1

    def acc(view_, ctype, count, kind, **extra):
        doc['accessors'].append({'bufferView': view_, 'componentType': ctype, 'count': count, 'type': kind, **extra})
        return len(doc['accessors']) - 1

    for node, parts in nodes.items():
        prims = []
        pts = [(v.co.x, v.co.z, -v.co.y) for _, me in parts for v in me.vertices]
        scale = max(max(abs(c) for c in p) for p in pts) / 32767
        for mat, me in parts:
            verts, index, order = {}, [], []
            normals = me.corner_normals
            for poly in me.polygons:
                for li in poly.loop_indices:
                    vi = me.loops[li].vertex_index; n = normals[li].vector
                    q = (round(n.x * 127), round(n.z * 127), round(-n.y * 127))
                    key = (vi, q)
                    if key not in verts:
                        verts[key] = len(order); order.append(key)
                    index.append(verts[key])
            if not index: continue
            pos = bytearray(); nor = bytearray()
            quant = []
            for vi, q in order:
                c = me.vertices[vi].co
                p = tuple(round(a / scale) for a in (c.x, c.z, -c.y)); quant.append(p)
                pos += struct.pack('<hhhxx', *p); nor += struct.pack('<bbbx', *q)
            a_pos = acc(view(pos, 8), 5122, len(order), 'VEC3', min=[min(p[i] for p in quant) for i in range(3)], max=[max(p[i] for p in quant) for i in range(3)])
            a_nor = acc(view(nor, 4), 5120, len(order), 'VEC3', normalized=True)
            wide = len(order) > 65535
            a_idx = acc(view(struct.pack('<%d%s' % (len(index), 'I' if wide else 'H'), *index), target=34963), 5125 if wide else 5123, len(index), 'SCALAR')
            if mat not in names: names.append(mat)
            prims.append({'attributes': {'POSITION': a_pos, 'NORMAL': a_nor}, 'indices': a_idx, 'material': names.index(mat)})
            total += len(index) // 3
        doc['meshes'].append({'primitives': prims})
        x, y, z = places.get(node, (0, 0, 0))
        doc['nodes'].append({'name': node, 'translation': [x, z, -y]})
        # the mesh lives in a child so its de-quantising scale does not move the node
        doc['nodes'].append({'mesh': len(doc['meshes']) - 1, 'scale': [scale] * 3})
        doc['nodes'][-2]['children'] = [len(doc['nodes']) - 1]
        doc['scenes'][0]['nodes'].append(len(doc['nodes']) - 2)
    doc['materials'] = [{'name': n} for n in names]
    while len(blob) % 4: blob.append(0)
    doc['buffers'] = [{'byteLength': len(blob)}]
    js = json.dumps(doc, separators=(',', ':')).encode(); js += b' ' * (-len(js) % 4)
    with open(path, 'wb') as fh:
        fh.write(struct.pack('<III', 0x46546C67, 2, 28 + len(js) + len(blob)))
        fh.write(struct.pack('<II', len(js), 0x4E4F534A) + js)
        fh.write(struct.pack('<II', len(blob), 0x004E4942) + blob)
    print(path.split('/')[-1], total, 'triangles', (28 + len(js) + len(blob)) // 1024, 'KB')

def empty(name, at):
    o = bpy.data.objects.new(name, None); ROOT.objects.link(o); o.location = at
    return o
