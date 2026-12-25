"""Perkakas pemodelan hard-surface di atas bmesh (Blender). Sumbu: x samping, y atas, z depan, satuan meter."""
import bpy, bmesh, math, random
import numpy as np
from mathutils import Vector, Matrix, bvhtree
ARMOR_A, ARMOR_B, FRAME, TRIM, STEEL, GLOW, RUBBER, EYE = range(8)
V = Vector

class Part:
    def __init__(s, name): s.name, s.v, s.f, s.m, s.e, s.r = name, [], [], [], [], []
    def add(s, verts, faces, mat, edge, rnd):
        o = len(s.v); s.v += [tuple(v) for v in verts]
        for f, e in zip(faces, edge): s.f.append([o + i for i in f]); s.m.append(mat); s.e.append(e); s.r.append(rnd)
    def merge(s, o, M=None, flip=False):
        k = len(s.v); s.v += [tuple(M @ V(v)) if M else tuple(v) for v in o.v]
        s.f += [[k + i for i in (f[::-1] if flip else f)] for f in o.f]; s.m += o.m; s.e += o.e; s.r += o.r; return s
    def mirrored(s, name): p = Part(name); return p.merge(s, Matrix.Diagonal((-1, 1, 1, 1)), True)

def rot(rx=0, ry=0, rz=0, at=(0, 0, 0)):
    a = Matrix.Translation(at); return a @ Matrix.Rotation(math.radians(ry), 4, 'Y') @ Matrix.Rotation(math.radians(rx), 4, 'X') @ Matrix.Rotation(math.radians(rz), 4, 'Z')

def emit(p, bm, mat, bevel=.05, seg=1, M=None, inset=0, depth=.05, ang=24, insmin=.8):
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    rnd = random.random()
    if inset:                                          # panel tersisip di sisi-sisi besar
        big = [f for f in bm.faces if f.calc_area() > insmin and len(f.verts) >= 4]
        for f in big:
            r = bmesh.ops.inset_region(bm, faces=[f], thickness=inset, depth=0, use_even_offset=True)
            bmesh.ops.inset_region(bm, faces=[f], thickness=min(.035, inset * .4), depth=-depth, use_even_offset=True)
    lay = bm.faces.layers.int.new("edge")
    if bevel > 0:
        ed = [e for e in bm.edges if len(e.link_faces) == 2 and e.calc_face_angle(0) > math.radians(ang) and e.calc_length() > bevel * .5]
        r = bmesh.ops.bevel(bm, geom=ed, offset=bevel, offset_type='OFFSET', segments=seg, profile=.6, affect='EDGES', clamp_overlap=True)
        for f in r["faces"]: f[lay] = 1
    if M: bmesh.ops.transform(bm, matrix=M, verts=bm.verts)
    bm.verts.index_update(); fl = M is not None and M.to_3x3().determinant() < 0
    p.add([v.co.copy() for v in bm.verts], [[v.index for v in (list(f.verts)[::-1] if fl else f.verts)] for f in bm.faces], mat, [f[lay] for f in bm.faces], rnd); bm.free()

def raw(verts, faces):
    bm = bmesh.new(); vs = [bm.verts.new(v) for v in verts]
    for f in faces:
        try: bm.faces.new([vs[i] for i in f])
        except ValueError: pass
    return bm

def box(p, c, s, mat, bevel=.06, M=None, top=1, front=1, inset=0, seg=1, **k):
    """balok; top = skala sisi atas (y+), front = skala sisi depan (z+)"""
    x, y, z = s[0] / 2, s[1] / 2, s[2] / 2; vs = []
    for sy in (-1, 1):
        for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
            kx = (top if sy > 0 else 1) * (front if sz > 0 else 1); kz = top if sy > 0 else 1; ky = front if sz > 0 else 1
            vs.append((c[0] + sx * x * kx, c[1] + sy * y * ky, c[2] + sz * z * kz))
    emit(p, raw(vs, [(0, 1, 2, 3), (4, 7, 6, 5), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)]), mat, bevel, seg, M, inset, **k)

def prism(p, prof, x0, x1, mat, bevel=.06, taper=1, ax='x', M=None, inset=0, seg=1, shift=(0, 0), cut=0, **k):
    """profil sisi [(z,y)] diekstrusi pada x0..x1; taper = skala sisi x1. ax='z': profil [(x,y)] diekstrusi sepanjang z. ax='y': [(x,z)]"""
    n = len(prof); cx, cy = sum(a for a, _ in prof) / n, sum(b for _, b in prof) / n; f = {'x': lambda a, b, t: (t, b, a), 'z': lambda a, b, t: (a, b, t), 'y': lambda a, b, t: (a, t, b)}[ax]
    A = [f(a, b, x0) for a, b in prof]; B = [f(cx + (a - cx) * taper + shift[0], cy + (b - cy) * taper + shift[1], x1) for a, b in prof]
    emit(p, raw(A + B, [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(i, n + i, n + (i + 1) % n, (i + 1) % n) for i in range(n)]), mat, bevel, seg, M, inset, **k)

def cyl(p, a, b, r0, r1=None, mat=FRAME, n=16, bevel=.04, M=None, **k):
    a, b = V(a), V(b); r1 = r0 if r1 is None else r1; d = (b - a).normalized(); u = d.orthogonal().normalized(); w = d.cross(u); vs = []
    for c, r in ((a, r0), (b, r1)): vs += [c + (u * math.cos(t) + w * math.sin(t)) * r for t in (2 * math.pi * i / n for i in range(n))]
    emit(p, raw(vs, [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(i, n + i, n + (i + 1) % n, (i + 1) % n) for i in range(n)]), mat, bevel, 1, M, ang=40, **k)

def lathe(p, a, d, prof, mat, n=20, bevel=0, M=None):
    """putar profil [(jarak sepanjang d, radius)]"""
    a, d = V(a), V(d).normalized(); u = d.orthogonal().normalized(); w = d.cross(u); vs, fs = [], []; m = len(prof)
    for t, r in prof: vs += [a + d * t + (u * math.cos(q) + w * math.sin(q)) * max(r, 1e-3) for q in (2 * math.pi * i / n for i in range(n))]
    for j in range(m - 1): fs += [(j * n + i, (j + 1) * n + i, (j + 1) * n + (i + 1) % n, j * n + (i + 1) % n) for i in range(n)]
    fs += [tuple(range(n)), tuple(range(m * n - 1, (m - 1) * n - 1, -1))]; emit(p, raw(vs, fs), mat, bevel, 1, M, ang=35)

def joint(p, c, r, w, mat=FRAME, cap=TRIM, ax=(1, 0, 0)):
    c, ax = V(c), V(ax); cyl(p, c - ax * w / 2, c + ax * w / 2, r, r, mat, 20, .06)
    for s in (-1, 1):
        q = c + ax * s * w / 2; lathe(p, q - ax * s * .02, ax * s, [(0, r * .78), (.08, r * .78), (.08, r * .6), (.03, r * .56), (.03, r * .34), (.13, r * .3), (.13, .001)], cap, 20)

def tube(p, pts, r, mat=RUBBER, n=7, sub=5):
    P = [V(q) for q in pts]; Q = []
    for i in range(len(P) - 1):
        a, b, c, d = P[max(i - 1, 0)], P[i], P[i + 1], P[min(i + 2, len(P) - 1)]
        for k in range(sub): t = k / sub; Q.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    Q.append(P[-1]); vs, fs = [], []; u = (Q[1] - Q[0]).orthogonal().normalized()
    for i, q in enumerate(Q):
        d = (Q[min(i + 1, len(Q) - 1)] - Q[max(i - 1, 0)]).normalized(); u = (u - d * u.dot(d)).normalized(); w = d.cross(u); rr = r * (1.12 if i % 2 else .94)
        vs += [q + (u * math.cos(t) + w * math.sin(t)) * rr for t in (2 * math.pi * k / n for k in range(n))]
    for j in range(len(Q) - 1): fs += [(j * n + i, (j + 1) * n + i, (j + 1) * n + (i + 1) % n, j * n + (i + 1) % n) for i in range(n)]
    emit(p, raw(vs, fs + [tuple(range(n)), tuple(range(len(vs) - 1, len(vs) - n - 1, -1))]), mat, 0)

def piston(p, a, b, r, k=.55):
    a, b = V(a), V(b); m = a.lerp(b, k); cyl(p, a, m, r, r, FRAME, 12, .03); cyl(p, m, b, r * .58, r * .58, STEEL, 12, 0); cyl(p, m.lerp(a, .08), m, r * 1.18, r * 1.18, TRIM, 12, .02)
    for q in (a, b): lathe(p, q - V((r * 1.2, 0, 0)), (1, 0, 0), [(0, r * 1.1), (r * 2.4, r * 1.1)], FRAME, 12, .03)

class Loft:
    """tabung superelips: seksi (pusat, setengah-lebar, setengah-tinggi, eksponen) sepanjang sumbu"""
    def __init__(s, secs, side=(1, 0, 0), up=(0, 1, 0)): s.c = [V(q[0]) for q in secs]; s.w = [q[1] for q in secs]; s.h = [q[2] for q in secs]; s.x = [q[3] if len(q) > 3 else 2.6 for q in secs]; s.sd, s.up = V(side), V(up)
    def at(s, t, a, off=0):
        n = len(s.c) - 1; t = max(0., min(1., t)) * n; i = min(int(t), n - 1); f = t - i; g = f * f * (3 - 2 * f) * .5 + f * .5; L = lambda q: q[i] + (q[i + 1] - q[i]) * g
        c, w, h, e = L(s.c), L(s.w), L(s.h), L(s.x); ca, sa = math.cos(a), math.sin(a)
        return c + s.sd * (math.copysign(abs(ca) ** (2 / e), ca) * (w + off)) + s.up * (math.copysign(abs(sa) ** (2 / e), sa) * (h + off))
    def solid(s, p, mat, rings=12, n=24, bevel=0, t0=0, t1=1, off=0, ribs=0):
        vs = []
        for j in range(rings + 1):
            t = t0 + (t1 - t0) * j / rings; vs += [s.at(t, 2 * math.pi * i / n, off - (ribs if j % 2 else 0)) for i in range(n)]
        fs = [(j * n + i, (j + 1) * n + i, (j + 1) * n + (i + 1) % n, j * n + (i + 1) % n) for j in range(rings) for i in range(n)]
        emit(p, raw(vs, fs + [tuple(range(n)), tuple(range(len(vs) - 1, len(vs) - n - 1, -1))]), mat, bevel, 1, None, ang=35)
    def plate(s, p, t0, t1, a0, a1, mat, off=.1, th=.16, skew=0, nose=0, tail=0, bevel=.05, nu=8, nv=6, rise=0, inset=0, taper=0):
        """pelat zirah melengkung; skew = kemiringan tepi; nose/tail = ujung meruncing; rise = ujung belakang terangkat"""
        a0, a1 = math.radians(a0), math.radians(a1); top, bot = [], []
        for i in range(nu + 1):
            for j in range(nv + 1):
                u, v = i / nu, j / nv; m = 1 - abs(2 * v - 1)
                t = t0 + (t1 - t0) * u + skew * (v - .5) + (nose * m * u) - (tail * m * (1 - u)); k = taper * (1 - u); a = a0 + (a1 - a0) * (k / 2 + v * (1 - k)); o = off + rise * (1 - u) ** 2
                top.append(s.at(t, a, o + th)); bot.append(s.at(t, a, o))
        N = len(top); q = lambda i, j: i * (nv + 1) + j; fs = []
        for i in range(nu):
            for j in range(nv): fs += [(q(i, j), q(i, j + 1), q(i + 1, j + 1), q(i + 1, j)), tuple(N + k for k in (q(i, j), q(i + 1, j), q(i + 1, j + 1), q(i, j + 1)))]
        bd = [q(i, 0) for i in range(nu)] + [q(nu, j) for j in range(nv)] + [q(i, nv) for i in range(nu, 0, -1)] + [q(0, j) for j in range(nv, 0, -1)]
        fs += [(bd[k], bd[(k + 1) % len(bd)], N + bd[(k + 1) % len(bd)], N + bd[k]) for k in range(len(bd))]
        emit(p, raw(top + bot, fs), mat, bevel, 1, None, ang=50)

def keris(p, base, d, up, L, w, mat, luk=5, th=.16, amp=.12, edge=GLOW, n=30):
    """bilah keris ber-luk: pusat bergelombang, penampang belah ketupat"""
    b, d, up = V(base), V(d).normalized(), V(up); up = (up - d * up.dot(d)).normalized(); s = d.cross(up); vs, fs = [], []
    for i in range(n + 1):
        t = i / n; r = w * (1 - t) ** .62 * (.82 + .18 * math.cos(t * 9)) * (1.25 - .25 * min(1, t * 6)) + .004; c = b + d * L * t + up * (math.sin(t * luk * math.pi) * amp * w * (1.4 - t) * min(1, t * 8)); h = th * (1 - t * .8)
        vs += [c + up * r, c + s * h, c - up * r, c - s * h]
    for i in range(n): fs += [(i * 4 + k, i * 4 + 4 + k, i * 4 + 4 + (k + 1) % 4, i * 4 + (k + 1) % 4) for k in range(4)]
    emit(p, raw(vs, fs + [(0, 1, 2, 3), tuple(range(4 * n + 3, 4 * n - 1, -1))]), mat, .012, ang=60)
    if edge is not None:
        for q in (1, -1):
            vs2, fs2 = [], []
            for i in range(n - 2):
                t = .03 + i / n; r = w * (1 - t) ** .62 * .16; c = b + d * L * t + up * (math.sin(t * luk * math.pi) * amp * w * (1.4 - t) * min(1, t * 8)) + s * q * (th * (1 - t * .8) * .86); vs2 += [c + up * r, c + s * q * .03, c - up * r]
            for i in range(n - 3): fs2 += [(i * 3 + k, i * 3 + 3 + k, i * 3 + 3 + (k + 1) % 3, i * 3 + (k + 1) % 3) for k in range(3)]
            emit(p, raw(vs2, fs2), edge, 0)

def claw(p, base, fwd, down, L, r, mat=STEEL, n=8, m=7, curl=1.15):
    b, f, dn = V(base), V(fwd).normalized(), V(down).normalized(); s = f.cross(dn); vs, fs = [], []; c = b.copy()
    for i in range(n + 1):
        t = i / n; a = t * curl; dr = f * math.cos(a) + dn * math.sin(a); u = dn * math.cos(a) - f * math.sin(a)
        if i: c = c + dr * L / n
        k = r * (1 - t) ** .75 + .003; vs += [c + s * math.cos(q) * k * .55 + u * math.sin(q) * k for q in (2 * math.pi * j / m for j in range(m))]
    for j in range(n): fs += [(j * m + i, (j + 1) * m + i, (j + 1) * m + (i + 1) % m, j * m + (i + 1) % m) for i in range(m)]
    emit(p, raw(vs, fs + [tuple(range(m)), tuple(range(len(vs) - 1, len(vs) - m - 1, -1))]), mat, 0)

def gunungan(p, c, h, w, th, mat, M=None, glow=True):
    """sirip gunungan (kayon wayang), tegak pada bidang y-z"""
    f = [(-.5, 0), (-.62, .12), (-.5, .3), (-.42, .42), (-.27, .6), (-.12, .8), (0, 1), (.12, .8), (.27, .6), (.42, .42), (.5, .3), (.62, .12), (.5, 0)]
    pr = [(c[2] + a * w, c[1] + b * h) for a, b in f]; prism(p, pr, c[0] - th / 2, c[0] + th / 2, mat, .035, M=M)
    if glow:
        g = [(c[2] + a * w * .5, c[1] + h * .16 + b * h * .55) for a, b in f]; prism(p, g, c[0] - th / 2 - .03, c[0] + th / 2 + .03, GLOW, .01, M=M)

def vents(p, c, s, n, M=None, mat=FRAME, glow=False):
    box(p, c, s, RUBBER if not glow else GLOW, .02, M)
    for i in range(n): box(p, (c[0], c[1] + s[1] * ((i + .5) / n - .5), c[2]), (s[0] * 1.06, s[1] / n * .42, s[2] * 1.12), mat, .02, M)

def bolts(p, pts, d, r=.07, mat=STEEL):
    for q in pts: lathe(p, q, d, [(0, r), (r * .6, r), (r * .9, r * .6), (r * .9, .001)], mat, 6)

def nozzle(p, c, d, r, L, glow=True):
    lathe(p, c, d, [(0, r * .55), (L * .12, r * .8), (L * .2, r * .72), (L * .3, r * .74), (L, r), (L, r * .9), (L * .45, r * .55), (L * .45, .001)], FRAME, 22)
    for k in (.42, .62, .82): lathe(p, V(c) + V(d).normalized() * L * k, d, [(0, r * (.74 + .26 * (k - .3) / .7) * 1.04), (.07, r * (.74 + .26 * (k - .3) / .7) * 1.06)], TRIM, 22)
    if glow: lathe(p, V(c) + V(d).normalized() * L * .5, d, [(0, r * .5), (.04, r * .5), (.05, .001)], GLOW, 18)

# ---------- ekspor ----------
def bake(parts_world, rays=28, dist=5.):
    """AO per vertex; parts_world: [(Part, offset)] untuk satu robot utuh"""
    vs, fs = [], []
    for p, o in parts_world:
        k = len(vs); vs += [V(v) + V(o) for v in p.v]; fs += [[k + i for i in f] for f in p.f]
    t = bvhtree.BVHTree.FromPolygons(vs, fs); rng = np.random.RandomState(5); D = rng.normal(size=(rays, 3)); D /= np.linalg.norm(D, axis=1)[:, None]; D = [V(d) for d in D]
    for p, o in parts_world:
        o = V(o); p.ao = {}
        nr = [V((0, 0, 0)) for _ in p.v]
        for f in p.f:
            a, b, c = (V(p.v[f[i]]) for i in (0, 1, 2)); n = (b - a).cross(c - a)
            for i in f: nr[i] += n
        ao = []
        for q, n in zip(p.v, nr):
            if n.length < 1e-9: ao.append(1.); continue
            n.normalize(); w = V(q) + o + n * .035; s = tot = 0.
            for d in D:
                c = d.dot(n)
                if c < 0: d, c = -d, -c
                tot += c; h = t.ray_cast(w, d, dist)
                s += c * (1 if h[0] is None else min(1, (h[3] / dist) ** .6))
            ao.append(s / tot)
        p.ao = ao

def mesh_arrays(p, ang=38):
    """normal terbobot luas dengan ambang sudut -> bevel tampak halus"""
    P = np.array(p.v, dtype=np.float64); fn, fa = [], []
    for f in p.f:
        n = np.zeros(3); a = P[f[0]]
        for i in range(1, len(f) - 1): n += np.cross(P[f[i]] - a, P[f[i + 1]] - a)
        l = np.linalg.norm(n); fn.append(n / l if l > 1e-12 else np.array([0, 1, 0.])); fa.append(l)
    vf = [[] for _ in p.v]
    for i, f in enumerate(p.f):
        for v in f: vf[v].append(i)
    c = math.cos(math.radians(ang)); key, out, idx = {}, [], []
    for i, f in enumerate(p.f):
        co = []
        for v in f:
            n = sum((fn[j] * fa[j] for j in vf[v] if fn[j] @ fn[i] > c), np.zeros(3)); n = n / (np.linalg.norm(n) or 1); q = tuple(np.round(n * 127).astype(int)); k = (v, q, p.m[i], p.e[i], p.r[i])
            if k not in key: key[k] = len(out); out.append((*p.v[v], *q, p.m[i], round(p.ao[v] * 255), p.e[i], int(p.r[i] * 255)))
            co.append(key[k])
        if fa[i] < 1e-10: continue
        idx += [co[t] for j in range(1, len(f) - 1) for t in (0, j, j + 1)]
    return np.array(out), np.array(idx)
