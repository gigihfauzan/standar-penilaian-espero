/**
 * js/pages/laporan.js
 * Halaman & Dialog Modal Unduh Laporan Resmi (Tahap 5A & Tahap 5B):
 * - Lembar Nilai per Kelas, Lembar Paralel Tingkat, Rekapitulasi Sekolah (Tahap 5A)
 * - Grafik Rekapitulasi Dua Tipe: Gambar & Grafik Asli Excel (Tahap 5B Bagian 1)
 * - Laporan Hasil per Siswa: 1 siswa = 1 halaman PDF / 1 sheet Excel (Tahap 5B Bagian 2)
 *
 * Seluruh angka diambil langsung dari server (mesin Tahap 4).
 * Hak akses ditegakkan ketat di server; UI menyembunyikan opsi yang tidak dimiliki peran.
 */

import { ambilPengguna, ambilToken, punyaPeran } from '../auth.js';
import { panggilApi } from '../api.js';
import { navigasiKe } from '../router.js';
import {
  bersihkan,
  buatElemen,
  buatKotakPesan,
  ikonLucide,
  segarkanIkon,
  tampilkanModal,
  tampilkanToast
} from '../ui.js';
import {
  hasilkanExcelGrafikGambar,
  hasilkanExcelLaporan,
  hasilkanExcelLaporanSiswa
} from '../laporan/generator-excel.js';
import {
  hasilkanPdfGrafik,
  hasilkanPdfLaporan,
  hasilkanPdfLaporanSiswa,
  unduhBlobFile
} from '../laporan/generator-pdf.js';
import {
  renderPratinjauCetak,
  renderPratinjauGrafik,
  renderPratinjauLaporanSiswa
} from '../laporan/pratinjau-cetak.js';
import {
  renderGrafikPembandingSiswaDataUrl,
  renderPaketGambarGrafik
} from '../laporan/renderer-grafik-cetak.js';

const LABEL_JENIS_LAPORAN = {
  kelas: 'Lembar Nilai per Kelas',
  paralel: 'Lembar Paralel Tingkat',
  rekap: 'Rekapitulasi Sekolah'
};

function orientasiBawaanUntukJenis(jenis) {
  return jenis === 'rekap' ? 'landscape' : 'portrait';
}

function kunciPreferensiLaporan() {
  const p = ambilPengguna();
  const id = p && p.id_pengguna ? p.id_pengguna : 'anon';
  return `enilai_pref_laporan_v1_${id}`;
}

function muatPreferensiPengguna(pengaturanLaporan) {
  const bawaan = {
    kertas: (pengaturanLaporan && pengaturanLaporan.laporan_kertas_default) || 'F4',
    tampilLogo: Boolean(pengaturanLaporan && pengaturanLaporan.laporan_tampil_logo_default),
    tampilAlamat: Boolean(pengaturanLaporan && pengaturanLaporan.laporan_tampil_alamat_default),
    nomorHalaman: pengaturanLaporan ? pengaturanLaporan.laporan_nomor_halaman_default !== false : true,
    tandaVarian: pengaturanLaporan ? pengaturanLaporan.laporan_tanda_varian_default !== false : true,
    tandaBelumFinal: true,
    orientasiPerJenis: {
      kelas: 'portrait',
      paralel: 'portrait',
      rekap: 'landscape'
    }
  };
  try {
    const raw = localStorage.getItem(kunciPreferensiLaporan());
    if (!raw) return bawaan;
    const parsed = JSON.parse(raw);
    return {
      ...bawaan,
      ...parsed,
      orientasiPerJenis: {
        ...bawaan.orientasiPerJenis,
        ...(parsed && parsed.orientasiPerJenis ? parsed.orientasiPerJenis : {})
      }
    };
  } catch {
    return bawaan;
  }
}

function simpanPreferensiPengguna(pref) {
  try {
    localStorage.setItem(kunciPreferensiLaporan(), JSON.stringify(pref));
  } catch {
    // Abaikan kuota storage penuh
  }
}

function base64KeBlob(base64Str, mimeType) {
  const biner = atob(base64Str);
  const bytes = new Uint8Array(biner.length);
  for (let i = 0; i < biner.length; i++) {
    bytes[i] = biner.charCodeAt(i);
  }
  return new Blob([bytes], { type: mimeType });
}

function dataUrlPngKeBlob(dataUrl) {
  const bagian = String(dataUrl || '').split(',');
  const b64 = bagian[1] || '';
  return base64KeBlob(b64, 'image/png');
}

/**
 * Menampilkan dialog konfirmasi sebelum unduh bila masih ada nilai belum final atau sel kosong.
 * Mengembalikan Promise<boolean> (true = lanjut unduh, false = batal) dan memperbarui opsi.tandaBelumFinal.
 */
function konfirmasiSebelumUnduh(dataLaporan, opsi) {
  const st = (dataLaporan && dataLaporan.status_peringatan) || {};
  if (!st.ada_peringatan) {
    return Promise.resolve(true);
  }

  const bolehMatikanStempel = Boolean(dataLaporan.boleh_matikan_belum_final);
  const wajibStempel = st.ada_belum_final && !bolehMatikanStempel;
  let centangStempel = st.ada_belum_final ? (wajibStempel ? true : Boolean(opsi.tandaBelumFinal)) : false;

  return new Promise((resolve) => {
    let selesai = false;
    const putuskan = (lanjut, tutupFn) => {
      if (selesai) return;
      selesai = true;
      if (lanjut) {
        opsi.tandaBelumFinal = wajibStempel ? true : centangStempel;
      }
      tutupFn();
      resolve(lanjut);
    };

    const daftarCatatan = [];
    if (st.belum_final_cakupan > 0) {
      daftarCatatan.push(`${st.belum_final_cakupan} penugasan mapel-kelas pada cakupan ini belum berstatus Final.`);
    }
    if (st.siswa_belum_lengkap_cakupan > 0) {
      daftarCatatan.push(`${st.siswa_belum_lengkap_cakupan} siswa masih memiliki nilai belum lengkap (${st.sel_kosong_cakupan} sel kosong).`);
    }

    const isi = buatElemen('div', { style: 'display:flex; flex-direction:column; gap:12px;' }, [
      buatKotakPesan('peringatan', 'Data nilai pada cakupan unduhan ini belum sepenuhnya final/lengkap:'),
      buatElemen(
        'ul',
        { style: 'margin:0; padding-left:20px; font-size:13.5px; color:var(--teks-sekunder); line-height:1.55;' },
        daftarCatatan.map((c) => buatElemen('li', { textContent: c }))
      ),
      st.ada_belum_final
        ? buatElemen('label', { className: 'item-centang', style: 'padding:10px 12px; border:1px solid var(--batas-halus); border-radius:var(--radius-sedang); background:var(--bg-permukaan-halus);' }, [
            buatElemen('input', {
              type: 'checkbox',
              checked: centangStempel,
              disabled: wajibStempel,
              onChange: (e) => {
                centangStempel = Boolean(e.target.checked);
              }
            }),
            buatElemen('span', {
              textContent: wajibStempel
                ? 'Sertakan penanda kecil "BELUM FINAL" di sudut halaman (wajib untuk Wali Kelas saat nilai belum final).'
                : 'Sertakan penanda kecil "BELUM FINAL" di sudut halaman.'
            })
          ])
        : null
    ]);

    const btnBatal = buatElemen('button', {
      type: 'button',
      className: 'tombol tombol-sekunder',
      textContent: 'Batal'
    });
    const btnLanjut = buatElemen('button', {
      type: 'button',
      className: 'tombol tombol-utama',
      textContent: 'Tetap unduh'
    });

    const modal = tampilkanModal({
      judul: 'Konfirmasi Sebelum Mengunduh',
      isi,
      kaki: [btnBatal, btnLanjut]
    });

    btnBatal.addEventListener('click', () => putuskan(false, modal.tutup));
    btnLanjut.addEventListener('click', () => putuskan(true, modal.tutup));

    const observer = new MutationObserver(() => {
      if (!modal.elemen.isConnected && !selesai) {
        selesai = true;
        observer.disconnect();
        resolve(false);
      }
    });
    observer.observe(document.body, { childList: true });
  });
}

/**
 * Menampilkan modal progres saat menyusun berkas PDF / Excel / Drive.
 */
function bukaModalProgres(formatLabel) {
  const teksStatus = buatElemen('p', {
    style: 'margin:0 0 10px; font-size:13.5px; color:var(--teks-sekunder);',
    textContent: `Menyiapkan dokumen ${formatLabel}...`
  });
  const batangIsi = buatElemen('div', {
    className: 'batang-progres-isi',
    style: 'width:8%; transition:width 0.2s ease;'
  });
  const labelPersen = buatElemen('div', {
    className: 'teks-sekunder-kecil angka-tabular',
    style: 'margin-top:6px; text-align:right;',
    textContent: '8%'
  });

  const isi = buatElemen('div', { style: 'padding:4px 0;' }, [
    teksStatus,
    buatElemen('div', { className: 'batang-progres' }, [batangIsi]),
    labelPersen
  ]);

  const modal = tampilkanModal({
    judul: `Membuat ${formatLabel}`,
    isi
  });

  return {
    perbarui(persen, pesan) {
      const p = Math.max(0, Math.min(100, Number(persen) || 0));
      batangIsi.style.width = `${p}%`;
      labelPersen.textContent = `${p}%`;
      if (pesan) teksStatus.textContent = pesan;
    },
    tutup: modal.tutup
  };
}

/* ============================================================================
   1. RUANG KERJA LEMBAR & REKAP (TAHAP 5A)
   ============================================================================ */

function bangunRuangKerjaLaporan(wadah, opsiAwal = {}) {
  bersihkan(wadah);

  let konteks = null;
  let dataLaporanAktif = null;
  let pref = muatPreferensiPengguna(null);

  let idKegiatanTerpilih = String(opsiAwal.idKegiatan || '').trim();
  let jenisLaporan = String(opsiAwal.jenisLaporan || 'kelas').toLowerCase();
  if (!['kelas', 'paralel', 'rekap'].includes(jenisLaporan)) jenisLaporan = 'kelas';

  let modeCakupanKelas = String(opsiAwal.modeCakupanKelas || 'satu_kelas');
  let idKelasTerpilih = String(opsiAwal.idKelas || '').trim();
  let daftarIdKelasTerpilih = Array.isArray(opsiAwal.idKelasList) ? [...opsiAwal.idKelasList] : [];
  let tingkatKelasTerpilih = String(opsiAwal.tingkat || '').trim();

  let modeCakupanParalel = String(opsiAwal.modeCakupanParalel || 'satu_tingkat');
  let tingkatParalelTerpilih = String(opsiAwal.tingkat || '').trim();

  let hanyaFinal = Boolean(opsiAwal.hanyaFinal);
  let indeksPratinjau = 0;

  const wadahPesan = buatElemen('div');
  const wadahIsi = buatElemen('div', { className: 'ruang-kerja-laporan' });
  wadah.appendChild(wadahPesan);
  wadah.appendChild(wadahIsi);

  function opsiSaatIni() {
    const orientasi = (pref.orientasiPerJenis && pref.orientasiPerJenis[jenisLaporan]) ||
      orientasiBawaanUntukJenis(jenisLaporan);
    const bolehMatikan = dataLaporanAktif
      ? Boolean(dataLaporanAktif.boleh_matikan_belum_final)
      : Boolean(konteks && konteks.boleh_matikan_belum_final);
    const adaBelumFinal = dataLaporanAktif && dataLaporanAktif.status_peringatan
      ? Boolean(dataLaporanAktif.status_peringatan.ada_belum_final)
      : false;

    return {
      kertas: pref.kertas || 'F4',
      orientasi,
      tampilLogo: Boolean(pref.tampilLogo),
      tampilAlamat: Boolean(pref.tampilAlamat),
      nomorHalaman: pref.nomorHalaman !== false,
      tandaVarian: pref.tandaVarian !== false,
      tandaBelumFinal: adaBelumFinal ? (bolehMatikan ? Boolean(pref.tandaBelumFinal) : true) : false
    };
  }

  function susunPayloadCakupan() {
    if (jenisLaporan === 'kelas') {
      if (konteks && !konteks.boleh_semua_laporan) {
        return {
          mode: modeCakupanKelas === 'semua_perwalian' ? 'semua_perwalian' : 'satu_kelas',
          id_kelas: idKelasTerpilih,
          id_kelas_list: idKelasTerpilih ? [idKelasTerpilih] : []
        };
      }
      if (modeCakupanKelas === 'seluruh_sekolah') {
        return { mode: 'seluruh_sekolah' };
      }
      if (modeCakupanKelas === 'satu_tingkat') {
        return { mode: 'satu_tingkat', tingkat: tingkatKelasTerpilih };
      }
      if (modeCakupanKelas === 'beberapa_kelas') {
        return { mode: 'beberapa_kelas', id_kelas_list: daftarIdKelasTerpilih };
      }
      return { mode: 'satu_kelas', id_kelas_list: idKelasTerpilih ? [idKelasTerpilih] : [] };
    }
    if (jenisLaporan === 'paralel') {
      return modeCakupanParalel === 'semua_tingkat'
        ? { mode: 'semua_tingkat' }
        : { mode: 'satu_tingkat', tingkat: tingkatParalelTerpilih };
    }
    return { mode: 'seluruh_sekolah' };
  }

  let wadahPratinjau = null;
  let wadahPanelOpsi = null;
  let wadahStatusPeringatan = null;

  function segarkanPratinjauSaja() {
    if (!wadahPratinjau || !dataLaporanAktif) return;
    renderPratinjauCetak(
      wadahPratinjau,
      dataLaporanAktif,
      opsiSaatIni(),
      indeksPratinjau,
      (idxBaru) => {
        indeksPratinjau = idxBaru;
        segarkanPratinjauSaja();
      }
    );
  }

  function renderStatusPeringatanData() {
    if (!wadahStatusPeringatan) return;
    bersihkan(wadahStatusPeringatan);
    if (!dataLaporanAktif) return;

    const st = dataLaporanAktif.status_peringatan || {};
    if (st.ada_belum_final) {
      wadahStatusPeringatan.appendChild(
        buatKotakPesan(
          'peringatan',
          `${st.belum_final_cakupan} penugasan mapel-kelas belum Final` +
            (st.siswa_belum_lengkap_cakupan > 0
              ? ` · ${st.siswa_belum_lengkap_cakupan} siswa belum lengkap (${st.sel_kosong_cakupan} sel kosong).`
              : '.')
        )
      );
    } else if (st.siswa_belum_lengkap_cakupan > 0) {
      wadahStatusPeringatan.appendChild(
        buatKotakPesan(
          'info',
          `${st.siswa_belum_lengkap_cakupan} siswa pada cakupan ini masih memiliki nilai kosong (ditandai * pada laporan).`
        )
      );
    }
    segarkanIkon(wadahStatusPeringatan);
  }

  async function muatDataLaporan() {
    if (!konteks || !konteks.kegiatan_terpilih) return;
    if (!wadahPratinjau) return;

    if (jenisLaporan === 'kelas' && modeCakupanKelas === 'beberapa_kelas' && daftarIdKelasTerpilih.length === 0) {
      bersihkan(wadahPratinjau);
      wadahPratinjau.appendChild(buatKotakPesan('info', 'Centang minimal satu kelas untuk melihat pratinjau dan mengunduh.'));
      dataLaporanAktif = null;
      return;
    }

    bersihkan(wadahPratinjau);
    wadahPratinjau.appendChild(
      buatElemen('div', { className: 'muat-awal', style: 'min-height:220px;' }, [
        buatElemen('div', { className: 'pemutar', 'aria-hidden': 'true' }),
        buatElemen('p', { textContent: 'Memuat data resmi dari mesin perhitungan...' })
      ])
    );

    try {
      const payload = {
        id_kegiatan: idKegiatanTerpilih,
        jenis_laporan: jenisLaporan,
        hanya_final: hanyaFinal,
        cakupan: susunPayloadCakupan()
      };
      const hasil = await panggilApi('ambilDataLaporan', payload, ambilToken());
      if (!wadah.isConnected) return;
      dataLaporanAktif = hasil;
      indeksPratinjau = 0;
      renderStatusPeringatanData();
      renderPanelOpsi();
      segarkanPratinjauSaja();
    } catch (err) {
      if (!wadah.isConnected) return;
      dataLaporanAktif = null;
      bersihkan(wadahPratinjau);
      wadahPratinjau.appendChild(
        buatKotakPesan('bahaya', err.message || 'Gagal mengambil data laporan.')
      );
      segarkanIkon(wadahPratinjau);
    }
  }

  async function jalankanUnduhan(format) {
    if (!dataLaporanAktif) {
      tampilkanToast('Data laporan belum siap. Pastikan cakupan sudah dipilih.', 'bahaya');
      return;
    }

    const opsiUntukUnduh = opsiSaatIni();
    const lanjut = await konfirmasiSebelumUnduh(dataLaporanAktif, opsiUntukUnduh);
    if (!lanjut) return;

    if (dataLaporanAktif.boleh_matikan_belum_final && dataLaporanAktif.status_peringatan && dataLaporanAktif.status_peringatan.ada_belum_final) {
      pref.tandaBelumFinal = opsiUntukUnduh.tandaBelumFinal;
      simpanPreferensiPengguna(pref);
      renderPanelOpsi();
      segarkanPratinjauSaja();
    }

    const modalProgres = bukaModalProgres(format === 'xlsx' ? 'Excel (.xlsx)' : 'PDF');
    try {
      let hasil;
      if (format === 'xlsx') {
        hasil = await hasilkanExcelLaporan(dataLaporanAktif, opsiUntukUnduh, modalProgres.perbarui);
      } else {
        hasil = await hasilkanPdfLaporan(dataLaporanAktif, opsiUntukUnduh, modalProgres.perbarui);
      }
      modalProgres.perbarui(98, 'Mengirim berkas ke peramban...');
      unduhBlobFile(hasil.blob, hasil.namaFile);

      panggilApi(
        'catatUnduhanLaporan',
        {
          id_kegiatan: dataLaporanAktif.kegiatan.id_kegiatan,
          jenis_laporan: dataLaporanAktif.jenis_laporan,
          format_file: format,
          kertas: opsiUntukUnduh.kertas,
          orientasi: opsiUntukUnduh.orientasi,
          label_cakupan: dataLaporanAktif.label_cakupan,
          nama_file: hasil.namaFile,
          tanda_belum_final: opsiUntukUnduh.tandaBelumFinal,
          hanya_final: hanyaFinal,
          id_kelas_list: (dataLaporanAktif.daftar_lembar || []).map((l) => l.kelas.id_kelas)
        },
        ambilToken()
      ).catch(() => {});

      modalProgres.tutup();
      const infoEkstra = format === 'xlsx'
        ? `${hasil.jumlahSheet} sheet`
        : `${hasil.jumlahHalaman} halaman`;
      tampilkanToast(`Berhasil mengunduh ${hasil.namaFile} (${infoEkstra}).`, 'sukses');
    } catch (err) {
      modalProgres.tutup();
      tampilkanToast(err.message || `Gagal membuat berkas ${format.toUpperCase()}.`, 'bahaya');
    }
  }

  function renderPanelOpsi() {
    if (!wadahPanelOpsi || !konteks) return;
    bersihkan(wadahPanelOpsi);

    const daftarKeg = konteks.kegiatan || [];
    const daftarKelas = konteks.kelas || [];
    const tingkatTersedia = konteks.tingkat_tersedia || [];
    const jenisTersedia = konteks.jenis_laporan_tersedia || ['kelas'];
    const orientasiSekarang = (pref.orientasiPerJenis && pref.orientasiPerJenis[jenisLaporan]) ||
      orientasiBawaanUntukJenis(jenisLaporan);

    const kopPengaturan = konteks.pengaturan_laporan || {};
    const punyaLogoSekolah = Boolean(kopPengaturan.logo_data_uri);
    const punyaAlamatSekolah = Boolean(String(kopPengaturan.alamat_sekolah || '').trim());
    const adaBelumFinal = dataLaporanAktif && dataLaporanAktif.status_peringatan
      ? Boolean(dataLaporanAktif.status_peringatan.ada_belum_final)
      : false;
    const bolehMatikan = Boolean(konteks.boleh_matikan_belum_final);

    const kontrolKegiatan = buatElemen('div', { className: 'grup-input' }, [
      buatElemen('label', { className: 'label-input', textContent: 'Kegiatan Penilaian' }),
      buatElemen(
        'select',
        {
          className: 'kontrol-input',
          onChange: async (e) => {
            idKegiatanTerpilih = e.target.value;
            await muatKonteksLaporan(false);
          }
        },
        daftarKeg.map((k) =>
          buatElemen('option', {
            value: k.id_kegiatan,
            selected: k.id_kegiatan === idKegiatanTerpilih,
            textContent: `${k.nama} (${k.status})`
          })
        )
      )
    ]);

    const kontrolJenis = buatElemen('div', { className: 'grup-input' }, [
      buatElemen('label', { className: 'label-input', textContent: 'Jenis Laporan' }),
      jenisTersedia.length > 1
        ? buatElemen(
            'select',
            {
              className: 'kontrol-input',
              onChange: async (e) => {
                jenisLaporan = e.target.value;
                renderPanelOpsi();
                await muatDataLaporan();
              }
            },
            jenisTersedia.map((j) =>
              buatElemen('option', {
                value: j,
                selected: j === jenisLaporan,
                textContent: LABEL_JENIS_LAPORAN[j] || j
              })
            )
          )
        : buatElemen('div', {
            className: 'kotak-nilai-tetap-laporan',
            textContent: LABEL_JENIS_LAPORAN.kelas
          })
    ]);

    const blokCakupan = buatElemen('div', { className: 'grup-input' }, [
      buatElemen('label', { className: 'label-input', textContent: 'Cakupan Data' })
    ]);

    if (jenisLaporan === 'kelas') {
      if (konteks.boleh_semua_laporan) {
        blokCakupan.appendChild(
          buatElemen(
            'select',
            {
              className: 'kontrol-input',
              onChange: async (e) => {
                modeCakupanKelas = e.target.value;
                if (modeCakupanKelas === 'beberapa_kelas' && daftarIdKelasTerpilih.length === 0 && idKelasTerpilih) {
                  daftarIdKelasTerpilih = [idKelasTerpilih];
                }
                renderPanelOpsi();
                await muatDataLaporan();
              }
            },
            [
              buatElemen('option', { value: 'satu_kelas', selected: modeCakupanKelas === 'satu_kelas', textContent: 'Satu Kelas' }),
              buatElemen('option', { value: 'beberapa_kelas', selected: modeCakupanKelas === 'beberapa_kelas', textContent: 'Beberapa Kelas Terpilih' }),
              buatElemen('option', { value: 'satu_tingkat', selected: modeCakupanKelas === 'satu_tingkat', textContent: 'Satu Tingkat (Semua Rombel)' }),
              buatElemen('option', { value: 'seluruh_sekolah', selected: modeCakupanKelas === 'seluruh_sekolah', textContent: `Seluruh Sekolah (${daftarKelas.length} Kelas)` })
            ]
          )
        );

        if (modeCakupanKelas === 'satu_kelas') {
          blokCakupan.appendChild(
            buatElemen(
              'select',
              {
                className: 'kontrol-input',
                style: 'margin-top:8px;',
                onChange: async (e) => {
                  idKelasTerpilih = e.target.value;
                  await muatDataLaporan();
                }
              },
              daftarKelas.map((kl) =>
                buatElemen('option', {
                  value: kl.id_kelas,
                  selected: kl.id_kelas === idKelasTerpilih,
                  textContent: `Kelas ${kl.nama_kelas}${kl.nama_wali ? ` · ${kl.nama_wali}` : ''}`
                })
              )
            )
          );
        } else if (modeCakupanKelas === 'satu_tingkat') {
          blokCakupan.appendChild(
            buatElemen(
              'select',
              {
                className: 'kontrol-input',
                style: 'margin-top:8px;',
                onChange: async (e) => {
                  tingkatKelasTerpilih = e.target.value;
                  await muatDataLaporan();
                }
              },
              tingkatTersedia.map((tg) =>
                buatElemen('option', {
                  value: tg,
                  selected: tg === tingkatKelasTerpilih,
                  textContent: `Tingkat ${tg}`
                })
              )
            )
          );
        } else if (modeCakupanKelas === 'beberapa_kelas') {
          blokCakupan.appendChild(
            buatElemen(
              'div',
              { className: 'grid-centang-kelas-laporan' },
              daftarKelas.map((kl) =>
                buatElemen('label', { className: 'item-centang-kecil' }, [
                  buatElemen('input', {
                    type: 'checkbox',
                    checked: daftarIdKelasTerpilih.includes(kl.id_kelas),
                    onChange: async (e) => {
                      if (e.target.checked) {
                        if (!daftarIdKelasTerpilih.includes(kl.id_kelas)) {
                          daftarIdKelasTerpilih.push(kl.id_kelas);
                        }
                      } else {
                        daftarIdKelasTerpilih = daftarIdKelasTerpilih.filter((id) => id !== kl.id_kelas);
                      }
                      await muatDataLaporan();
                    }
                  }),
                  buatElemen('span', { textContent: kl.nama_kelas })
                ])
              )
            )
          );
        }
      } else if (daftarKelas.length > 1) {
        blokCakupan.appendChild(
          buatElemen(
            'select',
            {
              className: 'kontrol-input',
              onChange: async (e) => {
                if (e.target.value === 'semua_perwalian') {
                  modeCakupanKelas = 'semua_perwalian';
                } else {
                  modeCakupanKelas = 'satu_kelas';
                  idKelasTerpilih = e.target.value;
                }
                await muatDataLaporan();
              }
            },
            [
              ...daftarKelas.map((kl) =>
                buatElemen('option', {
                  value: kl.id_kelas,
                  selected: modeCakupanKelas !== 'semua_perwalian' && kl.id_kelas === idKelasTerpilih,
                  textContent: `Kelas Perwalian ${kl.nama_kelas}`
                })
              ),
              buatElemen('option', {
                value: 'semua_perwalian',
                selected: modeCakupanKelas === 'semua_perwalian',
                textContent: `Semua Kelas Perwalian (${daftarKelas.length} Kelas)`
              })
            ]
          )
        );
      } else {
        blokCakupan.appendChild(
          buatElemen('div', {
            className: 'kotak-nilai-tetap-laporan',
            textContent: daftarKelas[0] ? `Kelas Perwalian ${daftarKelas[0].nama_kelas}` : 'Tidak ada kelas perwalian'
          })
        );
      }
    } else if (jenisLaporan === 'paralel') {
      blokCakupan.appendChild(
        buatElemen(
          'select',
          {
            className: 'kontrol-input',
            onChange: async (e) => {
              modeCakupanParalel = e.target.value;
              renderPanelOpsi();
              await muatDataLaporan();
            }
          },
          [
            buatElemen('option', { value: 'satu_tingkat', selected: modeCakupanParalel === 'satu_tingkat', textContent: 'Satu Tingkat' }),
            buatElemen('option', { value: 'semua_tingkat', selected: modeCakupanParalel === 'semua_tingkat', textContent: 'Semua Tingkat Peserta' })
          ]
        )
      );
      if (modeCakupanParalel === 'satu_tingkat') {
        blokCakupan.appendChild(
          buatElemen(
            'select',
            {
              className: 'kontrol-input',
              style: 'margin-top:8px;',
              onChange: async (e) => {
                tingkatParalelTerpilih = e.target.value;
                await muatDataLaporan();
              }
            },
            tingkatTersedia.map((tg) =>
              buatElemen('option', {
                value: tg,
                selected: tg === tingkatParalelTerpilih,
                textContent: `Tingkat ${tg}`
              })
            )
          )
        );
      }
    } else {
      blokCakupan.appendChild(
        buatElemen('div', {
          className: 'kotak-nilai-tetap-laporan',
          textContent: `Seluruh Tingkat Peserta (${tingkatTersedia.join(', ')})`
        })
      );
    }

    const kontrolKertas = buatElemen('div', { className: 'grid-dua-kolom-laporan' }, [
      buatElemen('div', { className: 'grup-input' }, [
        buatElemen('label', { className: 'label-input', textContent: 'Ukuran Kertas' }),
        buatElemen(
          'select',
          {
            className: 'kontrol-input',
            onChange: (e) => {
              pref.kertas = e.target.value;
              simpanPreferensiPengguna(pref);
              segarkanPratinjauSaja();
            }
          },
          [
            buatElemen('option', { value: 'F4', selected: pref.kertas === 'F4', textContent: 'F4 (215 × 330 mm)' }),
            buatElemen('option', { value: 'A4', selected: pref.kertas === 'A4', textContent: 'A4 (210 × 297 mm)' })
          ]
        )
      ]),
      buatElemen('div', { className: 'grup-input' }, [
        buatElemen('label', { className: 'label-input', textContent: 'Orientasi' }),
        buatElemen(
          'select',
          {
            className: 'kontrol-input',
            onChange: (e) => {
              pref.orientasiPerJenis[jenisLaporan] = e.target.value;
              simpanPreferensiPengguna(pref);
              segarkanPratinjauSaja();
            }
          },
          [
            buatElemen('option', { value: 'portrait', selected: orientasiSekarang === 'portrait', textContent: 'Portrait (Tegak)' }),
            buatElemen('option', { value: 'landscape', selected: orientasiSekarang === 'landscape', textContent: 'Landscape (Mendatar)' })
          ]
        )
      ])
    ]);

    const opsiCentang = buatElemen('div', { className: 'daftar-opsi-cetak-laporan' }, [
      buatElemen('label', { className: 'item-centang' }, [
        buatElemen('input', {
          type: 'checkbox',
          checked: hanyaFinal,
          onChange: async (e) => {
            hanyaFinal = Boolean(e.target.checked);
            await muatDataLaporan();
          }
        }),
        buatElemen('span', { textContent: 'Hanya sertakan nilai berstatus Final' })
      ]),
      buatElemen('label', { className: 'item-centang' }, [
        buatElemen('input', {
          type: 'checkbox',
          checked: pref.tandaVarian !== false,
          onChange: (e) => {
            pref.tandaVarian = Boolean(e.target.checked);
            simpanPreferensiPengguna(pref);
            segarkanPratinjauSaja();
          }
        }),
        buatElemen('span', { textContent: 'Tampilkan tag varian pada sel (sb / pk)' })
      ]),
      buatElemen('label', { className: 'item-centang' }, [
        buatElemen('input', {
          type: 'checkbox',
          checked: pref.nomorHalaman !== false,
          onChange: (e) => {
            pref.nomorHalaman = Boolean(e.target.checked);
            simpanPreferensiPengguna(pref);
            segarkanPratinjauSaja();
          }
        }),
        buatElemen('span', { textContent: 'Sertakan nomor halaman di kaki kertas' })
      ]),
      buatElemen('label', { className: 'item-centang' }, [
        buatElemen('input', {
          type: 'checkbox',
          checked: Boolean(pref.tampilLogo),
          disabled: !punyaLogoSekolah,
          onChange: (e) => {
            pref.tampilLogo = Boolean(e.target.checked);
            simpanPreferensiPengguna(pref);
            segarkanPratinjauSaja();
          }
        }),
        buatElemen('span', {
          textContent: punyaLogoSekolah
            ? 'Tampilkan logo sekolah pada kop'
            : 'Tampilkan logo sekolah (belum diunggah di Pengaturan)'
        })
      ]),
      buatElemen('label', { className: 'item-centang' }, [
        buatElemen('input', {
          type: 'checkbox',
          checked: Boolean(pref.tampilAlamat),
          disabled: !punyaAlamatSekolah,
          onChange: (e) => {
            pref.tampilAlamat = Boolean(e.target.checked);
            simpanPreferensiPengguna(pref);
            segarkanPratinjauSaja();
          }
        }),
        buatElemen('span', {
          textContent: punyaAlamatSekolah
            ? 'Tampilkan alamat sekolah di bawah kop'
            : 'Tampilkan alamat sekolah (belum diisi di Pengaturan)'
        })
      ]),
      adaBelumFinal
        ? buatElemen('label', { className: 'item-centang' }, [
            buatElemen('input', {
              type: 'checkbox',
              checked: bolehMatikan ? Boolean(pref.tandaBelumFinal) : true,
              disabled: !bolehMatikan,
              onChange: (e) => {
                pref.tandaBelumFinal = Boolean(e.target.checked);
                simpanPreferensiPengguna(pref);
                segarkanPratinjauSaja();
              }
            }),
            buatElemen('span', {
              textContent: bolehMatikan
                ? 'Tanda kecil "BELUM FINAL" di sudut halaman'
                : 'Tanda "BELUM FINAL" (otomatis untuk Wali Kelas)'
            })
          ])
        : null
    ]);

    const tombolUnduh = buatElemen('div', { className: 'grup-tombol-unduh-laporan' }, [
      buatElemen('button', {
        type: 'button',
        className: 'tombol tombol-utama',
        onClick: () => jalankanUnduhan('pdf')
      }, [
        ikonLucide('file-text'),
        buatElemen('span', { textContent: 'Unduh PDF Siap Cetak' })
      ]),
      buatElemen('button', {
        type: 'button',
        className: 'tombol tombol-sekunder',
        onClick: () => jalankanUnduhan('xlsx')
      }, [
        ikonLucide('file-spreadsheet'),
        buatElemen('span', { textContent: 'Unduh Excel (.xlsx)' })
      ])
    ]);

    wadahPanelOpsi.appendChild(
      buatElemen('aside', { className: 'kartu panel-opsi-laporan' }, [
        buatElemen('h2', { className: 'judul-kartu', style: 'margin-bottom:12px;', textContent: 'Pengaturan Cetak' }),
        kontrolKegiatan,
        kontrolJenis,
        blokCakupan,
        kontrolKertas,
        opsiCentang,
        tombolUnduh
      ])
    );

    segarkanIkon(wadahPanelOpsi);
  }

  async function muatKonteksLaporan(pertamaKali) {
    bersihkan(wadahPesan);
    if (pertamaKali) {
      bersihkan(wadahIsi);
      wadahIsi.appendChild(
        buatElemen('div', { className: 'muat-awal', style: 'min-height:220px;' }, [
          buatElemen('div', { className: 'pemutar', 'aria-hidden': 'true' }),
          buatElemen('p', { textContent: 'Memuat layanan laporan resmi...' })
        ])
      );
    }

    try {
      const hasilKonteks = await panggilApi(
        'ambilKonteksLaporan',
        { id_kegiatan: idKegiatanTerpilih || '' },
        ambilToken()
      );
      if (!wadah.isConnected) return;
      konteks = hasilKonteks;

      if (pertamaKali) {
        pref = muatPreferensiPengguna(konteks.pengaturan_laporan);
      }

      if (!konteks.boleh_semua_laporan && jenisLaporan !== 'kelas') {
        jenisLaporan = 'kelas';
      }

      if (konteks.kegiatan_terpilih) {
        idKegiatanTerpilih = konteks.kegiatan_terpilih.id_kegiatan;
      } else {
        bersihkan(wadahIsi);
        wadahIsi.appendChild(
          buatKotakPesan('info', 'Belum ada kegiatan penilaian yang tersedia untuk dicetak.')
        );
        segarkanIkon(wadahIsi);
        return;
      }

      const daftarKelas = konteks.kelas || [];
      if (!idKelasTerpilih || !daftarKelas.some((k) => k.id_kelas === idKelasTerpilih)) {
        idKelasTerpilih = daftarKelas[0] ? daftarKelas[0].id_kelas : '';
      }
      const tingkatList = konteks.tingkat_tersedia || [];
      if (!tingkatKelasTerpilih || !tingkatList.includes(tingkatKelasTerpilih)) {
        tingkatKelasTerpilih = tingkatList[0] || '';
      }
      if (!tingkatParalelTerpilih || !tingkatList.includes(tingkatParalelTerpilih)) {
        tingkatParalelTerpilih = tingkatList[0] || '';
      }

      if (daftarKelas.length === 0 && jenisLaporan === 'kelas') {
        bersihkan(wadahIsi);
        wadahIsi.appendChild(
          buatKotakPesan(
            'info',
            konteks.mode_akses === 'wali_kelas'
              ? 'Anda tidak tercatat sebagai wali kelas pada kegiatan terpilih.'
              : 'Belum ada kelas peserta pada kegiatan terpilih.'
          )
        );
        segarkanIkon(wadahIsi);
        return;
      }

      bersihkan(wadahIsi);
      wadahPanelOpsi = buatElemen('div', { className: 'kolom-kontrol-laporan' });
      wadahStatusPeringatan = buatElemen('div', { style: 'margin-bottom:12px;' });
      wadahPratinjau = buatElemen('div', { className: 'wadah-pratinjau-laporan' });

      const kolomKanan = buatElemen('div', { className: 'kolom-pratinjau-laporan' }, [
        wadahStatusPeringatan,
        wadahPratinjau
      ]);

      wadahIsi.appendChild(wadahPanelOpsi);
      wadahIsi.appendChild(kolomKanan);

      renderPanelOpsi();
      await muatDataLaporan();
    } catch (err) {
      if (!wadah.isConnected) return;
      bersihkan(wadahIsi);
      wadahPesan.appendChild(
        buatKotakPesan('bahaya', err.message || 'Anda tidak memiliki hak akses untuk mengunduh laporan.')
      );
      wadahIsi.appendChild(
        buatElemen('div', { style: 'margin-top:12px; display:flex; gap:10px; flex-wrap:wrap;' }, [
          buatElemen('button', {
            type: 'button',
            className: 'tombol tombol-sekunder',
            onClick: () => navigasiKe('#beranda')
          }, [ikonLucide('arrow-left'), buatElemen('span', { textContent: 'Kembali ke Beranda' })])
        ])
      );
      segarkanIkon(wadah);
    }
  }

  muatKonteksLaporan(true);
}

/* ============================================================================
   2. RUANG KERJA GRAFIK REKAPITULASI (TAHAP 5B BAGIAN 1)
   ============================================================================ */

function bangunRuangKerjaGrafik(wadah, opsiAwal = {}) {
  bersihkan(wadah);

  let konteks = null;
  let dataGrafikAktif = null;
  let paketGambarAktif = [];
  let pref = muatPreferensiPengguna(null);

  let idKegiatanTerpilih = String(opsiAwal.idKegiatan || '').trim();
  let tingkatTerpilih = String(opsiAwal.tingkat || 'semua').trim() || 'semua';
  let tipeGrafik = String(opsiAwal.tipeGrafik || 'gambar'); // 'gambar' | 'editable'
  let hanyaFinal = Boolean(opsiAwal.hanyaFinal);
  let sertakanKetuntasan = opsiAwal.sertakanKetuntasan !== undefined ? Boolean(opsiAwal.sertakanKetuntasan) : true;
  let sertakanRombel = opsiAwal.sertakanRombel !== undefined ? Boolean(opsiAwal.sertakanRombel) : true;
  let pesanFallbackDrive = '';

  const wadahPesan = buatElemen('div');
  const wadahIsi = buatElemen('div', { className: 'ruang-kerja-laporan' });
  wadah.appendChild(wadahPesan);
  wadah.appendChild(wadahIsi);

  let wadahPanelOpsi = null;
  let wadahStatusPeringatan = null;
  let wadahPratinjau = null;

  function opsiCetakGrafikSaatIni() {
    const adaBelumFinal = dataGrafikAktif && dataGrafikAktif.status_peringatan
      ? Boolean(dataGrafikAktif.status_peringatan.ada_belum_final)
      : false;
    return {
      kertas: pref.kertas || 'F4',
      orientasi: 'landscape',
      tampilLogo: Boolean(pref.tampilLogo),
      tampilAlamat: Boolean(pref.tampilAlamat),
      nomorHalaman: pref.nomorHalaman !== false,
      tandaBelumFinal: adaBelumFinal ? Boolean(pref.tandaBelumFinal) : false,
      sertakanKetuntasan,
      sertakanRombel
    };
  }

  function renderPeringatanGrafik() {
    if (!wadahStatusPeringatan) return;
    bersihkan(wadahStatusPeringatan);

    if (pesanFallbackDrive) {
      const boxFallback = buatKotakPesan('peringatan', pesanFallbackDrive);
      const btnPindah = buatElemen(
        'button',
        {
          type: 'button',
          className: 'tombol tombol-utama tombol-kecil',
          style: 'margin-left:auto; flex-shrink:0;',
          onClick: () => {
            pesanFallbackDrive = '';
            tipeGrafik = 'gambar';
            renderPanelOpsiGrafik();
            segarkanPratinjauGrafik();
          }
        },
        [buatElemen('span', { textContent: 'Beralih ke Tipe Gambar' })]
      );
      boxFallback.appendChild(btnPindah);
      wadahStatusPeringatan.appendChild(boxFallback);
    }

    if (dataGrafikAktif && dataGrafikAktif.status_peringatan) {
      const st = dataGrafikAktif.status_peringatan;
      if (st.ada_belum_final) {
        wadahStatusPeringatan.appendChild(
          buatKotakPesan(
            'peringatan',
            `${st.belum_final_cakupan} penugasan mapel-kelas pada tingkat ini belum Final` +
              (st.siswa_belum_lengkap_cakupan > 0
                ? ` · ${st.siswa_belum_lengkap_cakupan} siswa belum lengkap.`
                : '.')
          )
        );
      }
    }
    segarkanIkon(wadahStatusPeringatan);
  }

  function unduhPngSatuan(item) {
    try {
      const blob = dataUrlPngKeBlob(item.dataUrl);
      unduhBlobFile(blob, item.namaFilePng);
      panggilApi(
        'catatUnduhanGrafik',
        {
          id_kegiatan: dataGrafikAktif.kegiatan.id_kegiatan,
          format_file: 'png',
          nama_file: item.namaFilePng,
          tingkat_info: `tingkat_${item.tingkat}_${item.jenis}`,
          hanya_final: hanyaFinal
        },
        ambilToken()
      ).catch(() => {});
      tampilkanToast(`Berhasil mengunduh ${item.namaFilePng}.`, 'sukses');
    } catch (err) {
      tampilkanToast(err.message || 'Gagal mengunduh gambar PNG.', 'bahaya');
    }
  }

  function segarkanPratinjauGrafik() {
    if (!wadahPratinjau || !dataGrafikAktif) return;
    try {
      paketGambarAktif = renderPaketGambarGrafik(dataGrafikAktif, opsiCetakGrafikSaatIni());
      renderPratinjauGrafik(
        wadahPratinjau,
        dataGrafikAktif,
        paketGambarAktif,
        opsiCetakGrafikSaatIni(),
        unduhPngSatuan
      );
    } catch (err) {
      bersihkan(wadahPratinjau);
      wadahPratinjau.appendChild(
        buatKotakPesan('bahaya', err.message || 'Gagal merender grafik pada kanvas.')
      );
      segarkanIkon(wadahPratinjau);
    }
  }

  async function muatDataGrafik() {
    if (!wadahPratinjau) return;
    bersihkan(wadahPratinjau);
    wadahPratinjau.appendChild(
      buatElemen('div', { className: 'muat-awal', style: 'min-height:220px;' }, [
        buatElemen('div', { className: 'pemutar', 'aria-hidden': 'true' }),
        buatElemen('p', { textContent: 'Memuat statistik grafik dari mesin perhitungan...' })
      ])
    );

    try {
      const hasil = await panggilApi(
        'ambilDataGrafikLaporan',
        {
          id_kegiatan: idKegiatanTerpilih,
          tingkat: tingkatTerpilih,
          hanya_final: hanyaFinal
        },
        ambilToken()
      );
      if (!wadah.isConnected) return;
      dataGrafikAktif = hasil;
      renderPeringatanGrafik();
      renderPanelOpsiGrafik();
      segarkanPratinjauGrafik();
    } catch (err) {
      if (!wadah.isConnected) return;
      dataGrafikAktif = null;
      bersihkan(wadahPratinjau);
      wadahPratinjau.appendChild(
        buatKotakPesan('bahaya', err.message || 'Gagal mengambil data grafik rekapitulasi.')
      );
      segarkanIkon(wadahPratinjau);
    }
  }

  async function jalankanUnduhGrafik(format) {
    if (!dataGrafikAktif) {
      tampilkanToast('Data grafik belum siap.', 'bahaya');
      return;
    }

    const opsiUnduh = opsiCetakGrafikSaatIni();
    const lanjut = await konfirmasiSebelumUnduh(dataGrafikAktif, opsiUnduh);
    if (!lanjut) return;

    if (dataGrafikAktif.status_peringatan && dataGrafikAktif.status_peringatan.ada_belum_final) {
      pref.tandaBelumFinal = opsiUnduh.tandaBelumFinal;
      simpanPreferensiPengguna(pref);
    }

    if (format === 'xlsx_editable') {
      const modalProgres = bukaModalProgres('Excel Grafik Asli (Google Sheets)');
      modalProgres.perbarui(22, 'Membuat Google Sheet & grafik batang di Google Drive...');
      try {
        pesanFallbackDrive = '';
        const res = await panggilApi(
          'eksporGrafikExcelAsli',
          {
            id_kegiatan: dataGrafikAktif.kegiatan.id_kegiatan,
            tingkat: tingkatTerpilih,
            hanya_final: hanyaFinal,
            sertakan_ketuntasan: sertakanKetuntasan,
            sertakan_rombel: sertakanRombel
          },
          ambilToken()
        );
        modalProgres.perbarui(90, 'Mengonversi hasil ekspor ke berkas .xlsx...');
        const blob = base64KeBlob(res.base64, res.mime_type);
        unduhBlobFile(blob, res.nama_file);
        modalProgres.tutup();
        renderPeringatanGrafik();
        tampilkanToast(`Berhasil mengunduh ${res.nama_file} (grafik asli Excel).`, 'sukses');
      } catch (err) {
        modalProgres.tutup();
        pesanFallbackDrive = `${err.message || 'Ekspor grafik Excel via Google Drive gagal.'} Anda dapat beralih ke Tipe Gambar agar tetap bisa mengunduh PDF atau Excel sisipan gambar.`;
        renderPeringatanGrafik();
        tampilkanToast(err.message || 'Ekspor grafik asli gagal.', 'bahaya');
      }
      return;
    }

    const modalProgres = bukaModalProgres(format === 'xlsx_gambar' ? 'Excel Grafik (.xlsx)' : 'PDF Grafik');
    try {
      if (paketGambarAktif.length === 0) {
        paketGambarAktif = renderPaketGambarGrafik(dataGrafikAktif, opsiUnduh);
      }
      let hasil;
      if (format === 'xlsx_gambar') {
        hasil = await hasilkanExcelGrafikGambar(dataGrafikAktif, paketGambarAktif, opsiUnduh, modalProgres.perbarui);
      } else {
        hasil = await hasilkanPdfGrafik(dataGrafikAktif, paketGambarAktif, opsiUnduh, modalProgres.perbarui);
      }
      modalProgres.perbarui(98, 'Mengirim berkas ke peramban...');
      unduhBlobFile(hasil.blob, hasil.namaFile);

      panggilApi(
        'catatUnduhanGrafik',
        {
          id_kegiatan: dataGrafikAktif.kegiatan.id_kegiatan,
          format_file: format,
          nama_file: hasil.namaFile,
          tingkat_info: (dataGrafikAktif.tingkat_terpilih || []).join(','),
          hanya_final: hanyaFinal
        },
        ambilToken()
      ).catch(() => {});

      modalProgres.tutup();
      tampilkanToast(`Berhasil mengunduh ${hasil.namaFile}.`, 'sukses');
    } catch (err) {
      modalProgres.tutup();
      tampilkanToast(err.message || 'Gagal membuat berkas unduhan grafik.', 'bahaya');
    }
  }

  function renderPanelOpsiGrafik() {
    if (!wadahPanelOpsi || !konteks) return;
    bersihkan(wadahPanelOpsi);

    const daftarKeg = konteks.kegiatan || [];
    const tingkatTersedia = konteks.tingkat_tersedia || ['7', '8', '9'];
    const kegAktif = dataGrafikAktif ? dataGrafikAktif.kegiatan : konteks.kegiatan_terpilih;
    const tampilKktp = Boolean(kegAktif && kegAktif.tampil_kktp);
    const kopPengaturan = konteks.pengaturan_laporan || {};
    const punyaLogoSekolah = Boolean(kopPengaturan.logo_data_uri);
    const punyaAlamatSekolah = Boolean(String(kopPengaturan.alamat_sekolah || '').trim());
    const adaBelumFinal = dataGrafikAktif && dataGrafikAktif.status_peringatan
      ? Boolean(dataGrafikAktif.status_peringatan.ada_belum_final)
      : false;

    const kontrolKeg = buatElemen('div', { className: 'grup-input' }, [
      buatElemen('label', { className: 'label-input', textContent: 'Kegiatan Penilaian' }),
      buatElemen(
        'select',
        {
          className: 'kontrol-input',
          onChange: async (e) => {
            idKegiatanTerpilih = e.target.value;
            await muatKonteksGrafik(false);
          }
        },
        daftarKeg.map((k) =>
          buatElemen('option', {
            value: k.id_kegiatan,
            selected: k.id_kegiatan === idKegiatanTerpilih,
            textContent: `${k.nama} (${k.status})`
          })
        )
      )
    ]);

    const kontrolTipe = buatElemen('div', { className: 'grup-input' }, [
      buatElemen('label', { className: 'label-input', textContent: 'Tipe Grafik Unduhan' }),
      buatElemen(
        'select',
        {
          className: 'kontrol-input',
          onChange: (e) => {
            tipeGrafik = e.target.value;
            pesanFallbackDrive = '';
            renderPeringatanGrafik();
            renderPanelOpsiGrafik();
          }
        },
        [
          buatElemen('option', {
            value: 'gambar',
            selected: tipeGrafik === 'gambar',
            textContent: 'Tipe Gambar (PNG / PDF / Excel Gambar)'
          }),
          buatElemen('option', {
            value: 'editable',
            selected: tipeGrafik === 'editable',
            textContent: 'Tipe Dapat Diedit (Grafik Asli Excel via Google Drive)'
          })
        ]
      )
    ]);

    const kontrolTingkat = buatElemen('div', { className: 'grup-input' }, [
      buatElemen('label', { className: 'label-input', textContent: 'Cakupan Tingkat' }),
      buatElemen(
        'select',
        {
          className: 'kontrol-input',
          onChange: async (e) => {
            tingkatTerpilih = e.target.value;
            await muatDataGrafik();
          }
        },
        [
          buatElemen('option', {
            value: 'semua',
            selected: tingkatTerpilih === 'semua',
            textContent: `Semua Tingkat (${tingkatTersedia.join(', ')})`
          }),
          ...tingkatTersedia.map((tg) =>
            buatElemen('option', {
              value: tg,
              selected: tingkatTerpilih === tg,
              textContent: `Tingkat ${tg}`
            })
          )
        ]
      )
    ]);

    const kontrolKertas = tipeGrafik === 'gambar'
      ? buatElemen('div', { className: 'grup-input' }, [
          buatElemen('label', { className: 'label-input', textContent: 'Ukuran Kertas (Landscape)' }),
          buatElemen(
            'select',
            {
              className: 'kontrol-input',
              onChange: (e) => {
                pref.kertas = e.target.value;
                simpanPreferensiPengguna(pref);
                segarkanPratinjauGrafik();
              }
            },
            [
              buatElemen('option', { value: 'F4', selected: pref.kertas === 'F4', textContent: 'F4 (215 × 330 mm)' }),
              buatElemen('option', { value: 'A4', selected: pref.kertas === 'A4', textContent: 'A4 (210 × 297 mm)' })
            ]
          )
        ])
      : buatKotakPesan(
          'info',
          'Ekspor grafik asli menggunakan Google Sheets sementara di folder Drive (E-Nilai_Tmp_Grafik). Ukuran kertas mengikuti bawaan ekspor Google Drive.'
        );

    const opsiCentang = buatElemen('div', { className: 'daftar-opsi-cetak-laporan' }, [
      buatElemen('label', { className: 'item-centang' }, [
        buatElemen('input', {
          type: 'checkbox',
          checked: sertakanKetuntasan && tampilKktp,
          disabled: !tampilKktp,
          onChange: (e) => {
            sertakanKetuntasan = Boolean(e.target.checked);
            segarkanPratinjauGrafik();
          }
        }),
        buatElemen('span', {
          textContent: tampilKktp
            ? 'Sertakan grafik Ketuntasan (%) per Mapel'
            : 'Grafik Ketuntasan (KKTP dimatikan pada kegiatan ini)'
        })
      ]),
      buatElemen('label', { className: 'item-centang' }, [
        buatElemen('input', {
          type: 'checkbox',
          checked: sertakanRombel,
          onChange: (e) => {
            sertakanRombel = Boolean(e.target.checked);
            segarkanPratinjauGrafik();
          }
        }),
        buatElemen('span', { textContent: 'Sertakan grafik Perbandingan Antar Rombel' })
      ]),
      buatElemen('label', { className: 'item-centang' }, [
        buatElemen('input', {
          type: 'checkbox',
          checked: hanyaFinal,
          onChange: async (e) => {
            hanyaFinal = Boolean(e.target.checked);
            await muatDataGrafik();
          }
        }),
        buatElemen('span', { textContent: 'Hanya sertakan nilai berstatus Final' })
      ]),
      tipeGrafik === 'gambar'
        ? buatElemen('label', { className: 'item-centang' }, [
            buatElemen('input', {
              type: 'checkbox',
              checked: pref.nomorHalaman !== false,
              onChange: (e) => {
                pref.nomorHalaman = Boolean(e.target.checked);
                simpanPreferensiPengguna(pref);
                segarkanPratinjauGrafik();
              }
            }),
            buatElemen('span', { textContent: 'Sertakan nomor halaman di kaki kertas' })
          ])
        : null,
      tipeGrafik === 'gambar'
        ? buatElemen('label', { className: 'item-centang' }, [
            buatElemen('input', {
              type: 'checkbox',
              checked: Boolean(pref.tampilLogo),
              disabled: !punyaLogoSekolah,
              onChange: (e) => {
                pref.tampilLogo = Boolean(e.target.checked);
                simpanPreferensiPengguna(pref);
                segarkanPratinjauGrafik();
              }
            }),
            buatElemen('span', {
              textContent: punyaLogoSekolah
                ? 'Tampilkan logo sekolah pada kop'
                : 'Tampilkan logo sekolah (belum diunggah)'
            })
          ])
        : null,
      tipeGrafik === 'gambar'
        ? buatElemen('label', { className: 'item-centang' }, [
            buatElemen('input', {
              type: 'checkbox',
              checked: Boolean(pref.tampilAlamat),
              disabled: !punyaAlamatSekolah,
              onChange: (e) => {
                pref.tampilAlamat = Boolean(e.target.checked);
                simpanPreferensiPengguna(pref);
                segarkanPratinjauGrafik();
              }
            }),
            buatElemen('span', {
              textContent: punyaAlamatSekolah
                ? 'Tampilkan alamat sekolah di bawah kop'
                : 'Tampilkan alamat sekolah (belum diisi)'
            })
          ])
        : null,
      adaBelumFinal && tipeGrafik === 'gambar'
        ? buatElemen('label', { className: 'item-centang' }, [
            buatElemen('input', {
              type: 'checkbox',
              checked: Boolean(pref.tandaBelumFinal),
              onChange: (e) => {
                pref.tandaBelumFinal = Boolean(e.target.checked);
                simpanPreferensiPengguna(pref);
                segarkanPratinjauGrafik();
              }
            }),
            buatElemen('span', { textContent: 'Tanda kecil "BELUM FINAL" di sudut halaman' })
          ])
        : null
    ]);

    const tombolUnduh = tipeGrafik === 'gambar'
      ? buatElemen('div', { className: 'grup-tombol-unduh-laporan' }, [
          buatElemen('button', {
            type: 'button',
            className: 'tombol tombol-utama',
            onClick: () => jalankanUnduhGrafik('pdf')
          }, [
            ikonLucide('file-text'),
            buatElemen('span', { textContent: 'Unduh PDF Landscape' })
          ]),
          buatElemen('button', {
            type: 'button',
            className: 'tombol tombol-sekunder',
            onClick: () => jalankanUnduhGrafik('xlsx_gambar')
          }, [
            ikonLucide('file-spreadsheet'),
            buatElemen('span', { textContent: 'Unduh Excel (Sisipan Gambar)' })
          ])
        ])
      : buatElemen('div', { className: 'grup-tombol-unduh-laporan' }, [
          buatElemen('button', {
            type: 'button',
            className: 'tombol tombol-utama',
            onClick: () => jalankanUnduhGrafik('xlsx_editable')
          }, [
            ikonLucide('file-spreadsheet'),
            buatElemen('span', { textContent: 'Unduh Excel Grafik Asli (.xlsx)' })
          ])
        ]);

    wadahPanelOpsi.appendChild(
      buatElemen('aside', { className: 'kartu panel-opsi-laporan' }, [
        buatElemen('h2', { className: 'judul-kartu', style: 'margin-bottom:12px;', textContent: 'Pengaturan Grafik' }),
        kontrolKeg,
        kontrolTipe,
        kontrolTingkat,
        kontrolKertas,
        opsiCentang,
        tombolUnduh
      ])
    );

    segarkanIkon(wadahPanelOpsi);
  }

  async function muatKonteksGrafik(pertamaKali) {
    bersihkan(wadahPesan);
    if (pertamaKali) {
      bersihkan(wadahIsi);
      wadahIsi.appendChild(
        buatElemen('div', { className: 'muat-awal', style: 'min-height:220px;' }, [
          buatElemen('div', { className: 'pemutar', 'aria-hidden': 'true' }),
          buatElemen('p', { textContent: 'Memuat layanan grafik rekapitulasi...' })
        ])
      );
    }

    try {
      // Tetap panggil ambilKonteksPemantauan atau ambilKonteksLaporan; kemudian ambilDataGrafikLaporan
      // akan menegakkan izin standar_penilaian/admin secara eksplisit di server.
      const hasilKonteks = await panggilApi(
        'ambilKonteksLaporan',
        { id_kegiatan: idKegiatanTerpilih || '' },
        ambilToken()
      );
      if (!wadah.isConnected) return;
      konteks = hasilKonteks;

      if (pertamaKali) {
        pref = muatPreferensiPengguna(konteks.pengaturan_laporan);
      }

      if (!konteks.boleh_semua_laporan) {
        // Pastikan penolakan server tercatat rapi jika pengguna non-pengelola memaksa buka rute
        await panggilApi(
          'ambilDataGrafikLaporan',
          { id_kegiatan: (konteks.kegiatan_terpilih && konteks.kegiatan_terpilih.id_kegiatan) || '' },
          ambilToken()
        );
      }

      if (konteks.kegiatan_terpilih) {
        idKegiatanTerpilih = konteks.kegiatan_terpilih.id_kegiatan;
      } else {
        bersihkan(wadahIsi);
        wadahIsi.appendChild(buatKotakPesan('info', 'Belum ada kegiatan penilaian untuk dibuatkan grafik.'));
        segarkanIkon(wadahIsi);
        return;
      }

      const tgTersedia = konteks.tingkat_tersedia || [];
      if (tingkatTerpilih !== 'semua' && !tgTersedia.includes(tingkatTerpilih)) {
        tingkatTerpilih = 'semua';
      }

      bersihkan(wadahIsi);
      wadahPanelOpsi = buatElemen('div', { className: 'kolom-kontrol-laporan' });
      wadahStatusPeringatan = buatElemen('div', { style: 'margin-bottom:12px;' });
      wadahPratinjau = buatElemen('div', { className: 'wadah-pratinjau-laporan' });

      const kolomKanan = buatElemen('div', { className: 'kolom-pratinjau-laporan' }, [
        wadahStatusPeringatan,
        wadahPratinjau
      ]);

      wadahIsi.appendChild(wadahPanelOpsi);
      wadahIsi.appendChild(kolomKanan);

      renderPanelOpsiGrafik();
      await muatDataGrafik();
    } catch (err) {
      if (!wadah.isConnected) return;
      bersihkan(wadahIsi);
      wadahPesan.appendChild(
        buatKotakPesan('bahaya', err.message || 'Anda tidak memiliki hak akses untuk mengunduh grafik rekapitulasi.')
      );
      wadahIsi.appendChild(
        buatElemen('div', { style: 'margin-top:12px;' }, [
          buatElemen('button', {
            type: 'button',
            className: 'tombol tombol-sekunder',
            onClick: () => navigasiKe('#beranda')
          }, [ikonLucide('arrow-left'), buatElemen('span', { textContent: 'Kembali ke Beranda' })])
        ])
      );
      segarkanIkon(wadah);
    }
  }

  muatKonteksGrafik(true);
}

/* ============================================================================
   3. RUANG KERJA LAPORAN HASIL PER SISWA (TAHAP 5B BAGIAN 2)
   ============================================================================ */

function bangunRuangKerjaLaporanSiswa(wadah, opsiAwal = {}) {
  bersihkan(wadah);

  let konteks = null;
  let paketSiswaAktif = null;
  let pref = muatPreferensiPengguna(null);

  let idKegiatanTerpilih = String(opsiAwal.idKegiatan || '').trim();
  let modeCakupan = String(opsiAwal.modeCakupan || 'satu_siswa'); // satu_siswa | beberapa_siswa | satu_kelas | satu_tingkat
  let idKelasFilter = '';
  let idSiswaTunggal = '';
  let daftarIdSiswaTerpilih = [];
  let kataCariSiswa = '';
  let tingkatTerpilih = '';

  let hanyaFinal = Boolean(opsiAwal.hanyaFinal);
  let tampilkanPeringkat = true;
  let tampilkanPembanding = true;
  let modeLihatSiswa = false;
  let indeksPratinjau = 0;

  const cacheGrafikSiswa = new Map();

  const wadahPesan = buatElemen('div');
  const wadahIsi = buatElemen('div', { className: 'ruang-kerja-laporan' });
  wadah.appendChild(wadahPesan);
  wadah.appendChild(wadahIsi);

  let wadahPanelOpsi = null;
  let wadahStatusPeringatan = null;
  let wadahPratinjau = null;

  function opsiCetakSiswaSaatIni() {
    const adaBelumFinal = paketSiswaAktif && paketSiswaAktif.status_peringatan
      ? Boolean(paketSiswaAktif.status_peringatan.ada_belum_final)
      : false;
    const bolehMatikan = paketSiswaAktif
      ? Boolean(paketSiswaAktif.boleh_matikan_belum_final)
      : Boolean(konteks && konteks.boleh_matikan_belum_final);
    return {
      kertas: pref.kertas || 'F4',
      orientasi: 'portrait',
      tampilLogo: Boolean(pref.tampilLogo),
      tampilAlamat: Boolean(pref.tampilAlamat),
      nomorHalaman: pref.nomorHalaman !== false,
      tandaBelumFinal: adaBelumFinal ? (bolehMatikan ? Boolean(pref.tandaBelumFinal) : true) : false
    };
  }

  function ambilAtauRenderGrafikSiswa(laporanRaw) {
    const kunci = `${laporanRaw.identitas_siswa.id_siswa}_${laporanRaw.opsi_tampil.tampilkan_pembanding}`;
    if (cacheGrafikSiswa.has(kunci)) {
      return cacheGrafikSiswa.get(kunci);
    }
    const img = renderGrafikPembandingSiswaDataUrl(laporanRaw);
    cacheGrafikSiswa.set(kunci, img);
    return img;
  }

  function segarkanPratinjauSiswa() {
    if (!wadahPratinjau || !paketSiswaAktif) return;
    renderPratinjauLaporanSiswa(
      wadahPratinjau,
      paketSiswaAktif,
      opsiCetakSiswaSaatIni(),
      indeksPratinjau,
      (idxBaru) => {
        indeksPratinjau = idxBaru;
        segarkanPratinjauSiswa();
      },
      ambilAtauRenderGrafikSiswa
    );
  }

  function renderPeringatanSiswa() {
    if (!wadahStatusPeringatan) return;
    bersihkan(wadahStatusPeringatan);
    if (!paketSiswaAktif) return;

    const st = paketSiswaAktif.status_peringatan || {};
    if (st.ada_belum_final) {
      wadahStatusPeringatan.appendChild(
        buatKotakPesan(
          'peringatan',
          `${st.belum_final_cakupan} penugasan mapel-kelas pada cakupan ini belum Final` +
            (st.siswa_belum_lengkap_cakupan > 0
              ? ` · ${st.siswa_belum_lengkap_cakupan} siswa belum lengkap.`
              : '.')
        )
      );
    } else if (st.siswa_belum_lengkap_cakupan > 0) {
      wadahStatusPeringatan.appendChild(
        buatKotakPesan(
          'info',
          `${st.siswa_belum_lengkap_cakupan} siswa dalam cakupan ini masih memiliki nilai kosong.`
        )
      );
    }
    segarkanIkon(wadahStatusPeringatan);
  }

  function susunPayloadCakupanSiswa() {
    if (modeCakupan === 'satu_tingkat') {
      return { mode: 'satu_tingkat', tingkat: tingkatTerpilih };
    }
    if (modeCakupan === 'satu_kelas') {
      return { mode: 'satu_kelas', id_kelas: idKelasFilter };
    }
    if (modeCakupan === 'beberapa_siswa') {
      return { mode: 'beberapa_siswa', id_siswa_list: daftarIdSiswaTerpilih };
    }
    return { mode: 'satu_siswa', id_siswa: idSiswaTunggal };
  }

  async function muatDataBatchSiswa() {
    if (!konteks || !konteks.kegiatan_terpilih || !wadahPratinjau) return;

    if (modeCakupan === 'satu_siswa' && !idSiswaTunggal) {
      bersihkan(wadahPratinjau);
      wadahPratinjau.appendChild(buatKotakPesan('info', 'Pilih satu siswa untuk melihat pratinjau laporan hasil.'));
      paketSiswaAktif = null;
      return;
    }
    if (modeCakupan === 'beberapa_siswa' && daftarIdSiswaTerpilih.length === 0) {
      bersihkan(wadahPratinjau);
      wadahPratinjau.appendChild(buatKotakPesan('info', 'Centang minimal satu siswa pada daftar di panel kiri.'));
      paketSiswaAktif = null;
      return;
    }

    bersihkan(wadahPratinjau);
    wadahPratinjau.appendChild(
      buatElemen('div', { className: 'muat-awal', style: 'min-height:220px;' }, [
        buatElemen('div', { className: 'pemutar', 'aria-hidden': 'true' }),
        buatElemen('p', { textContent: 'Menyusun Laporan Hasil per Siswa dari mesin terpusat...' })
      ])
    );

    try {
      const hasil = await panggilApi(
        'ambilDataLaporanSiswaBatch',
        {
          id_kegiatan: idKegiatanTerpilih,
          cakupan: susunPayloadCakupanSiswa(),
          hanya_final: hanyaFinal,
          tampilkan_peringkat: tampilkanPeringkat,
          tampilkan_pembanding: tampilkanPembanding,
          mode_lihat_siswa: Boolean(konteks.boleh_lihat_sebagai_siswa && modeLihatSiswa)
        },
        ambilToken()
      );
      if (!wadah.isConnected) return;
      cacheGrafikSiswa.clear();
      paketSiswaAktif = hasil;
      indeksPratinjau = 0;
      renderPeringatanSiswa();
      renderPanelOpsiSiswa();
      segarkanPratinjauSiswa();
    } catch (err) {
      if (!wadah.isConnected) return;
      paketSiswaAktif = null;
      bersihkan(wadahPratinjau);
      wadahPratinjau.appendChild(
        buatKotakPesan('bahaya', err.message || 'Gagal memuat laporan hasil siswa.')
      );
      segarkanIkon(wadahPratinjau);
    }
  }

  async function jalankanUnduhSiswa(format) {
    if (!paketSiswaAktif || !(paketSiswaAktif.daftar_laporan_siswa || []).length) {
      tampilkanToast('Belum ada data laporan siswa untuk diunduh.', 'bahaya');
      return;
    }

    const opsiUnduh = opsiCetakSiswaSaatIni();
    const lanjut = await konfirmasiSebelumUnduh(paketSiswaAktif, opsiUnduh);
    if (!lanjut) return;

    if (paketSiswaAktif.boleh_matikan_belum_final && paketSiswaAktif.status_peringatan && paketSiswaAktif.status_peringatan.ada_belum_final) {
      pref.tandaBelumFinal = opsiUnduh.tandaBelumFinal;
      simpanPreferensiPengguna(pref);
    }

    const modalProgres = bukaModalProgres(format === 'xlsx' ? 'Excel Laporan Siswa' : 'PDF Laporan Siswa');
    try {
      let hasil;
      if (format === 'xlsx') {
        hasil = await hasilkanExcelLaporanSiswa(paketSiswaAktif, opsiUnduh, modalProgres.perbarui);
      } else {
        hasil = await hasilkanPdfLaporanSiswa(
          paketSiswaAktif,
          opsiUnduh,
          renderGrafikPembandingSiswaDataUrl,
          modalProgres.perbarui
        );
      }
      modalProgres.perbarui(98, 'Mengirim berkas ke peramban...');
      unduhBlobFile(hasil.blob, hasil.namaFile);

      panggilApi(
        'catatUnduhanLaporanSiswa',
        {
          id_kegiatan: paketSiswaAktif.kegiatan.id_kegiatan,
          format_file: format,
          mode_cakupan: paketSiswaAktif.mode_cakupan,
          jumlah_siswa: paketSiswaAktif.daftar_laporan_siswa.length,
          label_cakupan: paketSiswaAktif.label_cakupan,
          nama_file: hasil.namaFile,
          hanya_final: hanyaFinal,
          tanda_belum_final: opsiUnduh.tandaBelumFinal
        },
        ambilToken()
      ).catch(() => {});

      modalProgres.tutup();
      const infoEkstra = format === 'xlsx'
        ? `${hasil.jumlahSheet} sheet`
        : `${hasil.jumlahHalaman} halaman`;
      tampilkanToast(`Berhasil mengunduh ${hasil.namaFile} (${infoEkstra}).`, 'sukses');
    } catch (err) {
      modalProgres.tutup();
      tampilkanToast(err.message || `Gagal membuat berkas ${format.toUpperCase()}.`, 'bahaya');
    }
  }

  function renderPanelOpsiSiswa() {
    if (!wadahPanelOpsi || !konteks) return;
    bersihkan(wadahPanelOpsi);

    const daftarKeg = konteks.kegiatan || [];
    const daftarKelas = konteks.kelas || [];
    const tingkatTersedia = konteks.tingkat_tersedia || [];
    const siswaDiKelas = (konteks.siswa_per_kelas && konteks.siswa_per_kelas[idKelasFilter]) || [];
    const kopPengaturan = konteks.pengaturan_laporan || {};
    const punyaLogoSekolah = Boolean(kopPengaturan.logo_data_uri);
    const punyaAlamatSekolah = Boolean(String(kopPengaturan.alamat_sekolah || '').trim());
    const adaBelumFinal = paketSiswaAktif && paketSiswaAktif.status_peringatan
      ? Boolean(paketSiswaAktif.status_peringatan.ada_belum_final)
      : false;
    const bolehMatikan = Boolean(konteks.boleh_matikan_belum_final);

    const kontrolKeg = buatElemen('div', { className: 'grup-input' }, [
      buatElemen('label', { className: 'label-input', textContent: 'Kegiatan Penilaian' }),
      buatElemen(
        'select',
        {
          className: 'kontrol-input',
          onChange: async (e) => {
            idKegiatanTerpilih = e.target.value;
            await muatKonteksSiswa(false, true);
          }
        },
        daftarKeg.map((k) =>
          buatElemen('option', {
            value: k.id_kegiatan,
            selected: k.id_kegiatan === idKegiatanTerpilih,
            textContent: `${k.nama} (${k.status})`
          })
        )
      )
    ]);

    const opsiModeCakupan = [
      buatElemen('option', { value: 'satu_siswa', selected: modeCakupan === 'satu_siswa', textContent: 'Satu Siswa' }),
      buatElemen('option', { value: 'beberapa_siswa', selected: modeCakupan === 'beberapa_siswa', textContent: 'Beberapa Siswa Terpilih' }),
      buatElemen('option', { value: 'satu_kelas', selected: modeCakupan === 'satu_kelas', textContent: 'Satu Kelas (Semua Siswa)' })
    ];
    if (konteks.boleh_semua_tingkat) {
      opsiModeCakupan.push(
        buatElemen('option', { value: 'satu_tingkat', selected: modeCakupan === 'satu_tingkat', textContent: 'Satu Tingkat (Semua Rombel)' })
      );
    }

    const blokCakupan = buatElemen('div', { className: 'grup-input' }, [
      buatElemen('label', { className: 'label-input', textContent: 'Cakupan Siswa' }),
      buatElemen(
        'select',
        {
          className: 'kontrol-input',
          onChange: async (e) => {
            modeCakupan = e.target.value;
            if (modeCakupan === 'beberapa_siswa' && daftarIdSiswaTerpilih.length === 0 && idSiswaTunggal) {
              daftarIdSiswaTerpilih = [idSiswaTunggal];
            }
            renderPanelOpsiSiswa();
            await muatDataBatchSiswa();
          }
        },
        opsiModeCakupan
      )
    ]);

    if (modeCakupan === 'satu_tingkat') {
      blokCakupan.appendChild(
        buatElemen(
          'select',
          {
            className: 'kontrol-input',
            style: 'margin-top:8px;',
            onChange: async (e) => {
              tingkatTerpilih = e.target.value;
              await muatDataBatchSiswa();
            }
          },
          tingkatTersedia.map((tg) =>
            buatElemen('option', {
              value: tg,
              selected: tg === tingkatTerpilih,
              textContent: `Tingkat ${tg}`
            })
          )
        )
      );
    } else if (modeCakupan === 'satu_kelas') {
      if (daftarKelas.length > 1) {
        blokCakupan.appendChild(
          buatElemen(
            'select',
            {
              className: 'kontrol-input',
              style: 'margin-top:8px;',
              onChange: async (e) => {
                idKelasFilter = e.target.value;
                await muatDataBatchSiswa();
              }
            },
            daftarKelas.map((kl) =>
              buatElemen('option', {
                value: kl.id_kelas,
                selected: kl.id_kelas === idKelasFilter,
                textContent: `Kelas ${kl.nama_kelas} (${(konteks.siswa_per_kelas[kl.id_kelas] || []).length} siswa)`
              })
            )
          )
        );
      } else {
        blokCakupan.appendChild(
          buatElemen('div', {
            className: 'kotak-nilai-tetap-laporan',
            style: 'margin-top:8px;',
            textContent: daftarKelas[0] ? `Kelas ${daftarKelas[0].nama_kelas} (${siswaDiKelas.length} siswa)` : 'Tidak ada kelas'
          })
        );
      }
    } else if (modeCakupan === 'satu_siswa') {
      if (daftarKelas.length > 1) {
        blokCakupan.appendChild(
          buatElemen(
            'select',
            {
              className: 'kontrol-input',
              style: 'margin-top:8px;',
              'aria-label': 'Filter kelas siswa',
              onChange: async (e) => {
                idKelasFilter = e.target.value;
                const listBaru = (konteks.siswa_per_kelas && konteks.siswa_per_kelas[idKelasFilter]) || [];
                idSiswaTunggal = listBaru[0] ? listBaru[0].id_siswa : '';
                renderPanelOpsiSiswa();
                await muatDataBatchSiswa();
              }
            },
            daftarKelas.map((kl) =>
              buatElemen('option', {
                value: kl.id_kelas,
                selected: kl.id_kelas === idKelasFilter,
                textContent: `Kelas ${kl.nama_kelas}`
              })
            )
          )
        );
      }

      blokCakupan.appendChild(
        buatElemen(
          'select',
          {
            className: 'kontrol-input',
            style: 'margin-top:8px;',
            'aria-label': 'Pilih siswa',
            onChange: async (e) => {
              idSiswaTunggal = e.target.value;
              await muatDataBatchSiswa();
            }
          },
          siswaDiKelas.map((sw) =>
            buatElemen('option', {
              value: sw.id_siswa,
              selected: sw.id_siswa === idSiswaTunggal,
              textContent: `${sw.nama}${sw.nisn ? ` (${sw.nisn})` : ''}`
            })
          )
        )
      );
    } else if (modeCakupan === 'beberapa_siswa') {
      if (daftarKelas.length > 1) {
        blokCakupan.appendChild(
          buatElemen(
            'select',
            {
              className: 'kontrol-input',
              style: 'margin-top:8px;',
              'aria-label': 'Saring kelas pada daftar centang siswa',
              onChange: (e) => {
                idKelasFilter = e.target.value;
                renderPanelOpsiSiswa();
              }
            },
            daftarKelas.map((kl) =>
              buatElemen('option', {
                value: kl.id_kelas,
                selected: kl.id_kelas === idKelasFilter,
                textContent: `Tampilkan Kelas ${kl.nama_kelas}`
              })
            )
          )
        );
      }

      const inputCari = buatElemen('input', {
        type: 'search',
        className: 'kontrol-input',
        style: 'margin-top:8px; min-height:34px; font-size:13px;',
        placeholder: 'Cari nama atau NISN siswa...',
        value: kataCariSiswa,
        onInput: (e) => {
          kataCariSiswa = e.target.value;
          perbaruiDaftarCentangSiswa();
        }
      });
      blokCakupan.appendChild(inputCari);

      const bilahAksiCentang = buatElemen('div', { className: 'bilah-aksi-centang-siswa' }, [
        buatElemen('span', {
          className: 'teks-sekunder-kecil',
          textContent: `Terpilih: ${daftarIdSiswaTerpilih.length} siswa`
        }),
        buatElemen('div', { style: 'display:flex; gap:6px;' }, [
          buatElemen('button', {
            type: 'button',
            className: 'tombol tombol-halus tombol-kecil',
            onClick: async () => {
              for (const sw of siswaDiKelas) {
                if (!daftarIdSiswaTerpilih.includes(sw.id_siswa)) {
                  daftarIdSiswaTerpilih.push(sw.id_siswa);
                }
              }
              renderPanelOpsiSiswa();
              await muatDataBatchSiswa();
            }
          }, [buatElemen('span', { textContent: 'Pilih Kelas Ini' })]),
          buatElemen('button', {
            type: 'button',
            className: 'tombol tombol-halus tombol-kecil',
            onClick: async () => {
              daftarIdSiswaTerpilih = [];
              renderPanelOpsiSiswa();
              await muatDataBatchSiswa();
            }
          }, [buatElemen('span', { textContent: 'Kosongkan' })])
        ])
      ]);
      blokCakupan.appendChild(bilahAksiCentang);

      const wadahCentang = buatElemen('div', { className: 'daftar-siswa-checklist' });
      function perbaruiDaftarCentangSiswa() {
        bersihkan(wadahCentang);
        const q = kataCariSiswa.trim().toLowerCase();
        const tersaring = siswaDiKelas.filter((sw) => {
          if (!q) return true;
          return String(sw.nama || '').toLowerCase().includes(q) ||
            String(sw.nisn || '').toLowerCase().includes(q);
        });
        if (tersaring.length === 0) {
          wadahCentang.appendChild(buatElemen('div', { className: 'teks-sekunder-kecil', textContent: 'Tidak ada siswa cocok.' }));
          return;
        }
        for (const sw of tersaring) {
          wadahCentang.appendChild(
            buatElemen('label', { className: 'item-centang-kecil' }, [
              buatElemen('input', {
                type: 'checkbox',
                checked: daftarIdSiswaTerpilih.includes(sw.id_siswa),
                onChange: async (e) => {
                  if (e.target.checked) {
                    if (!daftarIdSiswaTerpilih.includes(sw.id_siswa)) {
                      daftarIdSiswaTerpilih.push(sw.id_siswa);
                    }
                  } else {
                    daftarIdSiswaTerpilih = daftarIdSiswaTerpilih.filter((id) => id !== sw.id_siswa);
                  }
                  await muatDataBatchSiswa();
                }
              }),
              buatElemen('span', { textContent: `${sw.nama} (${sw.nama_kelas})` })
            ])
          );
        }
      }
      perbaruiDaftarCentangSiswa();
      blokCakupan.appendChild(wadahCentang);
    }

    const kontrolKertas = buatElemen('div', { className: 'grup-input' }, [
      buatElemen('label', { className: 'label-input', textContent: 'Ukuran Kertas (Portrait · 1 Siswa/Hal)' }),
      buatElemen(
        'select',
        {
          className: 'kontrol-input',
          onChange: (e) => {
            pref.kertas = e.target.value;
            simpanPreferensiPengguna(pref);
            segarkanPratinjauSiswa();
          }
        },
        [
          buatElemen('option', { value: 'F4', selected: pref.kertas === 'F4', textContent: 'F4 (215 × 330 mm)' }),
          buatElemen('option', { value: 'A4', selected: pref.kertas === 'A4', textContent: 'A4 (210 × 297 mm)' })
        ]
      )
    ]);

    const opsiCentang = buatElemen('div', { className: 'daftar-opsi-cetak-laporan' }, [
      buatElemen('label', { className: 'item-centang' }, [
        buatElemen('input', {
          type: 'checkbox',
          checked: tampilkanPeringkat,
          onChange: async (e) => {
            tampilkanPeringkat = Boolean(e.target.checked);
            await muatDataBatchSiswa();
          }
        }),
        buatElemen('span', { textContent: 'Tampilkan peringkat kelas & paralel siswa' })
      ]),
      buatElemen('label', { className: 'item-centang' }, [
        buatElemen('input', {
          type: 'checkbox',
          checked: tampilkanPembanding,
          onChange: async (e) => {
            tampilkanPembanding = Boolean(e.target.checked);
            await muatDataBatchSiswa();
          }
        }),
        buatElemen('span', { textContent: 'Tampilkan rata-rata pembanding & grafik mapel' })
      ]),
      konteks.boleh_lihat_sebagai_siswa
        ? buatElemen('label', { className: 'item-centang' }, [
            buatElemen('input', {
              type: 'checkbox',
              checked: modeLihatSiswa,
              onChange: async (e) => {
                modeLihatSiswa = Boolean(e.target.checked);
                await muatDataBatchSiswa();
              }
            }),
            buatElemen('span', { textContent: 'Lihat sebagai siswa (mode pratinjau tanpa tanda tangan)' })
          ])
        : null,
      buatElemen('label', { className: 'item-centang' }, [
        buatElemen('input', {
          type: 'checkbox',
          checked: hanyaFinal,
          onChange: async (e) => {
            hanyaFinal = Boolean(e.target.checked);
            await muatDataBatchSiswa();
          }
        }),
        buatElemen('span', { textContent: 'Hanya sertakan nilai berstatus Final' })
      ]),
      buatElemen('label', { className: 'item-centang' }, [
        buatElemen('input', {
          type: 'checkbox',
          checked: pref.nomorHalaman !== false,
          onChange: (e) => {
            pref.nomorHalaman = Boolean(e.target.checked);
            simpanPreferensiPengguna(pref);
            segarkanPratinjauSiswa();
          }
        }),
        buatElemen('span', { textContent: 'Sertakan nomor halaman di kaki kertas' })
      ]),
      buatElemen('label', { className: 'item-centang' }, [
        buatElemen('input', {
          type: 'checkbox',
          checked: Boolean(pref.tampilLogo),
          disabled: !punyaLogoSekolah,
          onChange: (e) => {
            pref.tampilLogo = Boolean(e.target.checked);
            simpanPreferensiPengguna(pref);
            segarkanPratinjauSiswa();
          }
        }),
        buatElemen('span', {
          textContent: punyaLogoSekolah ? 'Tampilkan logo sekolah pada kop' : 'Tampilkan logo (belum diunggah)'
        })
      ]),
      buatElemen('label', { className: 'item-centang' }, [
        buatElemen('input', {
          type: 'checkbox',
          checked: Boolean(pref.tampilAlamat),
          disabled: !punyaAlamatSekolah,
          onChange: (e) => {
            pref.tampilAlamat = Boolean(e.target.checked);
            simpanPreferensiPengguna(pref);
            segarkanPratinjauSiswa();
          }
        }),
        buatElemen('span', {
          textContent: punyaAlamatSekolah ? 'Tampilkan alamat sekolah di bawah kop' : 'Tampilkan alamat (belum diisi)'
        })
      ]),
      adaBelumFinal
        ? buatElemen('label', { className: 'item-centang' }, [
            buatElemen('input', {
              type: 'checkbox',
              checked: bolehMatikan ? Boolean(pref.tandaBelumFinal) : true,
              disabled: !bolehMatikan,
              onChange: (e) => {
                pref.tandaBelumFinal = Boolean(e.target.checked);
                simpanPreferensiPengguna(pref);
                segarkanPratinjauSiswa();
              }
            }),
            buatElemen('span', {
              textContent: bolehMatikan
                ? 'Tanda kecil "BELUM FINAL" di sudut halaman'
                : 'Tanda "BELUM FINAL" (otomatis untuk Wali Kelas)'
            })
          ])
        : null
    ]);

    const tombolUnduh = buatElemen('div', { className: 'grup-tombol-unduh-laporan' }, [
      buatElemen('button', {
        type: 'button',
        className: 'tombol tombol-utama',
        onClick: () => jalankanUnduhSiswa('pdf')
      }, [
        ikonLucide('file-text'),
        buatElemen('span', { textContent: 'Unduh PDF (1 Siswa = 1 Hal)' })
      ]),
      buatElemen('button', {
        type: 'button',
        className: 'tombol tombol-sekunder',
        onClick: () => jalankanUnduhSiswa('xlsx')
      }, [
        ikonLucide('file-spreadsheet'),
        buatElemen('span', { textContent: 'Unduh Excel (1 Siswa = 1 Sheet)' })
      ])
    ]);

    wadahPanelOpsi.appendChild(
      buatElemen('aside', { className: 'kartu panel-opsi-laporan' }, [
        buatElemen('h2', { className: 'judul-kartu', style: 'margin-bottom:12px;', textContent: 'Laporan Hasil Siswa' }),
        kontrolKeg,
        blokCakupan,
        kontrolKertas,
        opsiCentang,
        tombolUnduh
      ])
    );
    segarkanIkon(wadahPanelOpsi);
  }

  async function muatKonteksSiswa(pertamaKali, resetOpsiKegiatan = false) {
    bersihkan(wadahPesan);
    if (pertamaKali) {
      bersihkan(wadahIsi);
      wadahIsi.appendChild(
        buatElemen('div', { className: 'muat-awal', style: 'min-height:220px;' }, [
          buatElemen('div', { className: 'pemutar', 'aria-hidden': 'true' }),
          buatElemen('p', { textContent: 'Memuat data Laporan Hasil per Siswa...' })
        ])
      );
    }

    try {
      const hasilKonteks = await panggilApi(
        'ambilKonteksLaporanSiswa',
        { id_kegiatan: idKegiatanTerpilih || '' },
        ambilToken()
      );
      if (!wadah.isConnected) return;
      konteks = hasilKonteks;

      if (pertamaKali) {
        pref = muatPreferensiPengguna(konteks.pengaturan_laporan);
      }

      if (konteks.kegiatan_terpilih) {
        idKegiatanTerpilih = konteks.kegiatan_terpilih.id_kegiatan;
        if (pertamaKali || resetOpsiKegiatan) {
          tampilkanPeringkat = Boolean(konteks.kegiatan_terpilih.tampil_peringkat_siswa);
          tampilkanPembanding = Boolean(konteks.kegiatan_terpilih.tampil_pembanding_siswa);
        }
      } else {
        bersihkan(wadahIsi);
        wadahIsi.appendChild(
          buatKotakPesan('info', 'Belum ada kegiatan penilaian yang tersedia untuk Laporan Hasil Siswa.')
        );
        segarkanIkon(wadahIsi);
        return;
      }

      const daftarKelas = konteks.kelas || [];
      if (daftarKelas.length === 0) {
        bersihkan(wadahIsi);
        wadahIsi.appendChild(
          buatKotakPesan(
            'info',
            konteks.mode_akses === 'wali_kelas'
              ? 'Anda tidak tercatat sebagai wali kelas pada kegiatan terpilih.'
              : 'Belum ada kelas peserta pada kegiatan terpilih.'
          )
        );
        segarkanIkon(wadahIsi);
        return;
      }

      if (!idKelasFilter || !daftarKelas.some((k) => k.id_kelas === idKelasFilter)) {
        idKelasFilter = daftarKelas[0].id_kelas;
      }
      const listSw = (konteks.siswa_per_kelas && konteks.siswa_per_kelas[idKelasFilter]) || [];
      if (!idSiswaTunggal || !listSw.some((s) => s.id_siswa === idSiswaTunggal)) {
        idSiswaTunggal = listSw[0] ? listSw[0].id_siswa : '';
      }
      const tingkatList = konteks.tingkat_tersedia || [];
      if (!tingkatTerpilih || !tingkatList.includes(tingkatTerpilih)) {
        tingkatTerpilih = tingkatList[0] || '';
      }

      bersihkan(wadahIsi);
      wadahPanelOpsi = buatElemen('div', { className: 'kolom-kontrol-laporan' });
      wadahStatusPeringatan = buatElemen('div', { style: 'margin-bottom:12px;' });
      wadahPratinjau = buatElemen('div', { className: 'wadah-pratinjau-laporan' });

      const kolomKanan = buatElemen('div', { className: 'kolom-pratinjau-laporan' }, [
        wadahStatusPeringatan,
        wadahPratinjau
      ]);

      wadahIsi.appendChild(wadahPanelOpsi);
      wadahIsi.appendChild(kolomKanan);

      renderPanelOpsiSiswa();
      await muatDataBatchSiswa();
    } catch (err) {
      if (!wadah.isConnected) return;
      bersihkan(wadahIsi);
      wadahPesan.appendChild(
        buatKotakPesan('bahaya', err.message || 'Anda tidak memiliki hak akses untuk Laporan Hasil per Siswa.')
      );
      wadahIsi.appendChild(
        buatElemen('div', { style: 'margin-top:12px;' }, [
          buatElemen('button', {
            type: 'button',
            className: 'tombol tombol-sekunder',
            onClick: () => navigasiKe('#beranda')
          }, [ikonLucide('arrow-left'), buatElemen('span', { textContent: 'Kembali ke Beranda' })])
        ])
      );
      segarkanIkon(wadah);
    }
  }

  muatKonteksSiswa(true, true);
}

/* ============================================================================
   4. HALAMAN UTAMA & DIALOG MODAL EXPORT
   ============================================================================ */

/**
 * Merender halaman utama Unduh Laporan Resmi:
 * - #laporan / #laporan/kelas / #laporan/paralel / #laporan/rekap
 * - #laporan/grafik (Tahap 5B Bagian 1)
 * - #laporan/siswa (Tahap 5B Bagian 2)
 */
export function renderHalamanLaporan(wadah, parameter) {
  bersihkan(wadah);

  const sub = String(parameter || '').split('/')[0].toLowerCase();
  const adalahPengelola = punyaPeran('standar_penilaian');
  const tabAktif = sub === 'grafik'
    ? 'grafik'
    : (sub === 'siswa' ? 'siswa' : 'lembar');
  const jenisAwal = ['kelas', 'paralel', 'rekap'].includes(sub) ? sub : 'kelas';

  const targetPemantauan = tabAktif === 'grafik'
    ? '#pemantauan/grafik'
    : (tabAktif === 'siswa' ? '#pemantauan/kelas' : `#pemantauan/${jenisAwal}`);

  wadah.appendChild(
    buatElemen('header', { className: 'kepala-halaman' }, [
      buatElemen('div', {}, [
        buatElemen('h1', { className: 'judul-halaman', textContent: 'Unduh Laporan Resmi' }),
        buatElemen('p', {
          className: 'teks-pengantar',
          textContent: 'Pratinjau tata letak cetak dan unduh PDF maupun Excel siap cetak sesuai format resmi sekolah.'
        })
      ]),
      buatElemen('button', {
        type: 'button',
        className: 'tombol tombol-sekunder',
        onClick: () => navigasiKe(targetPemantauan)
      }, [
        ikonLucide('table-2'),
        buatElemen('span', { textContent: 'Lihat Pemantauan Web' })
      ])
    ])
  );

  // Bilah tab tersegmentasi: Lembar & Rekap | Grafik Rekapitulasi | Laporan Hasil per Siswa
  const daftarTab = [
    { id: 'lembar', hash: '#laporan/kelas', label: 'Lembar & Rekap', ikon: 'printer' },
    ...(adalahPengelola
      ? [{ id: 'grafik', hash: '#laporan/grafik', label: 'Grafik Rekapitulasi', ikon: 'bar-chart-3' }]
      : []),
    { id: 'siswa', hash: '#laporan/siswa', label: 'Laporan Hasil per Siswa', ikon: 'user-check' }
  ];

  wadah.appendChild(
    buatElemen(
      'nav',
      { className: 'bilah-subtab-pemantauan bilah-tab-laporan', 'aria-label': 'Kategori unduhan laporan resmi' },
      daftarTab.map((tb) =>
        buatElemen(
          'button',
          {
            type: 'button',
            className: `tombol-subtab-pemantauan${tabAktif === tb.id ? ' aktif' : ''}`,
            onClick: () => navigasiKe(tb.hash)
          },
          [ikonLucide(tb.ikon), buatElemen('span', { textContent: tb.label })]
        )
      )
    )
  );

  const wadahKerja = buatElemen('div');
  wadah.appendChild(wadahKerja);
  segarkanIkon(wadah);

  if (tabAktif === 'grafik') {
    bangunRuangKerjaGrafik(wadahKerja);
  } else if (tabAktif === 'siswa') {
    bangunRuangKerjaLaporanSiswa(wadahKerja);
  } else {
    bangunRuangKerjaLaporan(wadahKerja, { jenisLaporan: jenisAwal });
  }
}

/**
 * Membuka dialog modal pratinjau & unduh laporan langsung dari halaman Pemantauan Nilai.
 * @param {{idKegiatan?: string, jenisLaporan?: string, idKelas?: string, tingkat?: string, hanyaFinal?: boolean}} opsiAwal
 */
export function bukaDialogUnduhLaporan(opsiAwal = {}) {
  const wadahDialog = buatElemen('div', { className: 'wadah-dialog-laporan' });
  tampilkanModal({
    judul: 'Pratinjau & Unduh Laporan Resmi',
    isi: wadahDialog,
    lebar: true
  });
  bangunRuangKerjaLaporan(wadahDialog, opsiAwal);
}

/**
 * Membuka dialog modal pratinjau & unduh Grafik Rekapitulasi (Gambar & Excel Asli)
 * langsung dari #pemantauan/grafik bagi Admin & Standar Penilaian.
 * @param {{idKegiatan?: string, tingkat?: string, hanyaFinal?: boolean}} opsiAwal
 */
export function bukaDialogUnduhGrafik(opsiAwal = {}) {
  const wadahDialog = buatElemen('div', { className: 'wadah-dialog-laporan' });
  tampilkanModal({
    judul: 'Unduh Grafik Rekapitulasi',
    isi: wadahDialog,
    lebar: true
  });
  bangunRuangKerjaGrafik(wadahDialog, opsiAwal);
}
