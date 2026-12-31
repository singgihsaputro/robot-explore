# Arsitektur

Gim ini berupa berkas statis: `index.html` memuat `src/main.js` sebagai modul, dan Three.js diambil dari `vendor/` lewat importmap. Tidak ada build. Daftar fungsi beserta nomor barisnya ada di [PETA-KODE.md](PETA-KODE.md).

## Alur besar

```
index.html → main.js (Game = window.RJ)
              ├─ env      renderer, langit, waktu, hujan, bayangan, pasca-proses
              ├─ city     petak kota, menara, status bangunan, tabrakan, kerusakan
              │            └─ 2 Web Worker (worker.js) menyusun geometri petak dan menara rinci
              ├─ P        pemain, serangan, kamera  (jurus.js, kendara.js, pahlawan.js, human.js)
              ├─ sj       senjata warga (senjata.js, alat.js, bekas.js)
              ├─ ambil    mengemudi kendaraan orang (ambil.js, kejar() untuk kameranya)
              ├─ udara    pesawat, helikopter, parasut (udara.js, kokpit.js)
              ├─ sepur    MRT, KRL, LRT, palang pintu (sepur.js)
              ├─ cgk      Bandara Soekarno-Hatta     (cengkareng.js)
              ├─ laut     kapal: trayek, sandar, kemudi, tenggelam (pelayaran.js)
              ├─ armada   gambar pesawat dan kapal, lampu kelip (armada.js)
              ├─ bc       simulasi bencana          (bencana.js, akhir.js)
              ├─ sb       Jakarta satunya           (seberang.js)
              ├─ bersama  dunia bersama             (bersama.js) ↔ worker/dunia.js
              ├─ ang      luar angkasa              (angkasa.js)
              ├─ traffic, ppl, sea, fx              mobil, warga, laut, efek
              └─ ui, sfx                            antarmuka dan suara
```

Layar yang sedang tampil ada di `RJ.state`: `load play pause kar tele sim akibat time hangar map help reset tuju`. Semua tombol dan klik berakhir di `RJ.act(nama, nilai)`; elemen HTML cukup diberi `data-do` dan `data-v`.

## Urutan satu frame (`tick`)

1. `P.update` gerak pemain, serangan, kamera
2. Bila di luar angkasa, `ang` menggambar sendiri dan frame selesai di sini. Begitu juga `ruang` bila pemain di dalam gedung
3. `bc.update` simulasi, `sb.update` Jakarta satunya
4. `city.update` memuat dan membuang petak, menjalankan kejadian runtuh
5. `traffic`, `ppl`, `keramaian`, `satwa`, `sea`, `fx`, `udara`, `sepur`, `naik`, `cgk`, `laut`
6. `env.update` lalu `env.render` (adegan utama, bayangan sudut, lapisan debu, pantulan layar, pendar, mata, lalu gabungan akhir)
7. `ui.update`, `sfx.update`

## Kendaraan

`src/ragam.js` memuat satu tabel untuk semuanya: bentuk, ukuran, peluang muncul, warna, dan sifat kemudi. Tiap ragam menjadi dua jala ber-instance (rinci untuk yang dekat, ringan untuk yang jauh). Roda yang berputar, roda depan yang berbelok, dan lampu rem dikerjakan di vertex shader dari satu atribut per kendaraan (`iG`: jarak tempuh, sudut setir, rem, keutuhan), jadi jumlah panggilan gambar tidak bertambah. Keutuhan di bawah 1 membuat bodinya penyok dan catnya tergores.

Keadaan kendaraan ada di `c.st`:

| `st` | Arti |
| --- | --- |
| 0 | Melaju sendiri di jalurnya |
| 1 | Terlempar di udara |
| 2 | Rongsokan |
| 3 | Berhenti dan ditinggal orangnya, nanti jalan lagi |
| 4 | Parkir tanpa pengemudi |
| 5 | Terbawa tsunami |
| 6 | Dikemudikan pemain |
| 7 | Tergeser karena ditabrak, melambat, lalu menjadi 3 atau 4 |

`src/ambil.js` memegang nomor 6: gas, rem, cengkeram ban, suspensi, lompatan di tanjakan, benturan dengan dinding (`city.push`), rumah, pohon, dan kendaraan lain (`traffic.tumpuk` memberi dalam dan arah dorongnya). Satu langkah dibagi menjadi beberapa bagian saat melaju kencang supaya tidak menembus dinding.
- **Kabin di balik kaca** (`src/kabin.js`). Kaca kendaraan tidak punya isi sungguhan. Untuk piksel kaca yang lebih dekat dari 60 m, sinar pandang ditelusuri di dalam kotak kabin golongan badannya (`RUANG`): dasbor, setir, pengemudi, baris jok, lalu jendela seberang. Cahaya di dalamnya mengikuti langit yang tampak di tempat itu dan lampu kota malam hari.

## Pesawat

| Berkas | Isi |
| --- | --- |
| `src/landas.js` | Letak landasan (`LANDAS`), helipad (`PAD`), dan cat jalurnya. `dariLandas(L, s, l)` mengubah meter di sepanjang dan samping landasan menjadi x, z; `keLandas` sebaliknya. Tanpa Three.js karena dipakai pekerja latar |
| `src/pesawat.js` | Bentuk pesawat dan truk pendorong, disusun dengan `Rangka` dari `armada.js` |
| `src/armada.js` | Kumpulan gambar ber-instance. `daftar` mendaftarkan bentuk, `taruh` menaruh satu tiap frame, `selesai` mengirim ke layar. Bentuk baru dibuat saat pertama dibutuhkan. Baling-baling, roda, sirip, dan kemudi digerakkan di vertex shader lewat `GERAK`. `Kelip` menggambar semua lampu kecil dalam satu panggilan |
| `src/udara.js` | Lalu lintas dan cara terbang. Tiap pesawat punya `st`, dan metode `s_<st>` menjalankannya |
| `src/kokpit.js` | Panel, tiang jendela, kemudi, dan dua layar instrumen untuk kamera kokpit |
| `src/parasut.js` | Kain dan tali parasut |

Urutan `st` pesawat bersayap: `parkir`, `dorong`, `taksi`, `lepas`, `naik`, `jelajah`, `final`, `gulir`, `taksi`, `parkir`. Yang jauh dari pemain menjadi `lewat` dan muncul lagi dari jalur `DATANG`. Helikopter bergantian `diam` dan `lintas`. Selain itu ada `pemain`, `tinggal`, `jatuh`, `rongsok`, dan `tenggelam`. `sibuk()` menjaga landasan hanya dipakai satu pesawat; yang akan mendarat berputar lagi kalau landasannya belum kosong.

### Soekarno-Hatta

`src/cengkareng.js` memakai koordinatnya sendiri: `s` meter dari ujung landasan selatan ke arah timur, `l` ke samping (positif ke selatan). `dariCgk(s, l)` mengubahnya menjadi x, z.

- **Lantai.** Landasan, taxiway, apron, dan jalan satu bidang besar. Bentuknya dipanggang sekali ke tekstur jarak saat pemain mendekat, lalu shader menggambar tepi, garis kuning, dan marka dari jarak itu. Landasannya sendiri dihitung langsung supaya markanya tajam. Rumput 3D memakai tekstur yang sama lewat `rumput.lain`.
- **Lalu lintas.** Enam pesawat mengikuti `Babak` (mendarat, didorong mundur, berangkat) menurut `sepur.jam`. `JEDA` menggeser awal putarannya supaya yang bergerak tidak berpapasan; ubah hanya bersama uji `bandara.js`.
- **Mobil parkir.** Ribuan mobil di pelataran berupa kotak sederhana, satu kumpulan tiap pelataran. Yang di sekitar kamera (paling banyak 90) digambar rinci oleh `mobilDekat`, dan versi kotaknya disembunyikan lewat `uDk`.
- **Pola cat.** `taruh` menerima angka negatif di kanal hangus: `-pola * .1`. Nol berarti kawung, 1 sampai 4 pola lain. Angka positif tetap berarti hangus.

## Kereta

| Berkas | Isi |
| --- | --- |
| `tools/rel.js` | Membaca rel dari petak kota, menyambungnya menjadi lin, mencocokkan stasiun dan perlintasan, lalu menulis `src/petarel.js` |
| `src/petarel.js` | Hasilnya: `LIN` (dua arah, titik x, z, tinggi), `STASIUN`, `PALANG`, dan `BUANG_REL` (bangunan yang tertimpa rel). Jangan disunting dengan tangan |
| `src/sepur.js` | `Sepur`: jadwal, letak tiap gerbong, rem, anjlok, palang pintu, rel baja dan kabel di dekat kamera |
| `src/kereta.js` | Bentuk gerbong dan catnya (`CAT_KERETA`), digambar `Armada` dengan nomor tipe di atas 29 |
| `src/stasiun.js` | Peron, atap, tangga, dan mulut terowongan |
| `src/naik.js` | `Naik`: orang yang menumpang, bagian dalam tiga gerbong di sekitarnya, penumpang lain, papan jadwal |

- **Letak kereta hanya bergantung pada jam.** `depan(g, t)` memberi letak ujung depan pada detik ke-`t` perjalanannya. Di dunia bersama jamnya dari server, jadi tidak ada pesan jaringan untuk kereta. Yang berbeda antar-layar hanya keterlambatan karena dihadang (`tunda`), dan itu dikejar lagi.
- **Penumpang** (`P.tumpang`) menyimpan nomor gerbong dan letaknya di dalam gerbong itu, bukan letak di kota. Tiap bingkai letaknya dihitung ulang dari jam, jadi tidak pernah tertinggal. Gerbong yang ditempati dan dua tetangganya tidak digambar dari luar (`Sepur.sembunyi`), diganti bagian dalamnya. Peron bisa dipijak karena stasiun memakai sel tabrakan sepenuhnya (`t.stasiun` di `padat.js`).
- **Palang pintu** menutup bila kereta kurang dari 15 detik lagi. `traffic` bertanya lewat `palang` seberapa cepat mobil boleh melaju.

## Kapal

| Berkas | Isi |
| --- | --- |
| `src/kapallaut.js` | Bentuk delapan kapal dan tabel `KAPAL` (ukuran lambung, tinggi geladak, letak mata dan lampu). `POLA` berisi cat, jendela, dan peti kemasnya dalam GLSL |
| `src/pelayaran.js` | Lalu lintas dan cara mengemudi. `WATAK` sifat gerak, `SANDAR` tempat bersandar, `JALUR` titik laut yang aman, `TRAYEK` rute tiap jenis, `TETAP` dan `LABUH` kapal yang selalu ada |
| `src/pelabuhan.js` | Derek dermaga, derek gantri, dan tumpukan peti kemas Tanjung Priok |

Urutan `st` kapal: `tidur` (jauh, tidak digambar), `layar`, `merapat`, `sandar`, `lepas`, lalu `layar` lagi. Kapal nelayan bergantian `layar` dan `jaring`. Kapal siaga berstatus `labuh`. Selain itu ada `pemain`, `tinggal`, `tenggelam`, dan `karam`. `isi` mencatat dermaga yang terisi; kapal yang belum kebagian menunggu di luar.

- `JALUR` dihitung dari peta kedalaman dan harus bebas dari poligon dermaga (jenis 11 di data petak), termasuk pemecah gelombang.
- `goyang()` mengangkat dan memiringkan kapal dengan rumus ombak yang sama dengan shader laut (`GELOMBANG`). `tsunami()` menyeretnya.
- Buih haluan dan jejak baling-baling semua kapal digambar satu jala (`Buih`).
- Perahu yang terikat di dermaga pulau ditulis di `TAMBAT` oleh `src/kawasan.js`.

**Membuat jenis kendaraan lain bisa diambil alih**: masukkan objek ke `ambil.sumber` dengan `cari(P)` (mengembalikan `{ k, jr }`), `naik(P, k)`, `minta(P, k)`, `jalan(P, k, dt)`, `lepas(P, k)`, dan `pindah(P, k)`. `k` perlu `x`, `y`, `z`, `nama`, `sumber`, dan `aksi` (kunci di `AKSI`). Supaya ikut padat dan kena ledakan, masukkan juga ke `sea.lain` dengan `dorong` dan `kena`.

## Kota

- **Petak 2 km** dimuat bertahap di sekitar pemain. Worker membuka data dan menyusun geometri; thread utama hanya mengunggahnya ke GPU. Bila Worker ditolak browser, `noWorker()` mengerjakannya di thread utama.
- **Rumah** berupa balok ber-instance.
- **Gedung** disusun dari panel: tiap panel fasad adalah keping yang bisa lepas sendiri.
- **Menara** (sekitar 2.700) selalu ada sebagai bentuk sederhana. Yang dekat pemain ditukar dengan versi rinci, sebanyak batas `tower` pada tingkat kualitas.

### Isi gedung

| Berkas | Isi |
| --- | --- |
| `src/ruang.js` | `Ruang`: mencari pintu, masuk dan keluar, berjalan, duduk, lift, kamera, dan shader dinding serta perabotnya |
| `src/denah.js` | `isiGedung` memilih jenis dan daftar lantai dari nama dan gaya gedung; `RUANG` berisi susunan tiap ruangan; `UCAP` ucapan orang di balik meja |
| `src/perabot.js` | `Isi`: alat menyusun (`kotak`, `empuk`, `tabung`, `di`, `tahan`, `org`, `guna`) dan semua perabot. `M` nomor motif di shader |
| `src/figuran.js` | `Figuran`: orang diam ber-instance dengan pose dari `POSE`; dipakai juga oleh kereta dan keramaian |

- **Adegan sendiri.** Selama di dalam, `env.scene` diganti seperti pada luar angkasa, dan `tick` berhenti lebih awal di `Ruang.gambar`. Kota tidak digambar, jadi di dalam gedung lebih ringan daripada di luar.
- **Letaknya 3 km di atas pintu** (`TINGGI`), dengan x dan z yang sama. Pemain lain di gedung yang sama otomatis berada di ruangan yang sama, tanpa pesan jaringan tambahan. Badan mereka dipindahkan ke adegan ini oleh `tamu`.
- **Bentuknya tetap** karena benih acaknya dari nomor bangunan.
- **Cahaya dihitung sekali per titik** saat ruangan disusun (`cahaya`): satu angka untuk lampu, satu untuk jendela. Shader tinggal mengalikannya, jadi jumlah lampu tidak memengaruhi kecepatan. Peta kecil `denah` menyimpan bayangan lembut di bawah perabot dan letak lampu untuk pantulannya di lantai.
- Pemandangan di balik jendela dihitung dari arah pandang (`luarR`), bukan kota yang sebenarnya.

### Orang dan hewan

- `src/people.js` pejalan kaki yang bergerak. `src/keramaian.js` orang yang diam di tempat: ditata per petak 60 m dari jalan, `TEMPAT`, dan peron, beberapa calon tiap frame. Saat kaget mereka diserahkan ke `people.js` supaya lari.
- `src/satwa.js`: bentuk (`berkaki4`, `burung`), warna dan laju di `JENIS_SATWA`, tempat tinggal di `petak`, tingkah di `gerak`. Kaki, leher, ekor, dan sayap digerakkan di vertex shader dari satu `vec4` tiap hewan. Batas jumlahnya `BATAS`, ada juga di `keramaian.js`.

### Status bangunan

Ribuan gedung digambar sekaligus, jadi status runtuh tidak disimpan di objek melainkan di tekstur `uBT` (256 × 256, larik `city.btA`). Tiap bangunan punya nomor `slot` dan 8 angka:

| Indeks | Isi |
| --- | --- |
| 0 | Waktu mulai runtuh, 0 bila utuh |
| 1 | Arah tumbang |
| 2 | Cara runtuh: 1 ambruk ke bawah, 2 tumbang ke samping |
| 3 | 1 berarti disembunyikan (sedang diganti versi rinci, atau hanya ada di dunia satunya) |
| 4, 5 | Pusat bangunan |
| 6, 7 | Tinggi dan alas |

Vertex shader membaca tekstur ini dan menggerakkan panelnya sendiri, jadi runtuhnya gedung hampir tidak memakai CPU. Panel yang lepas satuan memakai atribut `aRel`: `x` di atas 0 adalah waktu lepas, di bawah 0 tingkat retak, `yzw` kecepatan awal.

Merusak dari kode: `city.blast(posisi, jari, kuat, arah, opsi)` untuk ledakan, `city.fall(bangunan, waktu, arah, titik)` untuk merobohkan satu gedung, `city.reset()` untuk memulihkan semua.

### Tabrakan

`ground(x, z)` tinggi tanah, `solid(x, y, z)` apakah titik ada di dalam benda, `push(posisi, jari, y0, y1)` mendorong keluar dari dinding, `ray(asal, arah, jarak)` untuk bidikan dan kamera, `pijak(x, z, y)` permukaan yang bisa diinjak. Untuk gedung berbentuk rumit, `padat.js` menyusun sel tabrakan dari panel yang benar-benar terlihat, sehingga kanopi dan sela tiang bisa dilewati.

## Jakarta satunya (Incursion)

Kotanya tidak dimuat dua kali. `seberang.js` menggambar geometri yang sama sekali lagi dengan kamera yang dicerminkan, dan shader mengganti warna serta bentuknya. Kerusakannya terpisah di `blA`. Saat pemain menyeberang, `city.semesta(k)` menukar kedua status, lalu dunia yang ditinggalkan menjadi yang menggantung di atas. Menara dari `megah.js` hanya muncul di sana.

## Shader

`src/shared.js` berisi:

- `U`: uniform global yang dipakai semua material (waktu, matahari, kabut, malam, basah, peta, titik panas, dan nilai bencana). Ubah sekali, semua material ikut.
- Potongan GLSL `NOISE`, `UNI`, `SKYF`, `FOG`.
- `std(params, bagian, uniforms)`: `MeshStandardMaterial` dengan sisipan. Bagiannya: `vp` deklarasi vertex, `vn` normal, `vt` posisi, `fp` deklarasi fragment, `fc` warna, `fr` kekasaran dan logam, `fn` normal, `fe` cahaya sendiri, `ra` pantulan lingkungan, `fa` oklusi, `ak` alfa di akhir, `key` nama unik.
- `depthOf(...)`: pasangan untuk bayangan, harus memakai gerak vertex yang sama.

Fasad gedung (`cityshader.js`) digambar prosedural dari nomor gaya, biji acak, dan posisi di dinding. Jendela, balkon, sirip, isi ruangan, dan lampu malam tidak memakai gambar. Dinding yang rusak juga dihitung di sini: kaca pecah per lembar dengan sisa di bingkai, plester rontok sampai bata (rumah dan ruko) atau beton dan besi tulangan (gedung tinggi).

Modul `src/senja.js` menyatukan pencahayaan awan, pantulan kota, lapisan cat robot dan pemrosesan warna. Kubah langit dan peta pantulan memakai uniform yang sama. Hanya peta pantulan yang menambahkan siluet menara. Jalan dan pantulan layar berbagi pola genangan serta kemiringan riak hujan. Pantulan di aspal memudar saat cuaca kering dan lampu kota redup.

Setelah pembaruan sendi, `bayangKaki()` mengirim posisi pergelangan Macan Wojo dan Gatot Wesi ke bahan jalan. Bayangan kontak mengikuti tinggi kaki. Titik mulai bawaan berada di sisi timur Bundaran HI dan kamera menghadap Tugu Selamat Datang saat pemain mulai bergerak. Parameter lokasi di URL tetap diutamakan.

## Bayangan

`src/bayang.js` mengganti bayangan matahari bawaan Three.js dengan empat peta kedalaman:

| Lapis | Isi | Luas (robot / manusia, Sedang) | Digambar |
| --- | --- | --- | --- |
| 0 diri | hanya pemain | pas dengan badannya | tiap frame |
| 1 dekat | mobil, warga, puing, benda bergerak | 90 / 36 m | tiap frame |
| 2 kota | gedung, rumah, pohon, jalan layang | 230 / 80 m | disimpan, digambar ulang bila perlu |
| 3 jauh | gedung tinggi saja | 1.900 m | disimpan, paling cepat tiap 1,4 detik |

- Fungsi GLSL `bayang(titik, normal, hadap)` di `shared.js` menggabungkan keempatnya dan bayangan awan. Lapis 0 dan 2 mencari jarak penghalang lebih dulu (`tepi`), jadi tepi bayangan tajam di dekat benda dan melembut makin jauh. Bahan tanah memakai `TANAH`: tidak pernah menjadi penghalang, jadi tidak perlu digeser dan bayangannya menempel di kaki.
- `kontak(titik, normal)` menggelapkan tanah dan dinding di sekitar delapan bola yang mewakili badan pemain (`uKk`). Mobil dan warga memakai bidang gelap lembut sendiri (`by` di `traffic.js`, `kk` di `people.js`).
- Kota yang berubah bentuk harus memanggil `env.mark(detik)`: peta kota digambar ulang selama puingnya masih bergerak.
- Mobil dan warga yang jauh membayangi lewat bentuk ringan (`siluet`, `orangBalok`) yang didaftarkan ke `env.bay.wakil`. Benda baru yang rumit dan banyak sebaiknya begitu juga.
- Peta digambar dari dalam render utama (`renderer.shadowMap.render` diganti) karena hanya di situ Three.js siap memakai bahan kedalaman tiap benda. Sampler `uB0` sampai `uB3` tidak boleh kosong; bendanya gagal digambar.

## Pantulan dan cahaya langit

`src/pantul.js` memakai satu gambar yang sama untuk dua hal: peta atap, yaitu kota dilihat lurus dari atas (`uAtap`, lapis kelima di `bayang.js`, jangkauan 400, 520, atau 680 m menurut kualitas). Peta ini digambar ulang saat pemain bergeser seperlima jangkauannya atau saat gedung runtuh, paling cepat tiap 1,3 detik, pada lembar cadangan yang baru dipakai di frame berikutnya.

- `kotaPantul(titik, arah, sebaran)` menelusuri sinar pantul di atas peta itu, jadi gedung sekitar muncul di kaca, cat mobil, dan zirah robot. Disisipkan ke `lights_fragment_maps`, jadi berlaku untuk semua bahan standar yang licin (kekasaran di bawah 0,44). Hanya Sedang dan Tinggi.
- `langit(titik, normal)` memberi bagian langit yang tampak (0 sampai 1) dan bagian tanah sekitar yang tersorot matahari. Dihitung sekali ke peta kecil (`LANGIT_FS`) setiap peta atap atau arah matahari berubah. `std()` memakainya untuk menggelapkan gang dan kaki gedung serta memantulkan cahaya hangat dari tanah ke dinding dan orang. Berlaku di semua kualitas.
- Pantulan layar (`mSR` di `env.js`) berlaku untuk aspal dan kaca gedung sampai 260 m. Yang tidak ada di layar diisi `kotaPantul`, jadi genangan tidak terpotong di tepi layar. Bahan fasad menyimpan seberapa licin permukaannya di alfa (`ak`).

### Cahaya kota pada malam hari

Peta langit yang sama punya kanal keempat. Siang hari isinya bagian tanah yang tersorot matahari; malam hari `src/lampu.js` melukis cahaya lampu kota ke sana, satu bercak lembut per sumber: lampu jalan, lampu taman dan dermaga, tiang sorot, kaki gedung, toko, dan teras rumah. Jadi satu malam di pusat kota bisa berisi ribuan lampu tanpa menambah pekerjaan tiap frame, karena petanya hanya dilukis ulang bersama peta atap.

- **Dibaca lewat `kotaMalam(titik, normal)`** di `pantul.js`. Aspal, dinding, orang, kendaraan, rumput, dan penonton konser memakainya. Cahayanya melemah di atas 7 m, lebih redup di dinding tegak, dan hilang di daerah yang padam (`uPadam`) atau saat tiang lampunya roboh.
- **Senja.** `uLmp` naik perlahan dari 0 ke 1 mulai `PETANG` (nilai `uNight` 0,42). Sebelum itu nilainya 0 sampai -1 dan meredupkan pantulan matahari dari tanah, supaya pergantian isi kanalnya tidak terlihat.
- **Lampu taman dan dermaga** dibuat `lampuTaman` di `worker.js` saat petak disusun, karena data peta hanya punya lampu di jalan besar. Letaknya di tepi jalan setapak, pelataran, dan dermaga, minimal 14 m satu sama lain, dan tidak di jalan, air, atau bangunan. Di larik `L` sudutnya ditambah 100 sebagai tanda lampu pendek.
- **Tiang sorot** apron Halim dan lapangan peti kemas ada di `TIANG` pada `src/pelabuhan.js`. Bangunan apa pun bisa menyumbang cahaya dengan mengisi `lp`: daftar `[x, z, jari-jari, kuat]` relatif ke pusatnya.
- **Lampu kendaraan** (`sorot` di `traffic.js`) berupa bidang bercahaya di aspal, putih di depan dan merah di belakang. Kendaraan pemain dan senter memakai lampu sorot `uSuar` yang juga menerangi dinding.

### Mata yang menyesuaikan terang

`src/mata.js` mengukur gambar yang baru selesai: diperkecil ke kisi 16 × 16 (rata-rata log2 terang, bagian merah, bagian biru), lalu dirangkum ke satu titik dengan bobot lebih besar di tengah dan bawah layar. Titik itu bergerak perlahan dari nilai sebelumnya, 2,8 per detik ke arah terang dan 1,2 per detik ke arah gelap, dan langsung pas saat kamera melompat lebih dari 80 m. Penggabung akhir (`mFin`) mengalikan gambar dengan selisihnya terhadap terang acuan jam itu, yaitu angka terakhir tiap baris `JAM`.

- Jangkauannya sengaja terbatas: paling redup 0,75 kali, paling terang 2,4 kali siang hari dan 1,3 kali malam hari, supaya malam tetap terasa malam.
- Siang hari warna biru di tempat teduh dinetralkan sedikit, seperti kamera. Malam hari dan saat langit gelap oleh abu penetralnya mati, jadi cahaya ungu konser tidak berubah.
- Mati di hangar, di bawah air, dan di luar angkasa.
- Kilat ledakan diredam pada gambar itu juga, tanpa menunggu saringan: bila terang gambar lebih dari 1,1 tingkat di atas acuan, selisihnya dipotong. Ledakan di depan kamera tetap terlihat bentuknya dan layar tidak memutih. Uji: `silau.js`.

## Tanah pecah

`src/retak.js` membuat tanah berlubang sungguhan, bukan gambar datar. Pola retak (tiga bintang hantaman dan tiga rekahan panjang) digambar sekali ke satu gambar saat gim dibuka. Bahan `jejakBahan` menelusuri sinar pandang ke bawah permukaan pola itu, jadi dinding lubang, lapisan aspal, kerikil, dan tanah, bayangan matahari di dalamnya, serta air hujan di dasarnya terlihat dari sudut mana pun. Warna permukaan di sekitar lubang tetap warna tanah aslinya.

- `fx.retakan(x, y, z, jari, o)`: hantaman. Retak merambat keluar, lalu lempeng tanah di bibirnya terungkit (`lempeng`, benda 3D berbayang). `o.w` warna bara di dalam retakan, `o.n` banyaknya lempeng, `o.D` dalamnya.
- `fx.belah(x, z, arah, panjang, o)`: tanah terbelah memanjang, dipakai gempa dan jurus yang mengiris tanah. `o.stop` menghentikannya di dinding atau tepi air.
- `fx.decal(...)`: satu jejak saja (telapak, ban, retak tanpa lempeng).
- `city.bahan(x, z, jari)` memberi tahu bahan tanah di suatu titik (trotoar, aspal, rumput, beton) dari segitiga jalan yang sama dengan yang digambar, supaya permukaan lempeng cocok dengan sekitarnya.
- Jejak dan lempeng tersimpan melingkar; yang tertua memudar saat tempatnya hampir dipakai lagi.

## Debu, asap, dan bekas benturan

Semua partikel (debu, asap, api, percikan, buih, uap, kilat) tinggal di satu penyangga melingkar yang ditambah lewat `fx.add(...)` dan digerakkan sepenuhnya di GPU. `src/asap.js` menggambarnya dengan dua cara:

- **Kualitas sedang dan tinggi**: partikel lembut digambar ke lapisan sendiri setengah resolusi (`LapisAsap`, `env.asap`) yang membaca kedalaman adegan. Tepinya memudar di tanah, dinding, dan badan robot, dan ledakan besar tidak lagi mengisi layar berulang kali dalam resolusi penuh. `mFin` memperbesarnya mengikuti tepi benda (`naikAsap`), dan pantulan layar, pendar, serta penyesuaian mata ikut melihatnya. Percikan, buih, dan kilat yang kecil tetap digambar tajam di adegan utama. Lapisan ini tidak digambar sama sekali saat tidak ada partikel hidup (`asap.sampai`).
- **Kualitas rendah**: semuanya langsung di adegan utama, tanpa kedalaman.

Terangnya mengikuti tempatnya: matahari lewat peta bayangan (`teduh`), langit yang terlihat dan pantulan tanah (`langit`), lampu kota (`kotaMalam`), kilat, dan senter pemain. Warna debu dari `fx.dust` dan `fx.cincin` diambil dari permukaan yang terinjak (`fx.tanah`, tabel `DEBU`); di tanah basah yang muncul cipratan air.

Benturan memakai tiga alat di `src/fx.js`:

- `fx.beling(x, y, z, n, v, s, R, d)`: pecahan kaca yang melayang, memantul sekali, lalu tergeletak dan berkilau selama `UMUR_KACA` detik.
- `fx.chunks(x, y, z, n, v, s)`: bongkahan beton dan bata (`bongkah`) dengan muka patah dan sisa plester.
- `fx.bentur(p, n, k, s, h)`: gabungannya untuk satu titik di dinding, ditambah bekas yang menempel (`KACA` atau `GOMPAL` di `src/bekas.js`). `h` hasil `city.push`: `city.kaca` memakainya untuk mencari panel terdekat dan memutuskan kaca atau tembok, dan bekasnya digeser supaya tidak melewati ujung dinding. Dipakai robot yang membentur pelan atau menyerempet (`senggol` di `src/player.js`), pahlawan, mobil balap, dan kendaraan yang dikemudikan.

## Angin dan cuaca

`src/angin.js` menyimpan satu medan angin untuk seluruh dunia. Nilainya dikirim sebagai uniform `uAngin` (arah kali laju, lalu jumlah pergeseran pola) dan `uHembus` (empat hembusan setempat). Shader membacanya lewat `angin(p)`, JavaScript lewat `angin.di(x, y, z)`, dan keduanya memakai rumus yang sama.

- Laju dasar sekitar 2 m/detik, naik saat hujan dan badai (`update` dipanggil dari `env.js`).
- Hembusan setempat: `angin.hembus()` dipanggil gelombang kejut dan pendaratan robot, `angin.dorong()` diisi `tiup` di `player.js` selama pemain melaju di dekat tanah.
- Pergeseran untuk tetes hujan, daun, dan debu memakai jumlah pergeseran `uAngin.zw`, bukan laju dikali waktu. Kalau tidak, semuanya melompat saat angin berubah.
- Yang membaca medan ini: pohon (`city.js`), baju dan rambut (`kibar` di `tubuh.js`), jubah (`pahlawan.js`), debu (`fx.js`), air mancur (`hiasan.js`), bendera (`bendera.js`), hujan dan daun (`cuaca.js`), serta suara.
- Kelonggaran kain disimpan `longgar` di `tubuh.js` sebagai pecahan nomor bahan di atribut `aM` (0 sampai 0,45). Untuk bahan 0 dan 14 pecahan yang sama berarti sudut kelopak mata.
- Kain hanya menggembung ke luar supaya tidak menembus badan. Kerudung dirapikan `selimut` di `tubuh.js` saat model dibuat, jadi selalu menutup bahu dan ikut lengan.

Hujan terdiri dari garis tetes dekat, dua tirai jauh, dan riak serta percikan di tanah. Semuanya dihitung di shader dan berhenti di bawah atap memakai peta ketinggian `atap()` dari `pantul.js`.

## Bagian 3D di dinding dan atap

Dinding gedung dan rumah tetap satu bidang datar yang gambarnya prosedural. Di sekitar kamera, `src/rinci.js` menempelkan benda sungguhan di atas gambar itu: bingkai dan topi jendela, balkon, teralis, tenda, papan nama, AC, lis lantai, tiang, tangki air, bubungan, talang, antena, dan jemuran.

- **Pola dinding pas di antara sudut.** `walls()` di `worker.js` (gedung) dan `house()` di `cityshader.js` (rumah) menarik pola supaya jumlah petaknya bulat di tiap dinding. Ukuran petak tiap gaya ada di `PETAK` (`worker.js`); GLSL-nya dibuat dari tabel yang sama. Tanpa ini jendela terpotong di sudut dan bagian 3D tidak jatuh di jendelanya. Sumbu datar selalu bertambah ke kanan orang yang melihat dinding itu.
- **Keputusan acak yang sama di dua tempat.** Letak pintu, tirai besi, dan warna papan ditentukan `hb(x, y, biji)` dari bilangan bulat. Versi GLSL ada di `cityshader.js`, versi JavaScript di `shared.js`, dan hasilnya harus sama persis.
- **Tujuh bentuk dasar** (`bentuk()`: kotak, kusen, jeruji, tenda, tangki, pipa, lengkung), masing-masing satu mesh ber-instance, jadi seluruh kota hanya menambah tujuh panggilan gambar. Satu salinan 24 angka; isinya dijelaskan di atas `VPR`. Semua bahan memakai satu shader (`bahan()` di `FPR`), dipilih lewat `kode(bahan, varian, kelas)`.
- **Ikut runtuh.** Tiap salinan menyimpan pusat panel dan lepasnya panel yang ditempeli, lalu bergerak dengan `gerak` yang sama dengan panelnya. `segarkan()` menyalin ulang nilai itu bila versi atribut `aRel` (gedung) atau `iT` (rumah) berubah. Papan, AC, dan tenda di dinding yang rusak menggantung miring.
- **Datang dan pergi.** Gedung dibagi kubus 32 m (`kisi` dari `Panels.out()`), rumah memakai kotak 50 m yang sudah ada. Yang terdekat dibuat lebih dulu, sekitar 1,6 ms tiap frame. Jaraknya `rin` di `QUAL`; bagian kecil hanya sampai setengahnya. Bagian mengempis rata ke dinding di dekat batas (`uRin`), dan gambar yang digantikannya disembunyikan oleh `rinci()` di shader dinding.
- **Tulisan papan toko** digambar sekali ke satu tekstur oleh `lembarPapan()` di `src/rupa.js`: 28 papan mendatar dan 16 tegak, kata umum tanpa merek. `papan()` di shader mewarnainya.
- Menara dengan resep sendiri (`t.build`) sudah punya bentuk rinci dan dilewati.

## Rumput dan lantai luar

`src/rumput.js` menanam helaian rumput 3D di sekitar kamera.

- **Peta bidang rumput.** Lapisan tanah, bidang taman (`mA`), jalan (`mG`), dan lantai menara digambar ulang dari atas ke satu peta kecil: kerapatan, tinggi, dan bagian yang rebah. Peta mengikuti kamera dan digambar lagi hanya saat kamera cukup jauh bergeser, petak kota baru dimuat, atau tanah retak. Jadi rumput tidak tumbuh di jalan, plaza, atau di dalam gedung.
- **Tiga lapis helaian**: rapat di dekat kamera, lebih jarang di tengah, lebar dan jarang di kejauhan. Tiap petak yang tidak berisi rumput dilewati memakai salinan kecil peta itu (`ada`).
- **Shader helaian** menghitung cahaya per titik: matahari, cahaya yang menembus daun, bayangan, langit, lampu kota, senter, abu, dan lumpur. Helaian condong mengikuti `angin(titik)`, menyibak di dekat kaki (`uKk`), dan rebah di bekas injakan.
- `fx.decal` memanggil `rumput.jejak(...)`: retakan membuat tanah gundul, jejak kaki hanya merebahkan. `fx.bersih()` mengembalikannya.
- Warna dan pembagian lahan (`LAHAN`: `lahan`, `warnaRumput`, `tanahRumput`) dipakai juga oleh tanah di `city.js`, supaya batas antara helaian dan tanah di kejauhan tidak tampak.
- Tanah berumput menulis alfa di atas 1 ke layar. Pantulan (`mSR`) membacanya sebagai permukaan yang tidak memantul.

`src/lantai.js` berisi pola bata paving (`paving`) untuk plaza dan jalan setapak, serta pelat beton (`pelat`) untuk apron dan dermaga.

## Kali, kolam, jembatan, dan kanstin

`src/tepian.js` (dijalankan di pekerja latar, tanpa Three.js) mengubah bidang air dan jalan dari data peta menjadi bentuk 3D. `src/kali.js` menggambarnya.

| Bagian | Cara kerja |
| --- | --- |
| Tinggi air dan dasar | `AIR`: kali −1 dan dasar −2,6; kolam taman −0,35; kolam renang −0,3. `airDi(W, x, z)` menjawab "ada air di sini?" untuk fisika. `j` bernilai 0 di atas jembatan dan dermaga. |
| Lubang di tanah | Tanah tetap satu bidang datar. `mTanda` menandai air di stensil lebih dulu, lalu bahan tanah (`LUBANG`) tidak digambar di sana. Urutannya: tanda, air, dinding, tanah, kanstin. |
| Dinding | Batu kali, turap, atau beton menurut acakan, dengan bekas lumut di garis air. |
| Jembatan | Jalan yang melintasi air diberi balok, sisi, dan pagar. Jalan yang menjulur dari petak sebelah diambil dari `assets/lintas.json`. |
| Persimpangan | `simpang` di `src/worker.js` menyambung ujung jalan yang tidak tepat bertemu dan membulatkan sudutnya. |
| Kanstin | Batu tepi 16 cm di jalan besar, hitam putih di jalan utama, terputus di zebra cross dan mulut jalan. |

`airDi` memakai ulang satu objek hasil. Salin nilainya bila perlu disimpan sebelum memanggilnya lagi.

## Konser dan kerumunan

`Konser` di `src/konser.js` adalah sutradaranya. Tiap frame ia menghitung ketukan `b`, lalu membagikannya ke penampil, layar, lampu, penonton, dan lagu.

| Modul | Tugas |
| --- | --- |
| `stadion.js` | Bentuk stadion, panggung tengah dengan empat jalur beserta pagar dan batas penonton, letak kursi, dan `UNDAK`: tinggi pijakan dihitung langsung dari rumus barisnya karena sel tabrakan 1 m terlalu kasar untuk anak tangga |
| `ramai.js` | `Ramai` menggambar tiap gugus orang sekali panggil. Yang dekat (`n3` orang) memakai badan 3D, sisanya papan bergambar orang yang sama dari segala arah. Goyang, loncat, menyibak (`uUsik`), dan bubar (`uKt`) dihitung di shader |
| `penampil.js` | Tujuh badan manusia dari `tubuh.js` dengan pose dari ketukan, mulut yang ikut menyanyi, dan perpindahan formasi |
| `layar.js` | Kubus LED di atas panggung TTS memakai satu tangkapan kamera untuk keempat sisi. Efek galaksi di layar dan lantai memakai fungsi yang sama dari `shared.js` |
| `sorot.js` | Berkas lampu, laser, konfeti, kembang api; semuanya menambah cahaya tanpa menulis kedalaman |
| `gubah.js`, `lagu.js` | Lagunya dihitung di pekerja latar per delapan birama, lalu disambung tepat di ketukan memakai jam suara. Bila suara mati, ketukan maju dengan jam gim |
| `halaman.js` | Lapak, antrean, spanduk, dan letak orang di halaman |

Semuanya disusun bertahap (`susun`) saat pemain mendekat dan disembunyikan saat jauh. `uKsr`, `uKsC`, dan `uKsB` membawa letak, warna, dan ketukan konser ke bahan lain, jadi tribun, halaman, dan dinding luar ikut berwarna.

`guncang()` dipanggil saat ada ledakan atau runtuhan di dekat stadion, `bubarkan()` mengosongkannya, dan `pulih()` memulai lagi.

## Videotron

`src/iklan.js` melukis semua iklan ke satu lembar tekstur berisi 4 × 4 kotak: tiap iklan punya satu kotak gambar dan satu kotak tulisan. `Videotron` di `src/videotron.js` menggambar semua layar kota dalam satu panggilan, dengan dua sumber letak:

- **Layar di gedung.** Alat `layar` di `kawasan.js` mencatat tiap layar LED di `t.vt` saat bangunan dibuat, jadi gedung ikonik baru yang memakai alat itu langsung ikut memutar iklan.
- **Yang berdiri sendiri.** Daftar `TITIK`: tiang dua sisi di trotoar dan papan tegak di plaza. Masing-masing adalah bangunan kota biasa (`videotronKota`), sehingga bisa ditabrak dan diruntuhkan.

Shadernya menyusun gambar dan tulisan menurut bentuk layar (menyamping di layar lebar, bertumpuk di layar tegak), menambahkan latar bergerak, lalu mengganti tayangan tiap 7,2 detik. `uAda` memuat keadaan tiap bangunan: 1 utuh, di bawah 0,7 rusak (baris bergeser, sebagian modul mati), 0 roboh. Titik sudut layar digeser sedikit ke arah kamera supaya tidak berebut kedalaman dengan dinding di belakangnya. Malam hari, warna iklan yang sedang tayang ikut jatuh di tanah di depan layar.

## Robot dan manusia

- **Macan Wojo dan Gatot Wesi**: mesh dari `assets/robots.json`, dianimasikan `mech.js` dengan IK kaki.
- **Robot lain**: geometri disusun kode lewat `rakit.js` (`prof`, `panel`, `cyl`, `bolt`, `hose`). `ubah.js` menambah pelat bodi yang menjadi zirah saat berubah wujud.
- **Manusia**: `tubuh.js` dan `wajah.js` memahat badan di Worker (`pahat.js`), sekitar 170 ribu segitiga untuk pemain. Pahlawan adalah turunannya dengan zirah, kain, dan jubah yang disimulasikan.

Tanda hidup semua karakter berasal dari `src/hidup.js`. Kelas `Nyawa` menghitung kedipan, lirikan, napas, rasa lelah, dan badan yang bekerja seperti pegas: mengangguk saat mengerem, menekuk saat mendarat, miring saat didorong. Fungsi `rasa` membaca keadaan pemain (laju menurut arah badan, silau, kerasnya pendaratan, kamera yang ditatap).

- Bentuk wajah pilihan pemain digeser di shader (`wajahP` di `wajah.js`, seragam `uMj`, `uMk`, `uMl`) sesudah kelopak dan sebelum tulang, jadi rambut, hijab, dan kacamata ikut dengan sendirinya. Warna kulit wajah tetap digambar menurut titik asalnya (`vL`), sehingga alis dan bibir tidak bergeser dari tempatnya. Bila `uMl.w` 0 (warga, penampil) langkah ini dilewati.
- Kelopak manusia digeser di shader (`HIDUP_VP` di `wajah.js`). Sudut gesernya tersimpan sebagai pecahan nomor bahan di atribut `aM`.
- Kelopak robot adalah pelat baja yang digambar di atas mata: bahan 40 (mata) dan 41 (anak mata) di `rakit.js`, bahan 9 di `mech.js`. Watak tiap robot ada di `WATAK`.
- Warga berkedip dan bernapas menurut benihnya di kartu grafis (`hidupW` di `tubuh.js`). Yang berdiri dekat menoleh ke kamera.

| Karakter | Segitiga |
| --- | --- |
| Macan Wojo / Gatot Wesi | 81 ribu / 53 ribu |
| KARVANTH / SULUHAN | 77 ribu / 90 ribu |
| CAKRABAYU / KALAGENI | 82 ribu / 102 ribu |
| NAWASENA robot / tank | 64 ribu / 81 ribu |
| Manusia / pahlawan | 173 ribu / 166 ribu |
| WALUKU | 43 ribu |

## Senjata warga

`RJ.sj` (`Persenjataan` di `src/senjata.js`) bekerja di dalam gerak manusia, bukan sesudahnya, supaya tangan dan laras tidak pernah tertinggal satu frame:

1. `mulai(dt)` membaca tombol, mencari titik yang ditunjuk bidikan (`sinar`), dan menentukan arah badan. Hasilnya `null` kalau senjata sedang disimpan.
2. `kaki(...)` menyesuaikan langkah: maju, mundur, atau menyamping sambil membidik.
3. `pose(R, ...)` dipanggil setelah gaya jalan dan sebelum tulang dihitung akhir. Letak senjata ditentukan dulu, lalu kedua tangan meraih pegangannya (`R.raih`, `genggam`).
4. `tembak(dt)` berjalan setelah badan jadi, jadi mulut laras yang dipakai adalah yang terlihat.
5. `update(dt)` menggerakkan roket, granat, selongsong, dan sinar.

`sinar(o, d, max)` adalah garis halus untuk peluru: tanah, air, menara, rumah, kendaraan (kotak badan dan kabin), pesawat, kapal, dan robot yang diparkir, lengkap dengan arah permukaannya. `city.ray` lebih kasar dan dipakai robot. Peluru, laser, dan pedang tidak memanggil `city.blast`; hanya roket, granat, dan jurus belah tanah yang merusak bangunan.

`Bekas` (`src/bekas.js`) menggambar semua lubang, retak, jelaga, dan sayatan dalam dua panggilan: satu mengalikan warna di bawahnya, satu menambah pijar. Alfa sasaran dibiarkan karena dipakai pantulan. `Kilas` menggambar jejak peluru.

## Kualitas dan kelancaran

`QUAL` di `src/env.js`:

| | Ringan | Rendah | Sedang | Tinggi |
| --- | --- | --- | --- | --- |
| Skala piksel maksimum | 1 | 1 | 1,25 | 1,6 |
| MSAA / oklusi | 0 / tidak | 0 / tidak | 2 / ya | 4 / ya |
| Peta bayangan: diri, dekat, kota, jauh | 512, 512, 1024, tidak ada | 768, 768, 1536, tidak ada | 1024, 1536, 3072, 2048 | 2048, 2560, 4096, 4096 |
| Peta atap: ukuran, jangkauan | 256, 400 m, tanpa pantulan | 384, 400 m, tanpa pantulan | 768, 520 m | 1024, 680 m |
| Jarak rumah / pohon | 800 / 20 m | 1.100 / 260 m | 2.000 / 380 m | 3.000 / 520 m |
| Mobil / warga | 70 / 70 | 120 / 130 | 230 / 320 | 340 / 560 |
| Menara rinci, jaraknya | 8, 300 m | 14, 420 m | 30, 650 m | 50, 900 m |
| Shader | versi pendek | lengkap, bayangan 4 contoh | lengkap | lengkap |

### Memilih tingkat

`src/mutu.js` menentukan tingkat sebelum modul lain dimuat, karena isi shader disusun menurut tingkatnya. Berganti tingkat berarti memuat ulang halaman. Urutannya: `?q=` di alamat, pilihan pemain (`rj_q`), tingkat otomatis yang tersimpan (`rj_qo`), lalu `ukurGpu()`: menggambar satu shader hitung di kanvas kecil selama puluhan milidetik, sekali saja. `tingkatUntuk()` mengubah angkanya menjadi tingkat. Uji: `node tools/uji/mutu.mjs`.

Bila resolusi sudah turun tetapi gerakannya tetap berat, `kurangi()` di `src/main.js` memendekkan jarak pandang dan menyepikan jalan sampai tiga kali tanpa memuat ulang. Kalau masih berat juga dan pemain belum pernah memilih sendiri, `turunkan()` menyimpan tingkat di bawahnya untuk kunjungan berikutnya.

### Tingkat Ringan

`RINGAN` bernilai benar di tingkat ini. Yang berbeda:

- **Sisipan shader berakhiran R.** Di `std()`, `fpR`, `fcR`, `frR`, `fnR`, `feR`, dan seterusnya menggantikan pasangannya. Dinding gedung (`FP_R` di `src/cityshader.js`) menggambar jendela rata tanpa ruangan di baliknya, dengan satu contoh derau dan tanpa `discard`. Karena pecahannya tidak dilubangi, vertex shader menciutkan pecahan yang lebih besar dari 6,5 m (`PECAH`) dan menyingkirkan yang berada di kawah (`kawah`); jalan punya `fcR` sendiri di `src/city.js`; `PAVING`, `AIR_JALAN`, dan `PANTUL` memakai fungsi bernama sama yang isinya pendek.
- **Cahaya.** Langit dan pantulannya dihitung dengan rumus (`LANGIT_R` di `src/shared.js`), jadi tidak ada peta pantulan yang harus disusun ulang. Kilau matahari memakai rumus pendek. Kilat ledakan hanya lewat `uFlash`, tanpa lampu titik.
- **Bayangan.** Satu contoh per lapis. Badan pemain dan benda bergerak digambar bergantian, tiap frame satu.
- **Segitiga.** Badan pemain sepertiganya, pohon jauh berupa gambar datar, permukaan tanah berpetak dua kali lebih lebar, tanpa bagian 3D di dinding (`rin` 0).

Shader baru yang berat sebaiknya punya versi R. Semua uji bisa dijalankan di tingkat ini dengan `MUTU=ringan`, misalnya `MUTU=ringan node tools/uji/jalan.js wujud 480 270`.

### Resolusi yang menyesuaikan

Pengatur resolusi di `perf()` memakai `Kinerja` dari `src/senja.js`. Tiap 50 frame dinilai sekali: skala turun setelah tiga periode yang tersendat (di atas 18,2 ms dengan lebih dari 4 frame lambat), dua periode di atas 23 ms, atau satu periode di atas 34 ms, dan pulih setelah dua periode stabil di bawah 18,6 ms. Batasnya 50–100% dari resolusi internal tiap tingkat. Jeda panjang dan waktu memuat dilewati. Dua hal dijaga supaya tidak mengganggu: skala yang barusan terbukti terlalu berat baru dicoba lagi 20 detik kemudian (berlipat dua tiap kali gagal), dan bila sudah turun jauh tanpa hasil (`percuma`: prosesor yang lambat, atau layar yang dibatasi 30 gambar per detik) ketajamannya dikembalikan. Mengganti ukuran kanvas mengosongkan isinya, jadi `perf()` berjalan sebelum menggambar dan `env.kosong` menandai kanvas yang belum digambar ulang, misalnya saat layar diputar di menu jeda. Kualitas Sedang dan Tinggi mempertahankan ukuran keluaran minimal satu piksel per piksel CSS dan menyaring tepi kontras di tahap akhir.

Yang tidak digambar karena tidak akan terlihat:

- **Kendaraan dan warga di luar layar.** `env.pandang()` mencatat bidang layar sesudah kamera ditempatkan, `env.tampak(x, y, z, r)` memeriksanya. Yang di luar layar tetapi dekat hanya digambar bentuk ringannya ke peta bayangan.
- **Badan yang terlalu rinci untuk jaraknya.** `ringkas()` di `src/bayang.js` menggabungkan titik yang berdekatan, dipakai untuk warga di atas 75 m dan pengendara motor yang jauh.
- **Bayangan manusia** memakai titik yang sama dengan sepertiga segitiganya: `jarang()` di `src/tubuh.js` membuat indeksnya, `pembayang()` di `src/pahat.js` memasangnya di lapisan 3 yang hanya dilihat kamera bayangan.
- **Tiang lampu** di dalam 120 m memakai bentuk rinci dan membayangi jalan (`lampuDekat()` di `src/city.js`); sisanya bentuk sederhana.
- **Jalan di belakang kamera.** `Rib.out` di `src/worker.js` membagi jalan tiap petak jadi empat bagian yang dipotong tepat di garis tengahnya, dan `Rib.tutup` membuang tutup persimpangan yang bertumpuk.
- **Puing** baru digambar sesudah ada yang pecah.
- **Kotak gedung di luar layar.** `sekat()` di `src/worker.js` mengurutkan segitiga panel tiap petak menurut kotak 7 × 7, dan `city.sekat()` memilih kotak yang tampak tiap frame lewat `geometry.groups`. Saat peta bayangan digambar, kotaknya dipilih menurut jarak, karena gedung di belakang kamera tetap membayangi.
- **Lampu ledakan yang padam** tidak dihitung di shader (`directLight.visible`).

Yang bisa membuat gerakannya tersentak, dan cara mencegahnya:

- **Shader yang baru disusun saat pertama terlihat.** `Hangat` di `src/hangat.js` mencari semua bahan di adegan, termasuk yang masih tersembunyi, dan menyusun shadernya lebih dulu bersama pasangan bayangannya. Layar pembuka menunggu tanpa membeku sampai yang terlihat siap, di balik latar buram `#muka`; sisanya menyusul sedikit demi sedikit. Bahan yang tidak berada di `env.scene` (partikel di `asap.js`, helaian rumput, bahan satu layar) didaftarkan lewat `lain`, `titipan`, dan `layar` di `src/main.js`.
- **Bangunan yang dirakit sekaligus.** `city.rakit` adalah antrean: satu petak atau satu gedung ikonik per frame. Bentuk pesawat dan kapal (`Armada`) dirakit selama layar pembuka. Penonton dan panggung konser disusun oleh `susun()` dan `pasang()` di `src/konser.js`, keduanya berhenti di tiap `yield`.
- **Mencari jenis tanah.** `petakTanah()` di `src/worker.js` membagi segitiga jalan dan lahan ke kotak 40 × 40 per petak, jadi `city.bahan()` hanya memeriksa beberapa segitiga.
- **Sampah memori.** Kendaraan dibuat lewat `kendaraan()` di `src/traffic.js` supaya semua punya bentuk objek yang sama, dan daftar kerja tiap frame dipakai ulang.

Patokan sebelum menambah beban: satu adegan kota pada kualitas Sedang sekitar 200 sampai 300 panggilan gambar dan 1,5 sampai 3 juta segitiga; saat Jakarta satunya terlihat sekitar 400 dan 4 juta. Hindari membuat objek baru tiap frame dan membaca balik dari GPU.

## Alamat dan penyimpanan

| Parameter URL | Fungsi |
| --- | --- |
| `q=ringan\|rendah\|sedang\|tinggi` | Kualitas |
| `jam=0..24` atau `t=pagi\|siang\|senja\|magrib\|malam` | Waktu |
| `at=x,z,arah` | Titik mulai, arah dalam radian |
| `ajar` | Tampilkan tutorial lagi |
| `manual` | Putaran gim dikendalikan uji |

Pilihan pemain disimpan di `localStorage` dengan awalan `rj_`: kualitas, jam, sensitivitas, suara, favorit, dan rakitan robot.

## Server

`wrangler.jsonc` menyajikan repo ini sebagai aset statis di Cloudflare. Hanya `/analytics` dan `/api/*` yang melewati `worker/index.js`, dan catatannya disimpan di Durable Object SQLite. `src/catat.js` mengirim ringkasan tiap 45 detik tanpa cookie, dan diam di localhost, di mode `manual`, dan di browser otomatis. Karakter atau simulasi baru harus ditambahkan ke `KARAKTER` atau `SIMULASI` di worker, kalau tidak catatannya dibuang. Mencoba lokal: `npx wrangler dev --var AKUN_AWAL:uji:sandi-uji-123`.

### Dunia bersama

Satu Durable Object `Dunia` (`worker/dunia.js`) memegang semua sambungan WebSocket di `/api/dunia`. Aturannya di `worker/ruang.js`, yang tidak bergantung pada Cloudflare supaya bisa diuji dengan Node.

- **Gerak.** Pemain mengirim keadaannya beberapa kali per detik, lebih jarang saat sendirian atau diam. Server mengumpulkannya tiap `ATUR.jeda` milidetik dan hanya meneruskan pemain yang berjarak kurang dari `ATUR.dekat` meter. Semua orang dikirim ke peta tiap 3 detik. Di layar, gerak pemain lain digambar terlambat `TUNDA` detik supaya mulus.
- **Badan.** Pemain lain memakai kelas robot yang sama, dipinjam dari `kolam`. Jumlah yang digambar rinci dibatasi `BADAN` menurut kualitas; selebihnya hanya nama dan titik di peta.
- **Kerusakan.** Bangunan yang roboh dicatat sebagai himpunan per petak: jenis, nomor, arah, dan cara jatuh. Karena berupa himpunan, urutan pesan tidak berpengaruh dan laporan ganda diabaikan. Petak `M` berisi menara. Kerusakan diminta saat petaknya dimuat, lalu dipasang lewat `city.terapkan`.
- **Nyawa.** Layar penyerang menentukan siapa yang kena (`Luka.ledakan`, `sinar`, `di` di `luka.js`), karena yang ia lihat sudah terlambat `TUNDA` detik. Serangannya dikumpulkan 0,12 detik lalu dikirim sebagai pesan `k`. Server (`serang` di `ruang.js`) memeriksa jarak dan kebal, membatasi kerusakan, menyimpan angkanya, lalu mengabarkan `n` ke semua orang. Nyawa yang pulih sendiri tidak dikirim: kedua sisi menghitungnya dengan `nyawaKini`. Yang tumbang memilih tempatnya sendiri dan mengirim `h`; kalau tidak ada kabar, server membangunkannya setelah `NYAWA.lupa`.
- **Kiriman langit.** Tidak ada pesan terjadwal: `kiriman(k)` menghitung waktu, tempat, dan isi dari nomor kiriman, dan semua layar memakai jam server yang dikirim di `halo` (`Langit.kini`). Server hanya memutuskan siapa yang mengambil (`d`), lalu menyimpannya supaya tahan dibangunkan ulang. Senjata yang dipakai dikabarkan dengan `w`, tembakannya dengan `s`; di layar lain tembakan itu hanya gambar, kerusakannya tetap lewat `k`.
- **Pemulih Kota.** Pembawanya mengirim `u`; server menghapus kerusakan hari ini dan mengabarkan `pulih` dengan nomor serta letak pembawanya. Di layar, `kotaBaru()` langsung mengutuhkan semuanya, lalu gedung yang dekat (`City.rebah`) ditulis roboh lagi di tekstur keadaan bangunan dan waktunya diputar mundur. Fisikanya sudah utuh sejak awal. Yang batal dipakai dikabarkan dengan `b`.
- **Kunci bidikan.** Seluruhnya di layar sendiri (`src/kunci.js`), server tidak tahu siapa mengunci siapa. Saat terkunci `aimRay()` mengarah ke badan sasaran, kamera diputar halus ke sana, dan peluru `fx.shoot` membelok lewat `fx.kejar`. Peluru yang hanya gambar dari pemain lain bertanda `semu`, jadi tidak ikut mengejar.
- **Badan bundas.** Bahan yang punya seragam `uLuka` mendapat sisipan `LUKA_C` di `std()`: gosong, baret, bara di tepinya, kilat saat kena, dan perisai. Seragamnya milik tiap badan, jadi pemain lain dengan robot yang sama bisa berbeda kerusakannya. Saat main sendiri nilainya 0 dan sisipannya dilewati.
- **Pemulihan.** Alarm Durable Object menghapus catatan tiap bencana berkala selesai (`cekBala`) dan tiap tengah malam WIB (`cekHari`), dan semua layar menerima `pulih`.
- **Bencana berkala.** Server tidak mengirim apa pun soal bencananya: `bala(n)` di `src/bala.js` menghitung jenis, tempat, dan gelombang dari nomor urut waktunya. `serempak` menjalankan `m_<jenis>` dari titik acuan yang sama, bukan dari letak pemain, dan `Math.random` diganti sebentar dengan angka acak tetap. Nasib tiap bangunan (`nasib`) memulai angka acaknya dari benih gelombang, nama petak, dan nomor bangunan, jadi hasilnya sama walau petaknya dimuat pada waktu berbeda. Aturan semua gelombang disimpan di `GL` supaya petak yang baru dimuat ikut menyusul.
- **Kerusakan bencana tidak dilaporkan** ke server (`sunyi`), karena semua layar menghitung hasil yang sama. Kecualinya tornado, yang jejaknya mengikuti waktu tiap layar.
- **Obrolan** (`c`) dan kabar tumbang (`x`) dikirim ke semua orang. Isinya selalu dicetak dengan `textContent`. Pesannya disimpan di tabel `obrolan` milik Durable Object; kalau penyimpanannya menolak, pesan tetap sampai ke yang sedang ada. Halaman yang lebih lama diminta dengan `o`.
- **Jatah.** Pesan per pemain dan jumlah bangunan per detik dibatasi. Pengirim yang membanjiri diputus. Alamat IP hanya disimpan sebagai sidik harian untuk membatasi jumlah sambungan per jaringan.
- **Buku tamu.** `Kunjungan` di `worker/kunjungan.js` mencatat tiap kunjungan dan penolakan di SQLite milik `Dunia`. Yang terputus lalu masuk lagi dalam 2 menit dihitung satu kunjungan. Tanda masih ada ditulis tiap 2 menit, jadi lamanya tetap benar kalau server mati mendadak. Pencatatan yang gagal tidak pernah menghalangi pemain (`aman` di `dunia.js`). Nama dibuang setelah `SIMPAN_NAMA` hari; angka hariannya tetap ada.
- **Layar depan.** `Depan` di `src/depan.js` bertanya ke `/api/depan` tiap 15 detik, hanya selama layar depan terlihat. Jawabannya `{ nama, main }`: nama yang sedang ada (`Ruang.daftar`) dan jumlah permainan (`Catatan.totalMain`). Worker menyimpannya 5 detik dan 1 menit supaya Durable Object jarang dibangunkan. Jumlah permainan disimpan sebagai satu angka di tabel `meta`, dijumlahkan sekali dari catatan harian lalu ditambah oleh `catat`. Bagian yang gagal dibaca menjadi `null` dan disembunyikan.
- **Galat sambungan** datang dari tiga tempat: penolakan oleh aturan server (`tolak`), galat Durable Object seperti jatah harian habis (`jenisGalat` di `worker/index.js`), dan laporan gim (`selidik` di `bersama.js`) yang ditunda di `localStorage` bila jaringannya sedang putus. Dasbor menggabungkannya di `/analytics/data`.
- **Biaya.** Sambungannya memakai mode tidur, jadi dunia yang kosong tidak memakai waktu server.

Mencoba di komputer sendiri: `npx wrangler dev`, lalu buka gim dengan `?dunia=ws://localhost:8787/api/dunia`. Alamat ini hanya diterima untuk localhost.

Formulir dukungan mengirim jenis, pesan, dan ID acak per kiriman ke `/api/masukan`. Pesan terpisah dari sesi dan hanya bisa dibaca lewat `/analytics/data` setelah masuk. Uji penyimpanan lokal menggunakan `node tools/uji/masukan.mjs` dengan SQLite di memori.

## Uji

| Skrip di `tools/uji/` | Yang diperiksa |
| --- | --- |
| `semua.js` | Menjalankan semuanya, 4 sekaligus; kata di belakangnya menyaring nama |
| `kapal.js` | WALUKU, luar angkasa, pulang, ganti karakter |
| `tampilan.js` | Klik menu sungguhan, tata letak beberapa ukuran layar; `T=ketik` papan ketik |
| `bencana.js` | `J=gempa,...` mulai, hentikan, laporan, pulihkan |
| `seberang.js` | `B=1..4` menyeberang, kerusakan terpisah, tabrakan |
| `teleport.js` | Kamera tidak menempel setelah teleport |
| `ambil.js` | Mengambil alih mobil dan motor, menabrak, tercebur |
| `udara.js` | Lalu lintas udara, terbang, mendarat, parasut, jatuh ke laut |
| `kereta.js` | Jadwal semua lin, berhenti di stasiun, mengerem untuk pemain, anjlok, palang pintu, rel bebas dari gedung, dua pemain dengan jam perangkat berbeda melihat kereta yang sama |
| `bandara.js` | Satu putaran penuh lalu lintas Soekarno-Hatta tanpa tabrakan, pesawat parkir yang padat dan bisa rusak, pesawat siaga yang diterbangkan |
| `tenang.js` | Pukulan biasa tanpa bola api, jurus tetap heboh, jet sonik tanpa ledakan |
| `laut.js` | `B=1..3` lalu lintas laut, mengemudikan semua kapal, tenggelam, teleport, tsunami |
| `kali.js` | Kali, kolam, jembatan, dan apa yang terjadi saat tercebur |
| `senjata.js` | Senjata warga: genggaman, bidikan, peluru, kapan disimpan |
| `wujud.js` | GUNTUR dan daftar karakter: berubah wujud, semua jurus, langit pulih setelah badai, tampilan tersimpan, dan karakter lama yang sudah dihapus tidak merusak simpanan |
| `lintang.js` | LINTANG: lari di jalan dan air, menembus dinding tanpa merusak, menaiki menara, waktu lambat, terjangan, pusaran |
| `silau.js` | Jurus tidak memutihkan layar dan tidak meninggalkan bercak hitam; `K=macan,...` |
| `bersama.js` | Dunia bersama dengan tiga pemain sungguhan di browser: badan, gerak, kendaraan, kerusakan yang sama, larangan bencana, sambung ulang, tengah malam |
| `rias.js` | Kustom Manusia: semua pilihan membentuk badan yang sehat, geser wajah, syarat gender, acak, simpan, dan tampak sama di layar pemain lain |
| `langit.js` | Kiriman langit: kapal yang sama di dua layar, berebut kapsul, memakai kesepuluh senjata, habis dan kedaluwarsa; `T=i/n` memeriksa tempat mendarat |
| `pemulih.js` | Pemulih Kota dengan dua pemain: siapa saja boleh mengambil, gedung bangkit di kedua layar, sekali pakai, kembali ke kapsul |
| `kunci.js` | Kunci bidikan: memilih, berpindah, kamera dan tembakan yang mengikuti, terhalang gedung, lepas sendiri, tombol layar sentuh |
| `nyawa.js` | Dua pemain saling serang: perisai, pukulan, peluru jauh, senapan warga, badan bundas, tumbang, tombol terkunci, muncul lagi di tempat ikonik |
| `sambungan.js` | Gagal menyambung: pesan menurut sebabnya, sabar di jaringan lambat, laporan yang menyusul |
| `depan.js` | Layar depan: jumlah permainan dan daftar pemain online, ringkasan nama, tata letak di 10 ukuran layar, server bermasalah |
| `kunjungan.mjs` | Buku tamu dunia bersama dan galatnya di dasbor, dengan SQLite di memori |
| `musibah.js` | Bencana berkala dengan dua pemain dan satu yang datang terlambat: `J=nuklir,gempa,...`; yang roboh harus sama persis, lalu pulih |
| `tank.js` | NAWASENA berubah jadi tank dan kembali, melaju, berputar di tempat, membidik, ketiga senjatanya, dan Terjang |
| `pindah.js` | Yang tumbang terkunci dan dijemput di dua layar, lalu efek teleport semua karakter mengembalikan badan ke ukuran semula |
| `obrolan.js` | Mengetik tanpa menggerakkan robot, saringan, jatah, bisukan, catatan menang kalah, riwayat per halaman |
| `pahat.js` | Penampilan Manusia tetap berganti walau pekerja pemahatnya gagal dimuat, macet, atau antreannya penuh |
| `panel.js` | Panel bencana di HP mengecil jadi ikon dan tidak menimpa tombol, obrolan, atau peta |
| `ruang.mjs` | Aturan server dunia bersama, tanpa browser dan tanpa Cloudflare |
| `mutu.mjs` | Pemilihan tingkat kualitas otomatis, tanpa browser |
| `masukan.mjs` | Penyimpanan masukan pemain, akses dasbor, dan isi layar depan, tanpa browser |
| `konser.js` | Konser GBK: penonton, penampil, senjata dititipkan, naik ke tribun, bubar saat diserang; `K=gatot` untuk robot |
| `lampu.js` | Cahaya malam: lampu jalan menerangi aspal, padam saat roboh dan saat siang, senja berangsur, lampu taman dan tiang sorot tidak di jalan, air, atau gedung |
| `mata.js` | Penyesuaian terang: mati di hangar, bertahap saat gelap mendadak, langsung pas sesudah teleport, tempat teduh dibuka |
| `asap.js` | Debu dan benturan: lapisan debu hanya hidup selama ada debu, warna debu menurut tanah, cipratan saat basah, kaca dan bekas di dinding, kualitas rendah |
| `iklan.js` | Videotron: jumlah, letak yang aman, ajakan pasang iklan, rusak, padam, pulih; `LIHAT=1` mencetak tiap letak |
| `dukung.js` | Lembar Dukung pengembang; `ASLI=1` memeriksa gambar yang benar-benar terpasang |
| `zoom.js` | Halaman tidak bisa membesar di HP dan desktop |
| `kinerja.js` | Waktu CPU per frame |
| `bingkai.js` | Waktu gambar, panggilan, dan segitiga di beberapa tempat |
| `hangat.js` | Shader disiapkan sebelum dipakai: berjalan jauh, ganti karakter, dan efek tidak menyusun shader baru |
| `pembuka.js` | Layar pembuka dengan putaran gim sungguhan: gambar pertama menunggu shader tanpa membeku |
| `kualitas.mjs` | Kapan resolusi turun, pulih, atau dibiarkan, di perangkat tiruan; tanpa browser |
| `laju.js` | Saat resolusi berganti atau layar diputar, layar tidak pernah berkedip kosong |
| `dokumen.js` | Nama berkas dan fungsi di dokumen masih ada di kode |
| `foto.js`, `potret.js` | Membuat gambar, bukan uji |
| `jalan.js` | Penjalan satu skrip: server lokal, Chromium, mode manual |

Uji berjalan dengan WebGL perangkat lunak, jadi angka `kinerja` hanya untuk membandingkan sebelum dan sesudah di mesin yang sama.
