/**
 * js/ui.js
 * Fungsi bantu DOM yang aman terhadap XSS (tanpa innerHTML untuk data pengguna),
 * pembuat ikon Lucide garis tipis, notifikasi toast, serta format tanggal Indonesia.
 */

const NAMA_BULAN_ID = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
];

/**
 * Membuat elemen DOM secara terstruktur dan aman.
 * @param {string} tag
 * @param {Object=} atribut
 * @param {Array<Node|string|null|undefined>=} anak
 * @return {HTMLElement}
 */
export function buatElemen(tag, atribut = {}, anak = []) {
  const el = document.createElement(tag);
  for (const [kunci, nilai] of Object.entries(atribut)) {
    if (nilai === undefined || nilai === null || nilai === false) continue;
    if (kunci === 'className') {
      el.className = nilai;
    } else if (kunci === 'textContent') {
      el.textContent = nilai;
    } else if (kunci.startsWith('on') && typeof nilai === 'function') {
      el.addEventListener(kunci.slice(2).toLowerCase(), nilai);
    } else if (kunci === 'dataset' && typeof nilai === 'object') {
      for (const [dKey, dVal] of Object.entries(nilai)) {
        el.dataset[dKey] = dVal;
      }
    } else if (nilai === true) {
      el.setAttribute(kunci, '');
    } else {
      el.setAttribute(kunci, String(nilai));
    }
  }

  const daftarAnak = Array.isArray(anak) ? anak : [anak];
  for (const item of daftarAnak) {
    if (item === null || item === undefined || item === false) continue;
    if (typeof item === 'string' || typeof item === 'number') {
      el.appendChild(document.createTextNode(String(item)));
    } else if (item instanceof Node) {
      el.appendChild(item);
    }
  }
  return el;
}

/**
 * Mengosongkan isi elemen secara aman.
 * @param {HTMLElement} wadah
 */
export function bersihkan(wadah) {
  while (wadah.firstChild) {
    wadah.removeChild(wadah.firstChild);
  }
}

/**
 * Membuat placeholder ikon Lucide yang akan dirender oleh lucide.createIcons().
 * @param {string} namaIkon
 * @param {string=} kelasTambahan
 * @return {HTMLElement}
 */
export function ikonLucide(namaIkon, kelasTambahan = '') {
  const kelas = ['ikon', kelasTambahan].filter(Boolean).join(' ');
  return buatElemen('i', {
    'data-lucide': namaIkon,
    className: kelas,
    'aria-hidden': 'true'
  });
}

/**
 * Merender seluruh atribut data-lucide di dalam elemen target.
 * @param {HTMLElement=} akar
 */
export function segarkanIkon(akar) {
  if (window.lucide && typeof window.lucide.createIcons === 'function') {
    window.lucide.createIcons({
      attrs: {
        'stroke-width': '1.75'
      },
      ...(akar ? { root: akar } : {})
    });
  }
}

/**
 * Memvalidasi Data URI gambar logo agar aman digunakan sebagai src <img>.
 * @param {string} uri
 * @return {boolean}
 */
export function apakahLogoDataUriAman(uri) {
  if (typeof uri !== 'string' || !uri) return false;
  return /^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/.test(uri.trim());
}

/**
 * Membuat kotak status / peringatan yang jelas dan mudah dibaca.
 * @param {'bahaya'|'peringatan'|'sukses'|'info'} tipe
 * @param {string} pesan
 * @return {HTMLElement}
 */
export function buatKotakPesan(tipe, pesan) {
  const petaIkon = {
    bahaya: 'alert-circle',
    peringatan: 'alert-triangle',
    sukses: 'check-circle-2',
    info: 'info'
  };
  return buatElemen('div', {
    className: `peringatan-kotak peringatan-${tipe}`,
    role: tipe === 'bahaya' ? 'alert' : 'status'
  }, [
    ikonLucide(petaIkon[tipe] || 'info'),
    buatElemen('span', { textContent: pesan })
  ]);
}

/**
 * Menampilkan notifikasi toast singkat di sudut kanan bawah.
 * @param {string} pesan
 * @param {'sukses'|'bahaya'|'info'} tipe
 */
export function tampilkanToast(pesan, tipe = 'info') {
  const wadah = document.getElementById('wadah-toast');
  if (!wadah) return;

  const petaIkon = {
    sukses: 'check-circle-2',
    bahaya: 'alert-circle',
    info: 'info'
  };

  const toast = buatElemen('div', {
    className: `toast toast-${tipe}`
  }, [
    ikonLucide(petaIkon[tipe] || 'info'),
    buatElemen('span', { textContent: pesan })
  ]);

  wadah.appendChild(toast);
  segarkanIkon(toast);

  setTimeout(() => {
    if (toast.parentNode) {
      toast.parentNode.removeChild(toast);
    }
  }, 4200);
}

/**
 * Memformat tanggal sesuai format dokumen pilihan admin.
 * @param {Date} tanggal
 * @param {string} format
 * @return {string}
 */
export function formatTanggalIndonesia(tanggal, format) {
  const tgl = tanggal instanceof Date ? tanggal : new Date();
  const hari = String(tgl.getDate()).padStart(2, '0');
  const bulanAngka = String(tgl.getMonth() + 1).padStart(2, '0');
  const bulanNama = NAMA_BULAN_ID[tgl.getMonth()];
  const tahun = tgl.getFullYear();

  if (format === 'DD/MM/YYYY') {
    return `${hari}/${bulanAngka}/${tahun}`;
  }
  if (format === 'DD-MM-YYYY') {
    return `${hari}-${bulanAngka}-${tahun}`;
  }
  return `${tgl.getDate()} ${bulanNama} ${tahun}`;
}

/**
 * Menerjemahkan kode peran internal menjadi label bahasa Indonesia yang ramah.
 * @param {string} peran
 * @return {string}
 */
export function labelPeran(peran) {
  const peta = {
    admin: 'Admin',
    standar_penilaian: 'Standar Penilaian',
    guru: 'Guru',
    kepsek: 'Kepala Sekolah'
  };
  return peta[peran] || peran;
}
