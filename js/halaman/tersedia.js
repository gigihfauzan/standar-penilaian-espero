import { tampilKosong } from '../ui.js';

// Keadaan kosong untuk halaman yang dibangun pada tahap berikutnya
export function renderTersedia(wadah, butir) {
  tampilKosong(wadah, butir.label,
    'Tersedia pada tahap berikutnya (dijadwalkan pada Tahap ' + butir.tahap + ').', 'hourglass');
}