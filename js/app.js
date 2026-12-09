/* Status halaman, render, dan navigasi */
let view = 'home', arg = null, cal = new Date();

function render() {
  document.body.classList.toggle('dark', view === 'taman');
  $('#app').innerHTML = VIEWS[view]();
  const tab = { home: 'home', kenangan: 'kenangan', kNew: 'kenangan', kDet: 'kenangan', kalender: 'kalender', aNew: 'kalender', taman: 'taman' }[view];
  const B = (id, ic, t, c = '') => `<button class="${c} ${tab === id ? 'on' : ''}" data-go="${id}"><span>${ic}</span>${t}</button>`;
  $('#nav').innerHTML = B('kenangan', '📖', 'Kenangan') + B('kalender', '📅', 'Kalender') + B('home', '🏠', '', 'mid').replace('</span>', '</span>') +
    B('taman', '🌳', 'Taman') + `<button data-act="menu"><span>⋯</span>Menu</button>`;
  updateMini();
  if (view === 'taman') startGarden();
}
function go(v, a = null) { if (view === 'taman' && v !== 'taman') stopGarden(); view = v; arg = a; window.scrollTo(0, 0); render(); }
