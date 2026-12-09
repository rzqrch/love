/* Musik: daftar lagu + pemutar bergaya Spotify.
   File lagu baru disimpan di Supabase Storage (kita-music).
   Daftar lagu disimpan di tabel public.music_tracks.
   Lagu lama di IndexedDB tetap dipertahankan sebagai cadangan dan bisa dimigrasikan.
   Elemen audio tetap di luar #app agar musik tidak berhenti saat pindah halaman. */

const M = {
  list: [], cur: null, audio: new Audio(), url: '', db: null,
  hist: [], played: new Set(), seeking: false
};
/* ---------- Backsound otomatis ---------- */
/* Upload file instrumental ke folder music/backsound.mp3 di root website. */
const MB = {
  audio: new Audio('/music/backsound.mp3'),
  enabled: true
};
MB.audio.loop = true;
MB.audio.volume = 0.35;

function musicPauseBackground() {
  MB.audio.pause();
}

function musicStartBackground() {
  if (!MB.enabled || (M.cur && !M.audio.paused)) return;
  if (!MB.audio.src) MB.audio.src = '/music/backsound.mp3';
  MB.audio.play().catch(() => {
    /* Browser menunggu interaksi pengguna; klik berikutnya akan mencoba lagi. */
  });
}

/* Mulai backsound setelah interaksi pertama, kecuali klik untuk memutar lagu utama. */
function musicBackgroundGesture(e) {
  const target = e.target && e.target.closest
    ? e.target.closest('[data-act="mPlay"], [data-act="mToggle"], [data-act="mNext"], [data-act="mPrev"]')
    : null;
  if (target) return;
  musicStartBackground();
  if (!MB.audio.paused) {
    document.removeEventListener('pointerdown', musicBackgroundGesture);
    document.removeEventListener('keydown', musicBackgroundGesture);
  }
}
document.addEventListener('pointerdown', musicBackgroundGesture);
document.addEventListener('keydown', musicBackgroundGesture);

const DBN = 'kita-music', ST = 'tracks';
const MUSIC_BUCKET = 'kita-music';
const mo = () => S.mopt || (S.mopt = { shuf: false, rep: 'all' });

/* ---------- Penyimpanan lokal lama (cadangan/migrasi) ---------- */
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

function musicClient() {
  if (typeof sb === 'undefined' || !sb) {
    throw new Error('Koneksi Supabase belum tersedia. Periksa js/db.js dan urutan pemanggilan script.');
  }
  return sb;
}
function musicPublicUrl(path) {
  return musicClient().storage.from(MUSIC_BUCKET).getPublicUrl(path).data.publicUrl;
}
function musicId() {
  return (Date.now().toString(36) + Math.random().toString(36).slice(2, 10));
}
function musicExt(name) {
  const m = String(name || '').match(/\.([a-z0-9]{2,8})$/i);
  return m ? m[1].toLowerCase() : 'mp3';
}
function musicError(prefix, error) {
  console.error(prefix, error);
  return new Error(prefix + ': ' + (error?.message || 'Terjadi kesalahan Supabase'));
}

/* ---------- Sinkronisasi cloud ---------- */
async function musicLoadCloud() {
  const { data, error } = await musicClient()
    .from('music_tracks')
    .select('id,name,size,path,added')
    .order('added', { ascending: true });
  if (error) throw musicError('Gagal mengambil daftar lagu', error);
  return (data || []).map(row => ({
    id: row.id,
    name: row.name,
    size: Number(row.size) || 0,
    path: row.path,
    added: Number(row.added) || Date.now(),
    url: musicPublicUrl(row.path),
    cloud: true
  }));
}

async function musicUploadOne(file, originalId) {
  const id = originalId || musicId();
  const name = String(file.name || 'Lagu').replace(/\.[^.]+$/, '');
  const path = id + '.' + musicExt(file.name);
  const { error: uploadError } = await musicClient().storage
    .from(MUSIC_BUCKET)
    .upload(path, file, {
      contentType: file.type || 'audio/mpeg',
      cacheControl: '3600',
      upsert: false
    });
  if (uploadError) throw musicError('Gagal mengunggah file musik', uploadError);

  const row = {
    id, name, size: file.size || 0, path, added: Date.now()
  };
  const { error: insertError } = await musicClient()
    .from('music_tracks')
    .insert(row);

  if (insertError) {
    await musicClient().storage.from(MUSIC_BUCKET).remove([path]);
    throw musicError('File terunggah, tetapi daftar lagu gagal disimpan', insertError);
  }

  return { ...row, url: musicPublicUrl(path), cloud: true };
}

async function musicInit() {
  try {
    M.list = await musicLoadCloud();
  } catch (e) {
    console.error(e);
    alert('Daftar musik dari cloud belum bisa dimuat. Periksa koneksi Supabase dan login kamu.\n\n' + e.message);
    M.list = [];
  }

  /* Tawarkan migrasi lagu lama dari IndexedDB. File lama tidak dihapus. */
  try {
    const oldTracks = (await mreq('readonly', s => s.getAll()))
      .sort((a, b) => a.added - b.added)
      .filter(t => t.blob && !M.list.some(c => c.id === t.id));

    if (oldTracks.length) {
      const yes = confirm(
        'Ditemukan ' + oldTracks.length + ' lagu lama yang masih tersimpan di perangkat ini.\n\n' +
        'Unggah ke cloud agar bisa diputar dari HP lain? File lama tetap disimpan sebagai cadangan.'
      );
      if (yes) {
        let ok = 0, fail = 0;
        for (const old of oldTracks) {
          try {
            const file = new File([old.blob], old.name + '.' + musicExt(old.name), {
              type: old.blob.type || 'audio/mpeg'
            });
            const uploaded = await musicUploadOne(file, old.id);
            M.list.push(uploaded);
            ok++;
          } catch (e) {
            console.error('Migrasi lagu gagal:', old.name, e);
            fail++;
          }
        }
        M.list.sort((a, b) => a.added - b.added);
        if (ok || fail) alert('Migrasi lagu selesai. Berhasil: ' + ok + (fail ? '\nGagal: ' + fail : '') +
          '\nLagu lama tetap tersimpan di perangkat ini.');
      }
    }
  } catch (e) {
    console.warn('Pemeriksaan lagu lama dilewati:', e);
  }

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
  let fail = 0, added = 0;
  for (const f of files) {
    if (!(f.type.startsWith('audio') || /\.(mp3|m4a|aac|wav|ogg|oga|flac|opus|weba)$/i.test(f.name))) {
      fail++;
      continue;
    }
    try {
      const track = await musicUploadOne(f);
      M.list.push(track);
      added++;
    } catch (e) {
      console.error('Tambah lagu gagal:', f.name, e);
      fail++;
      if (fail === 1) alert('Gagal menambahkan lagu "' + f.name + '".\n\n' + e.message);
    }
  }
  M.list.sort((a, b) => a.added - b.added);
  if (fail) alert(fail + ' lagu gagal ditambahkan. Pastikan kamu sudah login dan bucket Supabase bernama kita-music sudah dibuat.');
  if (added) alert(added + ' lagu berhasil diunggah ke cloud. Lagu bisa diakses dari perangkat lain.');
  musicChanged();
}

async function musicDel(id) {
  const t = M.list.find(x => x.id === id);
  if (!t) return;
  if (!confirm('Hapus lagu "' + t.name + '" dari daftar bersama?')) return;
  if (M.cur === id) mStop();

  try {
    if (t.path) {
      const { error } = await musicClient().storage.from(MUSIC_BUCKET).remove([t.path]);
      if (error) throw musicError('Gagal menghapus file dari cloud', error);
      const { error: dbError } = await musicClient().from('music_tracks').delete().eq('id', id);
      if (dbError) throw musicError('File terhapus, tetapi daftar cloud gagal diperbarui', dbError);
    } else {
      /* Lagu lokal lama yang belum dimigrasikan */
      try { await mreq('readwrite', s => s.delete(id)); } catch (e) {}
    }
    M.list = M.list.filter(x => x.id !== id);
    M.hist = M.hist.filter(x => x !== id);
    M.played.delete(id);
    musicChanged();
  } catch (e) {
    alert(e.message);
  }
}

async function musicClear() {
  if (!confirm('Hapus semua lagu dari cloud dan perangkat ini?')) return;
  try {
    const cloud = M.list.filter(t => t.path);
    if (cloud.length) {
      const { error: storageError } = await musicClient().storage
        .from(MUSIC_BUCKET).remove(cloud.map(t => t.path));
      if (storageError) throw musicError('Gagal menghapus file musik', storageError);
      const { error: tableError } = await musicClient().from('music_tracks').delete().not('id', 'is', null);
      if (tableError) throw musicError('Gagal menghapus daftar musik', tableError);
    }
    try { await mreq('readwrite', s => s.clear()); } catch (e) {}
    mStop();
    M.list = [];
    musicChanged();
  } catch (e) {
    alert(e.message);
  }
}

/* ---------- Pemutar ---------- */
function mPlay(id, back) {
  const t = M.list.find(x => x.id === id);
  if (!t) return;
  if (!back && M.cur && M.cur !== id) {
    M.hist.push(M.cur);
    if (M.hist.length > 50) M.hist.shift();
  }
  M.played.add(id);

  if (M.url) {
    URL.revokeObjectURL(M.url);
    M.url = '';
  }
  M.cur = id;
  musicPauseBackground();
  if (t.blob) {
    M.url = URL.createObjectURL(t.blob);
    M.audio.src = M.url;
  } else if (t.url) {
    M.audio.src = t.url;
  } else {
    M.cur = null;
    alert('Alamat file lagu tidak ditemukan. Coba muat ulang halaman.');
    musicChanged();
    return;
  }

  M.audio.play().catch(e => {
    if (e.name === 'AbortError') return;
    M.cur = null;
    musicChanged();
    musicStartBackground();
    if (e.name === 'NotSupportedError') alert('Format lagu ini tidak bisa diputar di perangkat ini.');
    else alert('Lagu gagal diputar. Periksa koneksi internet atau file musik di Supabase.');
  });
  if ('mediaSession' in navigator && window.MediaMetadata) {
    navigator.mediaSession.metadata = new MediaMetadata({ title: t.name, artist: 'Kita' });
  }
  musicChanged();
}

function mStop() {
  M.audio.pause();
  M.audio.currentTime = 0;
  M.audio.removeAttribute('src');
  M.audio.load();
  if (M.url) {
    URL.revokeObjectURL(M.url);
    M.url = '';
  }
  M.cur = null;
  M.hist = [];
  M.played = new Set();
  musicChanged();
  musicStartBackground();
}

function mToggle() {
  if (!M.cur) {
    const L = M.list;
    const n = mo().shuf ? L[Math.floor(Math.random() * L.length)] : L[0];
    if (n) mPlay(n.id);
  } else if (M.audio.paused) {
    musicPauseBackground();
    M.audio.play().catch(() => musicStartBackground());
  } else {
    M.audio.pause();
    musicStartBackground();
  }
}

function mPick(auto) {
  const L = M.list;
  if (!L.length) return null;
  const i = L.findIndex(x => x.id === M.cur);
  if (mo().shuf && L.length > 1) {
    let pool = L.filter(x => !M.played.has(x.id));
    if (!pool.length) {
      if (auto && mo().rep !== 'all') return null;
      M.played = new Set([M.cur]);
      pool = L.filter(x => x.id !== M.cur);
    }
    return pool[Math.floor(Math.random() * pool.length)];
  }
  if (i + 1 >= L.length && auto && mo().rep !== 'all') return null;
  return L[(i + 1) % L.length];
}
function mAdvance(auto) {
  const n = mPick(auto);
  n ? mPlay(n.id) : mStop();
}
const mNext = () => mAdvance(false);

function mPrev() {
  if (!M.cur) return;
  if (M.audio.currentTime > 3) {
    M.audio.currentTime = 0;
    return;
  }
  const id = M.hist.pop();
  if (id && M.list.some(x => x.id === id)) return mPlay(id, true);
  const L = M.list, i = L.findIndex(x => x.id === M.cur);
  if (L.length) mPlay(L[(i - 1 + L.length) % L.length].id, true);
}

function mShuf() {
  const o = mo();
  o.shuf = !o.shuf;
  M.played = new Set(M.cur ? [M.cur] : []);
  save();
  musicChanged();
}
function mRep() {
  const o = mo();
  o.rep = { all: 'one', one: 'off', off: 'all' }[o.rep] || 'all';
  save();
  musicChanged();
}

M.audio.addEventListener('ended', () => {
  if (mo().rep === 'one') {
    M.audio.currentTime = 0;
    M.audio.play().catch(() => {});
  } else mAdvance(true);
});
M.audio.addEventListener('play', () => {
  musicPauseBackground();
  musicChanged();
});
M.audio.addEventListener('pause', () => {
  musicChanged();
  window.setTimeout(() => {
    if (M.cur && M.audio.paused) musicStartBackground();
  }, 0);
});

/* ---------- Progress bar ---------- */
const mt = s => isFinite(s) && s > 0
  ? Math.floor(s / 60) + ':' + p2(Math.floor(s % 60))
  : '0:00';

function tick() {
  const bar = $('#mseek');
  if (!bar) return;
  const a = M.audio, d = a.duration, c = M.cur ? a.currentTime : 0;
  $('#mcur').textContent = mt(c);
  $('#mtot').textContent = mt(M.cur ? d : 0);
  if (!M.seeking) {
    const p = M.cur && d > 0 && isFinite(d) ? c / d * 1000 : 0;
    bar.value = p;
    bar.style.setProperty('--p', p / 10 + '%');
  }
}
['timeupdate', 'loadedmetadata', 'durationchange'].forEach(e => M.audio.addEventListener(e, tick));

document.addEventListener('input', e => {
  if (e.target.id !== 'mseek') return;
  const d = M.audio.duration;
  M.seeking = true;
  if (d > 0 && isFinite(d)) M.audio.currentTime = e.target.value / 1000 * d;
  e.target.style.setProperty('--p', e.target.value / 10 + '%');
  $('#mcur').textContent = mt(M.audio.currentTime);
});
document.addEventListener('change', e => {
  if (e.target.id === 'mseek') M.seeking = false;
});

/* ---------- Tampilan ---------- */
function musicChanged() {
  updateMini();
  if (view === 'musik') render();
}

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
  if (!t || view === 'musik') {
    el.classList.remove('show');
    return;
  }
  el.innerHTML = `<span>🎵</span><b data-go="musik">${esc(t.name)}</b>
  <button data-act="mToggle" aria-label="${M.audio.paused ? 'Play' : 'Jeda'}">${M.audio.paused ? IC.play : IC.pause}</button>
  <button data-act="mNext" aria-label="Next">${IC.next}</button>
  <button data-act="mStop" aria-label="Stop">${IC.stop}</button>`;
  el.classList.add('show');
}

const sz = b => b > 1048576
  ? (b / 1048576).toFixed(1) + ' MB'
  : Math.max(1, Math.round(b / 1024)) + ' KB';

const musik = () => {
  const L = M.list, cur = L.find(x => x.id === M.cur), has = L.length > 0, o = mo();
  const playing = cur && !M.audio.paused, d = M.audio.duration;
  const pos = cur && d > 0 && isFinite(d) ? M.audio.currentTime / d * 1000 : 0;
  const bt = (act, ic, cls, off, label) =>
    `<button class="${cls}" data-act="${act}" aria-label="${label}" ${off ? 'disabled' : ''}>${ic}</button>`;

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
    <div class="nm"><b>${esc(t.name)}</b><small>${on ? (pl ? 'Sedang diputar · ' : 'Dijeda · ') : ''}${sz(t.size)}${t.path ? ' · Cloud' : ' · Lokal'}</small></div>
    <button class="x" style="position:static;flex:none" data-act="mDel" data-id="${t.id}">×</button></div>`;
  }).join('') : '<div class="empty">Belum ada lagu. Tekan + Tambah lagu.</div>'}
  <p style="font-size:12px;margin-top:14px;opacity:.7">Lagu baru tersimpan di cloud dan dapat diakses dari perangkat lain. Lagu bertanda Lokal masih tersimpan di perangkat ini.</p>`;

  return `<h1>Musik</h1><p class="date">Lagu terus berputar walau kamu pindah halaman.</p>${player}${list}`;
};
