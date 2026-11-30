// Pembantu yang dipakai bersama halaman Kegiatan, Peserta Kegiatan, dan Panel Standar Penilaian.
import { el } from './ui.js';

export const LABEL_STATUS = { draft: 'Draft', dibuka: 'Dibuka', dikunci: 'Dikunci', diarsipkan: 'Diarsipkan' };
export const LABEL_PESERTA = { ikut: 'Ikut', susulan: 'Susulan', tidak_terdaftar: 'Tidak terdaftar' };
export const STATUS_PESERTA = ['ikut', 'susulan', 'tidak_terdaftar'];

const KELAS_STATUS = { draft: 'netral', dibuka: 'ok', dikunci: 'peringatan', diarsipkan: 'netral' };
export const lencanaStatus = (status) => el('span', { class: 'lencana ' + (KELAS_STATUS[status] || '') }, LABEL_STATUS[status] || status);

export const fmtTgl = (iso) => (/^\d{4}-\d{2}-\d{2}$/.test(iso || '') ? iso.slice(8, 10) + '/' + iso.slice(5, 7) + '/' + iso.slice(0, 4) : (iso || ''));
export const teksTingkat = (arr) => 'Kelas ' + (arr || []).join(', ');
export const teksJadwal = (buka, tutup) => (!buka && !tutup ? 'Belum diatur' : (fmtTgl(buka) || '…') + ' – ' + (fmtTgl(tutup) || '…'));

// Kegiatan yang dipilih diingat lintas halaman (tombol "Peserta" pada kartu membuka halaman Peserta Kegiatan)
let dipilih = '';
export const kegiatanDipilih = () => dipilih;
export const pilihKegiatan = (id) => { dipilih = id; };
