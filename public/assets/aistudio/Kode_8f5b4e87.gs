/**
 * BERSATU (Bersama Saling Jaga Toleransi Umat) - EWS Kaltara
 * Backend Google Apps Script
 */

const CONFIG = {
  SPREADSHEET_ID: '1Wb3pGPp4AH_fCDAx3hI1Qi0aXEZb1fpy297IgC_Chwo',
  SHEET_NAME_LAPORAN: 'Laporan',
  SHEET_NAME_USERS: 'Users',
  SHEET_NAME_LOGS: 'AuditLogs',
  FOLDER_LAMPIRAN: 'BERSATU_LAMPIRAN',
  SESSION_DURATION_HOURS: 8
};

function doGet(e) {
  return HtmlService.createTemplateFromFile('index')
    .evaluate()
    .setTitle('BERSATU – Portal EWS Kerukunan Umat Beragama Kaltara')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

function include(filename) {
  try {
    return HtmlService.createHtmlOutputFromFile(filename).getContent();
  } catch (e) {
    if (filename.toLowerCase() === 'javascript') {
      try {
        return HtmlService.createHtmlOutputFromFile('JavaScript').getContent();
      } catch (err) {
        return HtmlService.createHtmlOutputFromFile('javascript').getContent();
      }
    }
    return HtmlService.createHtmlOutputFromFile(filename.toLowerCase()).getContent();
  }
}

/* ================= DATABASE & INIT ================= */
function getSpreadsheet() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) {
    ss = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);
  }
  return ss;
}

function getDb() {
  const ss = getSpreadsheet();
  return {
    laporan: ss.getSheetByName(CONFIG.SHEET_NAME_LAPORAN) || initSheet(ss, CONFIG.SHEET_NAME_LAPORAN, [
      'id', 'waktu', 'kategori', 'urgensi', 'judul', 'deskripsi', 'kejadian',
      'wilayah', 'kecamatan', 'desa', 'alamat', 'lat', 'lng',
      'nama_pelapor', 'kontak_pelapor', 'token', 'status', 'ews',
      'pj', 'pesan_pelapor', 'lampiran_json', 'timeline_json'
    ]),
    users: ss.getSheetByName(CONFIG.SHEET_NAME_USERS) || initUsers(ss),
    logs: ss.getSheetByName(CONFIG.SHEET_NAME_LOGS) || initSheet(ss, CONFIG.SHEET_NAME_LOGS, [
      'waktu', 'user', 'aksi', 'detail', 'ip'
    ])
  };
}

function initSheet(ss, name, headers) {
  const sh = ss.insertSheet(name);
  sh.appendRow(headers);
  sh.setFrozenRows(1);
  return sh;
}

function initUsers(ss) {
  const sh = initSheet(ss, CONFIG.SHEET_NAME_USERS, [
    'username', 'password_hash', 'nama', 'role', 'instansi', 'wilayah', 'aktif', 'terakhir_masuk'
  ]);
  // Default super admin: admin / AdminBersatu2026!
  const defaultSalt = 'SALT_KALTARA_';
  const defaultPass = Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, defaultSalt + 'AdminBersatu2026!'));
  sh.appendRow(['admin', defaultPass, 'Super Administrator Kanwil', 'Super Admin Kanwil', 'Kanwil Kemenag Kaltara', 'Semua Wilayah', 'Ya', '']);
  return sh;
}

/* ================= AUTHENTICATION ================= */
function hashPw(pw) {
  return Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, 'SALT_KALTARA_' + pw));
}

function apiLogin(username, password) {
  try {
    const db = getDb();
    const data = db.users.getDataRange().getValues();
    const u = username.trim().toLowerCase();
    const pHash = hashPw(password);

    for (let i = 1; i < data.length; i++) {
      const [un, hash, nama, role, instansi, wilayah, aktif] = data[i];
      if (String(un).toLowerCase() === u && hash === pHash) {
        if (aktif !== 'Ya') return { error: 'Akun Anda dinonaktifkan. Hubungi administrator.' };

        const userObj = { un, nama, role, instansi, wilayah };
        const token = signToken_({
          u: un,
          exp: new Date().getTime() + (CONFIG.SESSION_DURATION_HOURS * 3600 * 1000)
        });

        db.users.getRange(i + 1, 8).setValue(new Date().toISOString());
        logAudit(un, 'LOGIN', 'Berhasil login ke sistem');

        return { data: { tok: token, user: userObj } };
      }
    }
    return { error: 'Username atau password tidak sesuai.' };
  } catch (err) {
    return { error: 'Terjadi kesalahan sistem saat proses otentikasi.' };
  }
}

/* Token sesi ditandatangani HMAC-SHA256; kunci dibuat otomatis di Script Properties.
   Tanpa ini, token cukup base64 dan siapa pun dapat memalsukan sesi 'admin'. */
function sessionKey_() {
  const p = PropertiesService.getScriptProperties();
  let k = p.getProperty('SESSION_SECRET');
  if (!k) { k = Utilities.getUuid() + Utilities.getUuid(); p.setProperty('SESSION_SECRET', k); }
  return k;
}
function signToken_(payload) {
  const body = Utilities.base64EncodeWebSafe(JSON.stringify(payload));
  return body + '.' + Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(body, sessionKey_()));
}
function readToken_(token) {
  const parts = String(token).split('.');
  const ok = Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(parts[0], sessionKey_()));
  if (parts.length !== 2 || parts[1] !== ok) throw new Error('Token tidak valid');
  return JSON.parse(Utilities.newBlob(Utilities.base64DecodeWebSafe(parts[0])).getDataAsString());
}

function verifyToken(token) {
  if (!token) throw new Error('SESSION|' + 'Sesi kedaluwarsa. Silakan masuk kembali.');
  try {
    const raw = readToken_(token);
    if (new Date().getTime() > raw.exp) throw new Error('Expired');

    const db = getDb();
    const data = db.users.getDataRange().getValues();
    for (let i = 1; i < data.length; i++) {
      if (data[i][0] === raw.u && data[i][6] === 'Ya') {
        return {
          un: data[i][0],
          nama: data[i][2],
          role: data[i][3],
          instansi: data[i][4],
          wilayah: data[i][5]
        };
      }
    }
    throw new Error('Not found');
  } catch (e) {
    throw new Error('SESSION|' + 'Sesi tidak valid atau telah berakhir.');
  }
}

function apiMe(tok) {
  const user = verifyToken(tok);
  return { data: user };
}

function apiLogout(tok) {
  try {
    const u = verifyToken(tok);
    logAudit(u.un, 'LOGOUT', 'User keluar');
  } catch (e) {}
  return { data: true };
}

function logAudit(user, aksi, detail) {
  try {
    const db = getDb();
    db.logs.appendRow([new Date().toISOString(), user, aksi, detail, 'AppsScript']);
  } catch(e){}
}

/* ================= LAPORAN CRUD ================= */
function genId(wil) {
  const code = {
    'Kota Tarakan': 'TRK',
    'Kabupaten Bulungan': 'BLG',
    'Kabupaten Malinau': 'MLN',
    'Kabupaten Nunukan': 'NNK',
    'Kabupaten Tana Tidung': 'KTT'
  }[wil] || 'KLT';
  const rand = Math.floor(100000 + Math.random() * 900000);
  return `BST-${code}-${rand}`;
}

function genTrackingToken() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let t = '';
  for (let i = 0; i < 8; i++) t += chars.charAt(Math.floor(Math.random() * chars.length));
  return t;
}

function uploadFilesToDrive(files, id) {
  if (!files || !files.length) return [];
  let folder;
  const folders = DriveApp.getFoldersByName(CONFIG.FOLDER_LAMPIRAN);
  if (folders.hasNext()) {
    folder = folders.next();
  } else {
    folder = DriveApp.createFolder(CONFIG.FOLDER_LAMPIRAN);
  }

  return files.map((f, idx) => {
    const blob = Utilities.newBlob(Utilities.base64Decode(f.b64), f.mime, `${id}_${idx + 1}_${f.name}`);
    const file = folder.createFile(blob);
    return { id: file.getId(), n: f.name, m: f.mime };
  });
}

function apiSubmit(data, tok) {
  try {
    let authUser = null;
    if (tok) {
      try { authUser = verifyToken(tok); } catch(e){}
    }

    const db = getDb();
    const id = genId(data.wilayah);
    const trackingToken = genTrackingToken();
    const filesMeta = uploadFilesToDrive(data.files || [], id);

    const timeline = [{
      ke: 'Laporan Dibuat',
      ews: '',
      waktu: new Date().toISOString(),
      oleh: authUser ? authUser.nama : 'Masyarakat (Publik)',
      catatan: 'Laporan masuk ke sistem.'
    }];

    db.laporan.appendRow([
      id,
      new Date().toISOString(),
      data.kategori,
      data.urgensi || 'Sedang',
      data.judul,
      data.deskripsi,
      data.kejadian,
      data.wilayah,
      data.kecamatan || '',
      data.desa || '',
      data.alamat || '',
      data.lat || '',
      data.lng || '',
      authUser ? `[Internal] ${authUser.nama}` : (data.nama || 'Anonim'),
      authUser ? `[Internal] ${authUser.instansi}` : (data.kontak || '-'),
      trackingToken,
      'Baru',
      '', // EWS
      '', // PJ
      'Laporan telah diterima oleh sistem dan sedang menunggu verifikasi.',
      JSON.stringify(filesMeta),
      JSON.stringify(timeline)
    ]);

    logAudit(authUser ? authUser.un : 'Publik', 'CREATE_REPORT', `ID: ${id}`);
    return { data: { id, token: trackingToken } };
  } catch (err) {
    return { error: 'Gagal mengirim laporan: ' + err.message };
  }
}

function apiCheckStatus(id, token) {
  const db = getDb();
  const rows = db.laporan.getDataRange().getValues();
  for (let i = 1; i < rows.length; i++) {
    const r = rows[i];
    if (String(r[0]).trim().toUpperCase() === String(id).trim().toUpperCase() &&
        String(r[15]).trim().toUpperCase() === String(token).trim().toUpperCase()) {
      
      const stMap = { 'Baru': 0, 'Diverifikasi': 1, 'Didisposisi': 2, 'Dalam Penanganan': 2, 'Selesai': 3 };
      return {
        data: {
          id: r[0],
          status: r[16],
          tahap: stMap[r[16]] !== undefined ? stMap[r[16]] : 1,
          waktu: r[1],
          pesan: r[19] || 'Laporan dalam proses pantauan petugas.'
        }
      };
    }
  }
  return { error: 'Kombinasi ID laporan dan kode pelacakan tidak ditemukan.' };
}

function isRoleAllowed(user, targetWilayah) {
  if (['Super Admin Kanwil', 'Administrator Sistem'].includes(user.role)) return true;
  return user.wilayah === targetWilayah;
}

function apiDashboard(tok, filter) {
  const user = verifyToken(tok);
  const db = getDb();
  const rows = db.laporan.getDataRange().getValues();
  filter = filter || {};

  const kpi = { total: 0, Hijau: 0, Kuning: 0, Merah: 0, belum: 0 };
  const wil = {};
  const kat = {};
  const terbaru = [];

  for (let i = rows.length - 1; i >= 1; i--) {
    const r = rows[i];
    const rWil = r[7];
    const rKat = r[2];
    const rEws = r[17];
    const rWaktu = r[1];

    if (!isRoleAllowed(user, rWil)) continue;
    if (filter.wilayah && rWil !== filter.wilayah) continue;
    if (filter.kategori && rKat !== filter.kategori) continue;
    if (filter.ews && (filter.ews === '-' ? rEws !== '' : rEws !== filter.ews)) continue;

    kpi.total++;
    if (rEws === 'Hijau') kpi.Hijau++;
    else if (rEws === 'Kuning') kpi.Kuning++;
    else if (rEws === 'Merah') kpi.Merah++;
    else kpi.belum++;

    if (!wil[rWil]) wil[rWil] = { total: 0, Hijau: 0, Kuning: 0, Merah: 0 };
    wil[rWil].total++;
    if (rEws) wil[rWil][rEws] = (wil[rWil][rEws] || 0) + 1;

    kat[rKat] = (kat[rKat] || 0) + 1;

    if (terbaru.length < 5) {
      terbaru.push({
        id: r[0],
        waktu: rWaktu,
        kategori: rKat,
        judul: r[4],
        wilayah: rWil,
        status: r[16],
        ews: rEws
      });
    }
  }

  return {
    data: {
      kpi, wil, kat, terbaru,
      updated: new Date().toISOString()
    }
  };
}

function apiReports(tok, filter, page, size, sort, dir) {
  const user = verifyToken(tok);
  const db = getDb();
  const rows = db.laporan.getDataRange().getValues();
  filter = filter || {};
  page = page || 1;
  size = size || 15;

  let filtered = [];
  for (let i = 1; i < rows.length; i++) {
    const r = rows[i];
    const item = {
      id: r[0], waktu: r[1], kategori: r[2], urgensi: r[3], judul: r[4],
      wilayah: r[7], status: r[16], ews: r[17]
    };

    if (!isRoleAllowed(user, item.wilayah)) continue;
    if (filter.q) {
      const q = filter.q.toLowerCase();
      if (!item.id.toLowerCase().includes(q) && !item.judul.toLowerCase().includes(q)) continue;
    }
    if (filter.wilayah && item.wilayah !== filter.wilayah) continue;
    if (filter.kategori && item.kategori !== filter.kategori) continue;
    if (filter.ews && (filter.ews === '-' ? item.ews !== '' : item.ews !== filter.ews)) continue;
    if (filter.status && item.status !== filter.status) continue;

    filtered.push(item);
  }

  filtered.sort((a, b) => {
    let va = a[sort || 'waktu'], vb = b[sort || 'waktu'];
    if (dir === 'asc') return va > vb ? 1 : -1;
    return va < vb ? 1 : -1;
  });

  const start = (page - 1) * size;
  const paginated = filtered.slice(start, start + size);

  return {
    data: {
      rows: paginated,
      total: filtered.length,
      page,
      size
    }
  };
}

function apiDetail(tok, id) {
  const user = verifyToken(tok);
  const db = getDb();
  const rows = db.laporan.getDataRange().getValues();

  for (let i = 1; i < rows.length; i++) {
    const r = rows[i];
    if (r[0] === id) {
      if (!isRoleAllowed(user, r[7])) throw new Error('Akses ditolak untuk wilayah ini.');

      let lampiran = [], timeline = [];
      try { lampiran = JSON.parse(r[20] || '[]'); } catch(e){}
      try { timeline = JSON.parse(r[21] || '[]'); } catch(e){}

      return {
        data: {
          id: r[0], waktu: r[1], kategori: r[2], urgensi: r[3], judul: r[4],
          deskripsi: r[5], kejadian: r[6], wilayah: r[7], kecamatan: r[8],
          desa: r[9], alamat: r[10], lat: r[11], lng: r[12],
          pelapor: r[13], kontak: r[14], status: r[16], ews: r[17],
          pj: r[18], pesan: r[19], lampiran, timeline,
          bolehUbah: true,
          sumber: r[13].startsWith('[Internal]') ? 'Internal Petugas' : 'Masyarakat'
        }
      };
    }
  }
  return { error: 'Laporan tidak ditemukan.' };
}

function apiUpdate(tok, id, payload) {
  const user = verifyToken(tok);
  const db = getDb();
  const rows = db.laporan.getDataRange().getValues();

  for (let i = 1; i < rows.length; i++) {
    const r = rows[i];
    if (r[0] === id) {
      if (!isRoleAllowed(user, r[7])) throw new Error('Akses ditolak.');

      let timeline = [];
      try { timeline = JSON.parse(r[21] || '[]'); } catch(e){}

      timeline.push({
        ke: payload.status,
        ews: payload.ews,
        waktu: new Date().toISOString(),
        oleh: `${user.nama} (${user.role})`,
        catatan: payload.catatan || 'Status diperbarui.'
      });

      const rowIdx = i + 1;
      db.laporan.getRange(rowIdx, 17).setValue(payload.status);
      db.laporan.getRange(rowIdx, 18).setValue(payload.ews);
      if (payload.pj !== undefined) db.laporan.getRange(rowIdx, 19).setValue(payload.pj);
      if (payload.pesan !== undefined) db.laporan.getRange(rowIdx, 20).setValue(payload.pesan);
      db.laporan.getRange(rowIdx, 22).setValue(JSON.stringify(timeline));

      logAudit(user.un, 'UPDATE_STATUS', `ID ${id} diubah ke ${payload.status} EWS:${payload.ews}`);
      return { data: true };
    }
  }
  return { error: 'Laporan tidak ditemukan.' };
}

function apiMap(tok, filter) {
  const user = verifyToken(tok);
  const db = getDb();
  const rows = db.laporan.getDataRange().getValues();
  filter = filter || {};

  const pts = [];
  for (let i = 1; i < rows.length; i++) {
    const r = rows[i];
    if (!r[11] || !r[12]) continue;
    if (!isRoleAllowed(user, r[7])) continue;
    if (filter.wilayah && r[7] !== filter.wilayah) continue;
    if (filter.ews && (filter.ews === '-' ? r[17] !== '' : r[17] !== filter.ews)) continue;
    if (filter.status && r[16] !== filter.status) continue;

    pts.push({
      id: r[0], lat: parseFloat(r[11]), lng: parseFloat(r[12]),
      judul: r[4], wilayah: r[7], kategori: r[2], ews: r[17],
      status: r[16], waktu: r[1]
    });
  }
  return { data: { pts, updated: new Date().toISOString() } };
}

function apiLampiran(tok, id, index) {
  const user = verifyToken(tok);
  const db = getDb();
  const rows = db.laporan.getDataRange().getValues();

  for (let i = 1; i < rows.length; i++) {
    if (rows[i][0] === id) {
      if (!isRoleAllowed(user, rows[i][7])) throw new Error('Akses ditolak.');
      const lampiran = JSON.parse(rows[i][20] || '[]');
      const f = lampiran[index];
      if (!f) throw new Error('Lampiran tidak ditemukan.');

      const file = DriveApp.getFileById(f.id);
      return {
        data: {
          n: f.n,
          m: f.m,
          data: Utilities.base64Encode(file.getBlob().getBytes())
        }
      };
    }
  }
  throw new Error('Data laporan tidak ditemukan.');
}

function apiNotif(tok) {
  const user = verifyToken(tok);
  const db = getDb();
  const rows = db.laporan.getDataRange().getValues();

  const items = [];
  let baru = 0;
  for (let i = rows.length - 1; i >= 1 && items.length < 10; i--) {
    const r = rows[i];
    if (!isRoleAllowed(user, r[7])) continue;
    if (r[16] === 'Baru' || r[17] === 'Merah') {
      if (r[16] === 'Baru') baru++;
      items.push({
        id: r[0],
        teks: `[${r[7]}] ${r[4]}`,
        prioritas: r[17] === 'Merah' ? 'DARURAT' : (r[16] === 'Baru' ? 'BARU' : 'INFO'),
        waktu: r[1],
        baru: r[16] === 'Baru'
      });
    }
  }
  return { data: { items, baru } };
}

function apiMediaPublik() {
  return {
    data: [
      {
        jenis: 'Artikel',
        kategori: 'Edukasi',
        judul: 'Merawat Kerukunan Lintas Etnis & Agama di Bumi Benuanta',
        ringkasan: 'Menengok kearifan lokal masyarakat Kaltara dalam memelihara toleransi antar-pemeluk agama.',
        tanggal: '24 Mei 2026',
        url: 'https://kemenag.go.id'
      },
      {
        jenis: 'Video',
        kategori: 'Dialog Kerukunan',
        judul: 'Pesan Damai dari Perbatasan: FKUB Kalimantan Utara',
        ringkasan: 'Dokumentasi temu tokoh agama se-Kaltara dalam membangun kesepahaman bersama.',
        tanggal: '18 Mei 2026',
        url: ''
      },
      {
        jenis: 'Infografis',
        kategori: 'Panduan',
        judul: 'Alur EWS BERSATU: Deteksi Cepat Potensi Konflik Sosial',
        ringkasan: 'Langkah mudah melapor dan merespons peringatan dini di tingkat RT hingga Kabupaten.',
        tanggal: '10 Mei 2026',
        url: ''
      }
    ]
  };
}

function apiUsers(tok) {
  const user = verifyToken(tok);
  if (!['Super Admin Kanwil', 'Administrator Sistem'].includes(user.role)) throw new Error('Hak akses ditolak.');

  const db = getDb();
  const rows = db.users.getDataRange().getValues();
  const users = [];
  for (let i = 1; i < rows.length; i++) {
    users.push({
      un: rows[i][0],
      nama: rows[i][2],
      role: rows[i][3],
      instansi: rows[i][4],
      wilayah: rows[i][5],
      aktif: rows[i][6],
      masuk: rows[i][7]
    });
  }
  return { data: users };
}

function apiSaveUser(tok, u) {
  const user = verifyToken(tok);
  if (!['Super Admin Kanwil', 'Administrator Sistem'].includes(user.role)) throw new Error('Hak akses ditolak.');

  const db = getDb();
  const rows = db.users.getDataRange().getValues();
  let rowIdx = -1;

  for (let i = 1; i < rows.length; i++) {
    if (rows[i][0].toLowerCase() === u.un.trim().toLowerCase()) {
      rowIdx = i + 1;
      break;
    }
  }

  if (rowIdx > 0) {
    db.users.getRange(rowIdx, 3).setValue(u.nama);
    db.users.getRange(rowIdx, 4).setValue(u.role);
    db.users.getRange(rowIdx, 5).setValue(u.instansi);
    db.users.getRange(rowIdx, 6).setValue(u.wilayah);
    return { data: { success: true } };
  } else {
    const tempPass = 'Bst' + Math.floor(100000 + Math.random() * 900000) + '!';
    db.users.appendRow([
      u.un.trim().toLowerCase(),
      hashPw(tempPass),
      u.nama,
      u.role,
      u.instansi,
      u.wilayah,
      'Ya',
      ''
    ]);
    return { data: { temp: tempPass } };
  }
}

function apiToggleUser(tok, un) {
  const user = verifyToken(tok);
  if (!['Super Admin Kanwil', 'Administrator Sistem'].includes(user.role)) throw new Error('Hak akses ditolak.');

  const db = getDb();
  const rows = db.users.getDataRange().getValues();
  for (let i = 1; i < rows.length; i++) {
    if (rows[i][0] === un) {
      const cur = rows[i][6];
      const next = cur === 'Ya' ? 'Tidak' : 'Ya';
      db.users.getRange(i + 1, 7).setValue(next);
      return { data: true };
    }
  }
  throw new Error('User tidak ditemukan.');
}