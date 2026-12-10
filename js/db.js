/* Cloud (Supabase): data kenangan, agenda, uang, pesan, dan foto.
   S tetap dipakai sebagai salinan di memori supaya semua halaman (views) tidak perlu diubah.
   Yang disimpan di perangkat hanya: siapa "saya" dan pilihan musik. */
const BUCKET = 'kita-photos';
const CFG_OK = typeof KITA !== 'undefined' && !/GANTI/.test(KITA.url + KITA.key);
const sb = CFG_OK && window.supabase ? window.supabase.createClient(KITA.url, KITA.key) : null;

/* ---------- Indikator "Menyimpan..." dan pembungkus error ---------- */
let busyN = 0;
function busy(d) { busyN += d; const el = $('#busy'); if (el) el.classList.toggle('show', busyN > 0); }
async function run(fn) {
  busy(1);
  try { await fn(); return true; }
  catch (e) {
    console.error(e);
    alert('Gagal: ' + (e.message || e));
    try { await pull(); } catch (x) {}
    return false;
  } finally { busy(-1); }
}

/* ---------- Ambil semua data ---------- */
const purl = r => sb.storage.from(BUCKET).getPublicUrl(r.path).data.publicUrl;
/* Video dikenali dari akhiran nama file di penyimpanan (tidak perlu kolom baru di tabel photos). */
const VID_RE = /\.(mp4|mov|m4v|webm)$/i;
const isVid = r => !!r && VID_RE.test(r.path || '');
const VEXT = { 'video/mp4': 'mp4', 'video/quicktime': 'mov', 'video/webm': 'webm', 'video/x-m4v': 'm4v' };
/* Paket Supabase gratis membatasi satu file maks 50 MB. Kalau nanti upgrade, ubah dengan maxVideoMB di config.js. */
const MAX_VIDEO = (+KITA.maxVideoMB || 50) * 1024 * 1024;

async function pull() {
  const r = await Promise.all([
    sb.from('memories').select('*').order('date',{ascending: false}), sb.from('photos').select('*').order('created_at'),
    sb.from('events').select('*'), sb.from('money').select('*'),
    sb.from('chat').select('*').order('ts'), sb.from('settings').select('*').maybeSingle()
  ]);
  const bad = r.find(x => x.error); if (bad) throw bad.error;
  const [m, p, e, mo, c, st] = r.map(x => x.data);
  const ph = {}; p.forEach(x => (ph[x.memory_id] = ph[x.memory_id] || []).push(x));
  S.memories = m.map(x => { const rows = ph[x.id] || []; return { id: x.id, title: x.title, date: x.date, photos: rows.map(purl), _ph: rows, story: { mochi: x.story_mochi || '', amoy: x.story_amoy || '' } }; });
  S.events = e.map(x => ({ id: x.id, title: x.title, date: x.date, time: x.at_time || '', who: x.who, yearly: !!x.yearly, note: x.note || '' }));
  S.money = mo.map(x => ({ id: x.id, type: x.type, amount: Number(x.amount), cat: x.cat, date: x.date, who: x.who, note: x.note || '' }));
  S.chat = c.map(x => ({ id: x.id, from: x.from_who, text: x.text, ts: Number(x.ts) }));
  S.since = (st && st.since) || '';
}

/* ---------- Tulis data ---------- */
const must = ({ error }) => { if (error) throw error; };

async function addMemory(m) {
  must(await sb.from('memories').insert({ id: m.id, title: m.title, date: m.date }));
  S.memories.push({ ...m, photos: [], _ph: [], story: { mochi: '', amoy: '' } });
}
async function delMemory(id) {
  const m = S.memories.find(x => x.id === id), paths = m ? m._ph.map(r => r.path) : [];
  must(await sb.from('memories').delete().eq('id', id)); /* foto di tabel ikut terhapus (cascade) */
  if (paths.length) await sb.storage.from(BUCKET).remove(paths);
  S.memories = S.memories.filter(x => x.id !== id);
}
async function addPhotos(m, files) {
  const isV = f => (f.type || '').startsWith('video/') || VID_RE.test(f.name || '');
  /* cek ukuran semua video DULU, supaya tidak ada yang terunggah setengah-setengah */
  const big = files.filter(f => isV(f) && f.size > MAX_VIDEO);
  if (big.length) throw new Error('Video terlalu besar (maks ' + Math.round(MAX_VIDEO / 1048576) + ' MB): ' + big.map(f => (f.name || 'video') + ' ' + Math.round(f.size / 1048576) + ' MB').join(', ') + '.\nCoba potong atau kompres dulu videonya.');
  for (const f of files) {
    let blob, ext, ctype;
    if (isV(f)) {
      ext = VEXT[f.type] || ((f.name || '').match(VID_RE) || [])[1]?.toLowerCase() || 'mp4';
      blob = f; ctype = f.type || (ext === 'mov' ? 'video/quicktime' : 'video/' + ext);
    } else { blob = await shrinkBlob(f); ext = 'jpg'; ctype = 'image/jpeg'; }
    const id = Date.now() + Math.random().toString(36).slice(2, 7), path = m.id + '/' + id + '.' + ext;
    must(await sb.storage.from(BUCKET).upload(path, blob, { contentType: ctype, cacheControl: '31536000', upsert: true }));
    const row = { id, memory_id: m.id, path };
    const ins = await sb.from('photos').insert(row);
    if (ins.error) { await sb.storage.from(BUCKET).remove([path]); throw ins.error; }
    m._ph.push(row); m.photos.push(purl(row));
  }
}
async function delPhoto(m, i) {
  const r = m._ph[i]; if (!r) return;
  must(await sb.from('photos').delete().eq('id', r.id));
  await sb.storage.from(BUCKET).remove([r.path]);
  m._ph.splice(i, 1); m.photos.splice(i, 1);
}
/* Cerita disimpan per orang (kolom terpisah) supaya tidak saling menimpa */
async function setStory(m, who, text) {
  m.story[who] = text;
  must(await sb.from('memories').update({ ['story_' + who]: text }).eq('id', m.id));
}
async function addEvent(e) {
  must(await sb.from('events').insert({ id: e.id, title: e.title, date: e.date, at_time: e.time, who: e.who, yearly: e.yearly, note: e.note }));
  S.events.push(e);
}
async function delEvent(id) { must(await sb.from('events').delete().eq('id', id)); S.events = S.events.filter(x => x.id !== id); }
async function addMoney(x) {
  must(await sb.from('money').insert({ id: x.id, type: x.type, amount: x.amount, cat: x.cat, date: x.date, who: x.who, note: x.note }));
  S.money.push(x);
}
async function delMoney(id) { must(await sb.from('money').delete().eq('id', id)); S.money = S.money.filter(x => x.id !== id); }
async function addChat(text) {
  const c = { id: Date.now() + '-' + S.me, from: S.me, text, ts: Date.now() };
  must(await sb.from('chat').insert({ id: c.id, from_who: c.from, text: c.text, ts: c.ts }));
  S.chat.push(c);
}
async function setSince(v) { must(await sb.from('settings').upsert({ id: 1, since: v || null })); S.since = v || ''; }

async function wipeAll() {
  const paths = S.memories.flatMap(m => m._ph.map(r => r.path));
  for (const t of ['memories', 'events', 'money', 'chat']) must(await sb.from(t).delete().neq('id', ''));
  must(await sb.from('settings').delete().eq('id', 1));
  if (paths.length) await sb.storage.from(BUCKET).remove(paths);
}

/* ---------- Sinkron otomatis dengan pasangan ---------- */
let syncT, subbed = false;
const SAFE = ['home', 'kenangan', 'kalender']; /* halaman tanpa isian yang bisa terhapus saat disegarkan */
function startSync() {
  if (subbed) return; subbed = true;
  try { sb.channel('kita-sync').on('postgres_changes', { event: '*', schema: 'public' }, () => { clearTimeout(syncT); syncT = setTimeout(syncNow, 500); }).subscribe(); } catch (e) {}
  document.addEventListener('visibilitychange', () => { if (!document.hidden) syncNow(); });
}
async function syncNow() {
  if (busyN > 0) return; /* jangan menimpa saat sedang menyimpan */
  const seen = new Set(S.chat.map(c => c.id));
  try { await pull(); } catch (e) { return; }
  const fresh = S.chat.filter(c => !seen.has(c.id) && c.from !== S.me), last = fresh[fresh.length - 1];
  if (view === 'taman') {
    const b = document.querySelector('.tm .ico'); if (b) b.textContent = '✉ ' + S.chat.length;
    if (last) say(last.text, last.from);
  } else {
    const ae = document.activeElement, typing = ae && /INPUT|TEXTAREA|SELECT/.test(ae.tagName);
    const playing = [...document.querySelectorAll('video')].some(v => !v.paused);
    if (SAFE.includes(view) || (view === 'kDet' && !typing && !playing)) render();
  }
}

/* ---------- Pindahkan data lama dari perangkat ini ke cloud (sekali) ---------- */
async function migrate() {
  if (!OLD) return;
  const n = OLD.memories?.length || 0, f = (OLD.memories || []).reduce((a, m) => a + (m.photos?.length || 0), 0);
  if (!confirm(`Ditemukan data lama di perangkat ini (${n} kenangan, ${f} foto, ${OLD.events?.length || 0} agenda, ${OLD.money?.length || 0} catatan uang).\n\nPindahkan ke cloud supaya aman dan bisa dilihat berdua?`)) return;
  busy(1);
  try {
    const up = async (t, rows) => { if (rows.length) must(await sb.from(t).upsert(rows)); };
    await up('memories', (OLD.memories || []).map(m => ({ id: m.id, title: m.title, date: m.date, story_mochi: m.story?.mochi || '', story_amoy: m.story?.amoy || '' })));
    for (const m of OLD.memories || []) {
      for (let i = 0; i < (m.photos || []).length; i++) {
        const blob = await (await fetch(m.photos[i])).blob(), id = m.id + '-' + i, path = m.id + '/' + id + '.jpg';
        must(await sb.storage.from(BUCKET).upload(path, blob, { contentType: 'image/jpeg', cacheControl: '31536000', upsert: true }));
        await up('photos', [{ id, memory_id: m.id, path }]);
      }
    }
    await up('events', (OLD.events || []).map(e => ({ id: e.id, title: e.title, date: e.date, at_time: e.time || '', who: e.who || 'both', yearly: !!e.yearly, note: e.note || '' })));
    await up('money', (OLD.money || []).map(x => ({ id: x.id, type: x.type, amount: x.amount, cat: x.cat || '', date: x.date, who: x.who || 'both', note: x.note || '' })));
    await up('chat', (OLD.chat || []).map(c => ({ id: c.ts + '-' + c.from, from_who: c.from, text: c.text, ts: c.ts })));
    if (OLD.since && !S.since) await setSince(OLD.since);
    /* semua berhasil -> hapus salinan lama dari perangkat */
    const cur = JSON.parse(localStorage.getItem(KEY) || '{}');
    ['memories', 'events', 'money', 'chat', 'since'].forEach(k => delete cur[k]);
    localStorage.setItem(KEY, JSON.stringify(cur)); OLD = null;
    await pull(); render();
    alert('Selesai! Data lama sudah ada di cloud.');
  } catch (e) {
    console.error(e);
    alert('Pemindahan belum selesai: ' + (e.message || e) + '\nData lama di perangkat ini masih aman. Buka ulang aplikasi untuk mencoba lagi.');
  } finally { busy(-1); }
}
