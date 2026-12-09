/* Klik, perubahan input, submit form, menu, surat.
   Semua simpan/hapus data lewat run(...) di db.js (menampilkan "Menyimpan..." dan menangani error). */
document.addEventListener('click', async e => {
  const t = e.target.closest('[data-go],[data-act]'); if (!t) return;
  if (t.dataset.go) { $('#sheet').classList.remove('show'); return go(t.dataset.go, t.dataset.id || null); }
  const a = t.dataset.act, m = S.memories.find(x => x.id === arg);
  if (a === 'prev') { cal.setMonth(cal.getMonth() - 1); render(); }
  if (a === 'next') { cal.setMonth(cal.getMonth() + 1); render(); }
  if (a === 'delPhoto' && m) { await run(() => delPhoto(m, +t.dataset.i)); render(); }
  if (a === 'delMem' && confirm('Hapus kenangan ini?')) { const id = arg; await run(() => delMemory(id)); go('kenangan'); }
  if (a === 'delEv') { await run(() => delEvent(t.dataset.id)); render(); }
  if (a === 'delMoney') { await run(() => delMoney(t.dataset.id)); render(); }
  if (a === 'mPlay') mPlay(t.dataset.id);
  if (a === 'mStop') mStop();
  if (a === 'mToggle') mToggle();
  if (a === 'mPrev') mPrev();
  if (a === 'mNext') mNext();
  if (a === 'mShuf') mShuf();
  if (a === 'mRep') mRep();
  if (a === 'mDel' && confirm('Hapus lagu ini?')) await musicDel(t.dataset.id);
  if (a === 'menu') openMenu();
  if (a === 'closeMenu') $('#sheet').classList.remove('show');
  if (a === 'reset' && confirm('Hapus SEMUA data kalian berdua di cloud (kenangan, foto, agenda, uang, pesan)? Tidak bisa dibatalkan.') && confirm('Yakin? Data di HP pasanganmu juga ikut hilang.')) {
    if (await run(wipeAll)) { await musicClear(); localStorage.removeItem(KEY); await lockApp(); }
  }
  if (a === 'lock') lockApp();
  if (a === 'letters') openLetters();
  if (a === 'closeLetters') $('#letters').classList.remove('show');
  if (['lambai', 'peluk', 'lompat', 'duduk'].includes(a)) act(a);
  if (a === 'mode2d') gardenMode();
});

document.addEventListener('change', async e => {
  const t = e.target, b = t.dataset.bind, m = S.memories.find(x => x.id === arg);
  if (b === 'photos' && m) { const files = [...t.files]; await run(() => addPhotos(m, files)); render(); }
  if (b === 'music') { await musicAdd([...t.files]); t.value = ''; }
  if (b === 'story' && m) await run(() => setStory(m, S.me, t.value));
  if (t.dataset.set === 'me') {
  S.me = t.value;
  save();
  openMenu();

  if (view === 'taman') {
    startGarden();
  } else {
    render();
  }
}
  if (t.dataset.set === 'since') await run(() => setSince(t.value));
});

document.addEventListener('submit', async e => {
  e.preventDefault();
  const f = e.target, d = Object.fromEntries(new FormData(f)), k = f.dataset.form, id = Date.now() + '';
  if (k === 'mem') { if (await run(() => addMemory({ id, title: d.title, date: d.date }))) go('kDet', id); }
  if (k === 'ev') {
    const ev = { id, title: d.title, date: d.date, time: d.time || '', who: d.who, yearly: !!d.yearly, note: d.note || '' };
    if (await run(() => addEvent(ev))) { const x = new Date(d.date + 'T00:00'); cal = new Date(x.getFullYear(), x.getMonth(), 1); go('kalender'); }
  }
  if (k === 'money') {
    const x = { id, type: d.type, amount: +d.amount, cat: d.cat, date: d.date, who: d.who, note: d.note || '' };
    if (await run(() => addMoney(x))) render();
  }
  if (k === 'chat' && d.text.trim()) { const text = d.text.trim(); if (await run(() => addChat(text))) { say(text); f.reset(); } }
});

function openMenu() {
  $('#sheetbox').innerHTML = `<div class="top"><h3 style="margin:0">Semua menu</h3><button class="x" style="position:static" data-act="closeMenu">×</button></div>
  <div class="menu"><button data-go="home"><span>🏠</span>Beranda</button><button data-go="kenangan"><span>📖</span>Kenangan</button><button data-go="kalender"><span>📅</span>Kalender</button><button data-go="taman"><span>🌳</span>Taman</button><button data-go="uang"><span>👛</span>Keuangan</button><button data-go="musik"><span>🎵</span>Musik</button></div>
  <label class="f">Saya sebagai</label><select data-set="me"><option value="mochi" ${S.me === 'mochi' ? 'selected' : ''}>🐱 nciss</option><option value="amoy" ${S.me === 'amoy' ? 'selected' : ''}>🐶 ciro</option></select>
  <label class="f">Tanggal jadian</label><input type="date" data-set="since" value="${S.since || ''}">
  <button class="link" data-act="lock">Kunci / keluar</button><br><button class="link" data-act="reset">Hapus semua data</button>`;
  $('#sheet').classList.add('show');
}
$('#sheet').addEventListener('click', e => { if (e.target.id === 'sheet') e.target.classList.remove('show'); });

function openLetters() {
  const L = $('#letters');
  L.innerHTML = `<div class="top"><h3 style="margin:0">Surat-surat di Taman</h3><button class="ico" data-act="closeLetters">×</button></div>` +
    (S.chat.length ? S.chat.map(c => `<div class="msg ${c.from === S.me ? 'me' : ''}"><small>${AV[c.from]} ${NM[c.from]} · ${new Date(c.ts).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}</small><br>${esc(c.text)}</div>`).join('') : '<p>Belum ada pesan.</p>');
  L.classList.add('show');
}
