# GymBuilder

Aplikasi latihan gym bergaya game leveling. PWA statis (bisa di-install di HP), database di Google Spreadsheet lewat Google Apps Script, hosting di GitHub Pages.

## Fitur

- **Quest harian:** 4 quest per hari (Kekuatan, Kelincahan, Daya tahan, Vitalitas), target menyesuaikan kategori pekerjaan dan tingkat kebugaran. Tuntas semua = bonus XP dan streak. Terlewat sehari = streak kembali ke 0.
- **Level dan rank:** XP menaikkan level; rank E (Lv 1), D (5), C (10), B (18), A (28), S (40).
- **Builder rutinitas:** susun latihan sendiri (set, repetisi, istirahat), jalankan dengan pemutar latihan dan timer istirahat bersuara.
- **Tantangan:** dibuat admin, pemain ikut dan mencatat progres.
- **Papan peringkat**, riwayat XP, profil.
- **Suara** (Web Audio, tanpa file), **notifikasi**, **alarm latihan** dengan tunda 5 menit.
- **Maskot Kodo interaktif:** matanya mengikuti kursor, berkedip, tertidur saat kamu diam, bereaksi saat disentuh (tekan 5 kali cepat untuk melihatnya menari), dan melayang di pojok layar dengan jalan pintas ke quest berikutnya.
- **Menu admin terpisah:** dasbor, kelola pengguna (peran, nonaktifkan), pustaka latihan, tantangan, pengumuman.

Kategori pekerjaan: Pelajar / mahasiswa, Pekerja kantoran, Pekerja lapangan / fisik, Pekerja shift, Freelancer / WFH, Ibu / bapak rumah tangga, Atlet / sangat aktif, Usia 50+.

## Struktur

```
index.html, manifest.webmanifest, sw.js   PWA
css/app.css                               tampilan
js/config.js                              URL API (kosong = mode demo)
js/core.js                                semua aturan game, dipakai browser DAN Apps Script
js/api.js, app.js, sound.js, mascot.js    aplikasi
apps-script/Code.gs, Core.gs              backend Google Sheets (Core.gs = salinan js/core.js)
test/core.test.js                         tes logika: node test/core.test.js
```

## 1. Siapkan Google Spreadsheet dan Apps Script

1. Buat Google Spreadsheet baru, misalnya "GymBuilder DB".
2. Menu **Extensions > Apps Script**.
3. Ganti isi `Code.gs` dengan isi `apps-script/Code.gs`.
4. Tambah file baru (tombol + > Script), beri nama `Core`, lalu tempel isi `apps-script/Core.gs`.
5. Pilih fungsi `setup` di toolbar, klik **Run**, dan izinkan akses ke spreadsheet. Sheet Users, Sessions, Exercises, Routines, Logs, Challenges, Members, Config akan dibuat beserta data awal.
6. **Deploy > New deployment**, pilih tipe **Web app**.
   - Execute as: **Me**
   - Who has access: **Anyone**
7. Salin URL Web app (berakhiran `/exec`) dan tempel ke `js/config.js` di `API_URL`.
8. Setiap kali mengubah kode Apps Script, buat versi baru: **Deploy > Manage deployments > Edit > Version: New version**.

Akun pertama yang mendaftar otomatis menjadi admin. Daftarkan akunmu sendiri lebih dulu sebelum membagikan link.

## 2. Taruh di GitHub Pages

1. Buat repository baru di GitHub (misalnya `gymbuilder`).
2. Ekstrak zip, lalu upload **isi** folder ke root repository (Add file > Upload files). `index.html`, `sw.js`, dan `manifest.webmanifest` harus berada langsung di root, bukan di dalam subfolder. Kalau GitHub Pages menampilkan README, berarti `index.html` belum di root.
3. **Settings > Pages**, Source: **Deploy from a branch**, Branch: `main`, folder `/ (root)`, Save.
4. Tunggu 1 sampai 2 menit, aplikasi tersedia di `https://NAMA-AKUN.github.io/gymbuilder/`.

Saat memperbarui file, ubah `CACHE` di `sw.js` (misalnya `gymbuilder-v3`) supaya HP mengambil versi baru.

## 3. Pasang sebagai aplikasi (PWA)

PWA hanya bisa dipasang dari alamat https asli, misalnya GitHub Pages. Pratinjau di dalam Claude dan file `index.html` yang dibuka langsung dari folder **tidak bisa** dipasang.

- **Android (Chrome):** buka alamat GitHub Pages, tekan tombol **Pasang** di aplikasi, atau menu titik tiga > **Instal aplikasi**.
- **iPhone (Safari):** tombol Bagikan > **Tambah ke Layar Utama**.
- **Laptop (Chrome/Edge):** ikon pasang di ujung kanan kolom alamat.

Masih gagal? Buka **Profil > Periksa kesiapan PWA**. Aplikasi menunjukkan bagian mana yang belum siap (https, manifest, service worker) beserta cara memperbaikinya.

## Mode demo

Bila `API_URL` kosong, aplikasi berjalan tanpa server dan menyimpan data di browser. Akun demo: `admin@demo.id / admin123` dan `user@demo.id / user123`.

## Keamanan: yang perlu diperkuat

Autentikasi lewat Apps Script ini sengaja dibuat sederhana:

- Password di-hash SHA-256 di browser, lalu di-hash lagi dengan salt di server. Ini lebih baik dari teks biasa, tapi SHA-256 cepat dihitung; untuk produksi pakai Firebase Auth, Supabase Auth, atau login Google.
- Token sesi disimpan di sheet Sessions dan berlaku 30 hari. Tidak ada batas percobaan login, jadi tambahkan pembatas (misalnya hitung gagal login per email di CacheService).
- Siapa pun yang tahu URL `/exec` bisa memanggil API. Semua aksi admin dicek perannya di server, tapi jangan bagikan spreadsheet ke orang lain, karena isinya (termasuk hash password) terbaca penuh oleh siapa pun yang punya akses sheet.
- Tanggal "hari ini" dikirim dari HP (agar sesuai zona waktu pengguna) dan hanya diterima bila selisihnya kurang dari 40 jam dari jam server.
- Batas XP latihan 3 sesi per hari adalah anti-curang sederhana; pemain masih bisa mengklaim quest tanpa benar-benar berlatih.
- Apps Script punya kuota harian dan semua permintaan diantrikan dengan LockService. Cocok untuk komunitas kecil (puluhan sampai ratusan pemain), bukan ribuan pengguna aktif bersamaan.

## Notifikasi dan alarm

- Alarm dan notifikasi berjalan saat aplikasi terbuka atau masih hidup di latar belakang.
- Untuk pengingat saat aplikasi tertutup penuh dibutuhkan **Web Push** (server push seperti Firebase Cloud Messaging). Ini belum disertakan karena Apps Script tidak bisa mengirim Web Push terenkripsi secara langsung.
- Di iPhone, notifikasi hanya bekerja bila aplikasi dipasang ke layar utama (iOS 16.4 ke atas).
