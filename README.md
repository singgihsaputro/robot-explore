# Raksasa Jakarta

Game 3D jelajah bebas di browser. Kamu mengendalikan dua robot raksasa orisinal di Jakarta dan Kepulauan Seribu: berjalan, berlari, terbang, menyelam, dan merobohkan gedung.

- **Macan Wojo**: harimau baja dengan ekor keris dan loreng menyala.
- **Gatot Wesi**: robot humanoid yang terinspirasi Gatotkaca dari wayang.

Setiap part bisa dibongkar pasang di hangar: kepala, badan, lengan, cakar, kaki, ekor, punggung, dan warna.

## Menjalankan

Tidak perlu build. Semua berkas statis, tetapi harus dibuka lewat server web:

```
python3 -m http.server 8000
```

Lalu buka http://localhost:8000. Butuh browser dengan WebGL2.

## Kontrol

| Tombol | Fungsi |
| --- | --- |
| WASD, mouse | Bergerak dan melihat |
| Shift | Lari kencang |
| Spasi | Lompat, lalu terbang atau naik |
| F / X | Terbang / turun dan menyelam |
| Klik kiri / kanan | Serang / tembak |
| Q / E | Auman atau hentakan / laser |
| C / G | Ganti robot / hangar |
| M / T / R | Peta / waktu / hujan |
| P / N / H | Mode foto / suara / bantuan |

Di HP, kontrol sentuh muncul otomatis.

## Susunan berkas

- `index.html`, `src/`: game (modul JavaScript biasa, Three.js di `vendor/`)
- `assets/`: peta, petak kota 2 km, dan model robot
- `tools/`: skrip Python untuk membuat ulang `assets/`

Membuat ulang aset: `fetch_overture.py` mengunduh data, `build_world.py` menyusun petak kota (butuh `pyarrow`, `shapely`), dan `robots.py` memodelkan robot (butuh `bpy`).

## Data dan lisensi

- Data peta: © OpenStreetMap contributors (ODbL), Overture Maps Foundation, Google Open Buildings (CC BY 4.0), Microsoft. Berkas turunan data peta di `assets/` mengikuti ODbL.
- Three.js: lisensi MIT, lihat `vendor/three.LICENSE`.
- Bentuk robot, suara, dan antarmuka dibuat khusus untuk game ini.
- Tinggi dan tampilan banyak bangunan adalah perkiraan, bukan salinan persis.
