// Login SIPOS-NOKEN (client-side). Catatan: ini pintu masuk tampilan saja, bukan keamanan sungguhan,
// karena web statis tidak punya server. Jangan menyimpan data rahasia di sini.
//
// Menambah/mengganti akun: hitung SHA-256 dari  "sipos-noken|<username>|<password>"  lalu tempel ke AKUN.
// Contoh di terminal:  printf 'sipos-noken|kader|passwordBaru' | sha256sum
const AKUN = {
  kader: 'f0edfbe9dd4538a2e14daad4ded40e8e38d4b851d31beba47ce336991a78afe1'
};
const KUNCI_SESI = 'siposNokenSesi';
const KUNCI_GAGAL = 'siposNokenGagal';
const MAKS_GAGAL = 5;
const JEDA_DETIK = 30;

// SHA-256 murni JavaScript (crypto.subtle tidak tersedia di semua konteks, mis. http biasa)
function sha256(teks) {
  const K = [
    0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
    0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
    0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
    0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
  const bytes = Array.from(new TextEncoder().encode(teks));
  const panjangBit = bytes.length * 8;
  bytes.push(0x80);
  while (bytes.length % 64 !== 56) bytes.push(0);
  for (let i = 7; i >= 0; i--) bytes.push(i >= 4 ? 0 : (panjangBit >>> (i * 8)) & 0xff);
  const H = [0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
  const rotr = (x, n) => (x >>> n) | (x << (32 - n));
  for (let o = 0; o < bytes.length; o += 64) {
    const w = new Array(64);
    for (let i = 0; i < 16; i++) w[i] = (bytes[o+4*i] << 24) | (bytes[o+4*i+1] << 16) | (bytes[o+4*i+2] << 8) | bytes[o+4*i+3];
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i-15],7) ^ rotr(w[i-15],18) ^ (w[i-15] >>> 3);
      const s1 = rotr(w[i-2],17) ^ rotr(w[i-2],19) ^ (w[i-2] >>> 10);
      w[i] = (w[i-16] + s0 + w[i-7] + s1) | 0;
    }
    let [a,b,c,d,e,f,g,h] = H;
    for (let i = 0; i < 64; i++) {
      const t1 = (h + (rotr(e,6) ^ rotr(e,11) ^ rotr(e,25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) | 0;
      const t2 = ((rotr(a,2) ^ rotr(a,13) ^ rotr(a,22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
      h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
    }
    [a,b,c,d,e,f,g,h].forEach((v, i) => { H[i] = (H[i] + v) | 0; });
  }
  return H.map(v => (v >>> 0).toString(16).padStart(8, '0')).join('');
}

function sudahMasuk() {
  try { return sessionStorage.getItem(KUNCI_SESI) === '1'; } catch (e) { return false; }
}

function bukaKunci() {
  document.documentElement.classList.remove('terkunci');
}

function keluar() {
  try { sessionStorage.removeItem(KUNCI_SESI); } catch (e) { /* abaikan */ }
  document.documentElement.classList.add('terkunci');
  document.getElementById('formLogin').reset();
  window.scrollTo(0, 0);
  document.getElementById('loginUser').focus();
}

(function () {
  const form = document.getElementById('formLogin');
  const pesan = document.getElementById('pesanLogin');
  const tampil = (t) => { pesan.textContent = t; pesan.hidden = !t; };
  const sisaTunggu = () => {
    try {
      const g = JSON.parse(sessionStorage.getItem(KUNCI_GAGAL)) || { n: 0, sampai: 0 };
      return Math.max(0, Math.ceil((g.sampai - Date.now()) / 1000));
    } catch (e) { return 0; }
  };
  const catatGagal = () => {
    let g = { n: 0, sampai: 0 };
    try { g = JSON.parse(sessionStorage.getItem(KUNCI_GAGAL)) || g; } catch (e) { /* abaikan */ }
    g.n += 1;
    if (g.n >= MAKS_GAGAL) { g.n = 0; g.sampai = Date.now() + JEDA_DETIK * 1000; }
    try { sessionStorage.setItem(KUNCI_GAGAL, JSON.stringify(g)); } catch (e) { /* abaikan */ }
  };

  document.getElementById('loginLihat').addEventListener('change', e => {
    document.getElementById('loginPass').type = e.target.checked ? 'text' : 'password';
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    const tunggu = sisaTunggu();
    if (tunggu > 0) { tampil(`Terlalu banyak percobaan. Coba lagi dalam ${tunggu} detik.`); return; }

    const user = document.getElementById('loginUser').value.trim().toLowerCase();
    const pass = document.getElementById('loginPass').value;
    if (!user || !pass) { tampil('Nama pengguna dan kata sandi wajib diisi.'); return; }

    const hash = sha256(`sipos-noken|${user}|${pass}`);
    if (Object.prototype.hasOwnProperty.call(AKUN, user) && AKUN[user] === hash) {
      try { sessionStorage.setItem(KUNCI_SESI, '1'); sessionStorage.removeItem(KUNCI_GAGAL); } catch (err) { /* abaikan */ }
      tampil('');
      form.reset();
      bukaKunci();
      window.scrollTo(0, 0);
    } else {
      catatGagal();
      document.getElementById('loginPass').value = '';
      tampil('Nama pengguna atau kata sandi salah.');
    }
  });

  if (!sudahMasuk()) document.getElementById('loginUser').focus();
})();
