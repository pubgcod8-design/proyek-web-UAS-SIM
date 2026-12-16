// 20 Data Riil Balita (lengkap BB/TB/LK/LL) dari Buku Register Posyandu
const dataAwalPosyandu = [
  { nama: "Bintang", bb: 5.4, tb: 61, lk: 39, ll: 13 },
  { nama: "Ester Waly", bb: 6.5, tb: 59, lk: 41, ll: 14 },
  { nama: "Perfira", bb: 6.3, tb: 59, lk: 41, ll: 14 },
  { nama: "Arabriel Alutero", bb: 6.5, tb: 61, lk: 40, ll: 14 },
  { nama: "Catarin Calista", bb: 6.5, tb: 61, lk: 42, ll: 14 },
  { nama: "Adriel B Kapressy", bb: 7.1, tb: 66, lk: 43, ll: 13 },
  { nama: "Yuslyn", bb: 6.9, tb: 70, lk: 45, ll: 13 },
  { nama: "Kaireyna", bb: 8.0, tb: 70, lk: 46, ll: 14 },
  { nama: "Casandra", bb: 8.7, tb: 71, lk: 46, ll: 15 },
  { nama: "Gloria", bb: 8.9, tb: 73, lk: 44, ll: 16 },
  { nama: "Auro Aneta Tulaek", bb: 9.0, tb: 69, lk: 46, ll: 14 },
  { nama: "Frans Leandro", bb: 9.0, tb: 78, lk: 44, ll: 15 },
  { nama: "Nataniel Alfaris", bb: 9.5, tb: 75, lk: 46, ll: 15 },
  { nama: "Elsadai", bb: 9.5, tb: 80, lk: 46, ll: 15 },
  { nama: "Muh Faiz", bb: 10.0, tb: 75, lk: 47, ll: 15 },
  { nama: "Justin Devano Esau", bb: 11.6, tb: 79, lk: 49, ll: 18 },
  { nama: "Muh Zul Zafran", bb: 12.0, tb: 85.5, lk: 49, ll: 15 },
  { nama: "Juan M Samasi", bb: 12.0, tb: 80, lk: 49, ll: 18 },
  { nama: "Roberth El", bb: 14.0, tb: 96.5, lk: 48, ll: 17 },
  { nama: "Ruth Maria H", bb: 19.0, tb: 106, lk: 52, ll: 18 }
];

const KUNCI_DATA = 'siposNokenDataV2';
const KRITERIA = ['bb', 'tb', 'lk', 'll'];

// Batas kewajaran ukuran balita (0-5 tahun). Nilai di luar rentang ini dianggap salah ketik.
const BATAS = {
  bb: { label: 'Berat badan (BB)',    satuan: 'kg', min: 1,  max: 30 },
  tb: { label: 'Tinggi badan (TB)',   satuan: 'cm', min: 30, max: 130 },
  lk: { label: 'Lingkar kepala (LK)', satuan: 'cm', min: 25, max: 60 },
  ll: { label: 'Lingkar lengan (LL)', satuan: 'cm', min: 5,  max: 30 }
};
const NAMA_MAKS = 60;
const MAKS_TAMPIL_DITOLAK = 20;

let dataBalita = muatData();
let halamanAktif = 1;
let chartInstance = null;
let idSedangDiedit = null; // id balita yang sedang diedit di form (null = mode tambah)
let idSorot = null;        // id baris yang disorot setelah disimpan
let urut = { kolom: 'peringkat', arah: 'asc' }; // urutan tampilan tabel (peringkat SAW tidak berubah)

const SEMUA = (sifat) => ({ bb: sifat, ll: sifat, tb: sifat, lk: sifat });
const SKENARIO = [
  { id: 'standar',  nama: 'Standar Gizi (35/30/20/15, semua Cost)',          bobot: { bb: 0.35, ll: 0.30, tb: 0.20, lk: 0.15 }, sifat: SEMUA('cost') },
  { id: 'bb',       nama: 'Prioritas Berat Badan (45/30/15/10, semua Cost)', bobot: { bb: 0.45, ll: 0.30, tb: 0.15, lk: 0.10 }, sifat: SEMUA('cost') },
  { id: 'seimbang', nama: 'Bobot Seimbang (25% semua, semua Cost)',          bobot: { bb: 0.25, ll: 0.25, tb: 0.25, lk: 0.25 }, sifat: SEMUA('cost') },
  { id: 'benefit',  nama: 'Semua Benefit (bobot standar)',                   bobot: { bb: 0.35, ll: 0.30, tb: 0.20, lk: 0.15 }, sifat: SEMUA('benefit') },
  { id: 'sekarang', nama: 'Pengaturan saat ini (slider dan sifat di atas)',  dinamis: true }
];

// Pengaturan bobot & sifat terakhir yang valid (dipakai bila slider sedang tidak berjumlah 100%)
let pengaturanTerakhir = {
  bobot: { bb: 0.35, ll: 0.30, tb: 0.20, lk: 0.15 },
  sifat: { bb: 'cost', ll: 'cost', tb: 'cost', lk: 'cost' }
};

/* ============================ UTILITAS ============================ */

function buatId() {
  return 'b' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

function dataAwalBaru() {
  return dataAwalPosyandu.map(d => ({ id: buatId(), ...d }));
}

// Data disimpan di LocalStorage; setiap balita diberi id agar bisa diedit/dihapus satu per satu
function muatData() {
  try {
    const tersimpan = JSON.parse(localStorage.getItem(KUNCI_DATA));
    if (Array.isArray(tersimpan)) {
      return tersimpan.map(d => ({ ...d, id: d.id || buatId() }));
    }
  } catch (e) { /* abaikan: pakai data awal */ }
  return dataAwalBaru();
}

function simpanData() {
  try {
    localStorage.setItem(KUNCI_DATA, JSON.stringify(dataBalita));
  } catch (e) { /* LocalStorage tidak tersedia (mode privat): data hanya bertahan selama halaman terbuka */ }
}

// Escape HTML agar nama dari CSV/form tidak dapat menyisipkan tag
function esc(teks) {
  return String(teks).replace(/[&<>"']/g, c => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));
}

function normalisasiNama(teks) {
  return String(teks == null ? '' : teks).replace(/\s+/g, ' ').trim();
}

function kunciNama(teks) {
  return normalisasiNama(teks).toLowerCase();
}

// Angka ketat: menerima "5.4" dan "5,4" (desimal koma ala Excel Indonesia), menolak "5 kg", "abc", "1e3"
function parseAngka(teks) {
  const s = String(teks).trim().replace(',', '.');
  if (!/^[-+]?(\d+\.?\d*|\.\d+)$/.test(s)) return NaN;
  return Number(s);
}

/* ============================ VALIDASI ============================ */

// mentah: { nama, bb, tb, lk, ll } berupa teks. namaTerpakai: Set kunci nama yang sudah ada.
// Mengembalikan { galat: [pesan...], data: {nama, bb, tb, lk, ll} } (data hanya lengkap jika galat kosong)
function validasiBalita(mentah, namaTerpakai) {
  const galat = [];
  const nama = normalisasiNama(mentah.nama);
  const data = { nama };

  if (!nama) {
    galat.push('Nama kosong.');
  } else if (nama.length > NAMA_MAKS) {
    galat.push(`Nama terlalu panjang (maksimal ${NAMA_MAKS} karakter).`);
  } else if (namaTerpakai.has(kunciNama(nama))) {
    galat.push(`Nama "${nama}" sudah ada. Jika ini anak yang berbeda, beri pembeda pada nama (misalnya inisial orang tua).`);
  }

  KRITERIA.forEach(k => {
    const b = BATAS[k];
    const teks = String(mentah[k] == null ? '' : mentah[k]).trim();
    if (teks === '') {
      galat.push(`${b.label} kosong.`);
      return;
    }
    const angka = parseAngka(teks);
    if (Number.isNaN(angka)) {
      galat.push(`${b.label} "${teks}" bukan angka yang valid.`);
    } else if (angka <= 0) {
      galat.push(`${b.label} tidak boleh nol atau negatif.`);
    } else if (angka < b.min || angka > b.max) {
      galat.push(`${b.label} ${angka} ${b.satuan} tidak masuk akal (rentang wajar balita ${b.min}-${b.max} ${b.satuan}).`);
    } else {
      data[k] = angka;
    }
  });

  return { galat, data };
}

/* ======================= FORM TAMBAH / EDIT ======================= */

const formBalita = document.getElementById('formBalita');
const kotakGalatForm = document.getElementById('pesanForm');

function tampilGalatForm(daftar) {
  kotakGalatForm.innerHTML =
    `<strong>Data belum disimpan:</strong><ul>${daftar.map(g => `<li>${esc(g)}</li>`).join('')}</ul>`;
  kotakGalatForm.hidden = false;
}

function bersihkanGalatForm() {
  kotakGalatForm.hidden = true;
  kotakGalatForm.innerHTML = '';
}

function keluarModeEdit() {
  idSedangDiedit = null;
  formBalita.reset();
  bersihkanGalatForm();
  document.getElementById('panelForm').classList.remove('mode-edit');
  document.getElementById('judulForm').textContent = 'Tambah Data Penimbangan Balita';
  document.getElementById('btnSimpan').textContent = '+ Simpan & Perbarui Peringkat';
  document.getElementById('btnBatalEdit').hidden = true;
}

function mulaiEdit(id) {
  const item = dataBalita.find(d => d.id === id);
  if (!item) return;
  idSedangDiedit = id;
  document.getElementById('nama').value = item.nama;
  KRITERIA.forEach(k => { document.getElementById(k).value = item[k]; });
  bersihkanGalatForm();
  document.getElementById('panelForm').classList.add('mode-edit');
  document.getElementById('judulForm').textContent = `Edit Data Balita: ${item.nama}`;
  document.getElementById('btnSimpan').textContent = 'Simpan Perubahan';
  document.getElementById('btnBatalEdit').hidden = false;
  document.getElementById('panelForm').scrollIntoView({ behavior: 'smooth', block: 'center' });
  document.getElementById('nama').focus({ preventScroll: true });
}

function hapusBalita(id) {
  const item = dataBalita.find(d => d.id === id);
  if (!item) return;
  if (!confirm(`Hapus data "${item.nama}"?\n\nTindakan ini tidak bisa dibatalkan.`)) return;
  dataBalita = dataBalita.filter(d => d.id !== id);
  if (idSedangDiedit === id) keluarModeEdit();
  simpanData();
  hitungSAW();
}

formBalita.addEventListener('submit', function(e) {
  e.preventDefault();
  const mentah = {
    nama: document.getElementById('nama').value,
    bb: document.getElementById('bb').value,
    tb: document.getElementById('tb').value,
    lk: document.getElementById('lk').value,
    ll: document.getElementById('ll').value
  };

  // Nama sendiri tidak dihitung kembar saat mengedit
  const namaTerpakai = new Set(
    dataBalita.filter(d => d.id !== idSedangDiedit).map(d => kunciNama(d.nama))
  );
  const { galat, data } = validasiBalita(mentah, namaTerpakai);
  if (galat.length > 0) {
    tampilGalatForm(galat);
    return;
  }

  const item = idSedangDiedit ? dataBalita.find(d => d.id === idSedangDiedit) : null;
  if (item) {
    Object.assign(item, data);
    idSorot = item.id;
  } else {
    idSorot = buatId();
    dataBalita.push({ id: idSorot, ...data });
  }

  simpanData();
  keluarModeEdit();
  hitungSAW();
  document.getElementById('hasil-ranking').scrollIntoView({ behavior: 'smooth' });
});

document.getElementById('btnBatalEdit').addEventListener('click', keluarModeEdit);

// Tombol Edit / Hapus pada baris tabel (event delegation)
document.getElementById('tabelHasil').addEventListener('click', function(e) {
  const tombol = e.target.closest('button[data-aksi]');
  if (!tombol) return;
  if (tombol.dataset.aksi === 'rincian') bukaRincian(tombol.dataset.id);
  if (tombol.dataset.aksi === 'edit') mulaiEdit(tombol.dataset.id);
  if (tombol.dataset.aksi === 'hapus') hapusBalita(tombol.dataset.id);
});

/* ============================== IMPOR CSV ============================== */

const kotakHasilImpor = document.getElementById('hasilImpor');

function tampilHasilImpor(jenis, judul, daftar, catatan) {
  let html = `<strong>${esc(judul)}</strong>`;
  if (daftar && daftar.length > 0) {
    html += `<ul>${daftar.map(t => `<li>${esc(t)}</li>`).join('')}</ul>`;
  }
  if (catatan) html += `<p>${esc(catatan)}</p>`;
  kotakHasilImpor.className = 'pesan pesan-' + jenis;
  kotakHasilImpor.innerHTML = html;
  kotakHasilImpor.hidden = false;
}

function prosesImpor(hasil) {
  const kolomWajib = ['nama', 'bb', 'tb', 'lk', 'll'];
  const kolomFile = (hasil.meta && hasil.meta.fields) || [];
  const hilang = kolomWajib.filter(k => !kolomFile.includes(k));
  if (hilang.length > 0) {
    tampilHasilImpor('galat', 'Impor dibatalkan: kolom wajib tidak ditemukan.', [
      `Kolom yang belum ada: ${hilang.join(', ')}.`,
      'Baris pertama file harus berisi: nama,bb,tb,lk,ll'
    ]);
    return;
  }

  const namaTerpakai = new Set(dataBalita.map(d => kunciNama(d.nama)));
  const ditolak = [];
  let diterima = 0;
  let jumlahBarisData = 0;

  hasil.data.forEach((baris, i) => {
    const kosong = kolomWajib.every(k => String(baris[k] == null ? '' : baris[k]).trim() === '');
    if (kosong) return; // lewati baris kosong (nomor baris tetap sama dengan di file)
    jumlahBarisData++;

    const { galat, data } = validasiBalita(baris, namaTerpakai);
    if (galat.length > 0) {
      // i + 2: baris 1 adalah header, jadi nomornya sama dengan nomor baris di Excel/Sheets
      ditolak.push({ nomor: i + 2, nama: normalisasiNama(baris.nama), galat });
      return;
    }
    dataBalita.push({ id: buatId(), ...data });
    namaTerpakai.add(kunciNama(data.nama));
    diterima++;
  });

  if (diterima > 0) {
    simpanData();
    halamanAktif = 1;
    hitungSAW();
  }

  if (jumlahBarisData === 0) {
    tampilHasilImpor('galat', 'File tidak berisi baris data.');
    return;
  }

  const ringkasan = `Impor selesai: ${diterima} data masuk, ${ditolak.length} baris ditolak (dari ${jumlahBarisData} baris data).`;
  const jenis = ditolak.length === 0 ? 'sukses' : (diterima === 0 ? 'galat' : 'peringatan');
  const rincian = ditolak.slice(0, MAKS_TAMPIL_DITOLAK).map(t =>
    `Baris ${t.nomor}${t.nama ? ` (${t.nama})` : ''}: ${t.galat.join(' ')}`
  );
  const catatan = ditolak.length > MAKS_TAMPIL_DITOLAK
    ? `...dan ${ditolak.length - MAKS_TAMPIL_DITOLAK} baris lain yang juga ditolak. Perbaiki file lalu impor ulang.`
    : (ditolak.length > 0 ? 'Perbaiki baris di atas pada file CSV lalu impor ulang; baris yang sudah masuk tidak akan terduplikasi.' : '');
  tampilHasilImpor(jenis, ringkasan, rincian, catatan);
}

document.getElementById('fileCsv').addEventListener('change', function(e) {
  const input = e.target;
  const file = input.files[0];
  if (!file) return;
  if (typeof Papa === 'undefined') {
    alert('Library PapaParse belum termuat. Tambahkan file lib/papaparse.min.js atau sambungkan ke internet satu kali.');
    input.value = '';
    return;
  }
  Papa.parse(file, {
    header: true,
    skipEmptyLines: false, // baris kosong dilewati manual agar nomor baris sama dengan di file
    transformHeader: h => h.replace(/^\uFEFF/, '').trim().toLowerCase(),
    complete: function(hasil) {
      prosesImpor(hasil);
      input.value = ''; // supaya file yang sama bisa dipilih lagi setelah diperbaiki
    },
    error: function() {
      tampilHasilImpor('galat', 'File CSV tidak dapat dibaca.');
      input.value = '';
    }
  });
});

/* ======================== UNDUH / EKSPOR CSV ======================== */

// Sel CSV: beri tanda kutip bila ada koma, tanda kutip, atau baris baru
function csvSel(nilai, amanRumus) {
  let s = String(nilai == null ? '' : nilai);
  // Cegah teks yang diawali = + - @ dibaca sebagai rumus oleh Excel
  if (amanRumus && /^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return /[",\r\n;]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}

function buatCSV(baris, amanRumus) {
  return baris.map(b => b.map(sel => csvSel(sel, amanRumus)).join(',')).join('\r\n');
}

function unduhTeks(namaFile, isi, jenis, denganBom) {
  // BOM (\uFEFF) agar Excel membaca CSV UTF-8 dengan benar
  const blob = new Blob([(denganBom === false ? '' : '\uFEFF') + isi], { type: jenis || 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = namaFile;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function tanggalHariIni() {
  const t = new Date();
  const dua = n => String(n).padStart(2, '0');
  return `${t.getFullYear()}-${dua(t.getMonth() + 1)}-${dua(t.getDate())}`;
}

// Unduh dataset mentah (bisa diimpor kembali)
function unduhCSV() {
  const baris = [['nama', 'bb', 'tb', 'lk', 'll']].concat(
    dataBalita.map(d => [d.nama, d.bb, d.tb, d.lk, d.ll])
  );
  unduhTeks('dataset_posyandu_riil.csv', buatCSV(baris, false));
}

// Unduh hasil peringkat SAW sesuai bobot & sifat yang sedang dipakai
function unduhPeringkat() {
  if (dataBalita.length === 0) {
    alert('Belum ada data balita untuk diekspor.');
    return;
  }
  const { bobot, sifat } = ambilPengaturan();
  const hasil = hitungSkorSAW(dataBalita, bobot, sifat);

  const baris = [['Peringkat', 'Nama Balita', 'BB (kg)', 'TB (cm)', 'LK (cm)', 'LL (cm)', 'Skor SAW', 'Status Prioritas']];
  hasil.forEach(h => {
    baris.push([h.peringkat, h.nama, h.bb, h.tb, h.lk, h.ll, h.skor, labelStatus(h.peringkat).teks]);
  });

  // Pengaturan perhitungan disertakan agar hasil bisa dipertanggungjawabkan di musyawarah/laporan
  baris.push([]);
  baris.push(['Pengaturan perhitungan']);
  baris.push(['Kriteria', 'Bobot (%)', 'Sifat']);
  [['bb', 'Berat Badan (BB)'], ['ll', 'Lingkar Lengan (LL)'], ['tb', 'Tinggi Badan (TB)'], ['lk', 'Lingkar Kepala (LK)']]
    .forEach(([k, label]) => {
      baris.push([label, Math.round(bobot[k] * 100), sifat[k] === 'benefit' ? 'Benefit' : 'Cost']);
    });
  baris.push(['Jumlah balita', hasil.length]);
  baris.push(['Tanggal ekspor', tanggalHariIni()]);

  unduhTeks(`peringkat_posyandu_${tanggalHariIni()}.csv`, buatCSV(baris, true));
}

function resetData() {
  if (!confirm(`Kembalikan ke ${dataAwalPosyandu.length} data awal?\n\nSemua penambahan, perubahan, dan penghapusan data akan hilang.`)) return;
  try { localStorage.removeItem(KUNCI_DATA); } catch (e) { /* abaikan */ }
  dataBalita = dataAwalBaru();
  halamanAktif = 1;
  keluarModeEdit();
  kotakHasilImpor.hidden = true;
  hitungSAW();
}

/* ========================= PENGATURAN BOBOT ========================= */

// Pengaturan Bobot Real-Time
function cekBobot() {
  const bb = parseInt(document.getElementById('w_bb').value);
  const ll = parseInt(document.getElementById('w_ll').value);
  const tb = parseInt(document.getElementById('w_tb').value);
  const lk = parseInt(document.getElementById('w_lk').value);

  document.getElementById('val_bb').textContent = bb + '%';
  document.getElementById('val_ll').textContent = ll + '%';
  document.getElementById('val_tb').textContent = tb + '%';
  document.getElementById('val_lk').textContent = lk + '%';

  const total = bb + ll + tb + lk;
  const badge = document.getElementById('badgeTotal');
  const btn = document.getElementById('btnHitung');

  badge.textContent = `Total Bobot: ${total}%`;
  if (total === 100) {
    badge.className = 'total-pill valid';
    btn.disabled = false;
  } else {
    badge.className = 'total-pill invalid';
    btn.disabled = true;
  }
}

function setBobot(bb, ll, tb, lk) {
  document.getElementById('w_bb').value = bb;
  document.getElementById('w_ll').value = ll;
  document.getElementById('w_tb').value = tb;
  document.getElementById('w_lk').value = lk;
  cekBobot();
}

function terapkanDanGulir() {
  halamanAktif = 1;
  hitungSAW();
  document.getElementById('hasil-ranking').scrollIntoView({ behavior: 'smooth' });
}

function gantiHalaman(hal) {
  halamanAktif = hal;
  hitungSAW();
}

// Ambil sifat kriteria (cost / benefit) dari pilihan di halaman bobot
function ambilSifat() {
  return {
    bb: document.getElementById('s_bb').value,
    ll: document.getElementById('s_ll').value,
    tb: document.getElementById('s_tb').value,
    lk: document.getElementById('s_lk').value
  };
}

// Bobot (pecahan) dan sifat yang dipakai untuk perhitungan.
// Jika total slider tidak 100%, dipakai pengaturan valid terakhir agar tabel tetap konsisten.
function ambilPengaturan() {
  const w = {
    bb: parseInt(document.getElementById('w_bb').value),
    ll: parseInt(document.getElementById('w_ll').value),
    tb: parseInt(document.getElementById('w_tb').value),
    lk: parseInt(document.getElementById('w_lk').value)
  };
  if (w.bb + w.ll + w.tb + w.lk === 100) {
    pengaturanTerakhir = {
      bobot: { bb: w.bb / 100, ll: w.ll / 100, tb: w.tb / 100, lk: w.lk / 100 },
      sifat: ambilSifat()
    };
  }
  return pengaturanTerakhir;
}

function resetSifat() {
  ['bb', 'll', 'tb', 'lk'].forEach(k => { document.getElementById('s_' + k).value = 'cost'; });
  halamanAktif = 1;
  hitungSAW();
}

// Inti perhitungan SAW. Cost: min/nilai. Benefit: nilai/max.
function hitungSkorSAW(data, bobot, sifat) {
  const kriteria = ['bb', 'tb', 'lk', 'll'];
  const ekstrem = {};
  kriteria.forEach(k => {
    const nilai = data.map(d => d[k]).filter(v => v > 0); // abaikan nilai kosong/nol
    ekstrem[k] = nilai.length === 0 ? 0 : (sifat[k] === 'benefit' ? Math.max(...nilai) : Math.min(...nilai));
  });

  const hasil = data.map(d => {
    let skor = 0;
    const rincian = {};
    kriteria.forEach(k => {
      let r = 0;
      if (sifat[k] === 'benefit') {
        r = ekstrem[k] > 0 ? d[k] / ekstrem[k] : 0;
      } else {
        r = d[k] > 0 ? ekstrem[k] / d[k] : 0;
      }
      skor += r * bobot[k];
      rincian[k] = { nilai: d[k], sifat: sifat[k], acuan: ekstrem[k], r, bobot: bobot[k], kontribusi: r * bobot[k] };
    });
    return { ...d, skorAngka: skor, skor: skor.toFixed(4), rincian };
  });

  hasil.sort((a, b) => b.skorAngka - a.skorAngka);
  hasil.forEach((item, i) => { item.peringkat = i + 1; });
  return hasil;
}

// Label status berdasarkan peringkat. Skor SAW bersifat relatif (membandingkan antar balita),
// jadi "Prioritas Rendah" berarti urutannya di bawah, bukan berarti anak pasti bergizi baik.
function labelStatus(peringkat) {
  if (peringkat <= 3) return { teks: 'Prioritas Utama (PMT)', kelas: 'status-tinggi', kode: 'utama' };
  if (peringkat <= 8) return { teks: 'Perlu Pantauan', kelas: 'status-sedang', kode: 'pantauan' };
  return { teks: 'Prioritas Rendah', kelas: 'status-rendah', kode: 'rendah' };
}

/* ========================= TABEL & GRAFIK ========================= */

// Mesin Perhitungan SAW (sifat Cost/Benefit dapat diatur) + DataTables Pagination
function hitungSAW() {
  const { bobot, sifat } = ambilPengaturan();
  const hasil = hitungSkorSAW(dataBalita, bobot, sifat);

  // Update Statistik Hero
  document.getElementById('statTotalBalita').textContent = hasil.length;
  document.getElementById('statPrioritas1').textContent = hasil.length > 0 ? hasil[0].nama : '-';

  const perHalaman = parseInt(document.getElementById('jumlahBaris').value);

  // Setelah tambah/edit: kosongkan pencarian dan filter agar barisnya pasti terlihat
  if (idSorot) {
    document.getElementById('cariNama').value = '';
    document.getElementById('filterStatus').value = '';
  }

  // Filter pencarian + status, lalu urutkan sesuai kolom yang dipilih
  const query = document.getElementById('cariNama').value.toLowerCase();
  const statusDipilih = document.getElementById('filterStatus').value;
  const filtered = hasil
    .filter(item => item.nama.toLowerCase().includes(query))
    .filter(item => !statusDipilih || labelStatus(item.peringkat).kode === statusDipilih)
    .sort(bandingkanBaris);

  if (idSorot) {
    const posisi = filtered.findIndex(h => h.id === idSorot);
    if (posisi >= 0) halamanAktif = Math.floor(posisi / perHalaman) + 1;
  }
  perbaruiHeaderUrut();

  const totalData = filtered.length;
  const totalHalaman = Math.max(1, Math.ceil(totalData / perHalaman));
  if (halamanAktif > totalHalaman) halamanAktif = totalHalaman;

  const mulai = (halamanAktif - 1) * perHalaman;
  const akhir = Math.min(mulai + perHalaman, totalData);
  const dataTampil = filtered.slice(mulai, akhir);

  const tbody = document.getElementById('tabelHasil');
  if (dataTampil.length === 0) {
    const pesan = hasil.length === 0
      ? 'Belum ada data balita. Tambahkan lewat formulir atau impor file CSV.'
      : 'Tidak ada balita yang cocok dengan pencarian atau filter.';
    tbody.innerHTML = `<tr><td colspan="9" class="baris-kosong">${pesan}</td></tr>`;
  } else {
    tbody.innerHTML = dataTampil.map(item => {
      const status = labelStatus(item.peringkat);
      const nama = esc(item.nama);
      return `
      <tr${item.id === idSorot ? ' class="baris-sorot"' : ''}>
        <td><strong>#${item.peringkat}</strong></td>
        <td><strong>${nama}</strong></td>
        <td>${item.bb}</td>
        <td>${item.tb}</td>
        <td>${item.lk}</td>
        <td>${item.ll}</td>
        <td><strong>${item.skor}</strong></td>
        <td><span class="status-pill ${status.kelas}">${status.teks}</span></td>
        <td class="kolom-aksi">
          <div class="aksi-grup">
            <button type="button" class="aksi-btn aksi-rincian" data-aksi="rincian" data-id="${esc(item.id)}" aria-label="Rincian skor ${nama}">Rincian</button>
            <button type="button" class="aksi-btn" data-aksi="edit" data-id="${esc(item.id)}" aria-label="Edit data ${nama}">Edit</button>
            <button type="button" class="aksi-btn aksi-hapus" data-aksi="hapus" data-id="${esc(item.id)}" aria-label="Hapus data ${nama}">Hapus</button>
          </div>
        </td>
      </tr>
    `;
    }).join('');
  }
  idSorot = null;

  document.getElementById('infoEntri').textContent = totalData === 0
    ? 'Showing 0 to 0 of 0 entries'
    : `Showing ${mulai + 1} to ${akhir} of ${totalData} entries`;

  // Tombol Halaman
  const pagContainer = document.getElementById('paginationBtns');
  let pagHtml = '';
  for (let i = 1; i <= totalHalaman; i++) {
    pagHtml += `<button class="page-btn ${i === halamanAktif ? 'active' : ''}" onclick="gantiHalaman(${i})">${i}</button>`;
  }
  pagContainer.innerHTML = pagHtml;

  hitungBanding();

  // Grafik Batang Top 10 (dilewati bila Chart.js belum termuat atau data kosong)
  const pesanGrafik = document.getElementById('pesanGrafik');
  const kanvas = document.getElementById('grafikRanking');
  if (chartInstance) { chartInstance.destroy(); chartInstance = null; }
  if (typeof Chart === 'undefined') {
    pesanGrafik.textContent = 'Grafik belum dapat ditampilkan karena library Chart.js belum termuat (butuh file lib/chart.umd.js atau koneksi internet). Tabel peringkat tetap berfungsi.';
    pesanGrafik.hidden = false;
    kanvas.style.display = 'none';
    return;
  }
  if (hasil.length === 0) {
    pesanGrafik.textContent = 'Belum ada data untuk ditampilkan pada grafik.';
    pesanGrafik.hidden = false;
    kanvas.style.display = 'none';
    return;
  }
  pesanGrafik.hidden = true;
  kanvas.style.display = '';
  const top10 = hasil.slice(0, 10);
  chartInstance = new Chart(kanvas.getContext('2d'), {
    type: 'bar',
    data: {
      labels: top10.map(h => `#${h.peringkat} ${h.nama}`),
      datasets: [{
        label: 'Skor Kerentanan Gizi (SAW)',
        data: top10.map(h => h.skor),
        backgroundColor: top10.map((_, idx) => idx < 3 ? '#c0562b' : '#0d9488'),
        borderRadius: 6
      }]
    },
    options: {
      responsive: true,
      scales: { y: { beginAtZero: true, max: 1.05 } }
    }
  });
}

/* ====================== SORTIR & FILTER TABEL ====================== */

function nilaiUrut(item, kolom) {
  if (kolom === 'nama') return item.nama.toLowerCase();
  if (kolom === 'skor') return item.skorAngka;
  return item[kolom]; // peringkat, bb, tb, lk, ll
}

function bandingkanBaris(a, b) {
  const x = nilaiUrut(a, urut.kolom);
  const y = nilaiUrut(b, urut.kolom);
  const hasil = typeof x === 'string' ? x.localeCompare(y, 'id') : x - y;
  if (hasil === 0) return a.peringkat - b.peringkat; // seri: ikuti peringkat SAW
  return urut.arah === 'asc' ? hasil : -hasil;
}

function ubahUrutan(kolom) {
  if (urut.kolom === kolom) {
    urut.arah = urut.arah === 'asc' ? 'desc' : 'asc';
  } else {
    // Skor tertinggi = prioritas utama, jadi mulai dari terbesar
    urut = { kolom, arah: kolom === 'skor' ? 'desc' : 'asc' };
  }
  gantiHalaman(1);
}

function perbaruiHeaderUrut() {
  document.querySelectorAll('th[data-urut]').forEach(th => {
    const aktif = th.dataset.urut === urut.kolom;
    th.setAttribute('aria-sort', aktif ? (urut.arah === 'asc' ? 'ascending' : 'descending') : 'none');
    th.querySelector('.panah').textContent = aktif ? (urut.arah === 'asc' ? '▲' : '▼') : '↕';
  });
}

const kepalaTabel = document.querySelector('#tabelPeringkat thead');
kepalaTabel.addEventListener('click', e => {
  const th = e.target.closest('th[data-urut]');
  if (th) ubahUrutan(th.dataset.urut);
});
kepalaTabel.addEventListener('keydown', e => {
  if (e.key !== 'Enter' && e.key !== ' ') return;
  const th = e.target.closest('th[data-urut]');
  if (th) { e.preventDefault(); ubahUrutan(th.dataset.urut); }
});

document.getElementById('filterStatus').addEventListener('change', () => gantiHalaman(1));

/* ======================== RINCIAN SKOR BALITA ======================== */

const dialogRincian = document.getElementById('dialogRincian');
const NAMA_KRITERIA = [['bb', 'C1. Berat Badan (BB)', 'kg'], ['ll', 'C2. Lingkar Lengan (LL)', 'cm'], ['tb', 'C3. Tinggi Badan (TB)', 'cm'], ['lk', 'C4. Lingkar Kepala (LK)', 'cm']];
const f4 = (n) => n.toFixed(4);

function bukaRincian(id) {
  const { bobot, sifat } = ambilPengaturan();
  const item = hitungSkorSAW(dataBalita, bobot, sifat).find(h => h.id === id);
  if (!item) return;
  const status = labelStatus(item.peringkat);

  const baris = NAMA_KRITERIA.map(([k, label, satuan]) => {
    const r = item.rincian[k];
    const cost = r.sifat !== 'benefit';
    const rumus = cost ? `${r.acuan} / ${r.nilai}` : `${r.nilai} / ${r.acuan}`;
    return `<tr>
      <td>${label}</td>
      <td>${r.nilai} ${satuan}</td>
      <td>${cost ? 'Cost' : 'Benefit'}</td>
      <td>${cost ? 'min' : 'maks'} ${r.acuan} ${satuan}</td>
      <td>${rumus} = <strong>${f4(r.r)}</strong></td>
      <td>${Math.round(r.bobot * 100)}%</td>
      <td><strong>${f4(r.kontribusi)}</strong></td>
    </tr>`;
  }).join('');

  document.getElementById('isiRincian').innerHTML = `
    <h3>Rincian Skor: ${esc(item.nama)}</h3>
    <p class="muted-text">Peringkat <strong>#${item.peringkat}</strong> dari ${dataBalita.length} balita
      • Skor SAW <strong>${item.skor}</strong>
      • <span class="status-pill ${status.kelas}">${status.teks}</span></p>
    <div class="table-wrap">
      <table class="tabel-rincian">
        <thead><tr><th>Kriteria</th><th>Nilai balita</th><th>Sifat</th><th>Nilai acuan</th><th>Normalisasi (r)</th><th>Bobot</th><th>Kontribusi</th></tr></thead>
        <tbody>${baris}</tbody>
        <tfoot><tr><td colspan="5"><strong>Skor akhir = jumlah kontribusi</strong></td><td>100%</td><td><strong>${item.skor}</strong></td></tr></tfoot>
      </table>
    </div>
    <p class="muted-text">Rumus: <em>Cost</em> r = nilai minimum / nilai balita; <em>Benefit</em> r = nilai balita / nilai maksimum.
      Kontribusi = bobot × r. Nilai acuan diambil dari seluruh balita yang sedang terdata. Selisih 0,0001 pada jumlah dapat terjadi karena pembulatan.</p>`;
  if (typeof dialogRincian.showModal === 'function') dialogRincian.showModal();
  else dialogRincian.setAttribute('open', '');
}

document.getElementById('tutupRincian').addEventListener('click', () => dialogRincian.close());
dialogRincian.addEventListener('click', e => { if (e.target === dialogRincian) dialogRincian.close(); }); // klik di luar kartu

/* ====================== BANDINGKAN DUA SKENARIO ====================== */

const pilihA = document.getElementById('skenarioA');
const pilihB = document.getElementById('skenarioB');
[pilihA, pilihB].forEach(sel => {
  sel.innerHTML = SKENARIO.map(sk => `<option value="${sk.id}">${esc(sk.nama)}</option>`).join('');
  sel.addEventListener('change', hitungBanding);
});
pilihA.value = 'standar';
pilihB.value = 'benefit';

function ambilSkenario(id) {
  const sk = SKENARIO.find(x => x.id === id) || SKENARIO[0];
  if (sk.dinamis) {
    const { bobot, sifat } = ambilPengaturan();
    return { ...sk, bobot, sifat };
  }
  return sk;
}

function hitungBanding() {
  const tbody = document.getElementById('tabelBanding');
  const ringkas = document.getElementById('ringkasBanding');
  if (dataBalita.length === 0) {
    tbody.innerHTML = '<tr><td colspan="6" class="baris-kosong">Belum ada data balita.</td></tr>';
    ringkas.hidden = true;
    return;
  }
  const A = ambilSkenario(pilihA.value);
  const B = ambilSkenario(pilihB.value);
  const hasilA = hitungSkorSAW(dataBalita, A.bobot, A.sifat);
  const hasilB = hitungSkorSAW(dataBalita, B.bobot, B.sifat);
  const petaB = new Map(hasilB.map(h => [h.id, h]));

  let berubah = 0;
  tbody.innerHTML = hasilA.map(a => {
    const b = petaB.get(a.id);
    const selisih = a.peringkat - b.peringkat; // positif = naik pada skenario B
    if (selisih !== 0) berubah++;
    const ket = selisih === 0 ? '<span class="sama">sama</span>'
      : selisih > 0 ? `<span class="naik">▲ naik ${selisih}</span>`
      : `<span class="turun">▼ turun ${-selisih}</span>`;
    return `<tr>
      <td><strong>${esc(a.nama)}</strong></td>
      <td>#${a.peringkat}</td><td>${a.skor}</td>
      <td>#${b.peringkat}</td><td>${b.skor}</td>
      <td>${ket}</td>
    </tr>`;
  }).join('');

  const top3A = hasilA.slice(0, 3).map(h => h.id).sort().join();
  const top3B = hasilB.slice(0, 3).map(h => h.id).sort().join();
  const teksTop3 = top3A === top3B ? 'Tiga prioritas utama sama di kedua skenario.' : 'Tiga prioritas utama berbeda antar skenario.';
  ringkas.innerHTML = `<strong>${berubah} dari ${hasilA.length} balita</strong> berubah peringkat.
    Prioritas #1 pada A: <strong>${esc(hasilA[0].nama)}</strong>, pada B: <strong>${esc(hasilB[0].nama)}</strong>. ${teksTop3}`;
  ringkas.className = 'pesan ' + (berubah === 0 ? 'pesan-sukses' : 'pesan-peringatan');
  ringkas.hidden = false;
}

/* ===================== CADANGKAN / PULIHKAN JSON ===================== */

function unduhCadangan() {
  const { bobot, sifat } = ambilPengaturan();
  const isi = {
    aplikasi: 'SIPOS-NOKEN',
    versi: 1,
    tanggal: new Date().toISOString(),
    pengaturan: {
      bobot: { bb: Math.round(bobot.bb * 100), ll: Math.round(bobot.ll * 100), tb: Math.round(bobot.tb * 100), lk: Math.round(bobot.lk * 100) },
      sifat
    },
    data: dataBalita.map(d => ({ nama: d.nama, bb: d.bb, tb: d.tb, lk: d.lk, ll: d.ll }))
  };
  unduhTeks(`cadangan_sipos_noken_${tanggalHariIni()}.json`, JSON.stringify(isi, null, 2), 'application/json;charset=utf-8;', false);
}

function pulihkanCadangan(teks) {
  let isi;
  try { isi = JSON.parse(teks); } catch (e) {
    tampilHasilImpor('galat', 'Pemulihan dibatalkan: file bukan JSON yang valid.');
    return;
  }
  if (!isi || isi.aplikasi !== 'SIPOS-NOKEN' || !Array.isArray(isi.data)) {
    tampilHasilImpor('galat', 'Pemulihan dibatalkan: ini bukan file cadangan SIPOS-NOKEN.');
    return;
  }

  // Seluruh data divalidasi dulu; jika ada yang salah, tidak ada yang dipulihkan
  const namaTerpakai = new Set();
  const baru = [];
  const galatBaris = [];
  isi.data.forEach((baris, i) => {
    const { galat, data } = validasiBalita(baris || {}, namaTerpakai);
    if (galat.length > 0) {
      galatBaris.push(`Data ke-${i + 1}${baris && baris.nama ? ` (${baris.nama})` : ''}: ${galat.join(' ')}`);
      return;
    }
    namaTerpakai.add(kunciNama(data.nama));
    baru.push({ id: buatId(), ...data });
  });
  if (galatBaris.length > 0) {
    tampilHasilImpor('galat', `Pemulihan dibatalkan: ${galatBaris.length} data pada cadangan tidak valid.`,
      galatBaris.slice(0, MAKS_TAMPIL_DITOLAK),
      galatBaris.length > MAKS_TAMPIL_DITOLAK ? `...dan ${galatBaris.length - MAKS_TAMPIL_DITOLAK} data lain.` : '');
    return;
  }
  if (!confirm(`Ganti ${dataBalita.length} data saat ini dengan ${baru.length} data dari cadangan?\n\nData saat ini akan tertimpa.`)) return;

  dataBalita = baru;
  keluarModeEdit();

  // Pulihkan bobot dan sifat bila valid (total 100%)
  const w = isi.pengaturan && isi.pengaturan.bobot;
  let pengaturanDipulihkan = false;
  if (w && ['bb', 'll', 'tb', 'lk'].every(k => Number.isInteger(w[k])) && w.bb + w.ll + w.tb + w.lk === 100) {
    setBobot(w.bb, w.ll, w.tb, w.lk);
    const sf = isi.pengaturan.sifat || {};
    ['bb', 'll', 'tb', 'lk'].forEach(k => { document.getElementById('s_' + k).value = sf[k] === 'benefit' ? 'benefit' : 'cost'; });
    cekBobot();
    pengaturanDipulihkan = !document.getElementById('btnHitung').disabled; // slider membatasi rentang 5-70
  }

  simpanData();
  halamanAktif = 1;
  hitungSAW();
  tampilHasilImpor('sukses', `Pemulihan selesai: ${baru.length} data balita dipulihkan.`, [],
    pengaturanDipulihkan ? 'Bobot dan sifat kriteria dari cadangan ikut dipulihkan.' : 'Bobot dan sifat kriteria tidak diubah.');
}

document.getElementById('fileCadangan').addEventListener('change', function(e) {
  const input = e.target;
  const file = input.files[0];
  if (!file) return;
  const pembaca = new FileReader();
  pembaca.onload = () => { pulihkanCadangan(String(pembaca.result)); input.value = ''; };
  pembaca.onerror = () => { tampilHasilImpor('galat', 'File cadangan tidak dapat dibaca.'); input.value = ''; };
  pembaca.readAsText(file);
});

hitungSAW();

// Offline-first: simpan semua file ke cache browser lewat Service Worker
// (hanya aktif di https atau localhost, tidak di file://)
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  });
}
