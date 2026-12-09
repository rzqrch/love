/* Halaman Kalender dan form agenda */
const evOn = ds => S.events.filter(e => e.date === ds || (e.yearly && e.date.slice(5) === ds.slice(5)));

const kal = () => {
  const y = cal.getFullYear(), mo = cal.getMonth(), first = (new Date(y, mo, 1).getDay() + 6) % 7, nd = new Date(y, mo + 1, 0).getDate();
  let cells = ['Sen','Sel','Rab','Kam','Jum','Sab','Min'].map(d => `<b>${d}</b>`).join('') + '<i></i>'.repeat(first);
  const list = [];
  for (let d = 1; d <= nd; d++) {
    const ds = y + '-' + p2(mo + 1) + '-' + p2(d), ev = evOn(ds), mem = S.memories.some(m => m.date === ds), aniv = mo === 11 && d === 14;
    if (aniv) list.push({ e: { title: '💙 Anniversary', who: 'both', yearly: true, fixed: true }, ds });
    ev.forEach(e => list.push({ e, ds }));
    cells += `<button class="day ${ds === today() ? 'now' : ''} ${aniv ? 'aniv' : ''}" data-go="aNew" data-id="${ds}">${d}<span>${ev.map(e => `<u class="${e.who === 'both' ? '' : 'bl'}"></u>`).join('')}${mem ? '<u class="h"></u>' : ''}</span></button>`;
  }
  return `<div class="top"><h1>Kalender</h1><button class="btn" data-go="aNew" data-id="${today()}">+ Agenda</button></div>
  <div class="card"><div class="mh"><button data-act="prev">←</button>${BLN[mo]} ${y}<button data-act="next">→</button></div><div class="cal">${cells}</div>
  <p style="font-size:12px;margin-top:10px">● Berdua &nbsp; <span style="color:#3b82f6">●</span> Pribadi &nbsp; <span style="color:#f9a8c4">●</span> Ada kenangan &nbsp; <span style="color:rgba(59,130,246,.6)">♥</span> Anniversary</p></div>
  ${list.length ? list.map(({ e, ds }) => `<div class="li"><div>${esc(e.title)}<small>${fmt(ds)}${e.time ? ' · ' + esc(e.time) : ''} · ${e.who === 'both' ? 'berdua' : NM[e.who]}${e.yearly ? ' · tiap tahun' : ''}</small></div>${e.fixed ? '' : `<button class="x" style="position:static" data-act="delEv" data-id="${e.id}">×</button>`}</div>`).join('')
    : '<div class="empty">Belum ada agenda bulan ini. Ketuk tanggal untuk menambah.</div>'}`;
};

const aNew = () => `<a class="back" data-go="kalender">← Kalender</a><h1>Agenda baru</h1>
<form data-form="ev">
<label class="f">Agenda</label><input type="text" name="title" required placeholder="Misalnya: Nonton bioskop">
<div class="row"><div><label class="f">Tanggal</label><input type="date" name="date" value="${arg || today()}" required></div>
<div><label class="f">Jam (opsional)</label><input type="time" name="time"></div></div>
<label class="f">Untuk siapa</label>${whoPills()}
<label class="f"><input type="checkbox" name="yearly" value="1"> Ulangi tiap tahun (ulang tahun, anniversary)</label>
<label class="f">Catatan (opsional)</label><textarea name="note" rows="3"></textarea>
<button class="btn full">Simpan agenda</button></form>`;
