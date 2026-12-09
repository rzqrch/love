/* Taman 3D (Three.js) + realtime berdua (Supabase Presence & Broadcast).
   Fungsi global yang dipakai file lain: startGarden, stopGarden, act, say, gardenMode.
   Semua yang lain ada di dalam IIFE ini supaya tidak bentrok dengan S, $, go, tick, dll. */
(() => {
const KEYS = ['mochi', 'amoy'];            /* mochi = kucing abu-abu, amoy = anjing coklat */
const SIT = { mochi: .6, amoy: -.6 };      /* posisi duduk di bangku */
const T = { built: false, raf: 0, mode3: true, demo: false, real: false, ch: null, sub: false, iv: 0, last: '', wander: 0 };
let R, scene, cam3, cam2, cam, cv, pets, me, pa, W = 1, H = 1, ov;
const clamp = v => Math.max(0, v);
const mat = (c, e) => new THREE.MeshStandardMaterial({ color: c, flatShading: true, roughness: 1, emissive: e || 0 });
const put = (geo, m, x, y, z, p) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); (p || scene).add(o); return o; };

/* ---------- Hewan ---------- */
function makePet(key) {
  const dog = key === 'amoy', g = new THREE.Group(), b = new THREE.Group(); g.add(b);
  const fur = mat(dog ? 0x8b5a2b : 0xa9a49e), dk = mat(dog ? 0x4f2f14 : 0x77726d), lt = mat(dog ? 0xd9b88f : 0xe2dfdb), bk = mat(0x1b1228);
  const body = put(new THREE.SphereGeometry(.5, 10, 8), fur, 0, .55, 0, b); body.scale.set(1, .9, 1.05);
  put(new THREE.SphereGeometry(.42, 10, 8), fur, 0, 1.25, .1, b);
  [-1, 1].forEach(s => {
    put(new THREE.SphereGeometry(.06, 6, 5), bk, s * .16, 1.32, .47, b);
    put(new THREE.SphereGeometry(.12, 6, 5), lt, s * .2, .1, .3, b);
    if (dog) { const e = put(new THREE.BoxGeometry(.16, .42, .12), dk, s * .38, 1.22, .05, b); e.rotation.z = s * .35; }
    else { const e = put(new THREE.ConeGeometry(.14, .3, 4), fur, s * .25, 1.66, .1, b); e.rotation.z = -s * .25; }
  });
  if (dog) { const sn = put(new THREE.SphereGeometry(.2, 8, 6), lt, 0, 1.13, .42, b); sn.scale.z = .8; put(new THREE.SphereGeometry(.07, 6, 5), bk, 0, 1.2, .6, b); }
  else put(new THREE.SphereGeometry(.05, 6, 5), mat(0xff8aa8), 0, 1.2, .5, b);
  const tail = put(dog ? new THREE.CylinderGeometry(.09, .05, .5, 6) : new THREE.CylinderGeometry(.06, .06, .85, 6), dog ? dk : fur, 0, dog ? .85 : .95, -.62, b);
  tail.rotation.x = dog ? .9 : .5;
  const sh = put(new THREE.CircleGeometry(.6, 12), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: .35 }), 0, .02, 0, g); sh.rotation.x = -Math.PI / 2;
  scene.add(g);
  return { key, g, b, tail, goal: null, speed: 3.4, sit: false, sitNext: false, jt: 0, wt: 0, awake: true };
}

/* ---------- Pulau (dibuat sekali) ---------- */
let fb, fp, fg;
function fail(msg) { const h = $('#stage'); if (h) h.innerHTML = '<div class="tmfail">' + msg + '</div>'; }
/* Dibuat sekali. T.built baru true kalau SEMUA berhasil, supaya error asli tidak tertutup percobaan berikutnya. */
function build() {
  if (T.built) return true;
  if (typeof THREE === 'undefined') { fail('Three.js belum termuat. Pastikan baris &lt;script&gt; Three.js ada di index.html (di atas config.js), lalu muat ulang tanpa cache.'); return false; }
  try { build0(); } catch (e) { console.error(e); cv = null; pets = null; fail('Taman 3D tidak bisa dibuka di browser ini (' + String(e.message || e).replace(/</g, '') + '). Pastikan akselerasi hardware (WebGL) aktif.'); return false; }
  T.built = true; return true;
}
function build0() {
  cv = document.createElement('canvas'); cv.id = 'cv';
  R = new THREE.WebGLRenderer({ canvas: cv, antialias: true }); R.setPixelRatio(Math.min(devicePixelRatio, 2));
  scene = new THREE.Scene(); scene.background = new THREE.Color(0x1a1446); scene.fog = new THREE.Fog(0x1a1446, 16, 34);
  cam3 = new THREE.PerspectiveCamera(45, 1, .1, 100);
  cam2 = new THREE.OrthographicCamera(-8, 8, 8, -8, .1, 100); cam2.position.set(0, 20, .01); cam2.lookAt(0, 0, 0);
  cam = cam3;
  scene.add(new THREE.AmbientLight(0xa4a4c8, .85));
  const dl = new THREE.DirectionalLight(0xdcdcf0, .7); dl.position.set(5, 10, 6); scene.add(dl);
  put(new THREE.CylinderGeometry(6, 5.6, 1.2, 12), [mat(0x14402f), mat(0x226b50), mat(0x14402f)], 0, -.6, 0);
  [[-5, -1.5, 1], [-4, -3.8, .8], [4.8, -2.5, 1.1], [3.2, -4.5, .9], [-4.6, 2.6, .85], [4.4, 2.4, .8]].forEach(([x, z, s]) => {
    put(new THREE.CylinderGeometry(.15 * s, .22 * s, 1.2 * s, 6), mat(0x5a3a24), x, .6 * s, z);
    put(new THREE.DodecahedronGeometry(1.15 * s), mat(0x2f7a4f), x, 1.9 * s, z);
    put(new THREE.DodecahedronGeometry(.8 * s), mat(0x3a8d5c), x + .2 * s, 2.8 * s, z);
  });
  const wood = mat(0xc2571a);
  put(new THREE.BoxGeometry(2.4, .12, .8), wood, 0, .5, -2.3);
  put(new THREE.BoxGeometry(2.4, .5, .1), wood, 0, .85, -2.65);
  [-1, 1].forEach(s => put(new THREE.BoxGeometry(.12, .5, .7), mat(0x6b2d0e), s * 1.1, .25, -2.3));
  const pond = put(new THREE.CircleGeometry(1.1, 16), mat(0x0a1a4a, 0x0a1f66), -2.4, .02, 1.6); pond.rotation.x = -Math.PI / 2;
  const pA = new THREE.Vector3(-4.3, 3, -3.2), pB = new THREE.Vector3(3.9, 3, -3.5), pts = [];
  [pA, pB].forEach(p => put(new THREE.CylinderGeometry(.07, .1, 3.2, 6), mat(0x5a3a24), p.x, 1.5, p.z));
  for (let i = 0; i <= 20; i++) { const t = i / 20, v = pA.clone().lerp(pB, t); v.y -= .7 * Math.sin(Math.PI * t); pts.push(v); }
  scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0x998866 })));
  for (let i = 1; i < 8; i++) { const v = pts[Math.round(i * 20 / 8)]; put(new THREE.SphereGeometry(.13, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffe29a }), v.x, v.y - .12, v.z).scale.y = 1.5; }
  [-2, 2].forEach(x => { const pl = new THREE.PointLight(0xffc870, .9, 9); pl.position.set(x, 2.4, -2.8); scene.add(pl); });
  const mc = [0xf06292, 0xffa726, 0xb388ff, 0xff7aa2];
  for (let i = 0; i < 14; i++) {
    const a = i * 2.4, r = 1.8 + ((i * 37) % 35) / 10, x = Math.cos(a) * r, z = Math.sin(a) * r;
    put(new THREE.CylinderGeometry(.04, .05, .18, 5), mat(0xeeeeee), x, .09, z);
    put(new THREE.SphereGeometry(.14, 7, 4, 0, Math.PI * 2, 0, Math.PI / 2), mat(mc[i % 4], mc[i % 4] & 0x3f3f3f), x, .17, z);
  }
  const N = 70; fb = []; fp = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) { const a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * 5.4; fb.push([Math.cos(a) * r, .3 + Math.random() * 2.2, Math.sin(a) * r, Math.random() * 6]); }
  fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.BufferAttribute(fp, 3));
  scene.add(new THREE.Points(fg, new THREE.PointsMaterial({ color: 0xe8ffb0, size: .12, transparent: true, opacity: .9 })));
  pets = { mochi: makePet('mochi'), amoy: makePet('amoy') };
  pets.mochi.g.position.set(2.2, 0, 1.2); pets.amoy.g.position.set(-1.6, 0, -.6); pets.amoy.g.rotation.y = .8;
  /* ketuk tanah untuk berjalan */
  const ray = new THREE.Raycaster(), pl = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit = new THREE.Vector3();
  cv.addEventListener('pointerdown', e => {
    const r = cv.getBoundingClientRect();
    ray.setFromCamera({ x: ((e.clientX - r.left) / r.width) * 2 - 1, y: -((e.clientY - r.top) / r.height) * 2 + 1 }, cam);
    if (me && ray.ray.intersectPlane(pl, hit) && Math.hypot(hit.x, hit.z) < 6) walk(me, hit.x, hit.z);
  });
  addEventListener('resize', fit);
}
function fit() {
  if (!cv) return; W = cv.clientWidth || 300; H = cv.clientHeight || 340; R.setSize(W, H, false);
  const a = W / H, k = Math.max(1, .95 / a);
  cam3.aspect = a; cam3.position.set(0, 7.5 * k, 10.5 * k); cam3.lookAt(0, .4, 0); cam3.updateProjectionMatrix();
  const hh = Math.max(7, 6.6 / a); cam2.top = hh; cam2.bottom = -hh; cam2.left = -hh * a; cam2.right = hh * a; cam2.updateProjectionMatrix();
}

/* ---------- Gerak ---------- */
function walk(p, x, z, sit) {
  const r = Math.hypot(x, z); if (r > 5.3) { x *= 5.3 / r; z *= 5.3 / r; }
  p.sit = false; p.sitNext = !!sit; p.goal = new THREE.Vector3(x, 0, z);
}
function step(p, dt, t) {
  let mv = false;
  if (p.goal) {
    const d = p.goal.clone().sub(p.g.position); d.y = 0; const l = d.length();
    if (l > .08) { d.normalize(); p.g.position.addScaledVector(d, Math.min(l, p.speed * dt)); p.g.rotation.y = Math.atan2(d.x, d.z); mv = true; }
    else { p.goal = null; if (p.sitNext) { p.sit = true; p.sitNext = false; p.g.position.set(SIT[p.key], .42, -2.3); p.g.rotation.y = 0; } }
  }
  let y = p.sit ? .42 : 0;
  if (p.jt > 0) { p.jt -= dt; y += Math.sin((1 - clamp(p.jt) / .7) * Math.PI) * 1.1; }
  p.g.position.y = y;
  p.b.position.y = mv ? Math.abs(Math.sin(t * 10)) * .09 : 0;
  p.b.rotation.z = p.wt > 0 ? Math.sin(t * 18) * .25 : 0; if (p.wt > 0) p.wt -= dt;
  p.b.scale.y = p.awake ? 1 : .9; p.b.rotation.x = p.awake ? 0 : .12;
  p.tail.rotation.z = p.awake ? Math.sin(t * 8) * .4 : 0;
}

/* ---------- Label & gelembung (HTML di atas kanvas) ---------- */
function mk(cls) { const d = document.createElement('div'); d.className = cls; ov.appendChild(d); return d; }
function label(p) { p.lb.innerHTML = (p.awake ? '' : '<i>z z z</i>') + p.key + (p === me ? ' (kamu)' : ''); }
function setAwake(v) {
  pa.awake = v; me.awake = true; label(pa); label(me);
  const s = $('#tmst'); if (s) { s.textContent = pa.key + (v ? ' sedang di taman' : ' sedang tidur'); s.classList.toggle('on', v); }
}
window.say = (text, who) => {
  const p = pets && pets[who || S.me]; if (!p || !p.bu) return;
  p.bu.textContent = text; p.bu.classList.add('show'); clearTimeout(p.bt); p.bt = setTimeout(() => p.bu.classList.remove('show'), 3500);
};
function hearts() {
  const v = me.g.position.clone().add(pa.g.position).multiplyScalar(.5); v.y = 1.8; v.project(cam);
  const x = (v.x * .5 + .5) * W, y = (-v.y * .5 + .5) * H;
  for (let i = 0; i < 5; i++) { const h = document.createElement('span'); h.className = 'heart'; h.textContent = '💗'; h.style.left = (x - 12 + (i - 2) * 16) + 'px'; h.style.top = (y - 10) + 'px'; h.style.animationDelay = (i * .12) + 's'; ov.appendChild(h); setTimeout(() => h.remove(), 2000); }
}
function hugFx() {
  me.g.lookAt(pa.g.position.x, me.g.position.y, pa.g.position.z); pa.g.lookAt(me.g.position.x, pa.g.position.y, me.g.position.z);
  me.jt = pa.jt = .7; hearts();
}
const near = () => pa.awake && me.g.position.distanceTo(pa.g.position) < 2.6;

/* ---------- Aksi (dipanggil dari events.js) ---------- */
const send = a => { if (T.ch && T.sub) T.ch.send({ type: 'broadcast', event: 'act', payload: { from: S.me, a } }); };
window.act = a => {
  if (!me) return;
  if (a === 'lambai') { me.wt = 1.3; say('👋', S.me); send(a); }
  if (a === 'lompat') { me.jt = .7; send(a); }
  if (a === 'duduk') { if (me.sit) { me.sit = false; me.g.position.y = 0; } else walk(me, SIT[S.me], -1.5, true); }
  if (a === 'peluk' && near()) { hugFx(); send(a); }
};
window.gardenMode = () => {
  cam = cam === cam3 ? cam2 : cam3;
  const b = $('#tm2d'); if (b) b.textContent = cam === cam3 ? '2D' : '3D';
};

/* ---------- Realtime berdua ---------- */
function applyPeer() {
  const arr = T.ch ? T.ch.presenceState()[pa.key] : null, d = arr && arr[arr.length - 1];
  T.real = !!d; const aw = T.real || T.demo;
  if (aw !== pa.awake) { if (!aw) { pa.goal = null; pa.sit = false; pa.sitNext = false; pa.g.position.y = 0; } setAwake(aw); }
  if (!d) return;
  if (d.sit === true) { if (!pa.sit && !pa.sitNext) walk(pa, SIT[pa.key], -1.5, true); }
  else if (typeof d.x === 'number' && typeof d.z === 'number') {
    const g = pa.goal || pa.g.position;
    if (pa.sit || pa.sitNext || Math.hypot(g.x - d.x, g.z - d.z) > .05) walk(pa, d.x, d.z);
  }
}
function join() {
  if (typeof sb === 'undefined' || !sb) return;
  const ch = sb.channel('taman', { config: { presence: { key: S.me }, broadcast: { self: false } } });
  ch.on('presence', { event: 'sync' }, applyPeer);
  ch.on('broadcast', { event: 'act' }, ({ payload }) => {
    if (!payload || payload.from !== pa.key) return;
    if (payload.a === 'lambai') { pa.wt = 1.3; say('👋', pa.key); }
    if (payload.a === 'lompat') pa.jt = .7;
    if (payload.a === 'peluk') hugFx();
  });
  ch.subscribe(st => { if (st === 'SUBSCRIBED') { T.sub = true; T.last = ''; } });
  T.ch = ch;
  T.iv = setInterval(() => {
    if (!T.sub) return;
    const t = me.goal || me.g.position, o = { x: +t.x.toFixed(2), z: +t.z.toFixed(2), sit: !!(me.sit || me.sitNext) }, j = JSON.stringify(o);
    if (j !== T.last) { T.last = j; ch.track(o); }
  }, 250);
}

/* ---------- Loop ---------- */
let last = 0;
function loop(now) {
  if (typeof view !== 'undefined' && view !== 'taman') return;
  const dt = Math.min(.05, (now - last) / 1000), t = now / 1000; last = now;
  step(me, dt, t);
  if (T.demo && !T.real) { T.wander -= dt; if (T.wander <= 0) { T.wander = 3 + Math.random() * 3; pa.speed = 1.4; walk(pa, (Math.random() - .5) * 8, (Math.random() - .5) * 8); } }
  step(pa, dt, t);
  const b = $('#bhug'); if (b) b.classList.toggle('off', !near());
  for (let i = 0; i < fb.length; i++) { const f = fb[i]; fp[i * 3] = f[0] + Math.sin(t * .5 + f[3]) * .4; fp[i * 3 + 1] = f[1] + Math.sin(t * .9 + f[3] * 2) * .25; fp[i * 3 + 2] = f[2] + Math.cos(t * .4 + f[3]) * .4; }
  fg.attributes.position.needsUpdate = true;
  KEYS.forEach(k => {
    const p = pets[k], v = p.g.position.clone(); v.y += 1.2; v.project(cam);
    const x = (v.x * .5 + .5) * W, y = (-v.y * .5 + .5) * H;
    p.lb.style.transform = 'translate(' + (x - p.lb.offsetWidth / 2) + 'px,' + (y - 62 - p.lb.offsetHeight) + 'px)';
    p.bu.style.transform = 'translate(' + (x - p.bu.offsetWidth / 2) + 'px,' + (y - 106 - p.bu.offsetHeight) + 'px)';
  });
  R.render(scene, cam);
  T.raf = requestAnimationFrame(loop);
}

/* ---------- Masuk / keluar halaman Taman ---------- */
window.stopGarden = () => {
  cancelAnimationFrame(T.raf); clearInterval(T.iv); T.sub = false; T.real = false;
  if (T.ch) { try { sb.removeChannel(T.ch); } catch (e) {} T.ch = null; }
};
window.startGarden = () => {
  stopGarden();
  if (!$('#stage') || !build()) return;
  const host = $('#stage');
  ov = $('#ov'); ov.innerHTML = ''; host.insertBefore(cv, host.firstChild);
  me = pets[S.me]; pa = pets[other()];
  KEYS.forEach(k => { pets[k].lb = mk('lbl'); pets[k].bu = mk('bub'); label(pets[k]); });
  T.demo = false; setAwake(false); fit();
  const st = $('#tmst'); if (st) st.onclick = () => { if (T.real) return; T.demo = !T.demo; applyPeer(); setAwake(T.demo); };
  const b = $('#tm2d'); if (b) b.textContent = cam === cam3 ? '2D' : '3D';
  join(); last = performance.now(); T.raf = requestAnimationFrame(loop);
};
})();
