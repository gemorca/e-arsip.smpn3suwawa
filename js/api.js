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
  const clear = () => localStorage.removeItem(KEY);

  let pending = 0;
  function progress(delta) {
    pending += delta;
    const el = document.getElementById('progress');
    if (el) el.classList.toggle('on', pending > 0);
  }

  /** Semua request menyalakan bar progres tipis di atas halaman. */
  async function call(action, data = {}, opts = {}) {
    progress(1);
    try { return await rawCall(action, data, opts); } finally { progress(-1); }
  }

  async function rawCall(action, data = {}, opts = {}) {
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
    return json.data;
  }

  async function login(username, password) {
    const r = await call('auth.login', { username, password }, { auth: false });
    save({ token: r.token, user: r.user, exp: Date.now() + (r.expires_in - 60) * 1000 });
    return r.user;
  }

  async function logout() {
    try { await call('auth.logout'); } catch (e) { /* abaikan */ }
    clear();
  }

  return { call, login, logout, session, clear, user: () => (session() || {}).user, setUser: (u) => { const s = session(); if (s) { s.user = u; save(s); } } };
})();
