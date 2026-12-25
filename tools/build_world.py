"""Olah parquet Overture -> assets/world.json (skyline, garis pantai, POI), assets/map.jpg, assets/tiles/<x>_<z>.json
Pakai: python tools/build_world.py <folder_parquet> <folder_assets>
Sumbu: +x timur, +z selatan, meter; titik nol = Bundaran HI."""
import sys, os, json, gzip, base64, math, random, heapq, collections, re, time, shutil
import numpy as np, shapely, pyarrow.parquet as pq, mapbox_earcut as earcut
from concurrent.futures import ThreadPoolExecutor
from PIL import Image, ImageDraw
from shapely.geometry import Point, LineString
from shapely.ops import substring
D, OUT = sys.argv[1:3]; random.seed(7); np.random.seed(7); T0 = time.time()
LON0, LAT0 = 106.8230, -6.1950; KX, KZ = 111320 * math.cos(math.radians(LAT0)), 110574
Q, TS = 5.0, 2000                                      # 0.2 m, petak 2 km
def proj(g): return shapely.transform(g, lambda c: np.column_stack([(c[:, 0] - LON0) * KX, -(c[:, 1] - LAT0) * KZ]))
def ll(lon, lat): return ((lon - LON0) * KX, -(lat - LAT0) * KZ)
def rd(n, cols):
    d = pq.read_table(f"{D}/{n}.parquet", columns=cols + ["geometry"]).to_pydict(); d["g"] = proj(shapely.from_wkb(d.pop("geometry"))); return d
def nm(n): return (n or {}).get("primary")
def log(*a): print(round(time.time() - T0, 1), *a, flush=True)
def pack(arrs):
    head, blob = {}, b""
    for k, (a, dt) in arrs.items():
        a = np.asarray(a, dtype=dt); blob += b"\0" * (-len(blob) % 4); head[k] = [a.dtype.str[1:], len(blob), int(a.size)]; blob += a.tobytes()
    return dict(head=head, data=base64.b64encode(gzip.compress(blob, 9)).decode())
def dxy(P): P = np.round(np.asarray(P)[:, :2] * Q).astype(int); return P[:1].tolist() + np.diff(P, axis=0).tolist()
tiles = collections.defaultdict(lambda: collections.defaultdict(list))
def tid(x, z): return (int(x // TS), int(z // TS))

dv = pq.read_table(D + "/division_area.parquet", columns=["subtype", "region", "class", "geometry"]).to_pylist()
JK = proj(shapely.unary_union([shapely.from_wkb(r["geometry"]) for r in dv if r["subtype"] == "region" and r["region"] == "ID-JK"]).buffer(.003)); shapely.prepare(JK)

# ---------- GARIS PANTAI / DASAR LAUT ----------
wt = rd("water", ["class", "subtype"]); ld = rd("land", ["class", "subtype"]); inf = rd("infrastructure", ["class", "names"])
GX0, GX1, GZ0, GZ1, GS = -50400, 17800, -112000, 20400, 32
W, H = math.ceil((GX1 - GX0) / GS), math.ceil((GZ1 - GZ0) / GS); SS = 2
def raster(polys, fill0, holes=True):
    im = Image.new("L", (W * SS, H * SS), fill0); dr = ImageDraw.Draw(im); f = lambda r: [((x - GX0) / GS * SS, (z - GZ0) / GS * SS) for x, z in np.array(r.coords)[:, :2]]
    for p in polys:
        for q in getattr(p, "geoms", [p]):
            if q.geom_type != "Polygon": continue
            dr.polygon(f(q.exterior), fill=255 - fill0)
            for h in q.interiors if holes else []: dr.polygon(f(h), fill=fill0)
    return np.array(im)
sea = raster([g for g, c in zip(wt["g"], wt["class"]) if c == "ocean"], 0) > 127
isl = [g for g, s, c in zip(ld["g"], ld["subtype"], ld["class"]) if s == "land" and c in ("islet", "island", "land") and "Polygon" in g.geom_type]
sea &= ~(raster(isl, 0) > 127)
reef = raster([g for g, s, c in zip(ld["g"], ld["subtype"], ld["class"]) if s == "reef" and "Polygon" in g.geom_type] + [g for g, c in zip(wt["g"], wt["class"]) if c == "shoal" and "Polygon" in g.geom_type], 0) > 127
north = np.zeros_like(sea); north[: int((-9000 - GZ0) / GS * SS)] = True   # laut di luar kotak data = laut
sea |= north & ~(raster(isl, 0) > 127) & (raster([JK], 0) >= 0) & (np.arange(sea.shape[0])[:, None] < (-22000 - GZ0) / GS * SS)
def edt(m):                                            # jarak ke piksel True (dua lintasan chamfer, cukup halus)
    d = np.where(m, 0., 1e6); a, b = 1., 2 ** .5
    for _ in range(2):
        for rng, s in ((range(1, d.shape[0]), -1), (range(d.shape[0] - 2, -1, -1), 1)):
            for i in rng:
                p = d[i + s]; v = np.minimum(d[i], p + a); v[1:] = np.minimum(v[1:], p[:-1] + b); v[:-1] = np.minimum(v[:-1], p[1:] + b)
                j = np.arange(v.size); v = np.minimum(np.minimum.accumulate(v - j) + j, (np.minimum.accumulate((v + j)[::-1]))[::-1] - j); d[i] = v
    return d
px = GS / SS; dl, ds, dr_ = edt(~sea) * px, edt(sea) * px, edt(reef) * px
sd = np.where(sea, -dl + px / 2, ds - px / 2)           # + darat, - laut
dep = np.clip(1.2 + dl * .028, 0, 60); rf = np.clip(dr_ / 90, 0, 1); dep = np.where(sea, dep * (rf * .93 + .07) + (1 - rf) * 1.2, 0)
ds2 = lambda a: a.reshape(H, SS, W, SS).mean((1, 3))
sd8 = np.clip(np.round(ds2(sd)) + 128, 0, 255).astype("u1"); dep8 = np.clip(np.round(ds2(dep) * 4), 0, 255).astype("u1")
log("pantai", W, H, "laut %", round(sea.mean() * 100))
def SD(P):
    P = np.asarray(P, float).reshape(-1, 2); return sd8[np.clip(((P[:, 1] - GZ0) / GS).astype(int), 0, H - 1), np.clip(((P[:, 0] - GX0) / GS).astype(int), 0, W - 1)].astype(int) - 128

# ---------- JALAN ----------
CLS = {"motorway":0,"trunk":1,"primary":2,"secondary":3,"tertiary":4,"unclassified":5,"residential":6,"living_street":7,"service":8,"unknown":7,"pedestrian":9}
WID = [11, 11, 10, 8.6, 7.2, 5.8, 5.2, 3.8, 4.6, 5]
t = pq.read_table(D + "/segment.parquet", columns=["bbox", "subtype", "class", "subclass"]); bb = t["bbox"].combine_chunks()
cx, cz = (np.array(bb.field("xmin")) + np.array(bb.field("xmax"))) / 2, (np.array(bb.field("ymin")) + np.array(bb.field("ymax"))) / 2
keep = shapely.contains_xy(JK, (cx - LON0) * KX, -(cz - LAT0) * KZ) & np.array([(a == "rail" and c != "subway") or (a == "road" and c in CLS and s not in ("crosswalk", "sidewalk", "parking_aisle", "driveway")) for a, c, s in zip(t["subtype"].to_pylist(), t["class"].to_pylist(), t["subclass"].to_pylist())])
import pyarrow as pa
s = pq.read_table(D + "/segment.parquet", columns=["names","subtype","class","subclass","connectors","width_rules","level_rules","access_restrictions","geometry"]).filter(pa.array(keep)).to_pydict()
s["g"] = proj(shapely.from_wkb(s.pop("geometry"))); log("segmen", len(s["g"]))
use = collections.Counter(c["connector_id"] for t_, cs in zip(s["subtype"], s["connectors"]) if t_ == "road" for c in cs or [])
edges, rails, rnames, rix = [], [], [], {}
def levels(rules, a, b):
    for r in rules or []:
        lo, hi = r["between"] or (0, 1)
        if min(hi, b) - max(lo, a) > .5 * (b - a): return r["value"]
    return 0
for i, g in enumerate(s["g"]):
    L0 = g.length
    if L0 < 4: continue
    lv = s["level_rules"][i]; cuts = {0., 1.}
    for r in lv or []:
        if r["between"]: cuts |= set(r["between"])
    if s["subtype"][i] == "rail":
        cs = sorted(cuts); rails += [dict(g=substring(g, a, b, True), lv=levels(lv, a, b), kind=int(s["class"][i] == "light_rail")) for a, b in zip(cs, cs[1:]) if b - a > 1e-4]; continue
    c = CLS[s["class"][i]]
    if c == 8 and L0 < 45: continue
    con = {}
    for k in s["connectors"][i] or []:
        if (c <= 4 and use[k["connector_id"]] > 1) or k["at"] in (0, 1): cuts.add(k["at"]); con[round(k["at"], 6)] = k["connector_id"]
    fw = bw = True
    for r in s["access_restrictions"][i] or []:
        w = r.get("when") or {}
        if r["access_type"] == "denied" and not w.get("mode") and not w.get("vehicle"):
            if w.get("heading") == "backward": bw = False
            if w.get("heading") == "forward": fw = False
    link = s["subclass"][i] == "link"; w = WID[c]
    if s["width_rules"][i]: w = max(2.5, min(24, s["width_rules"][i][0]["value"] or w))
    elif link: w = 6.2
    elif c <= 2 and fw and bw: w = 13
    elif s["subclass"][i] == "alley": w = 2.8
    n = nm(s["names"][i]) if c <= 4 else None; ni = 0
    if n:
        if n not in rix: rix[n] = len(rnames) + 1; rnames.append(n)
        ni = rix[n]
    cs = sorted(cuts)
    for a, b in zip(cs, cs[1:]):
        if (b - a) * L0 < .4: continue
        e = substring(g, a, b, True) if len(cs) > 2 else g
        if e.geom_type != "LineString": continue
        A, B = con.get(round(a, 6)) or (i, a), con.get(round(b, 6)) or (i, b)
        if not fw: e = e.reverse(); A, B = B, A
        edges.append(dict(g=e, c=c, w=w, lv=levels(lv, a, b) if lv else 0, one=not (fw and bw), link=link, n=ni, a=A, b=B))
log("edge", len(edges), "rel", len(rails))
def raise_net(E, Hh, slope, minlen):
    el = [k for k, e in enumerate(E) if e["lv"] >= 1]; low = [k for k, e in enumerate(E) if e["lv"] == 0]
    tree = shapely.STRtree([E[k]["g"] for k in low]); par = {k: k for k in el}
    def find(x):
        while par[x] != x: par[x] = par[par[x]]; x = par[x]
        return x
    ends = collections.defaultdict(list)
    for k in el:
        for p in (E[k]["g"].coords[0], E[k]["g"].coords[-1]): ends[(round(p[0]), round(p[1]))].append(k)
    for v in ends.values():
        for k in v[1:]: par[find(k)] = find(v[0])
    ln, cr = collections.Counter(), set(); q = tree.query([E[k]["g"] for k in el], predicate="crosses")
    for k in el: ln[find(k)] += E[k]["g"].length
    for a, j in q.T:
        g = E[el[a]]["g"]; p = g.intersection(E[low[j]]["g"]).centroid
        if min(p.distance(Point(g.coords[0])), p.distance(Point(g.coords[-1]))) > 2: cr.add(find(el[a]))
    fly = [k for k in el if find(k) in cr or ln[find(k)] > minlen]; key = lambda p: (round(p[0] * 2), round(p[1] * 2))
    best, heap, adj = {}, [], collections.defaultdict(list)
    for e in E:
        if e.get("c", 0) > 4 and e["lv"] < 1: continue
        g = e["g"]; e["d"] = d = [tuple(c) for c in shapely.get_coordinates(shapely.line_interpolate_point(g, np.linspace(0, g.length, max(2, math.ceil(g.length / 16) + 1))))]
        for p, q_ in zip(d, d[1:]): l = math.dist(p, q_); adj[key(p)].append((key(q_), l)); adj[key(q_)].append((key(p), l))
    for k in fly:
        for p in E[k]["d"]:
            h = Hh * min(E[k]["lv"], 3)
            if h > best.get(key(p), 0): best[key(p)] = h; heapq.heappush(heap, (-h, key(p)))
    while heap:
        h, p = heapq.heappop(heap); h = -h
        if h < best.get(p, 0): continue
        for q_, l in adj[p]:
            v = h - slope * l
            if v > .25 and v > best.get(q_, 0): best[q_] = v; heapq.heappush(heap, (-v, q_))
    m = 0
    for e in E:
        y = [best.get(key(p), 0) for p in e["d"]] if "d" in e else [0]
        if max(y) > .3: e["p"], e["y"] = e["d"], y; m += 1
        else: e["p"] = shapely.get_coordinates(shapely.simplify(e["g"], .45)).tolist(); e["y"] = [0] * len(e["p"])
    log("layang", len(fly), "/", len(el), "naik", m)
raise_net(edges, 6.6, .075, 160); raise_net(rails, 8.5, .035, 200)
nodes = {}
def nid(k): return nodes.setdefault(k, len(nodes))
def cut_long(e, mx=1400):                              # pecah edge sangat panjang agar muat di petaknya
    if e["g"].length < mx: return [e]
    P, Y = e["p"], e["y"]
    if len(P) < 3:
        g = e["g"]; n = math.ceil(g.length / 200); P = [g.interpolate(t, normalized=True).coords[0] for t in np.linspace(0, 1, n + 1)]; Y = [0] * len(P)
    m = len(P) // 2; A, B = dict(e), dict(e); A["p"], A["y"], B["p"], B["y"] = P[:m + 1], Y[:m + 1], P[m:], Y[m:]
    if "a" in e: k = ("cut", id(e), m); A["b"] = B["a"] = k
    A["g"], B["g"] = LineString(A["p"]), LineString(B["p"]); return cut_long(A, mx) + cut_long(B, mx)
def emit(pref, E, extra):
    for e in E:
        m = e["p"][len(e["p"]) // 2]; T = tid(m[0], m[1]); t = tiles[T]; o = np.array([T[0] * TS, T[1] * TS])
        t[pref + "n"].append(len(e["p"])); t[pref + "xy"] += dxy(np.array(e["p"])[:, :2] - o); t[pref + "y"] += [min(255, round(v * 8)) for v in e["y"]]
        for k, f in extra.items(): t[pref + k].append(f(e))
edges = [x for e in edges if e["lv"] >= 0 for x in cut_long(e)]; rails = [x for e in rails if e["lv"] >= 0 for x in cut_long(e)]
edges.sort(key=lambda e: -e["c"])
emit("R", edges, dict(c=lambda e: e["c"], w=lambda e: round(e["w"] * 10), f=lambda e: e["one"] + 2 * e["link"], m=lambda e: e["n"], a=lambda e: nid(e["a"]), b=lambda e: nid(e["b"]))); emit("L", rails, dict(k=lambda e: e["kind"]))
log("jalan selesai")

# ---------- AREA ----------
GRASS, WATER, FOREST, PITCH, PLAZA, DIRT, GRAVE, PARK_, TRACK, APRON, SAND, DOCK = range(12); AR = []
LU = {"park":(PARK_,2),"grass":(GRASS,3),"garden":(PARK_,3),"pitch":(PITCH,5),"recreation_ground":(GRASS,2),"cemetery":(GRAVE,2),"brownfield":(DIRT,1),"greenfield":(GRASS,1),"construction":(DIRT,1),"golf_course":(GRASS,1),"fairway":(GRASS,3),"green":(PITCH,4),"tee":(PITCH,4),"meadow":(GRASS,2),"farmland":(GRASS,1),"playground":(PLAZA,4),"pedestrian":(PLAZA,4),"track":(TRACK,4),"stadium":(PLAZA,1),"railway":(DIRT,1),"religious":(PLAZA,1),"industrial":(PLAZA,.4),"nature_reserve":(GRASS,.5),"theme_park":(PLAZA,.6),"zoo":(PARK_,.6)}
l = rd("land_use", ["class"]); parks, woods, trees, Wt = [], [], [], []
def ok(g): return JK.contains(g.representative_point()) if not g.is_empty else False
for c, g in zip(l["class"], l["g"]):
    if c in LU and "Polygon" in g.geom_type and g.area > 60 and ok(g):
        AR.append((LU[c][1], LU[c][0], g))
        if c in ("park","garden","grass","cemetery","recreation_ground","greenfield","meadow","zoo","golf_course"): parks.append(g)
for c, u, g in zip(ld["class"], ld["subtype"], ld["g"]):
    if c in ("wood","forest","scrub","shrubbery","wetland","grassland","beach","sand") and "Polygon" in g.geom_type and g.area > 60 and ok(g):
        AR.append(((3.2, GRASS, g) if c == "grassland" else (3.6, SAND, g) if c in ("beach", "sand") else (3.5, FOREST, g)))
        if c in ("wood","forest","wetland"): woods.append(g)
    elif c == "tree" and ok(g): trees.append((g.x, g.y))
    elif c == "tree_row" and g.geom_type == "LineString" and ok(g): trees += [(p.x, p.y) for p in (g.interpolate(t) for t in np.arange(0, g.length, 9))]
for c, g in zip(wt["class"], wt["g"]):
    if c in ("wastewater", "ocean", "shoal"): continue
    if "Line" in g.geom_type: g = g.buffer({"river":8,"canal":6,"stream":2.4}.get(c, 1.8), cap_style="flat")
    if "Polygon" in g.geom_type and g.area > 40 and ok(g): Wt.append(shapely.make_valid(g))
for c, g in zip(inf["class"], inf["g"]):
    if not ok(g): continue
    if c == "fountain" and "Polygon" in g.geom_type: AR.append((7, WATER, g))
    elif c == "parking" and "Polygon" in g.geom_type: AR.append((.5, PLAZA, g))
    elif c in ("apron", "helipad", "terminal") and "Polygon" in g.geom_type: AR.append((4, APRON, g))
    elif c in ("runway", "taxiway"): AR.append((4.5 + (c == "runway"), APRON, g.buffer(22 if c == "runway" else 9, cap_style="flat") if "Line" in g.geom_type else g))
    elif c in ("pier", "breakwater", "quay"): AR.append((8, DOCK, g.buffer(2.2, cap_style="flat") if "Line" in g.geom_type else g))
waterU = shapely.unary_union(Wt); shapely.prepare(waterU); AR += [(6, WATER, g) for g in getattr(waterU, "geoms", [waterU])]; AR.sort(key=lambda a: a[0])
allA = [shapely.make_valid(shapely.simplify(a[2], .5)) for a in AR]; mapA = [(a[1], g) for a, g in zip(AR, allA)]
for (z, k, _), g in zip(AR, allA):
    x0, z0, x1, z1 = g.bounds
    for tx in range(int(x0 // TS), int(x1 // TS) + 1):
        for tz in range(int(z0 // TS), int(z1 // TS) + 1):
            o = np.array([tx * TS, tz * TS]); one = x0 // TS == x1 // TS and z0 // TS == z1 // TS
            h = g if one else g.intersection(shapely.box(*o, *(o + TS)))
            for p in getattr(h, "geoms", [h]):
                if p.geom_type != "Polygon" or p.area < 15: continue
                rings = [shapely.get_coordinates(r)[:-1] - o for r in [p.exterior, *p.interiors]]; V = np.vstack(rings)
                if len(V) > 60000: continue
                tri = earcut.triangulate_float64(V, np.cumsum([len(r) for r in rings]).astype("u4"))
                if len(tri): t = tiles[(tx, tz)]; t["Av"] += dxy(V); t["At"].append(k); t["An"].append(len(V)); t["Am"].append(len(tri)); t["Ai"] += tri.tolist()
log("area", len(AR))

# ---------- BANGUNAN ----------
tb = pq.read_table(D + "/building.parquet", columns=["bbox","names","height","min_height","num_floors","class","subtype","has_parts","is_underground","geometry"])
bb = tb["bbox"].combine_chunks(); x = (np.array(bb.field("xmin")) - LON0) * KX; z = -(np.array(bb.field("ymin")) - LAT0) * KZ
tb = tb.filter(pa.array(shapely.contains_xy(JK, x, z))); N = len(tb); G = proj(shapely.from_wkb(tb["geometry"].to_numpy(zero_copy_only=False))); log("bangunan DKI", N)
A = shapely.area(G); C = shapely.get_coordinates(shapely.centroid(G)); npt = shapely.get_num_coordinates(G)
f64 = lambda n: tb[n].to_numpy(zero_copy_only=False).astype(float)
Hg, Fl, Mn = f64("height"), f64("num_floors"), np.nan_to_num(f64("min_height")); cl = np.array(tb["class"].to_pylist(), object); sub = np.array(tb["subtype"].to_pylist(), object)
names = np.array([nm(n) for n in tb["names"].to_pylist()], object); parts = np.array([bool(v) for v in tb["has_parts"].to_pylist()]); ug = np.array([bool(v) for v in tb["is_underground"].to_pylist()])
R1, R2 = np.random.random(N), np.random.random(N)
drv = [e for e in edges if e["c"] <= 8]; mt = shapely.STRtree([e["g"] for e in edges if e["c"] <= 2]); big = np.zeros(N, bool)
ci = np.where(A > 170)[0]; big[ci[np.unique(mt.query(shapely.points(C[ci]), predicate="dwithin", distance=95)[0])]] = True
core = np.exp(-((C[:, 0] / 4500) ** 2 + ((C[:, 1] - 800) / 6000) ** 2)); BG = big & (core > .12)      # Sudirman-Thamrin-Kuningan lebih tinggi
GLASS, OFFICE, APT, HOUSE, RUKO, MALL, CIVIC, HOLY, CANOPY = range(9)
hr = re.compile(r"Masjid|Mush?oll?a|Gereja|Katedral|Vihara|Wihara|Klenteng|Pura |Istiqlal"); cr = re.compile(r"Istana|Museum|Kementerian|Sekolah|SMA|SMP|SDN|Rumah Sakit|RS |Universitas"); ar = re.compile(r"Apart|Resid|Suite|Condo|Tower [A-F]\b")
hn = np.array([n is not None for n in names]); mk = lambda rx: np.array([bool(n and rx.search(n)) for n in names])
holy = np.isin(cl, ["mosque","church","temple","cathedral","chapel","shrine","synagogue"]) | (sub == "religious") | mk(hr)
off = np.isin(cl, ["office","commercial"]); h = Hg.copy(); h[(Fl > 0) & (h < Fl * 2.2)] = np.nan
m = np.isnan(h); hf = Fl * np.where((Fl > 8) & (off | (cl == None)), 3.9, 3.4) + .6
hd = np.select([cl == "roof", A < 60, A < 180, A < 450, A < 1200],
    [5, 3.2 + R1 * .9 + (R1 > .66) * 2.9, 3.6 + (R1 > .48) * 3.2 + R2, np.where(big, 9 + 3.4 * (R1 * 3).astype(int), 6 + 3.4 * (R1 * 2.4).astype(int)), np.where(BG, 14 + 3.8 * (R1 * R1 * 11).astype(int), 7.5 + 3.6 * (R1 * 3).astype(int))],
    np.where(BG, 16 + 3.9 * (R1 * R1 * 12).astype(int), 8 + 3.6 * (R1 * 2.6).astype(int)))
h[m] = np.where(Fl[m] > 0, hf[m], np.where(holy[m], np.clip(hd[m], 6, 12), hd[m])); h[names == "Masjid Istiqlal"] = 24; h = np.clip(h, 2.6, 383)
st = np.select([holy, cl == "roof", (np.isin(cl, ["apartments","residential","dormitory"]) & (h > 16)) | (mk(ar) & (h > 30)), np.isin(cl, ["government","public","school","university","hospital","college","train_station"]) | mk(cr), h > 75, h > 26, (A > 2500), h > 12.5, (A > 260) | (big & (h > 9))],
    [HOLY, CANOPY, APT, np.where(h < 40, CIVIC, OFFICE), np.where(R2 < .72, GLASS, OFFICE), np.array([GLASS, OFFICE, OFFICE, APT])[(R2 * 4).astype(int)], MALL, np.where(A > 500, OFFICE, RUKO), RUKO], HOUSE)
mon, hi, gbk, jis = ll(106.82717, -6.1754), ll(106.82306, -6.19498), ll(106.802606, -6.218563), None
dead = ug | (A < 16)
for (px_, pz), r, amin in ((mon, 75, 0), (hi, 40, 0), (gbk, 150, 9000)): dead |= (np.hypot(C[:, 0] - px_, C[:, 1] - pz) < r) & (A > amin)
# gedung ber-part
bp = rd("building_part", ["height","min_height","num_floors","min_floor"]); pt = shapely.STRtree(bp["g"]); pc_ = shapely.get_coordinates(shapely.centroid(bp["g"])); EX = []
for i in np.where(parts & ~dead)[0]:
    js = [j for j in pt.query(G[i]) if shapely.contains_xy(G[i], *pc_[j])]
    if js and sum(bp["g"][j].area for j in js) > .45 * A[i]:
        dead[i] = True; top = max(js, key=lambda j: (bp["height"][j] or 0, bp["g"][j].area))
        for j in js:
            hh = bp["height"][j] or (bp["num_floors"][j] or 0) * 3.8 or h[i]; mn = bp["min_height"][j] or (bp["min_floor"][j] or 0) * 3.8
            if hh - mn > 2: EX.append((bp["g"][j], min(hh, 383), mn, st[i], names[i] if j == top else None))
# rumah = kotak berorientasi
q5 = (npt == 5) & (shapely.get_type_id(G) == 3) & ~dead; low = (h <= 26) & (Mn < 1)
idx = np.where(q5 & low)[0]; P = shapely.get_coordinates(G[idx]).reshape(-1, 5, 2)[:, :4]
oth = np.where(~q5 & ~dead & low & (A < 260))[0]; P2 = shapely.get_coordinates(shapely.oriented_envelope(G[oth])); okn = len(P2) == 5 * len(oth)
if okn: idx, P = np.concatenate([idx, oth]), np.concatenate([P, P2.reshape(-1, 5, 2)[:, :4]])
E = np.roll(P, -1, 1) - P; Le = np.hypot(E[..., 0], E[..., 1]); w, d = (Le[:, 0] + Le[:, 2]) / 2, (Le[:, 1] + Le[:, 3]) / 2; rat = A[idx] / np.maximum(w * d, .1)
good = (rat > .6) & (w < 63) & (d < 63) & (w > 1.5) & (d > 1.5); idx, w, d, E = idx[good], w[good], d[good], E[good]
fx = np.where(rat[good] < .93, np.sqrt(rat[good]), 1); w, d = w * fx, d * fx; an = np.arctan2(E[:, 0, 1], E[:, 0, 0]) % math.pi; sw = an >= math.pi / 2; an = np.where(sw, an - math.pi / 2, an); w, d = np.where(sw, d, w), np.where(sw, w, d)
c = P[good].mean(1); T = np.floor(c / TS).astype(int); rx, rz = np.round((c - T * TS) * Q).astype(int), None
mort = np.zeros(len(c), dtype=np.int64); cell = (rx // 2500); fine = rx // 40
for b_ in range(8): mort |= ((fine[:, 0] >> b_) & 1).astype(np.int64) << (2 * b_) | ((fine[:, 1] >> b_) & 1).astype(np.int64) << (2 * b_ + 1)
order = np.lexsort((mort, cell[:, 0] + cell[:, 1] * 4, T[:, 0], T[:, 1])); tk = T[order]; br = np.where(np.any(np.diff(tk, axis=0) != 0, axis=1))[0] + 1
for ch in np.split(order, br):
    t = tiles[tuple(int(v) for v in T[ch[0]])]; r = rx[ch]; dl_ = np.diff(r, axis=0, prepend=[[0, 0]])
    t["Hx"], t["Hz"] = dl_[:, 0], dl_[:, 1]; t["Hw"], t["Hd"] = np.round(w[ch] * 4), np.round(d[ch] * 4); t["Ha"] = np.round(an[ch] / (math.pi / 2) * 255); t["Hh"] = np.clip(np.round(h[idx[ch]] * 8), 0, 255); t["Hs"] = st[idx[ch]]
done = np.zeros(N, bool); done[idx] = True; log("rumah instanced", len(idx))
# poligon: < 28 m ke petak, sisanya ke skyline global
SK, nms = [], {}
def addb(g, hh, b0, s_, n):
    for p in getattr(g, "geoms", [g]):
        if p.geom_type != "Polygon": continue
        p = shapely.Polygon(p.exterior); a = p.area; p = shapely.simplify(p, .35 if a < 400 else .5); k = 1.
        while len(p.exterior.coords) > 61: p = shapely.simplify(p, k); k *= 1.5
        if p.is_empty or not p.is_valid or p.area < 10 or p.geom_type != "Polygon": continue
        p = shapely.geometry.polygon.orient(p, 1); c = p.centroid; V = shapely.get_coordinates(p.exterior)[:-1]
        if hh >= 28: SK.append((c.x, c.y, V, hh, b0, s_, n, a)); continue
        T = tid(c.x, c.y); t = tiles[T]; t["Bn"].append(len(V)); t["Bxy"] += dxy(V - np.array(T) * TS); t["Bh"].append(round(hh * 10)); t["Bb"].append(round(b0 * 10)); t["Bs"].append(s_)
for i in np.where(~done & ~dead)[0]: addb(G[i], h[i], Mn[i], int(st[i]), names[i])
for e in EX: addb(e[0], e[1], e[2], int(e[3]), e[4])
tr = shapely.STRtree([shapely.Polygon(x[2]) for x in SK]); drop = set()
for a, b_ in tr.query(tr.geometries, predicate="intersects").T:
    if a < b_ and SK[a][4] == SK[b_][4] and a not in drop and b_ not in drop:
        m_ = tr.geometries[a].intersection(tr.geometries[b_]).area
        if m_ > .8 * min(SK[a][7], SK[b_][7]) and max(SK[a][7], SK[b_][7]) < 1.6 * min(SK[a][7], SK[b_][7]): drop.add(b_ if SK[b_][3] <= SK[a][3] else a)
SK = [x for i, x in enumerate(SK) if i not in drop]; SK.sort(key=lambda x: (x[1] // 500, x[0] // 500))
for i, x_ in enumerate(SK):
    if x_[6]: nms[i] = x_[6]
log("skyline", len(SK), ">60m", sum(x[3] > 60 for x in SK), ">150m", sum(x[3] > 150 for x in SK), "poligon petak", sum(len(t["Bn"]) for t in tiles.values()))

# ---------- POHON, LAMPU, ZEBRA ----------
alive = np.where(~dead)[0]; bt = shapely.STRtree(G[alive]); ew = np.array([e["w"] / 2 for e in drv]); rt = shapely.STRtree(shapely.buffer(np.array([e["g"] for e in drv]), ew + .6, quad_segs=2))
def free(P, pad=1.5):
    P = np.asarray(P, float).reshape(-1, 2); pt_ = shapely.points(P); bad = np.zeros(len(P), bool)
    bad[bt.query(pt_, predicate="dwithin", distance=pad)[0]] = True; bad[rt.query(pt_, predicate="intersects")[0]] = True
    return ~(bad | shapely.contains_xy(waterU, P[:, 0], P[:, 1]) | (SD(P) < 6) | ~shapely.contains_xy(JK, P[:, 0], P[:, 1]))
def scatter(g, d, mx=6000):
    x0, y0, x1, y1 = g.bounds; n = min(mx * 3, int((x1 - x0) * (y1 - y0) / d)); P = np.column_stack([np.random.uniform(x0, x1, n), np.random.uniform(y0, y1, n)]); return P[shapely.contains_xy(g, P[:, 0], P[:, 1])]
par, lamps = [np.array(trees)], []; kinds = [np.zeros(len(trees))]
for g in woods: p = scatter(g, 130); par.append(p); kinds.append((np.random.random(len(p)) < (.45 if g.centroid.y < -11000 else .05)).astype(int))
for g in parks: p = scatter(g, 330); par.append(p); kinds.append((np.random.random(len(p)) < .12).astype(int))
x0, z0, x1, z1 = -16500, -13500, 17000, 20000; n = 330000; P = np.column_stack([np.random.uniform(x0, x1, n), np.random.uniform(z0, z1, n)]); par.append(P); kinds.append((np.random.random(n) < .13).astype(int))
stp = []
for e in drv:
    if e["c"] > 4 or max(e["y"]) > .4: continue
    L = e["g"].length
    for side in (1, -1):
        ts = np.arange(6 + random.random() * 6, L - 4, 17 if e["c"] <= 3 else 24)
        if L < 14 or not len(ts): continue
        ts = ts + np.random.uniform(-2, 2, len(ts)); p, q = shapely.get_coordinates(shapely.line_interpolate_point(e["g"], ts)), shapely.get_coordinates(shapely.line_interpolate_point(e["g"], ts + .8)); v = q - p; v /= np.maximum(np.hypot(v[:, 0], v[:, 1]), 1e-3)[:, None]; nn = np.column_stack([-v[:, 1], v[:, 0]]) * side
        stp.append(np.column_stack([p + nn * (e["w"] / 2 + 1.7), np.random.random(len(ts)) < (.22 if e["c"] <= 2 else .06)]))
        if side == 1 and e["c"] <= 3:
            j = np.arange(0, len(ts), 2); lamps.append(np.column_stack([p[j] + nn[j] * (e["w"] / 2 + 1), np.arctan2(-nn[j, 0], -nn[j, 1])]))
stp = np.vstack(stp); par.append(stp[:, :2]); kinds.append(stp[:, 2]); P, K = np.vstack(par), np.concatenate(kinds); f = free(P); P, K = P[f], K[f]
_, u = np.unique(np.round(P / 4.5).astype(int), axis=0, return_index=True); P, K = P[u], K[u]
for (a, b_), r in ((mon, 62), (hi, 45), (gbk, 165)): f = np.hypot(P[:, 0] - a, P[:, 1] - b_) > r; P, K = P[f], K[f]
def bytile(P, fn):
    T = np.floor(P[:, :2] / TS).astype(int); o = np.lexsort((P[:, 0] // 250, P[:, 1] // 250, T[:, 0], T[:, 1])); T = T[o]; br = np.where(np.any(np.diff(T, axis=0) != 0, axis=1))[0] + 1
    for ch in np.split(o, br): k = tuple(int(v) for v in np.floor(P[ch[0], :2] / TS)); fn(tiles[k], np.round((P[ch, :2] - np.array(k) * TS) * Q).astype(int), ch)
def ft(t, r, ch): t["Tx"], t["Tz"] = np.diff(r[:, 0], prepend=0), np.diff(r[:, 1], prepend=0); t["Tk"] = K[ch]
bytile(P, ft); LP = np.vstack(lamps); LP = LP[free(LP[:, :2], .6)]
def fl(t, r, ch): t["Px"], t["Pz"] = r[:, 0], r[:, 1]; t["Pa"] = np.round((LP[ch, 2] % (2 * math.pi)) / (2 * math.pi) * 255)
bytile(LP, fl); zb = []; zt = shapely.STRtree([e["g"] for e in drv]); cp = [g for c_, g in zip(inf["class"], inf["g"]) if c_ == "crossing" and g.geom_type == "Point" and ok(g)]
for g, j in zip(cp, zt.nearest(cp)):
    e = drv[j]
    if e["c"] <= 4 and e["g"].distance(g) < 3 and max(e["y"]) < .3: t = e["g"].project(g); p, q, m_ = e["g"].interpolate(max(0, t - 1)), e["g"].interpolate(t + 1), e["g"].interpolate(t); zb.append((m_.x, m_.y, math.atan2(q.x - p.x, q.y - p.y), e["w"]))
zb = np.array(zb)
def fz(t, r, ch): t["Zx"], t["Zz"] = r[:, 0], r[:, 1]; t["Za"] = np.round(zb[ch, 2] * 1000); t["Zw"] = np.round(zb[ch, 3] * 10)
bytile(zb, fz); log("pohon", len(P), "lampu", len(LP), "zebra", len(zb), "node", len(nodes))

# ---------- PETA WARNA ----------
MX0, MZ0, MW, MP = -17600, -14400, 35600, 2048; k = MP * 2 / MW; im = Image.new("RGB", (MP * 2, MP * 2), (126, 120, 108)); dr = ImageDraw.Draw(im); f = lambda c: [((x - MX0) * k, (z - MZ0) * k) for x, z in c]
dens, _, _ = np.histogram2d(C[:, 1], C[:, 0], bins=256, range=[[MZ0, MZ0 + MW], [MX0, MX0 + MW]], weights=np.minimum(A, 900)); dens = np.clip(dens / (MW / 256) ** 2 * 2.2, 0, 1)
gy_, gx_ = np.mgrid[0:256, 0:256]; out_ = ~shapely.contains_xy(JK, MX0 + (gx_ + .5) * MW / 256, MZ0 + (gy_ + .5) * MW / 256); dens = np.where(out_, .55 + .25 * np.sin(gx_ * .31 + 2 * np.sin(gy_ * .17)) * np.sin(gy_ * .27), dens)
base = np.array(Image.fromarray((dens * 255).astype("u1")).resize((MP * 2, MP * 2), Image.BICUBIC)) / 255.; nz = np.random.normal(0, 1, (MP * 2, MP * 2)); a_ = np.array([92, 104, 70]); b1 = np.array([146, 122, 104])
im = Image.fromarray(np.clip(a_ + (b1 - a_) * base[..., None] + nz[..., None] * (6 + 14 * base[..., None]), 0, 255).astype("u1")); dr = ImageDraw.Draw(im)
COL = {GRASS:(96,122,62),WATER:(52,74,74),FOREST:(56,84,42),PITCH:(84,130,62),PLAZA:(150,144,134),DIRT:(150,126,96),GRAVE:(92,116,66),PARK_:(80,110,54),TRACK:(150,80,60),APRON:(120,120,120),SAND:(206,188,150),DOCK:(130,126,120)}
for t_, g in mapA:
    for p in getattr(g, "geoms", [g]):
        if p.geom_type != "Polygon": continue
        if not p.interiors: dr.polygon(f(shapely.get_coordinates(p.exterior)), fill=COL[t_]); continue
        b_ = p.bounds; x_, y_ = int((b_[0] - MX0) * k) - 1, int((b_[1] - MZ0) * k) - 1; mk_ = Image.new("L", (int((b_[2] - b_[0]) * k) + 4, int((b_[3] - b_[1]) * k) + 4), 0); dm = ImageDraw.Draw(mk_)
        for n_, r_ in enumerate([p.exterior, *p.interiors]): dm.polygon([(u - x_, v - y_) for u, v in f(shapely.get_coordinates(r_))], fill=255 if n_ == 0 else 0)
        im.paste(COL[t_], (x_, y_), mk_)
for e in edges:
    if e["c"] <= 6: dr.line(f([q[:2] for q in e["p"]]), fill=(96, 96, 98) if e["c"] <= 4 else (118, 114, 108), width=max(1, round(e["w"] * k * (1.5 if e["c"] <= 3 else 1))))
os.makedirs(OUT, exist_ok=True); im.resize((MP, MP), Image.LANCZOS).save(OUT + "/map.jpg", quality=86); log("map.jpg", os.path.getsize(OUT + "/map.jpg") // 1024, "KB")

# ---------- TULIS ----------
DT = {"Rn":"u2","Rxy":"i2","Ry":"u1","Rc":"u1","Rw":"u1","Rf":"u1","Rm":"u2","Ra":"u4","Rb":"u4","Ln":"u2","Lxy":"i2","Ly":"u1","Lk":"u1","Av":"i2","At":"u1","An":"u2","Am":"u4","Ai":"u2","Hx":"i2","Hz":"i2","Hw":"u1","Hd":"u1","Ha":"u1","Hh":"u1","Hs":"u1","Bn":"u1","Bxy":"i2","Bh":"u2","Bb":"u2","Bs":"u1","Tx":"i2","Tz":"i2","Tk":"u1","Px":"i2","Pz":"i2","Pa":"u1","Zx":"i2","Zz":"i2","Za":"i2","Zw":"u1"}
shutil.rmtree(OUT + "/tiles", ignore_errors=True); os.makedirs(OUT + "/tiles"); tot = []
def wr(kv):
    (x, z), t = kv; p = f"{OUT}/tiles/{x}_{z}.json"; json.dump(pack({k: (v, DT[k]) for k, v in t.items() if len(v)}), open(p, "w"), separators=(",", ":")); return os.path.getsize(p)
with ThreadPoolExecutor(4) as ex: tot = list(ex.map(wr, tiles.items()))
xy = []; [xy.extend(dxy(x[2] - np.array([x[0], x[1]]))) for x in SK]
wd = pack({"sd": (sd8, "u1"), "dep": (dep8, "u1"), "Sc": (np.array([x[:2] for x in SK]), "f4"), "Sn": ([len(x[2]) for x in SK], "u1"), "Sxy": (xy, "i2"), "Sh": ([round(x[3] * 10) for x in SK], "u2"), "Sb": ([round(x[4] * 10) for x in SK], "u2"), "Ss": ([x[5] for x in SK], "u1")})
POI = [("Bundaran HI",106.82306,-6.19498),("Monas",106.82717,-6.1754),("Semanggi",106.8146,-6.2197),("Gelora Bung Karno",106.8026,-6.2186),("SCBD",106.8085,-6.2262),("Mega Kuningan",106.8262,-6.2285),("Kota Tua",106.8133,-6.1352),("Ancol",106.8330,-6.1228),("Jakarta International Stadium",106.8594,-6.1257),("Tanjung Priok",106.8850,-6.1060),("Pantai Indah Kapuk",106.7400,-6.1080),("Kelapa Gading",106.9080,-6.1575),("Blok M",106.7989,-6.2443),("Halim Perdanakusuma",106.8910,-6.2665),("Taman Mini",106.8952,-6.3024),("Ragunan",106.8205,-6.3125),("Pulau Bidadari",106.7466,-6.0357),("Pulau Untung Jawa",106.7058,-5.9775),("Pulau Pari",106.6190,-5.8580),("Pulau Tidung",106.4940,-5.7970),("Pulau Pramuka",106.6140,-5.7460),("Pulau Harapan",106.5780,-5.6530),("Pulau Sepa",106.5850,-5.5720),("Pulau Sebira",106.4610,-5.2050)]
wd.update(credit="(c) OpenStreetMap contributors (ODbL), Overture Maps Foundation, Google Open Buildings (CC BY 4.0), Microsoft", q=Q, ts=TS, grid=[GX0, GZ0, GS, W, H], map=[MX0, MZ0, MW], tiles=[f"{a}_{b}" for a, b in tiles], roadNames=rnames, names=nms, poi=[[n, *[round(v) for v in ll(a, b)]] for n, a, b in POI])
json.dump(wd, open(OUT + "/world.json", "w"), ensure_ascii=False, separators=(",", ":"))
log("petak", len(tot), "total MB", round(sum(tot) / 1e6, 1), "maks KB", max(tot) // 1024, "world KB", os.path.getsize(OUT + "/world.json") // 1024)
