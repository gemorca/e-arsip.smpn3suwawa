/* pages.js - halaman: Dashboard, Arsip (Modul/Nilai/Surat), Pengguna */

const { esc, icon, toast, modal, confirmBox, fmtDate, fmtDateTime, fmtSize, fmtMonth, fileToBase64, base64ToBlob, saveBase64, setBusy, debounce } = UI;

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

const badge = (v) => `<span class="badge s-${esc(String(v).toLowerCase())}">${esc(v)}</span>`;

/* ---------- Definisi resource ---------- */
const RESOURCES = {
  modul: {
    title: 'Arsip Modul', nav: 'Arsip Modul', icon: 'book', canCreate: () => true,
    subtitle: 'Modul ajar, RPP, dan bahan ajar guru.',
    fields: [
      { name: 'judul', label: 'Judul Modul', type: 'text', req: true, full: true },
      { name: 'mapel', label: 'Mata Pelajaran', type: 'text', req: true },
      { name: 'kelas', label: 'Kelas', type: 'select', options: KELAS, req: true },
      { name: 'semester', label: 'Semester', type: 'select', options: SEMESTER, req: true },
      { name: 'tahun_ajaran', label: 'Tahun Ajaran', type: 'text', req: true, def: tahunAjaranNow, placeholder: '2025/2026' },
      { name: 'deskripsi', label: 'Deskripsi', type: 'textarea', full: true }
    ],
    columns: [
      { label: 'Judul', render: (r) => `<strong>${esc(r.judul)}</strong>${r.deskripsi ? `<div class="muted small clamp">${esc(r.deskripsi)}</div>` : ''}` },
      { label: 'Mapel', render: (r) => esc(r.mapel) },
      { label: 'Kelas', render: (r) => esc(r.kelas) },
      { label: 'Semester', render: (r) => `${esc(r.semester)}<div class="muted small">${esc(r.tahun_ajaran)}</div>` },
      { label: 'Pengunggah', render: (r) => esc(r.uploader_nama) },
      { label: 'Diunggah', render: (r) => fmtDate(r.created_at) }
    ],
    filters: [['mapel', 'Mapel'], ['kelas', 'Kelas'], ['semester', 'Semester'], ['tahun_ajaran', 'Tahun Ajaran']]
  },
  nilai: {
    title: 'Arsip Nilai', nav: 'Arsip Nilai', icon: 'grade', canCreate: () => true,
    subtitle: 'Rekap nilai. Guru hanya melihat arsip miliknya sendiri.',
    fields: [
      { name: 'mapel', label: 'Mata Pelajaran', type: 'text', req: true },
      { name: 'kelas', label: 'Kelas', type: 'select', options: KELAS, req: true },
      { name: 'semester', label: 'Semester', type: 'select', options: SEMESTER, req: true },
      { name: 'tahun_ajaran', label: 'Tahun Ajaran', type: 'text', req: true, def: tahunAjaranNow, placeholder: '2025/2026' },
      { name: 'jenis', label: 'Jenis Nilai', type: 'select', options: ['Harian', 'UTS', 'UAS', 'Tugas', 'Praktik', 'Rapor', 'Lainnya'], req: true },
      { name: 'keterangan', label: 'Keterangan', type: 'textarea', full: true }
    ],
    columns: [
      { label: 'Mapel', render: (r) => `<strong>${esc(r.mapel)}</strong>${r.keterangan ? `<div class="muted small clamp">${esc(r.keterangan)}</div>` : ''}` },
      { label: 'Kelas', render: (r) => esc(r.kelas) },
      { label: 'Jenis', render: (r) => esc(r.jenis) },
      { label: 'Semester', render: (r) => `${esc(r.semester)}<div class="muted small">${esc(r.tahun_ajaran)}</div>` },
      { label: 'Pengunggah', render: (r) => esc(r.uploader_nama) },
      { label: 'Diunggah', render: (r) => fmtDate(r.created_at) }
    ],
    filters: [['mapel', 'Mapel'], ['kelas', 'Kelas'], ['semester', 'Semester'], ['tahun_ajaran', 'Tahun Ajaran'], ['jenis', 'Jenis']]
  },
  suratmasuk: {
    title: 'Surat Masuk', nav: 'Surat Masuk', icon: 'inbox', canCreate: (u) => u.role === 'admin',
    subtitle: 'Arsip surat yang diterima sekolah.',
    fields: [
      { name: 'no_agenda', label: 'No. Agenda', type: 'text' },
      { name: 'no_surat', label: 'Nomor Surat', type: 'text', req: true },
      { name: 'tanggal_surat', label: 'Tanggal Surat', type: 'date', req: true },
      { name: 'tanggal_terima', label: 'Tanggal Diterima', type: 'date', req: true, def: () => new Date().toISOString().slice(0, 10) },
      { name: 'pengirim', label: 'Pengirim', type: 'text', req: true, full: true },
      { name: 'perihal', label: 'Perihal', type: 'text', req: true, full: true },
      { name: 'sifat', label: 'Sifat', type: 'select', options: SIFAT, req: true },
      { name: 'keterangan', label: 'Keterangan', type: 'textarea', full: true }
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
    subtitle: 'Arsip surat yang dikirim sekolah.',
    fields: [
      { name: 'no_surat', label: 'Nomor Surat', type: 'text', req: true },
      { name: 'tanggal_surat', label: 'Tanggal Surat', type: 'date', req: true, def: () => new Date().toISOString().slice(0, 10) },
      { name: 'tujuan', label: 'Tujuan', type: 'text', req: true, full: true },
      { name: 'perihal', label: 'Perihal', type: 'text', req: true, full: true },
      { name: 'sifat', label: 'Sifat', type: 'select', options: SIFAT, req: true },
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

/* ---------- Dashboard ---------- */
const CHART_KEYS = [['modul', 'Modul'], ['nilai', 'Nilai'], ['suratmasuk', 'Surat Masuk'], ['suratkeluar', 'Surat Keluar']];

async function renderDashboard(view, user) {
  if (!Api.peek('dashboard.summary')) {
    view.innerHTML = `<div class="page-head"><div><h1>Dashboard</h1><p class="muted">Selamat datang, ${esc(user.nama)}.</p></div></div>
      ${UI.sk.stats(6)}`;
  }
  const d = await Api.call('dashboard.summary', {}, { cache: true });
  const c = d.counts;

  const stat = (key, label, ic, val, sub) => `<a class="stat" href="${key ? '#/' + key : '#/dashboard'}">
      <div class="stat-ic c-${key || 'storage'}">${icon(ic, 22)}</div>
      <div><div class="stat-num">${val}</div><div class="stat-label">${esc(label)}</div>${sub ? `<div class="muted small">${sub}</div>` : ''}</div></a>`;

  const max = Math.max(1, ...d.per_bulan.map((m) => CHART_KEYS.reduce((s, [k]) => s + m[k], 0)));
  const chart = d.per_bulan.map((m) => {
    const total = CHART_KEYS.reduce((s, [k]) => s + m[k], 0);
    const segs = CHART_KEYS.map(([k, l]) => m[k] ? `<div class="seg c-${k}" style="height:${(m[k] / max) * 100}%" title="${l}: ${m[k]}"></div>` : '').join('');
    return `<div class="bar-col"><div class="bar-total">${total || ''}</div><div class="bar-track">${segs}</div><div class="bar-label">${fmtMonth(m.bulan)}</div></div>`;
  }).join('');
  const legend = CHART_KEYS.map(([k, l]) => `<span class="legend"><i class="c-${k}"></i>${l}</span>`).join('');

  const recent = d.terbaru.length ? d.terbaru.map((r) => `<li>
      <a href="#/${r.jenis}"><strong>${esc(r.judul || '(tanpa judul)')}</strong></a>
      <div class="muted small">${esc(r.label)} &middot; ${esc(r.uploader_nama)} &middot; ${fmtDateTime(r.created_at)}</div></li>`).join('')
    : '<li class="muted">Belum ada arsip.</li>';

  let adminBox = '';
  if (user.role === 'admin') {
    adminBox = `<section class="card"><h2>Aktivitas Terakhir</h2><ul class="list">${d.aktivitas.length ? d.aktivitas.map((a) => `<li>
        <strong>${esc(a.username || 'anonim')}</strong> &middot; ${esc(a.aksi)} ${esc(a.target)}
        <div class="muted small">${fmtDateTime(a.waktu)}${a.detail ? ' &middot; ' + esc(a.detail) : ''}</div></li>`).join('') : '<li class="muted">Belum ada aktivitas.</li>'}</ul></section>`;
  }

  view.innerHTML = `<div class="page-head"><div><h1>Dashboard</h1><p class="muted">Selamat datang, ${esc(user.nama)}.</p></div></div>
    <div class="stats">
      ${stat('modul', 'Arsip Modul', 'book', c.modul)}
      ${stat('nilai', 'Arsip Nilai', 'grade', c.nilai)}
      ${stat('suratmasuk', 'Surat Masuk', 'inbox', c.suratmasuk)}
      ${stat('suratkeluar', 'Surat Keluar', 'send', c.suratkeluar)}
      ${stat('', 'Ukuran Arsip', 'folder', fmtSize(d.storage_bytes))}
      ${d.users ? stat('users', 'Pengguna', 'users', d.users.total, `${d.users.admin} admin, ${d.users.guru} guru`) : ''}
    </div>
    <div class="grid-2">
      <section class="card"><h2>Arsip Ditambahkan (6 Bulan)</h2><div class="chart">${chart}</div><div class="legends">${legend}</div></section>
      <section class="card"><h2>Arsip Terbaru</h2><ul class="list">${recent}</ul></section>
    </div>
    ${adminBox}`;
}

/* ---------- Arsip generik ---------- */
async function renderResource(view, user, key) {
  const def = RESOURCES[key];
  const state = { q: '', page: 1, pageSize: 10, filters: {} };
  const canCreate = def.canCreate(user);

  view.innerHTML = `<div class="page-head"><div><h1>${esc(def.title)}</h1><p class="muted">${esc(def.subtitle)}</p></div>
      ${canCreate ? `<button class="btn primary" id="btn-add">${icon('plus')} Tambah</button>` : ''}</div>
    <section class="card">
      <div class="toolbar">
        <div class="search">${icon('search')}<input type="search" id="q" placeholder="Cari..." autocomplete="off"></div>
        <div class="filters" id="filters"></div>
      </div>
      <div id="table-wrap">${Api.peek(key + '.list', state) ? '' : UI.sk.table(6, 6)}</div>
      <div class="pager" id="pager"></div>
    </section>`;

  const wrap = view.querySelector('#table-wrap');
  const pager = view.querySelector('#pager');

  async function loadFilters() {
    try {
      const opts = await Api.call(key + '.options', {}, { cache: true });
      view.querySelector('#filters').innerHTML = def.filters.map(([f, label]) => {
        const o = opts[f] || [];
        return `<select data-filter="${f}" aria-label="${esc(label)}"><option value="">${esc(label)}: Semua</option>${o.map((v) => `<option>${esc(v)}</option>`).join('')}</select>`;
      }).join('');
      view.querySelectorAll('[data-filter]').forEach((s) => s.addEventListener('change', () => {
        state.filters[s.dataset.filter] = s.value; state.page = 1; load();
      }));
    } catch (e) { /* filter opsional */ }
  }

  async function load() {
    const cached = Api.peek(key + '.list', state);
    if (!cached) wrap.classList.add('dim');
    try {
      const r = await Api.call(key + '.list', state, { cache: true });
      renderTable(r);
    } catch (e) {
      wrap.innerHTML = `<div class="empty">${esc(e.message)}</div>`; pager.innerHTML = '';
    }
    wrap.classList.remove('dim');
  }

  function renderTable(r) {
    if (!r.items.length) {
      wrap.innerHTML = `<div class="empty">${icon('folder', 40)}<p>Tidak ada data${state.q ? ' yang cocok' : ''}.</p></div>`;
      pager.innerHTML = ''; return;
    }
    const head = def.columns.map((c) => `<th>${esc(c.label)}</th>`).join('') + '<th>File</th><th class="right">Aksi</th>';
    const rows = r.items.map((it) => `<tr>${def.columns.map((c) => `<td>${c.render(it)}</td>`).join('')}
      <td><div class="small">${esc(it.file_name)}</div><div class="muted small">${fmtSize(it.size)}</div></td>
      <td class="right actions">
        <button class="icon-btn" data-view="${esc(it.id)}" title="Lihat" aria-label="Lihat">${icon('eye')}</button>
        <button class="icon-btn" data-dl="${esc(it.id)}" title="Unduh" aria-label="Unduh">${icon('download')}</button>
        ${it.can_write ? `<button class="icon-btn" data-edit="${esc(it.id)}" title="Ubah" aria-label="Ubah">${icon('edit')}</button>
        <button class="icon-btn danger" data-del="${esc(it.id)}" title="Hapus" aria-label="Hapus">${icon('trash')}</button>` : ''}
      </td></tr>`).join('');
    wrap.innerHTML = `<div class="table-scroll"><table><thead><tr>${head}</tr></thead><tbody>${rows}</tbody></table></div>`;

    const byId = Object.fromEntries(r.items.map((i) => [i.id, i]));
    wrap.querySelectorAll('[data-view]').forEach((b) => b.onclick = () => viewFile(b, byId[b.dataset.view]));
    wrap.querySelectorAll('[data-dl]').forEach((b) => b.onclick = () => download(b, byId[b.dataset.dl]));
    wrap.querySelectorAll('[data-edit]').forEach((b) => b.onclick = () => openForm(byId[b.dataset.edit]));
    wrap.querySelectorAll('[data-del]').forEach((b) => b.onclick = () => remove(byId[b.dataset.del]));

    const from = (r.page - 1) * r.pageSize + 1;
    const to = Math.min(r.page * r.pageSize, r.total);
    pager.innerHTML = `<span class="muted small">${from}-${to} dari ${r.total}</span>
      <div><button class="btn sm" id="prev" ${r.page <= 1 ? 'disabled' : ''}>Sebelumnya</button>
      <span class="small pg">Hal. ${r.page}/${r.pages}</span>
      <button class="btn sm" id="next" ${r.page >= r.pages ? 'disabled' : ''}>Berikutnya</button></div>`;
    const prev = pager.querySelector('#prev'), next = pager.querySelector('#next');
    if (prev) prev.onclick = () => { state.page--; load(); };
    if (next) next.onclick = () => { state.page++; load(); };
  }

  async function download(btn, item) {
    btn.disabled = true;
    toast('Menyiapkan file...');
    try {
      const f = await Api.call(key + '.download', { id: item.id });
      saveBase64(f.base64, f.mime, f.file_name);
    } catch (e) { toast(e.message, 'error'); }
    btn.disabled = false;
  }

  async function viewFile(btn, item) {
    btn.disabled = true;
    const office = !/^image\//.test(item.mime) && item.mime !== 'application/pdf';
    const ld = UI.loading(office ? 'Mengonversi dokumen ke PDF, mohon tunggu beberapa detik...' : 'Membuka file...');
    try {
      // Word/Excel/PowerPoint dikonversi ke PDF oleh server; file asli tetap privat.
      const f = await Api.call(key + (office ? '.preview' : '.download'), { id: item.id });
      ld.setText('Menampilkan pratinjau...');
      const isImg = /^image\//.test(f.mime);
      const url = URL.createObjectURL(base64ToBlob(f.base64, f.mime));
      const mobile = window.matchMedia('(max-width: 720px)').matches || /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
      const content = isImg
        ? `<div class="viewer img"><img src="${url}" alt="${esc(item.file_name)}"></div>`
        : mobile
          ? `<div class="viewer mobile-pdf"><p>Di HP, dokumen paling nyaman dibuka di tab baru agar bisa di-zoom dan di-scroll.</p><a class="btn primary" href="${url}" target="_blank" rel="noopener">Buka di tab baru</a></div>`
          : `<iframe class="viewer" src="${url}" title="${esc(item.file_name)}"></iframe>`;
      const m = modal({
        title: item.file_name, xl: true,
        body: content + `<div class="form-actions"><button class="btn" data-dl2>${icon('download')} Unduh</button><button class="btn primary" data-no>Tutup</button></div>`,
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
    if (!(await confirmBox('Hapus arsip ini beserta filenya? Tindakan ini tidak dapat dibatalkan.'))) return;
    try {
      await Api.call(key + '.delete', { id: item.id });
      toast('Arsip dihapus.', 'success');
      loadFilters(); load();
    } catch (e) { toast(e.message, 'error'); }
  }

  function openForm(item) {
    const editing = !!item;
    const fieldHtml = def.fields.map((f) => {
      const val = editing ? item[f.name] : (f.def ? f.def() : '');
      let input;
      if (f.type === 'select') {
        input = `<select name="${f.name}" ${f.req ? 'required' : ''}><option value="">Pilih...</option>${f.options.map((o) => `<option ${o === val ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>`;
      } else if (f.type === 'textarea') {
        input = `<textarea name="${f.name}" rows="3" maxlength="2000">${esc(val)}</textarea>`;
      } else {
        input = `<input type="${f.type}" name="${f.name}" value="${esc(val)}" ${f.req ? 'required' : ''} ${f.placeholder ? `placeholder="${esc(f.placeholder)}"` : ''}>`;
      }
      return `<label class="field ${f.full ? 'full' : ''}"><span>${esc(f.label)}${f.req ? ' <b class="req">*</b>' : ''}</span>${input}</label>`;
    }).join('');

    const m = modal({
      title: (editing ? 'Ubah ' : 'Tambah ') + def.title, wide: true,
      body: `<form id="f" novalidate><div class="form-grid">${fieldHtml}
        <label class="field full"><span>File ${editing ? '(kosongkan bila tidak diganti)' : '<b class="req">*</b>'}</span>
          <input type="file" name="file" accept="${ACCEPT}">
          <small class="muted">${editing ? 'Saat ini: ' + esc(item.file_name) + '. ' : ''}PDF, Word, Excel, PowerPoint, JPG, PNG. Maks 8 MB.</small></label>
        </div><div class="form-error" id="ferr" hidden></div>
        <div class="form-actions"><button type="button" class="btn" data-close2>Batal</button>
        <button class="btn primary" type="submit">Simpan</button></div></form>`
    });
    const form = m.el.querySelector('#f');
    const errBox = m.el.querySelector('#ferr');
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
      if (!editing && !file) return showErr('File wajib diunggah.');
      if (file && file.size > MAX_FILE) return showErr('Ukuran file maksimal 8 MB.');

      const btn = form.querySelector('button[type=submit]');
      setBusy(btn, true, file ? 'Mengunggah...' : 'Menyimpan...');
      try {
        if (file) data.file = { name: file.name, base64: await fileToBase64(file) };
        if (editing) data.id = item.id;
        await Api.call(key + (editing ? '.update' : '.create'), data);
        m.close();
        toast(editing ? 'Arsip diperbarui.' : 'Arsip ditambahkan.', 'success');
        loadFilters(); load();
      } catch (e) {
        showErr(e.message); setBusy(btn, false);
      }
    });
  }

  view.querySelector('#q').addEventListener('input', debounce((e) => { state.q = e.target.value.trim(); state.page = 1; load(); }));
  const add = view.querySelector('#btn-add');
  if (add) add.onclick = () => openForm(null);
  loadFilters();
  await load();
}

/* ---------- Pengguna (admin) ---------- */
async function renderUsers(view, user) {
  view.innerHTML = `<div class="page-head"><div><h1>Pengguna</h1><p class="muted">Kelola akun admin dan guru.</p></div>
    <button class="btn primary" id="btn-add">${icon('plus')} Tambah Pengguna</button></div>
    <section class="card"><div id="table-wrap">${Api.peek('users.list') ? '' : UI.sk.table(6, 6)}</div></section>`;
  const wrap = view.querySelector('#table-wrap');

  async function load() {
    const list = await Api.call('users.list', {}, { cache: true });
    const byId = Object.fromEntries(list.map((u) => [u.id, u]));
    wrap.innerHTML = `<div class="table-scroll"><table><thead><tr><th>Nama</th><th>Username</th><th>NIP</th><th>Role</th><th>Status</th><th class="right">Aksi</th></tr></thead><tbody>
      ${list.map((u) => `<tr><td><strong>${esc(u.nama)}</strong></td><td>${esc(u.username)}</td><td>${esc(u.nip || '-')}</td>
        <td><span class="badge r-${esc(u.role)}">${u.role === 'admin' ? 'Admin' : 'Guru'}</span></td>
        <td>${u.aktif ? '<span class="badge s-aktif">Aktif</span>' : '<span class="badge s-nonaktif">Nonaktif</span>'}</td>
        <td class="right actions">
          <button class="icon-btn" data-edit="${esc(u.id)}" title="Ubah" aria-label="Ubah">${icon('edit')}</button>
          <button class="icon-btn" data-reset="${esc(u.id)}" title="Reset password" aria-label="Reset password">${icon('key')}</button>
          ${u.id !== user.id ? `<button class="icon-btn danger" data-del="${esc(u.id)}" title="Hapus" aria-label="Hapus">${icon('trash')}</button>` : ''}
        </td></tr>`).join('')}</tbody></table></div>`;
    wrap.querySelectorAll('[data-edit]').forEach((b) => b.onclick = () => form(byId[b.dataset.edit]));
    wrap.querySelectorAll('[data-reset]').forEach((b) => b.onclick = () => resetPw(byId[b.dataset.reset]));
    wrap.querySelectorAll('[data-del]').forEach((b) => b.onclick = async () => {
      const u = byId[b.dataset.del];
      if (!(await confirmBox(`Hapus pengguna "${u.nama}"? Arsip yang pernah diunggah tetap tersimpan.`))) return;
      try { await Api.call('users.delete', { id: u.id }); toast('Pengguna dihapus.', 'success'); load(); } catch (e) { toast(e.message, 'error'); }
    });
  }

  function form(u) {
    const editing = !!u;
    const self = editing && u.id === user.id;
    const m = modal({
      title: editing ? 'Ubah Pengguna' : 'Tambah Pengguna',
      body: `<form id="f" novalidate><div class="form-grid">
        <label class="field full"><span>Nama Lengkap <b class="req">*</b></span><input name="nama" value="${esc(editing ? u.nama : '')}" required></label>
        <label class="field"><span>Username <b class="req">*</b></span><input name="username" value="${esc(editing ? u.username : '')}" autocomplete="off" required></label>
        <label class="field"><span>NIP</span><input name="nip" value="${esc(editing ? u.nip : '')}"></label>
        <label class="field"><span>Role <b class="req">*</b></span><select name="role" ${self ? 'disabled' : ''}>
          <option value="guru" ${editing && u.role === 'guru' ? 'selected' : ''}>Guru / Pihak Sekolah</option>
          <option value="admin" ${editing && u.role === 'admin' ? 'selected' : ''}>Admin</option></select></label>
        ${editing ? `<label class="field"><span>Status</span><select name="aktif" ${self ? 'disabled' : ''}>
          <option value="1" ${u.aktif ? 'selected' : ''}>Aktif</option><option value="0" ${!u.aktif ? 'selected' : ''}>Nonaktif</option></select></label>`
          : `<label class="field"><span>Password <b class="req">*</b></span><input type="password" name="password" autocomplete="new-password" required><small class="muted">Min 8 karakter, huruf dan angka.</small></label>`}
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
        m.close(); toast('Pengguna disimpan.', 'success'); load();
      } catch (e) { err.textContent = e.message; err.hidden = false; setBusy(btn, false); }
    });
  }

  function resetPw(u) {
    const m = modal({
      title: 'Reset Password: ' + u.nama,
      body: `<form id="f" novalidate><label class="field"><span>Password Baru <b class="req">*</b></span>
        <input type="password" name="pw" autocomplete="new-password" required><small class="muted">Min 8 karakter, huruf dan angka.</small></label>
        <div class="form-error" id="ferr" hidden></div>
        <div class="form-actions"><button type="button" class="btn" data-close2>Batal</button><button class="btn primary" type="submit">Reset</button></div></form>`
    });
    const f = m.el.querySelector('#f'), err = m.el.querySelector('#ferr');
    m.el.querySelector('[data-close2]').onclick = m.close;
    f.addEventListener('submit', async (ev) => {
      ev.preventDefault(); err.hidden = true;
      const btn = f.querySelector('button[type=submit]'); setBusy(btn, true);
      try { await Api.call('users.resetPassword', { id: u.id, new_password: f.elements.pw.value }); m.close(); toast('Password direset.', 'success'); }
      catch (e) { err.textContent = e.message; err.hidden = false; setBusy(btn, false); }
    });
  }

  view.querySelector('#btn-add').onclick = () => form(null);
  await load();
}

/* ---------- Ganti password sendiri ---------- */
function openChangePassword() {
  const m = modal({
    title: 'Ganti Password',
    body: `<form id="f" novalidate>
      <label class="field"><span>Password Lama</span><input type="password" name="old" autocomplete="current-password" required></label>
      <label class="field"><span>Password Baru</span><input type="password" name="nw" autocomplete="new-password" required><small class="muted">Min 8 karakter, huruf dan angka.</small></label>
      <label class="field"><span>Ulangi Password Baru</span><input type="password" name="nw2" autocomplete="new-password" required></label>
      <div class="form-error" id="ferr" hidden></div>
      <div class="form-actions"><button type="button" class="btn" data-close2>Batal</button><button class="btn primary" type="submit">Simpan</button></div></form>`
  });
  const f = m.el.querySelector('#f'), err = m.el.querySelector('#ferr');
  m.el.querySelector('[data-close2]').onclick = m.close;
  f.addEventListener('submit', async (ev) => {
    ev.preventDefault(); err.hidden = true;
    if (f.elements.nw.value !== f.elements.nw2.value) { err.textContent = 'Konfirmasi password tidak sama.'; err.hidden = false; return; }
    const btn = f.querySelector('button[type=submit]'); setBusy(btn, true);
    try {
      await Api.call('auth.changePassword', { old_password: f.elements.old.value, new_password: f.elements.nw.value });
      m.close(); toast('Password berhasil diganti.', 'success');
    } catch (e) { err.textContent = e.message; err.hidden = false; setBusy(btn, false); }
  });
}


/* ---------- Profil Saya ---------- */
async function openProfile() {
  let me;
  try { me = await Api.call('auth.me'); } catch (e) { toast(e.message, 'error'); return; }
  const row = (k, v) => `<div class="kv"><dt>${esc(k)}</dt><dd>${v}</dd></div>`;
  const m = modal({
    title: 'Profil Saya',
    body: `<div class="profile-head"><div class="avatar xl">${esc(initials(me.nama))}</div>
        <div><strong>${esc(me.nama)}</strong><div class="muted">${me.role === 'admin' ? 'Admin' : 'Guru / Pihak Sekolah'}</div></div></div>
      <dl class="kvs">
        ${row('Nama Lengkap', esc(me.nama))}
        ${row('Username', esc(me.username))}
        ${row('NIP', esc(me.nip || '-'))}
        ${row('Role', me.role === 'admin' ? 'Admin' : 'Guru / Pihak Sekolah')}
        ${row('Terakhir Login', fmtDateTime(me.last_login))}
        ${row('Akun Dibuat', fmtDateTime(me.created_at))}
      </dl>
      <div class="form-actions"><button class="btn" data-close2>Tutup</button>
        <button class="btn primary" data-edit>${icon('edit')} Edit Profil</button></div>`
  });
  m.el.querySelector('[data-close2]').onclick = m.close;
  m.el.querySelector('[data-edit]').onclick = () => { m.close(); openEditProfile(me); };
}

function openEditProfile(me) {
  const m = modal({
    title: 'Edit Profil',
    body: `<form id="f" novalidate>
      <label class="field"><span>Nama Lengkap <b class="req">*</b></span><input name="nama" value="${esc(me.nama)}" maxlength="100" required></label>
      <label class="field"><span>NIP</span><input name="nip" value="${esc(me.nip)}" maxlength="30"></label>
      <label class="field"><span>Username <b class="req">*</b></span><input name="username" value="${esc(me.username)}" autocomplete="off" required><small class="muted">Role hanya dapat diubah oleh admin.</small></label>
      <div class="form-error" id="ferr" hidden></div>
      <div class="form-actions between"><button type="button" class="btn ghost-link" data-pass>${icon('key')} Ganti Password</button>
        <span><button type="button" class="btn" data-close2>Batal</button> <button class="btn primary" type="submit">Simpan</button></span></div></form>`
  });
  const f = m.el.querySelector('#f'), err = m.el.querySelector('#ferr');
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
      const u = await Api.call('auth.updateProfile', { nama, username, nip: f.elements.nip.value.trim() });
      applyUser(u);
      m.close(); toast('Profil diperbarui.', 'success'); openProfile();
    } catch (e) { err.textContent = e.message; err.hidden = false; setBusy(btn, false); }
  });
}
