# Model kit: runs inside Blender (5.x) or with `pip install bpy`. Z is up. Units are game pixels.
# A model is a dict of parts; every part is joined from pieces. Each piece has a colour slot, so skins only swap colours.
import bpy, bmesh, math, json, base64, struct, random, os
from mathutils import Vector, Matrix, Euler
from mathutils.bvhtree import BVHTree
R = math.radians
SCN = 'Wobblecade'
def scene():
    s = bpy.data.scenes.get(SCN) or bpy.data.scenes.new(SCN)
    if bpy.context.window: bpy.context.window.scene = s
    return s
def wipe(name):
    c = bpy.data.collections.get(name)
    if c:
        for o in list(c.objects):
            m = o.data; bpy.data.objects.remove(o)
            if m and m.users == 0: bpy.data.meshes.remove(m)
        bpy.data.collections.remove(c)
def _obj(bm, name='p'):
    m = bpy.data.meshes.new(name); bm.to_mesh(m); bm.free(); o = bpy.data.objects.new(name, m); scene().collection.objects.link(o); return o
def _apply(o):
    s = scene(); vl = s.view_layers[0]; vl.update(); d = o.evaluated_get(vl.depsgraph) if hasattr(vl, 'depsgraph') else o.evaluated_get(bpy.context.evaluated_depsgraph_get())
    m = bpy.data.meshes.new_from_object(d); old = o.data; o.modifiers.clear(); o.data = m; bpy.data.meshes.remove(old); return o
def _mat(p=(0,0,0), r=(0,0,0), s=(1,1,1)):
    if not hasattr(s, '__len__'): s = (s,)*3
    return Matrix.LocRotScale(Vector(p), Euler([R(a) for a in r]), Vector(s))
def _fin(o, slot, p=(0,0,0), r=(0,0,0), s=(1,1,1), ang=48):
    M = _mat(p, r, s); o.data.transform(M)
    if M.determinant() < 0: o.data.flip_normals()
    o['slot'] = slot; o['ang'] = ang; return o
# --- pieces ---
def ball(slot, p, s, r=(0,0,0), n=2):
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=n, radius=1); return _fin(_obj(bm), slot, p, r, s, 180)
def cyl(slot, p, r0, r1, h, r=(0,0,0), n=16, bev=0, seg=2):
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=n, radius1=max(r0,.01), radius2=max(r1,.01), depth=h)
    if bev: bmesh.ops.bevel(bm, geom=[e for e in bm.edges if len(e.link_faces)==2 and any(len(f.verts)>4 for f in e.link_faces)], offset=bev, segments=seg, profile=.5, affect='EDGES')
    return _fin(_obj(bm), slot, p, r)
def box(slot, p, d, bev=2, r=(0,0,0), seg=2, taper=1, tapy=None):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts:
        k = taper if v.co.z > 0 else 1; ky = (tapy if tapy is not None else taper) if v.co.z > 0 else 1; v.co = Vector((v.co.x*d[0]*k, v.co.y*d[1]*ky, v.co.z*d[2]))
    if bev: bmesh.ops.bevel(bm, geom=list(bm.edges), offset=min(bev, min(d)*.49), segments=seg, profile=.5, affect='EDGES', clamp_overlap=True)
    return _fin(_obj(bm), slot, p, r)
def tor(slot, p, R0, r0, r=(0,0,0), n=20, m=8, arc=360, s=(1,1,1)):
    bm = bmesh.new(); k = n if arc == 360 else n+1; V = [[bm.verts.new(((R0+r0*math.cos(j/m*math.tau))*math.cos(R(arc)*i/n), (R0+r0*math.cos(j/m*math.tau))*math.sin(R(arc)*i/n), r0*math.sin(j/m*math.tau))) for j in range(m)] for i in range(k)]
    for i in range(n):
        for j in range(m): bm.faces.new((V[i][j], V[(i+1)%k][j], V[(i+1)%k][(j+1)%m], V[i][(j+1)%m]))
    if arc != 360: bm.faces.new(V[0][::-1]); bm.faces.new(V[-1])
    return _fin(_obj(bm), slot, p, r, s, 180 if arc == 360 else 60)
def lathe(slot, p, pts, n=20, r=(0,0,0), s=(1,1,1), ang=48):
    bm = bmesh.new(); V = []
    for q, z in pts: V.append([bm.verts.new((0,0,z))] if q < .02 else [bm.verts.new((q*math.cos(i/n*math.tau), q*math.sin(i/n*math.tau), z)) for i in range(n)])
    for a, b in zip(V, V[1:]):
        for i in range(n):
            j = (i+1)%n; q = [a[0] if len(a)==1 else a[i], *([] if len(a)==1 else [a[j]]), *([] if len(b)==1 else [b[j]]), b[0] if len(b)==1 else b[i]]
            if len(q) > 2: bm.faces.new(q)
    for w, f in ((V[0], 1), (V[-1], 0)):
        if len(w) > 1: bm.faces.new(w[::-1] if f else w)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return _fin(_obj(bm), slot, p, r, s, ang)
# flat outline (x,y) pushed up to thickness h, edges rounded
def slab(slot, pts, h, p=(0,0,0), r=(0,0,0), bev=1, seg=2, s=(1,1,1)):
    bm = bmesh.new(); f = bm.faces.new([bm.verts.new((x, y, 0)) for x, y in pts]); f.normal_update()
    if f.normal.z < 0: f.normal_flip()
    g = bmesh.ops.extrude_face_region(bm, geom=[f]); bmesh.ops.translate(bm, vec=(0,0,h), verts=[v for v in g['geom'] if isinstance(v, bmesh.types.BMVert)]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if bev: bmesh.ops.bevel(bm, geom=[e for e in bm.edges if any(len(q.verts)==len(pts) and abs(q.normal.z)>.9 for q in e.link_faces)], offset=bev, segments=seg, profile=.5, affect='EDGES', clamp_overlap=True)
    return _fin(_obj(bm), slot, p, r, s)
# smooth tube through 3D points, radius can change along it
def tube(slot, pts, rad, n=8, k=4, p=(0,0,0), cap=True):
    P = [Vector(q) for q in pts]; rad = rad if hasattr(rad, '__len__') else [rad]*len(P); C, Q = [], []
    for i in range(len(P)-1):
        a, b, c, d = P[max(0,i-1)], P[i], P[i+1], P[min(len(P)-1,i+2)]
        for j in range(k):
            t = j/k; C.append(.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3)); Q.append(rad[i]+(rad[i+1]-rad[i])*t)
    C.append(P[-1]); Q.append(rad[-1]); bm = bmesh.new(); V = []; up = None
    for i, c in enumerate(C):
        d = (C[min(i+1,len(C)-1)]-C[max(i-1,0)]).normalized(); up = (up - d*up.dot(d)).normalized() if up else d.orthogonal().normalized(); w = d.cross(up)
        V.append([bm.verts.new(c+(up*math.cos(j/n*math.tau)+w*math.sin(j/n*math.tau))*max(Q[i],.05)) for j in range(n)])
    for a, b in zip(V, V[1:]):
        for j in range(n): bm.faces.new((a[j], a[(j+1)%n], b[(j+1)%n], b[j]))
    for w, c, sgn, f in ((V[0], C[0]-(C[1]-C[0]).normalized()*Q[0]*.6, 1, 1), (V[-1], C[-1]+(C[-1]-C[-2]).normalized()*Q[-1]*.6, 0, 0)):
        t = bm.verts.new(c)
        for j in range(n): bm.faces.new((w[(j+1)%n], w[j], t) if f else (w[j], w[(j+1)%n], t))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return _fin(_obj(bm), slot, p, ang=180)
# SCULPT: melts overlapping pieces into one smooth skin, like clay
def melt(slot, pieces, vox=3, smooth=6, tris=700):
    for o in pieces: o.select_set(False)
    o = join(pieces); m = o.modifiers.new('r', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = vox; m = o.modifiers.new('s', 'SMOOTH'); m.factor = .5; m.iterations = smooth; _apply(o)
    n = sum(len(f.vertices)-2 for f in o.data.polygons)
    if n > tris: m = o.modifiers.new('d', 'DECIMATE'); m.ratio = tris/n; _apply(o)
    return _fin(o, slot, ang=180)
def join(L):
    bm = bmesh.new()
    for o in L: bm.from_mesh(o.data); m = o.data; bpy.data.objects.remove(o); bpy.data.meshes.remove(m)
    return _obj(bm)
def soft(o, levels=1):
    m = o.modifiers.new('u', 'SUBSURF'); m.levels = levels; return _apply(o)
def bump(o, fn):
    for v in o.data.vertices: v.co = Vector(fn(v.co))
    o.data.update(); return o
def flip(L):
    out = []
    for o in L:
        q = bpy.data.objects.new('p', o.data.copy()); scene().collection.objects.link(q); q['slot'] = o['slot']; q['ang'] = o['ang']; q.data.transform(Matrix.Scale(-1, 4, (1,0,0))); q.data.flip_normals(); out.append(q)
    return L+out
def lin(h):
    f = lambda v: v/12.92 if v <= .04045 else ((v+.055)/1.055)**2.4
    return [f(int(h[i:i+2], 16)/255) for i in (1,3,5)]
# --- finish: bake soft shadows into the corners, write a small file ---
def model(name, cols, parts, out, pivots={}, reach=None, floor=False, rays=40):
    wipe(name); col = bpy.data.collections.new(name); scene().collection.children.link(col); built = {}; allv, allf = [], []; skip = set()
    for pn, pcs in parts.items():
        bm = bmesh.new(); sl = bm.faces.layers.int.new('slot'); na = bm.faces.layers.int.new('noao')
        for o in pcs:
            me = o.data
            for q in me.polygons: q.use_smooth = True
            if o['ang'] < 180: me.set_sharp_from_angle(angle=R(o['ang']))
            n0 = len(bm.faces); bm.from_mesh(me); bm.faces.ensure_lookup_table()
            for f in bm.faces[n0:]: f[sl] = o['slot']; f[na] = o.get('noao', 0)
            bpy.data.objects.remove(o); bpy.data.meshes.remove(me)
        bmesh.ops.triangulate(bm, faces=bm.faces); m = bpy.data.meshes.new(name+'.'+pn); bm.to_mesh(m); bm.free(); o = bpy.data.objects.new(name+'.'+pn, m); col.objects.link(o)
        for i, h in enumerate(cols):
            k = name+str(i); mt = bpy.data.materials.get(k) or bpy.data.materials.new(k); mt.diffuse_color = (*lin(h), 1); mt.use_nodes = True; bs = next((n for n in mt.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None)
            if bs: bs.inputs['Base Color'].default_value = (*lin(h), 1); bs.inputs['Roughness'].default_value = .36
            m.materials.append(mt)
        a = m.attributes['slot'].data
        for i, f in enumerate(m.polygons): f.material_index = a[i].value
        built[pn] = o; b0 = len(allv); allv += [v.co.copy() for v in m.vertices]; nq = m.attributes['noao'].data; allf += [[b0+i for i in f.vertices] for j, f in enumerate(m.polygons) if not nq[j].value]
    lo = Vector([min(v[i] for v in allv) for i in range(3)]); hi = Vector([max(v[i] for v in allv) for i in range(3)]); size = (hi-lo).length
    if floor: b0 = len(allv); allv += [Vector((x*size*2, y*size*2, lo.z-.2)) for x, y in ((-1,-1),(1,-1),(1,1),(-1,1))]; allf += [[b0, b0+1, b0+2, b0+3]]
    T = BVHTree.FromPolygons(allv, allf); far = reach or size*.3; rnd = random.Random(4); D = []
    while len(D) < rays:
        d = Vector((rnd.gauss(0,1), rnd.gauss(0,1), rnd.gauss(0,1))).normalized(); D.append(d)
    res = {'cols': cols, 'parts': {}}; tot = 0
    for pn, o in built.items():
        m = o.data; pv = Vector(pivots.get(pn, (0,0,0))); idx, keys, V = [], {}, []; cn = m.corner_normals; cache = {}
        for f in m.polygons:
            for li in f.loop_indices:
                vi = m.loops[li].vertex_index; n = cn[li].vector; k = (vi, f.material_index, round(n.x,1), round(n.y,1), round(n.z,1))
                if k not in keys:
                    ck = (vi, round(n.x), round(n.y), round(n.z))
                    if ck not in cache:
                        c = m.vertices[vi].co; w = h = 0
                        for d in D:
                            q = d if d.dot(n) > 0 else -d; z = q.dot(n); w += z; H = T.ray_cast(c+n*size*.006, q, far)
                            if H[0]: h += z*(1-H[3]/far)
                        cache[ck] = 1-h/max(w,.01)
                    keys[k] = len(V); V.append((m.vertices[vi].co-pv, n.copy(), f.material_index, cache[ck]))
                idx.append(keys[k])
        S = max(max(abs(c) for c in v[0]) for v in V) or 1; q = lambda v: int(round(v/S*32767)); b = b''
        b += b''.join(struct.pack('<3h', q(v[0].x), q(v[0].z), q(-v[0].y)) for v in V) # game axes: y up, z to the front
        b += struct.pack('<%dH' % len(idx), *idx); b += b''.join(struct.pack('<3b', *[max(-127, min(127, int(round(c*127)))) for c in (v[1].x, v[1].z, -v[1].y)]) for v in V)
        b += bytes(v[2] for v in V); b += bytes(int(max(0, min(1, .4+.6*v[3]))*255) for v in V)
        res['parts'][pn] = {'n': len(V), 'i': len(idx), 's': round(S, 3), 'p': [round(pv.x,2), round(pv.z,2), round(-pv.y,2)], 'd': base64.b64encode(b).decode()}; tot += len(idx)//3
    os.makedirs(out, exist_ok=True); json.dump(res, open(f'{out}/{name}.json', 'w'), separators=(',',':')); print(name, tot, 'tris', os.path.getsize(f'{out}/{name}.json')//1024, 'KB'); return col
