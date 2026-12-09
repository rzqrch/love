/* Data (localStorage) dan fungsi bantu */
const KEY = 'kita-v1';
const $ = s => document.querySelector(s);
let S;
try { S = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
S = S || { me: 'mochi', since: '', memories: [], events: [], money: [], chat: [] };
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { alert('Penyimpanan penuh. Hapus beberapa foto.'); } };
const AV = { mochi: '🐱', amoy: '🐶' };
/* mochi (kucing) = nciss, amoy (anjing) = ciro. Nama hewan hanya tampil di taman. */
const NM = { mochi: 'nciss', amoy: 'ciro' };
const BLN = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const p2 = n => String(n).padStart(2, '0');
const today = () => { const d = new Date(); return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()); };
const fmt = d => { const x = new Date(d + 'T00:00'); return x.getDate() + ' ' + BLN[x.getMonth()].slice(0, 3) + ' ' + x.getFullYear(); };
const rp = n => 'Rp ' + Number(n).toLocaleString('id-ID');
const other = () => S.me === 'mochi' ? 'amoy' : 'mochi';
const shrink = f => new Promise(r => {
  const i = new Image(), u = URL.createObjectURL(f);
  i.onload = () => {
    const k = Math.min(1, 640 / Math.max(i.width, i.height)), c = document.createElement('canvas');
    c.width = i.width * k; c.height = i.height * k;
    c.getContext('2d').drawImage(i, 0, 0, c.width, c.height);
    URL.revokeObjectURL(u); r(c.toDataURL('image/jpeg', .7));
  };
  i.src = u;
});

/* Pilihan "untuk siapa" dipakai di Kalender dan Keuangan */
const whoPills = () => `<div class="pills">
<label class="pill"><input type="radio" name="who" value="both" checked>🐱🐶 Berdua</label>
<label class="pill"><input type="radio" name="who" value="mochi">🐱 nciss</label>
<label class="pill"><input type="radio" name="who" value="amoy">🐶 ciro</label></div>`;
