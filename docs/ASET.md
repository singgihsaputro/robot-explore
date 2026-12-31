# Aset

Semua yang dipakai gim ada di repo ini. Tidak ada model atau suara dari toko aset: robot dibuat dengan skrip Blender, manusia dan robot KARVANTH, SULUHAN, CAKRABAYU, KALAGENI, dan WALUKU disusun oleh kode saat gim dibuka, dan suara disintesis dengan WebAudio, termasuk lagu konser yang nada dan liriknya ditulis untuk gim ini (`src/gubah.js`).

| Berkas | Ukuran | Isi |
| --- | --- | --- |
| `assets/tiles/*.json` | 407 berkas, 25,3 MB | Kota per petak 2 × 2 km |
| `assets/robots.json` | 2,6 MB | 58 mesh Macan Wojo, Gatot Wesi, modul punggung, dan kendaraan |
| `assets/world.json` | 840 KB | Garis pantai, kedalaman laut, menara tinggi, nama jalan dan gedung |
| `assets/map.jpg` | 945 KB | Peta 2048 × 2048 untuk peta besar dan tanah yang jauh |
| `assets/roads.json` | 78 KB | 1.898 nama jalan dengan posisi dan arahnya |
| `assets/lintas.json` | 58 KB | 1.847 potong jalan yang menjulur ke petak sebelahnya, untuk jembatan dan lampu di perbatasan petak |
| `assets/angkasa/` | 1,1 MB | Tekstur Bumi dan Bulan, katalog bintang, gambar menu planet |
| `assets/wajah/` | 26 berkas, 477 KB | Potret karakter untuk menu |
| `assets/og.jpg` | 179 KB | Gambar pratinjau saat tautan dibagikan, 1200 × 630 |
| latar `#muka` di `src/style.css` | 2 KB | Pemandangan layar pembuka tanpa robot, diburamkan, 192 × 108. Tampil selama memuat lalu memudar. Dari adegan gim sendiri |
| `vendor/three.module.min.js` | 692 KB | Three.js r170 (MIT) |

Isi kotanya: 1.910.798 rumah, 42.070 gedung rendah, 2.619 gedung tinggi (28 m ke atas), 414.516 pohon, 32.248 lampu jalan, dan sekitar 17.000 km ruas jalan.

## Format biner

`world.json`, `robots.json`, dan tiap petak memakai bungkus yang sama:

```json
{ "head": { "Hx": ["i2", 0, 5120] }, "data": "<gzip dalam base64>" }
```

`head` memetakan nama larik ke `[jenis, posisi byte, jumlah]`. Jenis: `u1 i1 u2 i2 u4 f4`. Fungsi pembacanya `unpack()` di `src/worker.js`. Di Python:

```python
import json, gzip, base64, numpy as np
j = json.load(open('assets/tiles/0_0.json')); b = gzip.decompress(base64.b64decode(j['data']))
larik = {k: np.frombuffer(b, t, n, o) for k, (t, o, n) in j['head'].items()}
```

### Petak kota: `assets/tiles/<x>_<z>.json`

Nama berkas adalah nomor petak: sudutnya di `x × 2000, z × 2000` meter. Koordinat disimpan sebagai selisih dari titik sebelumnya, dalam satuan 0,2 m, relatif terhadap sudut petak. Urutannya dibaca oleh `buildTile()`.

| Awalan | Isi | Larik |
| --- | --- | --- |
| `R` | Jalan | `Rn` jumlah titik, `Rxy` titik, `Ry` tinggi × 8, `Rc` kelas 0 tol sampai 9 pejalan kaki, `Rw` lebar × 10, `Rf` bit 1 satu arah dan bit 2 jalan penghubung, `Rm` nomor nama, `Ra` `Rb` simpul ujung |
| `L` | Rel | `Ln`, `Lxy`, `Ly` × 8, `Lk` jenis |
| `A` | Taman, air, lapangan | `At` jenis, `An` jumlah titik, `Av` titik, `Am` jumlah indeks, `Ai` segitiga |
| `H` | Rumah (balok) | `Hx` `Hz` pusat, `Hw` `Hd` ukuran × 4, `Ha` sudut 0–255 untuk 0–90°, `Hh` tinggi × 8, `Hs` gaya |
| `B` | Gedung di bawah 28 m | `Bn`, `Bxy`, `Bh` tinggi × 10, `Bb` alas × 10, `Bs` gaya |
| `T` | Pohon | `Tx`, `Tz`, `Tk` jenis |
| `P` | Lampu jalan | `Px`, `Pz`, `Pa` arah 0–255 untuk 0–360° |
| `Z` | Zebra cross | `Zx`, `Zz`, `Za` radian × 1000, `Zw` lebar × 10 |

Jenis area `At`: 0 rumput, 1 air, 2 hutan, 3 lapangan, 4 pelataran, 5 tanah, 6 makam, 7 taman, 8 lintasan, 9 apron, 10 pasir, 11 dermaga.

### `assets/world.json`

- `q` 5 (satuan 0,2 m), `ts` 2000 (sisi petak), `tiles` daftar 407 petak yang ada, `roadNames`, `names` (nama menara menurut nomor), `poi`, `credit`.
- `grid` `[x0, z0, 32, 2132, 4138]`: kisi 32 m untuk `sd` (jarak ke garis pantai) dan `dep` (kedalaman laut).
- `map` `[x0, z0, lebar]`: letak `map.jpg` di dunia.
- Menara 28 m ke atas: `Sc` pusat, `Sn` jumlah titik, `Sxy` denah, `Sh` tinggi × 10, `Sb` alas × 10, `Ss` gaya.

### Gaya bangunan

Dipakai `Hs`, `Bs`, `Ss`, dan shader fasad (`S` di `src/worker.js`): 0 kaca, 1 kantor, 2 apartemen, 3 rumah, 4 ruko, 5 mal, 6 gedung negara, 7 rumah ibadah (tidak bisa runtuh). Nomor 8 ke atas adalah bagian bangunan seperti kanopi, marmer, atap, dan dek; 24 ke atas gaya khusus kawasan (`G` di `src/kawasan.js`).

### Dewa Perang

Model, engsel perisai, dan pose serangan di `src/dewa.js` diadaptasi dari model HTML pemberian pengembang. Gim memakai Three.js yang sudah ada di `vendor/`. Potret menu dibuat dari model di hanggar dengan `K=dewa node tools/uji/jalan.js potret`.

### `assets/robots.json`

`parts` berisi mesh yang sudah dipanggang: `t_*` Macan Wojo, `g_*` Gatot Wesi, `b_*` modul punggung, `v_*` kendaraan (mpv, sedan, truk, bus, bajaj, kapal). `joints` berisi letak sendi tiap robot, `data` isi mesh.

Sesudah data dibaca, `detailMacan()` di `src/detail-macan.js` menyatukan rotor, pelat pipi, sensor, komponen hidraulik dan selubung pendorong dengan geometri bagian asal. Atribut normal, warna bahan dan indeks mengikuti format di atas. Tambahan ini memakai sendi serta palet hangar yang sama dan tidak mengubah berkas biner.

### `assets/angkasa/bintang.bin`

5.044 bintang, 6 byte tiap bintang, dibaca `bintang()` di `src/angkasa.js`.

## Sumber dan lisensi

| Aset | Sumber | Lisensi |
| --- | --- | --- |
| Petak kota, jalan, nama | OpenStreetMap (ODbL), Overture Maps Foundation, Google Open Buildings (CC BY 4.0), Microsoft | Berkas turunannya di `assets/` mengikuti ODbL; atribusi harus tetap ada |
| Jalur kereta, stasiun, perlintasan (`src/petarel.js`) | Turunan OpenStreetMap | ODbL, atribusi harus tetap ada |
| Tekstur Bumi, lampu malam, Bulan | NASA, lewat paket three-globe dan globe.gl | Paketnya MIT |
| Katalog bintang | XHIP, lewat d3-celestial | BSD-3 |
| Three.js | three.js | MIT, `vendor/three.LICENSE` |
| Robot, pahlawan, kapal, manusia, menara khayalan, suara, ikon, potret | Dibuat untuk gim ini | Repo ini belum punya berkas LICENSE, jadi belum ada izin pakai ulang yang tertulis |

Teks lisensi aset angkasa ada di `assets/angkasa/LISENSI.txt`. Huruf Barlow dan Big Shoulders dimuat dari Google Fonts.

## Membuat ulang

| Aset | Perintah |
| --- | --- |
| Kota | `python3 tools/fetch_overture.py <folder>` mengunduh data, lalu `python3 tools/build_world.py <folder> assets` (butuh `requests pyarrow shapely mapbox_earcut numpy pillow`) |
| Jembatan di perbatasan petak | `node tools/lintas.js` menulis ulang `assets/lintas.json` dari petak kota, jalankan sesudah kota dibuat ulang |
| Jalur MRT, KRL, dan LRT | `node tools/rel.js` menulis ulang `src/petarel.js`, jalankan sesudah kota dibuat ulang |
| Robot dan kendaraan | `python3 tools/robots.py assets/robots.json` (butuh `bpy`; pembantunya `meshlib.py`; argumen kedua berupa folder membuat gambar pratinjau) |
| Potret karakter | `K=gatot node tools/uji/jalan.js potret`, lalu salin dari `tools/uji/hasil/` ke `assets/wajah/` |
| Foto dokumen | `node tools/uji/jalan.js foto 1280 720`, contoh perintahnya di awal `tools/uji/foto.js` |
| Petak untuk hosting dengan batas jumlah berkas | `python3 tools/pack_tiles.py <folder keluaran>` menggabungkan 3 × 3 petak per berkas |

Kota jarang perlu dibuat ulang. Gedung ikonik, resep fasad, dan tempat teleport ditambahkan di kode, di atas data petak.

## Dukungan pengembang

`assets/qris-singdev-studio.jpg` (874 × 1240) adalah gambar QRIS asli SingDev Studio, Komputer yang diberikan pemilik untuk dukungan pengembang. Gambar dimuat saat menu dukungan dibuka dan digunakan juga untuk unduhan.
