/**
 * Arsip Digital SMP Negeri 3 Suwawa - backend Google Apps Script (satu file).
 * Bagian: Config, Utils, Db, Drive, Auth, Users, Resources, Dashboard, Router, Setup.
 */

// ==================== CONFIG ====================
/**
 * Config.gs - konfigurasi global, skema sheet, dan definisi resource arsip.
 */

var APP = {
  NAME: 'Arsip Digital SMP Negeri 3 Suwawa',
  VERSION: '1.0.0',
  SESSION_TTL: 6 * 60 * 60,        // detik (maks CacheService = 21600)
  MAX_LOGIN_FAIL: 5,
  LOCK_SECONDS: 15 * 60,
  MAX_FILE_BYTES: 8 * 1024 * 1024, // 8 MB
  MAX_FOTO_CHARS: 48000,           // batas karakter data URL foto profil di sel Sheet
  PAGE_SIZE_DEFAULT: 10,
  PAGE_SIZE_MAX: 100,
  HASH_ROUNDS: 1000
};

var ROLES = { ADMIN: 'admin', GURU: 'guru' };

/** Ekstensi file yang diizinkan -> mime type (mime ditentukan server, bukan klien). */
var ALLOWED_FILES = {
  pdf: 'application/pdf',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xls: 'application/vnd.ms-excel',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  ppt: 'application/vnd.ms-powerpoint',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png'
};

var PREVIEW_CONVERT = {
  'application/msword': 'application/vnd.google-apps.document',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'application/vnd.google-apps.document',
  'application/vnd.ms-excel': 'application/vnd.google-apps.spreadsheet',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'application/vnd.google-apps.spreadsheet',
  'application/vnd.ms-powerpoint': 'application/vnd.google-apps.presentation',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation': 'application/vnd.google-apps.presentation'
};

var FILE_COLS = ['file_id', 'file_name', 'mime', 'size'];
var META_COLS = ['uploader_id', 'uploader_nama', 'created_at', 'updated_at'];

var SIFAT = ['Biasa', 'Penting', 'Segera', 'Rahasia'];
var RE_TAHUN_AJARAN = /^\d{4}\/\d{4}$/;
var RE_DATE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Definisi resource arsip.
 *  fields   : kolom yang boleh diisi klien (req, max, enum, pattern)
 *  search   : kolom yang dicari oleh parameter q
 *  filters  : kolom yang boleh difilter persis
 *  read/write : role yang diizinkan
 *  ownOnly  : guru hanya boleh akses record miliknya (uploader_id)
 */
var RESOURCES = {
  modul: {
    sheet: 'Modul',
    folder: 'MODUL',
    label: 'Arsip Modul',
    fields: {
      judul: { req: true, max: 200 },
      mapel: { req: true, max: 100 },
      kelas: { req: true, max: 20 },
      semester: { req: true, enum: ['Ganjil', 'Genap'] },
      tahun_ajaran: { req: true, pattern: RE_TAHUN_AJARAN, msg: 'Format tahun ajaran: 2025/2026' },
      deskripsi: { max: 2000 }
    },
    search: ['judul', 'mapel', 'deskripsi', 'uploader_nama'],
    filters: ['mapel', 'kelas', 'semester', 'tahun_ajaran'],
    read: [ROLES.ADMIN, ROLES.GURU],
    write: [ROLES.ADMIN, ROLES.GURU],
    ownOnly: { read: false, write: true }
  },
  nilai: {
    sheet: 'Nilai',
    folder: 'NILAI',
    label: 'Arsip Nilai',
    fields: {
      mapel: { req: true, max: 100 },
      kelas: { req: true, max: 20 },
      semester: { req: true, enum: ['Ganjil', 'Genap'] },
      tahun_ajaran: { req: true, pattern: RE_TAHUN_AJARAN, msg: 'Format tahun ajaran: 2025/2026' },
      jenis: { req: true, enum: ['Harian', 'UTS', 'UAS', 'Tugas', 'Praktik', 'Rapor', 'Lainnya'] },
      keterangan: { max: 2000 }
    },
    search: ['mapel', 'kelas', 'keterangan', 'uploader_nama'],
    filters: ['mapel', 'kelas', 'semester', 'tahun_ajaran', 'jenis'],
    read: [ROLES.ADMIN, ROLES.GURU],
    write: [ROLES.ADMIN, ROLES.GURU],
    ownOnly: { read: true, write: true }   // nilai bersifat sensitif: guru hanya lihat miliknya
  },
  suratmasuk: {
    sheet: 'SuratMasuk',
    folder: 'SURAT_MASUK',
    label: 'Surat Masuk',
    fields: {
      no_agenda: { max: 50 },
      no_surat: { req: true, max: 100 },
      tanggal_surat: { req: true, pattern: RE_DATE, msg: 'Format tanggal: YYYY-MM-DD' },
      tanggal_terima: { req: true, pattern: RE_DATE, msg: 'Format tanggal: YYYY-MM-DD' },
      pengirim: { req: true, max: 200 },
      perihal: { req: true, max: 300 },
      sifat: { req: true, enum: SIFAT },
      keterangan: { max: 2000 }
    },
    search: ['no_agenda', 'no_surat', 'pengirim', 'perihal', 'keterangan'],
    filters: ['sifat'],
    read: [ROLES.ADMIN, ROLES.GURU],
    write: [ROLES.ADMIN],
    ownOnly: { read: false, write: false }
  },
  suratkeluar: {
    sheet: 'SuratKeluar',
    folder: 'SURAT_KELUAR',
    label: 'Surat Keluar',
    fields: {
      no_surat: { req: true, max: 100 },
      tanggal_surat: { req: true, pattern: RE_DATE, msg: 'Format tanggal: YYYY-MM-DD' },
      tujuan: { req: true, max: 200 },
      perihal: { req: true, max: 300 },
      sifat: { req: true, enum: SIFAT },
      keterangan: { max: 2000 }
    },
    search: ['no_surat', 'tujuan', 'perihal', 'keterangan'],
    filters: ['sifat'],
    read: [ROLES.ADMIN, ROLES.GURU],
    write: [ROLES.ADMIN],
    ownOnly: { read: false, write: false }
  }
};

/** Skema kolom semua sheet (urutan = urutan kolom). */
function buildSchemas_() {
  var schemas = {
    Users: ['id', 'username', 'nama', 'nip', 'role', 'aktif', 'password_hash', 'salt', 'created_at', 'last_login', 'foto'],
    Settings: ['id', 'value', 'updated_at'],
    Log: ['id', 'waktu', 'user_id', 'username', 'aksi', 'target', 'detail']
  };
  Object.keys(RESOURCES).forEach(function (key) {
    var r = RESOURCES[key];
    schemas[r.sheet] = ['id'].concat(Object.keys(r.fields), FILE_COLS, META_COLS);
  });
  return schemas;
}

var SCHEMAS = buildSchemas_();

/** Nama folder Drive per resource. */
var FOLDER_NAMES = {
  MODUL: 'Arsip Modul',
  NILAI: 'Arsip Nilai',
  SURAT_MASUK: 'Surat Masuk',
  SURAT_KELUAR: 'Surat Keluar'
};

// ==================== UTILS ====================
/**
 * Utils.gs - helper umum: error, respon JSON, properti, validasi.
 */

class AppError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function prop_(key) {
  var v = PropertiesService.getScriptProperties().getProperty(key);
  if (!v) throw new AppError('SERVER', 'Belum setup. Jalankan setup() terlebih dulu (properti ' + key + ' kosong).');
  return v;
}

function nowIso_() {
  return Utilities.formatDate(new Date(), 'Asia/Makassar', "yyyy-MM-dd'T'HH:mm:ss");
}

function newId_() {
  return Utilities.getUuid().replace(/-/g, '').substring(0, 16);
}

function str_(v) {
  return v === undefined || v === null ? '' : String(v).trim();
}

/** Validasi data klien berdasarkan definisi fields. partial=true: hanya validasi field yang dikirim. */
function validateFields_(fields, data, partial) {
  var out = {};
  Object.keys(fields).forEach(function (name) {
    var rule = fields[name];
    var has = Object.prototype.hasOwnProperty.call(data, name);
    if (partial && !has) return;
    var val = str_(data[name]);
    if (rule.req && !val) throw new AppError('VALIDATION', 'Field "' + name + '" wajib diisi.');
    if (val) {
      if (rule.max && val.length > rule.max) throw new AppError('VALIDATION', 'Field "' + name + '" maksimal ' + rule.max + ' karakter.');
      if (rule.enum && rule.enum.indexOf(val) < 0) throw new AppError('VALIDATION', 'Field "' + name + '" harus salah satu dari: ' + rule.enum.join(', ') + '.');
      if (rule.pattern && !rule.pattern.test(val)) throw new AppError('VALIDATION', rule.msg || 'Format field "' + name + '" tidak valid.');
    }
    out[name] = val;
  });
  return out;
}

// ==================== DB ====================
/**
 * Db.gs - lapisan akses Spreadsheet sebagai database.
 * Semua kolom disimpan sebagai teks ('@') supaya tanggal/angka tidak berubah format
 * dan nilai berawalan "=" tidak dievaluasi sebagai formula.
 */

var Db = {
  sheet: function (name) {
    var ss = SpreadsheetApp.openById(prop_('SPREADSHEET_ID'));
    var s = ss.getSheetByName(name);
    var cols = SCHEMAS[name];
    if (!s && cols) {
      s = ss.insertSheet(name);
      s.getRange(1, 1, s.getMaxRows(), cols.length).setNumberFormat('@');
      s.getRange(1, 1, 1, cols.length).setValues([cols]).setFontWeight('bold').setBackground('#e8f0fe');
      s.setFrozenRows(1);
      return s;
    }
    if (!s) throw new AppError('SERVER', 'Sheet tidak ditemukan: ' + name);
    if (cols && s.getLastRow() >= 1) {
      var head = s.getRange(1, 1, 1, Math.max(s.getLastColumn(), cols.length)).getValues()[0];
      for (var i = 0; i < cols.length; i++) {
        if (String(head[i] || '') !== cols[i]) {
          s.getRange(1, i + 1).setValue(cols[i]).setFontWeight('bold').setBackground('#e8f0fe');
          s.getRange(1, i + 1, s.getMaxRows(), 1).setNumberFormat('@');
        }
      }
    }
    return s;
  },

  all: function (name) {
    var cols = SCHEMAS[name];
    var values = Db.sheet(name).getDataRange().getValues();
    var out = [];
    for (var i = 1; i < values.length; i++) {
      if (!values[i][0]) continue;
      var obj = {};
      for (var c = 0; c < cols.length; c++) obj[cols[c]] = values[i][c] === undefined ? '' : String(values[i][c]);
      out.push(obj);
    }
    return out;
  },

  findById: function (name, id) {
    var rows = Db.all(name);
    for (var i = 0; i < rows.length; i++) if (rows[i].id === id) return rows[i];
    return null;
  },

  insert: function (name, obj) {
    var cols = SCHEMAS[name];
    Db.withLock_(function () {
      var s = Db.sheet(name);
      var row = s.getLastRow() + 1;
      var range = s.getRange(row, 1, 1, cols.length);
      range.setNumberFormat('@');
      range.setValues([cols.map(function (c) { return obj[c] === undefined ? '' : obj[c]; })]);
    });
    return obj;
  },

  update: function (name, id, patch) {
    var cols = SCHEMAS[name];
    var result = null;
    Db.withLock_(function () {
      var s = Db.sheet(name);
      var ids = s.getRange(1, 1, s.getLastRow(), 1).getValues();
      for (var i = 1; i < ids.length; i++) {
        if (String(ids[i][0]) === id) {
          var range = s.getRange(i + 1, 1, 1, cols.length);
          var current = range.getValues()[0];
          var obj = {};
          cols.forEach(function (c, idx) {
            obj[c] = Object.prototype.hasOwnProperty.call(patch, c) ? patch[c] : String(current[idx]);
          });
          range.setNumberFormat('@');
          range.setValues([cols.map(function (c) { return obj[c]; })]);
          result = obj;
          return;
        }
      }
    });
    if (!result) throw new AppError('NOT_FOUND', 'Data tidak ditemukan.');
    return result;
  },

  remove: function (name, id) {
    var removed = false;
    Db.withLock_(function () {
      var s = Db.sheet(name);
      var ids = s.getRange(1, 1, s.getLastRow(), 1).getValues();
      for (var i = 1; i < ids.length; i++) {
        if (String(ids[i][0]) === id) {
          s.deleteRow(i + 1);
          removed = true;
          return;
        }
      }
    });
    if (!removed) throw new AppError('NOT_FOUND', 'Data tidak ditemukan.');
  },

  withLock_: function (fn) {
    var lock = LockService.getScriptLock();
    if (!lock.tryLock(20000)) throw new AppError('BUSY', 'Server sibuk, coba lagi.');
    try { fn(); } finally { lock.releaseLock(); }
  }
};

var Audit = {
  log: function (user, aksi, target, detail) {
    try {
      Db.insert('Log', {
        id: newId_(),
        waktu: nowIso_(),
        user_id: user ? user.id : '',
        username: user ? user.username : '',
        aksi: aksi,
        target: target || '',
        detail: detail ? String(detail).substring(0, 500) : ''
      });
    } catch (e) { /* log tidak boleh menggagalkan aksi utama */ }
  }
};

// ==================== DRIVE ====================
/**
 * Drive.gs - penyimpanan file arsip di Google Drive.
 * File bersifat privat (tidak dibagikan). Unduhan lewat action *.download dengan cek role.
 */

var Files = {
  folder: function (key) {
    return DriveApp.getFolderById(prop_('FOLDER_' + key));
  },

  /** file: { name, base64 }. Return { file_id, file_name, mime, size }. */
  save: function (folderKey, file) {
    if (!file || !file.name || !file.base64) throw new AppError('VALIDATION', 'File wajib diunggah.');
    var name = str_(file.name).replace(/[\\\/:*?"<>|]/g, '_').substring(0, 150);
    var m = /\.([A-Za-z0-9]+)$/.exec(name);
    var ext = m ? m[1].toLowerCase() : '';
    if (!ALLOWED_FILES[ext]) throw new AppError('VALIDATION', 'Tipe file tidak diizinkan. Boleh: ' + Object.keys(ALLOWED_FILES).join(', ') + '.');
    var b64 = String(file.base64).replace(/^data:[^;]+;base64,/, '');
    var bytes;
    try { bytes = Utilities.base64Decode(b64); } catch (e) { throw new AppError('VALIDATION', 'Data file rusak.'); }
    if (!bytes.length) throw new AppError('VALIDATION', 'File kosong.');
    if (bytes.length > APP.MAX_FILE_BYTES) throw new AppError('VALIDATION', 'Ukuran file maksimal ' + (APP.MAX_FILE_BYTES / 1048576) + ' MB.');
    var mime = ALLOWED_FILES[ext];
    var stamp = Utilities.formatDate(new Date(), 'Asia/Makassar', 'yyyyMMdd_HHmmss');
    var driveFile = Files.folder(folderKey).createFile(Utilities.newBlob(bytes, mime, stamp + '_' + name));
    return { file_id: driveFile.getId(), file_name: name, mime: mime, size: String(bytes.length) };
  },

  trash: function (fileId) {
    if (!fileId) return;
    try { DriveApp.getFileById(fileId).setTrashed(true); } catch (e) { /* sudah hilang */ }
  },

  /** Konversi Word/Excel/PowerPoint ke PDF (file asli tetap privat; salinan sementara dihapus). */
  preview: function (fileId, mime) {
    var target = PREVIEW_CONVERT[mime];
    if (!target) throw new AppError('VALIDATION', 'Pratinjau tidak tersedia untuk tipe file ini.');
    var copy = null;
    try {
      copy = Drive.Files.copy({ name: 'tmp_preview_' + newId_(), mimeType: target }, fileId);
      var pdf = DriveApp.getFileById(copy.id).getAs('application/pdf');
      return Utilities.base64Encode(pdf.getBytes());
    } catch (e) {
      console.error('Preview gagal: ' + e);
      throw new AppError('PREVIEW', 'Pratinjau gagal: ' + e.message + ' (cek layanan Drive v3 aktif dan izin sudah disetujui).');
    } finally {
      if (copy && copy.id) { try { Drive.Files.remove(copy.id); } catch (e2) { /* abaikan */ } }
    }
  },

  read: function (fileId) {
    var blob = DriveApp.getFileById(fileId).getBlob();
    return Utilities.base64Encode(blob.getBytes());
  }
};

// ==================== AUTH ====================
/**
 * Auth.gs - login, sesi (token di CacheService), hash password.
 */

var Auth = {
  hash: function (password, salt) {
    var h = salt + password;
    for (var i = 0; i < APP.HASH_ROUNDS; i++) {
      var bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, h + salt);
      h = Utilities.base64Encode(bytes);
    }
    return h;
  },

  newSalt: function () {
    return Utilities.getUuid() + Utilities.getUuid();
  },

  publicUser: function (u) {
    return { id: u.id, username: u.username, nama: u.nama, nip: u.nip, role: u.role, aktif: u.aktif === 'true', last_login: u.last_login, created_at: u.created_at, foto: u.foto || '' };
  },

  login: function (data) {
    var username = str_(data.username).toLowerCase();
    var password = String(data.password || '');
    if (!username || !password) throw new AppError('VALIDATION', 'Username dan password wajib diisi.');

    var cache = CacheService.getScriptCache();
    var failKey = 'fail_' + username;
    var fails = Number(cache.get(failKey) || 0);
    if (fails >= APP.MAX_LOGIN_FAIL) throw new AppError('LOCKED', 'Terlalu banyak percobaan gagal. Coba lagi dalam 15 menit.');

    var user = Db.all('Users').filter(function (u) { return u.username === username; })[0];
    var ok = user && user.aktif === 'true' && Auth.hash(password, user.salt) === user.password_hash;
    if (!ok) {
      cache.put(failKey, String(fails + 1), APP.LOCK_SECONDS);
      Audit.log(null, 'login_gagal', username);
      throw new AppError('AUTH', 'Username atau password salah.');
    }
    cache.remove(failKey);

    var token = Utilities.getUuid() + Utilities.getUuid().replace(/-/g, '');
    cache.put('sess_' + token, user.id, APP.SESSION_TTL);
    var loginAt = nowIso_();
    Db.update('Users', user.id, { last_login: loginAt });
    user.last_login = loginAt;
    Audit.log(user, 'login', 'Users', '');
    return { token: token, expires_in: APP.SESSION_TTL, user: Auth.publicUser(user) };
  },

  /** Validasi token; selalu baca ulang user supaya akun nonaktif/ganti role langsung berlaku. */
  requireSession: function (token) {
    if (!token) throw new AppError('AUTH', 'Sesi tidak valid. Silakan login.');
    var userId = CacheService.getScriptCache().get('sess_' + token);
    if (!userId) throw new AppError('AUTH', 'Sesi berakhir. Silakan login kembali.');
    var user = Db.findById('Users', userId);
    if (!user || user.aktif !== 'true') throw new AppError('AUTH', 'Akun tidak aktif.');
    return user;
  },

  logout: function (token) {
    if (token) CacheService.getScriptCache().remove('sess_' + token);
    return { loggedOut: true };
  },

  checkPasswordPolicy: function (pw) {
    if (!pw || pw.length < 8) throw new AppError('VALIDATION', 'Password minimal 8 karakter.');
    if (!/[A-Za-z]/.test(pw) || !/\d/.test(pw)) throw new AppError('VALIDATION', 'Password harus mengandung huruf dan angka.');
  },

  updateProfile: function (user, data) {
    var nama = str_(data.nama);
    if (!nama || nama.length > 100) throw new AppError('VALIDATION', 'Nama wajib diisi (maks 100 karakter).');
    var nip = str_(data.nip);
    if (nip.length > 30) throw new AppError('VALIDATION', 'NIP maksimal 30 karakter.');
    var patch = { nama: nama, nip: nip };
    if (data.username !== undefined) patch.username = Users.checkUsername_(data.username, user.id);
    if (data.foto !== undefined) {
      var foto = str_(data.foto);
      if (foto) {
        if (!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(foto)) {
          throw new AppError('VALIDATION', 'Format foto profil tidak valid.');
        }
        if (foto.length > APP.MAX_FOTO_CHARS) {
          throw new AppError('VALIDATION', 'Ukuran foto profil terlalu besar.');
        }
      }
      patch.foto = foto;
    }
    var updated = Db.update('Users', user.id, patch);
    Audit.log(user, 'ubah_profil', 'Users', user.id);
    return Auth.publicUser(updated);
  },

  changePassword: function (user, data) {
    if (Auth.hash(String(data.old_password || ''), user.salt) !== user.password_hash) {
      throw new AppError('AUTH', 'Password lama salah.');
    }
    Auth.checkPasswordPolicy(String(data.new_password || ''));
    var salt = Auth.newSalt();
    Db.update('Users', user.id, { salt: salt, password_hash: Auth.hash(data.new_password, salt) });
    Audit.log(user, 'ganti_password', 'Users', user.id);
    return { changed: true };
  }
};

// ==================== SETTINGS (KEPALA SEKOLAH) ====================
/**
 * Settings.gs - data pengaturan sekolah (Kepala Sekolah, tanpa akun login).
 */

var Settings = {
  getKepsek: function () {
    var row = Db.findById('Settings', 'kepsek');
    var d = {};
    if (row && row.value) {
      try { d = JSON.parse(row.value) || {}; } catch (e) { d = {}; }
    }
    return {
      nama: str_(d.nama),
      nip: str_(d.nip),
      pangkat: str_(d.pangkat),
      periode: str_(d.periode),
      foto: str_(d.foto),
      updated_at: row ? row.updated_at : ''
    };
  },

  updateKepsek: function (admin, data) {
    var cur = Settings.getKepsek();
    var nama = str_(data.nama);
    if (!nama || nama.length > 120) throw new AppError('VALIDATION', 'Nama Kepala Sekolah wajib diisi (maks 120 karakter).');
    var nip = str_(data.nip);
    if (nip.length > 35) throw new AppError('VALIDATION', 'NIP maksimal 35 karakter.');
    var pangkat = str_(data.pangkat);
    if (pangkat.length > 80) throw new AppError('VALIDATION', 'Pangkat/Golongan maksimal 80 karakter.');
    var periode = str_(data.periode);
    if (periode.length > 50) throw new AppError('VALIDATION', 'Periode menjabat maksimal 50 karakter.');

    var foto = cur.foto;
    if (data.foto !== undefined) {
      foto = str_(data.foto);
      if (foto) {
        if (!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(foto)) {
          throw new AppError('VALIDATION', 'Format foto Kepala Sekolah tidak valid.');
        }
        if (foto.length > APP.MAX_FOTO_CHARS) {
          throw new AppError('VALIDATION', 'Ukuran foto Kepala Sekolah terlalu besar.');
        }
      }
    }

    var valObj = { nama: nama, nip: nip, pangkat: pangkat, periode: periode, foto: foto };
    var now = nowIso_();
    var existing = Db.findById('Settings', 'kepsek');
    if (existing) {
      Db.update('Settings', 'kepsek', { value: JSON.stringify(valObj), updated_at: now });
    } else {
      Db.insert('Settings', { id: 'kepsek', value: JSON.stringify(valObj), updated_at: now });
    }
    Audit.log(admin, 'ubah_kepsek', 'Settings', nama);
    valObj.updated_at = now;
    return valObj;
  }
};

// ==================== USERS ====================
/**
 * Users.gs - manajemen akun (khusus admin).
 */

var Users = {
  list: function () {
    return Db.all('Users').map(Auth.publicUser);
  },

  checkUsername_: function (username, excludeId) {
    var u = str_(username).toLowerCase();
    if (!/^[a-z0-9._-]{3,30}$/.test(u)) throw new AppError('VALIDATION', 'Username 3-30 karakter: huruf kecil, angka, titik, strip, underscore.');
    if (Db.all('Users').some(function (x) { return x.username === u && x.id !== excludeId; })) {
      throw new AppError('VALIDATION', 'Username sudah dipakai.');
    }
    return u;
  },

  create: function (admin, data) {
    var username = Users.checkUsername_(data.username, '');
    var nama = str_(data.nama);
    if (!nama || nama.length > 100) throw new AppError('VALIDATION', 'Nama wajib diisi (maks 100 karakter).');
    var role = str_(data.role);
    if ([ROLES.ADMIN, ROLES.GURU].indexOf(role) < 0) throw new AppError('VALIDATION', 'Role harus admin atau guru.');
    Auth.checkPasswordPolicy(String(data.password || ''));

    var salt = Auth.newSalt();
    var user = {
      id: newId_(), username: username, nama: nama, nip: str_(data.nip).substring(0, 30), role: role,
      aktif: 'true', password_hash: Auth.hash(data.password, salt), salt: salt, created_at: nowIso_(), last_login: '', foto: ''
    };
    Db.insert('Users', user);
    Audit.log(admin, 'tambah_user', 'Users', username + ' (' + role + ')');
    return Auth.publicUser(user);
  },

  update: function (admin, data) {
    var target = Db.findById('Users', str_(data.id));
    if (!target) throw new AppError('NOT_FOUND', 'User tidak ditemukan.');
    var patch = {};
    if (data.nama !== undefined) {
      var nama = str_(data.nama);
      if (!nama || nama.length > 100) throw new AppError('VALIDATION', 'Nama wajib diisi (maks 100 karakter).');
      patch.nama = nama;
    }
    if (data.username !== undefined) patch.username = Users.checkUsername_(data.username, target.id);
    if (data.nip !== undefined) patch.nip = str_(data.nip).substring(0, 30);
    if (data.role !== undefined) {
      if ([ROLES.ADMIN, ROLES.GURU].indexOf(data.role) < 0) throw new AppError('VALIDATION', 'Role harus admin atau guru.');
      patch.role = data.role;
    }
    if (data.aktif !== undefined) patch.aktif = data.aktif ? 'true' : 'false';
    if (target.id === admin.id && (patch.aktif === 'false' || (patch.role && patch.role !== ROLES.ADMIN))) {
      throw new AppError('VALIDATION', 'Tidak boleh menonaktifkan atau menurunkan role akun sendiri.');
    }
    var updated = Db.update('Users', target.id, patch);
    Audit.log(admin, 'ubah_user', 'Users', target.username + ' ' + JSON.stringify(patch));
    return Auth.publicUser(updated);
  },

  resetPassword: function (admin, data) {
    var target = Db.findById('Users', str_(data.id));
    if (!target) throw new AppError('NOT_FOUND', 'User tidak ditemukan.');
    Auth.checkPasswordPolicy(String(data.new_password || ''));
    var salt = Auth.newSalt();
    Db.update('Users', target.id, { salt: salt, password_hash: Auth.hash(data.new_password, salt) });
    Audit.log(admin, 'reset_password', 'Users', target.username);
    return { reset: true };
  },

  remove: function (admin, data) {
    var target = Db.findById('Users', str_(data.id));
    if (!target) throw new AppError('NOT_FOUND', 'User tidak ditemukan.');
    if (target.id === admin.id) throw new AppError('VALIDATION', 'Tidak boleh menghapus akun sendiri.');
    Db.remove('Users', target.id);
    Audit.log(admin, 'hapus_user', 'Users', target.username);
    return { deleted: true };
  }
};

// ==================== RESOURCES ====================
/**
 * Resources.gs - CRUD generik untuk Modul, Nilai, Surat Masuk, Surat Keluar.
 * Aturan akses dibaca dari RESOURCES di Config.gs.
 */

var Res = {
  canRead: function (r, user, rec) {
    if (r.read.indexOf(user.role) < 0) return false;
    if (r.ownOnly.read && user.role !== ROLES.ADMIN) return rec.uploader_id === user.id;
    return true;
  },

  canWrite: function (r, user, rec) {
    if (r.write.indexOf(user.role) < 0) return false;
    if (r.ownOnly.write && user.role !== ROLES.ADMIN) return !rec || rec.uploader_id === user.id;
    return true;
  },

  visible: function (r, user) {
    if (r.read.indexOf(user.role) < 0) throw new AppError('FORBIDDEN', 'Anda tidak punya akses ke ' + r.label + '.');
    return Db.all(r.sheet).filter(function (rec) { return Res.canRead(r, user, rec); });
  },

  out: function (rec) {
    var o = {};
    Object.keys(rec).forEach(function (k) { o[k] = rec[k]; });
    o.size = Number(rec.size) || 0;
    delete o.file_id; // id Drive tidak diekspos ke klien
    return o;
  },

  load: function (r, id) {
    var rec = Db.findById(r.sheet, str_(id));
    if (!rec) throw new AppError('NOT_FOUND', 'Data tidak ditemukan.');
    return rec;
  },

  list: function (r, user, data) {
    var rows = Res.visible(r, user);

    var filters = data.filters || {};
    r.filters.forEach(function (f) {
      var v = str_(filters[f]);
      if (v) rows = rows.filter(function (rec) { return rec[f] === v; });
    });

    var q = str_(data.q).toLowerCase();
    if (q) {
      rows = rows.filter(function (rec) {
        return r.search.some(function (f) { return String(rec[f]).toLowerCase().indexOf(q) >= 0; });
      });
    }

    rows.sort(function (a, b) { return a.created_at < b.created_at ? 1 : a.created_at > b.created_at ? -1 : 0; });

    var pageSize = Math.min(Math.max(parseInt(data.pageSize, 10) || APP.PAGE_SIZE_DEFAULT, 1), APP.PAGE_SIZE_MAX);
    var total = rows.length;
    var pages = Math.max(Math.ceil(total / pageSize), 1);
    var page = Math.min(Math.max(parseInt(data.page, 10) || 1, 1), pages);
    var items = rows.slice((page - 1) * pageSize, page * pageSize).map(function (rec) {
      var o = Res.out(rec);
      o.can_write = Res.canWrite(r, user, rec);
      return o;
    });
    return { items: items, total: total, page: page, pageSize: pageSize, pages: pages };
  },

  get: function (r, user, data) {
    var rec = Res.load(r, data.id);
    if (!Res.canRead(r, user, rec)) throw new AppError('FORBIDDEN', 'Anda tidak punya akses ke data ini.');
    var o = Res.out(rec);
    o.can_write = Res.canWrite(r, user, rec);
    return o;
  },

  create: function (r, user, data) {
    if (!Res.canWrite(r, user, null)) throw new AppError('FORBIDDEN', 'Anda tidak boleh menambah ' + r.label + '.');
    var clean = validateFields_(r.fields, data, false);
    var fileInfo = Files.save(r.folder, data.file); // validasi file sebelum tulis baris
    var now = nowIso_();
    var rec = { id: newId_() };
    Object.keys(clean).forEach(function (k) { rec[k] = clean[k]; });
    Object.keys(fileInfo).forEach(function (k) { rec[k] = fileInfo[k]; });
    rec.uploader_id = user.id;
    rec.uploader_nama = user.nama;
    rec.created_at = now;
    rec.updated_at = now;
    try {
      Db.insert(r.sheet, rec);
    } catch (e) {
      Files.trash(fileInfo.file_id);
      throw e;
    }
    Audit.log(user, 'tambah', r.sheet, rec.id + ' ' + (clean.judul || clean.perihal || clean.mapel || ''));
    return Res.out(rec);
  },

  update: function (r, user, data) {
    var rec = Res.load(r, data.id);
    if (!Res.canWrite(r, user, rec)) throw new AppError('FORBIDDEN', 'Anda tidak boleh mengubah data ini.');
    var patch = validateFields_(r.fields, data, true);
    var oldFileId = null;
    if (data.file) {
      var fileInfo = Files.save(r.folder, data.file);
      Object.keys(fileInfo).forEach(function (k) { patch[k] = fileInfo[k]; });
      oldFileId = rec.file_id;
    }
    patch.updated_at = nowIso_();
    var updated;
    try {
      updated = Db.update(r.sheet, rec.id, patch);
    } catch (e) {
      if (data.file) Files.trash(patch.file_id);
      throw e;
    }
    if (oldFileId) Files.trash(oldFileId);
    Audit.log(user, 'ubah', r.sheet, rec.id);
    return Res.out(updated);
  },

  remove: function (r, user, data) {
    var rec = Res.load(r, data.id);
    if (!Res.canWrite(r, user, rec)) throw new AppError('FORBIDDEN', 'Anda tidak boleh menghapus data ini.');
    Db.remove(r.sheet, rec.id);
    Files.trash(rec.file_id);
    Audit.log(user, 'hapus', r.sheet, rec.id);
    return { deleted: true };
  },

  download: function (r, user, data) {
    var rec = Res.load(r, data.id);
    if (!Res.canRead(r, user, rec)) throw new AppError('FORBIDDEN', 'Anda tidak punya akses ke file ini.');
    Audit.log(user, 'unduh', r.sheet, rec.id);
    return { file_name: rec.file_name, mime: rec.mime, base64: Files.read(rec.file_id) };
  },

  preview: function (r, user, data) {
    var rec = Res.load(r, data.id);
    if (!Res.canRead(r, user, rec)) throw new AppError('FORBIDDEN', 'Anda tidak punya akses ke file ini.');
    Audit.log(user, 'lihat', r.sheet, rec.id);
    return { file_name: rec.file_name, mime: 'application/pdf', base64: Files.preview(rec.file_id, rec.mime) };
  },

  /** Nilai unik untuk dropdown filter (mapel, kelas, tahun ajaran). */
  options: function (r, user) {
    var rows = Res.visible(r, user);
    var out = {};
    r.filters.forEach(function (f) {
      var seen = {};
      rows.forEach(function (rec) { if (rec[f]) seen[rec[f]] = true; });
      out[f] = Object.keys(seen).sort();
    });
    return out;
  }
};

// ==================== DASHBOARD ====================
/**
 * Dashboard.gs - ringkasan statistik sesuai hak akses user.
 */

var Dashboard = {
  summary: function (user) {
    var counts = {};
    var storage = 0;
    var recent = [];
    var months = Dashboard.lastMonths_(6);
    var perMonth = {};
    months.forEach(function (m) { perMonth[m] = { bulan: m, modul: 0, nilai: 0, suratmasuk: 0, suratkeluar: 0 }; });

    Object.keys(RESOURCES).forEach(function (key) {
      var r = RESOURCES[key];
      var rows = r.read.indexOf(user.role) >= 0 ? Res.visible(r, user) : [];
      counts[key] = rows.length;
      rows.forEach(function (rec) {
        storage += Number(rec.size) || 0;
        var m = String(rec.created_at).substring(0, 7);
        if (perMonth[m]) perMonth[m][key]++;
        recent.push({ jenis: key, label: r.label, id: rec.id, judul: rec.judul || rec.perihal || rec.mapel || '', uploader_nama: rec.uploader_nama, created_at: rec.created_at });
      });
    });

    recent.sort(function (a, b) { return a.created_at < b.created_at ? 1 : -1; });

    var result = {
      counts: counts,
      storage_bytes: storage,
      per_bulan: months.map(function (m) { return perMonth[m]; }),
      terbaru: recent.slice(0, 8),
      kepsek: Settings.getKepsek()
    };

    if (user.role === ROLES.ADMIN) {
      var users = Db.all('Users');
      result.users = { total: users.length, admin: users.filter(function (u) { return u.role === ROLES.ADMIN; }).length, guru: users.filter(function (u) { return u.role === ROLES.GURU; }).length };
      result.aktivitas = Db.all('Log').sort(function (a, b) { return a.waktu < b.waktu ? 1 : -1; }).slice(0, 10);
    }
    return result;
  },

  lastMonths_: function (n) {
    var out = [];
    var d = new Date();
    d.setDate(1);
    for (var i = n - 1; i >= 0; i--) {
      var x = new Date(d.getFullYear(), d.getMonth() - i, 1);
      out.push(Utilities.formatDate(x, 'Asia/Makassar', 'yyyy-MM'));
    }
    return out;
  }
};

// ==================== CODE ====================
/**
 * Code.gs - entry point Web App & router.
 *
 * Protokol: POST (Content-Type: text/plain agar tanpa preflight CORS)
 *   body: { "action": "modul.list", "token": "...", "data": { ... } }
 *   resp: { "ok": true, "data": ... }  |  { "ok": false, "error": { "code", "message" } }
 */

function doGet() {
  return json_({ ok: true, data: { app: APP.NAME, version: APP.VERSION, status: 'online' } });
}

function doPost(e) {
  try {
    if (!e || !e.postData || !e.postData.contents) throw new AppError('BAD_REQUEST', 'Body kosong.');
    var req;
    try { req = JSON.parse(e.postData.contents); } catch (x) { throw new AppError('BAD_REQUEST', 'Body bukan JSON valid.'); }
    return json_({ ok: true, data: dispatch_(req) });
  } catch (err) {
    if (!(err instanceof AppError)) {
      console.error(err && err.stack ? err.stack : err);
      var dbg = PropertiesService.getScriptProperties().getProperty('DEBUG') === '1' ? ' [' + (err && err.message) + ']' : '';
      err = new AppError('SERVER', 'Terjadi kesalahan pada server.' + dbg);
    }
    return json_({ ok: false, error: { code: err.code, message: err.message } });
  }
}

function dispatch_(req) {
  var route = getRoutes_()[String(req.action || '')];
  if (!route) throw new AppError('NOT_FOUND', 'Aksi tidak dikenal.');
  var user = null;
  if (!route.public) {
    user = Auth.requireSession(req.token);
    if (route.roles && route.roles.indexOf(user.role) < 0) throw new AppError('FORBIDDEN', 'Anda tidak punya akses.');
  }
  var data = req.data && typeof req.data === 'object' ? req.data : {};
  return route.handler(user, data, req);
}

function getRoutes_() {
  var admin = [ROLES.ADMIN];
  var routes = {
    'auth.login': { public: true, handler: function (u, d) { return Auth.login(d); } },
    'auth.logout': { handler: function (u, d, req) { return Auth.logout(req.token); } },
    'auth.me': { handler: function (u) { return Auth.publicUser(u); } },
    'auth.updateProfile': { handler: function (u, d) { return Auth.updateProfile(u, d); } },
    'auth.changePassword': { handler: function (u, d) { return Auth.changePassword(u, d); } },

    'dashboard.summary': { handler: function (u) { return Dashboard.summary(u); } },

    'settings.kepsek': { handler: function () { return Settings.getKepsek(); } },
    'settings.updateKepsek': { roles: admin, handler: function (u, d) { return Settings.updateKepsek(u, d); } },

    'users.list': { roles: admin, handler: function () { return Users.list(); } },
    'users.create': { roles: admin, handler: function (u, d) { return Users.create(u, d); } },
    'users.update': { roles: admin, handler: function (u, d) { return Users.update(u, d); } },
    'users.resetPassword': { roles: admin, handler: function (u, d) { return Users.resetPassword(u, d); } },
    'users.delete': { roles: admin, handler: function (u, d) { return Users.remove(u, d); } },

    'log.list': { roles: admin, handler: function (u, d) { return Code_logList_(d); } }
  };

  Object.keys(RESOURCES).forEach(function (key) {
    var r = RESOURCES[key];
    routes[key + '.list'] = { handler: function (u, d) { return Res.list(r, u, d); } };
    routes[key + '.get'] = { handler: function (u, d) { return Res.get(r, u, d); } };
    routes[key + '.options'] = { handler: function (u) { return Res.options(r, u); } };
    routes[key + '.create'] = { handler: function (u, d) { return Res.create(r, u, d); } };
    routes[key + '.update'] = { handler: function (u, d) { return Res.update(r, u, d); } };
    routes[key + '.delete'] = { handler: function (u, d) { return Res.remove(r, u, d); } };
    routes[key + '.preview'] = { handler: function (u, d) { return Res.preview(r, u, d); } };
    routes[key + '.download'] = { handler: function (u, d) { return Res.download(r, u, d); } };
  });
  return routes;
}

function Code_logList_(data) {
  var rows = Db.all('Log').sort(function (a, b) { return a.waktu < b.waktu ? 1 : -1; });
  var pageSize = Math.min(Math.max(parseInt(data.pageSize, 10) || 20, 1), APP.PAGE_SIZE_MAX);
  var pages = Math.max(Math.ceil(rows.length / pageSize), 1);
  var page = Math.min(Math.max(parseInt(data.page, 10) || 1, 1), pages);
  return { items: rows.slice((page - 1) * pageSize, page * pageSize), total: rows.length, page: page, pageSize: pageSize, pages: pages };
}

// ==================== SETUP ====================
/**
 * Setup.gs - jalankan setup() SEKALI dari editor Apps Script.
 * Membuat Spreadsheet database, folder Drive, header sheet, dan akun admin awal.
 * Password admin awal dicetak di log eksekusi - WAJIB diganti setelah login pertama.
 */

function setup() {
  var props = PropertiesService.getScriptProperties();
  if (props.getProperty('SPREADSHEET_ID')) {
    throw new Error('Setup sudah pernah dijalankan. Hapus properti skrip bila ingin mengulang (hati-hati).');
  }

  // 1. Folder root + subfolder
  var root = DriveApp.createFolder('ARSIP DIGITAL - SMP NEGERI 3 SUWAWA');
  props.setProperty('FOLDER_ROOT', root.getId());
  Object.keys(FOLDER_NAMES).forEach(function (key) {
    props.setProperty('FOLDER_' + key, root.createFolder(FOLDER_NAMES[key]).getId());
  });

  // 2. Spreadsheet database
  // Script terikat (container-bound): pakai Spreadsheet tempat script ini dibuat.
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) throw new Error('Jalankan setup dari Apps Script yang dibuka lewat Spreadsheet (Ekstensi > Apps Script).');
  ss.rename('DB Arsip Digital - SMPN 3 Suwawa');
  DriveApp.getFileById(ss.getId()).moveTo(root);
  props.setProperty('SPREADSHEET_ID', ss.getId());

  var defaultSheet = ss.getSheets()[0];
  Object.keys(SCHEMAS).forEach(function (name) {
    var cols = SCHEMAS[name];
    var sheet = ss.getSheetByName(name);
    if (!sheet) {
      if (defaultSheet && defaultSheet.getLastRow() === 0 && !SCHEMAS[defaultSheet.getName()]) {
        sheet = defaultSheet.setName(name);
        defaultSheet = null;
      } else {
        sheet = ss.insertSheet(name);
      }
    }
    sheet.getRange(1, 1, sheet.getMaxRows(), cols.length).setNumberFormat('@');
    sheet.getRange(1, 1, 1, cols.length).setValues([cols]).setFontWeight('bold').setBackground('#e8f0fe');
    sheet.setFrozenRows(1);
  });

  // 3. Admin awal
  var password = 'Admin' + Math.floor(100000 + Math.random() * 900000);
  var salt = Auth.newSalt();
  Db.insert('Users', {
    id: newId_(), username: 'admin', nama: 'Administrator', nip: '', role: ROLES.ADMIN, aktif: 'true',
    password_hash: Auth.hash(password, salt), salt: salt, created_at: nowIso_(), last_login: '', foto: ''
  });

  Logger.log('SETUP SELESAI');
  Logger.log('Spreadsheet : ' + ss.getUrl());
  Logger.log('Folder Drive : ' + root.getUrl());
  Logger.log('Login admin  : username=admin  password=' + password + '  (segera ganti!)');
}


