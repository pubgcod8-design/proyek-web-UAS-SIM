# SIPOS-NOKEN — DSS Posyandu Kampung

Sistem Informasi & Decision Support System (DSS) untuk pemetaan kerentanan gizi balita.
Proyek Lapangan Kelompok, mata kuliah Sistem Informasi Manajemen (SIM), **Tema D**
(Pemetaan Kerentanan Kesehatan & Gizi Anak / Posyandu), **Opsi 1** (client-side / static web).

## Lokasi Survei
- Posyandu AnimHa, Jl. Garuda, Mopah Lama (Kelurahan Rimba Jaya), Distrik Merauke, Kabupaten Merauke
- Tanggal survei: 8 Desember 2026
- Sumber data: buku register Posyandu (20 balita dengan data BB, TB, LK, LL lengkap)

## Fitur
1. **Beranda & Profil**: ringkasan sistem dan profil lokasi survei
2. **Input / Impor Data**: form tambah balita dan impor CSV (PapaParse), ekspor CSV
3. **Pengaturan Bobot & Sifat**: slider bobot 4 kriteria (total harus 100%), pilihan sifat **Cost/Benefit** per kriteria, dan skenario cepat untuk simulasi What-If saat musyawarah
4. **Hasil Peringkat**: tabel peringkat SAW dengan pencarian dan paginasi, grafik batang Top 10

## Metode
Simple Additive Weighting (SAW). Secara default semua kriteria bersifat **Cost** (semakin kecil ukuran balita,
semakin tinggi prioritas). Sifat tiap kriteria dapat diubah di halaman Pengaturan Bobot:

- Cost: `r = nilai minimum / nilai balita`
- Benefit: `r = nilai balita / nilai maksimum`
- Skor akhir: `skor = Σ (bobot × r)`

| Kriteria | Bobot default |
|---|---|
| C1 Berat Badan (BB) | 35% |
| C2 Lingkar Lengan (LL) | 30% |
| C3 Tinggi Badan (TB) | 20% |
| C4 Lingkar Kepala (LK) | 15% |

## Menjalankan
Tidak perlu instalasi. Buka `index.html` di browser. Data tersimpan di LocalStorage browser.

### Mode offline (offline-first)
- Library Chart.js dan PapaParse dimuat dari folder `lib/` (lihat `lib/README.md`). Jika file lokal belum ada,
  aplikasi memakai CDN sebagai cadangan.
- Font memakai font bawaan sistem, jadi tidak butuh internet.
- Service Worker (`sw.js`) menyimpan semua file ke cache browser. Setelah web dibuka sekali dengan internet
  (di GitHub Pages atau localhost), web dapat dibuka lagi tanpa internet. Service Worker tidak aktif jika
  `index.html` dibuka langsung lewat `file://`.
- Setiap memperbarui file proyek, naikkan nomor versi `CACHE` di `sw.js` (misalnya `sipos-noken-v2`).

Untuk server lokal (opsional):
```bash
python -m http.server 8000
# buka http://localhost:8000
```

## Format CSV
```csv
nama,bb,tb,lk,ll
Bintang,5.4,61,39,13
```
Kolom: nama, berat badan (kg), tinggi badan (cm), lingkar kepala (cm), lingkar lengan (cm).
File contoh: `data_posyandu.csv` (20 data riil).

## Struktur Folder
```
index.html          halaman utama
style.css           gaya tampilan
script.js           logika SAW, input/impor data, grafik
sw.js               Service Worker (cache offline)
lib/                chart.umd.js dan papaparse.min.js (lihat lib/README.md)
data_posyandu.csv   dataset riil 20 balita
aset/               foto dokumentasi survei
```

## Deployment
URL hosting:https://pubgcod8-design.github.io/proyek-web-UAS-SIM/

## Keterbatasan
- Penilaian memakai ukuran fisik saja, tanpa usia dan jenis kelamin, sehingga bersifat pendekatan awal
  untuk prioritas kunjungan kader, bukan diagnosis status gizi.
- Data register berasal dari catatan tulisan tangan; beberapa nilai perlu dikonfirmasi dengan kader.

## Filosofi Noken
Seluruh bobot dan skor ditampilkan terbuka agar kader dan warga dapat bersepakat dalam musyawarah kampung.
