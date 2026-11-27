/**
 * Dasbor admin: kartu ringkasan, peringatan penugasan belum lengkap,
 * beban guru, dan tautan cepat ke halaman data master.
 */
import { panggil } from '../api.js';
import { ikon, gantiHalaman, escape, toast } from '../ui.js';
import { gambarShell } from './beranda.js';

export async function render() {
  await gambarShell('<div class="memuat-halaman"><div class="spinner"></div><p>Memuat dasbor...</p></div>', { judul: 'Dasbor Admin', aktif: '#/admin' });

  let d;
  try {
    d = await panggil('ambilDasborAdmin', {});
  } catch (e) {
    gantiHalamanShell(e.message);
    return;
  }
  gambar(d);
}

function gantiHalamanShell(pesan) {
  const isi = `<div class="pesan-galat">${escape(pesan)}</div>`;
  gambarShell(isi, { judul: 'Dasbor Admin', aktif: '#/admin' });
}

function gambar(d) {
  const ta = d.tahun_aktif;
  const namaTa = ta ? escape(ta.nama) : 'Belum ada tahun ajaran';

  const kartu = `
    <div class="dasbor-grid">
      <div class="dasbor-kartu">
        <div class="angka-besar">${d.jumlah_pengguna_aktif}</div>
        <div class="label">Pengguna aktif</div>
      </div>
      <div class="dasbor-kartu">
        <div class="angka-besar">${d.jumlah_kelas}</div>
        <div class="label">Kelas (${escape(namaTa)})</div>
      </div>
      <div class="dasbor-kartu">
        <div class="angka-besar">${d.jumlah_slot}</div>
        <div class="label">Slot mapel aktif</div>
      </div>
      <div class="dasbor-kartu ${d.jumlah_belum_lengkap > 0 ? 'peringatan' : ''}">
        <div class="angka-besar">${d.jumlah_belum_lengkap}</div>
        <div class="label">Kombinasi varian x kelas belum punya guru</div>
      </div>
    </div>`;

  const tautan = `
    <div class="kartu">
      <h2 style="margin:0 0 12px;font-size:1.05rem">Tautan Cepat</h2>
      <div class="beranda-grid">
        ${tautanKartu('#/admin/tahun-ajaran', 'clipboard', 'Tahun Ajaran')}
        ${tautanKartu('#/admin/pengguna', 'users', 'Pengguna & Guru')}
        ${tautanKartu('#/admin/kelas', 'book', 'Kelas & Wali')}
        ${tautanKartu('#/admin/mapel', 'settings', 'Mapel & Varian')}
        ${tautanKartu('#/admin/penugasan', 'shield', 'Penugasan Guru')}
        ${tautanKartu('#/pengaturan', 'settings', 'Pengaturan Sekolah')}
      </div>
    </div>`;

  let peringatanHtml = '';
  if (d.belum_lengkap && d.belum_lengkap.length) {
    const baris = d.belum_lengkap.map((b) =>
      `<tr><td>${escape(b.slot)}</td><td>${escape(b.varian)}</td><td>${escape(b.kelas)}</td></tr>`
    ).join('');
    peringatanHtml = `
      <div class="kartu">
        <h2 style="margin:0 0 6px;font-size:1.05rem">Peringatan Kelengkapan Penugasan</h2>
        <p style="margin:0 0 12px;font-size:.86rem;color:var(--teks-2)">
          ${d.jumlah_belum_lengkap} kombinasi varian x kelas belum memiliki guru pengampu${d.jumlah_belum_lengkap > 100 ? ' (menampilkan 100 pertama)' : ''}.
        </p>
        <div class="gulir-tabel"><table class="tabel-data">
          <thead><tr><th>Slot</th><th>Varian</th><th>Kelas</th></tr></thead>
          <tbody>${baris}</tbody>
        </table></div>
        <p style="margin:12px 0 0"><a class="tombol" href="#/admin/penugasan">Ke halaman penugasan</a></p>
      </div>`;
  }

  let bebanHtml = '';
  if (d.beban_guru && d.beban_guru.length) {
    const baris = d.beban_guru.map((b) =>
      `<tr><td>${escape(b.nama)}</td><td class="angka">${b.jumlah}</td></tr>`
    ).join('');
    bebanHtml = `
      <div class="kartu">
        <h2 style="margin:0 0 12px;font-size:1.05rem">Beban Guru (10 teratas)</h2>
        <div class="gulir-tabel"><table class="tabel-data">
          <thead><tr><th>Nama</th><th>Jumlah penugasan</th></tr></thead>
          <tbody>${baris}</tbody>
        </table></div>
      </div>`;
  }

  const konten = `
    <div class="kartu">
      <h2 style="margin:0 0 4px;font-size:1.05rem">Ringkasan</h2>
      <p style="margin:0;color:var(--teks-2);font-size:.88rem">Tahun ajaran aktif: <strong>${namaTa}</strong></p>
    </div>
    ${kartu}
    ${peringatanHtml}
    ${bebanHtml}
    ${tautan}`;

  gambarShell(konten, { judul: 'Dasbor Admin', aktif: '#/admin' });
}

function tautanKartu(rute, ikonNama, label) {
  return `
    <a class="kartu-beranda" href="${rute}" style="text-decoration:none;color:inherit">
      <div class="ikon-beranda">${ikon(ikonNama, 20)}</div>
      <h3>${escape(label)}</h3>
    </a>`;
}
