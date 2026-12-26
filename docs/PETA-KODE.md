# Peta kode

Dibuat otomatis oleh `node tools/peta-kode.js`; jangan disunting tangan. Angka di belakang nama adalah nomor baris. Banyak baris sangat panjang, jadi buka dengan `sed -n 120p src/city.js | cut -c1-1500` atau cari dengan `grep -o`.

## src/akhir.js

Dua simulasi akhir zaman: tanda-tanda kiamat yang disebut di Al-Qur'an, dan incursion (dua Bumi bertabrakan). (200 baris, 44 KB)

- `LANGIT` 9, `DIDIH` 67, `gunungGeo()` 71 (dalam), `AKHIR` 81, `siapBumi()` 83, `gunungAngkat()` 85, `rekah()` 89, `terangkat()` 94, `pecahan()` 98, `panggung()` 103, `arahLangit()` 104, `sapuDebu()` 106, `pentalSemua()` 107, `acakRuntuh()` 109, `redaAkhir()` 111, `bersihAkhir()` 112, `m_kiamat()` 115, `puncakKiamat()` 121, `u_kiamat()` 125, `gerakGunung()` 146, `m_incursion()` 154, `bumiHancur()` 157, `bertabrakan()` 158, `u_incursion()` 159, `duaKota()` 183, `laporanAkhir()` 194

## src/angkasa.js

Luar angkasa: Tata Surya dengan jarak, arah, dan ukuran sebenarnya pada tanggal hari ini, lalu loncatan mendekati kecepatan cahaya. (190 baris, 38 KB)

- `BENDA` 13, `tata()` 22, `jarakT` 27, `lamaT` 28, `cahayaT` 29, `bintang()` 93 (dalam)

**class Angkasa** (103): `siap()` 106, `putar(k)` 113, `bingkai(v)` 118, `no(k)` 119, `atas(lat, lon, h)` 121, `masuk()` 122, `sumbu(up)` 126, `pindah(ke)` 127, `pulang(diam)` 128, `hadap(v)` 132, `dekat()` 133, `daftar()` 135, `berikut()` 137, `kabar()` 139, `loncat(k)` 147, `turun()` 153, `update(dt)` 154, `nyala(dt)` 174, `kamera(dt, beta, cw)` 177, `isi(dt, beta, cw, jejak, up, bk, alt)` 181

## src/audio.js

Semua suara disintesis langsung (WebAudio): langkah, auman, ledakan, mesin, laut, dan ambien berlaras pelog acak. (91 baris, 21 KB)

**class Sfx** (3): `start()` 5, `mute(v)` 13, `volume(v)` 14, `lim(k, s)` 15, `noise(dur, type, f0, f1, vol, o = {})` 16, `tone(dur, type, f0, f1, vol, o = {})` 17, `att(d)` 18, `play(n, d = 0, k = 1)` 19, `bunyi(n, a)` 22, `sangka(a, T, f0)` 74, `diam()` 83, `roar(a)` 84, `gong(f, v, d, at)` 85, `update(s)` 86

## src/awan.js

Awan volumetrik: awan jamur, kolom letusan, dan corong tornado, dihitung dengan raymarching di atas derau 3D. (81 baris, 11 KB)

- `derau3()` 6, `BEL()` 65

**class Awan** (66): `tempel()` 72

**class Kubah** (76): `mulai(p, v)` 78, `maju(dt)` 79

## src/bayang.js

Bayangan matahari empat lapis: diri pemain, benda bergerak (keduanya tiap frame), kota sekitar, dan kota jauh (keduanya disimpan lalu dipakai ulang). (78 baris, 14 KB)

- `siluet()` 66, `orangBalok()` 74

**class Bayang** (11): `pasang(q)` 21, `jangkau(man)` 27, `tandai(dur = 0)` 29, `letak(L, c, d, R)` 31, `badan(T)` 36, `atur(dt, f, d)` 42, `langit(env)` 52, `gambar()` 54

## src/bencana.js

Simulasi bencana: gempa, tornado, meteor, nuklir, tsunami, letusan gunung, kiamat, dan incursion, lengkap dengan akibatnya pada kota. (338 baris, 84 KB)

- `JENIS` 8

**class Bencana** (22): `aktif` 24, `lapang(D, sudut, ok)` 26, `nanti(t, f)` 30, `mulai(j, i)` 32, `henti()` 37, `tutup()` 38, `tenang()` 40, `pulihkan()` 42, `sapu()` 49, `tile(T)` 50, `catat(t, k, rp)` 51, `petak(T)` 52, `menara()` 59, `retak(m, lv, sv)` 64, `roboh(q, T, t, a)` 65, `batal()` 72, `bakar(x, z, r, lama = 90)` 79, `bakarDekat(n, t = 0)` 80, `busur(R = 420, z0)` 82, `padam(x, z, r, k = 1, d = 0)` 83, `panik(R = 300)` 84, `pantul(k)` 85, `batu(p, v, o = {})` 86, `update(dt)` 88, `jamur(x, z, o)` 112, `kubah(p, v)` 113, `tumbuh(w, dt)` 115, `kolom(w, dt)` 118, `m_nuklir(s, D)` 121, `kilat(s, D)` 128, `sampai(s, D)` 134, `u_nuklir(s, D, dt)` 140, `m_gempa(s, D)` 152, `u_gempa(s, D, dt)` 160, `m_tornado(s, D)` 170, `corong()` 173, `u_tornado(s, D, dt)` 182, `m_meteor(s, D)` 199, `tumbuk(s, D)` 208, `kejut(s, D)` 218, `kawah(s, R)` 226, `u_meteor(s, D, dt)` 231, `pantai(cx, cz)` 240, `jarak(x, z)` 247, `dalam(q)` 248, `muka(x, z)` 250, `m_tsunami(s, D)` 251, `tepi(p)` 260, `laju(s, f)` 261, `airMesh()` 262, `apungan()` 272, `u_tsunami(s, D, dt)` 275, `bawah(c)` 291, `hujanAbu()` 294, `m_gunung(s, D)` 295, `u_gunung(s, D, dt)` 299, `m_fiksi(s, D)` 306, `u_fiksi(s, D, dt)` 312, `laporan()` 325

## src/cakrabayu.js

CAKRABAYU: kesatria merah putih bermahkota Garuda yang berubah menjadi jet tempur siluman. Rancangan asli untuk game ini. (98 baris, 22 KB)

- `PALET` 7, `SET_CAKRABAYU` 13, `PART_CAKRABAYU` 14, `cakra()` 20 (dalam), `rudal` 21, `panggul()` 25, `badan()` 27, `bahu()` 31, `kepala()` 33, `hidung()` 46, `punggung()` 52, `dada()` 55, `intake()` 58, `nasel()` 61, `nosel()` 62, `sayap()` 63, `tegak()` 65, `datar()` 66, `peluncur()` 69, `radar()` 70, `pendorong()` 71, `SKALA` 73

**class Cakrabayu extends Ubah** (74): `repaint()` 81, `make()` 82, `gerak(dt, s)` 93

## src/catat.js

Catatan pemakaian anonim untuk dasbor /analytics: tanpa cookie, tanpa identitas, id acak baru tiap halaman dibuka. (21 baris, 3 KB)

- `pantau()` 3

## src/cetak.js

Perakit geometri kecil. Berkas ini, tubuh.js, dan wajah.js juga dimuat pekerja latar, jadi Three.js diimpor lewat jalur lengkap (tanpa peta impor). (20 baris, 3 KB)

**class Mold** (6): `tube(tag, rings, cx = 0, cz = 0, N = 7)` 8, `cone(tag, a, b, r0, r1, N = 7, g = .5)` 12, `box(tag, x, y, z, w, h, d, tw = 1, tz = 0)` 17, `geo(name, k, inst)` 18

## src/city.js

Kota: memuat petak 2 km bertahap, level detail, tabrakan, kerusakan, gedung tumbang. (387 baris, 67 KB)

**class City** (18): `noWorker()` 27, `job(m, cb)` 28, `local(j)` 29, `done(d, w)` 30, `init(url)` 32, `wb(slot, off, a, b, c, d)` 51, `alloc(n)` 52, `pmesh(P, base, mat, dep, rel = true, relA)` 53, `bayangKaki(m)` 60, `mGround()` 71, `mTrees()` 160, `dist(k, x, z)` 245, `siap(x, z, r, menara)` 247, `stream(x, z, force)` 251, `drop(k, T)` 258, `make(r)` 259, `unitHouse()` 271, `update(dt, cam, P, frame)` 273, `near(x, z, r, f)` 288, `towers(x, z)` 289, `hide(t, v)` 294, `sample(x, z)` 297, `ground(x, z)` 298, `inP(p, x, z)` 299, `polysNear(x, z, r, f)` 301, `sisi(x, z, r, f)` 303, `batal(p, x0, z0, y0, y1)` 305, `penuh(t)` 306, `roof(x, z, y, st = 3)` 307, `solid(x, y, z)` 308, `push(pos, r, y0, y1, st = 2.5)` 310, `ray(o, d, max)` 311, `houses(x, z, r, f)` 312, `bahan(x, z, r)` 314, `kotak(x, z, r, f)` 324, `houseAt(x, z, y, r = 0)` 325, `benda(o, r, py)` 327, `pijak(x, z, y, st = .8)` 335, `tebang(x, z, r, D, y = 0)` 337, `reset()` 345, `semesta(k)` 352, `save(T)` 360, `blast(p, r, k = 1, dir = null, o = {})` 362, `hitPan(m, org, p, r, k, D, polys, only)` 371, `fall(q, T, D, p)` 378

## src/cityshader.js

GLSL kota: gerak panel (lepas, ambruk, tumbang) + fasad prosedural semua jenis bangunan. (257 baris, 40 KB)

- `MOVE` 4, `panelMats()` 249, `houseMats()` 253

## src/detail-macan.js

Tambahan per-bagian mengikuti IK, warna hangar dan animasi urai yang sudah ada. (102 baris, 5 KB)

- `gabung()` 8 (dalam), `detailMacan()` 29

## src/env.js

Renderer, langit, waktu (pagi/siang/senja/malam), hujan, bayangan, dan pasca-proses. (204 baris, 28 KB)

- `QUAL` 9, `jam()` 35, `WAKTU` 36, `TODS` 37

**class Env** (40): `setQ(q)` 53, `sky()` 54, `setTod(n, now)` 91, `setHour(h, now)` 92, `shock(p, r)` 94, `mark(dur)` 96, `update(dt, t, focus, under)` 97, `dirtyEnv(m, w)` 121, `boom(p, k = 1, col)` 122, `post()` 125, `resize()` 178, `pass(m, rt)` 190, `render()` 191

## src/fx.js

Efek: partikel (debu, asap, api, percik, air, gelembung), puing, jejak tanah, gelombang kejut, peluru, laser, jejak bilah. (113 baris, 25 KB)

- `DUST` 13

**class Ring** (7): `push(o)` 9, `flush()` 10, `geo(b)` 11

**class FX** (14): `trail(n = 26)` 49, `upTrail(t, dt)` 50, `add(ty, x, y, z, vx, vy, vz, life, s0, s1, r = 1, g = 1, b = 1, a = 1, delay = 0)` 52, `n(k)` 53, `dust(x, y, z, r, k = 1, col = [.62, .56, .48], delay = 0)` 54, `chunks(x, y, z, n, v, s = 1, delay = 0)` 55, `sparks(x, y, z, n, v, c = [1, .6, .25])` 56, `fire(x, y, z, r, k = 1)` 57, `boom(p, r, k = 1, col)` 59, `lontar(x, y, z, v, w)` 67, `cincin(x, y, z, R, k = 1, col = [.60, .54, .46])` 69, `awan(x, y, z, R, n, o = {})` 71, `uap(p, n, v = 4)` 72, `moncong(p, d, w, c)` 74, `petir(a, b, c = [.6, .5, 1], w = 5)` 76, `jalur(q)` 79, `wave(x, y, z, r, col = [1, .8, .5], T = .7)` 80, `splash(x, z, r, k = 1, y = -1)` 81, `bubbles(x, y, z, n, r)` 82, `bersih()` 84, `lempeng(x, y, z, a, s, m, bahan, t = 0)` 88, `retakan(x, y, z, s, o = {})` 90, `belah(x, z, a, L, o = {})` 95, `shoot(p, d, v, o)` 104, `update(dt, city)` 105

## src/guntur.js

GUNTUR: warga biasa yang disambar petir lalu menjadi ksatria badai. Desain asli: zirah lamelar, jamang dan sumping wayang, kain parang, jubah mega mendung, palu berpamor. (83 baris, 19 KB)

- `SLOT_GUNTUR` 8, `SET_GUNTUR` 9, `zirah()` 16 (dalam), `godam()` 48 (dalam), `halilintar()` 57 (dalam), `muncul()` 58 (dalam), `aksi()` 59 (dalam), `badai()` 67, `lemparan()` 71 (dalam), `tiap()` 77 (dalam)

**class Guntur extends Pahlawan** (82): -

## src/hiasan.js

Hiasan kota yang bukan panel gedung: air mancur bundaran, papan nama, dan lampu sorot langit malam. (94 baris, 12 KB)

- `airMancur()` 7 (dalam)

**class Hiasan** (70): `papan()` 74, `sorot()` 84, `update(cam)` 89

## src/hidup.js

Tanda hidup semua karakter: kedip, lirikan, menoleh sendiri, napas yang makin berat saat lelah, dan badan yang lentur. (67 baris, 8 KB)

- `rasa()` 42, `garisMata()` 48, `WATAK` 53, `hidupi()` 60

**class Nyawa** (4): `kedip(n = 1)` 16, `entak(v)` 18, `update(dt, s)` 20

## src/human.js

Karakter manusia seukuran orang asli: badan rinci, ganti baju, jalan, lari, renang, naik motor, dan kamera jarak dekat. (147 baris, 33 KB)

- `SLOT_ORANG` 12, `SET_ORANG` 19, `badan()` 26, `KAIN` 44, `BAHAN` 54, `halangan()` 116, `langkah()` 123, `kamera()` 143 (dalam)

**class Orang** (83): `repaint()` 90, `build()` 91, `bangun()` 93, `siapkan()` 95, `set(k, v)` 96, `useSet(n)` 97, `name` 98, `color(i, c)` 99, `start()` 100, `hidupi(dt, s)` 102, `update(dt, s)` 104

## src/ikon.js

Ikon garis untuk menu dan tombol, digambar sendiri pada kisi 24 x 24. (29 baris, 9 KB)

- `IKA` 25, `ikon` 26, `pasangIkon` 28

## src/jurus.js

Jurus khas tiap robot: bentuk, gerak, suara, dan akibatnya berbeda-beda. (123 baris, 34 KB)

- `ambil()` 41 (dalam), `majuJurus()` 45, `bersihJurus()` 46, `bilah()` 56 (dalam), `tinju()` 62 (dalam), `garis()` 120 (dalam), `jurus()` 122

## src/kalageni.js

KALAGENI: panglima raksasa bertanduk, terilhami Batara Kala, yang berubah menjadi hypercar. Rancangan asli untuk game ini. (115 baris, 26 KB)

- `PALET` 7, `SET_KALAGENI` 13, `PART_KALAGENI` 14, `panggul()` 21, `badan()` 23, `bahu()` 28, `kepala()` 29, `kap()` 55, `spatborDepan()` 56, `muka()` 61, `pintu()` 64, `spatborBelakang()` 65, `dek()` 67, `kabin()` 68, `buritan()` 71, `sayap()` 74, `lantai()` 75, `roda()` 76, `rem()` 79, `ceruk()` 82 (dalam), `tanduk()` 84, `duri()` 85, `turbin()` 86, `knalpot()` 87, `SKALA` 89

**class Kalageni extends Ubah** (90): `repaint()` 97, `make()` 98, `gerak(dt, s)` 113

## src/karvanth.js

KARVANTH: mecha harimau Sumatra, dibuat prosedural. Set zirah, inti heksagon, dan sistem lepas-pasang mengikuti dokumen spesifikasi pemilik proyek. (178 baris, 46 KB)

- `PALET` 10, `SOCKETS` 16, `SET_KARVANTH` 20, `PART_KARVANTH` 21, `torso()` 43, `leher()` 58, `kepala()` 62, `telinga()` 78, `rahang()` 79, `surai()` 84, `ekor()` 92, `Fleg()` 97, `Fknee()` 98, `Fankle()` 99, `Bleg()` 101, `Bknee()` 102, `Bankle()` 103, `telapak()` 104, `jari()` 105, `lutut()` 109, `jangkar()` 110, `cakar()` 111, `kuku()` 112, `tiang()` 113, `kumparan()` 117, `lambung()` 118, `tangki()` 119, `baling()` 120, `bilahBaling()` 121, `lampu()` 122

**class Karvanth extends Modular** (140): `mesh(...a)` 142, `make()` 143, `kit(set)` 149, `repaint()` 154, `update(dt, s)` 155, `zap()` 175

## src/kawasan.js

Detail kawasan ikonik: Bundaran HI, Dukuh Atas, Blok M, One Belpark, PIK, Kota Tua, dan Kepulauan Seribu. (301 baris, 79 KB)

- `G` 6, `C` 8, `kotak` 11, `bulat` 12, `ccw` 14, `pusat` 15, `geser` 18, `n` 18, `skala` 19, `kit()` 22, `menara()` 47, `podium()` 62, `kanopi` 67, `figur()` 69 (dalam), `atapTimur()` 78 (dalam), `pohonPot` 84, `bus` 140, `LEWAT` 211, `TANAM` 215, `kawasan()` 221, `selat()` 262, `TEMPAT` 268

## src/kendara.js

Wujud kendaraan: terbang sebagai jet, menyetir sebagai hypercar, senjata masing-masing, rudal, dan kameranya. (117 baris, 28 KB)

- `mulai()` 12, `pulang()` 18, `batal()` 20, `letak()` 22, `jatuh()` 24 (dalam), `dentum()` 25 (dalam), `kendara()` 27, `jet()` 33 (dalam), `mobil()` 48 (dalam), `peluru()` 76 (dalam), `luncur()` 78, `misil()` 79, `rudalan()` 86 (dalam), `senjata()` 88, `pukul()` 100, `tembak()` 104, `jejak()` 108, `kamera()` 111 (dalam)

## src/landmarks.js

Bangunan ikonik bentuk khusus: Monas, Tugu Selamat Datang, Stadion Utama GBK, kubah + menara Istiqlal. Disusun dari panel agar ikut bisa runtuh. (31 baris, 6 KB)

- `loft()` 6 (dalam), `specials()` 27

## src/main.js

Raksasa Jakarta: perakitan semua modul dan putaran utama. (112 baris, 29 KB)

**class Game** (21): `boot()` 22, `simpan` 30, `simpanJam()` 31, `pernah(k)` 32, `once(k, s, f)` 33, `hooks()` 34, `events()` 54, `key(k)` 62, `motor()` 65, `pulih()` 67, `press(k, v)` 68, `act(a, v)` 69, `go(s)` 77, `lihat(p)` 78, `travel(x, z, n, yaw)` 79, `save()` 80, `load()` 81, `slotOk(k, q, v)` 82, `tick(dt)` 84, `rainFx(dt)` 95, `perf()` 97

## src/mech.js

Robot: merakit part, bongkar pasang, dan animasi prosedural dengan IK. (158 baris, 30 KB)

- `SLOTS` 12, `SETS` 28, `tandaiMata()` 34 (dalam), `ik2()` 80 (dalam)

**class Bots** (38): `load(url)` 39, `mat(pal, stripe)` 47, `paint(m, p)` 74, `vmat(a, b)` 75

**class Mech** (86): `tiger` 88, `node(p, j, from, sx = 1)` 89, `put(node, name, flip = 1, at, slot = '')` 90, `build(changed)` 91, `jets()` 105, `set(slot, val)` 106, `useSet(n)` 107, `color(i, c)` 108, `start(name, dur, o = {})` 109, `update(dt, s)` 112, `foot(L, p, duty, amp, lift, s)` 122, `aTiger(dt, s, k, a)` 125, `aGatot(dt, s, k, a)` 141

## src/megah.js

Menara-menara Jakarta di seberang: hanya ada di dunia satunya. Semua bentuknya rancangan sendiri. (75 baris, 12 KB)

- `selubung()` 9 (dalam), `gelang()` 16 (dalam), `alas()` 21 (dalam), `pilin()` 29, `ganda()` 34, `cincin()` 40, `teras()` 44, `sayap()` 48, `gerbang()` 53, `kuncup()` 60, `megah()` 72

## src/mobil.js

Badan kendaraan jalan raya: kulit melengkung dari irisan melintang, lengkung roda, kaca, lampu, velg. Rancangan umum, bukan merek tertentu. (103 baris, 19 KB)

- `badan()` 34 (dalam), `mpv()` 51 (dalam), `sedan()` 62 (dalam), `bis()` 72 (dalam), `truk()` 82 (dalam), `bajaj()` 91 (dalam), `mobilBaru` 102

**class Jala** (8): `muka(k, s, ...v)` 11, `dua(k, s, ...v)` 13, `kotak(k, x0, x1, y0, y1, z0, z1, t = 0)` 15, `putar(R, y, z, n, s, a0 = 0)` 17, `roda(x, r, z, w, jari = 5, n = 18)` 19, `lampu(k, x, y, z, r, d, n = 12)` 25, `geo()` 26

## src/padat.js

Benda padat: sel tabrakan yang disusun dari panel yang terlihat (kanopi, podium, tiang, badan robot parkir), jalan layang, dan pilar. (84 baris, 13 KB)

- `selMenara()` 41, `selRobot()` 51, `siapkanDek()` 62, `Dek` 67, `petak()` 68, `dekat()` 70, `dek()` 72, `dekPutus()` 74, `dekPush()` 76, `pagar()` 78, `pilar()` 80, `putus()` 82

**class Sel** (10): `titik(x, y, z, datar)` 12, `segitiga(ax, ay, az, bx, by, bz, cx, cy, cz, f, y1 = 1e9)` 17, `dorong(x, z, r, y0, y1)` 25, `potong(x0, z0, x1, z1, y0, y1)` 32, `isi(x, y, z)` 33, `lantai(x, z, y)` 34

## src/pahat-kerja.js

Pekerja latar: memahat badan manusia lalu mengirim lariknya tanpa disalin. (4 baris, 0 KB)

## src/pahat.js

Badan manusia dipahat di pekerja latar supaya permainan tidak tersendat; tanpa Worker, dikerjakan di thread utama. (14 baris, 1 KB)

- `pahat()` 7, `pasang()` 13

## src/pahlawan.js

Dasar pahlawan super seukuran manusia: rangka berpose bebas, bahan zirah dan kain, jubah yang disimulasikan, pergantian wujud, terbang, dan kamera. (159 baris, 42 KB)

- `hadap` 120, `kelap` 120, `ganti()` 122, `ksatria()` 127, `lepasLandas()` 153, `kamera()` 154

**class Pahlawan extends Orang** (42): `repaint()` 49, `build()` 50, `useSet(n)` 51, `color(i, c)` 52, `start(name, dur, o = {})` 53, `jadi(v)` 55, `berubah(v)` 57, `kain(k)` 59, `kibar(dt, v)` 65, `gaya(dt, s)` 80, `sendi(p, d, tangan = 1)` 102, `genggam()` 103, `telapak(s = 1, y = .76)` 105, `ujung(y = .44)` 107, `lepas(p, d, a)` 109, `update(dt, s)` 110

## src/pantul.js

Kota dilihat lurus dari atas (peta atap). Dipakai dua hal: pantulan gedung sekitar di kaca, cat mobil, dan genangan, serta cahaya langit yang tertutup gedung. (49 baris, 4 KB)

- `TINGGI` 6, `ATAP` 8, `PANTUL` 13, `LANGIT_FS` 39

## src/pencakar.js

Pencakar langit Jakarta Pusat dan Selatan: SCBD, Sudirman, Thamrin, Kuningan, Blok M. (157 baris, 32 KB)

- `K` 7, `tirai()` 16 (dalam), `atap()` 21 (dalam), `pintu()` 29 (dalam), `lobi()` 34 (dalam), `cincin()` 39 (dalam), `gedung()` 42, `mahkota()` 61 (dalam), `hunian()` 76, `ragam()` 146 (dalam), `pencakar()` 152

## src/people.js

Warga: jalan di trotoar, merekam pakai ponsel, panik dan lari, terpental lalu bangun lagi. Tidak ada korban. (68 baris, 16 KB)

- `motor()` 62

**class Warga** (11): `ok(e)` 26, `add(o)` 27, `spawn(P, first)` 28, `tenang()` 33, `eject(c, n, toss)` 35, `toss(c, dx, dz, v)` 36, `path(c, o)` 37, `rejoin(c)` 38, `hit(p, r, k = 1)` 39, `update(dt, P, spd)` 40

## src/player.js

Kendali pemain: gerak bebas darat, udara, dan laut; serangan; kamera. (239 baris, 51 KB)

- `SPEC` 19, `TOMBOL` 34, `WARGA` 36, `URUT` 37, `AKSI` 39

**class Player** (54): `m` 59, `sp` 60, `back` 61, `manusia` 62, `sakti` 64, `bebas(x, z)` 66, `lensa()` 68, `ruang(x, z, yaw, pit, atas = 0)` 70, `pijak(x, z, yaw)` 76, `menata(dt)` 84, `warp(x, z, yaw, kam)` 88, `lepas()` 90, `dekat()` 91, `ubah()` 93, `naik()` 95, `swap(t)` 97, `tint()` 109, `aimRay()` 110, `target(max = 900)` 111, `kuasa(k)` 113, `hit(p, r, k, dir, o)` 115, `can(n, cd, en = 0)` 118, `melee()` 119, `retak(q, r)` 130, `strike(p, r, k, f)` 131, `later(t, f)` 132, `cannon(i)` 133, `fire(p, v, o)` 134, `shoot()` 135, `special()` 140, `beam()` 144, `update(dt, look)` 147, `tabrak(S, spd)` 183, `dobrak(h, v, spd)` 198, `sayap(S, dt)` 203, `injak(S, dt, spd, g2)` 208, `fly()` 213, `suar(dt)` 215, `toggleFly()` 222, `embus(m)` 224, `step(L, spd)` 225, `trails(m)` 226, `doBeam(dt, m)` 227, `camera(dt, spd)` 228

## src/rakit.js

Dasar mecha modular dari dokumen spesifikasi: perakit geometri, material berpalet, dan sistem lepas-pasang set (0–0,8 lepas, 0,8–2,1 pasang, 2,1–2,5 kunci). (85 baris, 17 KB)

- `A` 8, `face` 38, `poly` 39, `matPalet()` 44, `easeOutBack` 53

**class Bag** (9): `add(g, mat, M, ex = 0)` 11, `prof(mat, a, dir, pts, n = 16, sx = 1, ex = 0, roll = 0)` 15, `cyl(mat, a, b, r0, r1 = r0, n = 16, c = .04, sx = 1, ex = 0)` 20, `ball(mat, c, r, n = 18)` 21, `ring(mat, c, dir, R, r, n = 28, k = 8, ex = 0, sq = 1)` 22, `hose(mat, pts, r, n = 26, k = 8)` 23, `bolt(c, dir, r = .07)` 24, `piston(a, b, r = .13, k = .56)` 25, `loft(mat, S, n = 16, e = .72, ex = 0)` 27, `panel(mat, P, d, M, o = {})` 29, `geo()` 35

**class Modular** (54): `mesh(node, part, f, o, s = 1, mat = this.mat)` 60, `cariMata(g)` 62, `node(p, at, from, name)` 63, `tris` 64, `color(i, c)` 65, `set(k, v)` 66, `useSet(n)` 67, `start(name, dur, o = {})` 68, `foot(L, p, duty, amp, lift, s)` 69, `ada(q)` 70, `build()` 71, `swap(dt)` 73, `look1(part)` 79, `lihat(s)` 80

## src/retak.js

Tanah pecah tiga dimensi: lubang retak berdinding (sinar pandang ditelusuri ke bawah permukaan) dan lempeng aspal yang terangkat. (120 baris, 13 KB)

- `polaRetak()` 44, `jejakBahan` 51, `bentukLempeng()` 98, `lempengBahan` 110

## src/sea.js

Laut: permukaan berombak, buih pantai, terumbu, ikan, dan kapal. (57 baris, 13 KB)

**class Sea** (6): `life()` 28, `boats(bots)` 39, `dorong(p, r, y0, y1)` 44, `hitShips(p, r, k, fx)` 48, `update(dt, cam, P, spd, inSea)` 49

## src/seberang.js

Jakarta di seberang: kota dari Bumi satunya, menggantung terbalik di atas kota kita dan bisa didatangi. (72 baris, 12 KB)

**class Seberang** (7): `dekat` 22, `atur(H, k, cv, E = 0)` 24, `gambar(r, c)` 27, `lewat()` 38, `naik()` 43, `angkat(dt)` 47, `pulang(diam)` 54, `mati()` 58, `update(dt)` 59

## src/senja.js

Bagian langit yang dipakai bersama oleh kamera dan peta pantulan. (152 baris, 7 KB)

- `AWAN` 2, `KOTA_PANTUL` 25, `PELAPIS` 48, `TEPI` 71, `WARNA` 91, `AIR_JALAN` 128

**class Kinerja** (106): `reset()` 108, `frame(ms, scale)` 109

## src/shared.js

Uniform bersama + potongan GLSL yang dipakai semua material (kabut, bayangan jauh, noise). (170 baris, 19 KB)

- `U` 7, `SEA` 27, `NOISE` 29, `UNI` 36, `SKYF` 48, `FOG` 52, `std()` 117, `depthOf()` 135, `clamp` 144, `lerp` 144, `damp` 144, `sstep` 145, `angd` 146, `rnd` 147, `id` 148, `jarakT` 148, `makeNoise()` 151

## src/suluhan.js

SULUHAN: kesatria suar bersayap cahaya. Rancangan asli untuk game ini: cincin lensa mercusuar di punggung, sepuluh bulu sayap, mahkota lidah api, dan dua pedang cahaya. (192 baris, 40 KB)

- `PALET` 7, `SET_SULUHAN` 14, `PART_SULUHAN` 15, `faset()` 22, `prisma()` 24, `lidah()` 26, `panggul()` 30, `badan()` 35, `kepala()` 52, `bahu()` 75, `lenganAtas()` 82, `lenganBawah()` 83, `paha()` 90, `betis()` 94, `telapak()` 102, `rokDepan()` 110, `rokSisi()` 111, `rokBelakang()` 112, `cincin()` 113, `lensa()` 115, `bulu()` 117, `gagang()` 121, `meriam()` 124, `perisai()` 125, `SKALA` 137

**class Suluhan extends Ubah** (141): `repaint()` 146, `make()` 147, `kit(set)` 160, `laras(i)` 165, `ujung(i)` 166, `pose(dt, s)` 167, `gerak(dt, s)` 173

## src/topeng.js

Tiga kepala GATOT, rancangan asli bergaya satria wayang: alis menukik, mata sipit, kumis baja, sumping, dan mahkota. (56 baris, 9 KB)

- `muka()` 9 (dalam), `kepalaGatot()` 36

## src/traffic.js

Lalu lintas otonom mengikuti jaringan jalan asli. Penumpang turun dan lari saat robot mendekat; kendaraannya bisa terpental lalu jadi rongsokan. (91 baris, 23 KB)

**class Traffic** (11): `bayang(n)` 36, `tile(k, T)` 37, `drop(k)` 38, `at(e, s, o)` 39, `samping(c)` 41, `petak()` 43, `sekitar(x, z, r, f)` 44, `tumpuk(a, b, m = 0)` 46, `pilih(c)` 48, `penuh(c)` 50, `jaga(c, go)` 52, `tendang(p, r, v)` 62, `spawn(P, first)` 63, `bersih()` 67, `hit(p, r, k = 1)` 69, `update(dt, P, D)` 70

## src/trio.js

Tiga pahlawan asli: TOKEK si pemanjat dinding, BAJRA berzirah porselen, dan SURYA pembawa tenaga matahari. (178 baris, 39 KB)

- `SLOT_TRIO` 10, `SET_TOKEK` 11, `SET_BAJRA` 12, `SET_SURYA` 13, `dasar()` 16 (dalam), `badanTokek()` 31 (dalam), `badanBajra()` 45 (dalam), `badanSurya()` 63 (dalam), `laga()` 77 (dalam), `pukul()` 86 (dalam), `lepasTali()` 95 (dalam), `cariJangkar()` 96 (dalam), `aksi()` 100, `sentuh()` 107, `kendali()` 109, `f()` 122, `pose()` 123, `tiap()` 128, `pudar()` 131, `muncul()` 132, `aksi()` 137, `tiap()` 146, `pudar()` 152, `muncul()` 153, `aksi()` 158, `tiap()` 167, `pudar()` 171, `muncul()` 172

**class Tokek extends Pahlawan** (175): -

**class Bajra extends Pahlawan** (176): -

**class Surya extends Pahlawan** (177): -

## src/tubuh.js

Tubuh manusia: bentuk beranatomi, pakaian berlipat, tangan berjari, tulang, dan gerak jalan/lari/duduk/renang. (250 baris, 53 KB)

- `NT` 12, `SD` 13, `gaya()` 37, `panjangDaur` 63, `baju()` 114 (dalam), `tangan()` 143 (dalam), `ruas()` 155 (dalam), `celana()` 163 (dalam), `sepatu()` 175 (dalam), `rok()` 192 (dalam), `ransel()` 194 (dalam), `leher()` 201 (dalam), `kepalaKecil()` 203 (dalam), `orang()` 210, `NF` 215, `WARGA2_VP` 220, `TULANG_VP` 239, `pengendara()` 244

**class Rangka** (15): `nol()` 17, `put(j, x, y = 0, z = 0)` 19, `hitung(a = 0, b = NT)` 20, `raih(kiri, t, h, k)` 23, `selesai(o = this.larik, at = 0)` 28

**class Lipatan** (66): `acak()` 68, `tambah(a0, y0, a1, y1, w, h, l = 0)` 70, `nilai(a, y)` 71

**class Badan** (73): `nv` 75, `kisi(bahan, nu, nv, f, bobot, { tutup = 1, s = 1, balik = 0, mirip = null } = {})` 77, `bobot(B)` 83, `tempel(m, bobot, bahan)` 85, `teduh(k0 = 0, k1 = 0)` 87, `larik()` 94

## src/ubah.js

Dasar robot yang bisa berubah bentuk: rangka humanoid, pose, dan "keping" (pelat bodi kendaraan) yang menjadi zirah saat berwujud robot. (139 baris, 34 KB)

- `sp` 13, `deret` 14, `lembar()` 16, `kurva` 25, `g` 25, `kubah` 27, `pelat()` 30, `cangkang()` 35, `bilah()` 40, `tanduk()` 46, `kotak` 47, `bas` 49, `RELIEF` 51, `anggota()` 56, `semburan()` 138

**class Ubah extends Modular** (74): `mesh(...a)` 77, `node(p, at, from, n)` 78, `rangkaBadan(D)` 80, `keping(n, part, f, c, b, p, q, o = {})` 86, `pasang(n, part, f, c, b, p, q, o = {})` 91, `ik(o, P, x, y)` 92, `beres` 93, `update(dt, s)` 94, `pose(dt, s)` 99, `lipat(k)` 121, `sikap(a)` 126, `tata(dt, s)` 127, `kit(set)` 135

## src/ui.js

Antarmuka: HUD, minimap, peta besar, hangar, kontrol sentuh, pesan. (172 baris, 43 KB)

- `QRIS` 19, `KET` 26, `MODE` 46

**class UI** (47): `toast(a, b = '', big)` 49, `bind()` 50, `opsi(k, q)` 61, `bilah()` 63, `slot(k)` 64, `char()` 66, `profil(t)` 73, `pilih(box)` 74, `dukung()` 77, `rail(s)` 79, `kual()` 80, `atur1()` 81, `geser(i)` 82, `atur()` 83, `bantu()` 84, `ajar(dt)` 89, `sim()` 96, `simbar()` 101, `seberang()` 103, `simisi()` 104, `akibat()` 105, `fade(tunggu)` 110, `waktu()` 112, `jamT()` 116, `tele()` 118, `daftar()` 125, `simpanSini()` 131, `base(city)` 133, `openMap(P)` 134, `drawMap()` 135, `arrow(x, a, b, yaw, r)` 141, `minimap()` 142, `local(p, R)` 149, `megah()` 151, `street()` 152, `angkasa()` 154, `angk()` 155, `tuju()` 158, `update(dt)` 159, `hangar()` 164

## src/wajah.js

Kepala manusia jarak dekat: tulang wajah, kelopak, bibir, telinga, dan rambut per helai. (116 baris, 24 KB)

- `muka()` 14, `kisi()` 29, `helai()` 35 (dalam), `garis` 42, `HIDUP_VP` 44, `GARIS_GL` 48, `kepala()` 63, `rambut()` 77 (dalam), `cangkang()` 107

## src/waluku.js

WALUKU: kapal antarbintang, dinamai dari rasi bajak (Orion) penanda musim tanam di Jawa. Rancangan asli untuk game ini. (138 baris, 27 KB)

- `PALET` 10, `SET_WALUKU` 16, `PART_WALUKU` 17, `badan()` 23, `haluan()` 36, `kokpit()` 41, `sayap()` 44, `lengkung()` 51, `poros()` 55, `mesin()` 56, `sabuk()` 57, `kaki()` 58, `TINGGI` 84, `kapal()` 85, `senjataKapal()` 111, `lepasInti()` 119 (dalam), `majuInti()` 123 (dalam), `bersihKapal()` 131, `kameraKapal()` 133

**class Waluku extends Modular** (60): `useSet(n)` 62, `kit(s)` 63, `make()` 64, `repaint()` 70, `update(dt, s)` 72

## src/worker.js

Web Worker: buka petak peta lalu susun geometri (rumah instanced, panel gedung, jalan, jalan layang, taman, pohon). (113 baris, 20 KB)

- `S` 3, `unpack()` 5, `earclip()` 26, `cap()` 32, `walls()` 33, `boxAt()` 39, `building()` 41, `deck()` 62 (dalam), `loadTile()` 74, `buildTile()` 75, `buildTower()` 105, `buffers` 106

**class Panels** (13): `al(n)` 15, `grow(k, i)` 16, `add(P, N, UV, tri, st, seed, hh, bld)` 18, `quad(a, b, c, d, N, u0, u1, v0, v1, st, seed, hh, bld)` 23, `out()` 24

**class Rib** (56): `v(x, z, t, a, b)` 57, `strip(P, w, t, off = 0, u0 = 0, s0 = 0, s1 = 1e9)` 58, `disc(x, z, r, t)` 59

## worker/index.js

Worker kecil di depan game: menerima catatan anonim dari game dan menyajikan dasbor /analytics. (121 baris, 16 KB)

- `olah()` 17 (dalam), `kenali()` 20 (dalam), `saring()` 91 (dalam), `halaman()` 99 (dalam), `fetch()` 103

**class Catatan extends DurableObject** (28): `satu(s, ...a)` 39, `tambah(h, d, k, n = 1)` 40, `garam(h)` 42, `catat(p, o)` 46, `akun()` 63, `pasang(user, sandi)` 64, `awal()` 66, `masuk(user, sandi, ip)` 68, `sah(k)` 73, `keluar(k)` 74, `ganti(k, lama, baru, ip)` 75, `data(r)` 77
