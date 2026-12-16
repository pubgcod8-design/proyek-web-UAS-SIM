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
2. **Input / Impor Data**: form tambah balita, impor CSV (PapaParse), unduh dataset CSV, dengan validasi input
3. **Edit & Hapus per balita**: tombol Edit dan Hapus di setiap baris tabel hasil, jadi salah ketik satu angka tidak perlu mereset seluruh data
4. **Pengaturan Bobot & Sifat**: slider bobot 4 kriteria (total harus 100%), pilihan sifat **Cost/Benefit** per kriteria, dan skenario cepat untuk simulasi What-If saat musyawarah
5. **Bandingkan Skenario**: pilih dua skenario bobot/sifat (A dan B), lihat peringkat dan skor berdampingan beserta berapa tingkat balita naik atau turun
6. **Hasil Peringkat**: tabel peringkat SAW dengan pencarian, filter status, sortir kolom (klik header), paginasi, grafik batang Top 10, dan **Ekspor Peringkat (CSV)** untuk dibawa ke musyawarah atau laporan
7. **Rincian Skor**: tombol Rincian per balita menampilkan nilai, normalisasi, bobot, dan kontribusi tiap kriteria
8. **Cadangan Data (JSON)**: cadangkan dan pulihkan data beserta bobot dan sifat kriteria

## Cadangan data
Data hanya tersimpan di LocalStorage browser. Tombol **Cadangkan (JSON)** mengunduh data balita, bobot, dan sifat
kriteria. **Pulihkan dari Cadangan** membaca file tersebut: seluruh isi divalidasi lebih dulu dengan aturan yang sama
seperti impor CSV, dan jika ada yang tidak valid pemulihan dibatalkan tanpa mengubah data saat ini.

## Login
Halaman login tampil sebelum beranda. Akun bawaan: **kader** / **posyandu2026** (ganti sebelum demo).
Sesi berlaku selama tab terbuka, tombol **Keluar** ada di navbar, dan 5 kali salah memicu jeda 30 detik.
Kata sandi disimpan sebagai hash SHA-256 di `auth.js` (konstanta `AKUN`). Untuk membuat akun/sandi baru:
`printf 'sipos-noken|kader|sandiBaru' | sha256sum`, lalu tempel hasilnya.
Catatan: ini web statis tanpa server, jadi login hanya pintu masuk tampilan dan bukan keamanan sungguhan
(orang yang paham teknis tetap bisa melewatinya). Jangan menyimpan data rahasia di web ini.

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
File contoh: `data_posyandu.csv` (20 data riil). Pemisah kolom `,` atau `;` dan desimal titik atau koma (`5.4` atau `5,4`) sama-sama terbaca.

### Validasi input dan impor
Berlaku untuk form maupun impor CSV. Baris atau isian yang melanggar ditolak, dan ringkasannya
(jumlah masuk, jumlah ditolak, nomor baris beserta alasannya) ditampilkan di halaman.

| Aturan | Keterangan |
|---|---|
| Nama | Tidak boleh kosong, maksimal 60 karakter, tidak boleh kembar (huruf besar/kecil dan spasi ekstra diabaikan) |
| Angka | Tidak boleh kosong, nol, negatif, atau bukan angka |
| BB | 1-30 kg |
| TB | 30-130 cm |
| LK | 25-60 cm |
| LL | 5-30 cm |

Batas rentang ada di konstanta `BATAS` pada `script.js` dan dapat disesuaikan. Jika ada dua anak yang
benar-benar bernama sama, beri pembeda pada nama (misalnya inisial orang tua).

### Ekspor peringkat
Tombol **Ekspor Peringkat (CSV)** mengunduh seluruh peringkat (bukan hanya halaman yang tampil) sesuai
bobot dan sifat yang sedang dipakai. Di bagian bawah file dicatat bobot, sifat kriteria, jumlah balita,
dan tanggal ekspor. Jika file terbuka dalam satu kolom di Excel (pengaturan regional Indonesia),
gunakan Data > From Text/CSV, atau buka lewat Google Sheets.

## Struktur Folder
```
index.html          halaman utama
style.css           gaya tampilan
auth.js             login dan daftar akun
script.js           logika SAW, validasi, input/edit/hapus/impor/ekspor data, grafik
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
