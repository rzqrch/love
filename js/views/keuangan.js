/* Halaman Keuangan */
const uang = () => {
  const mm = today().slice(0, 7), mon = S.money.filter(x => x.date.slice(0, 7) === mm);
  const out = mon.filter(x => x.type === 'out').reduce((a, x) => a + x.amount, 0), inn = mon.filter(x => x.type === 'in').reduce((a, x) => a + x.amount, 0);
  const list = [...S.money].sort((a, b) => b.date.localeCompare(a.date));
  return `<h1>Keuangan</h1><p class="date">Uang masuk atau keluar, punya berdua atau salah satu.</p>
  <div class="chips"><span class="chip p">Keluar bulan ini: ${rp(out)}</span><span class="chip g">Masuk: ${rp(inn)}</span></div>
  <form data-form="money">
  <label class="f">Jenis</label><div class="pills">
  <label class="pill"><input type="radio" name="type" value="out" checked>Uang keluar</label>
  <label class="pill"><input type="radio" name="type" value="in">Uang masuk</label></div>
  <label class="f">Jumlah (Rp)</label><input type="number" name="amount" min="1" required placeholder="50000">
  <div class="row"><div><label class="f">Kategori</label><select name="cat"><option>Makan</option><option>Transport</option><option>Belanja</option><option>Hiburan</option><option>Tabungan</option><option>Lainnya</option></select></div>
  <div><label class="f">Tanggal</label><input type="date" name="date" value="${today()}" required></div></div>
  <label class="f">Uang siapa</label>${whoPills()}
  <label class="f">Catatan (opsional)</label><input type="text" name="note" placeholder="Misalnya: Bakso dekat kampus">
  <button class="btn full">Simpan catatan</button></form>
  <h3>Riwayat</h3>${list.length ? list.map(x => `<div class="li"><div>${x.type === 'out' ? '−' : '+'} ${rp(x.amount)}<small>${esc(x.cat)} · ${fmt(x.date)} · ${x.who === 'both' ? 'berdua' : NM[x.who]}${x.note ? ' · ' + esc(x.note) : ''}</small></div><button class="x" style="position:static" data-act="delMoney" data-id="${x.id}">×</button></div>`).join('') : '<div class="empty">Belum ada catatan.</div>'}`;
};
