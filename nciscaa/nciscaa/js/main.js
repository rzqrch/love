/* Titik masuk: daftar halaman, lalu jalankan aplikasi.
   Daftar ini ada di sini (bukan di app.js) karena harus dibuat SETELAH semua file views/*.js dimuat.
   Halaman baru: daftarkan di sini. */
const VIEWS = { home, kenangan: kList, kNew, kDet, kalender: kal, aNew, uang, taman, musik };

render();
musicInit(); /* muat daftar lagu, lalu segarkan tampilan */
