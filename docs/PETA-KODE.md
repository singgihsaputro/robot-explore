# Peta kode

Dibuat otomatis oleh `node tools/peta-kode.js`; jangan disunting tangan. Angka di belakang nama adalah nomor baris. Banyak baris sangat panjang, jadi buka dengan `sed -n 120p src/city.js | cut -c1-1500` atau cari dengan `grep -o`.

## src/akhir.js

Dua simulasi akhir zaman: tanda-tanda kiamat yang disebut di Al-Qur'an, dan incursion (dua Bumi bertabrakan). (272 baris, 56 KB)

- `LANGIT` 15, `DIDIH` 91, `gunungGeo()` 95 (dalam), `AKHIR` 105, `siapBumi()` 107, `gunungAngkat()` 109, `bulu()` 123, `siapBulu()` 124, `gulungan()` 134, `siapGulungan()` 135, `rekah()` 146, `terangkat()` 151, `pecahan()` 155, `panggung()` 160, `arahLangit()` 161, `sapuDebu()` 163, `pentalSemua()` 164, `acakRuntuh()` 166, `redaAkhir()` 168, `bersihAkhir()` 169, `m_kiamat()` 172, `puncakKiamat()` 181, `tibaKiamat()` 183, `u_kiamat()` 187, `gerakGunung()` 218, `m_incursion()` 226, `bumiHancur()` 229, `bertabrakan()` 230, `u_incursion()` 231, `duaKota()` 255, `laporanAkhir()` 266

## src/alat.js

Bentuk senjata warga: senapan, senapan laser, basoka, pedang, roket, dan granat. Rancangan sendiri, tanpa merek. (142 baris, 21 KB)

- `POLIMER` 9, `sisi()` 12, `balok` 17, `tabung` 20, `rel()` 22 (dalam), `gagang()` 24, `pembidik()` 29, `senapan()` 35 (dalam), `laser()` 52 (dalam), `basoka()` 70 (dalam), `pedang()` 86 (dalam), `roket()` 97 (dalam), `granat()` 101 (dalam), `bahanAlat()` 105, `daftarAlat()` 132, `jalaAlat()` 134, `UKUR` 136

## src/ambil.js

Mengambil alih kendaraan orang lain saat menjadi manusia: mencari yang terdekat, naik, mengemudi mobil dan motor, menabrak, lalu turun. (136 baris, 24 KB)

- `kejar()` 131

**class Ambil** (20): `nama(k)` 23, `jarak(c, p)` 25, `cari()` 27, `pandu(dt)` 32, `tombol()` 34, `panggil()` 36, `naik(k, langsung)` 40, `turunkan(c, sisi = 1, maju = .2)` 46, `jalanDekat(c, jr = 40)` 48, `minta()` 50, `tepi(c)` 52, `turun(pental, cebur)` 56, `pulih()` 60, `pental(c, x, y, z)` 62, `pindah()` 64, `kunci(k)` 66, `klakson()` 68, `lepas()` 70, `jalan(dt)` 73, `darat(c, dt)` 79, `tubuh(c, r, dt, f, ix)` 108, `benturan(c, i, x, z)` 113, `mobilLain(c, r)` 115, `orangLewat(c, r, dt)` 124

## src/angin.js

Angin: satu medan untuk seluruh dunia. Pohon, kain, rambut, debu, hujan, bendera, dan suara membaca nilai yang sama. (41 baris, 4 KB)

- `KEJAR` 4, `ANGIN` 7, `KIBAR` 12, `angin` 19, `update()` 23, `hembus()` 29, `dorong()` 31, `di()` 33, `badan()` 39

## src/angkasa.js

Luar angkasa: Tata Surya dengan jarak, arah, dan ukuran sebenarnya pada tanggal hari ini, lalu loncatan mendekati kecepatan cahaya. (190 baris, 38 KB)

- `BENDA` 13, `tata()` 22, `jarakT` 27, `lamaT` 28, `cahayaT` 29, `bintang()` 93 (dalam)

**class Angkasa** (103): `siap()` 106, `putar(k)` 113, `bingkai(v)` 118, `no(k)` 119, `atas(lat, lon, h)` 121, `masuk()` 122, `sumbu(up)` 126, `pindah(ke)` 127, `pulang(diam)` 128, `hadap(v)` 132, `dekat()` 133, `daftar()` 135, `berikut()` 137, `kabar()` 139, `loncat(k)` 147, `turun()` 153, `update(dt)` 154, `nyala(dt)` 174, `kamera(dt, beta, cw)` 177, `isi(dt, beta, cw, jejak, up, bk, alt)` 181

## src/armada.js

Alat bersama pesawat dan kapal: pembentuk badan licin (Rangka), bahan cat, logam, dan kaca, kumpulan gambar ber-instance (Armada), serta lampu kelip (Kelip). (144 baris, 25 KB)

- `CAT` 7, `GERAK` 9

**class Rangka extends Jala** (15): `ao(f, v, m)` 18, `kulit(k, s, R, { tutup = 3, dua = false, W = null } = {})` 20, `badan(k, s, S, n = 28, { x = 0, ...o } = {})` 27, `antara(T, v, q = 'x')` 29, `iris(T, v0, v1, q = 'x')` 31, `sayap(k, s, T, { a = 0, b = 1, n = 8, lk = .018, dua = true, W = null, tutup = 3 } = {})` 33, `kendali(k, T, h, jenis, v0, v1, o = {})` 38, `pod(S, x, y, n = 20, s = 4, dua = false)` 40, `baling(x, y, z, r0, r1, nb, c, k = HTM, dua = false, jenis = 1)` 42, `kaki(p, x, z, r, nr, jenis, dua, tb = .24, jr = .34)` 46

**class Armada** (91): `daftar(nama, buat, n, jauh = 420, r = 22)` 112, `rakit()` 114, `mulai(cam)` 118, `taruh(nama, M, w, g, h)` 120, `kosong(cam)` 124, `cakram(q, k, nb)` 126, `selesai()` 127

**class Kelip** (131): `tambah(x, y, z, r, w, k = 1, a = null, sempit = 0)` 139, `kirim()` 140

## src/asap.js

Debu, asap, dan api: bahan partikelnya, serta lapisan setengah resolusi yang digambar sesudah kota selesai. (63 baris, 8 KB)

- `NAIK` 44, `bahanAsap` 50

**class LapisAsap** (53): `ukuran(W, H)` 55, `gambar(r, cam, D, boleh)` 57

## src/audio.js

Semua suara disintesis langsung (WebAudio): langkah, auman, ledakan, mesin, laut, dan ambien berlaras pelog acak. (122 baris, 29 KB)

**class Sfx** (3): `start()` 5, `mute(v)` 13, `volume(v)` 14, `lim(k, s)` 15, `noise(dur, type, f0, f1, vol, o = {})` 16, `tone(dur, type, f0, f1, vol, o = {})` 17, `att(d)` 18, `play(n, d = 0, k = 1)` 19, `bunyi(n, a)` 22, `terompet(nada, d = 0)` 101, `klakson(nada, k)` 103, `sangka(a, T, f0)` 105, `diam()` 114, `roar(a)` 115, `gong(f, v, d, at)` 116, `update(s)` 117

## src/awan.js

Awan volumetrik: awan jamur, kolom letusan, dan corong tornado, dihitung dengan raymarching di atas derau 3D. (81 baris, 11 KB)

- `derau3()` 6, `BEL()` 65

**class Awan** (66): `tempel()` 72

**class Kubah** (76): `mulai(p, v)` 78, `maju(dt)` 79

## src/bala.js

Jadwal bencana dunia bersama: tiap 30 menit satu jenis bencana acak datang selama 10 menit dalam beberapa gelombang, lalu server memulihkan kota. (24 baris, 3 KB)

- `BALA` 4, `SUSUN` 6, `TEMPAT_BALA` 11, `nomorBala` 17, `selesaiBala` 19, `pulihBerikut` 19, `bala()` 21

## src/bayang.js

Bayangan matahari empat lapis: diri pemain, benda bergerak (keduanya tiap frame), kota sekitar, dan kota jauh (keduanya disimpan lalu dipakai ulang). (89 baris, 16 KB)

- `siluet()` 70, `ringkas()` 78, `orangBalok()` 85

**class Bayang** (13): `pasang(q)` 23, `jangkau(man)` 29, `tandai(dur = 0)` 31, `letak(L, c, d, R)` 33, `badan(T)` 38, `atur(dt, f, d)` 44, `langit(env)` 54, `gambar()` 56

## src/bekas.js

Bekas yang menempel di dinding, atap, atau lantai: lubang peluru, kaca retak, jelaga, sayatan, lelehan, dan plester gompal. (70 baris, 9 KB)

- `PELURU` 7

**class Bekas** (46): `tempel(p, n, jenis, s, arah)` 56, `kotor(i)` 60, `hapus(p, r, tegak)` 62, `bersih()` 63, `update(padat)` 65

## src/bencana.js

Simulasi bencana: gempa, tornado, meteor, nuklir, tsunami, letusan gunung, kiamat, dan incursion, lengkap dengan akibatnya pada kota. (354 baris, 88 KB)

- `JENIS` 11

**class Bencana** (25): `aktif` 27, `berbekas` 29, `lapang(D, sudut, ok, pohon)` 31, `nanti(t, f)` 35, `mulai(j, i, w)` 37, `serempak(s, D)` 42, `terlewat(j, w)` 46, `henti()` 48, `tutup()` 49, `tenang()` 51, `pulihkan(gel)` 53, `sapu()` 61, `tile(T)` 62, `catat(t, k, rp)` 63, `petak(T)` 64, `nasib(T, F, b)` 66, `menara()` 73, `retak(m, lv, sv)` 78, `roboh(q, T, t, a)` 79, `batal()` 86, `bakar(x, z, r, lama = 90)` 93, `bakarDekat(n, t = 0)` 94, `busur(R = 420, z0, w)` 96, `padam(x, z, r, k = 1, d = 0)` 97, `panik(R = 300)` 98, `pantul(k)` 99, `batu(p, v, o = {})` 100, `update(dt)` 103, `maju(dt)` 104, `jamur(x, z, o)` 128, `kubah(p, v)` 129, `tumbuh(w, dt)` 131, `kolom(w, dt)` 134, `m_nuklir(s, D)` 137, `kilat(s, D)` 144, `sampai(s, D)` 150, `u_nuklir(s, D, dt)` 156, `m_gempa(s, D)` 168, `u_gempa(s, D, dt)` 176, `m_tornado(s, D)` 186, `corong()` 189, `u_tornado(s, D, dt)` 198, `m_meteor(s, D)` 215, `tumbuk(s, D)` 224, `kejut(s, D)` 234, `kawah(s, R)` 242, `u_meteor(s, D, dt)` 247, `pantai(cx, cz)` 256, `jarak(x, z)` 263, `dalam(q)` 264, `muka(x, z)` 266, `m_tsunami(s, D)` 267, `tepi(p)` 276, `laju(s, f)` 277, `airMesh()` 278, `apungan()` 288, `u_tsunami(s, D, dt)` 291, `bawah(c)` 307, `hujanAbu()` 310, `m_gunung(s, D)` 311, `u_gunung(s, D, dt)` 315, `m_fiksi(s, D)` 322, `u_fiksi(s, D, dt)` 328, `laporan()` 341

## src/bendera.js

Bendera merah putih: kainnya berkibar menurut angin di titik itu, terkulai saat tenang. Semua digambar dalam satu panggilan. (37 baris, 5 KB)

- `bentuk()` 16 (dalam)

**class Bendera** (22): `rubuh(x, z, r)` 30, `tegak()` 31, `isi()` 32, `update(dt, cam)` 33

## src/bersama.js

Dunia bersama: sambungan ke server, badan pemain lain, dan kerusakan kota yang sama untuk semua orang. Aturan servernya di worker/ruang.js. (152 baris, 22 KB)

- `PETA` 18

**class Bersama** (24): `jumlah` 26, `sisa` 28, `larang(a)` 30, `waktu()` 31, `alamat()` 34, `masuk(nama)` 36, `sambung()` 37, `selesai(s)` 42, `putus()` 43, `selidik()` 48, `keluar(pesan = 'Kamu sekarang main sendiri')` 50, `kosongkan()` 51, `kirim(...a)` 52, `terima(d)` 55, `ledakan([, id, x, y, z, r, k])` 83, `datang([id, nama, tipe, warna, part, n, w, daya, rek])` 86, `pergi(id)` 87, `pinjam(o)` 89, `lepas(o)` 93, `baca(o, t)` 95, `update(dt)` 99, `gerak(o, dt)` 104, `kendara(o, kd, s, dt)` 114, `label(o, cam)` 119, `titik()` 124, `temui(id)` 126, `rupa()` 130, `keadaan(menu)` 131, `lapor(dt, menu)` 136, `diam()` 145, `rusak(k, j, i, a, m)` 146, `petak(k)` 148, `kirimRusak()` 149, `ledak(p, r, k)` 150

## src/cakrabayu.js

CAKRABAYU: kesatria merah putih bermahkota Garuda yang berubah menjadi jet tempur siluman. Rancangan asli untuk game ini. (118 baris, 24 KB)

- `PALET` 8, `SET_CAKRABAYU` 14, `PART_CAKRABAYU` 15, `cakra()` 21 (dalam), `rudal` 22, `panggul()` 26, `badan()` 28, `bahu()` 32, `kepala()` 34, `hidung()` 66, `punggung()` 72, `dada()` 75, `intake()` 78, `nasel()` 81, `nosel()` 82, `sayap()` 83, `tegak()` 85, `datar()` 86, `peluncur()` 89, `radar()` 90, `pendorong()` 91, `SKALA` 93

**class Cakrabayu extends Ubah** (94): `repaint()` 101, `make()` 102, `gerak(dt, s)` 113

## src/catat.js

Catatan pemakaian anonim untuk dasbor /analytics: tanpa cookie, tanpa identitas, id acak baru tiap halaman dibuka. (25 baris, 4 KB)

- `pantau()` 4

## src/cengkareng.js

Bandara Soekarno-Hatta di letak aslinya: tiga landasan, taxiway, apron, Terminal 1 dan 2 beratap joglo dengan ruang tunggu yang menyebar, Terminal 3 yang panjang melengkung, menara, gudang, dan puluhan pesawat. (185 baris, 44 KB)

- `dariCgk` 14, `PUSAT` 18, `UNIT` 24, `pasangCengkareng()` 48, `NAMA` 107, `DENAH` 109

**class Babak** (97): -

**class Cengkareng** (111): `lantai()` 117, `mobil()` 140, `mobilDekat(c)` 154, `gerak()` 159, `posisi(j, t, o)` 164, `update(dt)` 165, `lampu(c, nt)` 174, `bersih()` 175, `setempat(o, x, z)` 178, `jarak(o, p)` 180, `di(x, y, z)` 181, `kena(p, r, k = 1)` 182, `dorong(p, r, y0, y1)` 183

## src/cetak.js

Perakit geometri kecil. Berkas ini, tubuh.js, dan wajah.js juga dimuat pekerja latar, jadi Three.js diimpor lewat jalur lengkap (tanpa peta impor). (20 baris, 3 KB)

**class Mold** (6): `tube(tag, rings, cx = 0, cz = 0, N = 7)` 8, `cone(tag, a, b, r0, r1, N = 7, g = .5)` 12, `box(tag, x, y, z, w, h, d, tw = 1, tz = 0)` 17, `geo(name, k, inst)` 18

## src/city.js

Kota: memuat petak 2 km bertahap, level detail, tabrakan, kerusakan, gedung tumbang. (461 baris, 81 KB)

**class City** (26): `noWorker()` 35, `job(m, cb)` 36, `local(j)` 37, `done(d, w)` 38, `init(url)` 40, `wb(slot, off, a, b, c, d)` 59, `alloc(n)` 60, `pmesh(P, base, mat, dep, rel = true, relA)` 61, `bayangKaki(m)` 68, `mGround()` 79, `mTrees()` 179, `dist(k, x, z)` 277, `siap(x, z, r, menara)` 279, `stream(x, z, force)` 283, `drop(k, T)` 290, `make(r)` 291, `lampuDekat(cam)` 304, `unitHouse()` 312, `sekat(p, R)` 315, `update(dt, cam, P, frame)` 321, `near(x, z, r, f)` 336, `towers(x, z)` 337, `hide(t, v)` 342, `sample(x, z)` 345, `kali(x, z)` 347, `ground(x, z)` 348, `muka(x, z)` 350, `inP(p, x, z)` 351, `polysNear(x, z, r, f)` 353, `sisi(x, z, r, f)` 355, `batal(p, x0, z0, y0, y1)` 357, `penuh(t)` 358, `roof(x, z, y, st = 3)` 359, `solid(x, y, z)` 360, `push(pos, r, y0, y1, st = 2.5)` 362, `ray(o, d, max)` 363, `houses(x, z, r, f)` 364, `bahan(x, z, r)` 366, `kotak(x, z, r, f)` 378, `houseAt(x, z, y, r = 0)` 379, `benda(o, r, py)` 381, `pijak(x, z, y, st = .8)` 389, `tebang(x, z, r, D, y = 0)` 391, `rebah(c, R, n)` 400, `reset()` 402, `semesta(k)` 409, `save(T)` 417, `terapkan(k, L, baru)` 419, `blast(p, r, k = 1, dir = null, o = {})` 430, `kaca(q, x, y, z)` 439, `hitPan(m, org, p, r, k, D, polys, only)` 444, `fall(q, T, D, p, paksa)` 452

## src/cityshader.js

GLSL kota: gerak panel (lepas, ambruk, tumbang) + fasad prosedural semua jenis bangunan. (376 baris, 59 KB)

- `MOVE` 8, `gerak` 17, `FPU` 91, `FNN` 352, `FE` 353, `RA` 367, `panelMats()` 368, `houseMats()` 372

## src/cuaca.js

Cuaca di sekitar kamera: garis hujan yang miring tertiup angin, percikannya di tanah, dan daun yang beterbangan. (71 baris, 10 KB)

**class Cuaca** (52): `pohon(x, z, r = 46)` 59, `update(dt, P, bawah)` 63

## src/dahsyat.js

Ledakan besar bersama untuk semua jurus: bola api bergulung, kubah tekanan, tiang cahaya, tanah terbelah, dan ledakan susulan, dengan gaya khas tiap karakter. (79 baris, 15 KB)

- `GAYA` 9

**class Dahsyat** (14): `ambil(L)` 28, `nyala(q, x, y, z, c, T, f, redam)` 29, `bola(p, r, c, T = 1.25, tunda = 0)` 30, `kubah(p, R, c, T = .75)` 31, `tiang(p, w, H, c, T = .8)` 32, `nanti(t, f)` 33, `update(dt)` 34, `bersih()` 38, `tingkat(r, k)` 40, `ringan(p, r, c, P)` 42, `kena(p, r, k, t, P, besar = 3)` 44, `puncak(p, R, c, gy, low, P)` 54, `gaya(g, c, p, gy, R, n, P, dk)` 61, `siap(P, besar)` 71

## src/denah.js

Denah isi tiap jenis bangunan, dan cara memilih jenisnya dari nama dan gaya gedung di peta. Bentuk perabotnya di perabot.js. (132 baris, 48 KB)

- `rumah()` 9, `kamar()` 22, `toko()` 26, `minimarket()` 30, `warung()` 35, `kafe()` 40, `lobi()` 44, `kantor()` 50, `unit()` 54, `mal()` 58, `pujasera()` 65, `masjid()` 69, `gereja()` 74, `vihara()` 78, `kelas()` 81, `perpustakaan()` 84, `rs()` 87, `rawat()` 90, `dinas()` 93, `museum()` 96, `gudang()` 100, `sidang()` 103, `terminal()` 107, `isiGedung()` 118, `sebutan` 125, `susun()` 127, `UCAP` 129

## src/depan.js

Layar depan: siapa yang sedang main online di dunia bersama, dan berapa kali gim ini sudah dimainkan. Datanya dari `/api/depan` di worker/index.js. (25 baris, 3 KB)

**class Depan** (6): `terlihat` 8, `cek()` 9, `gambar()` 15

## src/detail-macan.js

Tambahan per-bagian mengikuti IK, warna hangar dan animasi urai yang sudah ada. (102 baris, 5 KB)

- `gabung()` 8 (dalam), `detailMacan()` 29

## src/dewa.js

Model dan pose dari God-of-War.html milik pengembang. Depan +Z, atas +Y. (541 baris, 29 KB)

- `SET_DEWA` 8, `PART_DEWA` 9, `rangka()` 15 (dalam), `sambung()` 341 (dalam)

**class Dewa extends Modular** (419): `rakit(g, part)` 443, `useSet(n)` 456, `repaint()` 462, `build()` 474, `update(dt, s)` 475

## src/env.js

Renderer, langit, waktu (pagi/siang/senja/malam), hujan, bayangan, dan pasca-proses. (222 baris, 32 KB)

- `QUAL` 14, `jam()` 41, `WAKTU` 42, `TODS` 43

**class Env** (46): `setQ(q)` 59, `sky()` 60, `setTod(n, now)` 97, `setHour(h, now)` 98, `shock(p, r)` 100, `mark(dur)` 102, `pandang()` 104, `tampak(x, y, z, r)` 106, `update(dt, t, focus, under)` 107, `dirtyEnv(m, w)` 132, `boom(p, k = 1, col)` 133, `post()` 136, `resize()` 193, `pass(m, rt)` 208, `render()` 209

## src/figuran.js

Figuran: orang yang diam di satu tempat. Duduk di kereta, bekerja di meja, berdiri di belakang kasir, atau mengobrol di plaza. (45 baris, 6 KB)

- `POSE` 12, `DUDUK` 17, `acak` 19

**class Figuran** (22): `bahan()` 25, `pesan(p)` 31, `mulai()` 37, `taruh(p, x, y, z, a, benih, k = 1)` 39, `selesai()` 42, `sembunyi()` 43

## src/fx.js

Efek: partikel (debu, asap, api, percik, air, gelembung), puing, jejak tanah, gelombang kejut, peluru, laser, jejak bilah. (143 baris, 30 KB)

- `DUST` 25

**class Ring** (9): `push(o)` 11, `flush()` 12, `geo(b)` 13

**class FX** (26): `trail(n = 26)` 55, `upTrail(t, dt)` 56, `add(ty, x, y, z, vx, vy, vz, life, s0, s1, r = 1, g = 1, b = 1, a = 1, delay = 0)` 64, `n(k)` 65, `tanah(x, y, z, r)` 67, `dasar(x, z)` 72, `chunks(x, y, z, n, v, s = 1, delay = 0)` 73, `beling(x, y, z, n, v, s = .3, R = 0, d)` 75, `bentur(p, n, k, s, h)` 77, `sparks(x, y, z, n, v, c = [1, .6, .25])` 84, `fire(x, y, z, r, k = 1)` 85, `boom(p, r, k = 1, col, terang = 1)` 87, `lontar(x, y, z, v, w)` 95, `awan(x, y, z, R, n, o = {})` 99, `uap(p, n, v = 4)` 100, `moncong(p, d, w, c)` 102, `kerucut(p, d, v, R, n = 8)` 104, `petir(a, b, c = [.6, .5, 1], w = 5, liuk = 1)` 106, `jalur(q)` 109, `wave(x, y, z, r, col = [1, .8, .5], T = .7)` 110, `splash(x, z, r, k = 1, y = -1)` 111, `bubbles(x, y, z, n, r)` 112, `bersih()` 114, `lempeng(x, y, z, a, s, m, bahan, t = 0)` 118, `retakan(x, y, z, s, o = {})` 120, `belah(x, z, a, L, o = {})` 125, `shoot(p, d, v, o)` 134, `update(dt, city)` 135

## src/garang.js

Wajah garang bersama: alat pahat untuk kepala semua robot, dengan bahasa bentuk MACAN WOJO (32 baris, 7 KB)

- `cer` 9, `faset()` 11, `prisma()` 13, `lidah()` 15, `barisGigi()` 17, `sayatan()` 19, `cakram` 21, `besarkan()` 23, `baji()` 25, `pus3` 31

## src/gubah.js

Penggubah lagu konser "Malam Lembayung" (nada, lirik, dan aransemen karangan sendiri). Semua suara dihitung dari rumus di pekerja latar: tidak ada berkas musik dan tidak ada rekaman suara orang. (106 baris, 24 KB)

- `BPM` 3, `buka()` 78, `bait()` 79, `jelang()` 80, `reff()` 81, `jembatan()` 86, `naik()` 87, `tutup()` 88, `potongan()` 91, `riuh()` 93, `lafal()` 102

**class Tapis** (23): -

**class Studio** (28): `cap(b, at, dur, v, f, gm = 0)` 31, `bas(at, dur, m, v = 1, terang = 1)` 32, `hampar(at, dur, N, v, c0, c1, o = {})` 34, `petik(at, m, v, o = {})` 39, `piano(at, dur, m, v)` 40, `bedug(at, v = 1)` 42, `tepuk(at, v = 1)` 43, `desis(at, v = 1, d = .045)` 44, `simbal(at, v = 1)` 45, `dentum(at, v = 1)` 46, `naik(at, dur, v = 1)` 47, `nyanyi(P, o = {})` 50, `seru(at, v = 1, n = 7)` 64, `ruang(X, T = 1.6)` 67, `selesai(o = {})` 68

## src/guntur.js

GUNTUR: warga biasa yang disambar petir lalu menjadi ksatria badai. Desain asli: zirah lamelar, jamang dan sumping wayang, kain parang, jubah mega mendung, palu berpamor. (83 baris, 19 KB)

- `SLOT_GUNTUR` 8, `SET_GUNTUR` 9, `zirah()` 16 (dalam), `godam()` 48 (dalam), `halilintar()` 57 (dalam), `muncul()` 58 (dalam), `aksi()` 59 (dalam), `badai()` 67, `lemparan()` 71 (dalam), `tiap()` 77 (dalam)

**class Guntur extends Pahlawan** (82): -

## src/halaman.js

Halaman stadion saat konser: gapura, lapak suvenir dan jajanan, pagar antrean di gerbang, spanduk di dinding luar, dan letak orang yang antre, mengobrol, berswafoto, serta berjalan keliling. (97 baris, 16 KB)

- `lapak` 20, `lapakKota` 51, `lembar()` 56 (dalam)

**class Spanduk** (65): `update(city)` 76

## src/hangat.js

Menyiapkan shader sebelum bendanya tampak, supaya gim tidak tersendat saat puing, hujan, atau jurus muncul pertama kali. (49 baris, 5 KB)

**class Hangat** (7): `catat(o, m, adegan, rt, b, v)` 15, `cari()` 20, `sisa` 28, `siapkan(n)` 30, `bagian()` 38, `tunggu(kota)` 40, `maju(dt, main)` 47

## src/hiasan.js

Hiasan kota yang bukan panel gedung: air mancur bundaran, papan nama, dan lampu sorot langit malam. (97 baris, 13 KB)

- `airMancur()` 9 (dalam)

**class Hiasan** (72): `papan()` 76, `sorot()` 86, `update(cam)` 91

## src/hidup.js

Tanda hidup semua karakter: kedip, lirikan, menoleh sendiri, napas yang makin berat saat lelah, dan badan yang lentur. (67 baris, 8 KB)

- `rasa()` 42, `garisMata()` 48, `WATAK` 53, `hidupi()` 60

**class Nyawa** (4): `kedip(n = 1)` 16, `entak(v)` 18, `update(dt, s)` 20

## src/human.js

Karakter manusia seukuran orang asli: badan rinci, ganti baju, jalan, lari, renang, naik motor, dan kamera jarak dekat. (190 baris, 42 KB)

- `SLOT_ORANG` 16, `CIRI` 28, `WAJAH_SIAP` 30, `KULIT` 31, `WARNA_RAMBUT` 32, `SET_ORANG` 35, `acakOrang()` 46, `cocokkan()` 52, `badan()` 54, `KAIN` 72, `BAHAN` 82, `halangan()` 153, `langkah()` 160, `payung()` 180 (dalam), `kamera()` 186 (dalam)

**class Orang** (115): `repaint()` 122, `build()` 123, `rias()` 125, `bangun()` 127, `siapkan()` 129, `set(k, v)` 130, `useSet(n)` 131, `name` 132, `color(i, c)` 133, `start()` 134, `hidupi(dt, s)` 136, `update(dt, s)` 141

## src/iklan.js

Isi iklan videotron: tiap iklan terdiri atas dua kotak (gambar dan tulisan) yang disusun menyamping di layar lebar atau bertumpuk di layar tegak. (53 baris, 12 KB)

- `IKLAN` 8, `TAYANG` 19, `FOTO` 26, `konser()` 29, `kontak()` 30, `injak()` 31, `bengkel()` 32, `kopi()` 33, `pulau()` 35, `bulan()` 37, `kali()` 38, `tulisan()` 41 (dalam), `lembarIklan()` 47

## src/ikon.js

Ikon garis untuk menu dan tombol, digambar sendiri pada kisi 24 x 24. (35 baris, 12 KB)

- `IKA` 31, `ikon` 32, `pasangIkon` 34

## src/jemput.js

Jemputan bagi yang tumbang di dunia bersama: Kapal Caping kecil datang, menyorot, mengangkat badannya, lalu pergi. Sesudah itu pemainnya muncul lagi di tempat ikonik (muncul di luka.js). (28 baris, 4 KB)

- `URUTAN` 9

**class Jemput** (10): `buat()` 12, `angkat(id, tipe, p, m, t, aku)` 14, `update()` 26

## src/jurus.js

Jurus khas tiap robot: bentuk, gerak, suara, dan akibatnya berbeda-beda. (370 baris, 48 KB)

- `kulit` 23, `BENTUK` 28, `BAHAN` 42, `ambil()` 44, `gerak` 47, `majuJurus()` 48, `bersihJurus()` 49, `padat` 51, `jauh` 53, `guncang` 53, `hadapkan` 54, `bilah()` 60 (dalam), `tinju()` 66 (dalam), `pitaNika()` 75 (dalam), `sinarNika()` 123 (dalam), `letup()` 366 (dalam), `garis()` 367, `jurus()` 369

## src/kabin.js

Isi kabin kendaraan yang terlihat menembus kaca: jok, sandaran kepala, pengemudi, penumpang, setir, dasbor, dan terang dari jendela seberang. (51 baris, 4 KB)

- `KABIN` 22

## src/kalageni.js

KALAGENI: panglima raksasa bertanduk, terilhami Batara Kala, yang berubah menjadi hypercar. Rancangan asli untuk game ini. (134 baris, 29 KB)

- `PALET` 8, `SET_KALAGENI` 14, `PART_KALAGENI` 15, `panggul()` 22, `badan()` 24, `bahu()` 29, `kepala()` 30, `kap()` 74, `spatborDepan()` 75, `muka()` 80, `pintu()` 83, `spatborBelakang()` 84, `dek()` 86, `kabin()` 87, `buritan()` 90, `sayap()` 93, `lantai()` 94, `roda()` 95, `rem()` 98, `ceruk()` 101 (dalam), `tanduk()` 103, `duri()` 104, `turbin()` 105, `knalpot()` 106, `SKALA` 108

**class Kalageni extends Ubah** (109): `repaint()` 116, `make()` 117, `gerak(dt, s)` 132

## src/kali.js

Tampilan tanah yang cekung dan menonjol: air sungai dan kolam, dinding batu kali, jembatan, dermaga, dan kanstin. Bentuknya dari tepian.js (dibuat worker.js per petak). (69 baris, 11 KB)

- `RIAK` 8, `WARNA_AIR` 12, `LUBANG` 68

**class Kali** (47): `pasang(T, r, g)` 56, `riak(dt, p)` 64, `lihat(T, cam)` 65

## src/kapallaut.js

Bentuk kapal: feri penumpang, kapal cepat, kapal peti kemas, kapal nelayan, pinisi, kapal tunda, motor air, dan rakit penyelamat. Rancangan sendiri, tanpa merek dan tanpa nama perusahaan. (160 baris, 35 KB)

- `lambung()` 7 (dalam), `feri()` 30 (dalam), `cepat()` 46 (dalam), `kargo()` 55 (dalam), `nelayan()` 71 (dalam), `pinisi()` 83 (dalam), `tunda()` 94 (dalam), `motorair()` 102 (dalam), `rakit()` 107 (dalam), `KAPAL` 112, `POLA` 124

## src/karvanth.js

KARVANTH: mecha harimau Sumatra, dibuat prosedural. Set zirah, inti heksagon, dan sistem lepas-pasang mengikuti dokumen spesifikasi pemilik proyek. (187 baris, 50 KB)

- `PALET` 11, `SOCKETS` 17, `SET_KARVANTH` 21, `PART_KARVANTH` 22, `torso()` 44, `leher()` 59, `kepala()` 63, `telinga()` 87, `rahang()` 88, `surai()` 93, `ekor()` 101, `Fleg()` 106, `Fknee()` 107, `Fankle()` 108, `Bleg()` 110, `Bknee()` 111, `Bankle()` 112, `telapak()` 113, `jari()` 114, `lutut()` 118, `jangkar()` 119, `cakar()` 120, `kuku()` 121, `tiang()` 122, `kumparan()` 126, `lambung()` 127, `tangki()` 128, `baling()` 129, `bilahBaling()` 130, `lampu()` 131

**class Karvanth extends Modular** (149): `mesh(...a)` 151, `make()` 152, `kit(set)` 158, `repaint()` 163, `update(dt, s)` 164, `zap()` 184

## src/kawasan.js

Detail kawasan ikonik: Bundaran HI, Dukuh Atas, Blok M, One Belpark, PIK, Kota Tua, dan Kepulauan Seribu. (325 baris, 81 KB)

- `G` 12, `C` 14, `kotak` 17, `bulat` 18, `ccw` 20, `pusat` 21, `geser` 24, `n` 24, `skala` 25, `kit()` 28, `menara()` 53, `podium()` 68, `kanopi` 73, `figur()` 75 (dalam), `atapTimur()` 84 (dalam), `pohonPot` 90, `bus` 146, `LEWAT` 214, `TANAM` 218, `kawasan()` 224, `selat()` 266, `TAMBAT` 275, `TEMPAT` 276

## src/kendara.js

Wujud kendaraan: terbang sebagai jet, menyetir sebagai hypercar atau tank (tank.js), senjata masing-masing, rudal, dan kameranya. (124 baris, 29 KB)

- `mulai()` 13, `pulang()` 19, `batal()` 21, `letak()` 23, `jatuh()` 25 (dalam), `dentum()` 27 (dalam), `kendara()` 29, `jet()` 35 (dalam), `jalanan()` 50, `mobil()` 55 (dalam), `bidik` 82, `peluru()` 83, `luncur()` 85, `misil()` 86, `rudalan()` 93 (dalam), `senjata()` 95, `pukul()` 107, `tembak()` 111, `jejak()` 115, `kamera()` 118 (dalam)

## src/keramaian.js

Orang di mana-mana: pedagang kaki lima dengan gerobaknya, orang mengobrol di trotoar, duduk di bangku, berfoto di plaza, dan menunggu di peron. (77 baris, 14 KB)

- `bentukGerobak()` 16 (dalam)

**class Keramaian** (24): `gerobak()` 30, `kosong(x, z, r, e)` 37, `buat(j, x, z, a, b, y = 0)` 42, `petak(i, j)` 50, `atur(p)` 55, `tata(n)` 60, `kaget(p, r, hancur = 0)` 64, `ringsek(g)` 65, `bubar(g)` 66, `dorong(p, r, bump)` 68, `update(dt)` 71

## src/kereta.js

Bentuk dan cat kereta Jakarta: KRL baja nirkarat, MRT, LRT Jabodebek, dan LRT Jakarta. Rancangan sendiri menurut ciri umumnya, tanpa logo dan tanpa nama perusahaan. (78 baris, 12 KB)

- `TY` 6, `BADAN` 8, `gerbong()` 15 (dalam), `KERETA` 41, `CAT_KERETA` 44

## src/kiriman.js

Kiriman senjata di dunia bersama: tiap 10 menit Kapal Caping menurunkan dua kapsul, satu untuk robot dan satu untuk orang. (39 baris, 5 KB)

- `KIRIMAN` 4, `TITIK` 6, `LANGIT` 13, `PEMULIH` 26, `isiKapsul` 28, `kiriman()` 33, `nomorAktif()` 35, `sudahMendarat` 36, `kelas` 38

## src/kokpit.js

Kokpit: tiang jendela, panel, kemudi, tuas gas, dan dua layar instrumen yang hidup. Tampak saat kamera kokpit (tombol E) dipakai di pesawat dan kapal. (90 baris, 19 KB)

**class Kumpul** (15): `add(g, m, w)` 18, `tiang(a, b, tx, tz, w)` 20, `tarik(P, x0, x1, w, b = .012)` 22, `kotak(x, y, z, w, h, d, k, rx = 0, rz = 0)` 23, `bidang(a, b, c, d, w)` 25, `jadi(mat)` 26

**class Kokpit** (29): `buat(jn, ak)` 35, `sembunyi()` 58, `taruh(o, jn, M, mata, dt, info)` 60, `laut(c, teks, i)` 67, `lukis(i)` 73

## src/konser.js

Konser "TTS: Malam Lembayung" di Gelora Bung Karno: penonton memenuhi tribun, lapangan, dan halaman stadion. Grup, lagu, lambang, tarian, dan tata panggungnya karangan sendiri. (133 baris, 20 KB)

- `BPM` 15

**class Konser** (28): `jarak(p)` 32, `b` 34, `lampu()` 49, `rekam(b)` 64, `sorot(b, A, k0, jauh)` 69, `letusan(b0, b1, A, nama, dt)` 86, `bubarkan()` 94, `guncang(p, r = 4, k = 1)` 96, `titip(P)` 98, `jeda()` 100, `pulih()` 101, `update(dt)` 102, `hidup()` 126, `cari()` 127, `usik(P)` 129, `sembunyi()` 131

## src/kunci.js

Kunci bidikan ke pemain lain di dunia bersama: siapa saja yang terlihat dalam jarak pandang, memilih dan mengganti sasaran, kamera yang mengikuti, dan penandanya di layar. (69 baris, 9 KB)

- `PANDANG` 8

**class Kunci** (11): `titik()` 16, `terlihat(o)` 17, `batas(o)` 18, `bisa()` 19, `garis(o)` 21, `pandang()` 25, `calon()` 29, `alih()` 33, `pilih(id)` 37, `geser(arah = 1)` 39, `pasang(o)` 42, `lepas(pesan)` 43, `tombol(n)` 44, `seret(dx)` 46, `update(dt)` 49, `penanda(o, T)` 60, `jajar(paksa)` 64

## src/lagu.js

Pemutar lagu konser: memesan potongan lagu ke pekerja latar (gubah.js), menyambungnya tepat di ketukan memakai jam suara, dan mengatur keras, redam, serta arahnya menurut letak pendengar. (86 baris, 8 KB)

- `URUTAN` 7

**class Lagu** (10): `simpul()` 13, `pesan(n)` 27, `waktu()` 33, `bunyi(b, t, tuju, v = 1)` 35, `henti(k = .12)` 37, `jauh()` 39, `buang()` 40, `update(dt, K, C, k = 1)` 42, `sorak(k = 1)` 84

## src/lampu.js

Cahaya lampu jalan, lobi, toko, dan teras yang jatuh di sekitarnya pada malam hari. Tiap sumber dilukis sebagai bercak lembut ke kanal keempat peta langit (U.uLangit), (36 baris, 5 KB)

- `SOROT` 8, `PETANG` 12

**class Lampu** (14): `kumpul(p)` 22, `lukis(r, rt, p)` 34

## src/landas.js

Landasan pesawat dan helikopter: letak, taxiway, dan tempat parkir di Halim dan Pulau Panjang, cat di aspalnya, serta daerah yang harus bersih dari pohon. Tidak memakai Three.js. (61 baris, 9 KB)

- `LANDAS` 4, `dariLandas` 11, `keLandas` 13, `PAD` 15, `bersihLandas` 17, `padLandas` 19, `lajurLandas` 21, `gorong()` 23, `CAT_LANDAS` 32

## src/landmarks.js

Bangunan ikonik bentuk khusus: Monas, Tugu Selamat Datang, kubah + menara Istiqlal, dan pendaftaran Stadion Utama GBK (bentuknya di stadion.js). Disusun dari panel agar ikut bisa runtuh. (33 baris, 6 KB)

- `loft()` 9 (dalam), `specials()` 29

## src/langit.js

Kiriman langit di dunia bersama: Kapal Caping datang tiap 10 menit, menurunkan kapsul senjata, dan senjatanya dipakai robot (melayang di bahu) atau orang (dipegang lewat senjata.js). (159 baris, 27 KB)

- `bentukCaping()` 15 (dalam)

**class Langit** (27): `bahan(j)` 33, `benda(j)` 34, `sinar(w)` 36, `kapsul(j)` 37, `kini` 40, `mulai(L, t)` 42, `satu(k)` 43, `daftar()` 45, `berikut` 47, `milik` 49, `melayang` 51, `label` 53, `ambil([, k, j, id])` 57, `balik([, k, id])` 63, `habis(j, pesan)` 65, `tumbang()` 66, `sentuh(t)` 68, `jalur(q, s, o)` 74, `gambarKapal(t, dt)` 78, `gambarKapsul(t)` 87, `gantung(m, tipe, p, yaw, ay, ap, hentak)` 98, `gambarBahu(dt)` 101, `tembak()` 108, `tembakTangan(M, T)` 112, `lepas(w, M, T)` 113, `kabarTembak([, id, j, ...a])` 115, `letus(j, M, T, asli)` 116, `terdekat(a, r, sudah)` 127, `incar(M, d, n, jauh)` 129, `meledak(q, W, d, asli, kali = 1)` 130, `terbang(dt)` 135, `update(dt)` 151, `papan()` 156, `bersih()` 157

## src/lantai.js

Permukaan lantai luar: bata paving bersilang untuk plaza dan jalur taman, pelat beton untuk apron dan dermaga. (24 baris, 2 KB)

- `PAVING` 8

## src/layar.js

Layar LED konser: gambar latar yang bergerak mengikuti ketukan, tulisan, dan tangkapan kamera panggung. Semua digambar shader; tulisan dan lambang bunga bungur dilukis sekali ke satu lembar. (109 baris, 13 KB)

- `bungur()` 8, `tts()` 10, `KOTAK` 23, `lembar()` 24 (dalam), `tulisTribun()` 30

**class Layar** (95): -

## src/lintang.js

LINTANG: pelari secepat komet (lintang kemukus). Desain asli: baju malam bergaris cahaya, helm berjambul komet, selendang ekor api. (108 baris, 23 KB)

- `SLOT_LINTANG` 10, `SET_LINTANG` 11, `dasar()` 14 (dalam), `badan()` 28 (dalam), `laga()` 52 (dalam), `pose()` 56 (dalam), `aksi()` 63 (dalam), `f()` 75 (dalam), `kendali()` 78 (dalam), `tembus()` 91 (dalam), `tiap()` 92 (dalam), `muncul()` 103 (dalam)

**class Lintang extends Pahlawan** (104): -

## src/luka.js

Nyawa pemain di dunia bersama: siapa yang kena serangan, percikan dan sentakannya, badan yang makin bundas, tumbang, dan muncul lagi di tempat ikonik. (114 baris, 14 KB)

- `MUNCUL` 13, `bundas` 15

**class Luka** (17): `mati` 20, `hp` 21, `mulai()` 22, `badan(o)` 26, `dekat(o, p)` 30, `ledakan(p, r, k, luka, kecil = 1)` 32, `sinar(a, d, max, mulai = 0)` 34, `di(x, y, z, m = .6)` 41, `serang(o, d, p)` 43, `kena([, id, hp, d, dari, x, y, z])` 50, `hidup([, id, kebal])` 55, `efek(p, d, kecil, jauh)` 59, `terpukul(p, d)` 65, `hancur(p, tipe, jauh)` 70, `bocor(p, tipe, b, dt, jauh)` 75, `tumbang(o)` 83, `rebah(m, tipe, p, t)` 88, `tegak()` 91, `muncul(diam)` 93, `cat(m, b, k)` 99, `kilat(n, k, t)` 100, `update(dt)` 101, `papan(hp)` 110, `bersih()` 112

## src/main.js

Raksasa Jakarta: perakitan semua modul dan putaran utama. (201 baris, 41 KB)

**class Game** (56): `boot()` 57, `simpan` 67, `simpanJam()` 68, `pernah(k)` 69, `once(k, s, f)` 70, `hooks()` 71, `events()` 90, `key(k)` 98, `pulih()` 104, `kotaBaru()` 106, `press(k, v)` 107, `act(a, v)` 126, `go(s)` 144, `lihat(p)` 145, `travel(x, z, n, yaw, o = {})` 147, `tiba(x, z, n, yaw, o)` 148, `save()` 149, `rakit(k, m)` 151, `load()` 152, `slotOk(k, q, v)` 153, `tick(dt)` 155, `memuat()` 170, `petakAda()` 174, `petir(dt)` 176, `perf()` 178, `kurangi()` 195

## src/mata.js

Mata yang menyesuaikan terang: terang rata-rata gambar diukur tiap frame, disaring perlahan, lalu dipakai penggabung akhir (mFin di env.js). (35 baris, 4 KB)

- `MATA` 16

**class Mata** (19): `ukur(env, acuan)` 28

## src/mech.js

Robot: merakit part, bongkar pasang, dan animasi prosedural dengan IK. (158 baris, 31 KB)

- `SLOTS` 12, `SETS` 28, `tandaiMata()` 34 (dalam), `ik2()` 80 (dalam)

**class Bots** (38): `load(url)` 39, `mat(pal, stripe)` 47, `paint(m, p)` 74, `vmat(a, b)` 75

**class Mech** (86): `tiger` 88, `node(p, j, from, sx = 1)` 89, `put(node, name, flip = 1, at, slot = '')` 90, `build(changed)` 91, `jets()` 105, `set(slot, val)` 106, `useSet(n)` 107, `color(i, c)` 108, `start(name, dur, o = {})` 109, `update(dt, s)` 112, `foot(L, p, duty, amp, lift, s)` 122, `aTiger(dt, s, k, a)` 125, `aGatot(dt, s, k, a)` 141

## src/megah.js

Menara-menara Jakarta di seberang: hanya ada di dunia satunya. Semua bentuknya rancangan sendiri. (75 baris, 12 KB)

- `selubung()` 9 (dalam), `gelang()` 16 (dalam), `alas()` 21 (dalam), `pilin()` 29, `ganda()` 34, `cincin()` 40, `teras()` 44, `sayap()` 48, `gerbang()` 53, `kuncup()` 60, `megah()` 72

## src/mobil.js

Badan kendaraan jalan raya: kulit melengkung dari irisan melintang, lengkung roda, kaca, lampu, velg. Rancangan umum, bukan merek tertentu. (173 baris, 36 KB)

- `badan()` 46 (dalam), `mpv()` 63 (dalam), `sedan()` 74 (dalam), `bis()` 84 (dalam), `truk()` 94 (dalam), `bajaj()` 103 (dalam), `hatch()` 114 (dalam), `suv()` 123 (dalam), `pikap()` 132 (dalam), `angkot()` 141 (dalam), `sport()` 150 (dalam), `bak()` 159 (dalam), `taksi()` 169 (dalam), `mobilBaru` 172

**class Jala** (8): `muka(k, s, ...v)` 12, `luar(k, s, c, ...v)` 14, `batang(k, a, b, r0, r1 = r0, n = 8, s = 11)` 16, `loft(k, s, S, n = 7)` 18, `dua(k, s, ...v)` 20, `kotak(k, x0, x1, y0, y1, z0, z1, t = 0)` 22, `putar(R, y, z, n, s, a0 = 0)` 24, `roda(x, r, z, w, jari = 5, n = 18)` 26, `roda1(x, r, z, w, jari, n)` 27, `lampu(k, x, y, z, r, d, n = 12)` 33, `cermin()` 35, `ao(f, v)` 37, `geo()` 38

## src/musibah.js

Bencana berkala di dunia bersama, sisi pemain: memberi peringatan, menjalankan gelombang yang sedang berlangsung, dan menyusulkan kerusakan bagi yang baru masuk. (21 baris, 2 KB)

**class Musibah** (5): `keadaan()` 8, `teks(s)` 12, `update()` 13

## src/mutu.js

Tingkat kualitas gambar, dipilih sebelum modul lain dimuat karena isi shader disusun menurut tingkatnya. Berganti tingkat = memuat ulang halaman. (41 baris, 4 KB)

- `TINGKAT` 3, `ukurGpu()` 9, `tingkatUntuk()` 21, `pilih()` 27 (dalam), `QN` 32, `RINGAN` 34, `HEMAT` 36, `OTOMATIS` 38, `turunkan()` 40

## src/naik.js

Naik KRL, MRT, dan LRT sebagai orang: menunggu di peron, masuk saat pintunya terbuka, berjalan di dalam gerbong, lalu turun di stasiun mana pun. (168 baris, 29 KB)

- `JENIS_KERETA` 12, `UKUR_DALAM` 27, `dalam()` 29 (dalam)

**class Susun** (17): `muka(q, n, c, e, g)` 19, `kotak(x0, x1, y0, y1, z0, z1, c, e = 0, g = 0)` 20, `batang(a, b, r, c)` 24, `geo()` 25

**class Naik** (51): `on` 56, `setempat(s, p)` 60, `dunia(s, x, z)` 61, `titikPeron(s, sx, z)` 63, `titikBebas(s, sx, z)` 65, `diPeron(p)` 67, `jadwal(s, T = this.S.jam)` 69, `perjalanan(g, t)` 73, `muka(k, T)` 77, `gerbong(g, f, i)` 78, `taruh(M, c, lx, ly, lz)` 79, `cari(P)` 82, `naik(P, k)` 86, `turun()` 90, `keluar(x, y, z, a)` 94, `lepas()` 96, `jalan(dt)` 99, `ganti()` 112, `kamera(dt, car, k, A, g)` 113, `siapkan(j)` 122, `gambar(dt, g, f, k, r, v)` 127, `sembunyi()` 138, `bisaCepat` 142, `cepat()` 143, `pergi(j)` 147, `sisiRel(s, g)` 151, `kePeron(dt)` 154, `update(dt)` 157, `papan()` 161

## src/nawasena.js

NAWASENA: benteng berjalan bersembilan laras ("nawa" sembilan, "sena" bala tentara). Rancangan asli untuk game ini: zirah bertingkat seperti candi bata, mahkota ratna, dan wajah Kala di dada yang mulutnya menjadi meriam. (195 baris, 36 KB)

- `PALET` 10, `SET_NAWASENA` 16, `PART_NAWASENA` 17, `panggul()` 42, `badan()` 46, `kepala()` 57, `bahu()` 67, `lenganAtas()` 72, `lenganBawah()` 73, `paha()` 79, `betis()` 80, `telapak()` 85, `rokDepan()` 90, `rokBelakang()` 91, `punggung()` 93, `pinggang()` 95, `gapura()` 99, `rantai()` 108, `atas()` 114, `bawah()` 115, `depan()` 116, `belakang()` 117, `lambung()` 119, `kubah()` 131, `larasLengan()` 138, `SKALA` 142

**class Nawasena extends Ubah** (144): `repaint()` 149, `make()` 150, `kit(set)` 165, `laras(i)` 169, `hentak(i, k = 1)` 171, `sikap(a)` 173, `tank(dt, s)` 175, `pose(dt, s)` 181, `gerak(dt, s)` 186

## src/nika-rinci.js

Mesin NIKA. Semua ukuran dalam satuan gambar rangka (7 cm). Komponen kaku (271 baris, 14 KB)

- `LAPISAN` 4, `perinci()` 9

## src/nika.js

NIKA. Geometri dan engsel dari Robot-Nika.html milik pengembang. (517 baris, 28 KB)

- `SET_NIKA` 10, `PART_NIKA` 11, `rangka()` 20 (dalam), `grp()` 23 (dalam), `mesh()` 24 (dalam), `box()` 26 (dalam), `plate()` 27 (dalam), `rod()` 30 (dalam), `shell()` 32 (dalam), `pin()` 39 (dalam), `facet()` 52 (dalam), `visorPiece()` 72 (dalam), `sambung()` 316 (dalam)

**class Nika extends Modular** (333): `rakit(g, part)` 380, `repaint()` 394, `build()` 402, `sembur(fx, dt, v, jauh = false)` 403, `update(dt, s)` 430

## src/nyawa.js

Aturan nyawa di dunia bersama. Dipakai server (worker/ruang.js) dan pemain (src/luka.js), jadi angkanya cukup diubah di sini. (12 baris, 1 KB)

- `NYAWA` 7, `nyawaBaru` 9, `nyawaKini` 11

## src/obrolan.js

Obrolan dunia bersama sambil main, kabar siapa mengalahkan siapa, serta catatan menang dan kalah. (58 baris, 9 KB)

**class Obrolan** (9): `sapa(jeda = 3900, sisa = 12)` 23, `mulai(L)` 25, `lanjutan([, L, masih])` 30, `gulir()` 33, `sekat()` 35, `buka()` 36, `tutup()` 37, `rapikan()` 39, `kirim()` 40, `saklar()` 41, `bisukan(id)` 42, `terima([, id, nama, isi, no, t])` 44, `buat(id, nama, isi, no = 0, t = 0)` 45, `baris(id, nama, isi, no, t)` 46, `kabar(teks)` 47, `tambah(e)` 48, `tumbang([, a, m, b, k])` 52, `gambarRekor()` 56

## src/padat.js

Benda padat: sel tabrakan yang disusun dari panel yang terlihat (kanopi, podium, tiang, badan robot parkir), jalan layang, dan pilar. (85 baris, 14 KB)

- `selMenara()` 41, `selRobot()` 52, `siapkanDek()` 63, `Dek` 68, `petak()` 69, `dekat()` 71, `dek()` 73, `dekPutus()` 75, `dekPush()` 77, `pagar()` 79, `pilar()` 81, `putus()` 83

**class Sel** (10): `titik(x, y, z, datar)` 12, `segitiga(ax, ay, az, bx, by, bz, cx, cy, cz, f, y1 = 1e9)` 17, `dorong(x, z, r, y0, y1)` 25, `potong(x0, z0, x1, z1, y0, y1)` 32, `isi(x, y, z)` 33, `lantai(x, z, y)` 34

## src/pahat-kerja.js

Pekerja latar: memahat badan manusia lalu mengirim lariknya tanpa disalin. (4 baris, 0 KB)

## src/pahat.js

Badan manusia dipahat di pekerja latar supaya permainan tidak tersendat; tanpa Worker, atau kalau pekerjanya macet, dikerjakan di thread utama. (27 baris, 4 KB)

- `maju()` 13 (dalam), `pahat()` 19, `pasang()` 23, `pembayang()` 25, `jalaBayang()` 26

## src/pahlawan.js

Dasar pahlawan super seukuran manusia: rangka berpose bebas, bahan zirah dan kain, jubah yang disimulasikan, pergantian wujud, terbang, dan kamera. (198 baris, 51 KB)

- `hadap` 152, `kelap` 152, `siluet()` 155, `ganti()` 161, `ksatria()` 166, `lepasLandas()` 192, `kamera()` 193

**class Pahlawan extends Orang** (55): `bahan(u)` 62, `repaint()` 65, `build()` 66, `useSet(n)` 67, `color(i, c)` 68, `start(name, dur, o = {})` 69, `jadi(v)` 71, `berubah(v)` 73, `kain(k)` 75, `kibar(dt, v)` 81, `tungkai(s, T)` 96, `gaya(dt, s)` 99, `sendi(p, d, tangan = 1)` 121, `genggam()` 122, `raih(s, T, h, w)` 124, `duaTangan(w)` 130, `sibak(dt, v)` 132, `telapak(s = 1, y = .76)` 137, `ujung(y = .44)` 139, `lepas(p, d, a)` 141, `update(dt, s)` 142

## src/pantul.js

Kota dilihat lurus dari atas (peta atap). Dipakai dua hal: pantulan gedung sekitar di kaca, cat mobil, dan genangan, serta cahaya langit yang tertutup gedung. (61 baris, 5 KB)

- `TINGGI` 8, `ATAP` 10, `PANTUL` 31, `LANGIT_FS` 51

## src/parasut.js

Parasut merah putih: kain bersekat yang mengembang, tali, dan penerjun yang bukan pemain. Dipakai pemain saat melompat dari pesawat dan pilot yang keluar dari pesawat rusak. (27 baris, 4 KB)

- `bentuk()` 7 (dalam)

**class Parasut** (16): `mulai()` 22, `taruh(x, y, z, a, b, rl = 0, pt = 0, sd = 0)` 24, `selesai()` 25

## src/parlemen.js

Kompleks parlemen di Senayan: Gedung Nusantara beratap dua belahan cangkang hijau yang bergeser, menara Nusantara I, Nusantara III, kolam, dan tiang bendera. Tafsir sendiri dari ciri umum bangunannya, tanpa lambang. (61 baris, 10 KB)

- `KOLAM` 5, `pasangParlemen()` 9

## src/pelabuhan.js

Tanjung Priok: derek dermaga, derek gantri lapangan, dan tumpukan peti kemas, serta tiang sorot tinggi (juga di apron Halim). Tanpa merek dan tanpa nama perusahaan. (55 baris, 7 KB)

- `derek` 7, `gantri` 26, `tumpuk` 31, `pelabuhan()` 47

## src/pelayaran.js

Lalu lintas laut: feri, speedboat, kapal peti kemas, pinisi, kapal nelayan, kapal tunda, dan jetski yang berlayar, merapat, bersandar, lalu berangkat lagi. (295 baris, 54 KB)

**class Pelayaran** (57): `titikJalur()` 64, `buat(jn, o)` 65, `susun()` 67, `kembali(o)` 73, `bersih()` 74, `tenang()` 76, `dunia(o, x, z)` 78, `setempat(o, x, z)` 79, `lebar(D, Z)` 81, `air(x, z)` 83, `ombak(x, z, am)` 87, `goyang(o, dt)` 89, `cebar(o, i)` 96, `update(dt)` 99, `tidur(o)` 107, `gelombang()` 109, `muncul(o, baru)` 111, `jalur(o)` 119, `melaut(o, baru)` 121, `lapang(J)` 128, `desak(o, dt, m)` 130, `pastikan(o, dt)` 132, `lintasan(x, z)` 134, `depan(o)` 136, `tut(o)` 141, `takut(o)` 143, `s_layar(o, dt)` 146, `maju(o)` 158, `balik(o)` 160, `s_jaring(o, dt)` 162, `lengkung(o, x1, z1, a1, k0, k1, a0 = o.a)` 164, `di2(q, t)` 165, `dititik(B, f)` 166, `samping(S)` 168, `ramai(o, x, z, r = 150)` 170, `dekat(o)` 172, `ancang(o, S)` 173, `s_merapat(o, dt)` 174, `geser(o, p, a, dt)` 175, `s_sandar(o, dt)` 176, `s_lepas(o, dt)` 177, `s_labuh(o, dt)` 179, `s_pemain()` 180, `s_tinggal(o, dt)` 182, `pulang(o)` 183, `s_tenggelam(o, dt)` 184, `s_karam(o)` 185, `hanyut(o, dt)` 187, `tsunami(bc, s, D, fw, dt)` 189, `di(x, y, z)` 193, `kena(p, r, k = 1)` 194, `tenggelamkan(o)` 196, `rakitan(dt)` 200, `dorong(p, r, y0, y1, diri)` 204, `sentuh(o, p, r)` 208, `dangkal(o, x, z)` 212, `tahan(o, dt)` 214, `benturan(o, i, x, z)` 220, `cari(P)` 224, `naik(P, o)` 227, `minta()` 231, `lepas(P, o)` 233, `pindah(P, o)` 239, `klakson(P, o)` 243, `jalan(P, o, dt)` 244, `tujuan(o)` 255, `matriks(o)` 258, `gambar(dt)` 259, `jejak(o, dt)` 270

**class Buih** (274): `susun(L, S)` 288

## src/pemulih.js

Pemulih Kota: isi kapsul yang bukan senjata. Yang membawanya bisa membangunkan lagi semua yang roboh, sekali pakai, dan terlihat di layar semua pemain. (61 baris, 7 KB)

- `BANGKIT` 11

**class Pemulih** (13): `dapat(k, id)` 17, `pegang(k)` 20, `balik(k, id)` 22, `pakai()` 24, `pulih(id, x, z)` 28, `tulis(q, t)` 34, `bangkit(dt)` 35, `gambar(id, tipe, p, badan)` 52, `update(dt)` 55, `usai()` 58, `bersih()` 59

## src/penampil.js

Grup penampil konser: tujuh orang karangan sendiri beserta tariannya. Pose dihitung dari ketukan lagu, jadi selalu serempak dan bisa dimulai dari bagian mana pun. (162 baris, 25 KB)

- `ANGGOTA` 12, `NP` 21, `tapak()` 27 (dalam), `TARI` 69, `ambil()` 73 (dalam), `pasangPose()` 79 (dalam), `ACARA` 95, `BIRAMA` 112, `bagian` 114, `lintas()` 116 (dalam), `letak()` 123 (dalam)

**class Penampil** (132): `update(dt, b, C, mulut)` 144, `titik(i, j, o)` 160

## src/pencakar.js

Pencakar langit Jakarta Pusat dan Selatan: SCBD, Sudirman, Thamrin, Kuningan, Blok M. (157 baris, 32 KB)

- `K` 7, `tirai()` 16 (dalam), `atap()` 21 (dalam), `pintu()` 29 (dalam), `lobi()` 34 (dalam), `cincin()` 39 (dalam), `gedung()` 42, `mahkota()` 61 (dalam), `hunian()` 76, `ragam()` 146 (dalam), `pencakar()` 152

## src/people.js

Warga: jalan di trotoar, merekam pakai ponsel, panik dan lari, terpental lalu bangun lagi. Tidak ada korban. (71 baris, 18 KB)

- `pengendaraMotor()` 70

**class Warga** (11): `ok(e)` 28, `add(o)` 29, `spawn(P, first)` 30, `kaget(p, r)` 36, `tenang()` 37, `eject(c, n, toss)` 39, `pental(c, dx, dz, v)` 41, `toss(c, dx, dz, v)` 42, `path(c, o)` 43, `rejoin(c)` 44, `hit(p, r, k = 1)` 45, `isi(G, c, dy)` 46, `update(dt, P, spd)` 47

## src/perabot.js

Perabot dan alat menyusun isi gedung. Semua bentuk dari kotak, kotak empuk, dan tabung berwarna; motifnya (kayu, ubin, barang di rak) digambar shader di ruang.js. (117 baris, 32 KB)

- `M` 4, `W` 7, `acakR` 8

**class Isi** (10): `di(x, z, a, f)` 17, `xz(x, z)` 18, `sudut` 19, `titik3(x, y, z, nx, ny, nz, C, e, m)` 20, `muka(q, n, C, m, e)` 21, `kotak(x0, x1, y0, y1, z0, z1, C, m = 0, e = 0)` 22, `empuk(x0, x1, y0, y1, z0, z1, r, C, m = 0)` 26, `tabung(x, z, y0, y1, r0, r1, C, m = 0, n = 14, e = 0)` 30, `bola(x, y, z, r, C, m = 0, ky = 1, e = 0, n = 10)` 31, `bidang(a, u, v, n, C, m)` 33, `lembar(x0, x1, y0, y1, z, C, m, e = 0)` 35, `tahan(x0, x1, z0, z1, h = 1)` 37, `org(p, x, z, a = 0, k = .7, y = 0)` 38, `guna(j, n, x, z, o = {})` 40, `tulis(s, x, y, z, w, h, o = {})` 41, `lp(x, y, z, k = 1)` 42, `ruangan(L, D, T, o)` 46, `jendela(sisi, a, b, y0, y1, n = 1, bk = [.62, .61, .58], tirai = null)` 53, `pintuKeluar(x = 0, lb = 1.6, c = W.kayu, kaca = false, n = 'Keluar')` 58, `lampuPlafon(x, z, l = .6, d = .6, k = 1, C = [1, .97, .90])` 65, `lampuGantung(x, z, y, k = 1, C = W.kayuTua)` 66, `kristal(x, z, y, r = .9, k = 2)` 67, `kipas(x, z)` 68, `meja(l, d, h, C = W.kayu, m = M.kayu, kaki = C)` 71, `mejaBulat(r, h, C = W.kayuMuda, m = M.kayu)` 72, `kursi(C = W.kayu, dud = null, orang = 0, P = ['duduk', 'dudukW'])` 73, `bangkuPlastik(C = W.biru, orang = 0)` 74, `kursiKantor(C = W.abuTua, orang = 0)` 75, `sofa(n = 3, C = W.abu, orang = 0)` 76, `bangku(l, C = W.kayu, sandar = true, orang = 0)` 77, `kursiTunggu(n, C = W.biru, orang = 0)` 78, `rak(l, h = 1.7, C = [.62, .62, .60], dua = true)` 80, `rakBuku(l, h = 2.1, C = W.kayu)` 81, `lemari(l, h = 2.0, C = W.kayu, d = .52)` 82, `kulkas(C = W.baja)` 83, `kulkasMinum(n = 1)` 84, `konter(l, C = W.kayu, d = .62, h = 1.02, atas = W.batu)` 85, `kasir()` 86, `tv(l = 1.3)` 87, `televisi(l, y)` 88, `tanaman(h = 1.3)` 89, `karpetL(l, d, C = W.merah, m = M.kain)` 90, `lukisan(l, h, y)` 91, `jam(y = 2.1)` 92, `kasur(l = 1.6, C = W.biru, guna = true)` 93, `nakas()` 94, `dapur(l)` 95, `kloset()` 96, `wastafel()` 97, `etalase(l, h = 1.25)` 98, `mejaKerja(orang = .6, C = W.kayuMuda)` 99, `sekat(l, h = 1.3, C = [.30, .38, .42])` 100, `dindingDalam(l, h, C = W.putih, m = M.cat, t = .06)` 101, `dindingKaca(l, h)` 102, `lift(n = 'Naik lift')` 103, `eskalator(n = 'Naik eskalator', T = 4.2)` 104, `resepsionis(l, nama, C = W.kayu, orang = .95)` 105, `gerbang(n = 3)` 106, `tiang(r, h, C = W.putih, m = M.marmer)` 107, `tiangKotak(r, h, C = W.putih, m = M.marmer)` 108, `ranjang(orang = .7)` 109, `tirai(l, h = 2.2, C = [.32, .52, .56])` 110, `tangga(T = 2.9, n = 'Naik tangga')` 112, `papanTulis(l)` 113, `peti(l, h, d, C = [.44, .30, .16])` 114, `rakGudang(l, h = 4.6)` 115

## src/pesawat.js

Bentuk pesawat: jet penumpang, pesawat baling-baling, pesawat kecil, dan helikopter. Rancangan sendiri, tanpa merek dan tanpa nama maskapai. (95 baris, 21 KB)

- `jet()` 6 (dalam), `baling()` 27 (dalam), `kecil()` 41 (dalam), `heli()` 53 (dalam), `penarik()` 66 (dalam), `BESAR` 73, `jumbo()` 74 (dalam), `angkut()` 76 (dalam), `PESAWAT` 87

## src/petarel.js

Dibuat oleh tools/rel.js, jangan diubah dengan tangan. Jalur kereta, stasiun, dan bangunan peta yang disingkirkan dari rel. Rel: (c) OpenStreetMap contributors (ODbL). (69 baris, 72 KB)

- `LIN` 4, `STASIUN` 15, `PALANG` 66, `BUANG_REL` 68

## src/pindah.js

Efek teleport khas tiap karakter: lingkaran di tanah, gerbang, dan tiang cahaya yang membawa badan pergi lalu mengembalikannya di tempat tujuan. Pemain lain yang berpindah tempat juga tampak begini. (85 baris, 14 KB)

- `LAMA` 9, `KHAS` 11

**class Pindah** (43): `buat()` 47, `sibuk` 49, `bisa` 50, `mulai(lanjut)` 51, `sampai(jemputan)` 53, `orang(tipe, a, b, yaw)` 55, `taruh(tipe, p, yaw, fase, t = 0)` 56, `bunyi(x, i)` 57, `simpan(x)` 58, `akhiri()` 59, `gambar(x, u, dt)` 61, `badan(x, e)` 71, `update(dt)` 76

## src/player.js

Kendali pemain: gerak bebas darat, udara, dan laut; serangan; kamera. (328 baris, 61 KB)

- `SPEC` 26, `TOMBOL` 42, `WARGA` 44, `URUT` 45, `AKSI` 47

**class Player** (70): `m` 75, `sp` 76, `back` 77, `manusia` 78, `sakti` 80, `bebas(x, z)` 82, `lensa()` 84, `ruang(x, z, yaw, pit, atas = 0)` 86, `pijak(x, z, yaw)` 92, `menata(dt)` 100, `warp(x, z, yaw, kam)` 104, `lepas()` 106, `dekat()` 107, `ubah()` 109, `naik()` 111, `swap(t)` 113, `tint()` 125, `aimRay()` 126, `target(max = 900)` 127, `kuasa(k)` 129, `hit(p, r, k, dir, o)` 131, `can(n, cd, en = 0)` 134, `melee(ketuk = false)` 135, `retak(q, r)` 160, `strike(p, r, k, f)` 161, `later(t, f)` 162, `cannon(i)` 163, `fire(p, v, o)` 164, `shoot()` 165, `special()` 170, `beam()` 174, `terkunci(dt)` 178, `update(dt, look)` 179, `senggol(h, q, S, into, spd)` 235, `tabrak(S, spd)` 244, `dobrak(h, v, spd)` 259, `sayap(S, dt)` 264, `injak(S, dt, spd, g2)` 269, `fly()` 274, `suar(dt)` 276, `toggleFly()` 286, `embus(m)` 288, `tiup()` 290, `step(L, spd)` 291, `trails(m)` 292, `doBeam(dt, m)` 313, `camera(dt, spd)` 314

## src/pusaka.js

Bentuk senjata kiriman langit. Lima untuk robot (melayang di samping bahu) dan lima untuk orang (dipegang). Rancangan sendiri: keramik putih, cincin tembaga dan kuningan seperti gamelan, inti yang menyala. (85 baris, 13 KB)

- `karabin()` 11 (dalam), `busur()` 16 (dalam), `tembus()` 22 (dalam), `kunang()` 26 (dalam), `nova()` 30 (dalam), `surya()` 40 (dalam), `tawon()` 46 (dalam), `belah()` 51 (dalam), `kilat()` 56 (dalam), `meteor()` 61 (dalam), `pulih()` 68 (dalam), `UKUR_LANGIT` 78, `alas()` 84

## src/ragam.js

Daftar ragam kendaraan jalan raya: ukuran, peluang muncul, warna, dan sifat kemudinya. Rancangan umum tanpa merek. (26 baris, 3 KB)

- `RAGAM` 6, `acak()` 25

## src/rakit.js

Dasar mecha modular dari dokumen spesifikasi: perakit geometri, material berpalet, dan sistem lepas-pasang set (0–0,8 lepas, 0,8–2,1 pasang, 2,1–2,5 kunci). (85 baris, 17 KB)

- `A` 8, `face` 38, `poly` 39, `matPalet()` 44, `easeOutBack` 53

**class Bag** (9): `add(g, mat, M, ex = 0)` 11, `prof(mat, a, dir, pts, n = 16, sx = 1, ex = 0, roll = 0)` 15, `cyl(mat, a, b, r0, r1 = r0, n = 16, c = .04, sx = 1, ex = 0)` 20, `ball(mat, c, r, n = 18)` 21, `ring(mat, c, dir, R, r, n = 28, k = 8, ex = 0, sq = 1)` 22, `hose(mat, pts, r, n = 26, k = 8)` 23, `bolt(c, dir, r = .07)` 24, `piston(a, b, r = .13, k = .56)` 25, `loft(mat, S, n = 16, e = .72, ex = 0)` 27, `panel(mat, P, d, M, o = {})` 29, `geo()` 35

**class Modular** (54): `mesh(node, part, f, o, s = 1, mat = this.mat)` 60, `cariMata(g)` 62, `node(p, at, from, name)` 63, `tris` 64, `color(i, c)` 65, `set(k, v)` 66, `useSet(n)` 67, `start(name, dur, o = {})` 68, `foot(L, p, duty, amp, lift, s)` 69, `ada(q)` 70, `build()` 71, `swap(dt)` 73, `look1(part)` 79, `lihat(s)` 80

## src/ramai.js

Kerumunan: puluhan ribu orang yang bersorak, merekam, antre, atau berjalan. Yang dekat memakai badan 3D, yang jauh memakai gambar orang yang sama dari segala arah. (156 baris, 26 KB)

- `GAYA` 11, `rupaAcak` 14, `uR` 18, `sorak()` 25 (dalam), `POLA` 85, `tongkat()` 105 (dalam)

**class Ramai** (112): `pesan()` 122, `isi(g, n)` 126, `buatDekat(L, n)` 127, `panggang()` 129, `tambah(L, o = {})` 137, `buang()` 142, `update(dt, lihat)` 144

## src/retak.js

Tanah pecah tiga dimensi: lubang retak berdinding (sinar pandang ditelusuri ke bawah permukaan) dan lempeng aspal yang terangkat. (120 baris, 13 KB)

- `polaRetak()` 44, `jejakBahan` 51, `bentukLempeng()` 98, `lempengBahan` 110

## src/rinci.js

Bagian 3D di dinding dan atap sekitar kamera: bingkai dan topi jendela, balkon, pagar, tenda, papan nama, AC, lis lantai, tangki air, bubungan. (292 baris, 44 KB)

- `bentuk()` 38 (dalam)

**class Bentuk** (17): `sisi(P, N, g = 0)` 19, `kotak(X0, X1, Y0, Y1, Z0, Z1, s = 'dbrlaw', g = 0)` 21, `batang(A, B, s, r, m = 3, g = 0)` 27, `putar(L, m, tutup)` 32

**class Kolam** (110): `besar(n)` 112, `ambil()` 116, `lepas(i)` 117, `kirim()` 118

**class Rinci** (130): `tulis(b, x, y, z, yaw, w, h, d, kd, warna, hu = 0, q3 = 0, zo = 0, miring = 0)` 136, `pada(b, D, u, v, w, h, d, kd, warna, hu, q3, zo, miring)` 141, `balok(a, b, w, h, kd, warna)` 143, `dinding(D, st, k)` 146, `jendela(D, u, v, hx, hy, topi, wr, w2, alum = 0)` 153, `ac(D, u, v, a)` 154, `ruko(D, k, kb, ada, petak, lantai, batas)` 155, `hunian(D, k, kb, ada, petak, lantai)` 165, `susun(D, k, kb, petak, lantai)` 176, `kantor(D, k, kb, petak, lantai, batas)` 187, `kaca(D, k, kb, ada, lantai, batas)` 192, `dinas(D, k, kb, petak, lantai, batas)` 196, `mal(D, k, kb, ada, batas)` 200, `atap(q, y, s, k)` 207, `toren(x, y, z, yaw, a, kaki, kl)` 221, `antena(x, y, z, yaw, h)` 225, `jemuran(x, y, z, yaw, s)` 226, `buntu(x, z, y)` 229, `panel(s, i, k)` 230, `lis(st, s)` 238, `rumah(T, i, k)` 239, `daftar()` 261, `pindai(c, R)` 265, `buang(q)` 275, `buat([, s, j, k])` 276, `segarkan(s)` 281, `update(dt, P, lihat)` 284

## src/roda2.js

Sepeda motor: bebek, matic, sport, dan trail. Rancangan umum, bukan merek tertentu. Letak jok, setang, dan pijakan sama supaya satu pose duduk pas di semuanya. Ditulis dengan +x di kanan, lalu dicerminkan karena di gim ini kiri kendaraan ada di +x. (65 baris, 17 KB)

- `roda()` 6 (dalam), `setang()` 15 (dalam), `bebek()` 21 (dalam), `matic()` 34 (dalam), `sport()` 45 (dalam), `trail()` 56 (dalam), `motorBaru` 64

## src/ruang.js

Isi gedung: warga bisa masuk ke hampir semua bangunan, berjalan di dalamnya, naik lift sampai atap, duduk, lalu keluar lagi. (174 baris, 34 KB)

- `TINGGI` 9

**class Ruang** (51): `dekatPintu(p)` 59, `benih(id)` 66, `cari(P)` 67, `naik(P, k)` 71, `masuk(b, isi)` 72, `pindah(ke)` 77, `siap()` 78, `hangatkan()` 85, `lantai(i, awal)` 87, `cahaya(I)` 94, `denah(I)` 101, `tulisan(I)` 107, `tutup()` 113, `kota3(x, y, z, o = this.v)` 116, `taruh()` 117, `keluar(di)` 119, `lepas()` 122, `atap()` 123, `jalan(dt)` 128, `dorong(r)` 139, `sasaran()` 141, `tombol()` 144, `bangun()` 149, `papan()` 151, `daftar()` 152, `pilih(i)` 153, `ganti()` 154, `isiDi(x, y, z)` 156, `kamera(dt)` 157, `gambarWarga()` 163, `tamu()` 165, `lepasTamu()` 166, `gambar(dt, nyata)` 168

## src/rumput.js

Rumput tiga dimensi. Bidang rumput digambar dari atas ke satu peta kecil (tanah, taman, jalan, lantai gedung, jejak), lalu helaian ditanam di shader menurut peta itu. (140 baris, 21 KB)

- `LAHAN` 9, `PETA` 23, `petak()` 30 (dalam)

**class Rumput** (81): `titipan()` 105, `bekasi(x, z, a, l, p, k = 1, rebah = 0)` 107, `jejak(x, z, s, a, ty)` 109, `bersih()` 110, `tulis(A)` 111, `gambar(penuh)` 113, `ada(x, z, s)` 126, `update(dt, P, lihat)` 127

## src/rupa.js

Lembar tulisan papan nama toko: 28 papan mendatar dan 16 papan tegak, nama umum tanpa merek. Merah = tulisan, hijau = hiasan; warnanya dipilih di papan() pada cityshader.js. (48 baris, 8 KB)

- `lambang()` 19 (dalam), `lembarPapan()` 36

## src/satwa.js

Hewan: kucing, ayam, kambing, rusa, kuda delman, merpati, kuntul, kupu-kupu, lumba-lumba, ikan, penyu, dan penghuni Kebun Binatang Ragunan. (161 baris, 42 KB)

- `RAGUNAN` 8, `berkaki4()` 26 (dalam), `burung()` 41 (dalam), `kupu()` 46 (dalam), `ikanan()` 47 (dalam), `penyu()` 48 (dalam), `JENIS_SATWA` 51

**class Bentuk** (13): `selongsong(P, sg, warna, bg, pv = [0, 0, 0])` 16, `bola(x, y, z, r, warna, bg, pv, ky = 1, kz = 1, n = 6)` 20, `lembar(Q, warna, bg, pv)` 22, `geo(kasar)` 23

**class Satwa** (86): `jala(j)` 91, `hewan(j, x, z, b, r = 7, y = 0)` 97, `petak(i, j)` 98, `tanah(x, z)` 106, `atur(p)` 107, `pagar(p0)` 112, `dorong(p, r, bump)` 116, `kaget(p, r)` 119, `lari(h, dx, dz, jauh)` 120, `gerak(h, dt, P, man, laju)` 121, `cari(P)` 133, `naik(P, k)` 134, `lintas(dt, p)` 138, `isi(j, x, y, z, a, k, ph, g, gz, b, pt = 0)` 145, `update(dt)` 146, `delman()` 152, `buatDelman()` 155

## src/sea.js

Laut: permukaan berombak, buih pantai, terumbu, dan ikan. Kapalnya di pelayaran.js. (49 baris, 10 KB)

**class Sea** (6): `life()` 28, `dorong(p, r, y0, y1)` 40, `hitShips(p, r, k)` 41, `update(dt, cam, P, spd, inSea)` 42

## src/seberang.js

Jakarta di seberang: kota dari Bumi satunya, menggantung terbalik di atas kota kita dan bisa didatangi. (72 baris, 12 KB)

**class Seberang** (7): `dekat` 22, `atur(H, k, cv, E = 0)` 24, `gambar(r, c)` 27, `lewat()` 38, `naik()` 43, `angkat(dt)` 47, `pulang(diam)` 54, `mati()` 58, `update(dt)` 59

## src/senja.js

Bagian langit yang dipakai bersama oleh kamera dan peta pantulan. (168 baris, 9 KB)

- `AWAN` 3, `KOTA_PANTUL` 26, `PELAPIS` 49, `TEPI` 72, `WARNA` 92, `AIR_JALAN` 141

**class Kinerja** (107): `reset()` 110, `frame(ms, scale)` 112

## src/senjata.js

Senjata warga: senapan, senapan laser, basoka, dan pedang. Cara memegang, membidik, menembak, dan akibatnya. (283 baris, 48 KB)

- `TANGAN` 16, `NAMA` 17, `sampel()` 31 (dalam)

**class Kilas** (46): `add(a, d, L, v, c)` 54, `update()` 55

**class Persenjataan** (58): `D` 63, `pilihan` 65, `pegang` 67, `bekas` 68, `kilas` 69, `ket` 71, `sisa(k)` 74, `cincin` 76, `renggang` 78, `ganti(k, arah = 1)` 81, `jala(k)` 85, `tombol(k)` 87, `isi(x, y, z)` 96, `sinar(o, d, max, mulai = 0)` 101, `arah(h, o, d)` 115, `titik(p)` 120, `bidikan(sebar, dari, max = 900)` 122, `mula(o, d)` 127, `mulai(dt)` 130, `kaki(want, dx, dz)` 139, `pose(R, o, s, dt)` 145, `kepala(R, q, k, tunduk, geser)` 150, `poseSenapan(R, o, dt, D)` 151, `poseLempar(R, t)` 165, `pasangRoket(t, c)` 170, `poseBilah(R, o, dt)` 171, `tembak(dt)` 181, `isiUlang()` 188, `hentak(k, putaran)` 189, `letus()` 190, `tumbuk(h, d)` 196, `warnaTanah(p)` 201, `bunga(p, n, k, w = [1, .74, .36])` 202, `lukaMobil(c, p, n, k)` 204, `gentar(p, r)` 209, `sorot(dt, siap)` 212, `sinarPenuh()` 219, `garis(a, b, L, k)` 221, `luncur(pelacak)` 228, `sasaran()` 236, `lemparGranat()` 237, `lepasGranat()` 238, `meledak(p, r, k, d)` 241, `jurus(n)` 244, `ayun(dt)` 247, `sayat(s, A, B)` 254, `belahTanah(f)` 259, `selongsong(p, v)` 262, `update(dt)` 264, `gerakRoket(r, dt)` 270, `gerakGranat(g, dt)` 275, `hapus(p, r, tegak)` 280, `bersih()` 281

## src/sepur.js

Kereta yang berjalan: KRL, MRT, dan LRT di rel aslinya menurut jadwal dari jam, jadi semua pemain melihat kereta yang sama di tempat yang sama. (122 baris, 25 KB)

- `LAJU` 12, `WARNA_LIN` 17, `palang()` 121 (dalam)

**class Lintasan** (24): `di(s, o)` 26, `dekat(x, z)` 28

**class Sepur** (34): `siapkan(l)` 41, `jam` 50, `depan(g, t)` 52, `update(dt)` 55, `dekatKe(q, c)` 61, `jaga(q, dt)` 63, `gambar(q, cam)` 68, `bersih()` 77, `jarak(e, p)` 82, `di(x, y, z)` 83, `kena(p, r, k = 1)` 84, `dorong(p, r, y0, y1)` 85, `pintu(dt, cam)` 88, `tahan(c, fx, fz, la, go)` 96, `kawat()` 99, `dekat(cam)` 107, `papanNama()` 114

## src/shared.js

Uniform bersama + potongan GLSL yang dipakai semua material (kabut, bayangan jauh, noise). (251 baris, 30 KB)

- `U` 11, `SEA` 40, `NOISE` 42, `GALAKSI` 50, `UNI` 74, `SKYF` 87, `KABUT` 92, `FOG` 104, `LANGIT_R` 136, `std()` 193, `depthOf()` 214, `hb` 224, `clamp` 225, `lerp` 225, `damp` 225, `sstep` 226, `angd` 227, `rnd` 228, `id` 229, `jarakT` 229, `makeNoise()` 232

## src/sorot.js

Cahaya panggung: berkas lampu kepala putar, laser, lampu langit, konfeti, dan kembang api. Semuanya ditambahkan ke gambar tanpa mengubah kedalaman; gerak konfeti dan kembang api dihitung di shader dari waktu mulainya. (101 baris, 11 KB)

- `TAMBAH` 6

**class Berkas** (9): `mulai()` 23, `isi(ox, oy, oz, dx, dy, dz, L, r0, s, w, k)` 25, `selesai()` 26

**class Konfeti** (30): `tembak()` 38, `update(dt)` 39

**class KembangApi** (43): `tembak(x, y, z, w, R = 55, tunda = 0)` 50, `update()` 51

**class KipasAtap** (55): `update(detik, aktif)` 96

## src/stadion.js

Stadion Utama GBK: tribun berundak yang bisa dinaiki, lorong dari gerbang ke lapangan, selasar bertiang, dan atap temu gelang. Juga panggung konser serta letak tiap kursi untuk penontonnya (dipakai konser.js). (181 baris, 20 KB)

- `GBK` 7, `BARIS` 9, `NB` 12, `LORONG` 14, `diLorong` 17, `TANGGA` 19, `UNDAK` 25, `di()` 27, `lantai()` 31, `isi()` 32, `dorong()` 34, `sisa()` 44 (dalam), `pita()` 48 (dalam), `gelora()` 51, `PANGGUNG` 103, `JALUR` 109, `dekatJalur()` 115 (dalam), `rangka()` 125, `panggung()` 135, `tengah()` 155, `kursi()` 170, `bolehBerdiri()` 176

## src/stasiun.js

Stasiun KRL, MRT, dan LRT: peron di kedua sisi rel, atap, tiang, lampu, tangga, dan bangunan di bawah atau di sampingnya. Letaknya dari petarel.js. Bentuk tafsir sendiri menurut ciri umum tiap lin. (48 baris, 11 KB)

- `PERON` 5, `pasangStasiun()` 10, `tangga()` 45 (dalam), `mulutTerowongan` 47

## src/suluhan.js

SULUHAN: kesatria suar bersayap bilah. Rancangan asli untuk game ini: kepala Garuda berjambul dan bersumping, dada berlensa mercusuar, sepuluh bilah sayap yang menguncup di darat, senapan suar, dan tameng gunungan. (219 baris, 45 KB)

- `PALET` 8, `SET_SULUHAN` 15, `PART_SULUHAN` 16, `panggul()` 28, `badan()` 33, `kepala()` 52, `bahu()` 71, `lenganAtas()` 77, `lenganBawah()` 78, `paha()` 85, `betis()` 89, `telapak()` 99, `rokDepan()` 107, `rokSisi()` 108, `rokBelakang()` 109, `punggung()` 111, `lensa()` 117, `bilah()` 119, `gagang()` 124, `senapan()` 126, `tameng()` 135, `meriam()` 140, `perisai()` 141, `SKALA` 157

**class Suluhan extends Ubah** (161): `repaint()` 166, `make()` 167, `kit(set)` 183, `laras(i)` 188, `ujung(i)` 189, `pose(dt, s)` 190, `gerak(dt, s)` 199

## src/surya.js

Bola Surya dari model asli. Tekstur acak dibuat sekali untuk plasma dan korona. (127 baris, 5 KB)

- `buatSurya()` 4, `pitaTornado()` 101

## src/tank.js

NAWASENA berwujud tank: rantai yang bisa memutar badan di tempat, melindas rumah dan kendaraan, kubah yang mengikuti bidikan, dan empat senjatanya. Bentuknya di nawasena.js, kameranya di kendara.js. (48 baris, 10 KB)

- `TANK` 8, `tank()` 10, `tahan()` 33 (dalam), `senjataTank()` 36

## src/tepian.js

Tanah yang cekung dan menonjol: dinding sungai dan kolam, bibir beton, jembatan datar, dermaga, pondasi bangunan di atas air, dan batu tepi jalan (kanstin). (142 baris, 22 KB)

- `AIR` 6, `JB` 8, `airDi()` 21, `potong()` 44 (dalam), `samping()` 47 (dalam), `tepian()` 53

**class Kisi** (11): `taruh(i, x0, z0, x1, z1)` 13, `di(x, z)` 14, `rapat()` 15

**class Bidang** (29): `titik(x, y, z, a, b, c, u, v, j)` 31, `segi(a, b, c, d, fx, fy, fz, j, u0, u1, v0, v1, I = this.i)` 33, `balok(A, B, n, w0, w1, y0, y1, j, u0, u1, s = 'lda', I = this.i)` 38

## src/tetikus.js

Mouse di laptop: selama bermain ia disembunyikan dan gerakannya memutar pandangan. Klik layar menyembunyikannya, Esc memunculkannya. (26 baris, 3 KB)

**class Tetikus** (4): `terkunci` 10, `main` 12, `buntu` 14, `sembunyikan()` 16, `tolak()` 17, `gerak(e)` 19, `kenalkan()` 21, `update(dt)` 22

## src/topeng.js

Tiga kepala GATOT, rancangan asli bergaya satria wayang: alis menukik, mata sipit, kumis baja, sumping, dan mahkota. (58 baris, 10 KB)

- `muka()` 8 (dalam), `kepalaGatot()` 38

## src/traffic.js

Lalu lintas otonom mengikuti jaringan jalan asli. Penumpang turun dan lari saat robot mendekat; kendaraannya bisa terpental lalu jadi rongsokan. (122 baris, 33 KB)

- `kendaraan` 14

**class Traffic** (20): `sorot(n)` 50, `bayang(n)` 56, `tile(k, T)` 57, `drop(k)` 58, `at(e, s, o)` 59, `samping(c)` 61, `petak()` 63, `taruh(c)` 65, `sekitar(x, z, r, f)` 66, `kumpul(x, z, r, L)` 68, `tumpuk(a, b, m = 0, h)` 70, `pilih(c)` 72, `penuh(c)` 74, `jaga(c, go)` 76, `tendang(p, r, v)` 86, `spawn(P, first)` 87, `bersih()` 91, `hit(p, r, k = 1)` 93, `update(dt, P, D)` 94

## src/tubuh.js

Tubuh manusia: bentuk beranatomi, pakaian berlipat, tangan berjari, tulang, dan gerak jalan/lari/duduk/renang. (341 baris, 70 KB)

- `NT` 13, `SD` 14, `genggam()` 38, `kepalan` 42, `gaya()` 49, `panjangDaur` 80, `baju()` 132 (dalam), `tangan()` 161 (dalam), `ruas()` 173 (dalam), `celana()` 181 (dalam), `sepatu()` 193 (dalam), `kainBawah()` 211 (dalam), `kakiRok()` 212 (dalam), `ransel()` 214 (dalam), `tali()` 222 (dalam), `tas()` 227 (dalam), `kacamata()` 236 (dalam), `leher()` 244 (dalam), `kepalaKecil()` 246 (dalam), `orang()` 253, `selimut()` 258 (dalam), `longgar()` 277 (dalam), `jarang()` 289, `jala` 295, `NF` 296, `WARGA2_VP` 301, `TULANG_VP` 324, `patung()` 329, `pengendara()` 335

**class Rangka** (16): `nol()` 18, `put(j, x, y = 0, z = 0)` 20, `hitung(a = 0, b = NT)` 21, `raih(kiri, t, h, k)` 24, `selesai(o = this.larik, at = 0)` 29

**class Lipatan** (83): `acak()` 85, `tambah(a0, y0, a1, y1, w, h, l = 0)` 87, `nilai(a, y)` 88

**class Badan** (90): `nv` 92, `kisi(bahan, nu, nv, f, bobot, { tutup = 1, s = 1, balik = 0, mirip = null } = {})` 94, `bobot(B)` 100, `tempel(m, bobot, bahan)` 102, `teduh(k0 = 0, k1 = 0)` 104, `larik()` 111

## src/ubah.js

Dasar robot yang bisa berubah bentuk: rangka humanoid, pose, dan "keping" (pelat bodi kendaraan) yang menjadi zirah saat berwujud robot. (139 baris, 34 KB)

- `sp` 13, `deret` 14, `lembar()` 16, `kurva` 25, `g` 25, `kubah` 27, `pelat()` 30, `cangkang()` 35, `bilah()` 40, `tanduk()` 46, `kotak` 47, `bas` 49, `RELIEF` 51, `anggota()` 56, `semburan()` 138

**class Ubah extends Modular** (74): `mesh(...a)` 77, `node(p, at, from, n)` 78, `rangkaBadan(D)` 80, `keping(n, part, f, c, b, p, q, o = {})` 86, `pasang(n, part, f, c, b, p, q, o = {})` 91, `ik(o, P, x, y)` 92, `beres` 93, `update(dt, s)` 94, `pose(dt, s)` 99, `lipat(k)` 121, `sikap(a)` 126, `tata(dt, s)` 127, `kit(set)` 135

## src/udara.js

Lalu lintas udara: pesawat yang parkir, meluncur, lepas landas, melintasi kota, lalu mendarat sendiri di Halim, serta helikopter antar-landasan. (252 baris, 51 KB)

**class Udara** (32): `susun()` 39, `taruhParkir(o)` 52, `diUdara(o, J, i, x, z, tuju)` 53, `dunia(o, x, z)` 55, `setempat(o, x, z)` 56, `sibuk(o, mendarat)` 60, `depan(o)` 64, `update(dt)` 67, `gelombang()` 71, `susuri(o, dt)` 73, `s_parkir(o, dt)` 77, `berangkat(o)` 81, `s_dorong(o, dt)` 86, `s_taksi(o, dt)` 87, `s_lepas(o, dt)` 89, `s_naik(o, dt)` 92, `s_jelajah(o, dt)` 94, `jarakP(o)` 97, `s_lewat(o)` 99, `melayang(o, dt, yaw, y, v, vyT)` 101, `s_final(o, dt)` 105, `sentuh(o, k = 1)` 111, `s_gulir(o, dt)` 112, `tertinggi(ax, az, bx = ax, bz = az, r = 80)` 119, `s_diam(o, dt)` 120, `keLandasan(o, p)` 124, `s_lintas(o, dt)` 125, `gerakHeli(o, dt, vx, vz, vy, w, A = 3.4)` 132, `jarak(o, p)` 138, `di(x, y, z)` 140, `kena(p, r, k = 1)` 142, `rontok(o)` 144, `s_jatuh(o, dt)` 145, `hancur(o)` 147, `s_rongsok(o, dt)` 152, `pulang(o)` 154, `pilot(o)` 156, `terjun(dt)` 157, `tarik(dt)` 164, `gambar()` 172, `lampuLandas(cam, nt)` 186, `bersih()` 190, `dorong(p, r, y0, y1)` 192, `cari(P)` 198, `naik(P, o)` 199, `minta(P, o)` 202, `lepas(P, o)` 204, `s_tinggal(o, dt)` 210, `s_pemain()` 211, `s_tenggelam(o, dt)` 213, `pindah(P, o)` 215, `klakson()` 216, `jalan(P, o, dt)` 217, `tujuan(o)` 226, `bentur(o, tinggi = 2)` 228, `pilotSayap(P, o, dt, ix, iy, atas, bst)` 229, `pilotHeli(P, o, dt, ix, iy, atas, bst)` 243, `cebur(P, o)` 250

## src/ui.js

Antarmuka: HUD, minimap, peta besar, hangar, kontrol sentuh, pesan. (301 baris, 73 KB)

- `QRIS` 29, `KET` 38, `MODE` 69

**class UI** (70): `toast(a, b = '', big)` 72, `bind()` 73, `opsi(k, q)` 84, `bilah()` 86, `slot(k)` 87, `char()` 89, `rias(B, m)` 96, `senjata(k)` 111, `profil(t)` 113, `pilih(box)` 114, `dukung()` 117, `masukan()` 128, `ajak()` 165, `ajakan()` 166, `dunia()` 172, `rail(s)` 181, `kual()` 182, `atur1()` 184, `geser(i)` 185, `atur()` 186, `bantu()` 187, `ajar(dt)` 192, `sim()` 199, `simbar()` 204, `kecilkan(v, simpan)` 206, `siapPanel(s)` 208, `seberang()` 213, `simisi()` 214, `akibat()` 215, `fade(tunggu)` 220, `redup()` 222, `waktu()` 224, `jamT()` 228, `tele()` 230, `daftar()` 237, `simpanSini()` 243, `base(city)` 245, `openMap(P)` 246, `drawMap()` 247, `wajik(x, a, b, r, j)` 259, `arrow(x, a, b, yaw, r)` 260, `minimap()` 261, `local(p, R)` 270, `megah()` 272, `street()` 273, `angkasa()` 275, `angk()` 276, `tuju()` 279, `pilihLantai(L, kini)` 281, `ajakNaik()` 283, `update(dt)` 287, `hangar()` 292

## src/videotron.js

Videotron: layar LED besar di dinding gedung ikonik dan di tiang pinggir jalan, memutar iklan dari iklan.js. Semua layar digambar dalam satu panggilan. (94 baris, 13 KB)

- `TITIK` 11, `videotronKota` 32

**class Videotron** (76): `update(dt)` 89

## src/wajah.js

Kepala manusia jarak dekat: tulang wajah, kelopak, bibir, telinga, dan rambut per helai. (175 baris, 34 KB)

- `muka()` 14, `kisi()` 29, `helai()` 35 (dalam), `garis` 42, `HIDUP_VP` 44, `GARIS_GL` 60, `HIJAB` 76, `pita()` 78 (dalam), `kepala()` 80, `rambut()` 94 (dalam), `cangkang()` 155, `janggut()` 166

## src/waluku.js

WALUKU: kapal antarbintang, dinamai dari rasi bajak (Orion) penanda musim tanam di Jawa. Rancangan asli untuk game ini. (138 baris, 26 KB)

- `PALET` 10, `SET_WALUKU` 16, `PART_WALUKU` 17, `badan()` 23, `haluan()` 36, `kokpit()` 41, `sayap()` 44, `lengkung()` 51, `poros()` 55, `mesin()` 56, `sabuk()` 57, `kaki()` 58, `TINGGI` 84, `kapal()` 85, `senjataKapal()` 111, `lepasInti()` 119 (dalam), `majuInti()` 123 (dalam), `bersihKapal()` 131, `kameraKapal()` 133

**class Waluku extends Modular** (60): `useSet(n)` 62, `kit(s)` 63, `make()` 64, `repaint()` 70, `update(dt, s)` 72

## src/worker.js

Web Worker: buka petak peta lalu susun geometri (rumah instanced, panel gedung, jalan, jalan layang, taman, pohon). (242 baris, 44 KB)

- `S` 3, `unpack()` 8, `sekat()` 35, `earclip()` 41, `cap()` 47, `GELANG` 49, `LAPAK` 51, `PETAK` 61, `tinggiPola` 64, `baris()` 66 (dalam), `walls()` 72, `boxAt()` 83, `building()` 85, `deck()` 118 (dalam), `lampuTaman()` 131 (dalam), `simpang()` 154 (dalam), `loadTile()` 172, `muat` 176, `buildTile()` 177, `KOTAK` 228, `petakTanah()` 229, `buildTower()` 234, `buffers` 235

**class Panels** (16): `al(n)` 18, `grow(k, i)` 19, `add(P, N, UV, tri, st, seed, hh, bld)` 21, `quad(a, b, c, d, N, u0, u1, v0, v1, st, seed, hh, bld)` 26, `out()` 27, `kisi()` 29

**class Rib** (100): `v(x, z, t, a, b)` 101, `strip(P, w, t, off = 0, u0 = 0, s0 = 0, s1 = 1e9)` 102, `disc(x, z, r, t)` 103, `tutup(D)` 105, `out(ts)` 107, `sudut(C, L, t)` 115

## src/zoom.js

Halaman tidak pernah membesar: ketuk dua kali, cubit, Ctrl + gulir, dan Ctrl + tambah atau kurang dimatikan. Ctrl + 0 tetap jalan untuk mengembalikan ukuran. (24 baris, 2 KB)

## worker/index.js

Worker kecil di depan game: menerima catatan anonim dari game dan menyajikan dasbor /analytics. (168 baris, 21 KB)

- `olah()` 26 (dalam), `saring()` 113 (dalam), `halaman()` 122 (dalam), `fetch()` 126

**class Catatan extends DurableObject** (30): `satu(s, ...a)` 44, `tambah(h, d, k, n = 1)` 45, `garam(h)` 47, `simpanMasukan({ id, jenis, pesan }, ip)` 52, `totalMain()` 61, `galatDunia(k)` 62, `catat(p, o)` 63, `akun()` 80, `pasang(user, sandi)` 81, `awal()` 83, `masuk(user, sandi, ip)` 85, `sah(k)` 90, `keluar(k)` 91, `ganti(k, lama, baru, ip)` 92, `data(r, halaman = 0)` 94
