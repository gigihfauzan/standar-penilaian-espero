/**
 * js/api.js
 * Klien komunikasi tunggal ke Web App Google Apps Script menggunakan POST JSON text/plain.
 * Apabila WEB_APP_URL belum diisi pada config.js dan MODE_DEMO_OTOMATIS aktif,
 * permintaan otomatis diarahkan ke simulator lokal (demo-backend.js).
 */

import { prosesDemoBackend } from './demo-backend.js';

let handlerSesiHabis = null;

/**
 * Mendaftarkan callback saat server menyatakan sesi kedaluwarsa atau tidak valid.
 * @param {Function} fn
 */
export function aturPenanganSesiHabis(fn) {
  handlerSesiHabis = fn;
}

/**
 * Memeriksa apakah aplikasi sedang berjalan pada Mode Simulasi Lokal.
 * @return {boolean}
 */
export function apakahModeDemo() {
  const cfg = window.ENILAI_CONFIG || {};
  return !String(cfg.WEB_APP_URL || '').trim() && cfg.MODE_DEMO_OTOMATIS !== false;
}

/**
 * Mengirim permintaan aksi ke server Apps Script atau simulator lokal.
 * @param {string} aksi
 * @param {Object=} data
 * @param {string=} token
 * @return {Promise<Object>}
 */
export async function panggilApi(aksi, data = {}, token = '') {
  const cfg = window.ENILAI_CONFIG || {};
  const url = String(cfg.WEB_APP_URL || '').trim();

  let hasil;
  if (!url) {
    if (cfg.MODE_DEMO_OTOMATIS === false) {
      throw buatErrorApi('KONFIGURASI_KOSONG', 'Alamat Web App Apps Script belum diisi pada config.js.');
    }
    hasil = await prosesDemoBackend(aksi, token, data);
  } else {
    let respon;
    try {
      respon = await fetch(url, {
        method: 'POST',
        // Gunakan text/plain agar browser tidak mengirim preflight OPTIONS ke Apps Script
        headers: {
          'Content-Type': 'text/plain;charset=utf-8'
        },
        body: JSON.stringify({
          aksi,
          token: token || '',
          data: data || {}
        })
      });
    } catch {
      throw buatErrorApi(
        'KONEKSI_GAGAL',
        'Tidak dapat terhubung ke server Apps Script. Periksa koneksi internet dan URL pada config.js.'
      );
    }

    if (!respon.ok) {
      throw buatErrorApi('HTTP_GALAT', `Server merespons dengan status ${respon.status}.`);
    }

    try {
      hasil = await respon.json();
    } catch {
      throw buatErrorApi(
        'RESPON_TIDAK_VALID',
        'Balasan server bukan JSON yang valid. Pastikan Web App di-deploy dengan akses yang benar.'
      );
    }
  }

  if (!hasil || hasil.ok !== true) {
    const kode = (hasil && hasil.error && hasil.error.kode) || 'GALAT_SERVER';
    const pesan = (hasil && hasil.error && hasil.error.pesan) || 'Terjadi kesalahan pada server.';
    if ((kode === 'SESI_TIDAK_VALID' || (kode === 'MODE_PEMELIHARAAN' && token)) && typeof handlerSesiHabis === 'function') {
      handlerSesiHabis(pesan);
    }
    throw buatErrorApi(kode, pesan);
  }

  return hasil.data || {};
}

function buatErrorApi(kode, pesan) {
  const err = new Error(pesan);
  err.kode = kode;
  return err;
}
