/**
 * Pendataan Umat - Lingkungan Santo Paulus Malang (versi Google Sheets)
 * Tempel di Extensions > Apps Script pada Google Sheet yang menjadi database.
 * Panduan lengkap: PANDUAN-GOOGLE-SHEETS.md
 */
const APP_URL = '';       // Alamat aplikasi di GitHub Pages, mis. 'https://nama.github.io/dataumat/'. WAJIB untuk fitur lupa kata sandi.
const EMAIL_ADMIN = '';   // Dipakai aturAdmin(): isi, jalankan sekali, lalu KOSONGKAN lagi.
const SANDI_ADMIN = '';
const FOLDER_LAGU = '';   // ID folder Google Drive berisi lagu misa (PDF/gambar). Lihat panduan.
const LAGU_MAKS_MB = 6;   // file lebih besar dari ini tidak ditampilkan

const SKEMA = {
  Keluarga: ['ID', 'No KK', 'Kepala Keluarga', 'Alamat', 'Tgl Pernikahan', 'Telepon', 'Status Rumah', 'Catatan'],
  Anggota: ['ID', 'ID Keluarga', 'Nama', 'Hubungan', 'Jenis Kelamin', 'Tgl Lahir', 'Status Baptis', 'Pendidikan',
    'Status Pekerjaan', 'Jenis Pekerjaan/Instansi', 'Catatan', 'Komuni', 'Krisma', 'Status Perkawinan', 'Pelayanan',
    'Status Anggota', 'Tgl Status'],
  Jadwal: ['ID', 'Jenis', 'Tanggal', 'Jam', 'ID Keluarga', 'Tuan Rumah', 'Lokasi', 'Petugas', 'Catatan', 'Lagu'],
  Kunjungan: ['ID', 'Tanggal', 'ID Keluarga', 'Keluarga', 'Petugas', 'Catatan'],
  Pengguna: ['Email', 'Peran', 'Status', 'ID Keluarga', 'Hash', 'Salt', 'Dibuat'],
  Riwayat: ['Waktu', 'Email', 'Tabel', 'Aksi', 'ID Baris', 'Ringkasan', 'Sebelum', 'Sesudah'],
  Pengaturan: ['Kunci', 'Nilai']
};
const TABEL = { Keluarga: 'keluarga', Anggota: 'anggota', Jadwal: 'jadwal', Kunjungan: 'kunjungan' };
const JM = [['id', 'ID'], ['jenis', 'Jenis'], ['tanggal', 'Tanggal'], ['jam', 'Jam'], ['id_keluarga', 'ID Keluarga'],
  ['tuan_rumah', 'Tuan Rumah'], ['lokasi', 'Lokasi'], ['petugas', 'Petugas'], ['catatan', 'Catatan'], ['lagu', 'Lagu']];
const KM = [['id', 'ID'], ['tanggal', 'Tanggal'], ['id_keluarga', 'ID Keluarga'], ['petugas', 'Petugas'], ['catatan', 'Catatan']];
const RAPI = { 'Pendidikan': ['Anggota', 'Pendidikan'], 'Status Pekerjaan': ['Anggota', 'Status Pekerjaan'],
  'Hubungan': ['Anggota', 'Hubungan'], 'Jenis Kelamin': ['Anggota', 'Jenis Kelamin'], 'Status Rumah': ['Keluarga', 'Status Rumah'] };

/* ---------- Pintu masuk ---------- */
function doGet() { return json_({ ok: true, data: 'API Pendataan Umat aktif' }); }

function doPost(e) {
  try {
    const q = JSON.parse(e.postData.contents);
    return json_({ ok: true, data: route_(q.action, q.token, q.data) });
  } catch (err) {
    return json_({ ok: false, error: err.message, code: err.code || '' });
  }
}
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function kode_(c, m) { const e = new Error(m); e.code = c; return e; }

/* ---------- Penyiapan (jalankan sekali dari editor) ---------- */
function siapkan() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  Object.keys(SKEMA).forEach(n => {
    const s = ss.getSheetByName(n) || ss.insertSheet(n), h = SKEMA[n];
    s.getRange(1, 1, 1, h.length).setValues([h]).setFontWeight('bold').setBackground('#e8edf4');
    s.setFrozenRows(1);
    s.getRange(2, 1, Math.max(s.getMaxRows() - 1, 1), h.length).setNumberFormat('@'); // simpan sebagai teks
  });
  if (sh_('Pengaturan').getLastRow() < 2) sh_('Pengaturan').getRange(2, 1, 1, 2).setValues([['tamu', '1']]);
}

function aturAdmin() {
  const em = String(EMAIL_ADMIN).trim().toLowerCase();
  if (!em || String(SANDI_ADMIN).length < 6) throw new Error('Isi EMAIL_ADMIN dan SANDI_ADMIN (minimal 6 karakter) di bagian atas file, lalu jalankan lagi.');
  const salt = Utilities.getUuid();
  upsertUser_({ Email: em, Peran: 'admin', Status: 'aktif', 'ID Keluarga': '', Hash: hash_(SANDI_ADMIN, salt), Salt: salt, Dibuat: new Date().toISOString() });
  Logger.log('Admin siap: ' + em + '. Sekarang KOSONGKAN SANDI_ADMIN di file ini.');
}

/* ---------- Akses Sheet ---------- */
function sh_(n) {
  const s = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(n);
  if (!s) throw new Error('Sheet "' + n + '" belum ada. Jalankan fungsi siapkan() dulu.');
  return s;
}
function obj_(n, r) {
  const o = {};
  SKEMA[n].forEach((k, i) => {
    let v = r[i];
    if (v instanceof Date) v = Utilities.formatDate(v, Session.getScriptTimeZone(), 'yyyy-MM-dd');
    o[k] = v == null ? '' : String(v);
  });
  return o;
}
function baca_(n) {
  const s = sh_(n), last = s.getLastRow();
  return last < 2 ? [] : s.getRange(2, 1, last - 1, SKEMA[n].length).getValues().map(r => obj_(n, r));
}
function dengan_(fn) {
  const l = LockService.getScriptLock();
  l.waitLock(25000);
  try { return fn(); } finally { l.releaseLock(); }
}
function idIndex_(s, id) {
  const last = s.getLastRow();
  return last < 2 ? -1 : s.getRange(2, 1, last - 1, 1).getValues().map(r => String(r[0])).indexOf(String(id));
}
function tulisBaris_(n, o) {
  const s = sh_(n), h = SKEMA[n], i = idIndex_(s, o.ID), row = i >= 0 ? i + 2 : Math.max(s.getLastRow(), 1) + 1;
  s.getRange(row, 1, 1, h.length).setNumberFormat('@').setValues([h.map(k => o[k] == null ? '' : o[k])]);
}
function tambahBanyak_(n, list) {
  if (!list.length) return;
  const s = sh_(n), h = SKEMA[n], start = Math.max(s.getLastRow(), 1) + 1;
  if (s.getMaxRows() < start + list.length) s.insertRowsAfter(s.getMaxRows(), start + list.length - s.getMaxRows());
  s.getRange(start, 1, list.length, h.length).setNumberFormat('@').setValues(list.map(o => h.map(k => o[k] == null ? '' : o[k])));
}
function cari_(n, id) { return baca_(n).find(x => x.ID === String(id)) || null; }
function hapusBaris_(n, id) {
  const s = sh_(n), i = idIndex_(s, id);
  if (i < 0) return null;
  const lama = obj_(n, s.getRange(i + 2, 1, 1, SKEMA[n].length).getValues()[0]);
  s.deleteRow(i + 2);
  return lama;
}
function ringkas_(n, o) { return n === 'Keluarga' ? o['Kepala Keluarga'] : n === 'Anggota' ? o.Nama : n === 'Jadwal' ? o.Jenis : (o.Keluarga || ''); }
function catat_(tabel, aksi, idb, ring, sebelum, sesudah, email) {
  sh_('Riwayat').appendRow([new Date().toISOString(), email || '', tabel, aksi, idb || '', ring || '',
    sebelum ? JSON.stringify(sebelum) : '', sesudah ? JSON.stringify(sesudah) : '']);
}
function simpan_(n, o, u) {
  return dengan_(() => {
    if (!o.ID) o.ID = Utilities.getUuid();
    const lama = cari_(n, o.ID);
    tulisBaris_(n, o);
    catat_(TABEL[n], lama ? 'UPDATE' : 'INSERT', o.ID, ringkas_(n, o), lama, o, u.email);
    return o.ID;
  });
}
function hapus_(n, id, u) {
  return dengan_(() => {
    const lama = hapusBaris_(n, id);
    if (lama) catat_(TABEL[n], 'DELETE', id, ringkas_(n, lama), lama, null, u.email);
  });
}
function out_(M, o) { const r = {}; M.forEach(p => r[p[0]] = o[p[1]] == null ? '' : o[p[1]]); return r; }
function in_(M, r) { const o = {}; M.forEach(p => { if (r[p[0]] !== undefined) o[p[1]] = r[p[0]] == null ? '' : r[p[0]]; }); return o; }
function namaKel_(id) { const k = cari_('Keluarga', id); return k ? k['Kepala Keluarga'] : ''; }

/* ---------- Pengaturan ---------- */
function pengaturan_(k) { const r = baca_('Pengaturan').find(x => x.Kunci === k); return r ? r.Nilai : ''; }
function tamuAktif_() { return pengaturan_('tamu') === '1'; }

/* ---------- Pengguna, kata sandi, sesi ---------- */
function hash_(p, salt) {
  const sb = Utilities.newBlob(String(salt)).getBytes();
  let b = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, salt + ':' + p);
  for (let i = 0; i < 300; i++) b = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, b.concat(sb));
  return b.map(x => ('0' + (x & 255).toString(16)).slice(-2)).join('');
}
function userBy_(em) { return baca_('Pengguna').find(x => x.Email.toLowerCase() === em) || null; }
function upsertUser_(u) {
  dengan_(() => {
    const s = sh_('Pengguna'), last = s.getLastRow();
    const em = last < 2 ? [] : s.getRange(2, 1, last - 1, 1).getValues().map(r => String(r[0]).toLowerCase());
    const i = em.indexOf(String(u.Email).toLowerCase()), row = i >= 0 ? i + 2 : Math.max(last, 1) + 1;
    s.getRange(row, 1, 1, SKEMA.Pengguna.length).setNumberFormat('@').setValues([SKEMA.Pengguna.map(k => u[k] == null ? '' : u[k])]);
  });
}
function emailOk_(em) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em); }
function sesi_(t) {
  const c = CacheService.getScriptCache(), v = t && c.get('s_' + t);
  if (!v) return null;
  c.put('s_' + t, v, 21600); // sesi diperpanjang tiap aktivitas
  const r = userBy_(JSON.parse(v).email);
  return r && r.Status === 'aktif' ? { email: r.Email.toLowerCase(), role: r.Peran, idKel: r['ID Keluarga'] || '' } : null;
}
function login_(d) {
  const em = String(d.email || '').trim().toLowerCase(), c = CacheService.getScriptCache(), f = Number(c.get('f_' + em) || 0);
  if (f >= 5) throw kode_('LOCK', 'Terlalu banyak percobaan. Coba lagi dalam 10 menit.');
  const u = userBy_(em);
  if (!u || (u.Hash && hash_(String(d.password || ''), u.Salt) !== u.Hash)) {
    c.put('f_' + em, String(f + 1), 600);
    throw kode_('INVALID', 'Email atau kata sandi salah');
  }
  if (!u.Hash) throw kode_('SETSANDI', 'Akun ini berasal dari sistem lama. Klik "Lupa kata sandi" untuk membuat kata sandi baru.');
  if (u.Status === 'pending') throw kode_('PENDING', 'Akun menunggu persetujuan admin.');
  if (u.Status === 'ditolak') throw kode_('DITOLAK', 'Akun ditolak atau dinonaktifkan admin.');
  c.remove('f_' + em);
  const user = { email: em, role: u.Peran, idKel: u['ID Keluarga'] || '' }, t = Utilities.getUuid();
  c.put('s_' + t, JSON.stringify(user), 21600);
  return { token: t, user: user };
}
function daftar_(d) {
  const em = String(d.email || '').trim().toLowerCase(), p = String(d.password || '');
  if (!emailOk_(em)) throw new Error('Email tidak valid');
  if (p.length < 6) throw new Error('Kata sandi minimal 6 karakter');
  const ada = userBy_(em);
  if (ada) throw new Error(ada.Hash ? 'Email sudah terdaftar.' : 'Email sudah terdaftar. Klik "Lupa kata sandi" untuk membuat kata sandi.');
  const salt = Utilities.getUuid();
  upsertUser_({ Email: em, Peran: 'umat', Status: 'pending', 'ID Keluarga': '', Hash: hash_(p, salt), Salt: salt, Dibuat: new Date().toISOString() });
  catat_('profiles', 'INSERT', em, em, null, { Email: em, Peran: 'umat', Status: 'pending' }, em);
  return { pesan: 'ok' };
}
function lupa_(d) {
  const em = String(d.email || '').trim().toLowerCase(), c = CacheService.getScriptCache();
  if (!APP_URL) throw new Error('APP_URL belum diisi di Code.gs. Hubungi admin.');
  const n = Number(c.get('rl_' + em) || 0);
  if (userBy_(em) && n < 3) {
    c.put('rl_' + em, String(n + 1), 3600);
    const t = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '');
    c.put('r_' + em, t, 1800);
    MailApp.sendEmail({ to: em, subject: 'Atur ulang kata sandi - Pendataan Umat Santo Paulus Malang',
      body: 'Klik tautan berikut untuk membuat kata sandi baru (berlaku 30 menit):\n\n' + APP_URL + '#reset=' + t + '&email=' + encodeURIComponent(em) +
        '\n\nJika Anda tidak merasa meminta ini, abaikan email ini.' });
  }
  return { pesan: 'ok' }; // selalu sama agar email tidak bisa ditebak
}
function resetSandi_(d) {
  const em = String(d.email || '').trim().toLowerCase(), c = CacheService.getScriptCache(), p = String(d.password || '');
  if (p.length < 6) throw new Error('Kata sandi minimal 6 karakter');
  const t = c.get('r_' + em), u = userBy_(em);
  if (!t || !u || t !== String(d.token)) throw new Error('Tautan reset tidak valid atau sudah kedaluwarsa. Minta tautan baru.');
  const salt = Utilities.getUuid();
  u.Hash = hash_(p, salt); u.Salt = salt;
  upsertUser_(u);
  c.remove('r_' + em);
  catat_('profiles', 'UPDATE', em, em, null, { Email: em, Catatan: 'kata sandi diatur ulang' }, em);
  return { pesan: 'ok' };
}
function gantiSandi_(d, u) {
  const r = userBy_(u.email), p = String(d.baru || '');
  if (!r || !r.Hash || hash_(String(d.lama || ''), r.Salt) !== r.Hash) throw new Error('Kata sandi lama salah');
  if (p.length < 6) throw new Error('Kata sandi minimal 6 karakter');
  const salt = Utilities.getUuid();
  r.Hash = hash_(p, salt); r.Salt = salt;
  upsertUser_(r);
}

/* ---------- Data umat ---------- */
function usia_(t) {
  const m = String(t || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return null;
  const n = new Date();
  let u = n.getFullYear() - +m[1];
  if (n.getMonth() + 1 < +m[2] || (n.getMonth() + 1 === +m[2] && n.getDate() < +m[3])) u--;
  return u;
}
function dataTamu_() {
  if (!tamuAktif_()) throw kode_('TAMU', 'Akses tamu sedang dinonaktifkan oleh admin');
  return {
    keluarga: baca_('Keluarga').map(k => Object.assign(k, { 'No KK': '' })),
    anggota: baca_('Anggota').map(a => { const u = usia_(a['Tgl Lahir']); a['Tgl Lahir'] = ''; a._usia = u; return a; })
  };
}
function bolehAnggota_(o, u) {
  if (u.role === 'admin') return;
  if (o['ID Keluarga'] !== u.idKel) throw new Error('Tidak diizinkan');
  if (o.ID) { const lama = cari_('Anggota', o.ID); if (!lama || lama['ID Keluarga'] !== u.idKel) throw new Error('Tidak diizinkan'); }
}
function rapikan_(ops, u) {
  return dengan_(() => {
    const cache = {};
    ops.forEach(o => {
      const R = RAPI[o.f]; if (!R) return;
      const s = sh_(R[0]), h = SKEMA[R[0]], last = s.getLastRow(); if (last < 2) return;
      const d = cache[R[0]] || (cache[R[0]] = { s: s, v: s.getRange(2, 1, last - 1, h.length).getValues(), h: h });
      const ci = h.indexOf(R[1]), ji = h.indexOf('Jenis Pekerjaan/Instansi');
      d.v.forEach(r => {
        if (String(r[ci]) !== o.from) return;
        if (o.f === 'Status Pekerjaan' && ['Bekerja', 'Wiraswasta'].includes(o.to) && !r[ji]) r[ji] = o.from;
        r[ci] = o.to;
      });
    });
    Object.keys(cache).forEach(n => { const d = cache[n]; d.s.getRange(2, 1, d.v.length, d.h.length).setNumberFormat('@').setValues(d.v); });
    catat_('anggota', 'UPDATE', '', 'Rapikan data: ' + ops.length + ' perubahan', null, { ops: ops.length }, u.email);
  });
}


/* ---------- Lagu Misa (folder Google Drive) ---------- */
function namaBagian_(n) { return String(n).replace(/^\s*\d+[\s\-._)]+/, '').trim() || String(n); } // "01 Pembukaan" -> "Pembukaan"
function judulLagu_(n) { return String(n).replace(/\.[^.]+$/, '').trim(); }       // nomor pada judul (mis. nomor buku) tetap dipertahankan
function daftarLagu_(segar) {
  const c = CacheService.getScriptCache();
  if (!segar) { const v = c.get('lagu_v1'); if (v) return JSON.parse(v); }
  if (!FOLDER_LAGU) throw kode_('LAGU_CFG', 'Folder lagu belum diatur. Admin perlu mengisi FOLDER_LAGU di Code.gs.');
  let root;
  try { root = DriveApp.getFolderById(FOLDER_LAGU); } catch (e) { throw kode_('LAGU_CFG', 'Folder lagu tidak ditemukan atau tidak bisa diakses. Periksa FOLDER_LAGU di Code.gs.'); }
  const out = [], urut = {};
  const ambil = (folder, raw) => {
    const fi = folder.getFiles();
    while (fi.hasNext()) {
      const f = fi.next(), m = f.getMimeType();
      if (m !== 'application/pdf' && m.indexOf('image/') !== 0) continue;
      if (f.getSize() > LAGU_MAKS_MB * 1048576) continue;
      const nama = raw ? namaBagian_(raw) : 'Lain-lain';
      urut[nama] = raw || '\uffff';
      out.push({ id: f.getId(), judul: judulLagu_(f.getName()), bagian: nama, tipe: m === 'application/pdf' ? 'pdf' : 'img' });
    }
    const sub = folder.getFolders();
    while (sub.hasNext()) { const s = sub.next(); ambil(s, raw || s.getName()); }
  };
  ambil(root, '');
  const cmp = (a, b) => String(a).localeCompare(String(b), 'id', { numeric: true });
  out.sort((a, b) => cmp(urut[a.bagian], urut[b.bagian]) || cmp(a.judul, b.judul));
  const bagian = [];
  out.forEach(x => { if (bagian.indexOf(x.bagian) < 0) bagian.push(x.bagian); });
  const hasil = { lagu: out, bagian: bagian }, s = JSON.stringify(hasil);
  if (s.length < 90000) c.put('lagu_v1', s, 900);
  return hasil;
}
function aksesLagu_(u) {
  if (!u && pengaturan_('lagu_tamu') !== '1') throw kode_('LAGU_TAMU', 'Akses lagu untuk tamu dinonaktifkan. Silakan masuk.');
}
function setPengaturan_(k, v) {
  const s = sh_('Pengaturan'), vals = s.getRange(1, 1, Math.max(s.getLastRow(), 1), 2).getValues(), i = vals.findIndex(r => r[0] === k);
  if (i < 0) s.appendRow([k, v]); else s.getRange(i + 1, 2).setNumberFormat('@').setValue(v);
  return true;
}
function ujiLagu() { // jalankan sekali dari editor: meminta izin Drive dan menguji folder
  const r = daftarLagu_(true);
  Logger.log(r.lagu.length + ' lagu di ' + r.bagian.length + ' bagian: ' + r.bagian.join(', '));
}

/* ---------- Penghubung aksi ---------- */
const PUBLIK = { laguList: 1, laguFile: 1, laguTamuAktif: 1, login: 1, daftar: 1, lupa: 1, resetSandi: 1, tamuAktif: 1, dataTamu: 1, jadwalList: 1 };
const ADMIN = { laguSegarkan: 1, aturLaguTamu: 1, daftarUser: 1, simpanUser: 1, aturTamu: 1, hapusKeluarga: 1, jadwalSimpan: 1, jadwalHapus: 1, jadwalImpor: 1,
  kunjList: 1, kunjSimpan: 1, kunjHapus: 1, rapikan: 1, riwayatList: 1, kelUpd: 1, kelIns: 1, angIns: 1 };

function route_(a, token, d) {
  let u = sesi_(token);
  if (!PUBLIK[a]) {
    if (!u) throw kode_('SESI', 'Sesi berakhir, silakan masuk lagi');
    if (ADMIN[a] && u.role !== 'admin') throw new Error('Hanya admin yang dapat melakukan ini');
  }
  switch (a) {
    case 'login': return login_(d);
    case 'daftar': return daftar_(d);
    case 'lupa': return lupa_(d);
    case 'resetSandi': return resetSandi_(d);
    case 'tamuAktif': return tamuAktif_();
    case 'dataTamu': return dataTamu_();
    case 'cekSesi': return { user: u };
    case 'logout': CacheService.getScriptCache().remove('s_' + token); return true;
    case 'gantiSandi': return gantiSandi_(d, u);
    case 'getData': {
      let k = baca_('Keluarga'), an = baca_('Anggota');
      if (u.role !== 'admin') { k = k.filter(x => x.ID === u.idKel); an = an.filter(x => x['ID Keluarga'] === u.idKel); }
      return { keluarga: k, anggota: an };
    }
    case 'simpanKeluarga':
      if (u.role !== 'admin' && d.ID !== u.idKel) throw new Error('Tidak diizinkan');
      if (!String(d['Kepala Keluarga'] || '').trim()) throw new Error('Nama kepala keluarga wajib diisi');
      return simpan_('Keluarga', d, u);
    case 'simpanAnggota':
      bolehAnggota_(d, u);
      if (!String(d.Nama || '').trim()) throw new Error('Nama wajib diisi');
      if (!d['Status Anggota']) d['Status Anggota'] = 'Aktif';
      return simpan_('Anggota', d, u);
    case 'hapusAnggota': {
      const lama = cari_('Anggota', d);
      if (u.role !== 'admin' && (!lama || lama['ID Keluarga'] !== u.idKel)) throw new Error('Tidak diizinkan');
      return hapus_('Anggota', d, u);
    }
    case 'hapusKeluarga': return dengan_(() => {
      const k = cari_('Keluarga', d); if (!k) return;
      const s = sh_('Anggota'), last = s.getLastRow();
      let n = 0;
      if (last > 1) {
        const ids = s.getRange(2, 2, last - 1, 1).getValues();
        for (let i = ids.length - 1; i >= 0; i--) if (String(ids[i][0]) === d) { s.deleteRow(i + 2); n++; }
      }
      const kj = sh_('Kunjungan'), kl = kj.getLastRow();
      if (kl > 1) { const v = kj.getRange(2, 3, kl - 1, 1).getValues(); for (let i = v.length - 1; i >= 0; i--) if (String(v[i][0]) === d) kj.deleteRow(i + 2); }
      const jd = sh_('Jadwal'), jl = jd.getLastRow();
      if (jl > 1) { const v = jd.getRange(2, 5, jl - 1, 1).getValues(); v.forEach((r, i) => { if (String(r[0]) === d) jd.getRange(i + 2, 5).setValue(''); }); }
      hapusBaris_('Keluarga', d);
      catat_('keluarga', 'DELETE', d, k['Kepala Keluarga'] + ' (beserta ' + n + ' anggota)', k, null, u.email);
    });
    case 'daftarUser': return baca_('Pengguna').map(x => ({ id: x.Email, email: x.Email, role: x.Peran, status: x.Status, id_keluarga: x['ID Keluarga'] }));
    case 'simpanUser': {
      const r = userBy_(String(d.id).toLowerCase());
      if (!r) throw new Error('Akun tidak ditemukan');
      if (!['pending', 'aktif', 'ditolak'].includes(d.status) || !['admin', 'umat'].includes(d.role)) throw new Error('Data tidak valid');
      if (d.role === 'umat' && d.status === 'aktif' && !d.idKel) throw new Error('Akun umat harus dikaitkan ke satu keluarga');
      if (r.Email.toLowerCase() === u.email && (d.role !== 'admin' || d.status !== 'aktif')) throw new Error('Tidak dapat menurunkan akun Anda sendiri');
      const lama = { Peran: r.Peran, Status: r.Status, 'ID Keluarga': r['ID Keluarga'] };
      r.Peran = d.role; r.Status = d.status; r['ID Keluarga'] = d.role === 'umat' ? (d.idKel || '') : '';
      upsertUser_(r);
      catat_('profiles', 'UPDATE', r.Email, r.Email, lama, { Peran: r.Peran, Status: r.Status, 'ID Keluarga': r['ID Keluarga'] }, u.email);
      return true;
    }
    case 'aturTamu': return dengan_(() => {
      const s = sh_('Pengaturan'), v = s.getRange(1, 1, Math.max(s.getLastRow(), 1), 2).getValues();
      let i = v.findIndex(r => r[0] === 'tamu');
      if (i < 0) { s.appendRow(['tamu', d ? '1' : '0']); } else s.getRange(i + 1, 2).setNumberFormat('@').setValue(d ? '1' : '0');
      return true;
    });
    case 'jadwalList':
      if (!u && !tamuAktif_()) throw kode_('SESI', 'Sesi berakhir, silakan masuk lagi');
      return baca_('Jadwal').map(x => out_(JM, x));
    case 'jadwalSimpan': { const o = in_(JM, d); if (!o.Jenis || !o.Tanggal) throw new Error('Jenis dan tanggal wajib diisi'); return simpan_('Jadwal', o, u); }
    case 'jadwalHapus': return hapus_('Jadwal', d, u);
    case 'jadwalImpor': return dengan_(() => {
      const list = d.map(r => Object.assign(in_(JM, r), { ID: Utilities.getUuid() }));
      tambahBanyak_('Jadwal', list);
      catat_('jadwal', 'INSERT', '', 'Impor ' + list.length + ' jadwal', null, { jumlah: list.length }, u.email);
      return list.length;
    });
    case 'kunjList': return baca_('Kunjungan').map(x => out_(KM, x)).reverse();
    case 'kunjSimpan': { const o = in_(KM, d); o.Keluarga = namaKel_(o['ID Keluarga']); if (!o.Tanggal || !o['ID Keluarga']) throw new Error('Tanggal dan keluarga wajib diisi'); return simpan_('Kunjungan', o, u); }
    case 'kunjHapus': return hapus_('Kunjungan', d, u);
    case 'kelUpd': return simpan_('Keluarga', d, u);
    case 'kelIns': return dengan_(() => { tambahBanyak_('Keluarga', d); catat_('keluarga', 'INSERT', '', 'Impor ' + d.length + ' keluarga', null, { jumlah: d.length }, u.email); return d.length; });
    case 'angIns': return dengan_(() => { d.forEach(o => { if (!o['Status Anggota']) o['Status Anggota'] = 'Aktif'; }); tambahBanyak_('Anggota', d); catat_('anggota', 'INSERT', '', 'Impor ' + d.length + ' anggota', null, { jumlah: d.length }, u.email); return d.length; });
    case 'laguList': aksesLagu_(u); return daftarLagu_(false);
    case 'laguFile': {
      aksesLagu_(u);
      let L = daftarLagu_(false), it = L.lagu.find(x => x.id === d);
      if (!it) { L = daftarLagu_(true); it = L.lagu.find(x => x.id === d); }
      if (!it) throw new Error('Lagu tidak ditemukan'); // hanya file di dalam folder lagu yang boleh dibuka
      const b = DriveApp.getFileById(d).getBlob();
      return { nama: it.judul, mime: b.getContentType(), data: Utilities.base64Encode(b.getBytes()) };
    }
    case 'laguSegarkan': { const L = daftarLagu_(true); return { jumlah: L.lagu.length, bagian: L.bagian.length }; }
    case 'laguTamuAktif': return pengaturan_('lagu_tamu') === '1';
    case 'aturLaguTamu': return dengan_(() => setPengaturan_('lagu_tamu', d ? '1' : '0'));
    case 'rapikan': return rapikan_(d, u);
    case 'riwayatList': {
      const s = sh_('Riwayat'), last = s.getLastRow();
      if (last < 2) return [];
      const n = Math.min(400, last - 1), v = s.getRange(last - n + 1, 1, n, 8).getValues().reverse();
      return v.map((r, i) => ({ id: last - i, waktu: r[0] instanceof Date ? r[0].toISOString() : r[0], email: r[1], tabel: r[2], aksi: r[3],
        id_baris: r[4], ringkasan: r[5], sebelum: r[6] ? JSON.parse(r[6]) : null, sesudah: r[7] ? JSON.parse(r[7]) : null }));
    }
    default: throw new Error('Aksi tidak dikenal: ' + a);
  }
}
