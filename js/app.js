const NAV = [
  { key: 'dashboard', label: 'Dashboard', icon: 'home', group: 'Ringkasan' },
  { key: 'modul', label: 'Arsip Modul', icon: 'book', group: 'Dokumen & Arsip' },
  { key: 'nilai', label: 'Arsip Nilai', icon: 'grade', group: 'Dokumen & Arsip' },
  { key: 'suratmasuk', label: 'Surat Masuk', icon: 'inbox', group: 'Dokumen & Arsip' },
  { key: 'suratkeluar', label: 'Surat Keluar', icon: 'send', group: 'Dokumen & Arsip' },
  { key: 'users', label: 'Pengguna', icon: 'users', admin: true, group: 'Administrasi' }
];

const $ = (s) => document.querySelector(s);
let currentUser = null;
let navToken = 0;

function setPassToggle(btn, show) {
  if (!btn) return;
  btn.innerHTML = UI.icon(show ? 'eyeOff' : 'eye', 18);
  btn.setAttribute('aria-label', show ? 'Sembunyikan password' : 'Tampilkan password');
  btn.setAttribute('aria-pressed', show ? 'true' : 'false');
}

function showLogin() {
  currentUser = null;
  $('#splash').hidden = true;
  $('#app').hidden = true;
  const form = $('#login-form');
  form.classList.remove('has-entered', 'shake');
  $('#login-error').hidden = true;
  $('#login').hidden = false;
  form.reset();
  const passIn = $('#login-pass');
  if (passIn) passIn.type = 'password';
  setPassToggle($('#toggle-pass'), false);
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
  setTimeout(() => { sp.hidden = true; sp.classList.remove('out'); }, 340);
}

function initials(nama) {
  const w = String(nama || '?').trim().split(/\s+/);
  return ((w[0] || '?').charAt(0) + (w[1] ? w[1].charAt(0) : '')).toUpperCase();
}

function validFotoUrl(foto) {
  const s = String(foto || '');
  return /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(s) ? s : '';
}

function avatarInnerHtml(user) {
  const url = validFotoUrl(user && user.foto);
  return url ? `<img src="${UI.esc(url)}" alt="${UI.esc(user.nama || 'Foto profil')}">` : UI.esc(initials(user && user.nama));
}

function renderUserPill(user) {
  const av = $('#user-avatar');
  const url = validFotoUrl(user.foto);
  av.classList.toggle('has-photo', !!url);
  if (url) {
    av.innerHTML = `<img src="${UI.esc(url)}" alt="${UI.esc(user.nama)}">`;
  } else {
    av.textContent = initials(user.nama);
  }
  $('#pill-name').textContent = user.nama;
  $('#pill-sub').textContent = user.nip ? 'NIP: ' + user.nip : (user.role === 'admin' ? 'Administrator' : 'Guru / Pihak Sekolah');
}

let ddTimer = null;
function toggleMenu(open) {
  const dd = $('#user-dropdown');
  const btn = $('#btn-user');
  if (!dd || !btn) return;
  clearTimeout(ddTimer);
  btn.setAttribute('aria-expanded', String(open));
  if (open) {
    dd.classList.remove('closing');
    dd.hidden = false;
  } else if (!dd.hidden && !dd.classList.contains('closing')) {
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      dd.hidden = true;
    } else {
      dd.classList.add('closing');
      ddTimer = setTimeout(() => {
        dd.hidden = true;
        dd.classList.remove('closing');
      }, 145);
    }
  }
}

function applyUser(user) {
  currentUser = user;
  Api.setUser(user);
  $('#user-name').textContent = user.nama;
  renderUserPill(user);
}

function buildNavHtml(user) {
  const items = NAV.filter((n) => !n.admin || user.role === 'admin');
  let lastGroup = '';
  return items.map((n) => {
    let head = '';
    if (n.group && n.group !== lastGroup) {
      lastGroup = n.group;
      head = `<div class="nav-section">${UI.esc(n.group)}</div>`;
    }
    return `${head}<a href="#/${n.key}" data-nav="${n.key}">${UI.icon(n.icon, 19)}<span>${UI.esc(n.label)}</span></a>`;
  }).join('');
}

function updateDateChip() {
  const el = $('#topbar-date');
  if (!el) return;
  const formatted = new Date().toLocaleDateString('id-ID', {
    weekday: 'long', day: 'numeric', month: 'short', year: 'numeric'
  });
  el.innerHTML = `${UI.icon('calendar', 14)}<span>${UI.esc(formatted)}</span>`;
}

function showApp(user) {
  currentUser = user;
  $('#login').hidden = true;
  $('#app').hidden = false;
  $('#nav').innerHTML = buildNavHtml(user);
  $('#user-name').textContent = user.nama;
  $('#user-role').textContent = user.role === 'admin' ? 'Administrator Sekolah' : 'Guru / Pihak Sekolah';
  renderUserPill(user);
  updateDateChip();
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
  const titleEl = $('#topbar-title');
  if (titleEl) titleEl.textContent = valid.label;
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
    view.innerHTML = `<div class="card"><div class="empty"><div class="empty-ic">${UI.icon('alert', 26)}</div><p>${UI.esc(e.message)}</p><div style="margin-top:12px"><button class="btn primary" onclick="route()">Muat Ulang</button></div></div></div>`;
  }
  if (token === navToken) {
    view.classList.remove('page-enter');
    void view.offsetWidth;
    view.classList.add('page-enter');
  }
  window.scrollTo(0, 0);
}

async function doLogout() {
  toggleMenu(false);
  if (!(await UI.confirmBox('Apakah Anda yakin ingin keluar dari sesi aplikasi?', 'Ya, Keluar', 'Batal'))) return;
  await Api.logout();
  location.hash = '';
  showLogin();
}

document.addEventListener('DOMContentLoaded', () => {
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
  $('#view').addEventListener('animationend', (e) => {
    if (e.target === e.currentTarget && e.animationName === 'pageIn') e.currentTarget.classList.remove('page-enter');
  });

  $('#login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const err = $('#login-error'); err.hidden = true;
    const btn = e.target.querySelector('button[type=submit]');
    UI.setBusy(btn, true, 'Memverifikasi...');
    try {
      const user = await Api.login($('#login-user').value, $('#login-pass').value);
      await runSplash(user);
    } catch (ex) {
      err.textContent = ex.message; err.hidden = false;
      const card = $('#login-form');
      card.classList.add('has-entered');
      card.classList.remove('shake');
      void card.offsetWidth;
      card.classList.add('shake');
    }
    UI.setBusy(btn, false);
  });

  $('#toggle-pass').addEventListener('click', (e) => {
    const i = $('#login-pass');
    const show = i.type === 'password';
    i.type = show ? 'text' : 'password';
    setPassToggle(e.currentTarget, show);
  });
  $('#btn-logout').addEventListener('click', doLogout);
  $('#btn-profile').addEventListener('click', () => { toggleMenu(false); openProfile(); });
  const quickPass = $('#btn-pass-quick');
  if (quickPass) quickPass.addEventListener('click', () => { toggleMenu(false); openChangePassword(); });
  $('#btn-user').addEventListener('click', (e) => {
    e.stopPropagation();
    const dd = $('#user-dropdown');
    toggleMenu(dd.hidden || dd.classList.contains('closing'));
  });
  document.addEventListener('click', (e) => { if (!$('#user-menu').contains(e.target)) toggleMenu(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') toggleMenu(false); });
  $('#btn-menu').addEventListener('click', () => $('#sidebar').classList.toggle('open'));
  $('#scrim').addEventListener('click', () => $('#sidebar').classList.remove('open'));
  window.addEventListener('hashchange', route);
  window.addEventListener('auth:expired', () => { UI.toast('Sesi berakhir. Silakan masuk kembali.', 'error'); showLogin(); });

  const s = Api.session();
  if (s) {
    showApp(s.user);
    Api.call('auth.me', {}, { cache: true }).then((u) => { if (currentUser && u && u.id === currentUser.id) applyUser(u); }).catch(() => {});
  } else showLogin();
});
