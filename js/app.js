/* app.js - login, shell, router */

const NAV = [
  { key: 'dashboard', label: 'Dashboard', icon: 'home' },
  { key: 'modul', label: 'Arsip Modul', icon: 'book' },
  { key: 'nilai', label: 'Arsip Nilai', icon: 'grade' },
  { key: 'suratmasuk', label: 'Surat Masuk', icon: 'inbox' },
  { key: 'suratkeluar', label: 'Surat Keluar', icon: 'send' },
  { key: 'users', label: 'Pengguna', icon: 'users', admin: true }
];

const $ = (s) => document.querySelector(s);
let currentUser = null;
let navToken = 0;

function showLogin() {
  currentUser = null;
  $('#splash').hidden = true;
  $('#app').hidden = true;
  $('#login').hidden = false;
  $('#login-form').reset();
  $('#login-user').focus();
}

async function runSplash(user) {
  const sp = $('#splash');
  const bar = $('#splash-bar');
  const st = $('#splash-status');
  sp.classList.remove('out');
  bar.style.width = '8%';
  st.textContent = 'Menyiapkan data arsip...';
  $('#login').hidden = true;
  sp.hidden = false;

  await Api.preload(user, (done, total, label) => {
    bar.style.width = Math.round((done / total) * 100) + '%';
    st.textContent = label;
  });

  bar.style.width = '100%';
  st.textContent = 'Siap!';
  await new Promise((r) => setTimeout(r, 220));
  sp.classList.add('out');
  showApp(user);
  setTimeout(() => { sp.hidden = true; sp.classList.remove('out'); }, 320);
}

function initials(nama) {
  const w = String(nama || '?').trim().split(/\s+/);
  return ((w[0] || '?').charAt(0) + (w[1] ? w[1].charAt(0) : '')).toUpperCase();
}

function renderUserPill(user) {
  $('#user-avatar').textContent = initials(user.nama);
  $('#pill-name').textContent = user.nama;
  $('#pill-sub').textContent = user.nip ? 'NIP: ' + user.nip : (user.role === 'admin' ? 'Admin' : 'Guru / Pihak Sekolah');
}

function toggleMenu(open) {
  $('#user-dropdown').hidden = !open;
  $('#btn-user').setAttribute('aria-expanded', String(open));
}

/** Dipanggil setelah profil diubah supaya tampilan ikut diperbarui. */
function applyUser(user) {
  currentUser = user;
  Api.setUser(user);
  $('#user-name').textContent = user.nama;
  renderUserPill(user);
}

function showApp(user) {
  currentUser = user;
  $('#login').hidden = true;
  $('#app').hidden = false;
  $('#nav').innerHTML = NAV.filter((n) => !n.admin || user.role === 'admin')
    .map((n) => `<a href="#/${n.key}" data-nav="${n.key}">${UI.icon(n.icon, 20)}<span>${n.label}</span></a>`).join('');
  $('#user-name').textContent = user.nama;
  $('#user-role').textContent = user.role === 'admin' ? 'Admin' : 'Guru / Pihak Sekolah';
  renderUserPill(user);
  if (!location.hash || location.hash === '#/') location.hash = '#/dashboard';
  route();
}

async function route() {
  if (!currentUser) return;
  const key = (location.hash.replace(/^#\//, '') || 'dashboard').split('?')[0];
  const valid = NAV.find((n) => n.key === key && (!n.admin || currentUser.role === 'admin'));
  if (!valid) { location.hash = '#/dashboard'; return; }

  document.querySelectorAll('[data-nav]').forEach((a) => a.classList.toggle('active', a.dataset.nav === key));
  $('#sidebar').classList.remove('open');
  document.title = valid.label + ' | Arsip Digital SMPN 3 Suwawa';

  const view = $('#view');
  const token = ++navToken;
  const defList = { q: '', page: 1, pageSize: 10, filters: {} };
  const hasCache = key === 'dashboard' ? Api.peek('dashboard.summary')
    : key === 'users' ? Api.peek('users.list')
    : Api.peek(key + '.list', defList);
  if (!hasCache) view.innerHTML = key === 'dashboard' ? UI.sk.dashboard() : UI.sk.page();
  try {
    if (key === 'dashboard') await renderDashboard(view, currentUser);
    else if (key === 'users') await renderUsers(view, currentUser);
    else await renderResource(view, currentUser, key);
  } catch (e) {
    if (token !== navToken || e.code === 'AUTH') return;
    view.innerHTML = `<div class="card empty"><p>${UI.esc(e.message)}</p><button class="btn" onclick="route()">Coba lagi</button></div>`;
  }
  window.scrollTo(0, 0);
}

async function doLogout() {
  toggleMenu(false);
  if (!(await UI.confirmBox('Apakah Anda yakin ingin keluar dari aplikasi?', 'Ya, Keluar', 'Tidak'))) return;
  await Api.logout();
  location.hash = '';
  showLogin();
}

document.addEventListener('DOMContentLoaded', () => {
  // Efek riak saat tombol diklik
  document.addEventListener('pointerdown', (e) => {
    const b = e.target.closest('.btn, .icon-btn');
    if (!b || b.disabled) return;
    const r = b.getBoundingClientRect();
    const size = Math.max(r.width, r.height);
    const s = document.createElement('span');
    s.className = 'ripple';
    s.style.cssText = `width:${size}px;height:${size}px;left:${e.clientX - r.left - size / 2}px;top:${e.clientY - r.top - size / 2}px`;
    b.appendChild(s);
    setTimeout(() => s.remove(), 600);
  });

  $('#school-name').textContent = APP_CONFIG.SCHOOL;

  $('#login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const err = $('#login-error'); err.hidden = true;
    const btn = e.target.querySelector('button[type=submit]');
    UI.setBusy(btn, true, 'Masuk...');
    try {
      const user = await Api.login($('#login-user').value, $('#login-pass').value);
      await runSplash(user);
    } catch (ex) {
      err.textContent = ex.message; err.hidden = false;
    }
    UI.setBusy(btn, false);
  });

  $('#toggle-pass').addEventListener('click', () => {
    const i = $('#login-pass');
    i.type = i.type === 'password' ? 'text' : 'password';
  });
  $('#btn-logout').addEventListener('click', doLogout);
  $('#btn-profile').addEventListener('click', () => { toggleMenu(false); openProfile(); });
  $('#btn-user').addEventListener('click', (e) => { e.stopPropagation(); toggleMenu($('#user-dropdown').hidden); });
  document.addEventListener('click', (e) => { if (!$('#user-menu').contains(e.target)) toggleMenu(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') toggleMenu(false); });
  $('#btn-menu').addEventListener('click', () => $('#sidebar').classList.toggle('open'));
  $('#scrim').addEventListener('click', () => $('#sidebar').classList.remove('open'));
  window.addEventListener('hashchange', route);
  window.addEventListener('auth:expired', () => { UI.toast('Sesi berakhir. Silakan login kembali.', 'error'); showLogin(); });

  const s = Api.session();
  if (s) showApp(s.user); else showLogin();
});
