/* Login dengan kode angka (keypad) lewat Supabase Auth.
   Semua orang memakai satu akun bersama (KITA.email). Kode yang diketik diberi awalan "kita:" di depannya
   supaya memenuhi syarat minimal 6 karakter milik Supabase. Jadi di dashboard Supabase, password akun
   bersama harus diisi  kita:KODEMU  (contoh kode 0718 -> password  kita:0718).
   Pengecekan dilakukan di SERVER, dan Supabase membatasi percobaan login yang berulang.
   Panjang kode (4-8 angka) dan petunjuknya bisa diubah di js/config.js dengan menambah baris
   codeLen: 4 dan hint: '...' di dalam KITA. Kalau tidak ada, dipakai nilai bawaan di bawah. */
const CODE_LEN = Math.max(4, Math.min(8, +KITA.codeLen || 4));
const CODE_HINT = KITA.hint || 'Petunjuk: Hari saat kamu akhirnya bilang “IYA” padaku.';
let code = '', locked = false;

function showLogin() {
  code = ''; locked = false;
  const L = $('#login');
  const num = n => `<button type="button" class="pk" data-k="${n}" aria-label="${n}">${n}</button>`;
  L.innerHTML = `<div class="pin">
    <h1 class="pt">Masukkan Kode</h1>
    <div class="pbs" id="pbs" aria-live="polite">${'<div class="pb">♥</div>'.repeat(CODE_LEN)}</div>
    <p class="ph">${esc(CODE_HINT)}</p>
    <div class="pad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(num).join('')}<button type="button" class="pk off" disabled aria-hidden="true">♥</button>${num(0)}<button type="button" class="pk del" data-k="del" aria-label="Hapus">DEL</button></div>
  </div><div class="pmod" id="pmod"></div>`;
  L.classList.add('show');
}

function showSetup() {
  const L = $('#login');
  L.innerHTML = `<div class="lg"><div class="lk">🛠️</div><h1>Belum disetel</h1>
  <p>Isi <b>js/config.js</b> dengan URL dan key proyek Supabase kamu. Langkahnya ada di <b>PANDUAN-SUPABASE.md</b>.</p></div>`;
  L.classList.add('show');
}

/* ---------- Kotak kode & kartu pesan ---------- */
function paintPin() {
  document.querySelectorAll('#pbs .pb').forEach((b, i) => {
    const c = code[i]; b.classList.toggle('on', !!c); b.textContent = c || '♥';
  });
}
function pinModal(emoji, title, text, btn, onBtn) {
  const m = $('#pmod'); if (!m) return;
  m.innerHTML = `<div class="pcard"><h2>${esc(title)}</h2><div class="pe">${emoji}</div><p>${esc(text)}</p>${btn ? `<button type="button" class="pgo">${esc(btn)}</button>` : ''}</div>`;
  m.classList.add('show');
  const b = m.querySelector('.pgo'); if (b) { b.onclick = onBtn; b.focus(); }
}
function pinClose() { const m = $('#pmod'); if (m) { m.classList.remove('show'); m.innerHTML = ''; } }

function pinKey(k) {
  if (locked) return;
  if (k === 'del') code = code.slice(0, -1);
  else if (code.length < CODE_LEN) code += k;
  paintPin();
  if (code.length === CODE_LEN) pinSubmit();
}

/* Otomatis dicek begitu angka terakhir diketik */
async function pinSubmit() {
  locked = true;
  let error = null;
  try { ({ error } = await sb.auth.signInWithPassword({ email: KITA.email, password: 'kita:' + code })); }
  catch (e) { error = e; }
  if (error) {
    const bad = /invalid/i.test(error.message || '');
    const box = $('#pbs'); if (box) { box.classList.remove('shake'); void box.offsetWidth; box.classList.add('shake'); }
    pinModal(bad ? '😿' : '📡', bad ? 'Kode salah!' : 'Tidak bisa masuk', bad ? 'Coba lagi ya?' : String(error.message || error), 'Coba lagi',
      () => { pinClose(); code = ''; paintPin(); locked = false; });
    return;
  }
  pinModal('💗', 'Berhasil masuk!', '');
  setTimeout(() => {
    const L = $('#login'); L.classList.remove('show'); L.innerHTML = ''; locked = false;
    start();
  }, 900);
}

document.addEventListener('click', e => {
  const k = e.target.closest && e.target.closest('[data-k]');
  if (k) pinKey(k.dataset.k);
});
/* Keyboard fisik (di laptop) juga bisa */
document.addEventListener('keydown', e => {
  const L = $('#login');
  if (!L || !L.classList.contains('show') || !$('#pbs') || locked) return;
  if (/^[0-9]$/.test(e.key)) pinKey(e.key);
  else if (e.key === 'Backspace') pinKey('del');
});

/* Keluar dari akun: hentikan taman & musik, hapus sesi di perangkat ini saja, lalu tampilkan layar kode.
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
