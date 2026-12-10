/* Halaman Kenangan (daftar, tambah, detail) */
/* Gambar kecil: foto -> <img>, video -> <video> bisu yang menampilkan bingkai pertama */
const thumb = (m, i) => isVid(m._ph[i]) ? `<video src="${m.photos[i]}#t=0.1" muted playsinline preload="metadata"></video>` : `<img src="${m.photos[i]}">`;
const strip = m => `<div class="strip" data-go="kDet" data-id="${m.id}">${m.photos.slice(0, 3).map((p, i) => thumb(m, i)).join('')}<b>${esc(m.title)}</b><small>${fmt(m.date)}</small></div>`;

const kList = () => {
  const ms = [...S.memories].sort((a, b) => b.date.localeCompare(a.date));
  const nv = ms.reduce((a, m) => a + m._ph.filter(isVid).length, 0), ph = ms.reduce((a, m) => a + m.photos.length, 0) - nv;
  const st = ms.reduce((a, m) => a + (m.story.mochi ? 1 : 0) + (m.story.amoy ? 1 : 0), 0);
  const g = {}; ms.forEach(m => (g[m.date.slice(0, 7)] = g[m.date.slice(0, 7)] || []).push(m));
  return `<div class="top"><h1>Kenangan</h1><button class="btn" data-go="kNew">+ Tambah</button></div>
  <div class="chips"><span class="chip b">${ms.length} kenangan</span><span class="chip g">${ph} foto</span>${nv ? `<span class="chip v">${nv} video</span>` : ''}<span class="chip p">${st} cerita</span></div>` +
    (ms.length ? Object.keys(g).sort((a, b) => b.localeCompare(a)).map(k => { const [y, mo] = k.split('-'); return `<h3>${BLN[mo - 1]} ${y}</h3><div class="strips">${g[k].map(strip).join('')}</div>`; }).join('')
      : '<div class="empty">Belum ada kenangan. Tekan + Tambah.</div>');
};

const kNew = () => `<a class="back" data-go="kenangan">← Kenangan</a><h1>Kenangan baru</h1>
<form data-form="mem">
<label class="f">Judul</label><input type="text" name="title" required placeholder="Misalnya: Makan di Hakon">
<label class="f">Tanggal</label><input type="date" name="date" value="${today()}" required>
<button class="btn full">Simpan & tambah foto/video</button></form>`;

const kDet = () => {
  const m = S.memories.find(x => x.id === arg); if (!m) return kList();
  const o = other();
  return `<a class="back" data-go="kenangan">← Kenangan</a><h1>${esc(m.title)}</h1><p class="date">${fmt(m.date)}</p>
  ${m.photos.length ? `<div class="grid">${m.photos.map((p, i) => `<div>${isVid(m._ph[i]) ? `<video src="${p}#t=0.1" controls playsinline preload="metadata"></video>` : `<img src="${p}">`}<button class="x" data-act="delPhoto" data-i="${i}">×</button></div>`).join('')}</div>` : ''}
  <label class="add">+ Tambah foto/video<input type="file" accept="image/*,video/*" multiple hidden data-bind="photos"></label>
  <div class="card pink"><h4>${AV[S.me]} Ceritamu</h4><textarea rows="4" data-bind="story" placeholder="Tulis ceritamu...">${esc(m.story[S.me])}</textarea></div>
  <div class="card"><h4>${AV[o]} Cerita ${NM[o]}</h4>${m.story[o] ? `<p>${esc(m.story[o])}</p>` : `<p><i>${NM[o]} belum menulis versinya.</i></p>`}</div>
  <button class="link" data-act="delMem">Hapus kenangan ini</button>`;
};
