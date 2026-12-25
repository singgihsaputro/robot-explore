"""Ambil data asli DKI Jakarta + Kepulauan Seribu (bangunan, jalan, air, taman) dari Overture Maps.
Pakai: python tools/fetch_overture.py <folder_output>
Data (c) OpenStreetMap contributors, Overture Maps Foundation (ODbL)."""
import sys, os, re, io, time, concurrent.futures as cf
import requests, pyarrow as pa, pyarrow.parquet as pq, pyarrow.compute as pc
OUT = sys.argv[1]; REL = sys.argv[2] if len(sys.argv) > 2 else "2026-12-16.0"
HOST = "https://overturemaps-us-west-2.s3.us-west-2.amazonaws.com/"
# barat, selatan, timur, utara : seluruh DKI Jakarta daratan + Kepulauan Seribu
BBOX = (106.38, -6.385, 106.99, -5.15)
ses = requests.Session(); ses.mount("https://", requests.adapters.HTTPAdapter(pool_maxsize=64, max_retries=4))

class Http(io.RawIOBase):
    def __init__(s, key, size): s.u, s.n, s.p = HOST + key, size, 0
    def seekable(s): return True
    def readable(s): return True
    def tell(s): return s.p
    def seek(s, o, w=0): s.p = o if w == 0 else (s.p + o if w == 1 else s.n + o); return s.p
    def read(s, k=-1):
        if k < 0: k = s.n - s.p
        if k == 0: return b""
        r = ses.get(s.u, headers={"Range": f"bytes={s.p}-{s.p+k-1}"}, timeout=90); r.raise_for_status()
        s.p += len(r.content); return r.content

def listing(prefix):
    out, tok = [], None
    while True:
        q = {"list-type": 2, "prefix": prefix}
        if tok: q["continuation-token"] = tok
        x = ses.get(HOST, params=q, timeout=60).text
        out += [(k, int(z)) for k, z in re.findall(r"<Key>([^<]+)</Key>.*?<Size>(\d+)</Size>", x) if k.endswith("parquet")]
        m = re.search(r"<NextContinuationToken>([^<]+)<", x)
        if not m: return out
        tok = m.group(1)

def hits(f):
    pf = pq.ParquetFile(Http(*f)); md = pf.metadata
    names = [md.schema.column(i).path for i in range(md.num_columns)]
    ix = {k: names.index("bbox." + k) for k in ("xmin", "xmax", "ymin", "ymax")}
    res = []
    for g in range(md.num_row_groups):
        rg = md.row_group(g); st = {k: rg.column(i).statistics for k, i in ix.items()}
        if any(v is None or not v.has_min_max for v in st.values()): res.append(g); continue
        if st["xmin"].min <= BBOX[2] and st["xmax"].max >= BBOX[0] and st["ymin"].min <= BBOX[3] and st["ymax"].max >= BBOX[1]: res.append(g)
    return f, res

def grab(job):
    f, g = job; t = pq.ParquetFile(Http(*f), pre_buffer=True).read_row_group(g)
    b = pc.struct_field
    m = pc.and_(pc.and_(pc.less_equal(b(t["bbox"], "xmin"), BBOX[2]), pc.greater_equal(b(t["bbox"], "xmax"), BBOX[0])),
                pc.and_(pc.less_equal(b(t["bbox"], "ymin"), BBOX[3]), pc.greater_equal(b(t["bbox"], "ymax"), BBOX[1])))
    return t.filter(m)

for theme, typ in [("transportation","segment"),("base","water"),("base","land_use"),("base","land"),("base","infrastructure"),("buildings","building_part"),("divisions","division_area"),("buildings","building")]:
    t0 = time.time(); dst = f"{OUT}/{typ}.parquet"
    if os.path.exists(dst): continue
    fs = listing(f"release/{REL}/theme={theme}/type={typ}/")
    with cf.ThreadPoolExecutor(32) as ex:
        h = [(f, g) for f, gs in ex.map(hits, fs) for g in gs]
    with cf.ThreadPoolExecutor(5) as ex: ts = [t for t in ex.map(grab, h) if t.num_rows]
    t = pa.concat_tables(ts, promote_options="default"); pq.write_table(t, dst)
    print(typ, len(fs), "file", len(h), "rowgroup ->", t.num_rows, "baris", round(time.time() - t0), "dtk", flush=True)
