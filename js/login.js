/* Login (hanya password) lewat Supabase Auth.
   Semua orang memakai satu akun bersama (KITA.email). Password yang diketik diberi awalan "kita:"
   supaya memenuhi syarat minimal 6 karakter milik Supabase. Pengecekannya dilakukan di SERVER,
   dan Supabase membatasi percobaan login yang berulang. */
function showLogin() {
  const L = $('#login');
  L.innerHTML = `<form class="lg" data-form="login"><div class="lk">💗</div><h1>Sweet Memories</h1><p>Masukkan password</p>
  <input type="password" name="pw" autocomplete="current-password" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="Password" required>
  <div class="err"></div><button class="btn full">Masuk</button></form>`;
  L.classList.add('show');
  const i = L.querySelector('input'); if (i) i.focus();
}

function showSetup() {
  const L = $('#login');
  L.innerHTML = `<div class="lg"><div class="lk">🛠️</div><h1>Belum disetel</h1>
  <p>Isi <b>js/config.js</b> dengan URL dan key proyek Supabase kamu. Langkahnya ada di <b>PANDUAN-SUPABASE.md</b>.</p></div>`;
  L.classList.add('show');
}

document.addEventListener('submit', async e => {
  if (e.target.dataset.form !== 'login') return;
  const f = e.target, btn = f.querySelector('button'), err = f.querySelector('.err'), L = $('#login');
  btn.disabled = true; err.textContent = '';
  const { error } = await sb.auth.signInWithPassword({ email: KITA.email, password: 'kita:' + f.pw.value.trim().toLowerCase() });
  btn.disabled = false;
  if (error) {
    err.textContent = /invalid/i.test(error.message) ? 'Password salah, coba lagi.' : 'Tidak bisa masuk: ' + error.message;
    f.classList.remove('shake'); void f.offsetWidth; f.classList.add('shake');
    f.pw.value = ''; f.pw.focus();
  } else {
    L.classList.remove('show'); L.innerHTML = '';
    start();
  }
});

/* Keluar dari akun: hentikan taman & musik, hapus sesi di perangkat ini saja, lalu tampilkan layar password.
   scope 'local' penting: akun dipakai berdua, jadi keluar di satu HP tidak boleh ikut mengeluarkan HP pasangan. */
let leaving = false;
async function lockApp() {
  if (leaving) return;
  leaving = true;
  try {
    if (view === 'taman') stopGarden();
    try { M.audio.pause(); MB.audio.pause(); } catch (e) {}
    try { await sb.auth.signOut({ scope: 'local' }); } catch (e) { console.error(e); }
    $('#sheet').classList.remove('show');
    $('#letters').classList.remove('show');
    view = 'home'; arg = null;
    $('#app').innerHTML = ''; $('#nav').innerHTML = ''; $('#mini').classList.remove('show');
    showLogin();
  } finally {
    leaving = false;
  }
}
