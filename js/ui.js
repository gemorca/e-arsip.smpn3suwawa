const UI = (() => {
  const esc = (v) => String(v === undefined || v === null ? '' : v)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

  const ICONS = {
    home: '<path d="M3 10.5L12 3l9 7.5V20a1.5 1.5 0 0 1-1.5 1.5H15v-6.5H9V21.5H4.5A1.5 1.5 0 0 1 3 20z"/>',
    book: '<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>',
    grade: '<path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><rect x="8" y="2" width="8" height="4" rx="1"/><path d="M9 12h6M9 16h6"/>',
    inbox: '<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>',
    send: '<path d="M22 2L11 13"/><path d="M22 2l-7 20-4-9-9-4z"/>',
    users: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M7 10l5 5 5-5"/><path d="M12 15V3"/>',
    upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M17 8l-5-5-5 5"/><path d="M12 3v12"/>',
    edit: '<path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.1 2.1 0 0 1 3 3L12 15l-4 1 1-4z"/>',
    trash: '<path d="M3 6h18"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="M16 17l5-5-5-5"/><path d="M21 12H9"/>',
    menu: '<path d="M3 12h18M3 6h18M3 18h18"/>',
    key: '<circle cx="7.5" cy="15.5" r="4.5"/><path d="M10.7 12.3L21 2M17 6l3 3M14 9l2 2"/>',
    search: '<circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/>',
    folder: '<path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>',
    file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/>',
    eye: '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>',
    eyeOff: '<path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><path d="M1 1l22 22"/>',
    check: '<circle cx="12" cy="12" r="10"/><path d="M9 12l2 2 4-4"/>',
    alert: '<circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/>',
    info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',
    clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
    calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    camera: '<path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/>',
    award: '<circle cx="12" cy="8" r="6"/><path d="M15.477 12.89L17 22l-5-3-5 3 1.523-9.11"/>',
    refresh: '<path d="M23 4v6h-6"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/>',
    x: '<path d="M18 6L6 18M6 6l12 12"/>'
  };
  const icon = (n, size = 18) =>
    `<svg class="ic" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n] || ''}</svg>`;

  function toast(msg, type = 'info') {
    const box = document.getElementById('toasts');
    const t = document.createElement('div');
    t.className = 'toast ' + type;
    const icName = type === 'success' ? 'check' : type === 'error' ? 'alert' : 'info';
    t.innerHTML = `${icon(icName, 18)}<span>${esc(msg)}</span>`;
    box.appendChild(t);
    setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 300); }, 3800);
  }

  const reducedMotion = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function modal({ title, body, wide, xl, onClose }) {
    const ov = document.createElement('div');
    ov.className = 'overlay';
    ov.innerHTML = `<div class="modal ${wide ? 'wide' : ''} ${xl ? 'xl' : ''}" role="dialog" aria-modal="true">
      <div class="modal-head"><h3>${esc(title)}</h3><button class="icon-btn" data-close aria-label="Tutup">${icon('x')}</button></div>
      <div class="modal-body">${body}</div></div>`;
    document.body.appendChild(ov);
    document.body.classList.add('no-scroll');
    let closed = false;
    const syncScroll = () => {
      if (!document.querySelector('.overlay:not(.closing)')) document.body.classList.remove('no-scroll');
    };
    const onKey = (e) => {
      if (e.key === 'Escape') {
        const all = document.querySelectorAll('.overlay:not(.busy-ov):not(.closing)');
        if (all[all.length - 1] === ov) close();
      }
    };
    const close = () => {
      if (closed) return;
      closed = true;
      document.removeEventListener('keydown', onKey);
      if (onClose) onClose();
      if (reducedMotion()) {
        ov.remove();
        syncScroll();
      } else {
        ov.classList.add('closing');
        syncScroll();
        setTimeout(() => { ov.remove(); syncScroll(); }, 165);
      }
    };
    document.addEventListener('keydown', onKey);
    ov.addEventListener('mousedown', (e) => { if (e.target === ov) close(); });
    ov.querySelector('[data-close]').addEventListener('click', close);
    const first = ov.querySelector('input:not([type=file]),select,textarea');
    if (first) first.focus();
    return { el: ov, close };
  }

  function confirmBox(message, okText = 'Hapus', noText = 'Batal') {
    return new Promise((resolve) => {
      let settled = false;
      const done = (val) => { if (!settled) { settled = true; resolve(val); } };
      const m = modal({
        title: 'Konfirmasi Tindakan',
        onClose: () => done(false),
        body: `<p style="color:var(--text-soft);line-height:1.6">${esc(message)}</p>
          <div class="form-actions">
            <button class="btn" data-no>${esc(noText)}</button>
            <button class="btn danger" data-yes>${esc(okText)}</button>
          </div>`
      });
      m.el.querySelector('[data-no]').onclick = () => { done(false); m.close(); };
      m.el.querySelector('[data-yes]').onclick = () => { done(true); m.close(); };
    });
  }

  const fmtDate = (s) => {
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s || '');
    if (!m) return s || '-';
    return new Date(+m[1], +m[2] - 1, +m[3]).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
  };
  const fmtDateTime = (s) => {
    if (!s) return '-';
    const d = new Date(s);
    return isNaN(d) ? s : d.toLocaleString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  };
  const fmtSize = (b) => {
    b = Number(b) || 0;
    if (b < 1024) return b + ' B';
    if (b < 1048576) return (b / 1024).toFixed(1) + ' KB';
    if (b < 1073741824) return (b / 1048576).toFixed(1) + ' MB';
    return (b / 1073741824).toFixed(2) + ' GB';
  };
  const fmtMonth = (ym) => {
    const [y, m] = ym.split('-').map(Number);
    return new Date(y, m - 1, 1).toLocaleDateString('id-ID', { month: 'short' });
  };

  function fileToBase64(file) {
    return new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(String(r.result).split(',')[1] || '');
      r.onerror = () => reject(new Error('Gagal membaca file.'));
      r.readAsDataURL(file);
    });
  }

  function compressAvatar(file) {
    return new Promise((resolve, reject) => {
      if (!file || !/^image\/(jpeg|png|webp|gif|bmp)$/i.test(file.type)) {
        return reject(new Error('Pilih berkas gambar (JPG, PNG, atau WebP).'));
      }
      if (file.size > 20 * 1024 * 1024) {
        return reject(new Error('Ukuran berkas foto terlalu besar (maks. 20 MB).'));
      }
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        URL.revokeObjectURL(url);
        const srcSize = Math.min(img.naturalWidth || img.width, img.naturalHeight || img.height);
        if (!srcSize) return reject(new Error('Gambar tidak valid.'));
        const sx = ((img.naturalWidth || img.width) - srcSize) / 2;
        const sy = ((img.naturalHeight || img.height) - srcSize) / 2;

        const maxChars = 45000;
        const dims = [256, 192, 160];
        const qualities = [0.84, 0.72, 0.6, 0.48];
        let result = '';

        for (const dim of dims) {
          const target = Math.min(dim, srcSize);
          const canvas = document.createElement('canvas');
          canvas.width = target;
          canvas.height = target;
          const ctx = canvas.getContext('2d');
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, target, target);
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(img, sx, sy, srcSize, srcSize, 0, 0, target, target);

          for (const q of qualities) {
            let dataUrl = canvas.toDataURL('image/webp', q);
            if (!dataUrl.startsWith('data:image/webp')) {
              dataUrl = canvas.toDataURL('image/jpeg', q);
            }
            result = dataUrl;
            if (dataUrl.length <= maxChars) {
              const approxBytes = Math.round((dataUrl.split(',')[1] || '').length * 0.75);
              return resolve({ dataUrl, bytes: approxBytes, width: target, height: target });
            }
          }
        }
        if (result && result.length <= 48000) {
          const approxBytes = Math.round((result.split(',')[1] || '').length * 0.75);
          return resolve({ dataUrl: result, bytes: approxBytes, width: 160, height: 160 });
        }
        reject(new Error('Foto gagal dikompres ke ukuran yang sesuai. Gunakan foto lain.'));
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error('Gagal memuat berkas gambar.'));
      };
      img.src = url;
    });
  }

  function base64ToBlob(base64, mime) {
    const bin = atob(base64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new Blob([bytes], { type: mime });
  }

  function saveBase64(base64, mime, name) {
    const url = URL.createObjectURL(base64ToBlob(base64, mime));
    const a = document.createElement('a');
    a.href = url; a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  }

  function setBusy(btn, busy, text) {
    if (!btn) return;
    if (busy) { btn.dataset.label = btn.innerHTML; btn.disabled = true; btn.classList.add('is-busy'); btn.innerHTML = btn.classList.contains('icon-btn') ? '<span class="spinner"></span>' : '<span class="spinner"></span> ' + esc(text || 'Memproses...'); }
    else { btn.disabled = false; btn.classList.remove('is-busy'); btn.innerHTML = btn.dataset.label || btn.innerHTML; }
  }

  const debounce = (fn, ms = 350) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };

  const bar = (w, h) => `<div class="sk sk-line" style="width:${w}%;${h ? 'height:' + h + 'px' : ''}"></div>`;
  const sk = {
    stats: (n = 6) => `<div class="stats">${Array(n).fill(
      `<div class="stat"><div class="sk sk-ic"></div><div class="sk-lines">${bar(38, 22)}${bar(68)}</div></div>`).join('')}</div>`,
    table: (rows = 6, cols = 5) => {
      const widths = [55, 40, 30, 45, 35, 50];
      const row = () => `<div class="sk-row">${Array.from({ length: cols }, (_, i) => bar(widths[i % widths.length])).join('')}</div>`;
      return `<div class="sk-table"><div class="sk-row sk-head">${Array.from({ length: cols }, () => bar(42, 10)).join('')}</div>${Array(rows).fill(row()).join('')}</div>`;
    },
    dashboard: () => `<div class="sk" style="height:124px;border-radius:22px;margin-bottom:22px"></div>${sk.stats(6)}
      <div class="grid-2"><section class="card">${bar(42, 16)}<div class="sk" style="height:200px;margin-top:18px;border-radius:12px"></div></section>
      <section class="card">${bar(42, 16)}<div style="height:12px"></div>${Array(4).fill(`<div style="padding:10px 0">${bar(72)}<div style="height:6px"></div>${bar(46, 10)}</div>`).join('')}</section></div>`,
    page: () => `<div class="page-head"><div class="page-title-group"><div class="sk sk-ic"></div><div><div class="sk sk-line" style="width:170px;height:24px"></div><div style="height:8px"></div><div class="sk sk-line" style="width:240px"></div></div></div></div>
      <section class="card"><div class="sk" style="height:54px;border-radius:14px"></div><div style="height:18px"></div>${sk.table(6, 6)}</section>`
  };

  function loading(text) {
    const ov = document.createElement('div');
    ov.className = 'overlay busy-ov';
    ov.setAttribute('role', 'alert');
    ov.setAttribute('aria-busy', 'true');
    ov.innerHTML = `<div class="busy-box"><span class="spinner big"></span><p></p></div>`;
    ov.querySelector('p').textContent = text || 'Memproses...';
    document.body.appendChild(ov);
    document.body.classList.add('no-scroll');
    const syncScroll = () => {
      if (!document.querySelector('.overlay:not(.closing)')) document.body.classList.remove('no-scroll');
    };
    return {
      setText: (t) => { ov.querySelector('p').textContent = t; },
      close: () => {
        if (ov.classList.contains('closing')) return;
        if (reducedMotion()) {
          ov.remove();
          syncScroll();
        } else {
          ov.classList.add('closing');
          syncScroll();
          setTimeout(() => { ov.remove(); syncScroll(); }, 165);
        }
      }
    };
  }

  function animateStats(root) {
    if (!root || reducedMotion()) return;
    root.querySelectorAll('.stat-num[data-count], .stat-num[data-bytes]').forEach((el) => {
      const isBytes = el.hasAttribute('data-bytes');
      const target = Number(isBytes ? el.dataset.bytes : el.dataset.count) || 0;
      if (target <= 0) return;
      const dur = 620;
      const t0 = performance.now();
      const tick = (now) => {
        if (!el.isConnected) return;
        const p = Math.min(1, (now - t0) / dur);
        const eased = 1 - Math.pow(1 - p, 4);
        const cur = Math.round(target * eased);
        el.textContent = isBytes ? fmtSize(cur) : cur.toLocaleString('id-ID');
        if (p < 1) requestAnimationFrame(tick);
      };
      el.textContent = isBytes ? '0 B' : '0';
      requestAnimationFrame(tick);
    });
  }

  return { loading, animateStats, esc, icon, toast, modal, confirmBox, fmtDate, fmtDateTime, fmtSize, fmtMonth, fileToBase64, compressAvatar, base64ToBlob, saveBase64, setBusy, debounce, sk };
})();
