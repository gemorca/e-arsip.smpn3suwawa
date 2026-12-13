const { esc, icon, toast, modal, confirmBox, fmtDate, fmtDateTime, fmtSize, fmtMonth, fileToBase64, compressAvatar, base64ToBlob, saveBase64, setBusy, debounce } = UI;

const KELAS = ['VII', 'VIII', 'IX'];
const SEMESTER = ['Ganjil', 'Genap'];
const SIFAT = ['Biasa', 'Penting', 'Segera', 'Rahasia'];
const MAX_FILE = 8 * 1024 * 1024;
const ACCEPT = '.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.jpg,.jpeg,.png';

function tahunAjaranNow() {
  const d = new Date();
  const y = d.getMonth() >= 6 ? d.getFullYear() : d.getFullYear() - 1;
  return `${y}/${y + 1}`;
}

function greetingTime() {
  const h = new Date().getHours();
  if (h < 11) return 'Selamat Pagi';
  if (h < 15) return 'Selamat Siang';
  if (h < 18) return 'Selamat Sore';
  return 'Selamat Malam';
}

const badge = (v) => `<span class="badge s-${esc(String(v).toLowerCase())}">${esc(v)}</span>`;

function fileChip(name, size) {
  const n = String(name || 'dokumen');
  const ext = (n.split('.').pop() || '').toLowerCase();
  let cls = 'file', lbl = ext ? ext.slice(0, 4) : 'FILE';
  if (ext === 'pdf') { cls = 'pdf'; lbl = 'PDF'; }
  else if (['doc', 'docx'].includes(ext)) { cls = 'doc'; lbl = 'WORD'; }
  else if (['xls', 'xlsx'].includes(ext)) { cls = 'xls'; lbl = 'XLS'; }
  else if (['ppt', 'pptx'].includes(ext)) { cls = 'ppt'; lbl = 'PPT'; }
  else if (['jpg', 'jpeg', 'png'].includes(ext)) { cls = 'img'; lbl = 'IMG'; }
  return `<div class="file-chip" title="${esc(n)}">
    <span class="ext-badge ext-${cls}">${esc(lbl)}</span>
    <div class="file-meta">
      <div class="file-name">${esc(n)}</div>
      <div class="muted small">${fmtSize(size)}</div>
    </div>
  </div>`;
}

const RES_ICONS = { modul: 'book', nilai: 'grade', suratmasuk: 'inbox', suratkeluar: 'send' };

const RESOURCES = {
  modul: {
    title: 'Arsip Modul', nav: 'Arsip Modul', icon: 'book', canCreate: () => true,
    subtitle: 'Modul ajar, RPP, dan bahan ajar guru yang tersimpan terpusat.',
    fields: [
      { name: 'judul', label: 'Judul Modul', type: 'text', req: true, full: true, placeholder: 'Contoh: Modul Ajar Matematika Bab 1' },
      { name: 'mapel', label: 'Mata Pelajaran', type: 'text', req: true, placeholder: 'Contoh: Matematika' },
      { name: 'kelas', label: 'Kelas', type: 'select', options: KELAS, req: true },
      { name: 'semester', label: 'Semester', type: 'select', options: SEMESTER, req: true },
      { name: 'tahun_ajaran', label: 'Tahun Ajaran', type: 'text', req: true, def: tahunAjaranNow, placeholder: '2025/2026' },
      { name: 'deskripsi', label: 'Deskripsi', type: 'textarea', full: true, placeholder: 'Catatan ringkas mengenai isi modul (opsional)' }
    ],
    columns: [
      { label: 'Judul Modul', render: (r) => `<strong>${esc(r.judul)}</strong>${r.deskripsi ? `<div class="muted small clamp">${esc(r.deskripsi)}</div>` : ''}` },
      { label: 'Mapel', render: (r) => esc(r.mapel) },
      { label: 'Kelas', render: (r) => `<span class="badge s-biasa">Kelas ${esc(r.kelas)}</span>` },
      { label: 'Semester', render: (r) => `<strong>${esc(r.semester)}</strong><div class="muted small">${esc(r.tahun_ajaran)}</div>` },
      { label: 'Pengunggah', render: (r) => esc(r.uploader_nama) },
      { label: 'Diunggah', render: (r) => fmtDate(r.created_at) }
    ],
    filters: [['mapel', 'Mapel'], ['kelas', 'Kelas'], ['semester', 'Semester'], ['tahun_ajaran', 'Tahun Ajaran']]
  },
  nilai: {
    title: 'Arsip Nilai', nav: 'Arsip Nilai', icon: 'grade', canCreate: () => true,
    subtitle: 'Rekapitulasi nilai siswa. Guru hanya melihat arsip miliknya sendiri.',
    fields: [
      { name: 'mapel', label: 'Mata Pelajaran', type: 'text', req: true, placeholder: 'Contoh: Bahasa Indonesia' },
      { name: 'kelas', label: 'Kelas', type: 'select', options: KELAS, req: true },
      { name: 'semester', label: 'Semester', type: 'select', options: SEMESTER, req: true },
      { name: 'tahun_ajaran', label: 'Tahun Ajaran', type: 'text', req: true, def: tahunAjaranNow, placeholder: '2025/2026' },
      { name: 'jenis', label: 'Jenis Nilai', type: 'select', options: ['Harian', 'UTS', 'UAS', 'Tugas', 'Praktik', 'Rapor', 'Lainnya'], req: true },
      { name: 'keterangan', label: 'Keterangan', type: 'textarea', full: true, placeholder: 'Keterangan tambahan rekap nilai (opsional)' }
    ],
    columns: [
      { label: 'Mata Pelajaran', render: (r) => `<strong>${esc(r.mapel)}</strong>${r.keterangan ? `<div class="muted small clamp">${esc(r.keterangan)}</div>` : ''}` },
      { label: 'Kelas', render: (r) => `<span class="badge s-biasa">Kelas ${esc(r.kelas)}</span>` },
      { label: 'Jenis', render: (r) => `<span class="badge">${esc(r.jenis)}</span>` },
      { label: 'Semester', render: (r) => `<strong>${esc(r.semester)}</strong><div class="muted small">${esc(r.tahun_ajaran)}</div>` },
      { label: 'Pengunggah', render: (r) => esc(r.uploader_nama) },
      { label: 'Diunggah', render: (r) => fmtDate(r.created_at) }
    ],
    filters: [['mapel', 'Mapel'], ['kelas', 'Kelas'], ['semester', 'Semester'], ['tahun_ajaran', 'Tahun Ajaran'], ['jenis', 'Jenis']]
  },
  suratmasuk: {
    title: 'Surat Masuk', nav: 'Surat Masuk', icon: 'inbox', canCreate: (u) => u.role === 'admin',
    subtitle: ' Buku agenda digital dan berkas surat resmi yang diterima sekolah.',
    fields: [
      { name: 'no_agenda', label: 'No. Agenda', type: 'text', placeholder: 'Contoh: 012/SM/2026' },
      { name: 'no_surat', label: 'Nomor Surat', type: 'text', req: true, placeholder: 'Nomor resmi pada surat' },
      { name: 'tanggal_surat', label: 'Tanggal Surat', type: 'date', req: true },
      { name: 'tanggal_terima', label: 'Tanggal Diterima', type: 'date', req: true, def: () => new Date().toISOString().slice(0, 10) },
      { name: 'pengirim', label: 'Instansi / Pengirim', type: 'text', req: true, full: true, placeholder: 'Contoh: Dinas Pendidikan dan Kebudayaan' },
      { name: 'perihal', label: 'Perihal', type: 'text', req: true, full: true, placeholder: 'Pokok isi surat' },
      { name: 'sifat', label: 'Sifat Surat', type: 'select', options: SIFAT, req: true },
      { name: 'keterangan', label: 'Disposisi / Keterangan', type: 'textarea', full: true }
    ],
    columns: [
      { label: 'No. Surat', render: (r) => `<strong>${esc(r.no_surat)}</strong>${r.no_agenda ? `<div class="muted small">Agenda: ${esc(r.no_agenda)}</div>` : ''}` },
      { label: 'Pengirim', render: (r) => esc(r.pengirim) },
      { label: 'Perihal', render: (r) => `<span class="clamp">${esc(r.perihal)}</span>` },
      { label: 'Tgl Surat', render: (r) => fmtDate(r.tanggal_surat) },
      { label: 'Diterima', render: (r) => fmtDate(r.tanggal_terima) },
      { label: 'Sifat', render: (r) => badge(r.sifat) }
    ],
    filters: [['sifat', 'Sifat']]
  },
  suratkeluar: {
    title: 'Surat Keluar', nav: 'Surat Keluar', icon: 'send', canCreate: (u) => u.role === 'admin',
    subtitle: 'Arsip surat resmi yang diterbitkan dan dikirimkan oleh sekolah.',
    fields: [
      { name: 'no_surat', label: 'Nomor Surat', type: 'text', req: true, placeholder: 'Contoh: 421.3/SMPN3/...' },
      { name: 'tanggal_surat', label: 'Tanggal Surat', type: 'date', req: true, def: () => new Date().toISOString().slice(0, 10) },
      { name: 'tujuan', label: 'Tujuan Surat', type: 'text', req: true, full: true, placeholder: 'Penerima atau instansi tujuan' },
      { name: 'perihal', label: 'Perihal', type: 'text', req: true, full: true, placeholder: 'Pokok isi surat keluar' },
      { name: 'sifat', label: 'Sifat Surat', type: 'select', options: SIFAT, req: true },
      { name: 'keterangan', label: 'Keterangan', type: 'textarea', full: true }
    ],
    columns: [
      { label: 'No. Surat', render: (r) => `<strong>${esc(r.no_surat)}</strong>` },
      { label: 'Tujuan', render: (r) => esc(r.tujuan) },
      { label: 'Perihal', render: (r) => `<span class="clamp">${esc(r.perihal)}</span>` },
      { label: 'Tgl Surat', render: (r) => fmtDate(r.tanggal_surat) },
      { label: 'Sifat', render: (r) => badge(r.sifat) }
    ],
    filters: [['sifat', 'Sifat']]
  }
};

const CHART_KEYS = [['modul', 'Modul'], ['nilai', 'Nilai'], ['suratmasuk', 'Surat Masuk'], ['suratkeluar', 'Surat Keluar']];

async function renderDashboard(view, user) {
  if (!Api.peek('dashboard.summary')) {
    view.innerHTML = UI.sk.dashboard();
  }
  const d = await Api.call('dashboard.summary', {}, { cache: true });
  const c = d.counts;
  const isAdmin = user.role === 'admin';

  const stat = (key, label, ic, val, sub, attr = '') => `<a class="stat" href="${key ? '#/' + key : '#/dashboard'}">
      <div class="stat-ic c-${key || 'storage'}">${icon(ic, 22)}</div>
      <div class="stat-body">
        <div class="stat-num"${attr ? ' ' + attr : ''}>${val}</div>
        <div class="stat-label">${esc(label)}</div>
        ${sub ? `<div class="stat-sub">${esc(sub)}</div>` : ''}
      </div></a>`;

  const max = Math.max(1, ...d.per_bulan.map((m) => CHART_KEYS.reduce((s, [k]) => s + m[k], 0)));
  const chart = d.per_bulan.map((m) => {
    const total = CHART_KEYS.reduce((s, [k]) => s + m[k], 0);
    const segs = CHART_KEYS.map(([k, l]) => m[k] ? `<div class="seg c-${k}" style="height:${(m[k] / max) * 100}%" title="${l}: ${m[k]}"></div>` : '').join('');
    return `<div class="bar-col"><div class="bar-total">${total || ''}</div><div class="bar-track"><div class="bar-fill">${segs}</div></div><div class="bar-label">${fmtMonth(m.bulan)}</div></div>`;
  }).join('');
  const legend = CHART_KEYS.map(([k, l]) => `<span class="legend"><i class="c-${k}"></i>${l}</span>`).join('');

  const recent = d.terbaru.length ? d.terbaru.map((r) => `<li class="rich-item">
      <div class="item-ic">${icon(RES_ICONS[r.jenis] || 'file', 18)}</div>
      <div class="item-body">
        <a href="#/${r.jenis}">${esc(r.judul || '(tanpa judul)')}</a>
        <div class="item-meta">
          <span class="meta-pill">${esc(r.label)}</span>
          <span>${esc(r.uploader_nama)}</span>
          <span>&middot;</span>
          <span>${fmtDateTime(r.created_at)}</span>
        </div>
      </div></li>`).join('')
    : '<li class="muted" style="padding:18px 0;text-align:center">Belum ada arsip yang diunggah.</li>';

  let adminBox = '';
  if (isAdmin) {
    adminBox = `<section class="card">
      <div class="card-head">
        <h2><span class="card-head-dot"></span>Jejak Aktivitas Sistem</h2>
        <span class="card-sub">Log audit terbaru</span>
      </div>
      <ul class="list">${d.aktivitas.length ? d.aktivitas.map((a) => `<li class="rich-item">
        <div class="item-ic">${icon('clock', 17)}</div>
        <div class="item-body">
          <div><strong>${esc(a.username || 'anonim')}</strong> &middot; <span style="color:var(--primary-600);font-weight:600">${esc(a.aksi)}</span> ${esc(a.target)}</div>
          <div class="item-meta"><span>${fmtDateTime(a.waktu)}</span>${a.detail ? `<span>&middot; ${esc(a.detail)}</span>` : ''}</div>
        </div></li>`).join('') : '<li class="muted">Belum ada aktivitas tercatat.</li>'}</ul>
    </section>`;
  }

  const secondaryQuick = isAdmin
    ? `<a class="btn glass-outline" href="#/suratmasuk?new=1">${icon('inbox', 17)} Catat Surat Masuk</a>`
    : `<a class="btn glass-outline" href="#/nilai?new=1">${icon('grade', 17)} Unggah Nilai</a>`;

  const ks = d.kepsek && d.kepsek.nama ? d.kepsek : null;
  const kepsekBar = ks
    ? `<div class="kepsek-strip">
        <div class="kepsek-strip-left">
          <span class="avatar ${validFotoUrl(ks.foto) ? 'has-photo' : ''}">${avatarInnerHtml(ks)}</span>
          <div class="kepsek-strip-info">
            <span class="kepsek-tag">${icon('award', 13)} Kepala Sekolah</span>
            <strong>${esc(ks.nama)}</strong>
            <small>${[ks.nip ? 'NIP. ' + ks.nip : '', ks.pangkat || '', ks.periode ? 'Periode ' + ks.periode : ''].filter(Boolean).map(esc).join(' • ') || 'SMP Negeri 3 Suwawa'}</small>
          </div>
        </div>
        ${isAdmin ? `<a class="btn sm" href="#/users">${icon('edit', 14)} Kelola</a>` : ''}
      </div>`
    : (isAdmin ? `<div class="kepsek-strip empty-strip">
        <div class="kepsek-strip-left">
          <span class="kepsek-ic">${icon('award', 19)}</span>
          <div class="kepsek-strip-info">
            <strong>Data Kepala Sekolah belum diatur</strong>
            <small>Tambahkan informasi Kepala Sekolah (tanpa perlu akun login) untuk identitas pimpinan sekolah.</small>
          </div>
        </div>
        <a class="btn sm primary" href="#/users">${icon('plus', 14)} Atur Kepala Sekolah</a>
      </div>` : '');

  view.innerHTML = `
    <section class="hero-banner">
      <div class="hero-content">
        <div class="hero-tag"><i></i><span>${isAdmin ? 'Panel Administrator Sekolah' : 'Portal Guru & Tenaga Pendidik'}</span></div>
        <h1>${greetingTime()}, ${esc(user.nama)}</h1>
        <p>Pantau dan kelola dokumen akademik serta persuratan resmi SMP Negeri 3 Suwawa dalam satu pusat arsip digital.</p>
      </div>
      <div class="hero-actions">
        <a class="btn glass-white" href="#/modul?new=1">${icon('plus', 17)} Unggah Modul</a>
        ${secondaryQuick}
      </div>
    </section>

    ${kepsekBar}

    <div class="stats">
      ${stat('modul', 'Arsip Modul', 'book', (Number(c.modul) || 0).toLocaleString('id-ID'), '', `data-count="${Number(c.modul) || 0}"`)}
      ${stat('nilai', 'Arsip Nilai', 'grade', (Number(c.nilai) || 0).toLocaleString('id-ID'), '', `data-count="${Number(c.nilai) || 0}"`)}
      ${stat('suratmasuk', 'Surat Masuk', 'inbox', (Number(c.suratmasuk) || 0).toLocaleString('id-ID'), '', `data-count="${Number(c.suratmasuk) || 0}"`)}
      ${stat('suratkeluar', 'Surat Keluar', 'send', (Number(c.suratkeluar) || 0).toLocaleString('id-ID'), '', `data-count="${Number(c.suratkeluar) || 0}"`)}
      ${stat('', 'Total Penyimpanan', 'folder', fmtSize(d.storage_bytes), '', `data-bytes="${Number(d.storage_bytes) || 0}"`)}
      ${d.users ? stat('users', 'Pengguna Aktif', 'users', (Number(d.users.total) || 0).toLocaleString('id-ID'), `${d.users.admin} admin • ${d.users.guru} guru`, `data-count="${Number(d.users.total) || 0}"`) : ''}
    </div>

    <div class="grid-2">
      <section class="card">
        <div class="card-head">
          <h2><span class="card-head-dot"></span>Pertumbuhan Arsip</h2>
          <span class="card-sub">6 Bulan Terakhir</span>
        </div>
        <div class="chart">${chart}</div>
        <div class="legends">${legend}</div>
      </section>
      <section class="card">
        <div class="card-head">
          <h2><span class="card-head-dot"></span>Arsip Terbaru</h2>
          <span class="card-sub">Pembaruan terkini</span>
        </div>
        <ul class="list">${recent}</ul>
      </section>
    </div>
    ${adminBox}`;
  UI.animateStats(view);
}

async function renderResource(view, user, key) {
  const def = RESOURCES[key];
  const state = { q: '', page: 1, pageSize: 10, filters: {} };
  const canCreate = def.canCreate(user);

  view.innerHTML = `<div class="page-head">
      <div class="page-title-group">
        <div class="page-ic">${icon(def.icon, 22)}</div>
        <div>
          <div class="page-title-row">
            <h1>${esc(def.title)}</h1>
            <span class="count-pill" id="total-pill" hidden></span>
          </div>
          <p class="muted">${esc(def.subtitle)}</p>
        </div>
      </div>
      ${canCreate ? `<button class="btn primary" id="btn-add">${icon('plus', 18)} Tambah ${esc(def.title)}</button>` : ''}
    </div>
    <section class="card">
      <div class="toolbar">
        <div class="search">${icon('search', 18)}<input type="search" id="q" placeholder="Cari pada ${esc(def.title.toLowerCase())}..." autocomplete="off"></div>
        <div class="filters" id="filters"></div>
        <button type="button" class="btn sm" id="btn-reset" hidden>${icon('refresh', 14)} Reset</button>
      </div>
      <div id="table-wrap">${Api.peek(key + '.list', state) ? '' : UI.sk.table(6, 6)}</div>
      <div class="pager" id="pager" hidden></div>
    </section>`;

  const wrap = view.querySelector('#table-wrap');
  const pager = view.querySelector('#pager');
  const totalPill = view.querySelector('#total-pill');
  const resetBtn = view.querySelector('#btn-reset');
  const qInput = view.querySelector('#q');

  function syncResetBtn() {
    const hasFilter = Object.values(state.filters).some(Boolean);
    resetBtn.hidden = !(state.q || hasFilter);
  }

  resetBtn.onclick = () => {
    state.q = '';
    state.filters = {};
    state.page = 1;
    qInput.value = '';
    view.querySelectorAll('[data-filter]').forEach((s) => { s.value = ''; });
    syncResetBtn();
    load();
  };

  async function loadFilters() {
    try {
      const opts = await Api.call(key + '.options', {}, { cache: true });
      view.querySelector('#filters').innerHTML = def.filters.map(([f, label]) => {
        const o = opts[f] || [];
        const cur = state.filters[f] || '';
        return `<select data-filter="${f}" aria-label="${esc(label)}"><option value="">${esc(label)}: Semua</option>${o.map((v) => `<option ${v === cur ? 'selected' : ''}>${esc(v)}</option>`).join('')}</select>`;
      }).join('');
      view.querySelectorAll('[data-filter]').forEach((s) => s.addEventListener('change', () => {
        state.filters[s.dataset.filter] = s.value;
        state.page = 1;
        syncResetBtn();
        load();
      }));
    } catch (e) {  }
  }

  async function load() {
    const cached = Api.peek(key + '.list', state);
    if (!cached) wrap.classList.add('dim');
    try {
      const r = await Api.call(key + '.list', state, { cache: true });
      renderTable(r);
    } catch (e) {
      wrap.innerHTML = `<div class="empty"><div class="empty-ic">${icon('alert', 26)}</div><p>${esc(e.message)}</p></div>`;
      pager.hidden = true;
    }
    wrap.classList.remove('dim');
  }

  function renderTable(r) {
    totalPill.textContent = `${r.total} Dokumen`;
    totalPill.hidden = false;

    if (!r.items.length) {
      const filtered = state.q || Object.values(state.filters).some(Boolean);
      wrap.innerHTML = `<div class="empty">
        <div class="empty-ic">${icon('folder', 26)}</div>
        <p>${filtered ? 'Tidak ada arsip yang cocok dengan pencarian' : 'Belum ada dokumen pada ' + esc(def.title)}</p>
        <div class="small">${filtered ? 'Coba gunakan kata kunci lain atau atur ulang filter.' : (canCreate ? 'Klik tombol Tambah di kanan atas untuk mulai mengunggah arsip.' : 'Dokumen yang diunggah akan tampil di halaman ini.')}</div>
      </div>`;
      pager.hidden = true;
      pager.innerHTML = '';
      return;
    }

    const head = def.columns.map((c) => `<th>${esc(c.label)}</th>`).join('') + '<th>Berkas</th><th class="right">Aksi</th>';
    const rows = r.items.map((it) => `<tr>${def.columns.map((c) => `<td>${c.render(it)}</td>`).join('')}
      <td>${fileChip(it.file_name, it.size)}</td>
      <td class="right actions">
        <div class="act-group">
          <button class="icon-btn act" data-view="${esc(it.id)}" title="Pratinjau" aria-label="Lihat">${icon('eye', 17)}</button>
          <button class="icon-btn act" data-dl="${esc(it.id)}" title="Unduh" aria-label="Unduh">${icon('download', 17)}</button>
          ${it.can_write ? `<button class="icon-btn act" data-edit="${esc(it.id)}" title="Ubah" aria-label="Ubah">${icon('edit', 17)}</button>
          <button class="icon-btn act danger" data-del="${esc(it.id)}" title="Hapus" aria-label="Hapus">${icon('trash', 17)}</button>` : ''}
        </div>
      </td></tr>`).join('');
    wrap.innerHTML = `<div class="table-scroll"><table><thead><tr>${head}</tr></thead><tbody>${rows}</tbody></table></div>`;

    const byId = Object.fromEntries(r.items.map((i) => [i.id, i]));
    wrap.querySelectorAll('[data-view]').forEach((b) => b.onclick = () => viewFile(b, byId[b.dataset.view]));
    wrap.querySelectorAll('[data-dl]').forEach((b) => b.onclick = () => download(b, byId[b.dataset.dl]));
    wrap.querySelectorAll('[data-edit]').forEach((b) => b.onclick = () => openForm(byId[b.dataset.edit]));
    wrap.querySelectorAll('[data-del]').forEach((b) => b.onclick = () => remove(byId[b.dataset.del]));

    const from = (r.page - 1) * r.pageSize + 1;
    const to = Math.min(r.page * r.pageSize, r.total);
    pager.hidden = false;
    pager.innerHTML = `<span class="muted small">Menampilkan <strong>${from}&ndash;${to}</strong> dari <strong>${r.total}</strong> arsip</span>
      <div class="pager-nav">
        <button class="btn sm" id="prev" ${r.page <= 1 ? 'disabled' : ''}>Sebelumnya</button>
        <span class="small pg">Hal. ${r.page} / ${r.pages}</span>
        <button class="btn sm" id="next" ${r.page >= r.pages ? 'disabled' : ''}>Berikutnya</button>
      </div>`;
    const prev = pager.querySelector('#prev'), next = pager.querySelector('#next');
    if (prev) prev.onclick = () => { state.page--; load(); };
    if (next) next.onclick = () => { state.page++; load(); };
  }

  async function download(btn, item) {
    btn.disabled = true;
    toast('Menyiapkan berkas unduhan...');
    try {
      const f = await Api.call(key + '.download', { id: item.id });
      saveBase64(f.base64, f.mime, f.file_name);
    } catch (e) { toast(e.message, 'error'); }
    btn.disabled = false;
  }

  async function viewFile(btn, item) {
    btn.disabled = true;
    const office = !/^image\//.test(item.mime) && item.mime !== 'application/pdf';
    const ld = UI.loading(office ? 'Mengonversi dokumen ke PDF, mohon tunggu beberapa detik...' : 'Membuka pratinjau berkas...');
    try {
      const f = await Api.call(key + (office ? '.preview' : '.download'), { id: item.id });
      ld.setText('Menampilkan pratinjau...');
      const isImg = /^image\//.test(f.mime);
      const url = URL.createObjectURL(base64ToBlob(f.base64, f.mime));
      const mobile = window.matchMedia('(max-width: 720px)').matches || /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
      const content = isImg
        ? `<div class="viewer img"><img src="${url}" alt="${esc(item.file_name)}"></div>`
        : mobile
          ? `<div class="viewer mobile-pdf"><p>Pada perangkat seluler, dokumen paling nyaman dibuka di tab baru agar mudah diperbesar dan digulir.</p><a class="btn primary" href="${url}" target="_blank" rel="noopener">Buka di Tab Baru</a></div>`
          : `<iframe class="viewer" src="${url}" title="${esc(item.file_name)}"></iframe>`;
      const m = modal({
        title: item.file_name, xl: true,
        body: content + `<div class="form-actions"><button class="btn" data-dl2>${icon('download')} Unduh Berkas Asli</button><button class="btn primary" data-no>Tutup</button></div>`,
        onClose: () => setTimeout(() => URL.revokeObjectURL(url), mobile ? 120000 : 0)
      });
      m.el.querySelector('[data-no]').onclick = m.close;
      m.el.querySelector('[data-dl2]').onclick = async (ev) => {
        if (!office) { saveBase64(f.base64, f.mime, item.file_name); return; }
        const b = ev.currentTarget;
        setBusy(b, true, 'Menyiapkan...');
        try {
          const o = await Api.call(key + '.download', { id: item.id });
          saveBase64(o.base64, o.mime, o.file_name);
        } catch (e) { toast(e.message, 'error'); }
        setBusy(b, false);
      };
    } catch (e) { toast(e.message, 'error'); }
    ld.close();
    btn.disabled = false;
  }

  async function remove(item) {
    if (!(await confirmBox('Hapus arsip ini beserta berkasnya dari penyimpanan? Tindakan ini tidak dapat dibatalkan.'))) return;
    try {
      await Api.call(key + '.delete', { id: item.id });
      toast('Arsip berhasil dihapus.', 'success');
      loadFilters(); load();
    } catch (e) { toast(e.message, 'error'); }
  }

  function openForm(item) {
    const editing = !!item;
    const fieldHtml = def.fields.map((f) => {
      const val = editing ? item[f.name] : (f.def ? f.def() : '');
      let input;
      if (f.type === 'select') {
        input = `<select name="${f.name}" ${f.req ? 'required' : ''}><option value="">Pilih ${esc(f.label)}...</option>${f.options.map((o) => `<option ${o === val ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>`;
      } else if (f.type === 'textarea') {
        input = `<textarea name="${f.name}" rows="3" maxlength="2000" ${f.placeholder ? `placeholder="${esc(f.placeholder)}"` : ''}>${esc(val)}</textarea>`;
      } else {
        input = `<input type="${f.type}" name="${f.name}" value="${esc(val)}" ${f.req ? 'required' : ''} ${f.placeholder ? `placeholder="${esc(f.placeholder)}"` : ''}>`;
      }
      return `<label class="field ${f.full ? 'full' : ''}"><span>${esc(f.label)}${f.req ? ' <b class="req">*</b>' : ''}</span>${input}</label>`;
    }).join('');

    const m = modal({
      title: (editing ? 'Ubah ' : 'Tambah ') + def.title, wide: true,
      body: `<form id="f" novalidate><div class="form-grid">${fieldHtml}
        <div class="field full">
          <span>Berkas Dokumen ${editing ? '(kosongkan bila tidak diganti)' : '<b class="req">*</b>'}</span>
          <div class="file-drop" id="dropzone">
            <input type="file" name="file" id="file-in" accept="${ACCEPT}">
            <div class="file-drop-ic">${icon('upload', 20)}</div>
            <div class="file-drop-title" id="drop-title"><b>Pilih berkas</b> atau seret dokumen ke sini</div>
            <div class="file-drop-sub" id="drop-sub">${editing ? 'Berkas saat ini: ' + esc(item.file_name) + ' • ' : ''}PDF, Word, Excel, PowerPoint, JPG, PNG (Maks. 8 MB)</div>
          </div>
        </div>
        </div><div class="form-error" id="ferr" hidden></div>
        <div class="form-actions"><button type="button" class="btn" data-close2>Batal</button>
        <button class="btn primary" type="submit">${editing ? 'Simpan Perubahan' : 'Simpan Arsip'}</button></div></form>`
    });
    const form = m.el.querySelector('#f');
    const errBox = m.el.querySelector('#ferr');
    const drop = m.el.querySelector('#dropzone');
    const fileIn = m.el.querySelector('#file-in');
    const dropTitle = m.el.querySelector('#drop-title');
    const dropSub = m.el.querySelector('#drop-sub');
    const dropIc = drop.querySelector('.file-drop-ic');

    const updateDrop = () => {
      const f = fileIn.files[0];
      if (f) {
        drop.classList.add('has-file');
        dropIc.innerHTML = icon('check', 20);
        dropIc.classList.remove('pop-ic');
        void dropIc.offsetWidth;
        dropIc.classList.add('pop-ic');
        dropTitle.textContent = f.name;
        dropSub.textContent = `Ukuran berkas: ${fmtSize(f.size)} • Klik untuk mengganti`;
      } else {
        drop.classList.remove('has-file');
        dropIc.classList.remove('pop-ic');
        dropIc.innerHTML = icon('upload', 20);
        dropTitle.innerHTML = '<b>Pilih berkas</b> atau seret dokumen ke sini';
        dropSub.textContent = (editing ? 'Berkas saat ini: ' + item.file_name + ' • ' : '') + 'PDF, Word, Excel, PowerPoint, JPG, PNG (Maks. 8 MB)';
      }
    };
    fileIn.addEventListener('change', updateDrop);
    ['dragenter', 'dragover'].forEach((ev) => drop.addEventListener(ev, () => drop.classList.add('dragover')));
    ['dragleave', 'drop'].forEach((ev) => drop.addEventListener(ev, () => drop.classList.remove('dragover')));

    m.el.querySelector('[data-close2]').onclick = m.close;
    const showErr = (t) => { errBox.textContent = t; errBox.hidden = false; };

    form.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      errBox.hidden = true;
      const fd = new FormData(form);
      const data = {};
      for (const f of def.fields) {
        data[f.name] = String(fd.get(f.name) || '').trim();
        if (f.req && !data[f.name]) return showErr(`${f.label} wajib diisi.`);
      }
      if (data.tahun_ajaran !== undefined && !/^\d{4}\/\d{4}$/.test(data.tahun_ajaran)) return showErr('Format Tahun Ajaran: 2025/2026');
      const file = form.elements.file.files[0];
      if (!editing && !file) return showErr('Berkas dokumen wajib diunggah.');
      if (file && file.size > MAX_FILE) return showErr('Ukuran berkas maksimal 8 MB.');

      const btn = form.querySelector('button[type=submit]');
      setBusy(btn, true, file ? 'Mengunggah...' : 'Menyimpan...');
      try {
        if (file) data.file = { name: file.name, base64: await fileToBase64(file) };
        if (editing) data.id = item.id;
        await Api.call(key + (editing ? '.update' : '.create'), data);
        m.close();
        toast(editing ? 'Arsip berhasil diperbarui.' : 'Arsip baru berhasil ditambahkan.', 'success');
        loadFilters(); load();
      } catch (e) {
        showErr(e.message); setBusy(btn, false);
      }
    });
  }

  qInput.addEventListener('input', debounce((e) => {
    state.q = e.target.value.trim();
    state.page = 1;
    syncResetBtn();
    load();
  }));
  const add = view.querySelector('#btn-add');
  if (add) add.onclick = () => openForm(null);

  if (canCreate && location.hash.includes('?new=1')) {
    history.replaceState(null, '', '#/' + key);
    setTimeout(() => openForm(null), 40);
  }

  loadFilters();
  await load();
}

async function renderUsers(view, user) {
  view.innerHTML = `<div class="page-head">
      <div class="page-title-group">
        <div class="page-ic">${icon('users', 22)}</div>
        <div>
          <div class="page-title-row">
            <h1>Manajemen Pengguna</h1>
            <span class="count-pill" id="user-count" hidden></span>
          </div>
          <p class="muted">Kelola data Kepala Sekolah, akun administrator, guru, dan hak akses portal arsip.</p>
        </div>
      </div>
      <button class="btn primary" id="btn-add">${icon('plus', 18)} Tambah Pengguna</button>
    </div>

    <section class="card kepsek-card" id="kepsek-box">
      <div class="kepsek-card-inner">
        <div class="sk sk-ic" style="border-radius:50%;width:60px;height:60px"></div>
        <div class="sk-lines"><div class="sk sk-line" style="width:180px;height:18px"></div><div class="sk sk-line" style="width:260px"></div></div>
      </div>
    </section>

    <section class="card">
      <div class="toolbar">
        <div class="search">${icon('search', 18)}<input type="search" id="user-q" placeholder="Cari nama, username, atau NIP..." autocomplete="off"></div>
      </div>
      <div id="table-wrap">${Api.peek('users.list') ? '' : UI.sk.table(6, 6)}</div>
    </section>`;
  const wrap = view.querySelector('#table-wrap');
  const kepsekBox = view.querySelector('#kepsek-box');
  const countPill = view.querySelector('#user-count');
  const qIn = view.querySelector('#user-q');
  let allUsers = [];
  let kepsek = { nama: '', nip: '', pangkat: '', periode: '', foto: '' };

  function drawKepsek() {
    const filled = !!kepsek.nama;
    const hasPhoto = filled && !!validFotoUrl(kepsek.foto);
    const meta = [
      kepsek.nip ? `<span><strong>NIP:</strong> ${esc(kepsek.nip)}</span>` : '',
      kepsek.pangkat ? `<span><strong>Pangkat/Gol:</strong> ${esc(kepsek.pangkat)}</span>` : '',
      kepsek.periode ? `<span><strong>Periode:</strong> ${esc(kepsek.periode)}</span>` : ''
    ].filter(Boolean).join('<span class="dot">&bull;</span>');

    kepsekBox.innerHTML = `<div class="kepsek-card-inner">
      <div class="kepsek-left">
        ${filled
          ? `<div class="avatar xl ${hasPhoto ? 'has-photo' : ''}">${avatarInnerHtml(kepsek)}</div>`
          : `<div class="kepsek-placeholder">${icon('award', 26)}</div>`}
        <div class="kepsek-body">
          <div class="kepsek-badges">
            <span class="badge r-kepsek">${icon('award', 13)} Kepala Sekolah</span>
            <span class="badge s-nologin">Data Pejabat • Tanpa Login</span>
          </div>
          ${filled
            ? `<h3 class="kepsek-name">${esc(kepsek.nama)}</h3>
               <div class="kepsek-meta">${meta || '<span class="muted">NIP / Pangkat belum diisi</span>'}</div>`
            : `<h3 class="kepsek-name muted">Belum ada data Kepala Sekolah</h3>
               <div class="kepsek-meta"><span class="muted">Simpan nama, NIP, pangkat, periode jabatan, dan foto Kepala Sekolah sebagai informasi resmi sekolah.</span></div>`}
        </div>
      </div>
      <div class="kepsek-actions">
        <button type="button" class="btn ${filled ? '' : 'primary'}" id="btn-edit-kepsek">
          ${icon(filled ? 'edit' : 'plus', 16)} ${filled ? 'Ubah Data Kepsek' : 'Atur Kepala Sekolah'}
        </button>
      </div>
    </div>`;
    kepsekBox.querySelector('#btn-edit-kepsek').onclick = () => openKepsekForm();
  }

  async function loadKepsek() {
    try {
      kepsek = await Api.call('settings.kepsek', {}, { cache: true });
    } catch (e) {  }
    drawKepsek();
  }

  function openKepsekForm() {
    let fotoVal = validFotoUrl(kepsek.foto);
    let fotoChanged = false;

    const m = modal({
      title: 'Data Kepala Sekolah (Tanpa Akun Login)',
      wide: true,
      body: `<form id="f-ks" novalidate>
        <div class="photo-picker">
          <div class="avatar xl ${fotoVal ? 'has-photo' : ''}" id="ks-av">${fotoVal ? `<img src="${esc(fotoVal)}" alt="Kepala Sekolah">` : esc(initials(kepsek.nama || 'KS'))}</div>
          <div class="photo-picker-body">
            <div class="photo-picker-title">Foto Kepala Sekolah</div>
            <div class="photo-picker-actions">
              <label class="btn sm" for="ks-foto">${icon('camera', 15)} Pilih Foto</label>
              <input type="file" id="ks-foto" accept="image/jpeg,image/png,image/webp" hidden>
              <button type="button" class="btn sm ghost-danger" id="ks-foto-del" ${fotoVal ? '' : 'hidden'}>${icon('trash', 14)} Hapus</button>
            </div>
            <small class="muted" id="ks-foto-info">Opsional. JPG, PNG, atau WebP (dikompres otomatis 256&times;256 px).</small>
          </div>
        </div>
        <div class="form-grid">
          <label class="field full"><span>Nama Lengkap &amp; Gelar <b class="req">*</b></span>
            <input name="nama" value="${esc(kepsek.nama)}" maxlength="120" placeholder="Contoh: Drs. Ahmad Suryadi, M.Pd." required></label>
          <label class="field"><span>NIP</span>
            <input name="nip" value="${esc(kepsek.nip)}" maxlength="35" placeholder="Contoh: 19720514 199802 1 002"></label>
          <label class="field"><span>Pangkat / Golongan</span>
            <input name="pangkat" value="${esc(kepsek.pangkat)}" maxlength="80" placeholder="Contoh: Pembina Tk. I, IV/b"></label>
          <label class="field full"><span>Periode Menjabat / Keterangan</span>
            <input name="periode" value="${esc(kepsek.periode)}" maxlength="50" placeholder="Contoh: 2024 - Sekarang"></label>
        </div>
        <div class="form-error" id="ferr" hidden></div>
        <div class="form-actions">
          <button type="button" class="btn" data-close2>Batal</button>
          <button class="btn primary" type="submit">Simpan Kepala Sekolah</button>
        </div>
      </form>`
    });

    const f = m.el.querySelector('#f-ks'), err = m.el.querySelector('#ferr');
    const avPrev = m.el.querySelector('#ks-av');
    const fotoIn = m.el.querySelector('#ks-foto');
    const fotoDel = m.el.querySelector('#ks-foto-del');
    const fotoInfo = m.el.querySelector('#ks-foto-info');

    const refreshPreview = () => {
      const nm = f.elements.nama.value.trim() || kepsek.nama || 'KS';
      avPrev.classList.toggle('has-photo', !!fotoVal);
      avPrev.innerHTML = fotoVal ? `<img src="${esc(fotoVal)}" alt="${esc(nm)}">` : esc(initials(nm));
      fotoDel.hidden = !fotoVal;
    };

    f.elements.nama.addEventListener('input', () => { if (!fotoVal) refreshPreview(); });

    fotoIn.addEventListener('change', async () => {
      const file = fotoIn.files[0];
      fotoIn.value = '';
      if (!file) return;
      err.hidden = true;
      const origSize = file.size;
      fotoInfo.textContent = 'Mengompres foto...';
      try {
        const res = await compressAvatar(file);
        fotoVal = res.dataUrl;
        fotoChanged = true;
        refreshPreview();
        fotoInfo.textContent = origSize > res.bytes
          ? `Siap disimpan (${fmtSize(origSize)} dikompres menjadi ${fmtSize(res.bytes)})`
          : `Siap disimpan (${fmtSize(res.bytes)})`;
      } catch (e) {
        fotoInfo.textContent = 'Opsional. JPG, PNG, atau WebP (dikompres otomatis 256×256 px).';
        err.textContent = e.message;
        err.hidden = false;
      }
    });

    fotoDel.addEventListener('click', () => {
      fotoVal = '';
      fotoChanged = true;
      refreshPreview();
      fotoInfo.textContent = 'Foto akan dihapus saat disimpan.';
    });

    m.el.querySelector('[data-close2]').onclick = m.close;
    f.addEventListener('submit', async (ev) => {
      ev.preventDefault(); err.hidden = true;
      const nama = f.elements.nama.value.trim();
      if (!nama) { err.textContent = 'Nama Kepala Sekolah wajib diisi.'; err.hidden = false; return; }
      const btn = f.querySelector('button[type=submit]');
      setBusy(btn, true, 'Menyimpan...');
      try {
        const payload = {
          nama,
          nip: f.elements.nip.value.trim(),
          pangkat: f.elements.pangkat.value.trim(),
          periode: f.elements.periode.value.trim()
        };
        if (fotoChanged) payload.foto = fotoVal;
        kepsek = await Api.call('settings.updateKepsek', payload);
        drawKepsek();
        m.close();
        toast('Data Kepala Sekolah berhasil disimpan.', 'success');
      } catch (e) {
        err.textContent = e.message; err.hidden = false; setBusy(btn, false);
      }
    });
  }

  function draw() {
    const q = qIn.value.trim().toLowerCase();
    const list = q ? allUsers.filter((u) =>
      [u.nama, u.username, u.nip, u.role].some((v) => String(v || '').toLowerCase().includes(q))
    ) : allUsers;

    countPill.textContent = `${allUsers.length} Akun`;
    countPill.hidden = false;

    if (!list.length) {
      wrap.innerHTML = `<div class="empty"><div class="empty-ic">${icon('users', 26)}</div><p>Tidak ada pengguna yang cocok.</p></div>`;
      return;
    }

    const byId = Object.fromEntries(list.map((u) => [u.id, u]));
    wrap.innerHTML = `<div class="table-scroll"><table><thead><tr><th>Nama Pengguna</th><th>Username</th><th>NIP</th><th>Peran</th><th>Status</th><th class="right">Aksi</th></tr></thead><tbody>
      ${list.map((u) => {
        const hasPhoto = !!validFotoUrl(u.foto);
        return `<tr>
        <td>
          <div style="display:flex;align-items:center;gap:11px">
            <span class="avatar ${hasPhoto ? 'has-photo' : ''}" style="width:34px;height:34px;font-size:.8rem">${avatarInnerHtml(u)}</span>
            <strong>${esc(u.nama)}</strong>
          </div>
        </td>
        <td><code>${esc(u.username)}</code></td>
        <td>${esc(u.nip || '-')}</td>
        <td><span class="badge r-${esc(u.role)}">${u.role === 'admin' ? 'Admin' : 'Guru'}</span></td>
        <td>${u.aktif ? '<span class="badge s-aktif">Aktif</span>' : '<span class="badge s-nonaktif">Nonaktif</span>'}</td>
        <td class="right actions">
          <div class="act-group">
            <button class="icon-btn act" data-edit="${esc(u.id)}" title="Ubah" aria-label="Ubah">${icon('edit', 17)}</button>
            <button class="icon-btn act" data-reset="${esc(u.id)}" title="Reset password" aria-label="Reset password">${icon('key', 17)}</button>
            ${u.id !== user.id ? `<button class="icon-btn act danger" data-del="${esc(u.id)}" title="Hapus" aria-label="Hapus">${icon('trash', 17)}</button>` : ''}
          </div>
        </td></tr>`;
      }).join('')}</tbody></table></div>`;
    wrap.querySelectorAll('[data-edit]').forEach((b) => b.onclick = () => form(byId[b.dataset.edit]));
    wrap.querySelectorAll('[data-reset]').forEach((b) => b.onclick = () => resetPw(byId[b.dataset.reset]));
    wrap.querySelectorAll('[data-del]').forEach((b) => b.onclick = async () => {
      const u = byId[b.dataset.del];
      if (!(await confirmBox(`Hapus pengguna "${u.nama}"? Arsip yang pernah diunggah tetap tersimpan.`))) return;
      try { await Api.call('users.delete', { id: u.id }); toast('Pengguna dihapus.', 'success'); load(); } catch (e) { toast(e.message, 'error'); }
    });
  }

  async function load() {
    allUsers = await Api.call('users.list', {}, { cache: true });
    draw();
  }

  qIn.addEventListener('input', draw);

  function form(u) {
    const editing = !!u;
    const self = editing && u.id === user.id;
    const m = modal({
      title: editing ? 'Ubah Pengguna' : 'Tambah Pengguna Baru',
      body: `<form id="f" novalidate><div class="form-grid">
        <label class="field full"><span>Nama Lengkap <b class="req">*</b></span><input name="nama" value="${esc(editing ? u.nama : '')}" placeholder="Nama lengkap beserta gelar" required></label>
        <label class="field"><span>Username <b class="req">*</b></span><input name="username" value="${esc(editing ? u.username : '')}" autocomplete="off" required></label>
        <label class="field"><span>NIP</span><input name="nip" value="${esc(editing ? u.nip : '')}" placeholder="Opsional"></label>
        <label class="field"><span>Peran <b class="req">*</b></span><select name="role" ${self ? 'disabled' : ''}>
          <option value="guru" ${editing && u.role === 'guru' ? 'selected' : ''}>Guru / Pihak Sekolah</option>
          <option value="admin" ${editing && u.role === 'admin' ? 'selected' : ''}>Admin</option></select></label>
        ${editing ? `<label class="field"><span>Status Akun</span><select name="aktif" ${self ? 'disabled' : ''}>
          <option value="1" ${u.aktif ? 'selected' : ''}>Aktif</option><option value="0" ${!u.aktif ? 'selected' : ''}>Nonaktif</option></select></label>`
          : `<label class="field"><span>Password Awal <b class="req">*</b></span><input type="password" name="password" autocomplete="new-password" required><small class="muted">Min. 8 karakter, kombinasi huruf dan angka.</small></label>`}
        </div><div class="form-error" id="ferr" hidden></div>
        <div class="form-actions"><button type="button" class="btn" data-close2>Batal</button><button class="btn primary" type="submit">Simpan</button></div></form>`
    });
    const f = m.el.querySelector('#f'), err = m.el.querySelector('#ferr');
    m.el.querySelector('[data-close2]').onclick = m.close;
    f.addEventListener('submit', async (ev) => {
      ev.preventDefault(); err.hidden = true;
      const g = (n) => (f.elements[n] ? f.elements[n].value.trim() : '');
      const btn = f.querySelector('button[type=submit]');
      setBusy(btn, true, 'Menyimpan...');
      try {
        if (editing) {
          const data = { id: u.id, nama: g('nama'), username: g('username'), nip: g('nip') };
          if (!self) { data.role = g('role'); data.aktif = g('aktif') === '1'; }
          const updated = await Api.call('users.update', data);
          if (self) applyUser(updated);
        } else {
          await Api.call('users.create', { nama: g('nama'), username: g('username'), nip: g('nip'), role: g('role'), password: f.elements.password.value });
        }
        m.close(); toast('Data pengguna berhasil disimpan.', 'success'); load();
      } catch (e) { err.textContent = e.message; err.hidden = false; setBusy(btn, false); }
    });
  }

  function resetPw(u) {
    const m = modal({
      title: 'Reset Password: ' + u.nama,
      body: `<form id="f" novalidate><label class="field"><span>Password Baru <b class="req">*</b></span>
        <input type="password" name="pw" autocomplete="new-password" required><small class="muted">Min. 8 karakter, kombinasi huruf dan angka.</small></label>
        <div class="form-error" id="ferr" hidden></div>
        <div class="form-actions"><button type="button" class="btn" data-close2>Batal</button><button class="btn primary" type="submit">Reset Password</button></div></form>`
    });
    const f = m.el.querySelector('#f'), err = m.el.querySelector('#ferr');
    m.el.querySelector('[data-close2]').onclick = m.close;
    f.addEventListener('submit', async (ev) => {
      ev.preventDefault(); err.hidden = true;
      const btn = f.querySelector('button[type=submit]'); setBusy(btn, true);
      try { await Api.call('users.resetPassword', { id: u.id, new_password: f.elements.pw.value }); m.close(); toast('Password berhasil direset.', 'success'); }
      catch (e) { err.textContent = e.message; err.hidden = false; setBusy(btn, false); }
    });
  }

  view.querySelector('#btn-add').onclick = () => form(null);
  loadKepsek();
  await load();
}

function openChangePassword() {
  const m = modal({
    title: 'Ganti Password Akun',
    body: `<form id="f" novalidate>
      <label class="field"><span>Password Saat Ini</span><input type="password" name="old" autocomplete="current-password" required></label>
      <label class="field"><span>Password Baru</span><input type="password" name="nw" autocomplete="new-password" required><small class="muted">Min. 8 karakter, kombinasi huruf dan angka.</small></label>
      <label class="field"><span>Konfirmasi Password Baru</span><input type="password" name="nw2" autocomplete="new-password" required></label>
      <div class="form-error" id="ferr" hidden></div>
      <div class="form-actions"><button type="button" class="btn" data-close2>Batal</button><button class="btn primary" type="submit">Simpan Password</button></div></form>`
  });
  const f = m.el.querySelector('#f'), err = m.el.querySelector('#ferr');
  m.el.querySelector('[data-close2]').onclick = m.close;
  f.addEventListener('submit', async (ev) => {
    ev.preventDefault(); err.hidden = true;
    if (f.elements.nw.value !== f.elements.nw2.value) { err.textContent = 'Konfirmasi password tidak sama.'; err.hidden = false; return; }
    const btn = f.querySelector('button[type=submit]'); setBusy(btn, true);
    try {
      await Api.call('auth.changePassword', { old_password: f.elements.old.value, new_password: f.elements.nw.value });
      m.close(); toast('Password berhasil diperbarui.', 'success');
    } catch (e) { err.textContent = e.message; err.hidden = false; setBusy(btn, false); }
  });
}

function openProfile() {
  let me = currentUser || Api.user();
  if (!me) {
    Api.call('auth.me', {}, { cache: true }).then((u) => { applyUser(u); openProfile(); }).catch((e) => toast(e.message, 'error'));
    return;
  }

  const buildBody = (u) => {
    const row = (k, v) => `<div class="kv"><dt>${esc(k)}</dt><dd>${v}</dd></div>`;
    const hasPhoto = !!validFotoUrl(u.foto);
    return `<div class="profile-head">
        <div class="avatar xl ${hasPhoto ? 'has-photo' : ''}">${avatarInnerHtml(u)}</div>
        <div class="profile-meta"><strong>${esc(u.nama)}</strong><div class="muted">${u.role === 'admin' ? 'Administrator Sekolah' : 'Guru / Pihak Sekolah'}</div></div>
      </div>
      <dl class="kvs">
        ${row('Nama Lengkap', esc(u.nama))}
        ${row('Username', esc(u.username))}
        ${row('NIP', esc(u.nip || '-'))}
        ${row('Peran Akses', u.role === 'admin' ? 'Admin' : 'Guru / Pihak Sekolah')}
        ${row('Terakhir Masuk', fmtDateTime(u.last_login))}
        ${row('Terdaftar Sejak', fmtDateTime(u.created_at))}
      </dl>
      <div class="form-actions"><button class="btn" data-close2>Tutup</button>
        <button class="btn primary" data-edit>${icon('edit')} Edit Profil</button></div>`;
  };

  let alive = true;
  const m = modal({
    title: 'Profil Saya',
    body: buildBody(me),
    onClose: () => { alive = false; }
  });

  const bindActions = () => {
    m.el.querySelector('[data-close2]').onclick = m.close;
    m.el.querySelector('[data-edit]').onclick = () => { m.close(); openEditProfile(me); };
  };
  bindActions();

  if (!Api.peek('auth.me')) {
    Api.call('auth.me', {}, { cache: true }).then((fresh) => {
      if (!fresh) return;
      me = fresh;
      applyUser(fresh);
      if (alive && document.body.contains(m.el)) {
        m.el.querySelector('.modal-body').innerHTML = buildBody(fresh);
        bindActions();
      }
    }).catch(() => {});
  }
}

function openEditProfile(me) {
  let fotoVal = validFotoUrl(me.foto);
  let fotoChanged = false;

  const m = modal({
    title: 'Edit Informasi Profil',
    body: `<form id="f" novalidate>
      <div class="photo-picker">
        <div class="avatar xl ${fotoVal ? 'has-photo' : ''}" id="av-prev">${avatarInnerHtml(me)}</div>
        <div class="photo-picker-body">
          <div class="photo-picker-title">Foto Profil</div>
          <div class="photo-picker-actions">
            <label class="btn sm" for="foto-in">${icon('camera', 15)} Pilih Foto</label>
            <input type="file" id="foto-in" accept="image/jpeg,image/png,image/webp" hidden>
            <button type="button" class="btn sm ghost-danger" id="foto-del" ${fotoVal ? '' : 'hidden'}>${icon('trash', 14)} Hapus</button>
          </div>
          <small class="muted" id="foto-info">JPG, PNG, atau WebP. Dikompres otomatis ke ukuran optimal (256&times;256 px).</small>
        </div>
      </div>
      <label class="field"><span>Nama Lengkap <b class="req">*</b></span><input name="nama" value="${esc(me.nama)}" maxlength="100" required></label>
      <label class="field"><span>NIP</span><input name="nip" value="${esc(me.nip)}" maxlength="30"></label>
      <label class="field"><span>Username <b class="req">*</b></span><input name="username" value="${esc(me.username)}" autocomplete="off" required><small class="muted">Peran akses hanya dapat diubah oleh administrator.</small></label>
      <div class="form-error" id="ferr" hidden></div>
      <div class="form-actions between"><button type="button" class="btn ghost-link" data-pass>${icon('key')} Ganti Password</button>
        <span><button type="button" class="btn" data-close2>Batal</button> <button class="btn primary" type="submit">Simpan</button></span></div></form>`
  });
  const f = m.el.querySelector('#f'), err = m.el.querySelector('#ferr');
  const avPrev = m.el.querySelector('#av-prev');
  const fotoIn = m.el.querySelector('#foto-in');
  const fotoDel = m.el.querySelector('#foto-del');
  const fotoInfo = m.el.querySelector('#foto-info');

  const refreshPreview = () => {
    const currentNama = f.elements.nama.value.trim() || me.nama;
    avPrev.classList.toggle('has-photo', !!fotoVal);
    avPrev.innerHTML = fotoVal ? `<img src="${esc(fotoVal)}" alt="${esc(currentNama)}">` : esc(initials(currentNama));
    fotoDel.hidden = !fotoVal;
  };

  f.elements.nama.addEventListener('input', () => {
    if (!fotoVal) refreshPreview();
  });

  fotoIn.addEventListener('change', async () => {
    const file = fotoIn.files[0];
    fotoIn.value = '';
    if (!file) return;
    err.hidden = true;
    const origSize = file.size;
    fotoInfo.textContent = 'Mengompres foto...';
    try {
      const res = await compressAvatar(file);
      fotoVal = res.dataUrl;
      fotoChanged = true;
      refreshPreview();
      fotoInfo.textContent = origSize > res.bytes
        ? `Siap disimpan (${fmtSize(origSize)} dikompres menjadi ${fmtSize(res.bytes)} • ${res.width}×${res.height} px)`
        : `Siap disimpan (${fmtSize(res.bytes)} • ${res.width}×${res.height} px)`;
    } catch (e) {
      fotoInfo.textContent = 'JPG, PNG, atau WebP. Dikompres otomatis ke ukuran optimal (256×256 px).';
      err.textContent = e.message;
      err.hidden = false;
    }
  });

  fotoDel.addEventListener('click', () => {
    fotoVal = '';
    fotoChanged = true;
    refreshPreview();
    fotoInfo.textContent = 'Foto profil akan dihapus saat disimpan.';
  });

  m.el.querySelector('[data-close2]').onclick = () => { m.close(); openProfile(); };
  m.el.querySelector('[data-pass]').onclick = () => { m.close(); openChangePassword(); };
  f.addEventListener('submit', async (ev) => {
    ev.preventDefault(); err.hidden = true;
    const nama = f.elements.nama.value.trim();
    const username = f.elements.username.value.trim().toLowerCase();
    if (!nama) { err.textContent = 'Nama wajib diisi.'; err.hidden = false; return; }
    if (!username) { err.textContent = 'Username wajib diisi.'; err.hidden = false; return; }
    const btn = f.querySelector('button[type=submit]'); setBusy(btn, true, 'Menyimpan...');
    try {
      const payload = { nama, username, nip: f.elements.nip.value.trim() };
      if (fotoChanged) payload.foto = fotoVal;
      const u = await Api.call('auth.updateProfile', payload);
      applyUser(u);
      m.close(); toast('Profil berhasil diperbarui.', 'success'); openProfile();
    } catch (e) { err.textContent = e.message; err.hidden = false; setBusy(btn, false); }
  });
}
