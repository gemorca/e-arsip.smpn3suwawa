/* api.js - komunikasi ke Google Apps Script + penyimpanan sesi */

class ApiError extends Error {
  constructor(code, message) { super(message); this.code = code; }
}

const Api = (() => {
  const KEY = 'arsip_session';

  const session = () => {
    try {
      const s = JSON.parse(localStorage.getItem(KEY));
      if (s && s.exp > Date.now()) return s;
    } catch (e) { /* abaikan */ }
    localStorage.removeItem(KEY);
    return null;
  };
  const save = (s) => localStorage.setItem(KEY, JSON.stringify(s));
  const clear = () => { localStorage.removeItem(KEY); cache.clear(); };

  const cache = new Map();
  const cKey = (action, data) => action + ':' + JSON.stringify(data || {});
  const peek = (action, data) => cache.has(cKey(action, data));
  const clearCache = () => cache.clear();

  function invalidate(action) {
    if (action === 'auth.updateProfile') {
      for (const k of cache.keys()) {
        if (k.startsWith('auth.me') || k.startsWith('users.')) cache.delete(k);
      }
      return;
    }
    if (action === 'settings.updateKepsek') {
      for (const k of cache.keys()) {
        if (k.startsWith('settings.') || k.startsWith('dashboard.')) cache.delete(k);
      }
      return;
    }
    const [res, act] = action.split('.');
    if (!['create', 'update', 'delete', 'resetPassword'].includes(act)) return;
    for (const k of cache.keys()) {
      if (k.startsWith(res + '.') || k.startsWith('dashboard.') || (res === 'users' && k.startsWith('auth.me'))) cache.delete(k);
    }
  }

  async function call(action, data = {}, opts = {}) {
    const k = cKey(action, data);
    if (opts.cache && cache.has(k)) return cache.get(k);
    const auth = opts.auth !== false;
    const url = window.APP_CONFIG.API_URL;
    if (!url) throw new ApiError('CONFIG', 'API_URL belum diisi di js/config.js');
    const s = session();
    let res;
    try {
      res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' }, // tanpa preflight CORS
        body: JSON.stringify({ action, token: auth && s ? s.token : undefined, data })
      });
    } catch (e) {
      throw new ApiError('NETWORK', 'Tidak dapat terhubung ke server. Periksa koneksi internet.');
    }
    let json;
    try { json = await res.json(); } catch (e) { throw new ApiError('SERVER', 'Respon server tidak valid.'); }
    if (!json.ok) {
      if (json.error.code === 'AUTH' && auth) {
        clear();
        window.dispatchEvent(new Event('auth:expired'));
      }
      throw new ApiError(json.error.code, json.error.message);
    }
    invalidate(action);
    if (opts.cache) cache.set(k, json.data);
    return json.data;
  }

  /** Muat data awal ke cache saat splash screen agar navigasi terasa 0ms. */
  async function preload(user, onProgress) {
    const defList = { q: '', page: 1, pageSize: 10, filters: {} };
    const tasks = [
      ['auth.me', {}, 'Memuat profil pengguna...'],
      ['dashboard.summary', {}, 'Memuat ringkasan dashboard...'],
      ['modul.list', defList, 'Memuat Arsip Modul...'],
      ['modul.options', {}, 'Menyiapkan filter Modul...'],
      ['nilai.list', defList, 'Memuat Arsip Nilai...'],
      ['nilai.options', {}, 'Menyiapkan filter Nilai...'],
      ['suratmasuk.list', defList, 'Memuat Surat Masuk...'],
      ['suratmasuk.options', {}, 'Menyiapkan filter Surat Masuk...'],
      ['suratkeluar.list', defList, 'Memuat Surat Keluar...'],
      ['suratkeluar.options', {}, 'Menyiapkan filter Surat Keluar...']
    ];
    if (user && user.role === 'admin') {
      tasks.push(['users.list', {}, 'Memuat data pengguna...']);
      tasks.push(['settings.kepsek', {}, 'Memuat data Kepala Sekolah...']);
    }
    let done = 0;
    await Promise.allSettled(tasks.map(([act, d, label]) =>
      call(act, d, { cache: true }).catch(() => null).finally(() => {
        done++;
        if (onProgress) onProgress(done, tasks.length, label);
      })
    ));
  }

  async function login(username, password) {
    const r = await call('auth.login', { username, password }, { auth: false });
    save({ token: r.token, user: r.user, exp: Date.now() + (r.expires_in - 60) * 1000 });
    cache.set(cKey('auth.me', {}), r.user);
    return r.user;
  }

  async function logout() {
    try { await call('auth.logout'); } catch (e) { /* abaikan */ }
    clear();
  }

  return { call, login, logout, session, clear, peek, clearCache, preload, user: () => (session() || {}).user, setUser: (u) => { const s = session(); if (s) { s.user = u; save(s); } } };
})();
