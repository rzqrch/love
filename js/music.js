/* Musik: daftar lagu + pemutar bergaya Spotify.
   - Lagu disimpan di IndexedDB (localStorage terlalu kecil untuk file audio).
   - Elemen audio dibuat di sini, BUKAN di dalam #app, jadi tidak ikut terhapus saat
     pindah halaman. Itu sebabnya lagu tetap jalan walau keluar dari menu Musik.
   - Mini-player (#mini) tampil di halaman lain selama ada lagu yang diputar.
   - Pilihan shuffle dan repeat disimpan di S.mopt (ikut localStorage). */
const M = { list: [], cur: null, audio: new Audio(), url: '', db: null, hist: [], played: new Set(), seeking: false };
const DBN = 'kita-music', ST = 'tracks';
const mo = () => S.mopt || (S.mopt = { shuf: false, rep: 'all' }); /* rep: off | all | one */

/* ---------- Penyimpanan ---------- */
function mdb() {
  if (M.db) return Promise.resolve(M.db);
  return new Promise((res, rej) => {
    if (!window.indexedDB) return rej(new Error('IndexedDB tidak tersedia'));
    const r = indexedDB.open(DBN, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(ST, { keyPath: 'id' });
    r.onsuccess = () => res(M.db = r.result);
    r.onerror = () => rej(r.error);
  });
}
const mreq = async (mode, fn) => {
  const db = await mdb();
  return new Promise((res, rej) => {
    const tx = db.transaction(ST, mode), rq = fn(tx.objectStore(ST));
    tx.oncomplete = () => res(rq && rq.result);
    tx.onerror = tx.onabort = () => rej(tx.error);
  });
};

async function musicInit() {
  try { M.list = (await mreq('readonly', s => s.getAll())).sort((a, b) => a.added - b.added); } catch (e) {}
  if ('mediaSession' in navigator) {
    try {
      navigator.mediaSession.setActionHandler('previoustrack', mPrev);
      navigator.mediaSession.setActionHandler('nexttrack', mNext);
      navigator.mediaSession.setActionHandler('stop', mStop);
    } catch (e) {}
  }
  musicChanged();
}

async function musicAdd(files) {
  let fail = 0;
  for (const f of files) {
    if (!(f.type.startsWith('audio') || /\.(mp3|m4a|aac|wav|ogg|oga|flac|opus|weba)$/i.test(f.name))) { fail++; continue; }
    const t = { id: Date.now() + Math.random().toString(36).slice(2, 6), name: f.name.replace(/\.[^.]+$/, ''), size: f.size, added: Date.now(), blob: f };
    try { await mreq('readwrite', s => s.put(t)); } catch (e) { fail++; continue; }
    M.list.push(t);
  }
  if (fail) alert(fail + ' file tidak bisa ditambahkan (bukan file audio, atau penyimpanan penuh).');
  musicChanged();
}

async function musicDel(id) {
  if (M.cur === id) mStop();
  try { await mreq('readwrite', s => s.delete(id)); } catch (e) {}
  M.list = M.list.filter(x => x.id !== id);
  M.hist = M.hist.filter(x => x !== id); M.played.delete(id);
  musicChanged();
}

async function musicClear() { try { await mreq('readwrite', s => s.clear()); } catch (e) {} }

/* ---------- Pemutar ---------- */
/* back = true bila dipanggil dari tombol Prev (tidak dicatat ke riwayat) */
function mPlay(id, back) {
  const t = M.list.find(x => x.id === id); if (!t) return;
  if (!back && M.cur && M.cur !== id) { M.hist.push(M.cur); if (M.hist.length > 50) M.hist.shift(); }
  M.played.add(id);
  if (M.url) URL.revokeObjectURL(M.url);
  M.url = URL.createObjectURL(t.blob); M.cur = id;
  M.audio.src = M.url;
  M.audio.play().catch(e => {
    if (e.name === 'AbortError') return; /* diganti lagu lain, abaikan */
    M.cur = null; musicChanged();
    if (e.name === 'NotSupportedError') alert('Format lagu ini tidak bisa diputar di perangkat ini.');
  });
  if ('mediaSession' in navigator && window.MediaMetadata) navigator.mediaSession.metadata = new MediaMetadata({ title: t.name, artist: 'Kita' });
  musicChanged();
}

function mStop() {
  M.audio.pause(); M.audio.currentTime = 0;
  M.audio.removeAttribute('src'); M.audio.load();
  if (M.url) { URL.revokeObjectURL(M.url); M.url = ''; }
  M.cur = null; M.hist = []; M.played = new Set();
  musicChanged();
}

/* Tombol bulat besar: belum ada lagu -> mulai; sedang main -> jeda; dijeda -> lanjut */
function mToggle() {
  if (!M.cur) {
    const L = M.list, n = mo().shuf ? L[Math.floor(Math.random() * L.length)] : L[0];
    if (n) mPlay(n.id);
  } else if (M.audio.paused) M.audio.play().catch(() => {});
  else M.audio.pause();
}

/* Pilih lagu berikutnya. auto = true bila lagu habis sendiri (mengikuti aturan repeat) */
function mPick(auto) {
  const L = M.list; if (!L.length) return null;
  const i = L.findIndex(x => x.id === M.cur);
  if (mo().shuf && L.length > 1) {
    let pool = L.filter(x => !M.played.has(x.id));
    if (!pool.length) {
      if (auto && mo().rep !== 'all') return null;
      M.played = new Set([M.cur]); pool = L.filter(x => x.id !== M.cur);
    }
    return pool[Math.floor(Math.random() * pool.length)];
  }
  if (i + 1 >= L.length && auto && mo().rep !== 'all') return null;
  return L[(i + 1) % L.length];
}
function mAdvance(auto) { const n = mPick(auto); n ? mPlay(n.id) : mStop(); }
const mNext = () => mAdvance(false);

/* Prev: lewat 3 detik -> ulang dari awal; selain itu kembali ke lagu sebelumnya */
function mPrev() {
  if (!M.cur) return;
  if (M.audio.currentTime > 3) { M.audio.currentTime = 0; return; }
  const id = M.hist.pop();
  if (id && M.list.some(x => x.id === id)) return mPlay(id, true);
  const L = M.list, i = L.findIndex(x => x.id === M.cur);
  mPlay(L[(i - 1 + L.length) % L.length].id, true);
}

function mShuf() { const o = mo(); o.shuf = !o.shuf; M.played = new Set(M.cur ? [M.cur] : []); save(); musicChanged(); }
function mRep() { const o = mo(); o.rep = { all: 'one', one: 'off', off: 'all' }[o.rep] || 'all'; save(); musicChanged(); }

/* Lagu habis: ulang satu lagu, atau lanjut sesuai aturan repeat/shuffle */
M.audio.addEventListener('ended', () => {
  if (mo().rep === 'one') { M.audio.currentTime = 0; M.audio.play().catch(() => {}); } else mAdvance(true);
});
M.audio.addEventListener('play', () => musicChanged());
M.audio.addEventListener('pause', () => musicChanged());

/* ---------- Progress bar (diperbarui langsung, tanpa render ulang) ---------- */
const mt = s => isFinite(s) && s > 0 ? Math.floor(s / 60) + ':' + p2(Math.floor(s % 60)) : '0:00';
function tick() {
  const bar = $('#mseek'); if (!bar) return;
  const a = M.audio, d = a.duration, c = M.cur ? a.currentTime : 0;
  $('#mcur').textContent = mt(c); $('#mtot').textContent = mt(M.cur ? d : 0);
  if (!M.seeking) { const p = M.cur && d > 0 && isFinite(d) ? c / d * 1000 : 0; bar.value = p; bar.style.setProperty('--p', p / 10 + '%'); }
}
['timeupdate', 'loadedmetadata', 'durationchange'].forEach(e => M.audio.addEventListener(e, tick));
document.addEventListener('input', e => {
  if (e.target.id !== 'mseek') return;
  const d = M.audio.duration; M.seeking = true;
  if (d > 0 && isFinite(d)) M.audio.currentTime = e.target.value / 1000 * d;
  e.target.style.setProperty('--p', e.target.value / 10 + '%');
  $('#mcur').textContent = mt(M.audio.currentTime);
});
document.addEventListener('change', e => { if (e.target.id === 'mseek') M.seeking = false; });

/* ---------- Tampilan ---------- */
function musicChanged() { updateMini(); if (view === 'musik') render(); }

const sv = (p, x = '') => `<svg viewBox="0 0 24 24" ${x}>${p}</svg>`;
const ln = 'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';
const IC = {
  play: sv('<path d="M8 5v14l11-7z"/>'),
  pause: sv('<path d="M6 5h4v14H6zM14 5h4v14h-4z"/>'),
  prev: sv('<path d="M6 5h2v14H6zM20 5v14L9 12z"/>'),
  next: sv('<path d="M16 5h2v14h-2zM4 5l11 7L4 19z"/>'),
  stop: sv('<path d="M6 6h12v12H6z"/>'),
  shuf: sv(`<path d="M3 7h3.5c1.5 0 2.7.8 3.5 2l4 6c.8 1.2 2 2 3.5 2H21M3 17h3.5c1.5 0 2.7-.8 3.5-2M14 9c.8-1.2 2-2 3.5-2H21M18 4l3 3-3 3M18 14l3 3-3 3" ${ln}/>`),
  rep: sv(`<path d="M17 2l4 4-4 4M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4M21 13v2a3 3 0 0 1-3 3H3" ${ln}/>`)
};

function updateMini() {
  const el = $('#mini'), t = M.list.find(x => x.id === M.cur);
  if (!el) return;
  if (!t || view === 'musik') { el.classList.remove('show'); return; }
  el.innerHTML = `<span>🎵</span><b data-go="musik">${esc(t.name)}</b>
  <button data-act="mToggle" aria-label="${M.audio.paused ? 'Play' : 'Jeda'}">${M.audio.paused ? IC.play : IC.pause}</button>
  <button data-act="mNext" aria-label="Next">${IC.next}</button>
  <button data-act="mStop" aria-label="Stop">${IC.stop}</button>`;
  el.classList.add('show');
}

const sz = b => b > 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB';

const musik = () => {
  const L = M.list, cur = L.find(x => x.id === M.cur), has = L.length > 0, o = mo();
  const playing = cur && !M.audio.paused, d = M.audio.duration;
  const pos = cur && d > 0 && isFinite(d) ? M.audio.currentTime / d * 1000 : 0;
  const bt = (act, ic, cls, off, label) => `<button class="${cls}" data-act="${act}" aria-label="${label}" ${off ? 'disabled' : ''}>${ic}</button>`;
  const player = `<div class="player"><div class="np"><small>${cur ? (playing ? 'Sedang diputar' : 'Dijeda') : 'Belum ada yang diputar'}</small><b>${cur ? esc(cur.name) : '—'}</b></div>
  <div class="ctl">
    ${bt('mShuf', IC.shuf, 'tg ' + (o.shuf ? 'on' : ''), !has, 'Acak')}
    ${bt('mPrev', IC.prev, '', !cur, 'Sebelumnya')}
    ${bt('mToggle', playing ? IC.pause : IC.play, 'big', !has, playing ? 'Jeda' : 'Play')}
    ${bt('mNext', IC.next, '', !has, 'Berikutnya')}
    ${bt('mRep', IC.rep + (o.rep === 'one' ? '<i>1</i>' : ''), 'tg ' + (o.rep !== 'off' ? 'on' : ''), !has, 'Ulangi')}
  </div>
  <div class="seek"><span id="mcur">${mt(cur ? M.audio.currentTime : 0)}</span>
  <input type="range" id="mseek" min="0" max="1000" step="1" value="${pos}" style="--p:${pos / 10}%" ${cur ? '' : 'disabled'} aria-label="Posisi lagu">
  <span id="mtot">${mt(cur ? d : 0)}</span></div></div>`;
  const list = `<label class="add">+ Tambah lagu<input type="file" accept="audio/*,.mp3,.m4a,.aac,.wav,.ogg,.flac" multiple hidden data-bind="music"></label>
  ${has ? L.map(t => {
    const on = M.cur === t.id, pl = on && !M.audio.paused;
    return `<div class="li"><button class="pl ${on ? 'on' : ''}" data-act="${on ? 'mToggle' : 'mPlay'}" data-id="${t.id}" aria-label="${pl ? 'Jeda' : 'Play'}">${pl ? IC.pause : IC.play}</button>
    <div class="nm"><b>${esc(t.name)}</b><small>${on ? (pl ? 'Sedang diputar · ' : 'Dijeda · ') : ''}${sz(t.size)}</small></div>
    <button class="x" style="position:static;flex:none" data-act="mDel" data-id="${t.id}">×</button></div>`;
  }).join('') : '<div class="empty">Belum ada lagu. Tekan + Tambah lagu.</div>'}
  <p style="font-size:12px;margin-top:14px;opacity:.7">Lagu disimpan di browser perangkat ini saja.</p>`;
  return `<h1>Musik</h1><p class="date">Lagu terus berputar walau kamu pindah halaman.</p>${player}${list}`;
};
