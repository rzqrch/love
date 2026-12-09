/* Titik masuk: daftar halaman, lalu jalankan aplikasi.
   Daftar ini ada di sini (bukan di app.js) karena harus dibuat SETELAH semua file views/*.js dimuat.
   Halaman baru: daftarkan di sini. */
const VIEWS = { home, kenangan: kList, kNew, kDet, kalender: kal, aNew, uang, taman, musik };

/* Dipanggil setelah login berhasil: ambil data dari cloud, lalu tampilkan */
async function start() {
  $('#app').innerHTML = '<div class="empty">Memuat…</div>';
  try { await pull(); }
  catch (e) {
    console.error(e);
    $('#app').innerHTML = `<div class="empty">Tidak bisa mengambil data dari cloud.<br><small>${esc(e.message || e)}</small><br><br>
    <button class="btn" onclick="start()">Coba lagi</button> <button class="link" onclick="lockApp()">Masuk ulang</button></div>`;
    return;
  }
  render();
  musicInit(); /* muat daftar lagu, lalu segarkan tampilan */
  startSync();
  migrate();   /* tawarkan memindahkan data lama dari perangkat ini (jika ada) */
}

async function boot() {
  if (!sb) return showSetup();
  const { data } = await sb.auth.getSession();
  data.session ? start() : showLogin();
}
boot();
