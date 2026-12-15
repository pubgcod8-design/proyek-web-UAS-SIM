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

let dataBalita = JSON.parse(localStorage.getItem('siposNokenDataV2')) || [...dataAwalPosyandu];
let halamanAktif = 1;
let chartInstance = null;

// Tambah Data Manual
document.getElementById('formBalita').addEventListener('submit', function(e) {
  e.preventDefault();
  dataBalita.push({
    nama: document.getElementById('nama').value.trim(),
    bb: parseFloat(document.getElementById('bb').value),
    tb: parseFloat(document.getElementById('tb').value),
    lk: parseFloat(document.getElementById('lk').value),
    ll: parseFloat(document.getElementById('ll').value)
  });
  localStorage.setItem('siposNokenDataV2', JSON.stringify(dataBalita));
  this.reset();
  halamanAktif = 1;
  hitungSAW();
  document.getElementById('hasil-ranking').scrollIntoView({ behavior: 'smooth' });
});

// Impor CSV
document.getElementById('fileCsv').addEventListener('change', function(e) {
  const file = e.target.files[0];
  if (!file) return;
  if (typeof Papa === 'undefined') {
    alert('Library PapaParse belum termuat. Tambahkan file lib/papaparse.min.js atau sambungkan ke internet satu kali.');
    e.target.value = '';
    return;
  }
  Papa.parse(file, {
    header: true,
    skipEmptyLines: true,
    complete: function(results) {
      let count = 0;
      results.data.forEach(row => {
        if (row.nama && row.bb && row.tb && row.lk && row.ll) {
          dataBalita.push({
            nama: row.nama.trim(),
            bb: parseFloat(row.bb),
            tb: parseFloat(row.tb),
            lk: parseFloat(row.lk),
            ll: parseFloat(row.ll)
          });
          count++;
        }
      });
      localStorage.setItem('siposNokenDataV2', JSON.stringify(dataBalita));
      alert(`Berhasil mengimpor ${count} data balita baru!`);
      halamanAktif = 1;
      hitungSAW();
    }
  });
});

// Unduh CSV
function unduhCSV() {
  const header = "nama,bb,tb,lk,ll\n";
  const rows = dataBalita.map(d => `"${d.nama}",${d.bb},${d.tb},${d.lk},${d.ll}`).join("\n");
  const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "dataset_posyandu_riil.csv";
  link.click();
}

function resetData() {
  localStorage.removeItem('siposNokenDataV2');
  dataBalita = [...dataAwalPosyandu];
  halamanAktif = 1;
  hitungSAW();
}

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
    kriteria.forEach(k => {
      let r = 0;
      if (sifat[k] === 'benefit') {
        r = ekstrem[k] > 0 ? d[k] / ekstrem[k] : 0;
      } else {
        r = d[k] > 0 ? ekstrem[k] / d[k] : 0;
      }
      skor += r * bobot[k];
    });
    return { ...d, skorAngka: skor, skor: skor.toFixed(4) };
  });

  hasil.sort((a, b) => b.skorAngka - a.skorAngka);
  hasil.forEach((item, i) => { item.peringkat = i + 1; });
  return hasil;
}

// Mesin Perhitungan SAW (sifat Cost/Benefit dapat diatur) + DataTables Pagination
function hitungSAW() {
  const wBB = parseInt(document.getElementById('w_bb').value) / 100;
  const wLL = parseInt(document.getElementById('w_ll').value) / 100;
  const wTB = parseInt(document.getElementById('w_tb').value) / 100;
  const wLK = parseInt(document.getElementById('w_lk').value) / 100;

  if (Math.round((wBB + wLL + wTB + wLK) * 100) !== 100) return;

  const hasil = hitungSkorSAW(dataBalita, { bb: wBB, ll: wLL, tb: wTB, lk: wLK }, ambilSifat());

  // Update Statistik Hero
  document.getElementById('statTotalBalita').textContent = hasil.length;
  if (hasil.length > 0) {
    document.getElementById('statPrioritas1').textContent = hasil[0].nama;
  }

  // Filter Pencarian & Pagination
  const query = document.getElementById('cariNama').value.toLowerCase();
  const perHalaman = parseInt(document.getElementById('jumlahBaris').value);
  const filtered = hasil.filter(item => item.nama.toLowerCase().includes(query));

  const totalData = filtered.length;
  const totalHalaman = Math.max(1, Math.ceil(totalData / perHalaman));
  if (halamanAktif > totalHalaman) halamanAktif = totalHalaman;

  const mulai = (halamanAktif - 1) * perHalaman;
  const akhir = Math.min(mulai + perHalaman, totalData);
  const dataTampil = filtered.slice(mulai, akhir);

  const tbody = document.getElementById('tabelHasil');
  tbody.innerHTML = dataTampil.map(item => {
    let status = `<span class="status-pill status-normal">Normal / Stabil</span>`;
    if (item.peringkat <= 3) {
      status = `<span class="status-pill status-tinggi">Prioritas Utama (PMT)</span>`;
    } else if (item.peringkat <= 8) {
      status = `<span class="status-pill status-sedang">Perlu Pantauan</span>`;
    }

    return `
      <tr>
        <td><strong>#${item.peringkat}</strong></td>
        <td><strong>${item.nama}</strong></td>
        <td>${item.bb}</td>
        <td>${item.tb}</td>
        <td>${item.lk}</td>
        <td>${item.ll}</td>
        <td><strong>${item.skor}</strong></td>
        <td>${status}</td>
      </tr>
    `;
  }).join('');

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

  // Grafik Batang Top 10 (dilewati bila Chart.js belum termuat)
  const pesanGrafik = document.getElementById('pesanGrafik');
  if (typeof Chart === 'undefined') {
    if (pesanGrafik) pesanGrafik.hidden = false;
    document.getElementById('grafikRanking').style.display = 'none';
    return;
  }
  if (pesanGrafik) pesanGrafik.hidden = true;
  document.getElementById('grafikRanking').style.display = '';
  const top10 = hasil.slice(0, 10);
  const ctx = document.getElementById('grafikRanking').getContext('2d');
  if (chartInstance) chartInstance.destroy();
  chartInstance = new Chart(ctx, {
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

hitungSAW();

// Offline-first: simpan semua file ke cache browser lewat Service Worker
// (hanya aktif di https atau localhost, tidak di file://)
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  });
}
