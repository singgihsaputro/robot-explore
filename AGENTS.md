# Panduan untuk AI yang mengubah gim ini

Raksasa Jakarta: gim 3D jelajah bebas di browser. Pemain menjadi robot raksasa, pahlawan super, kapal antariksa, atau warga biasa di Jakarta dan Kepulauan Seribu. Three.js r170, modul JavaScript biasa, tanpa langkah build. Situs: https://robot-explore.singdev.workers.dev/

Baca berkas ini dulu. Yang lain dibuka hanya bila perlu:

| Berkas | Isi |
| --- | --- |
| [docs/PETA-KODE.md](docs/PETA-KODE.md) | Semua modul, kelas, dan metode dengan nomor baris (dibuat otomatis) |
| [docs/ARSITEKTUR.md](docs/ARSITEKTUR.md) | Urutan frame, kota dan kehancuran, shader, tabrakan, kualitas |
| [docs/GIM.md](docs/GIM.md) | Karakter, angka gerak, jurus, simulasi, tempat, tombol |
| [docs/ASET.md](docs/ASET.md) | Tiap aset: ukuran, format biner, sumber, lisensi, cara membuat ulang |
| [README.md](README.md) | Penjelasan untuk pemain |

## Mulai dalam satu menit

```bash
python3 -m http.server 8000                                   # lalu buka http://localhost:8000
npm install --no-save playwright && npx playwright install chromium   # sekali saja, untuk uji
node tools/uji/semua.js                                       # semua uji, 4 sekaligus, sekitar 9 menit di mesin 4 inti
node tools/uji/semua.js teleport                              # hanya uji yang namanya cocok
L=Monas K=gatot JAM=17.5 node tools/uji/jalan.js foto 1280 720    # foto adegan ke tools/uji/hasil/foto.jpg
```

**Push ke `main` langsung tayang** di situs dalam waktu sekitar satu menit. Jalankan uji dulu, baru push.

## Aturan yang harus dijaga

1. **Desain asli.** Robot, pahlawan, kapal, dan menara punya nama, bentuk, dan warna sendiri. Jangan meniru karakter, properti, atau adegan berhak cipta, dan jangan memakai nama pahlawan Indonesia yang sudah ada (Gundala, Godam). Jangan memasukkan foto stok.
2. **Tanpa logo.** Nama gedung ditulis dengan huruf biasa. Kendaraan tidak bermerek.
3. **Tanpa darah dan korban.** Orang yang terpental bangun lagi.
4. **Kiamat dibuat hormat.** Malaikat tidak digambarkan dan rumah ibadah (gaya `HOLY`) tetap berdiri di semua simulasi.
5. **Repo ini publik.** Jangan menaruh kata sandi, token, atau data pribadi di kode, dokumen, commit, atau log. Akun `/analytics` disimpan sebagai secret Cloudflare.
6. **Teks untuk pemain berbahasa Indonesia**, singkat, tanpa istilah teknis. Nama di kode juga berbahasa Indonesia.
7. **Berkas baru yang bukan bagian situs** (dokumen, alat) harus ditulis di `.assetsignore`, kalau tidak ikut tersaji ke publik.

## Peta cepat: mau ubah apa, buka mana

| Mau mengubah | Buka |
| --- | --- |
| Kecepatan, lompatan, jarak kamera karakter | `SPEC` di `src/player.js` |
| Nama tombol aksi di layar | `AKSI` di `src/player.js`; teks bantuan `BANTU` dan `SENTUH` di `src/ui.js` |
| Seberapa heboh efek serangan: pukulan biasa tenang, jurus Q dan E besar | `ringan` dan `kena` di `src/dahsyat.js`, tingkatnya dipilih `hit` di `src/player.js` |
| Senjata dan jurus robot | tabel `J` di `src/jurus.js`; pukulan dan pemicunya `melee`, `shoot`, `special`, `beam` di `src/player.js` |
| Senjata warga: laju, peluru, panas, granat, roket, jurus pedang | `DATA` dan `JURUS` di `src/senjata.js`; bentuk dan bahan `src/alat.js`; lubang, retak kaca, jelaga, sayatan di dinding `src/bekas.js` |
| Kekuatan pahlawan | `aksi` dan `tiap` di `src/guntur.js` dan `src/lintang.js` (di sana juga `kendali`, `tembus`, dan `pose` lari) |
| Ledakan besar semua jurus: bola api, kubah, tiang cahaya, warna dan gaya tiap karakter, pengali daya rusak | `src/dahsyat.js` (`GAYA`, `kena`, `puncak`, `NAIK`); dipanggil dari `hit` dan `can` di `src/player.js` |
| Jet dan mobil (wujud kendaraan) | `src/kendara.js` |
| Tank NAWASENA | gerak dan senjata `src/tank.js` (`TANK`); bentuk, kubah, dan rantai `T0`, `PL` di `src/nawasena.js`; kameranya `kamera` di `src/kendara.js` |
| Efek ledakan, debu, api, petir | `src/fx.js`, `src/awan.js` (awan volumetrik); cara debu dan asap digambar dan diterangi: `src/asap.js`; warna debu tiap permukaan: `DEBU` di `src/fx.js` |
| Pecahan kaca, bongkahan beton, bekas benturan di dinding | `beling`, `chunks`, `bentur` di `src/fx.js`; gambar bekasnya `src/bekas.js`; robot yang menyerempet: `senggol` di `src/player.js` |
| Retakan tanah, lempeng yang terangkat, jejak kaki | `src/retak.js`; pemicunya `retakan`, `belah`, `decal` di `src/fx.js` |
| Wajah robot: mata menyala, mulut bertaring, pelat pipi, sayatan cahaya | alat bersama `src/garang.js`; susunannya `kepala` di modul tiap robot, GATOT di `src/topeng.js` |
| Bentuk robot | `src/mech.js`, `karvanth.js`, `suluhan.js`, `cakrabayu.js`, `kalageni.js`, `nawasena.js`, `waluku.js`; alat bentuknya `rakit.js` dan `ubah.js` |
| Tubuh, wajah, rambut, baju manusia | bentuk: `src/tubuh.js`, `wajah.js`; bahan kulit dan kain: `BAHAN` dan `KAIN` di `src/human.js`; dipahat di pekerja latar lewat `pahat.js` |
| Kustom Manusia: daftar pilihan, contoh jadi, bentuk wajah, warna kulit dan rambut, motif | `SLOT_ORANG`, `SET_ORANG`, `CIRI`, `rias` di `src/human.js`; bentuk wajahnya `wajahP` di `src/wajah.js`; rambut, hijab, janggut `rambut` dan `janggut` di `src/wajah.js`; baju, tas, kacamata `baju`, `kainBawah`, `tas`, `kacamata` di `src/tubuh.js`; menunya `rias` di `src/ui.js` |
| Pahlawan super | `src/pahlawan.js` (dasar, bahan kain dan logamnya), `guntur.js`, `lintang.js` |
| Kedipan, lirikan, napas, badan yang memantul | `src/hidup.js` (`Nyawa`, `WATAK` tiap robot) |
| Kuat dan arah angin, hembusan, kain dan rambut yang berkibar | `src/angin.js` (`angin`, GLSL `ANGIN` dan `KIBAR`); kelonggaran tiap bagian baju: `longgar` di `src/tubuh.js` |
| Hujan, percikan di tanah, daun beterbangan | `src/cuaca.js`; tetes di lensa: `mFin` di `src/env.js` |
| Rumput 3D, warna taman, bekas injakan di rumput | `src/rumput.js` (`LAHAN` untuk warna dan letak, `Rumput` untuk helaian) |
| Paving plaza dan jalan setapak, pelat beton | `src/lantai.js`; jenis bidang tanah: `mGround` di `src/city.js` |
| Kali, kolam, jembatan, dermaga, kanstin | bentuk: `src/tepian.js`; gambar air dan dinding: `src/kali.js`; sudut persimpangan: `simpang` di `src/worker.js` |
| Bendera merah putih | `src/bendera.js` (`TIANG`, `LINGKAR`) |
| Stadion GBK: tribun, gerbang, tangga, panggung | `src/stadion.js` (`GERBANG`, `TANGGA`, `PANGGUNG`, dan `UNDAK` untuk pijakan tiap baris kursi) |
| Orang ramai di stadion: ragam baju, gaya, kerapatan, menyibak, bubar | `src/ramai.js` (`GAYA`, `rupaAcak`); kerapatannya per kualitas: `isi` di `src/konser.js` |
| Konser: urutan acara, kapan mulai dan berhenti, tata cahaya | `src/konser.js` (`TATA`, `SIAPA`); tarian dan kostum penampil `src/penampil.js` (`ANGGOTA`, `TARI`, `ACARA`); layar panggung `src/layar.js`; lampu sorot, konfeti, kembang api `src/sorot.js` |
| Lagu konser: nada, lirik, aransemen | `src/gubah.js` (`NADA`), urutan potongannya `URUTAN` di `src/lagu.js` |
| Halaman stadion: gapura, lapak, antrean, spanduk | letak: `LAPAK` di `src/worker.js`; bentuk dan orangnya: `src/halaman.js` |
| Iklan di videotron: isi, warna, urutan tayang | `IKLAN`, `TAYANG`, dan gambarnya di `src/iklan.js` |
| Letak videotron, tiang, efek layar rusak, pantulan cahayanya di tanah | `src/videotron.js` (`TITIK`); layar di gedung: alat `layar` di `src/kawasan.js` |
| Simulasi bencana | `src/bencana.js`, `src/akhir.js` (kiamat, incursion), `src/seberang.js` (Jakarta satunya) |
| Kiamat: langit robek, matahari digulung, bintang jatuh | fungsi `kia` di `LANGIT` (`src/akhir.js`) |
| Kiamat: gunung, bulu, dinding debu, waktunya | `GUNUNG`, `siapBulu`, `siapGulungan`, dan `BENTUR`, `JAUH`, `TIBA` di `src/akhir.js` |
| Gedung ikonik | `src/kawasan.js`, `src/landmarks.js`; menara lain `src/pencakar.js`; menara raksasa dunia sana `src/megah.js` |
| Tampilan dinding, kaca, lampu malam, dinding rusak | `src/cityshader.js` |
| Bagian 3D di dinding dan atap: bingkai jendela, balkon, tenda, AC, tangki, bubungan | `src/rinci.js` (satu metode per gaya: `ruko`, `hunian`, `susun`, `kantor`, `kaca`, `dinas`, `mal`, `atap`) |
| Tulisan papan nama toko | `src/rupa.js` (jangan memakai merek, nama orang, atau nomor telepon) |
| Daftar lokasi teleport | `TEMPAT` di `src/kawasan.js` |
| Langit, matahari, kabut, kualitas gambar | `src/env.js`, chunk GLSL di `src/shared.js` |
| Cahaya kota malam hari: lampu jalan, kaki gedung, toko, teras | `src/lampu.js` (`Lampu`, `SOROT`), warnanya `kotaMalam` di `src/pantul.js`; lampu taman dan dermaga: `lampuTaman` di `src/worker.js`; tiang sorot: `TIANG` di `src/pelabuhan.js`; lampu depan lalu lintas: `sorot` di `src/traffic.js` |
| Mata menyesuaikan terang: tempat teduh dibuka, silau diredupkan, biru dinetralkan | `src/mata.js`; terang yang dianggap wajar tiap jam: angka terakhir tiap baris `JAM` di `src/env.js` |
| Gerakan tersentak: shader yang disiapkan lebih dulu, layar pembuka | `src/hangat.js` (`Hangat`), `memuat` di `src/main.js` |
| Tingkat kualitas: pemilihan otomatis, tingkat Ringan | `src/mutu.js` (`tingkatUntuk`, `RINGAN`), angkanya `QUAL` di `src/env.js`; versi pendek shader berakhiran R, dijelaskan di ARSITEKTUR |
| Jarak pandang dan keramaian yang turun sendiri saat berat | `kurangi` di `src/main.js` |
| Resolusi yang menyesuaikan kecepatan perangkat | `Kinerja` di `src/senja.js`, `perf` di `src/main.js` |
| Bayangan | `src/bayang.js` (peta), `bayang`, `tepi`, `kontak` di chunk `FOG` pada `src/shared.js` |
| Pantulan gedung di kaca dan genangan, gelap terang gang | `src/pantul.js`; pantulan layar `mSR` di `src/env.js` |
| Tabrakan dengan gedung dan rumah | `src/city.js`, `src/padat.js` |
| Ragam mobil dan motor: ukuran, warna, peluang muncul, laju, setir | tabel `RAGAM` di `src/ragam.js`; bentuk mobil `src/mobil.js`, bentuk motor `src/roda2.js` |
| Kabin kendaraan di balik kaca: jok, pengemudi, setir | `src/kabin.js` (`RUANG` tiap golongan badan) |
| Lalu lintas (menyetir sendiri, antre, terpental) / warga | `src/traffic.js` / `src/people.js` |
| Mengambil alih kendaraan: ajakan naik, kemudi, benturan, klakson, turun, kamera | `src/ambil.js` (`P.stir` = yang sedang dikemudikan) |
| Pesawat dan helikopter: jalur terbang, laju, cara mengemudi, parasut | `src/udara.js` (`WATAK` untuk sifat terbang); bentuk `src/pesawat.js`, kain `src/parasut.js`, gerak penerjun `payung` di `src/human.js` |
| Kapal: rute, tempat bersandar, laju, cara mengemudi, buih | `src/pelayaran.js`; bentuk dan cat `src/kapallaut.js` |
| Derek dan peti kemas Tanjung Priok | `src/pelabuhan.js`; dinding peti `PETI` di `src/cityshader.js` |
| Kokpit dan layar instrumennya | `src/kokpit.js` (`UKUR` untuk tiap jenis, `lukis` untuk layarnya) |
| Landasan, helipad, cat taxiway | `src/landas.js` |
| Bandara Soekarno-Hatta: denah, terminal, garbarata, pesawat parkir dan yang datang pergi menurut jam; pesawat parkir di Halim | `src/cengkareng.js` (`RW`, `UNIT`, `TX`, `PARKIRAN`, `JEDA`, `PARKIR_HALIM`); pola cat pesawat di `warna` pada `src/armada.js` |
| Isi gedung: ruangan mana untuk bangunan apa, letak perabotnya | `src/denah.js` (`isiGedung`, `NAMA`, `RUANG`); bentuk perabot `src/perabot.js`; masuk, keluar, lift, kamera, cahaya `src/ruang.js` |
| Orang diam: pose, wajah, warna baju | `src/figuran.js` (`POSE`), dipakai kereta, isi gedung, dan keramaian |
| Pedagang kaki lima, orang mengobrol, orang di plaza dan peron | `src/keramaian.js` (`DAGANG`, `BATAS`, `petak`) |
| Hewan: bentuk, warna, tempat tinggal, tingkah, mengelus, kebun binatang | `src/satwa.js` (`JENIS_SATWA`, `petak`, `gerak`) |
| Naik kereta sebagai orang: ajakan naik, bagian dalam gerbong, penumpang lain, papan jadwal, kamera | `src/naik.js` (`JENIS_KERETA`, `dalam` untuk isi gerbong); tombolnya `tumpang` di `AKSI` pada `src/player.js`, papannya `#kt` |
| MRT, KRL, LRT: jadwal, laju, rem, anjlok, palang pintu | `src/sepur.js` (`LAJU`); bentuk dan cat gerbong `src/kereta.js`; stasiun dan mulut terowongan `src/stasiun.js`; jalurnya `src/petarel.js`, dibuat `tools/rel.js` |
| Kompleks DPR/MPR | `src/parlemen.js` |
| Luar angkasa | `src/angkasa.js` |
| Suara | `src/audio.js` (semua disintesis, tidak ada berkas suara) |
| Tombol dan lembar Dukung pengembang | gambar: `QRIS` di `src/ui.js` (kosong = tombol tersembunyi), isi: `#dukung` di `index.html`. Jangan memasang QRIS yang belum disetujui pemilik repo |
| Menu, HUD, gaya | `src/ui.js`, `src/style.css`, `index.html`, ikon `src/ikon.js` |
| Tombol papan ketik, perpindahan layar | `src/main.js` (`act`, `key`, `go`) |
| Zoom halaman (sengaja dimatikan) dan ketukan ganda di HP | `src/zoom.js`, `touch-action` di `src/style.css` |
| Dunia bersama di sisi pemain: sambungan, badan orang lain, label nama, kerusakan bersama | `src/bersama.js`; layar masuk dan daftar pemain `ajak`, `ajakan`, `dunia` di `src/ui.js` |
| Layar depan: jumlah permainan, siapa yang sedang online | `src/depan.js` (`Depan`), `#onl` di `src/style.css`; servernya `/api/depan` di `worker/index.js`, `daftar` di `worker/ruang.js`, `totalMain` di `worker/index.js` |
| Nyawa di dunia bersama: angka aturan, siapa yang kena, efek kena, badan bundas, tumbang, tempat muncul lagi | `src/nyawa.js` (`NYAWA`), `src/luka.js` (`Luka`, `MUNCUL`), `serang` di `worker/ruang.js`; gambar bundasnya `LUKA_C` di `src/shared.js` |
| Kiriman senjata tiap 10 menit: jadwal, tempat mendarat, daftar senjata dan angkanya | `src/kiriman.js` (`KIRIMAN`, `TITIK`, `LANGIT`), dipakai juga server (`ambil` di `worker/ruang.js`) |
| Kapal Caping, kapsul, senjata yang melayang, efek tembakannya | `src/langit.js` (`Langit`, `letus`); bentuk senjata dan alas kapsul `src/pusaka.js`; yang dipegang orang lewat `DATA` di `src/senjata.js` |
| Pemulih Kota: peluangnya, gunungan di kepala, gelombang, gedung bangkit dari puing | `src/pemulih.js` (`Pemulih`, `BANGKIT`), `PEMULIH` di `src/kiriman.js`, bentuknya `pulih` di `src/pusaka.js`; servernya `pulihkan` dan `lepasDaya` di `worker/ruang.js` |
| Kunci bidikan ke pemain lain: siapa yang terlihat, berpindah sasaran, kamera, penandanya | `src/kunci.js` (`Kunci`, `PANDANG`); garis bidiknya `aimRay` di `src/player.js`, peluru yang membelok `shoot` di `src/fx.js` |
| Bencana tiap 30 menit di dunia bersama: jadwal, gelombang, tempat, pemulihan | jadwal `src/bala.js` (dipakai juga server), sisi pemain `src/musibah.js`, hasil yang sama di semua layar `serempak` dan `terlewat` di `src/bencana.js`, pemulihannya `cekBala` di `worker/ruang.js` |
| Yang tumbang dijemput Kapal Caping | `src/jemput.js` (`URUTAN`), dipanggil `src/luka.js`; lamanya `tumbang` di `src/nyawa.js` |
| Efek teleport tiap karakter | `src/pindah.js` (`KHAS`); tempat tujuannya `travel` di `src/main.js` |
| Obrolan, riwayatnya, bisukan, catatan menang kalah | `src/obrolan.js`; saringan `pesanBersih` dan jatahnya `obrol` di `worker/ruang.js`, simpanannya tabel `obrolan` di `worker/dunia.js` |
| Panel bencana dan bentuk kecilnya di HP | `simbar`, `siapPanel`, `kecilkan` di `src/ui.js`; `#sb` di `src/style.css` |
| Dunia bersama di sisi server: jatah, jarak pandang, bangunan roboh, pemulihan tengah malam | `worker/ruang.js` (aturan, `ATUR`), `worker/dunia.js` (Durable Object) |
| Analytics | `src/catat.js` (kirim), `worker/index.js` (terima dan tampilkan), halamannya `worker/dasbor.html` |
| Analytics dunia bersama: siapa yang masuk, lamanya, penolakan, masa simpan nama | `worker/kunjungan.js` (`Kunjungan`, `SIMPAN_NAMA`), dipanggil dari `worker/ruang.js`; sebab gagal menyambung `selidik` dan `GAGAL` di `src/bersama.js`; nama masalahnya `MASALAH` di `worker/dasbor.html` |

## Resep

**Menambah tempat teleport.** Tambah satu baris `p(nama, x, z, xTuju, zTuju, jenis, keterangan, kata kunci)` di `TEMPAT`. Koordinat meter dari Bundaran HI, lihat rumus di bawah. Uji: `node tools/uji/semua.js teleport`.

**Menambah gedung ikonik.** Tulis fungsi `(B, t, d) => {}` di `kawasan.js` dengan alat `kit(B, t, d)` (`dinding`, `tutup`, `kotak`, `loft`, `pipa`), lalu daftarkan di fungsi `kawasan()` lewat `buat(...)` untuk bangunan baru atau `ganti(x, z, build)` untuk mengganti bentuk kotak dari data peta. `d` bernilai benar saat pemain dekat (versi rinci). Gedung biasa cukup satu baris di `DAFTAR` pada `pencakar.js`.

**Menambah simulasi.** Tambah entri `JENIS` di `bencana.js` dengan daftar tingkat `s`, lalu metode `m_<nama>(s, D)` untuk memulai dan `u_<nama>(s, D, dt)` untuk tiap frame. Kerusakan diatur lewat `s.F = { rumah, gedung, pohon }`: nilai di atas 0 berarti waktu runtuh, di bawah 0 berarti tingkat retak. Lengkapi teks akibat di `laporan()`, ikon di `ikon.js`, dan nama di `SIMULASI` pada `worker/index.js`. Uji: tambah baris `J=<nama>` di `tools/uji/semua.js`.

**Menambah karakter.** Modul sendiri yang mewarisi `Modular` (robot), `Ubah` (robot berubah wujud), atau `Pahlawan` (manusia berubah), lalu:
`player.js` (`SPEC`, `URUT`, `AKSI`, `mechs`, dan `WARGA` bila manusia) → `ui.js` (`SETK`, `SLOTK`, `PARTK`, `WARNA`, `KET`, `KISAH`, `BANTU`, `SENTUH`) → jurus di `jurus.js` (robot) atau objek `kuasa...` (pahlawan) → potret dengan `K=<nama> node tools/uji/jalan.js potret` disalin ke `assets/wajah/` → `KARAKTER` di `worker/index.js` → README dan `docs/GIM.md`.

Pahlawan bisa punya kain (`kain`: jubah, mantel melingkar, atau syal), rambut dan ujung ikat kepala yang bergoyang (tulang 12), dan senjata (tulang 10).

Karakter baru juga harus masuk `TIPE` di `worker/ruang.js` (kalau tidak, pemain lain melihatnya sebagai macan), `GAYA` di `src/dahsyat.js`, dan `KAR` di `worker/dasbor.html`.

**Menambah ruangan di dalam gedung.** Tulis satu fungsi di `RUANG` (`src/denah.js`): mulai dengan `I.ruangan(lebar, dalam, tinggi, {...})`, beri `pintuKeluar` atau `lift`, lalu taruh perabot dengan `I.di(x, z, putaran, () => I.meja(...))`. Muka perabot menghadap `+z`, pintu masuk di `z = 0`. Kembalikan titik berdiri `[x, z]`. Setelah itu sambungkan ke jenis bangunannya di `isiGedung`. Rumah ibadah dibuat tenang: tanpa jurus, tanpa candaan. Uji: `node tools/uji/semua.js gedung`.

**Menambah hewan.** Satu baris di `JENIS_SATWA` (`src/satwa.js`): ukuran untuk `berkaki4` atau `burung`, empat warna, corak, dan laju. Lalu tentukan tempat tinggalnya di `petak`. Hewan tidak boleh terluka; yang kaget lari atau terbang. Uji: `node tools/uji/semua.js satwa`.

**Menambah pilihan penampilan Manusia.** Tambah satu nama di `opt` pada `SLOT_ORANG` (dan syaratnya di `untuk` bila khusus satu gender), lalu bentuknya di `src/wajah.js` atau `src/tubuh.js`. Pakaian harus sopan. Nomor bahan baru butuh cabang di `BAHAN`. Yang cukup berupa warna atau pola diatur di `rias()` lewat seragam, supaya tidak memahat ulang badan. Server menerima paling banyak 14 pilihan per pemain (`part` di `worker/ruang.js`). Uji: `node tools/uji/semua.js rias`, lalu foto dari depan, belakang, dan saat berlari, karena kain paling sering tembus saat bergerak.

**Mengubah data peta.** Dunia bersama mengenali bangunan dari nomornya di data peta. Setiap kali `assets/tiles`, `world.json`, `kawasan.js`, `pencakar.js`, atau `landmarks.js` berubah, naikkan `PETA` di `src/bersama.js`. Kalau lupa, gedung yang roboh di layar orang lain bisa gedung yang berbeda.

**Mengubah dunia bersama.** Pesan baru ditambahkan di dua tempat: `terima` di `worker/ruang.js` dan `terima` di `src/bersama.js`. Jangan percaya isi pesan pemain: batasi panjang, angka, dan jumlahnya di server. Hal yang mengubah kota untuk semua orang (bencana, pulihkan) ditolak lewat `larang`. Uji: `node tools/uji/ruang.mjs` dan `node tools/uji/semua.js bersama nyawa`.

**Jurus baru dan pemain lain.** Semua yang lewat `P.hit` otomatis melukai pemain lain. Peluru yang bergerak sendiri harus berhenti di badan mereka: periksa dengan `padat(P, q)` (`src/jurus.js`) atau `P.G?.luka?.di(x, y, z)`, bukan hanya `city.solid`. Garis bidik `city.ray` sudah berhenti sendiri.

**Menambah senjata kiriman.** Satu baris di `LANGIT` (`src/kiriman.js`), satu fungsi bentuk dan titik `mulut` di `src/pusaka.js` (yang untuk orang juga `popor` dan `depan`), lalu ikonnya di `IKA`. `cara` memilih perilakunya di `letus` (`src/langit.js`): plasma, rudal, sinar, tembus, petir, meteor, atau nova. Tempat mendarat baru harus lapang: `node tools/uji/semua.js langit`.

**Menambah senjata warga.** Bentuknya satu fungsi di `src/alat.js` (titik nol di pegangan, laras ke +z), daftarkan di `jalaAlat` dan isi `UKUR` (letak mulut laras, popor, pegangan tangan kiri). Lalu di `src/senjata.js`: nama di `TANGAN` dan `NAMA`, pose dan jeda di `DATA`, cara menembak di `tembak`. Label tombol ada di `AKSI` (`sj.<nama>`) pada `src/player.js`, ikon di `IKA` pada `src/ikon.js`, bantuan di tab Senjata pada `src/ui.js`. Senjata warga tidak pernah melukai warga kota (`gentar` membuat mereka lari); pemain lain di dunia bersama dilukai lewat `G.luka.serang` saat `sinar` mengembalikan j = 8 dan pelurunya tidak memanggil `city.blast`. Uji: `node tools/uji/semua.js senjata`.

**Menambah ragam kendaraan.** Buat bentuknya sebagai satu fungsi di `mobil.js` atau `roda2.js` (roda lewat alat rodanya, supaya ikut berputar dan berbelok), daftarkan namanya, lalu tambah satu baris `R(...)` di `src/ragam.js`. Badan dengan nomor tipe baru juga butuh ukuran kabin di `RUANG` pada `src/kabin.js`. Jumlah semua peluang `f` harus tetap 1. Kendaraan baru otomatis ikut lalu lintas dan bisa dikemudikan. Uji: `node tools/uji/semua.js ambil`.

**Menambah pesawat.** Buat bentuknya di `src/pesawat.js` dengan `Rangka`, daftarkan di `PESAWAT` (letak lampu, pintu, cakram baling-baling), beri sifat terbang di `WATAK` dan letak mata di `UKUR` (`src/kokpit.js`), lalu taruh satu dengan `buat(...)` di `susun()` pada `src/udara.js`. Pesawat tidak boleh merusak gedung dan selalu terbang tanpa penumpang. Uji: `node tools/uji/semua.js udara`.

**Menambah kapal.** Buat bentuknya di `src/kapallaut.js` dengan `lambung` (y = 0 garis air, haluan ke +z), daftarkan di `KAPAL`, catnya di `POLA`, sifatnya di `WATAK` pada `src/pelayaran.js`, lalu beri tempat di `TETAP` atau rute di `TRAYEK`. Rute baru harus jauh dari daratan dan dari dermaga di data peta. Uji: `node tools/uji/semua.js laut`.

**Mengubah konser.** Semua mengikuti satu jam ketukan (`Konser.b`, 124 ketukan per menit, satu putaran `BIRAMA` × 4 ketukan). Bagian acara (`ACARA` di `penampil.js`) menentukan tarian, layar, lampu, dan potongan lagu sekaligus, jadi ubah di sana dulu. Grup, lagu, lirik, lambang, dan tongkat lampunya karangan sendiri: jangan memakai nama, wajah, lagu, atau logo artis sungguhan. Denyut cahaya tidak boleh lebih cepat dari 3 kali per detik dan diredam saat `P.still`. Uji: `node tools/uji/semua.js konser`.

**Menambah iklan di videotron.** Tambah satu baris di `IKLAN` (`src/iklan.js`): tulisan `tl`, tiga warna `w`, dan nomor gerak latar `latar` (fungsi `latar` di shader `src/videotron.js`), lalu gambarnya di `GAMBAR` dengan nama yang sama dan masukkan namanya ke `TAYANG`. Lembar gambarnya memuat 8 iklan (4 × 4 kotak); lebih dari itu, besarkan lembarnya di `lembarIklan` dan `kotakI`. Iklan contoh harus karangan sendiri dan diberi `contoh: 1`. Iklan sungguhan hanya dipasang kalau pemilik repo memintanya. Videotron baru: satu baris di `TITIK`, lalu jalankan `node tools/uji/semua.js iklan`, yang memeriksa letaknya tidak di jalan, kali, gedung, atau pohon.

**Mengubah shader.** Shader yang berat butuh versi pendek berakhiran R untuk tingkat Ringan, dan hasilnya difoto di kedua tingkat (`q=ringan` dan `q=rendah`). Pakai `std(params, { key, vp, vn, vt, fp, fc, fr, fn, fe, fa }, uniforms)` dari `shared.js`. Setiap varian wajib punya `key` unik; kalau sama, Three.js memakai ulang program lama dan perubahan tidak terlihat. Kalau vertex berubah, ubah juga pasangan `depthOf(...)` supaya bayangannya ikut.

## Membaca kode dengan hemat

Banyak baris sangat panjang (yang terpanjang sekitar 3.500 huruf), jadi membuka seluruh berkas boros.

```bash
grep -n "warp(" src/player.js | cut -c1-200          # cari dulu, potong barisnya
sed -n 120p src/city.js | cut -c1-1500               # baca satu baris saja
node tools/peta-kode.js                              # perbarui peta setelah fungsi berpindah
```

Baris pertama tiap modul menjelaskan isinya. Di konsol browser, `RJ` adalah objek gim: `RJ.P` pemain, `RJ.city` kota, `RJ.bc` bencana, `RJ.sb` Jakarta satunya, `RJ.ang` luar angkasa, `RJ.env` tampilan, `RJ.fx` efek, `RJ.traffic`, `RJ.ppl`, `RJ.ui`, `RJ.sfx`.

## Koordinat

Satuan meter. Titik nol Bundaran HI (bujur 106,8230, lintang −6,1950). `+x` ke timur, `+z` ke selatan, `y` ke atas, permukaan laut `y = -1`. Arah hadap: `(sin yaw, cos yaw)`.

```
x = (bujur - 106.8230) * 111320 * cos(6.1950°)        z = -(lintang + 6.1950) * 110574
```

## Jebakan yang sudah pernah terjadi

- **Worker tidak mengenal importmap.** `tubuh.js`, `wajah.js`, dan `cetak.js` ikut dimuat di sana, jadi mengimpor Three.js dengan `'../vendor/three.module.min.js'`, bukan `'three'`. `worker.js` sama sekali tidak memakai Three.js.
- **Ukuran petak dinding (`PETAK`) dan acakan `hb` dipakai di JavaScript dan GLSL sekaligus.** Mengubah salah satunya saja membuat bingkai 3D tidak jatuh di jendelanya.
- **Putaran sendi x positif mengayun lengan ke belakang**, sama seperti kaki. Tangan harus bersilangan dengan kaki: `node tools/uji/semua.js ayun` mengukurnya untuk semua karakter berkaki dua.
- **Bobot tulang harus berjumlah tepat 255** (`larik` di `tubuh.js`). Selisih 1 saja menggeser titik hampir 1 cm, dan rahang atau lipatan baju jadi bergerigi.
- **Arah segitiga menentukan tampak atau tidak.** Bidang tanah hanya tampak dari atas (`side: 0`). Taman, plaza, dan sungai pernah lama tidak terlihat karena urutan titiknya terbalik, tanpa pesan salah apa pun.
- **Teleport sebelum petak kota dimuat** membuat kamera menempel ke gedung. Selalu lewat `RJ.travel()` atau `P.warp(x, z, yaw, 1)`, yang memilih ulang tempat berdiri setelah kota siap.
- **Jangan menjadwalkan kejadian dengan waktu mutlak** kalau pemain bisa berpindah dunia di tengahnya. Pakai jam simulasi `s.t`.
- **Dunia satunya punya status bangunan terpisah** (`blA`, bukan `btA`). Kode yang membaca kerusakan harus lewat metode `city`, bukan teksturnya langsung.
- **`city.kali(x, z)` mengembalikan objek yang sama setiap kali.** Panggilan berikutnya menimpa hasilnya. `null` berarti darat, `j` 0 berarti di atas jembatan.
- **Air di darat butuh stensil.** Bahan tanah baru yang mendatar harus memakai `LUBANG` dari `src/kali.js`, kalau tidak kali tertutup lagi.
- **`traffic.sekitar()` memakai kisi yang disusun sekali tiap frame.** Kendaraan yang baru dimasukkan ke `traffic.cars` baru terlihat olehnya pada frame berikutnya.
- **Kendaraan yang dikemudikan pemain** (`c.st` 6) tidak punya ruas jalan (`c.e` null). Kode yang mengubah atau menghapus kendaraan harus memeriksanya; untuk melepaskan pemain pakai `RJ.ambil.lepas()` atau `RJ.ambil.pental(...)`.
- **Kendaraan baru dibuat lewat `kendaraan({...})`** di `src/traffic.js`, bukan objek biasa, supaya semua kolomnya ada dan perhitungannya tetap cepat.
- **Bahan di luar `env.scene`** (partikel, adegan sendiri, gambar satu layar) harus didaftarkan ke `Hangat` di `src/main.js`, kalau tidak shadernya baru disusun saat pertama terlihat dan gerakannya tersentak.
- **`env.resize()` mengosongkan kanvas** bila ukurannya berubah. Panggil sebelum menggambar, jangan sesudahnya, karena layar akan berkedip hitam.
- **Bidang dekat kamera 0,6 m.** Benda yang harus lebih dekat dari itu, seperti panel kokpit, diperbesar dari titik mata (`SK` di `src/kokpit.js`) supaya tidak terpotong.
- **Bahan bawaan Three.js** (`MeshStandardMaterial` polos) gagal digambar di adegan kota karena bayangannya memakai cara sendiri. Selalu lewat `std(...)`.
- **Menara raksasa** di `megah.js` tersembunyi di Jakarta asal: `t.sem` benar dan `t.dead` benar. Jangan dihitung sebagai gedung roboh.
- **Nilai NaN pada posisi atau yaw** menjalar ke suara dan kamera. Sebagian entri daftar teleport (`RJ.ui.tp`) tidak punya titik tuju, jadi periksa `tx` sebelum menghitung arah.
- **Tombol huruf yang masih kosong** hanya Y.
- **`Bag` dengan `B.s = -1` sudah mencerminkan sisi kiri.** Memakai `cer(s, ...)` di dalamnya mencerminkan dua kali, sehingga kedua pelat jatuh di sisi yang sama.
- **`P.jr` berisi jurus yang sedang berjalan** (`gerak` di `src/jurus.js`). Nama properti di `this.m` pada modul pahlawan harus unik: `tj`, `lj`, dan banyak nama pendek lain sudah dipakai kelas dasarnya.
- **Nilai `varying` bisa keluar dari 0..1 di tepi segitiga** karena MSAA. Shader cahaya yang memakai `exp` atau `pow` harus membatasinya dulu dengan `clamp`, kalau tidak satu piksel tak hingga menyebar jadi bercak kuning. Pangkat dari angka negatif di tepi seperti itu juga membuat petir berlubang hitam (`petir` di `src/fx.js`).
- **Lalu lintas dan warga di luar layar tidak digambar**, hanya bayangannya. Layarnya diambil dari `env.pandang()` sesudah kamera ditempatkan, jadi kode yang memindahkan kamera harus berjalan sebelum `traffic.update`.
- **`position` di shader sendiri selalu dianggap `vec3`** oleh Three.js. Atribut berisi empat angka harus memakai nama lain.
- **Kanal keempat peta langit bergantian isinya:** tanah yang tersorot matahari saat siang, lampu kota saat malam. Kode yang membacanya harus lewat `langit()` atau `kotaMalam()`, bukan teksturnya langsung.
- **Mode `?manual`** menghentikan putaran gim. `RJ.manual = 2` lalu `RJ.tick(dt)` memajukan waktu tanpa menggambar, `RJ.manual = 1` ikut menggambar. Uji memakai ini supaya cepat dan hasilnya tetap.

## Sebelum menyelesaikan pekerjaan

1. `node tools/uji/semua.js` lulus semua. Uji ini juga mencocokkan nama berkas dan fungsi di dokumen dengan kode (`dokumen.js`).
2. Perubahan yang terlihat sudah difoto dengan `foto` dan benar-benar dilihat, siang dan malam.
3. Perubahan berat dibandingkan dengan `node tools/uji/jalan.js kinerja 640 360` (waktu CPU) dan `node tools/uji/jalan.js bingkai 640 360` (waktu gambar, panggilan, segitiga) sebelum dan sesudahnya, di mesin yang sama.
4. `node tools/peta-kode.js` dijalankan bila ada fungsi baru, dan dokumen terkait diperbarui.
5. Pesan commit berbahasa Indonesia, menyebut hasilnya bagi pemain.

## Ide perbaikan berikutnya

- Awan badai masih tampak tertarik di dekat cakrawala (`env.js`, `sky`).
- Shader Mars paling berat di antara planet (`angkasa.js`).
- Badan rumah masih balok ber-instance (bahan `houseMats` di `cityshader.js`); yang 3D hanya bagian yang menempel (`rinci.js`). Bentuk L, teras, dan rumah panggung akan terasa saat berjalan sebagai manusia.
- Dinding gedung tanpa resep di `pencakar.js` hanya mendapat bentuk otomatis dari fungsi `ragam`; tiap resep baru langsung memperkaya pemandangan.
