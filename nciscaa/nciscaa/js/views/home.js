/* Halaman Beranda */
const home = () => {
  const n = S.since ? Math.max(1, Math.floor((Date.now() - new Date(S.since + 'T00:00')) / 864e5) + 1) : null;
  const m = S.memories.length ? S.memories[Math.floor(Math.random() * S.memories.length)] : null;
  const nx = S.events.filter(e => e.date >= today()).sort((a, b) => a.date.localeCompare(b.date))[0];
  return `<h1>Halo, ${NM[S.me]} ${AV[S.me]}</h1>
  <p class="date">${n ? 'Hari ke-' + n + ' bersama 💗' : 'Isi tanggal jadian di Menu untuk menghitung hari.'}</p>
  ${m ? `<div class="hero" data-go="kDet" data-id="${m.id}">${m.photos[0] ? `<img src="${m.photos[0]}">` : ''}<div><span class="tag">kenangan acak</span><br><b>${esc(m.title)}</b><br><small>${fmt(m.date)}</small></div></div>` : '<div class="empty">Belum ada kenangan. Buka tab Kenangan.</div>'}
  <div class="card"><h4>📅 Agenda berikutnya</h4>${nx ? `<p>${esc(nx.title)} · ${fmt(nx.date)}${nx.time ? ' ' + esc(nx.time) : ''}</p>` : '<p><i>Belum ada agenda.</i></p>'}</div>`;
};
