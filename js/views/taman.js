/* Tampilan Taman (HTML). Animasi kanvas ada di js/garden.js */
const taman = () => `<div class="tm"><h1>Taman</h1><span class="status">ruang berdua</span><button class="ico" data-act="letters">✉ ${S.chat.length}</button></div>
<canvas id="cv"></canvas>
<div class="acts"><button data-act="lambai">👋<br>Lambai</button><button data-act="peluk">💗<br>Peluk</button><button data-act="lompat">⬇<br>Lompat</button><button data-act="duduk">🪑<br>Duduk</button></div>
<form class="say" data-form="chat"><input type="text" name="text" autocomplete="off" placeholder="Tulis pesan untuk ${NM[other()]}..."><button class="btn">Kirim</button></form>`;
