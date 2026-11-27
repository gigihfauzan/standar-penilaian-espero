/**
 * Komponen UI dasar: ikon, toast, spinner, keadaan kosong.
 * Ikon berupa SVG inline (gaya Lucide, garis tipis) agar tidak ada
 * ketergantungan eksternal dan tetap berfungsi offline.
 */

const IKON = {
  home:        '<path d="M3 11.5 12 4l9 7.5"/><path d="M5 10v10h14V10"/>',
  users:       '<circle cx="9" cy="8" r="3"/><path d="M3 20a6 6 0 0 1 12 0"/><circle cx="17" cy="9" r="2"/><path d="M15 20a5 5 0 0 1 6-4"/>',
  book:        '<path d="M5 4h9a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3V4z"/><path d="M17 7h2v13H8"/>',
  clipboard:   '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4h6v3H9z"/><path d="M8 11h8M8 15h6"/>',
  chart:       '<path d="M4 20V10M10 20V4M16 20v-8M22 20H2"/>',
  settings:    '<circle cx="12" cy="12" r="3"/><path d="M19 12a7 7 0 0 0-.13-1.3l2-1.5-2-3.4-2.3 1a7 7 0 0 0-2.2-1.3L14 3h-4l-.4 2.5a7 7 0 0 0-2.2 1.3l-2.3-1-2 3.4 2 1.5A7 7 0 0 0 5 12c0 .44.04.87.13 1.3l-2 1.5 2 3.4 2.3-1c.66.55 1.4.99 2.2 1.3L10 21h4l.4-2.5c.8-.31 1.54-.75 2.2-1.3l2.3 1 2-3.4-2-1.5c.09-.43.13-.86.13-1.3z"/>',
  shield:      '<path d="M12 3 4 6v6c0 5 3.5 8.5 8 9 4.5-.5 8-4 8-9V6l-8-3z"/>',
  lock:        '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
  logout:      '<path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3"/><path d="M10 17l5-5-5-5"/><path d="M15 12H3"/>',
  menu:        '<path d="M4 6h16M4 12h16M4 18h16"/>',
  key:         '<circle cx="8" cy="15" r="4"/><path d="m11 12 9-9 3 3-3 3-2-2-3 3"/>',
  info:        '<circle cx="12" cy="12" r="9"/><path d="M12 8h.01M11 12h1v4h1"/>',
  check:       '<path d="m4 12 5 5 11-11"/>',
  x:           '<path d="M6 6l12 12M18 6 6 18"/>'
};

/** Mengembalikan string SVG untuk nama ikon tertentu. */
export function ikon(nama, ukuran = 18) {
  const isi = IKON[nama] || IKON.info;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${ukuran}" height="${ukuran}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${isi}</svg>`;
}

/** Toast singkat di kanan bawah. */
export function toast(pesan, jenis = 'info', durasi = 3500) {
  let wadah = document.getElementById('wadah-toast');
  if (!wadah) {
    wadah = document.createElement('div');
    wadah.id = 'wadah-toast';
    document.body.appendChild(wadah);
  }
  const el = document.createElement('div');
  el.className = 'toast ' + jenis;
  el.textContent = pesan;
  wadah.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(6px)';
    el.style.transition = 'opacity .2s, transform .2s';
    setTimeout(() => el.remove(), 220);
  }, durasi);
}

/** Mengganti isi #app dengan HTML yang diberikan. */
export function gantiHalaman(html) {
  const app = document.getElementById('app');
  if (app) app.innerHTML = html;
}

/** Spinner memuat di tengah area. */
export function memuat(pesan = 'Memuat...') {
  return `<div class="memuat-halaman"><div class="spinner"></div><p>${pesan}</p></div>`;
}

/** Keadaan kosong rapi. */
export function keadaanKosong(judul, pesan, ikonNama = 'info') {
  return `
    <div class="keadaan-kosong">
      <div class="ikon-kosong">${ikon(ikonNama, 24)}</div>
      <h3>${escape(judul)}</h3>
      <p>${escape(pesan)}</p>
    </div>
  `;
}

/** Escape HTML sederhana. */
export function escape(s) {
  return String(s === null || s === undefined ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

/** Mengikat event click pada selector (delegasi). */
export function klik(selector, handler) {
  document.addEventListener('click', (e) => {
    const target = e.target.closest(selector);
    if (target) handler(e, target);
  });
}
