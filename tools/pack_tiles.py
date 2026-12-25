"""Gabungkan petak kota 3x3 per berkas, untuk hosting yang membatasi jumlah berkas.
Pakai: python3 tools/pack_tiles.py <folder_keluaran>"""
import json, os, shutil, sys

N = 3
out = sys.argv[1]
os.makedirs(f"{out}/assets/packs", exist_ok=True)
for d in ("src", "vendor"):
    shutil.copytree(d, f"{out}/{d}", dirs_exist_ok=True)
for f in ("index.html", "assets/map.jpg", "assets/robots.json", "assets/roads.json"):
    shutil.copy(f, f"{out}/{f}")

packs = {}
for f in sorted(os.listdir("assets/tiles")):
    key = f[:-5]
    a, b = map(int, key.split("_"))
    with open(f"assets/tiles/{f}") as h:
        packs.setdefault(f"{a // N}_{b // N}", {})[key] = json.load(h)
for k, v in packs.items():
    with open(f"{out}/assets/packs/{k}.json", "w") as h:
        json.dump(v, h, separators=(",", ":"))
with open("assets/world.json") as h:
    world = json.load(h)
world["pack"] = N
with open(f"{out}/assets/world.json", "w") as h:
    json.dump(world, h, separators=(",", ":"))
