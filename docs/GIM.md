# Isi gim

Raksasa Jakarta adalah gim jelajah bebas tanpa misi dan tanpa kalah. Pemain memilih karakter, menjelajahi Jakarta dan Kepulauan Seribu, merobohkan gedung, menjalankan simulasi bencana, atau terbang ke luar angkasa. Semua bangunan bisa dipulihkan kapan saja.

![Macan Wojo di Bundaran HI](gambar/bundaran-hi.jpg)

## Karakter

Kecepatan dalam meter per detik (kalikan 3,6 untuk km/jam). Sumber: `SPEC` dan `URUT` di `src/player.js`.

| Tombol | Karakter | Tinggi | Jalan / lari / ngebut | Terbang / kencang | Ciri |
| --- | --- | --- | --- | --- | --- |
| 1 | Macan Wojo | 12,5 m | 13 / 44 / 82 | 62 / 165 | Harimau baja, paling cepat di darat |
| 2 | Gatot Wesi | 17,5 m | 9,5 / 29 / 62 | 72 / 185 | Kesatria baja bergaya wayang |
| 3 | KARVANTH | 9,4 m | 8 / 37 / 72 | 52 / 130 | Harimau Sumatra, lompatannya paling tinggi |
| 4 | SULUHAN | 17,5 m | 6,5 / 23 / 62 | 66 / 190 | Kesatria Garuda bersayap bilah |
| 5 | CAKRABAYU | 17 m | 9 / 30 / 66 | 76 / 190 | `V` menjadi jet tempur |
| 6 | KALAGENI | 10,8 m | 6,2 / 21 / 52 | 50 / 125 | `V` menjadi mobil balap |
| 7 | Manusia | 1,75 m | 1,45 / 3,6 / 6,8 | tidak | `F` naik kendaraan apa pun di jalan, `E` merekam |
| 8 | GUNTUR | 1,85 m | lari 44 | 46 / 372 | Ksatria badai berpalu |
| 9 | LINTANG | 1,85 m | lari 262 | tidak | Pelari komet; lari di air, menembus dinding, `Spasi` menaiki gedung |
| 0 | WALUKU | kapal | | 190 / 900 | Kapal antarbintang, bisa ke luar angkasa |
| - | NAWASENA | 18,6 m | 5,4 / 18 / 44 | 44 / 120 | Benteng candi bersembilan laras, paling tahan; `V` menjadi tank |
| = | NIKA | 18 m | 8 / 27 / 64 | 71 / 188 | Sepuluh bilah sayap, enam pendorong dan lima laser |
| `[` | Dewa Perang | 9 m | 8 / 29 / 68 | 72 / 180 | Cakar baja dan perisai surya yang membuka saat terbang |

GUNTUR dan LINTANG mulai sebagai warga biasa; `V` mengubahnya menjadi pahlawan. Angka larinya berlaku untuk wujud pahlawan.

Robot bisa dibongkar pasang di hangar (`G`): bagian badan, warna, dan set jadi. Manusia punya kustom sendiri di tiga lembar:

| Lembar | Pilihan |
| --- | --- |
| Wajah | 8 contoh jadi, tombol Acak, gender, 7 bentuk wajah, 10 geseran (`CIRI`), 8 warna kulit dan warna bebas, kumis dan janggut (laki-laki), kacamata |
| Rambut & hijab | pendek, cepak, ikal, berantakan, bergelombang, bob, panjang, kuncir, sanggul; hijab segi empat, pashmina, dan panjang menutup dada; topi, peci; 7 warna rambut |
| Baju & tas | kaos, kemeja, jaket, batik, baju koko, tunik, gamis; motif garis, kotak, bintik; celana panjang, celana selutut, rok panjang, sarung; ransel, selempang, tas bahu, tas pinggang |

Semua pakaian sopan. Yang hanya cocok untuk satu gender (misalnya hijab, gamis, peci, janggut) disembunyikan untuk yang lain, dan diganti sendiri saat gender diubah.

![SCBD malam hari](gambar/scbd-malam.jpg)

## Serangan

Nama di bawah sama dengan yang tampil di layar (`AKSI` di `src/player.js`).

| Karakter | Klik kiri | Klik kanan | Q | E |
| --- | --- | --- | --- | --- |
| Macan Wojo | Cakar | Sabit | Auman | Terkam |
| Gatot Wesi | Pukul | Tinju emas | Rekah | Hujan tinju |
| KARVANTH | Cakar | Sembur | Auman | Napas api |
| SULUHAN | Tebas | Senapan | Kepak | Mercusuar |
| CAKRABAYU | Tebas | Cakra | Beliung | Belah |
| CAKRABAYU, jet | Kanon | Rudal | Sonik | Bom |
| KALAGENI | Gerinda | Lahar | Roda api | Meriam |
| KALAGENI, mobil | Tabrak | Tembak | Donat | Nitro |
| GUNTUR | Palu | Lempar | Badai | Petir |
| LINTANG | Rentetan | Lempar kilat | Waktu lambat | Terjang; `F` Pusaran |
| WALUKU | Plasma | Torpedo | Gravitasi | Ke angkasa |
| Dewa Perang | Cakar | Sabit api | Tornado melesat ke depan dengan cakar berputar | Angkat dan lempar bola surya ke arah bidikan |
| NIKA | Pedang cahaya ungu (dua kali untuk laser) | Laser kecil | Sonik, melesat maju hingga 430 m/dtk | Lima laser dari senapan (merah bertepi putih-biru), pinggul (hijau) dan bahu (kuning) |
| NAWASENA | Hantam | Rudal | Bom | Salvo |
| NAWASENA, tank | Meriam | Beruntun | Terjang | Mortir |

Jurus NAWASENA (`J.nawasena` di `src/jurus.js`): Bom melontarkan dua belas bom yang jatuh makin jauh ke depan, 24 sampai 145 m. Salvo memuntahkan 26 rudal dari delapan laras, lalu satu bom besar dari mulut Kala. Semuanya memakai `luncur` di `src/kendara.js`, paling banyak 30 sekaligus.

Wujud tank (`src/tank.js`, angkanya `TANK`): 79 km/jam, 137 km/jam saat ngebut, 187 km/jam saat Terjang. Badannya bisa berputar di tempat karena kedua rantai bergerak berlawanan, kubahnya mengikuti bidikan, dan rumah serta kendaraan di depannya terlindas. Gedung baru didobrak kalau lajunya di atas 29 km/jam.


![CAKRABAYU sebagai jet](gambar/monas-jet.jpg)

Pukulan biasa (klik kiri) sengaja tenang: percikan, debu, dan sentakan kecil. Yang heboh adalah jurus Q dan E serta senjata dari kiriman langit.

Semua jurus melewati `Dahsyat` (`src/dahsyat.js`). Tingkatnya dihitung dari jari-jari dan kekuatan: makin besar jurusnya, makin lengkap bola api, kubah tekanan, tiang cahaya, tanah terbelah, dan ledakan susulannya, dan makin jauh daya rusaknya (`NAIK`, paling besar 1,42 kali jari-jari dan 1,75 kali kekuatan). Warna dan gayanya ada di `GAYA`.

LINTANG, saat `Shift` ditahan: badannya bergetar menembus rumah dan gedung tanpa merusaknya, air terasa seperti jalan, dan menahan `Spasi` di dinding membuatnya berlari ke atas. Waktu lambat menahan dunia sekitar 6 detik; LINTANG sendiri tetap cepat.

## Dunia bersama

| Dibagi ke semua pemain | Milik masing-masing |
| --- | --- |
| Letak, gerak, wujud, warna, dan kendaraan pemain | Lalu lintas dan warga |
| Rumah, gedung, menara, dan pohon yang roboh | Jam dan cuaca |
| Ledakan jurus pemain lain | Kualitas gambar dan suara |

Paling banyak 60 orang (12 per jaringan). Simulasi bencana dan tombol pulihkan kota ditolak. Kota pulih tiap bencana berkala selesai, dan tiap tengah malam WIB. Nama panggilan 1 sampai 16 huruf; kata kasar diganti nama acak.

Layar depan menampilkan berapa orang yang sedang ada di dunia bersama beserta nama panggilannya, dan berapa kali gim ini sudah dimainkan. Yang main sendiri tidak masuk daftar karena tidak punya nama panggilan. Satu kali dimainkan berarti satu kunjungan yang benar-benar mulai bermain, termasuk main sendiri.

### Bencana tiap 30 menit

Hanya ada di dunia bersama. Jadwalnya di `BALA` dan `SUSUN` (`src/bala.js`).

- Mulai tepat di menit 00 dan 30, berlangsung 10 menit, lalu kota dipulihkan. Semenit sebelumnya ada peringatan.
- Jenisnya diacak, tetapi semua mendapat giliran sekali dalam delapan kali dan tidak pernah berulang berturut-turut: gempa, tornado, meteor, nuklir, tsunami, gunung meletus, kiamat, incursion.
- Tiap bencana datang dalam 2 sampai 5 gelombang. Tornado, meteor, dan nuklir berpindah tempat tiap gelombang; tombol **Datangi** ada di panel dunia bersama (`O`).
- Bangunan yang roboh sama di semua layar. Yang baru masuk di tengah bencana langsung melihat kerusakan yang sama.
- Pemain tidak dipindahkan, kameranya tidak diputar, dan bencananya tidak bisa dihentikan. Pemulih Kota tetap bisa dipakai di tengah bencana.

### Obrolan dan catatan menang kalah

- `Enter` atau tombol **Obrolan** di kiri layar membuka kotak pesan tanpa menghentikan permainan; di HP lewat ikon pesan. Tombolnya berdenyut, dan pemberitahuan muncul tiap masuk, sampai pesan pertama terkirim. Paling panjang 120 huruf, dan semua pemain membacanya.
- Server menutup kata kasar, tautan, surel, dan nomor telepon dengan `***`, menolak pesan yang sama dalam 15 detik, dan membatasi kira-kira satu pesan tiap 2,5 detik.
- Pesan tersimpan tetap di server, sampai 20.000 yang terakhir (`simpanObrol` di `worker/ruang.js`), jadi riwayatnya sama untuk semua pemain. Yang baru masuk menerima 40 pesan terakhir; menggulir ke atas memuat 40 berikutnya. Tanggal dan jam ditulis menurut jam perangkat. Saat tertutup, tiga pesan terbaru tetap terlihat (satu di HP).
- **Bisukan** di daftar pemain menyembunyikan pesan satu orang. **Tampilkan obrolan** mematikan semuanya.
- Angka **Menang** dan **Kalah** di layar dihitung sejak masuk dan terlihat oleh pemain lain. Jumlah seumur main ada di panel dunia bersama dan hanya tersimpan di perangkat itu.

### Nyawa

Hanya ada di dunia bersama. Angkanya di `NYAWA` (`src/nyawa.js`), dipakai pemain dan server.

| Hal | Aturan |
| --- | --- |
| Nyawa penuh | 100 untuk semua karakter, tetap sama saat ganti karakter |
| Satu serangan | 2 sampai 14 menurut kekuatan jurus, berkurang ke tepi ledakan; granat 24, roket 30, pedang 10 (belah 18), peluru 2,4 |
| Batas | Paling banyak 36 sekaligus, lalu 22 per detik, dari semua penyerang digabung |
| Pulih | 5 per detik setelah 8 detik tidak kena |
| Tumbang | Terbaring 3,6 detik, semua tombol terkunci, lalu muncul lagi di salah satu tempat `MUNCUL` (`src/luka.js`) yang jauhnya lebih dari 600 m |
| Kebal | 5 detik setelah masuk atau muncul lagi (badan bersinar biru), habis bila ikut menyerang. Yang membuka menu lebih dari 4 detik dan yang di angkasa juga tidak bisa dilukai |
| Bundas | Mulai tampak di bawah 90. Robot: baret, gosong, berasap, lalu membara dan tersengat listrik. Orang: kotor dan lecet, tanpa darah |

Yang nyawanya habis terbaring dan tidak bisa bergerak. Kapal Caping kecil datang, menyorot, mengangkat badannya, lalu pergi, dan pemainnya muncul lagi di tempat ikonik lain setelah 4,8 detik (`URUTAN` di `src/jemput.js`).

### Kiriman langit

Hanya ada di dunia bersama. Angkanya di `KIRIMAN` dan `LANGIT` (`src/kiriman.js`).

| Hal | Aturan |
| --- | --- |
| Jadwal | Tiap 10 menit tepat (menit 00, 10, 20, dan seterusnya). Kapal terlihat 26 detik sebelumnya, kapsul bisa diambil 9 detik sesudahnya |
| Tempat | 20 tempat di `TITIK`, tidak berulang dalam 20 kiriman, minimal 6 m dari jalan raya |
| Isi | Dua kapsul: jingga untuk robot (juga WALUKU), biru untuk orang (Manusia, GUNTUR, LINTANG). Kira-kira satu dari enam kiriman, kapsul robotnya diganti Pemulih Kota (hijau) |
| Bertahan | 1 jam, atau sampai diambil. Yang pertama menyentuh yang dapat |
| Memakai | Robot dan pahlawan: melayang di bahu, tombol tembak kanan. Manusia: dipegang, klik kiri; `Z` berganti senjata |
| Habis | Setelah pelurunya habis, atau saat tumbang. Mengambil kapsul baru mengganti yang lama |

| Robot | Peluru | Luka | Orang | Peluru | Luka |
| --- | --- | --- | --- | --- | --- |
| Meriam Surya | 14 | 22 | Karabin Plasma | 60 | 7 |
| Sarang Tawon | 9 × 6 rudal | 7 tiap rudal | Busur Kilat | 26 | 13, melompat ke 2 orang |
| Sinar Pembelah | 8 | 6 tiap 0,13 detik | Peluncur Kunang | 14 × 3 | 9 tiap butir |
| Badai Kilat | 14 | 19, melompat ke 3 pemain | Senapan Tembus | 12 | 32 |
| Panggil Meteor | 5 | 36 | Pelontar Nova | 9 | 28 |

Luka tetap dibatasi aturan nyawa di atas.

### Pemulih Kota

Isi kapsul yang bukan senjata: gunungan bercahaya. Angkanya di `PEMULIH` (`src/kiriman.js`) dan `BANGKIT` (`src/pemulih.js`).

| Hal | Aturan |
| --- | --- |
| Kapan | Peluang 1/6 tiap kiriman, rata-rata sekali sejam; sudah ditentukan dari nomor kirimannya |
| Untuk | Siapa saja, robot maupun orang. Paling banyak satu dibawa tiap pemain, di samping senjata |
| Memakai | `R` atau tombol Pulihkan kota, kapan saja. Sekali pakai |
| Akibat | Semua kerusakan hari ini hilang untuk semua pemain. Gedung di dekatmu bangkit dari puing mengikuti gelombang cahaya |
| Batal | Pembawanya tumbang atau keluar: kekuatannya kembali ke kapsulnya selama belum lewat 1 jam |

### Kunci bidikan

Hanya ada di dunia bersama. Angkanya di `PANDANG` (`src/kunci.js`).

| Hal | Aturan |
| --- | --- |
| Mengunci | `Y` atau tombol Kunci: pemain yang terlihat dan paling dekat ke tengah bidikan. Bisa juga menyentuh namanya di atas kepala, di jajaran nama, atau di daftar pemain (`O`) |
| Berpindah | `Tab` ke kanan, `Shift` dan `Tab` ke kiri; atau sentakan mouse, atau usapan cepat ke samping |
| Jarak pandang | 1.100 m antar robot; 380 m bila salah satunya sebesar orang |
| Terlihat | Garis dari mata ke badan tidak terhalang gedung, rumah, atau tanah. Pohon tidak menghalangi |
| Yang ikut | Kamera, garis bidik, dan peluru biasa (membelok selama 2,5 detik). Tembakan tetap bisa terhalang gedung |
| Lepas sendiri | Sasaran tumbang, keluar, terlalu jauh, atau terhalang lebih dari 2,5 detik; juga saat naik kendaraan, ke angkasa, atau tumbang sendiri |

## Senjata warga

Manusia biasa (dan pahlawan yang sedang menjadi warga) bisa memegang empat senjata. `Z` menggilir senapan, laser, basoka, pedang, lalu tangan kosong. Semua bentuknya rancangan sendiri tanpa merek.

| Senjata | Klik kiri | Klik kanan | Q | E |
| --- | --- | --- | --- | --- |
| Senapan | Tembak beruntun, 30 peluru | Bidik | Granat | Isi peluru |
| Laser | Sinar terus-menerus sampai kepanasan | Bidik | Granat | Sinar penuh |
| Basoka | Roket lurus | Bidik | Granat | Roket yang mengejar kendaraan, pesawat, atau kapal yang terlihat di dekat bidikan |
| Pedang | Tiga tebasan beruntun | Melesat lalu menusuk | Tebasan berputar | Melompat lalu membelah tanah |

- Peluru meninggalkan lubang di beton, retak di kaca, dan percik di logam. Laser melelehkan dinding, roket dan granat meninggalkan jelaga. Bekasnya memudar setelah satu setengah menit atau saat dindingnya runtuh.
- Mobil yang ditembaki ditinggalkan pengemudinya, lalu berasap, lalu meledak. Orang tidak pernah terluka: mereka kaget, mengangkat tangan, dan lari.
- Laras terangkat sendiri kalau pemain berdiri mepet dinding. Senjata disimpan saat berenang, mengemudi, menjadi robot, atau berubah menjadi pahlawan.
- Di HP, tombol Bidik membuat tembakan lebih tepat tanpa memperbesar gambar.

## Mengambil alih kendaraan

Sebagai manusia, dekati mobil atau motor mana pun lalu tekan `F`. Pengemudinya turun dengan selamat dan pemain langsung menyetir. Kalau tidak ada kendaraan di dekatnya, motor sendiri yang datang. Datanya ada di `RAGAM` pada `src/ragam.js`; laju di bawah dalam km/jam.

| Kendaraan | Laju penuh | Kendaraan | Laju penuh |
| --- | --- | --- | --- |
| Mobil keluarga | 169 | Truk bak | 115 |
| Mobil kecil | 173 | Bus | 119 |
| SUV | 187 | Bajaj | 72 |
| Angkot | 130 | Motor bebek | 119 |
| Pikap | 151 | Motor matic | 122 |
| Sedan | 209 | Motor sport | 259 |
| Taksi | 187 | Motor trail | 144 |
| Mobil sport | 317 | Truk boks | 112 |

Sambil menyetir: `W` `S` gas, rem, mundur; `A` `D` belok; `Shift` ngebut; `Spasi` rem tangan; `Q` atau klik kiri klakson (orang di depan minggir); `E` jarak kamera; `F` turun. Kendaraan bisa penyok dan berasap, mendorong kendaraan lain, dan tercebur ke kali. Benturan keras saat naik motor membuat pemain terpental, lalu bangun lagi.

## Pesawat dan helikopter

Bandara Halim punya lalu lintas sendiri: jet didorong mundur truk kecil, taksi, menunggu landasan kosong, lepas landas, melintas di atas kota, lalu mendarat lagi. Pesawat baling-baling, pesawat latih, dan helikopter yang berpindah antar-helipad (Monas, GBK, Ancol, Halim, Blok M, PIK) ikut meramaikan. Semua pesawat terbang tanpa penumpang.

Pesawat yang parkir bisa dipakai: tekan `F` di dekatnya. Yang selalu siap ada di apron selatan Halim, apron timur Soekarno-Hatta, helipad Monas, dan landasan Pulau Panjang.

Bandara Soekarno-Hatta ada di barat laut kota, di letak aslinya. Terminal 1 dan 2 beratap joglo dengan ruang tunggu yang menyebar, Terminal 3 panjang melengkung, dan lebih dari 140 pesawat parkir di garbarata dan apron. Enam di antaranya mendarat, parkir, lalu berangkat lagi menurut jam. Warna pesawatnya rancangan sendiri, tanpa nama maskapai. Di Halim juga ada tiga pesawat angkut berbaling-baling empat.

| Pesawat | Laju penuh | Lepas landas |
| --- | --- | --- |
| Pesawat jet | 864 km/jam | 259 km/jam |
| Pesawat baling-baling | 594 km/jam | 187 km/jam |
| Pesawat kecil | 295 km/jam | 97 km/jam |
| Helikopter | 281 km/jam | tegak lurus |

- `W` `S` gas dan rem, `A` `D` belok, mouse mengarahkan hidung, `Shift` gas penuh, `Spasi` dan `X` naik turun. Pesawat bersayap naik sendiri begitu cukup kencang dan jatuh hidungnya kalau terlalu pelan.
- `E` berganti kamera: dekat, jauh, lalu kokpit dengan layar sikap terbang dan peta yang hidup.
- `F` di udara melompat keluar. `Spasi` membuka parasut merah putih, dan terbuka sendiri dekat tanah. Pesawatnya pulang sendiri.
- Menabrak gedung membuat pesawat pecah menjadi asap dan pemain keluar dengan parasut. Gedungnya tidak rusak. Mendarat di laut membuat pesawat mengapung sebentar lalu tenggelam.

## MRT, KRL, dan LRT

Delapan lin berjalan di jalur aslinya: MRT, lima ruas KRL, LRT Jabodebek, dan LRT Jakarta. Jalur dan 48 stasiunnya tampak di peta besar.

- Kereta berhenti di tiap stasiun, dan jadwalnya mengikuti jam. Di dunia bersama semua pemain melihat kereta yang sama.
- Kereta mengerem dan membunyikan klakson kalau ada pemain di relnya, lalu mengejar keterlambatannya.
- Palang pintu turun dengan lampu dan lonceng, dan mobil menunggu di belakangnya.
- Jurus yang kuat membuat gerbong anjlok dan berasap. Penumpangnya sudah turun duluan, jadi gerbong yang anjlok selalu kosong. Kereta berikutnya datang seperti biasa.
- MRT masuk terowongan di Senayan dan LRT melintas di jalur layang.

### Naik kereta

Hanya sebagai Manusia. Lembar Teleport punya tombol MRT, KRL, dan LRT yang membawa pemain ke peron stasiun yang keretanya segera datang; bisa juga berjalan sendiri ke peron mana pun.

- Papan di atas layar menulis kereta berikutnya dan sisa waktunya. Saat keretanya berhenti, `F` untuk naik.
- Di dalam, pemain bisa berjalan dan pindah gerbong. `E` berganti kamera: di belakang, dari mata, dan dari luar. Penumpang lain lebih ramai pada jam berangkat dan pulang kerja.
- `F` untuk turun hanya saat pintunya terbuka. Di stasiun terakhir semua penumpang turun.
- **Percepat** melompat ke kereta atau stasiun berikutnya. Hanya ada saat main sendiri, karena di dunia bersama jam keretanya milik semua pemain.

## Masuk ke gedung

Hanya sebagai Manusia. Berdiri di dekat tembok bangunan mana pun, lalu tekan `F` atau sentuh ajakan **Masuk**.

| Bangunan | Isinya |
| --- | --- |
| Rumah | Ruang tamu, kamar, dapur, kamar mandi; yang tinggi punya lantai dua |
| Ruko | Toko kelontong, minimarket, warung makan, atau kedai kopi |
| Kantor, dinas | Lobi atau loket, lalu lantai kerja |
| Hotel, apartemen | Lobi, lalu kamar dengan pemandangan kota |
| Mal | Toko-toko dan eskalator ke pujasera |
| Rumah ibadah | Masjid, gereja, atau vihara |
| Lainnya | Sekolah, perpustakaan, rumah sakit, museum, gudang, ruang sidang DPR, terminal bandara |

- `F` memakai benda terdekat: pintu keluar, kursi, lift, eskalator, saklar lampu, kasur, atau menyapa orang di balik meja. `E` berganti kamera.
- Lift gedung tinggi juga sampai ke **atap**. Pemain keluar di atap gedung yang sebenarnya, setinggi gedung itu di peta.
- Tidur di kasur memajukan jam ke pagi. Hanya saat main sendiri.
- Isi tiap bangunan selalu sama setiap kali dimasuki, dan pemain lain yang masuk ke gedung yang sama bertemu di ruangan yang sama.
- Kalau gedungnya runtuh, pemain di dalamnya dikeluarkan dengan selamat.
- Tugu, stasiun, stadion, dan halte tidak punya ruangan.

## Kapal

Feri berangkat dari Muara Angke ke Untung Jawa, Tidung, dan Pramuka. Kapal cepat berangkat dari Marina Ancol ke Bidadari, Pramuka, Harapan, dan Sepa. Di Tanjung Priok ada kapal peti kemas, kapal tunda, dan derek raksasa. Pinisi berjajar di Sunda Kelapa, perahu nelayan menebar jaring di teluk. Semuanya merapat, bersandar, lalu berangkat lagi sendiri.

Tekan `F` dari dermaga, atau saat berenang di sampingnya.

| Kapal | Laju penuh |
| --- | --- |
| Jetski | 95 km/jam |
| Speedboat | 106 km/jam |
| Kapal feri | 55 km/jam |
| Kapal peti kemas | 37 km/jam |
| Kapal tunda | 34 km/jam |
| Pinisi | 36 km/jam |
| Kapal nelayan | 36 km/jam |

- `W` `S` maju dan mundur, `A` `D` kemudi, `Shift` tenaga penuh, `Spasi` berhenti, `Q` klakson, `E` kamera sampai ruang kemudi, `F` turun. Kapal besar butuh waktu untuk berhenti.
- Kapal ikut naik turun bersama ombak, tertahan di air dangkal, dan bisa terseret tsunami. Yang rusak parah tenggelam; awaknya naik rakit, dan kapalnya kembali beberapa saat kemudian.
- Teleport sambil mengemudi membawa kapalnya kalau tujuannya dekat laut.

## Tombol

| Tombol | Fungsi |
| --- | --- |
| W A S D, mouse, roda mouse | Bergerak, melihat, menjauhkan kamera (tidak pernah lebih dekat dari jarak biasa) |
| Shift / Spasi | Lari kencang / lompat dan naik |
| F / X | Terbang / turun dan menyelam |
| Klik kiri, J / klik kanan, K | Serang / senjata jauh |
| Q / E / V | Jurus / jurus pamungkas / berubah wujud |
| Z / Shift + Z | Senjata warga berikutnya / sebelumnya |
| 1 sampai 9, 0, -, =, `[` / C / L | Pilih karakter / karakter berikutnya / layar karakter |
| G / B / I | Hangar / teleport / simulasi |
| M / T / R / U | Peta / waktu / hujan / menyeberang ke Jakarta satunya |
| P / N / H / Esc | Mode foto / suara / bantuan / jeda |
| O | Dunia bersama: masuk, daftar pemain, pulang |
| Enter | Menulis obrolan di dunia bersama; Esc membatalkan |

Di luar angkasa: `Q` daftar tujuan, `E` loncat ke tujuan berikutnya, `1` sampai `5` langsung ke tujuan, `V` pulang. Di HP semua fungsi ini muncul sebagai tombol sentuh. Huruf yang belum dipakai: Y.

## Simulasi bencana

Dijalankan dari menu Simulasi (`I`). Setelahnya muncul laporan akibat: jumlah bangunan rusak dan penjelasan sebabnya. Data ada di `JENIS` pada `src/bencana.js`.

| Simulasi | Tingkat |
| --- | --- |
| Gempa bumi | M6,0 · M7,2 · M8,7 |
| Tornado | Puting beliung · EF3 · EF5 |
| Meteor jatuh | Batu 20 m · Besi 6 m · Besi 50 m |
| Ledakan nuklir | 15 kiloton · 150 kiloton · 1 megaton |
| Tsunami | 2 m · 6 m · 15 m |
| Gunung meletus | Salak VEI 4 · Salak VEI 6 · Gunung baru di kota (fiksi) |
| Kiamat | Tiupan sangkakala · Langit terbelah · Hancur total |
| Incursion | Kota di seberang · Nyaris · Bumi lain hancur · Tabrakan penuh |

Urutan kejadiannya mengikuti kenyataan sejauh mungkin: gelombang P datang sebelum gelombang S, gelombang kejut ledakan tiba setelah cahayanya, dan laut surut sebelum tsunami. Sumber angkanya ada di README.

![Tornado di Sudirman](gambar/tornado.jpg)

### Urutan kiamat

Tingkat "Hancur total" berjalan 104 detik. Tingkat di bawahnya memakai bagian awal yang sama, lalu mereda.

| Detik | Yang terjadi |
| --- | --- |
| 0 | Dunia hening |
| 5 | Sangkakala terdengar, langit berdenyut dalam gelang-gelang terang |
| 8 sampai 34 | Bulan menutup matahari, lalu cahayanya terpilin masuk sampai padam; bintang berjatuhan dari satu titik di langit |
| 22 sampai 50 | Langit robek dengan tepi terbakar, angkasa gelap tampak di baliknya |
| 27 sampai 50 | Lima gunung tercabut dan naik, puing di tanah ikut melayang |
| 50 | Gunung dibenturkan, lalu terurai menjadi gumpalan seperti bulu berwarna |
| 68 | Dinding debu bangkit 3,6 km jauhnya dan melaju ke pemain; kota roboh berurutan saat dilewatinya |
| 75 | Dinding debu tiba, semuanya tertutup |
| 86 | Debu mengendap: hamparan rata, cakrawala terang, hening |

### Jakarta di seberang

Pada Incursion, Bumi lain turun dan di sana ada Jakarta yang lain, lengkap dengan 35 menara raksasa rancangan sendiri. Kota itu bisa didatangi dengan `U` atau terbang ke atas. Kerusakan di kedua kota terpisah.

![Jakarta di seberang](gambar/seberang.jpg)

## Tempat

Berpindah tempat memakan sekitar satu detik, dan tiap karakter punya caranya sendiri (`KHAS` di `src/pindah.js`): Macan Wojo jadi petir, Gatot Wesi lewat gunungan, KARVANTH lewat lingkaran api, SULUHAN naik dalam sinar suar, CAKRABAYU dibawa angin, KALAGENI tenggelam ke lahar, Manusia lewat gerbang percik, GUNTUR disambar petir, LINTANG melesat, WALUKU lewat pusaran, NAWASENA lewat candi bentar. Pemain lain yang berpindah juga tampak begitu.

Menu teleport (`B`) memuat 47 tempat ikonik dan 13 pulau, lebih dari 1.200 gedung, dan 1.898 jalan, lengkap dengan pencarian dan favorit. Tempat yang digarap paling rinci:

- **Pusat**: Bundaran HI, Hotel Indonesia, Grand Indonesia, Plaza Indonesia, Dukuh Atas, Monas, Istiqlal, Katedral
- **Selatan**: SCBD, Blok M (Plaza, Pasaraya, Square, Taman Literasi), GBK (stadion yang bisa dimasuki, dengan konser malam), DPR/MPR, Pancoran, One Belpark
- **Utara**: Kota Tua, PIK (gerbang pecinan dan pantai), JIS
- **Timur**: Bandara Halim dengan landasan, taxiway, dan dua apron
- **Barat**: Bandara Soekarno-Hatta dengan tiga landasan dan tiga terminal
- **Kepulauan Seribu**: Tidung, Pramuka, Untung Jawa, Pari, Bidadari, Harapan, Sepa, Sebira

![Kota Tua](gambar/kota-tua.jpg)

## Konser di GBK

Pilih **Konser Malam Lembayung** di menu teleport. Waktunya pindah ke malam, dan stadionnya penuh.

- Grup tujuh orang bernama **TTS** menyanyi dan menari di tengah lapangan. Empat jalur diagonal membentang dari panggung ke arah tribun. Grup, lagu "Lembayung", lirik, tarian, dan lambang bunga bungurnya karangan sendiri.
- Puluhan ribu penonton memenuhi tribun, lapangan, dan halaman. Sebagian besar mengenakan baju hitam, merah, atau marun. Mereka mengayun tongkat lampu, melompat, merekam, ikut menyanyi, dan menyingkir saat pemain lewat.
- Empat layar gantung menampilkan penampil TTS dari dekat. Kembang api emas berbentuk kipas menyala di sekeliling atap pada bagian tertentu lagu.
- Warna panggung, layar, laser, konfeti, dan kembang api mengikuti ketukan lagu. Denyutnya dibuat lembut, dan lebih lembut lagi bila perangkat meminta gerak dikurangi.
- Dari pelataran, dentuman bas dan sorak penonton terdengar dari arah stadion. Musik makin jelas di dalam. Mematikan musik tetap menyisakan suara penonton.
- Halaman stadion punya gapura, lapak suvenir dan jajanan, pagar antrean di lima gerbang, serta orang yang mengobrol, berswafoto, dan berjalan keliling.
- Warga bisa masuk lewat gerbang, berdiri di lapangan, dan naik tangga ke tribun. Senjata dititipkan di pintu masuk dan kembali saat keluar. Robot menunggu di halaman.
- Kalau stadion atau panggungnya diserang, atau ada simulasi bencana, lagunya berhenti dan semua orang keluar dengan selamat. Setelah aman, konsernya mulai lagi.

![Konser di GBK](gambar/konser.jpg)

## Videotron

![Videotron di Bundaran HI pada malam hari](gambar/videotron.jpg)

Ada 68 layar yang memutar iklan bergantian: 16 menempel di gedung (Grand Hyatt, Menara BCA, Jembatan Grand Indonesia, Blok M Square, Plaza Blok M, One Belpark), sisanya di 26 tiang dan papan dua sisi, antara lain di Tosari, Dukuh Atas, Kuningan, Semanggi, SCBD, Senayan, DPR, Tanah Abang, Sarinah, Monas, Harmoni, Senen, Kota Tua, Ancol, JIS, Kelapa Gading, PIK, Pancoran, dan Blok M.

Isinya contoh iklan karangan sendiri: Asuransi Injak, Bengkel Raksasa, Kopi Tubruk Robot, Kepulauan Seribu, Tur ke Bulan, Kali Bersih, dan konser Malam Lembayung. Tiap tiga tayangan muncul ajakan "Mau tambahkan iklan?" dengan alamat yang bisa dihubungi. Videotron yang gedungnya rusak jadi bergaris, yang roboh padam, dan semuanya menyala lagi setelah kota dipulihkan.

## Orang dan hewan

- **Pejalan kaki** memenuhi trotoar. Di antara mereka ada gerobak bakso, es cendol, nasi goreng, sate, buah, dan gorengan dengan penjual dan pembelinya, orang yang mengobrol, dan orang yang berfoto di tempat terkenal. Peron stasiun juga terisi.
- Robot yang mendekat dan ledakan membuat mereka lari. Setelah tenang, mereka kembali. Tidak ada yang terluka.
- **Hewan di kota:** kucing dan ayam di permukiman, merpati di plaza, kambing dan kupu-kupu di tanah lapang, rusa dan delman di Monas, kawanan kuntul di langit. Kucing, kambing, rusa, dan kuda bisa dielus dengan `F`.
- **Hewan di laut:** lumba-lumba melompat di Teluk Jakarta, ikan dan penyu tampak saat menyelam.
- **Kebun Binatang Ragunan** ada di letak aslinya dan di daftar teleport: gajah, jerapah, zebra, harimau Sumatra, rusa, sapi, dan kuda di kandang berpagar.
- Jumlah orang dan hewan mengikuti tingkat kualitas.

## Luar angkasa

WALUKU keluar dari atmosfer dengan `E`. Bumi, Bulan, Mars, Jupiter, dan Saturnus memakai ukuran, jarak, dan posisi sebenarnya untuk tanggal hari itu. Loncatan antarplanet mendekati kecepatan cahaya dan menampilkan lama perjalanan cahayanya.

![WALUKU di orbit](gambar/angkasa.jpg)

## Kota yang hidup

- Lalu lintas mengikuti jaringan jalan asli, termasuk jalan layang. Ada 16 ragam kendaraan, dari bajaj sampai mobil sport. Semuanya bisa terpental, penyok, menjadi rongsokan, atau diambil alih.
- Warga berjalan di trotoar, merekam dengan ponsel, lalu lari saat robot mendekat. Yang terpental bangun lagi.
- Kali dan kolam benar-benar cekung, dengan dinding batu, jembatan, dan kanstin di tepi jalan. Orang bisa tercebur, berenang, lalu naik lagi; robot bisa menyeberang.
- Waktu bisa diatur dari 0 sampai 24 jam atau berjalan sendiri. Hujan membuat jalan basah dan memantul.
- Robot bisa masuk laut dan menyelam; ada terumbu, ikan, dan kapal yang berlalu-lalang.

![Berjalan sebagai manusia](gambar/manusia.jpg)
