# Menyimpan data & foto di cloud (Supabase)

Setelah ini, kenangan, foto, agenda, catatan uang, dan pesan taman tersimpan di cloud.
Jadi **tidak hilang** kalau cache dibersihkan, dan **terlihat di HP kalian berdua**.
Gratis, dan tidak perlu kartu kredit. Total sekitar 10 menit.

## 1. Buat project
1. Buka https://supabase.com, daftar, lalu **New project**.
2. Nama bebas (misal `kita`). Region: **Southeast Asia (Singapore)**. Isi database password (simpan saja, tidak dipakai di aplikasi).
3. Tunggu project selesai dibuat (±1–2 menit).

## 2. Buat tabel dan tempat foto
1. Menu kiri: **SQL Editor** → **New query**.
2. Buka file `supabase/setup.sql`, salin semua isinya, tempel, lalu klik **Run**.
3. Muncul "Success". (Aman dijalankan ulang.)

## 3. Tutup pendaftaran orang luar  ← penting
Menu **Authentication** → **Sign In / Providers** (atau **Settings**) → matikan **Allow new users to sign up**.
Kalau tidak dimatikan, orang lain bisa membuat akun sendiri dan ikut membaca data kalian.

## 4. Buat akun bersama
Menu **Authentication** → **Users** → **Add user** → **Create new user**:
- Email: `kita@example.com` (boleh email apa saja, asal sama dengan `email` di `js/config.js`)
- Password: `kita:0718`  ← awalan `kita:` lalu kode angka yang kamu ketik di keypad halaman login (contoh ini kode 0718)
- Centang **Auto Confirm User**

> Awalan `kita:` ada karena Supabase minta password minimal 6 karakter, sedangkan kode `0718` hanya 4.

## 5. Isi `js/config.js`
Klik tombol **Connect** di bagian atas dashboard project. Salin:
- **Project URL** → ke `url`
- **Publishable key** (berawalan `sb_publishable_`) → ke `key`

Kalau tidak ketemu, buka **Settings** → **API Keys**. Kalau ada tombol **Create new API Keys**, klik dulu, lalu salin bagian **Publishable key**.
Kalau project-mu masih punya key lama bernama `anon` (berawalan `eyJ`), itu juga boleh dipakai di `key`.

```js
const KITA = {
  url: 'https://abcdxyz.supabase.co',
  key: 'sb_publishable_xxxxxxxxxxxx',
  email: 'kita@example.com'
};
```
Jangan pernah memakai key `secret` (`sb_secret_...`) atau `service_role` di sini.

## 6. Deploy ulang ke Vercel
Unggah ulang folder ini seperti biasa. Tidak perlu environment variable.

## 7. Pertama kali dibuka
1. Ketik kode angka (`0718`) di keypad.
2. Kalau di HP itu masih ada data lama (dari versi sebelum cloud), muncul pertanyaan **"Pindahkan ke cloud?"** → pilih OK.
   Lakukan di **setiap HP** yang punya data lama. Data yang sama tidak akan dobel.
3. Di ⋯ Menu → **Saya sebagai**, pilih nciss atau ciro (pilihan ini tersimpan per HP).

## Catatan
- **Ganti password:** Authentication → Users → klik user → ubah password menjadi `kita:` + kode angka baru (contoh `kita:1234`). Panjang kode bisa 4-8 angka; atur dengan menambah `codeLen: 6` di `js/config.js`, dan petunjuknya dengan `hint: '...'`.
- **Foto** disimpan di bucket `kita-photos`. Bucket-nya publik: foto hanya bisa dibuka lewat link acak yang panjang, tapi siapa pun yang punya link bisa melihatnya.
- **Musik** masih tersimpan di browser tiap HP (file lagu besar), belum ikut cloud.
- **Paket gratis:** 500 MB database dan 1 GB foto. Foto diperkecil otomatis (maks 1280px), jadi cukup untuk ribuan foto.
- **Project gratis dijeda** kalau tidak dipakai 1 minggu. Kalau muncul "Tidak bisa mengambil data", buka dashboard Supabase dan klik **Restore**.
- **Tombol "Hapus semua data"** di Menu sekarang menghapus data **kalian berdua** di cloud, jadi ada dua kali konfirmasi.
