/* Tampilan Taman (HTML). Kanvas 3D dan logikanya ada di js/garden.js.
   Urutan tombol .ico penting: tombol surat harus yang PERTAMA, karena db.js memperbarui angka surat lewat
   document.querySelector('.tm .ico'). */
const taman = () => `<div class="tm"><h1>Taman</h1><span class="status" id="tmst">${other()} sedang tidur</span><button class="ico" data-act="letters">✉ ${S.chat.length}</button><button class="ico" id="tm2d" data-act="mode2d">2D</button></div>
<div id="stage"><div id="ov"></div></div>
<div class="acts"><button data-act="lambai">👋<br>Lambai</button><button id="bhug" class="off" data-act="peluk">💗<br>Peluk</button><button data-act="lompat">⬇<br>Lompat</button><button data-act="duduk">🪑<br>Duduk</button></div>
<form class="say" data-form="chat"><input type="text" name="text" autocomplete="off" placeholder="Tulis pesan untuk ${NM[other()]}..."><button class="btn">Kirim</button></form>`;
