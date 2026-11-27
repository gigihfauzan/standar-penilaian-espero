// Pembantu antarmuka. el() membuat elemen DOM secara aman: teks dari server tidak pernah lewat innerHTML.

export function el(tag, atribut = {}, ...anak) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(atribut || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') e.className = v;
    else if (k.startsWith('on') && typeof v === 'function') e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (const a of anak.flat(Infinity)) {
    if (a == null || a === false) continue;
    e.append(a instanceof Node ? a : document.createTextNode(String(a)));
  }
  return e;
}

export function ikon(nama) {
  return el('i', { 'data-lucide': nama, class: 'ikon', 'aria-hidden': 'true' });
}

// Mengubah <i data-lucide> menjadi SVG. Dipanggil setelah menampilkan halaman.
export function segarkanIkon() {
  if (window.lucide) window.lucide.createIcons();
}

// Satu bidang isian: label + input + petunjuk
export function medan(label, input, petunjuk) {
  return el('div', { class: 'medan' },
    el('label', { for: input.id }, label), input,
    petunjuk ? el('div', { class: 'petunjuk' }, petunjuk) : null);
}

export function tombolMemuat(tombol, sedang) {
  tombol.disabled = sedang;
  if (sedang) { tombol.dataset.memuat = 'ya'; tombol.setAttribute('aria-busy', 'true'); }
  else { delete tombol.dataset.memuat; tombol.removeAttribute('aria-busy'); }
}

export function toast(pesan, jenis = 'info') {
  const wadah = document.getElementById('toast');
  const t = el('div', { class: 'toast ' + jenis, role: jenis === 'galat' ? 'alert' : 'status' }, pesan);
  wadah.append(t);
  setTimeout(() => t.remove(), 5000);
}

export function tampilMemuat(wadah, teks = 'Memuat…') {
  wadah.replaceChildren(el('div', { class: 'keadaan', role: 'status' }, el('div', { class: 'pemutar' }), teks));
}

export function tampilGalat(wadah, pesan, ulangi) {
  wadah.replaceChildren(el('div', { class: 'keadaan', role: 'alert' },
    ikon('alert-triangle'), el('h2', {}, 'Terjadi masalah'), el('p', {}, pesan),
    ulangi ? el('button', { class: 'tombol', type: 'button', onclick: ulangi }, 'Coba lagi') : null));
  segarkanIkon();
}

export function tampilKosong(wadah, judul, teks, namaIkon = 'inbox') {
  wadah.replaceChildren(el('div', { class: 'keadaan' }, ikon(namaIkon), el('h2', {}, judul), el('p', {}, teks)));
  segarkanIkon();
}