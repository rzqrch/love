/* Taman: animasi kanvas 2D */
let G = { raf: 0, bubble: '', bt: 0, fx: '', ft: 0 };
function act(a) {
  const ch = G.ch; if (!ch) return;
  const me = ch[S.me], ot = ch[other()], W = G.W;
  G.fx = ''; ot.tx = ot.home; me.tx = me.home;
  if (a === 'lambai') { G.fx = '👋'; G.ft = 120; }
  if (a === 'lompat') me.j = .001;
  if (a === 'peluk') { me.tx = W * .5 - 50; ot.tx = W * .5 + 50; G.fx = '💗'; G.ft = 150; }
  if (a === 'duduk') { me.tx = W * .5 - 40; ot.tx = W * .5 + 40; }
}
function say(t, who) { G.bubble = t; G.bt = 240; G.bw = who || S.me; }

function startGarden() {
  cancelAnimationFrame(G.raf);
  const c = $('#cv'); if (!c) return;
  const ctx = c.getContext('2d'), W = c.width = c.clientWidth * 2, H = c.height = c.clientHeight * 2;
  G.W = W;
  const mk = x => ({ x, tx: x, home: x, j: 0 });
  G.ch = { mochi: mk(W * .66), amoy: mk(W * .34) };
  const ff = [...Array(36)].map(() => ({ x: Math.random() * W, y: H * .3 + Math.random() * H * .7, p: Math.random() * 6 }));
  const loop = t => {
    if (view !== 'taman') return;
    const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#1b1340'); g.addColorStop(1, '#2b2266');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(W * .85, H * .12, 26, 0, 7); ctx.fill();
    ctx.fillStyle = '#1f6b4f'; ctx.beginPath(); ctx.ellipse(W / 2, H * .72, W * .46, H * .22, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#143a63'; ctx.beginPath(); ctx.ellipse(W * .5, H * .86, 50, 16, 0, 0, 7); ctx.fill();
    ctx.font = '90px serif'; ctx.textAlign = 'center';
    ctx.fillText('🌲', W * .1, H * .58); ctx.fillText('🌲', W * .9, H * .56); ctx.fillText('🌳', W * .2, H * .5);
    ctx.font = '70px serif'; ctx.fillText('🪑', W * .5, H * .62);
    ff.forEach(f => { ctx.fillStyle = `rgba(255,240,150,${.3 + .5 * Math.abs(Math.sin(t / 700 + f.p))})`; ctx.beginPath(); ctx.arc(f.x + Math.sin(t / 900 + f.p) * 8, f.y, 3, 0, 7); ctx.fill(); });
    for (const k of ['amoy', 'mochi']) {
      const c = G.ch[k]; c.x += (c.tx - c.x) * .08;
      let jy = 0; if (c.j) { jy = -Math.abs(Math.sin(c.j * Math.PI)) * 70; c.j += .04; if (c.j >= 1) c.j = 0; }
      const y = H * .66 + jy;
      ctx.font = '96px serif'; ctx.fillText(AV[k], c.x, y);
      ctx.font = '800 26px sans-serif'; ctx.fillStyle = '#fff'; ctx.fillText(k, c.x, y + 40);
      {
        if (k === S.me && G.ft > 0) { ctx.font = '48px serif'; ctx.fillText(G.fx, c.x, y - 110 - (G.fx === '💗' ? (150 - G.ft) / 3 : 0)); G.ft--; }
        if (k === (G.bw || S.me) && G.bt > 0) { ctx.font = '700 26px sans-serif'; const w = ctx.measureText(G.bubble).width + 30; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.roundRect(c.x - w / 2, y - 190, w, 46, 22); ctx.fill(); ctx.fillStyle = '#16121a'; ctx.fillText(G.bubble, c.x, y - 158); G.bt--; }
      }
    }
    G.raf = requestAnimationFrame(loop);
  };
  G.raf = requestAnimationFrame(loop);
}
