/* Piket Siaga · Admin */
(() => {
  'use strict';
  // SHA-256 dari "piket-siaga:" + PIN. Untuk mengganti PIN, lihat README.md.
  const PIN_HASH = '4aca6371061e3f9b813e5f86ca02252c2f822506cf679cbb8615af12b73830d4';
  const DRAFT_KEY = 'piketDraft', GH_KEY = 'piketGithub', PUB_KEY = 'piketLastPublished', FAIL_KEY = 'piketPinFail';
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const clone = o => JSON.parse(JSON.stringify(o));
  let LIVE = window.PIKET_DATA ? clone(window.PIKET_DATA) : null;
  const TZ = 'Asia/Jakarta';
  const todayIso = () => new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  const fmt = (iso, o) => new Intl.DateTimeFormat('id-ID', { timeZone: 'UTC', ...o }).format(new Date(iso + 'T00:00:00Z'));
  const theme = () => window.PiketTheme.resolve(draft);
  const festive = iso => theme().festive(iso);
  const tc = s => (window.PiketXlsx ? window.PiketXlsx.titleCase(s) : s);

  let toastT;
  function toast(m) { const t = $('toast'); t.textContent = m; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 3000); }

  /* =================== PIN =================== */
  const pinInput = $('pinInput');
  async function sha256(s) {
    if (!(window.crypto && crypto.subtle)) throw new Error('Buka halaman ini lewat https atau localhost.');
    const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
    return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
  }
  pinInput.addEventListener('input', () => {
    pinInput.value = pinInput.value.replace(/\D/g, '').slice(0, 6);
    $('pinError').textContent = '';
    if (pinInput.value.length === 6) $('pinForm').requestSubmit();
  });
  $('pinForm').addEventListener('submit', async e => {
    e.preventDefault();
    const fail = JSON.parse(localStorage.getItem(FAIL_KEY) || '{"n":0,"until":0}');
    if (fail.until > Date.now()) { $('pinError').textContent = `Terlalu banyak percobaan. Coba lagi dalam ${Math.ceil((fail.until - Date.now()) / 1000)} detik.`; return; }
    const pin = pinInput.value;
    if (pin.length < 6) { $('pinError').textContent = 'PIN terdiri dari 6 angka.'; return; }
    let ok = false;
    try { ok = (await sha256('piket-siaga:' + pin)) === PIN_HASH; } catch (err) { $('pinError').textContent = err.message; return; }
    if (ok) {
      localStorage.removeItem(FAIL_KEY);
      sessionStorage.setItem('piketAdmin', '1');
      start();
    } else {
      fail.n++; if (fail.n >= 5) { fail.until = Date.now() + 60000; fail.n = 0; }
      localStorage.setItem(FAIL_KEY, JSON.stringify(fail));
      $('pinError').textContent = fail.until > Date.now() ? 'PIN salah 5 kali. Tunggu 1 menit.' : 'PIN salah. Coba lagi.';
      const wrap = $('pinBoxes'); wrap.classList.remove('shake'); void wrap.offsetWidth; wrap.classList.add('shake');
      pinInput.value = ''; pinInput.focus();
    }
  });

  /* =================== Draf =================== */
  const DEFAULT_SHIFTS = [{ name: 'Pagi', start: '08:00', end: '16:00' }, { name: 'Sore', start: '16:00', end: '22:00' }, { name: 'Malam', start: '22:00', end: '08:00' }];
  function rangeDates(s, e) {
    const out = []; let t = Date.parse(s + 'T00:00:00Z'); const end = Date.parse(e + 'T00:00:00Z');
    while (t <= end && out.length < 120) { out.push(new Date(t).toISOString().slice(0, 10)); t += 864e5; }
    return out;
  }
  function blank() {
    const y = Number(todayIso().slice(0, 4));
    return { version: 2, title: 'Piket Siaga', org: '', unit: '', start: `${y}-12-18`, end: `${y + 1}-01-08`, dates: rangeDates(`${y}-12-18`, `${y + 1}-01-08`), shifts: clone(DEFAULT_SHIFTS), coordinators: [], areas: [], standby: '', signatories: [] };
  }
  function normalize(d) {
    d.shifts = Array.isArray(d.shifts) && d.shifts.length ? d.shifts : clone(DEFAULT_SHIFTS);
    if (!Array.isArray(d.dates) || !d.dates.length) d.dates = rangeDates(d.start, d.end);
    d.start = d.dates[0]; d.end = d.dates[d.dates.length - 1];
    const n = d.dates.length;
    const fit = (arr, fill) => { arr = Array.isArray(arr) ? arr.slice(0, n) : []; while (arr.length < n) arr.push(fill); return arr; };
    d.areas = (d.areas || []).map(a => { const sh = {}; d.shifts.forEach(s => sh[s.name] = fit((a.shifts || {})[s.name], '').map(v => String(v ?? ''))); return { name: a.name || '', shifts: sh }; });
    d.coordinators = (d.coordinators || []).map(c => { const all = Array.isArray(c.days) && c.days.length && c.days.every(Boolean); return { role: c.role || '', name: c.name || '', days: fit(c.days, all ? 1 : 0).map(v => v ? 1 : 0) }; });
    d.signatories = Array.isArray(d.signatories) ? d.signatories : [];
    const ct = {};
    Object.entries(d.contacts && typeof d.contacts === 'object' ? d.contacts : {}).forEach(([k, v]) => { if (k.trim()) ct[k.trim()] = { phone: String((v && v.phone) || ''), unit: String((v && v.unit) || '') }; });
    d.contacts = ct;
    d.standby = d.standby || ''; d.unit = d.unit || ''; d.org = d.org || ''; d.title = d.title || 'Piket Siaga'; d.version = 2;
    d.theme = window.PiketTheme.idOf(d); d.eventDate = d.eventDate || '';
    const lb = {};
    Object.entries(d.labels && typeof d.labels === 'object' ? d.labels : {}).forEach(([g, o]) => { const c = {}; Object.entries(o || {}).forEach(([k, v]) => { if (String(v).trim()) c[k] = String(v); }); if (Object.keys(c).length) lb[g] = c; });
    d.labels = lb;
    const seen = new Set();
    d.archives = (Array.isArray(d.archives) ? d.archives : []).filter(a => a && Array.isArray(a.dates) && a.dates.length).map(a => {
      const x = normalize(clone(a)); delete x.contacts; delete x.archives; x.id = `${x.start}_${x.end}`; return x;
    }).filter(a => !seen.has(a.id) && seen.add(a.id)).sort((a, b) => (a.start < b.start ? 1 : -1));
    return d;
  }
  const canon = v => Array.isArray(v) ? v.map(canon) : v && typeof v === 'object' ? Object.keys(v).sort().reduce((o, k) => (o[k] = canon(v[k]), o), {}) : v;
  const stable = d => { if (!d) return ''; const c = clone(d); delete c.updated; return JSON.stringify(canon(c)); };
  let draft;
  function loadDraft() {
    try { const d = JSON.parse(localStorage.getItem(DRAFT_KEY) || 'null'); if (d && Array.isArray(d.dates)) return normalize(d); } catch (e) { }
    return normalize(clone(LIVE || blank()));
  }
  let saveT;
  function save(immediate) {
    $('saveState').classList.add('saving'); $('saveText').textContent = 'Menyimpan…';
    clearTimeout(saveT);
    const doSave = () => {
      try { localStorage.setItem(DRAFT_KEY, JSON.stringify(draft)); } catch (e) { toast('Gagal menyimpan draf: penyimpanan peramban penuh.'); }
      $('saveState').classList.remove('saving');
      $('saveText').textContent = `Draf tersimpan otomatis · ${new Intl.DateTimeFormat('id-ID', { hour: '2-digit', minute: '2-digit' }).format(new Date())}`;
      updateDirty();
    };
    immediate ? doSave() : (saveT = setTimeout(doSave, 350));
  }
  function diffCount() {
    if (!LIVE) return { period: true, cells: 0 };
    const L = normalize(clone(LIVE));
    if (L.dates.join() !== draft.dates.join()) return { period: true, cells: 0 };
    let cells = 0;
    const lm = new Map(L.areas.map(a => [a.name, a]));
    draft.areas.forEach(a => { const la = lm.get(a.name); draft.shifts.forEach(s => a.shifts[s.name].forEach((v, i) => { if (!la || (la.shifts[s.name] || [])[i] !== v) cells++; })); });
    if (L.areas.length !== draft.areas.length) cells += Math.abs(L.areas.length - draft.areas.length);
    return { period: false, cells };
  }
  function describeChanges() {
    const d = diffCount(); if (d.period) return 'perubahan periode/struktur jadwal';
    const parts = [], same = (a, b) => JSON.stringify(canon(a)) === JSON.stringify(canon(b));
    if (d.cells) parts.push(`${d.cells} perubahan sel`);
    const L = normalize(clone(LIVE));
    const k = [...new Set([...Object.keys(L.contacts), ...Object.keys(draft.contacts)])].filter(n => !same(L.contacts[n] || null, draft.contacts[n] || null)).length;
    if (k) parts.push(`${k} perubahan kontak`);
    if (L.theme !== draft.theme) parts.push(`tema ${window.PiketTheme.THEMES[draft.theme].name}`);
    if (!same(L.labels, draft.labels)) parts.push('perubahan label');
    if (!same(L.archives, draft.archives)) parts.push('perubahan arsip');
    if (!same(L.coordinators, draft.coordinators)) parts.push('perubahan koordinator');
    return parts.join(', ') || 'perubahan info jadwal';
  }
  const liveStable = () => (LIVE ? stable(normalize(clone(LIVE))) : '');
  function isDirty() { const s = stable(draft); return s !== liveStable() && s !== localStorage.getItem(PUB_KEY); }
  function updateDirty() {
    const dirty = isDirty();
    $('dirtyBadge').hidden = !dirty;
    $('quickPublish').classList.toggle('has-changes', dirty);
    const st = $('publishStatus');
    if (!dirty) { st.className = 'status-line clean'; st.textContent = localStorage.getItem(PUB_KEY) === stable(draft) && stable(draft) !== liveStable() ? '✓ Draf ini sudah diterbitkan. Halaman publik akan berubah setelah GitHub Pages selesai memperbarui (±1 menit).' : '✓ Draf sama dengan data yang sedang tayang.'; return; }
    st.className = 'status-line dirty';
    st.textContent = diffCount().period ? '⚠ Periode atau struktur jadwal berubah dan belum diterbitkan.' : `⚠ Ada ${describeChanges()} yang belum diterbitkan.`;
  }

  /* =================== Tabs =================== */
  function showTab(name) {
    document.querySelectorAll('.tab').forEach(t => t.classList.toggle('active', t.dataset.tab === name));
    document.querySelectorAll('.panel').forEach(p => p.hidden = p.dataset.panel !== name);
    sessionStorage.setItem('piketTab', name);
    if (name === 'editor') renderEditor();
    if (name === 'theme') renderTheme();
    if (name === 'contacts') renderContacts();
    if (name === 'publish') updateDirty();
  }
  document.querySelector('.tabs').addEventListener('click', e => { const t = e.target.closest('.tab'); if (t) showTab(t.dataset.tab); });

  /* =================== Info =================== */
  function renderInfo() {
    applyBrand();
    $('fStart').value = draft.start; $('fEnd').value = draft.end;
    $('fUnit').value = draft.unit; $('fOrg').value = draft.org; $('fStandby').value = draft.standby;
    $('periodInfo').innerHTML = `Periode: <b>${fmt(draft.start, { day: 'numeric', month: 'long', year: 'numeric' })} – ${fmt(draft.end, { day: 'numeric', month: 'long', year: 'numeric' })}</b> · ${draft.dates.length} hari · ${draft.areas.length} area`;
    $('shiftGrid').innerHTML = draft.shifts.map((s, i) => `<div class="shift-item"><b>${esc(s.name)}</b><div class="times"><input type="time" data-shift="${i}" data-k="start" value="${esc(s.start)}" aria-label="Mulai ${esc(s.name)}" /><span>–</span><input type="time" data-shift="${i}" data-k="end" value="${esc(s.end)}" aria-label="Selesai ${esc(s.name)}" /></div></div>`).join('');
    renderSigs(); renderArchives();
  }
  function renderSigs() {
    $('sigList').innerHTML = draft.signatories.map((s, i) => `<div class="sig-row"><input data-sig="${i}" data-k="label" value="${esc(s.label)}" placeholder="Diketahui oleh" /><input data-sig="${i}" data-k="role" value="${esc(s.role)}" placeholder="Jabatan" /><input data-sig="${i}" data-k="name" value="${esc(s.name)}" placeholder="Nama" /><button type="button" class="x-btn" data-delsig="${i}" title="Hapus">×</button></div>`).join('') || '<p class="hint">Belum ada penandatangan.</p>';
  }
  function changePeriod(s, e) {
    if (!s || !e || e < s) { toast('Tanggal selesai harus sama atau setelah tanggal mulai.'); renderInfo(); return; }
    const nd = rangeDates(s, e);
    if (nd.length > 62) { toast('Periode maksimal 62 hari.'); renderInfo(); return; }
    const od = draft.dates, gone = countNames(draft, d => !nd.includes(d));
    let stored = false;
    if (gone && !countNames(draft, d => nd.includes(d))) stored = archivePeriod(draft);
    else if (gone && !confirm(`${gone} giliran yang sudah terisi berada di luar periode baru dan akan dihapus dari draf. Lanjutkan?`)) { renderInfo(); return; }
    const remap = (arr, fill) => nd.map(d => { const i = od.indexOf(d); return i >= 0 ? arr[i] : fill; });
    draft.areas.forEach(a => draft.shifts.forEach(sh => a.shifts[sh.name] = remap(a.shifts[sh.name], '')));
    draft.coordinators.forEach(c => { const all = c.days.every(Boolean); c.days = remap(c.days, all ? 1 : 0); });
    draft.dates = nd; draft.start = nd[0]; draft.end = nd[nd.length - 1];
    const kept = nd.filter(d => od.includes(d)).length;
    toast(stored ? 'Periode baru dibuat. Jadwal lama tersimpan di Arsip periode.' : kept ? `Periode diubah. ${kept} tanggal lama dipertahankan.` : 'Periode baru dibuat dengan tabel kosong. Isi lewat editor atau impor Excel.');
    save(); renderInfo();
  }
  /* =================== Arsip periode =================== */
  const countNames = (d, ok = () => true) => d.areas.reduce((s, a) => s + Object.values(a.shifts).reduce((x, arr) => x + arr.filter((v, i) => v && ok(d.dates[i])).length, 0), 0);
  // Tema periode itu sendiri: admin bisa saja sudah memilih tema acara berikutnya sebelum periode lama diarsipkan.
  function themeOfPeriod(d) {
    const P = window.PiketTheme, fits = id => d.dates.includes(P.resolve(d, id).mainDate), own = P.idOf(d);
    if (fits(own)) return own;
    if (LIVE && LIVE.dates && LIVE.dates.join() === d.dates.join()) return P.idOf(LIVE);
    return Object.keys(P.THEMES).find(fits) || own;
  }
  function archivePeriod(src) {
    if (!countNames(src)) return false;
    const a = clone(src); a.theme = themeOfPeriod(src); a.id = `${a.dates[0]}_${a.dates[a.dates.length - 1]}`;
    draft.archives = normalize({ ...clone(src), archives: [a, ...draft.archives.filter(x => x.id !== a.id)] }).archives;
    return true;
  }
  const stashIfReplaced = dates => !draft.dates.some(d => dates.includes(d)) && archivePeriod(draft);
  const spanText = a => `${fmt(a.start, { day: 'numeric', month: 'long', year: 'numeric' })} – ${fmt(a.end, { day: 'numeric', month: 'long', year: 'numeric' })}`;
  const liveMissing = () => {
    if (!LIVE || !Array.isArray(LIVE.dates) || !LIVE.dates.length) return null;
    const L = normalize(clone(LIVE));
    return countNames(L) && !L.dates.some(d => draft.dates.includes(d)) && !draft.archives.some(a => a.id === `${L.start}_${L.end}`) ? L : null;
  };
  function renderArchives() {
    const miss = liveMissing(), today = todayIso();
    $('archiveAdmin').innerHTML = (miss ? `<div class="check-item warn period-tip"><span>⚠ Jadwal yang sedang tayang (<b>${spanText(miss)}</b>) belum ada di arsip dan akan hilang dari situs saat draf ini diterbitkan.</span><button type="button" class="btn soft sm" data-arc="live">Simpan ke arsip</button></div>` : '')
      + (draft.archives.map((a, i) => {
        const A = window.PiketTheme.resolve(a), st = a.end < today ? 'Selesai' : a.start > today ? 'Belum mulai, belum tampil untuk pengunjung' : 'Masih berlangsung';
        return `<div class="arc-row"><img src="${A.logo}" alt="" width="44" height="44" /><div class="arc-info"><b>${esc(A.labels.eventName)}</b><small>${spanText(a)} · ${countNames(a)} giliran · ${st}</small></div><div class="row-gap wrap"><a class="btn soft sm" href="index.html?pratinjau=1&amp;arsip=${a.id}" target="_blank" rel="noopener">Lihat</a><button type="button" class="btn soft sm" data-arc="xlsx" data-i="${i}">Unduh Excel</button><button type="button" class="btn soft sm" data-arc="use" data-i="${i}">Jadikan jadwal aktif</button><button type="button" class="x-btn" data-arc="del" data-i="${i}" title="Hapus arsip" aria-label="Hapus arsip">×</button></div></div>`;
      }).join('') || (miss ? '' : '<p>Belum ada arsip.</p>'));
  }
  $('archiveAdmin').addEventListener('click', e => {
    const b = e.target.closest('[data-arc]'); if (!b) return;
    const act = b.dataset.arc, a = draft.archives[b.dataset.i];
    if (act === 'live') { const L = liveMissing(); if (L && archivePeriod(L)) { save(true); renderArchives(); toast('Jadwal yang sedang tayang disimpan ke arsip.'); } return; }
    if (!a) return;
    if (act === 'xlsx') { saveXlsx({ ...clone(a), contacts: draft.contacts }); return; }
    if (act === 'del') {
      if (!confirm(`Hapus arsip ${spanText(a)}?\n\nSetelah diterbitkan, jadwal ini tidak bisa dibuka lagi dari situs. Unduh Excel dulu bila masih diperlukan.`)) return;
      draft.archives.splice(b.dataset.i, 1); save(true); renderArchives(); toast('Arsip dihapus dari draf.'); return;
    }
    if (!confirm(`Jadikan ${spanText(a)} sebagai jadwal aktif?\n\nJadwal di draf sekarang (${spanText(draft)}) dipindahkan ke arsip${countNames(draft) ? '' : ' bila sudah ada nama petugasnya; saat ini masih kosong, jadi tidak disimpan'}.`)) return;
    archivePeriod(draft);
    const { id, ...rest } = clone(a);
    draft = normalize({ ...draft, ...rest, labels: { ...rest.labels, ...draft.labels }, archives: draft.archives.filter(x => x.id !== id) });
    save(true); renderInfo(); toast('Arsip dijadikan jadwal aktif di draf. Terbitkan bila ingin menayangkannya.');
  });

  $('fStart').addEventListener('change', () => changePeriod($('fStart').value, $('fEnd').value));
  $('fEnd').addEventListener('change', () => changePeriod($('fStart').value, $('fEnd').value));
  [['fUnit', 'unit'], ['fOrg', 'org'], ['fStandby', 'standby']].forEach(([id, k]) => $(id).addEventListener('input', () => { draft[k] = $(id).value; save(); }));
  $('shiftGrid').addEventListener('change', e => { const i = e.target.dataset.shift; if (i === undefined) return; draft.shifts[i][e.target.dataset.k] = e.target.value; save(); });
  $('sigList').addEventListener('input', e => { const i = e.target.dataset.sig; if (i === undefined) return; draft.signatories[i][e.target.dataset.k] = e.target.value; save(); });
  $('sigList').addEventListener('click', e => { const i = e.target.dataset.delsig; if (i === undefined) return; draft.signatories.splice(i, 1); save(); renderSigs(); });
  $('addSig').addEventListener('click', () => { draft.signatories.push({ label: 'Diketahui oleh', role: '', name: '' }); save(); renderSigs(); });

  /* =================== Tema & label =================== */
  const PT = window.PiketTheme, VER = (document.querySelector('[data-logo]').getAttribute('src').match(/\?.*/) || [''])[0];
  const longDate = d => fmt(d, { day: 'numeric', month: 'long', year: 'numeric' });
  function applyBrand() {
    const T = theme();
    document.documentElement.dataset.theme = T.id;
    document.querySelectorAll('[data-logo]').forEach(el => { el.src = T.logo + VER; });
    $('favicon').href = T.favicon + VER; document.querySelector('meta[name=theme-color]').content = T.themeColor;
    $('adminEvent').textContent = T.labels.eventName; $('coordTitle').textContent = T.labels.dutyTitle;
    document.title = `Admin · ${T.labels.eventName}`;
  }
  function renderTheme() {
    const T = theme();
    $('themeGrid').innerHTML = Object.entries(PT.THEMES).map(([id, t]) => `<div class="theme-card${id === T.id ? ' active' : ''}">
      <button type="button" role="radio" aria-checked="${id === T.id}" data-theme-id="${id}"><span class="theme-art" style="background:linear-gradient(160deg,${t.swatch[0]},${t.swatch[1]})"><img src="${t.logo + VER}" alt="" width="72" height="72" /></span><span class="theme-info"><b>${esc(t.name)}</b><small>${esc(t.desc)}</small><span class="swatches">${t.swatch.map(c => `<i style="background:${c}"></i>`).join('')}</span></span><span class="theme-state">${id === T.id ? '✓ Dipakai' : 'Pilih'}</span></button>
      <a href="index.html?pratinjau=1&amp;tema=${id}" target="_blank" rel="noopener">Lihat contoh tampilan</a></div>`).join('');
    const inside = draft.dates.includes(T.mainDate), [s, e] = T.period;
    $('eventRow').innerHTML = (T.id === 'idulfitri'
      ? `<label class="field"><span>Hari pertama Idul Fitri (1 Syawal)</span><input type="date" id="fEvent" value="${esc(T.mainDate)}" /></label><p class="hint">${T.mainDate === '2027-03-10' ? 'Tanggal 10 Maret 2027 mengikuti SKB 3 Menteri. ' : 'Tanggal ini perkiraan kalender atau isian Anda. '}Sesuaikan bila sidang isbat menetapkan tanggal lain. Dipakai untuk hitung mundur, tanda Malam Takbiran, dan ucapan.</p>`
      : `<p>Hitung mundur memakai Natal <b>25 Desember ${T.vars.tahun}</b> dan Tahun Baru <b>1 Januari ${T.vars.tahun2}</b>.</p>`)
      + (inside ? `<div class="check-item ok"><span>✓ Periode jadwal (${longDate(draft.start)} – ${longDate(draft.end)}) sudah mencakup hari acara.</span></div>`
        : `<div class="check-item warn period-tip"><span>⚠ Periode jadwal masih <b>${longDate(draft.start)} – ${longDate(draft.end)}</b>, belum mencakup hari acara. Saat acara ini mulai disiapkan, buat periode baru. Jadwal lama otomatis masuk arsip; area, koordinator, dan kontak tetap dipakai.</span><button type="button" class="btn soft sm" id="usePeriod" data-s="${s}" data-e="${e}">Buat periode ${fmt(s, { day: 'numeric', month: 'short' })} – ${longDate(e)}</button></div>`);
    renderLabels();
  }
  const groupOf = k => (k in PT.COMMON ? 'umum' : draft.theme);
  function renderLabels() {
    const T = theme(), roles = [...new Set(draft.coordinators.map(c => c.role).filter(Boolean))];
    $('labelForm').innerHTML = PT.FIELDS.map(([title, scope, list], gi) => `<details class="label-group"${gi < 2 ? ' open' : ''}><summary>${esc(title)}${scope === 'tema' ? ` <small>khusus tema ${esc(T.name)}</small>` : ''}</summary><div class="label-grid">${list.map(([k, name, wide]) => {
      const own = T.labels[k] !== T.defaults[k];
      return `<label class="field${wide ? ' wide' : ''}${own ? ' changed' : ''}"><span>${esc(name)}</span>${wide ? `<textarea rows="2" data-lbl="${k}" placeholder="${esc(T.defaults[k])}">${esc(T.labels[k])}</textarea>` : `<input type="text" data-lbl="${k}" value="${esc(T.labels[k])}" placeholder="${esc(T.defaults[k])}" />`}</label>`;
    }).join('')}${title === 'Bagian koordinator' ? roles.map(r => `<label class="field"><span>Jabatan “${esc(r)}”</span><input type="text" data-role="${esc(r)}" value="${esc(r)}" /></label>`).join('') : ''}</div></details>`).join('');
  }
  $('themeGrid').addEventListener('click', e => {
    const b = e.target.closest('[data-theme-id]'); if (!b || b.dataset.themeId === draft.theme) return;
    draft.theme = b.dataset.themeId; save(); applyBrand(); renderTheme();
    toast(`Tema ${PT.THEMES[draft.theme].name} dipilih di draf. Situs baru berubah setelah Anda menerbitkan.`);
  });
  $('eventRow').addEventListener('change', e => {
    if (e.target.id !== 'fEvent') return;
    draft.eventDate = e.target.value; save();
    if (e.target.value && theme().mainDate !== e.target.value) toast('Tanggal itu terlalu jauh dari periode jadwal, jadi dipakai tanggal bawaan.');
    renderTheme();
  });
  $('eventRow').addEventListener('click', e => {
    const b = e.target.closest('#usePeriod'); if (!b) return;
    if (!confirm(`Buat periode ${longDate(b.dataset.s)} – ${longDate(b.dataset.e)}?\n\nJadwal lama disimpan di Arsip periode, lalu tabel periode baru dibuka kosong. File cadangan juga diunduh otomatis.`)) return;
    download(`cadangan-jadwal-${draft.start}.json`, JSON.stringify(draft, null, 1), 'application/json');
    changePeriod(b.dataset.s, b.dataset.e); renderTheme();
  });
  $('labelForm').addEventListener('input', e => {
    const k = e.target.dataset.lbl; if (!k) return;
    const T = theme(), v = e.target.value.trim(), g = groupOf(k), box = draft.labels[g] = draft.labels[g] || {};
    if (!v || v === T.defaults[k]) delete box[k]; else box[k] = T.unfill(v);
    if (!Object.keys(box).length) delete draft.labels[g];
    e.target.closest('.field').classList.toggle('changed', !!box[k]); applyBrand(); save();
  });
  $('labelForm').addEventListener('change', e => {
    const t = e.target;
    if (t.dataset.lbl) { t.value = theme().labels[t.dataset.lbl]; return; }
    if (t.dataset.role === undefined) return;
    const to = t.value.trim(), from = t.dataset.role; if (!to) { t.value = from; return; }
    draft.coordinators.forEach(c => { if (c.role === from) c.role = to; });
    t.dataset.role = to; t.closest('.field').querySelector('span').textContent = `Jabatan “${to}”`; save();
  });
  $('resetLabels').addEventListener('click', () => {
    if (!confirm('Kembalikan label umum dan label tema ini ke tulisan bawaan?')) return;
    delete draft.labels.umum; delete draft.labels[draft.theme]; save(); applyBrand(); renderLabels();
  });

  /* =================== Editor =================== */
  let view = 'matrix', dayIdx = 0;
  const shiftKey = s => s.name.toLowerCase();
  function head(d) {
    const dow = new Date(d + 'T00:00:00Z').getUTCDay(), f = festive(d);
    return `<th class="${f ? 'festive' : ''}${dow === 0 || dow === 6 ? ' weekend' : ''}" title="${esc(fmt(d, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) + (f ? ' · ' + f : ''))}">${fmt(d, { weekday: 'short' })}<br>${fmt(d, { day: 'numeric', month: 'short' })}${f ? ' ✦' : ''}</th>`;
  }
  const cell = (ai, si, di) => { const v = draft.areas[ai].shifts[draft.shifts[si].name][di] || ''; return `<td class="${v ? '' : 'empty'}"><input data-a="${ai}" data-s="${si}" data-d="${di}" value="${esc(v)}" list="names" placeholder="kosong" aria-label="${esc(draft.areas[ai].name)} ${esc(draft.shifts[si].name)} ${esc(draft.dates[di])}" /></td>`; };
  function renderMatrix() {
    const S = draft.shifts.length;
    let html = `<thead><tr><th class="sticky1">Area / tim</th><th class="sticky2">Shift</th>${draft.dates.map(head).join('')}</tr></thead><tbody>`;
    draft.areas.forEach((a, ai) => draft.shifts.forEach((sh, si) => {
      html += `<tr class="${si === S - 1 ? 'area-end' : ''}">`;
      if (si === 0) html += `<td class="area-cell sticky1" rowspan="${S}"><div class="area-box"><input data-areaname="${ai}" value="${esc(a.name)}" aria-label="Nama area" /><div class="area-tools"><button type="button" data-act="up" data-ai="${ai}" title="Naikkan">↑</button><button type="button" data-act="down" data-ai="${ai}" title="Turunkan">↓</button><button type="button" class="del" data-act="del" data-ai="${ai}" title="Hapus area">Hapus</button></div></div></td>`;
      html += `<td class="shift-cell sticky2 ${shiftKey(sh)}">${esc(sh.name)}</td>${draft.dates.map((_, di) => cell(ai, si, di)).join('')}</tr>`;
    }));
    if (!draft.areas.length) html += `<tr><td colspan="${draft.dates.length + 2}" style="padding:18px">Belum ada area. Klik “+ Tambah area” atau impor dari Excel.</td></tr>`;
    $('matrix').innerHTML = html + '</tbody>';
  }
  function renderCoords() {
    const html = `<thead><tr><th class="sticky1">Jabatan</th><th>Nama</th><th>No. WhatsApp / HP</th><th>Tiap hari</th>${draft.dates.map(head).join('')}<th></th></tr></thead><tbody>` +
      (draft.coordinators.map((c, ci) => `<tr><td class="role-cell sticky1"><input data-c="${ci}" data-k="role" value="${esc(c.role)}" placeholder="Koordinator" /></td><td><input data-c="${ci}" data-k="name" value="${esc(c.name)}" list="names" placeholder="Nama" /></td><td class="${validPhone(phoneOf(c.name)) ? '' : 'empty'}"><input data-cphone="${ci}" value="${esc(phoneOf(c.name))}" inputmode="tel" placeholder="mis. 0812…" aria-label="Nomor HP ${esc(c.name)}" /></td><td class="mark"><input type="checkbox" data-call="${ci}" ${c.days.every(Boolean) ? 'checked' : ''} title="Bertugas setiap hari" /></td>${c.days.map((v, di) => `<td class="mark"><input type="checkbox" data-c="${ci}" data-day="${di}" ${v ? 'checked' : ''} /></td>`).join('')}<td class="mark"><button type="button" class="x-btn" data-delc="${ci}" title="Hapus">×</button></td></tr>`).join('') || `<tr><td colspan="${draft.dates.length + 5}" style="padding:14px">Belum ada koordinator.</td></tr>`) + '</tbody>';
    $('coordGrid').innerHTML = html;
  }
  function renderDay() {
    dayIdx = Math.max(0, Math.min(draft.dates.length - 1, dayIdx));
    $('daySelect').innerHTML = draft.dates.map((d, i) => `<option value="${i}" ${i === dayIdx ? 'selected' : ''}>${esc(fmt(d, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }))}${festive(d) ? ' · ' + festive(d) : ''}</option>`).join('');
    $('dayGrid').innerHTML = `<thead><tr><th>Area / tim</th>${draft.shifts.map(s => `<th>${esc(s.name)} (${esc(s.start)}–${esc(s.end)})</th>`).join('')}</tr></thead><tbody>${draft.areas.map((a, ai) => `<tr><td class="area-name">${esc(a.name)}</td>${draft.shifts.map((_, si) => cell(ai, si, dayIdx)).join('')}</tr>`).join('')}</tbody>`;
  }
  function renderNames() {
    const set = new Set();
    draft.areas.forEach(a => Object.values(a.shifts).forEach(arr => arr.forEach(v => v && set.add(v.trim()))));
    draft.coordinators.forEach(c => c.name && set.add(c.name));
    $('names').innerHTML = [...set].sort((a, b) => a.localeCompare(b, 'id')).map(n => `<option value="${esc(n)}"></option>`).join('');
  }
  function renderEditor() {
    $('matrixCard').hidden = view !== 'matrix'; $('dayCard').hidden = view !== 'day';
    renderCoords();
    view === 'matrix' ? renderMatrix() : renderDay();
    renderNames(); renderChecks();
  }
  $('viewSeg').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; view = b.dataset.view; $('viewSeg').querySelectorAll('button').forEach(x => x.classList.toggle('active', x === b)); renderEditor(); });
  $('daySelect').addEventListener('change', () => { dayIdx = Number($('daySelect').value); renderDay(); });
  $('dayPrev').addEventListener('click', () => { dayIdx--; renderDay(); });
  $('dayNext').addEventListener('click', () => { dayIdx++; renderDay(); });

  // Cell editing (shared by matrix & per-day)
  let checksT;
  const laterChecks = () => { clearTimeout(checksT); checksT = setTimeout(() => { renderChecks(); renderNames(); }, 500); };
  function onCellInput(e) {
    const t = e.target;
    if (t.dataset.a !== undefined) {
      draft.areas[t.dataset.a].shifts[draft.shifts[t.dataset.s].name][t.dataset.d] = t.value.trim() ? t.value : '';
      t.parentElement.classList.toggle('empty', !t.value.trim());
      save(); laterChecks();
    } else if (t.dataset.areaname !== undefined) { draft.areas[t.dataset.areaname].name = t.value; save(); }
  }
  function onCellBlur(e) {
    const t = e.target;
    if (t.dataset.a !== undefined && t.value !== t.value.trim()) { t.value = t.value.replace(/\s+/g, ' ').trim(); onCellInput(e); }
  }
  function onCellKey(e) {
    const t = e.target; if (t.dataset.a === undefined || e.key !== 'Enter') return;
    e.preventDefault();
    const S = draft.shifts.length, R = Number(t.dataset.a) * S + Number(t.dataset.s) + (e.shiftKey ? -1 : 1);
    const next = e.currentTarget.querySelector(`input[data-a="${Math.floor(R / S)}"][data-s="${((R % S) + S) % S}"][data-d="${t.dataset.d}"]`);
    if (next) { next.focus(); next.select(); }
  }
  function onCellPaste(e) {
    const t = e.target; if (t.dataset.a === undefined) return;
    const text = (e.clipboardData.getData('text') || '').replace(/\r/g, '').replace(/\n+$/, '');
    if (!/[\t\n]/.test(text)) return;
    e.preventDefault();
    const grid = text.split('\n').map(r => r.split('\t'));
    const S = draft.shifts.length, R0 = Number(t.dataset.a) * S + Number(t.dataset.s), D0 = Number(t.dataset.d);
    const perDay = view === 'day';
    let n = 0;
    grid.forEach((row, r) => row.forEach((raw, c) => {
      let v = raw.replace(/\s+/g, ' ').trim(); if (v && v === v.toUpperCase()) v = tc(v);
      let ai, si, di;
      if (perDay) { ai = Number(t.dataset.a) + r; si = Number(t.dataset.s) + c; di = D0; if (si >= S) return; }
      else { const R = R0 + r; ai = Math.floor(R / S); si = R % S; di = D0 + c; }
      if (ai >= draft.areas.length || di >= draft.dates.length) return;
      draft.areas[ai].shifts[draft.shifts[si].name][di] = v; n++;
    }));
    save(); renderEditor(); toast(`${n} sel ditempel dari clipboard.`);
  }
  ['matrix', 'dayGrid'].forEach(id => {
    const el = $(id);
    el.addEventListener('input', onCellInput);
    el.addEventListener('focusout', onCellBlur);
    el.addEventListener('keydown', onCellKey);
    el.addEventListener('paste', onCellPaste);
  });
  $('matrix').addEventListener('click', e => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const ai = Number(b.dataset.ai), A = draft.areas;
    if (b.dataset.act === 'up' && ai > 0) [A[ai - 1], A[ai]] = [A[ai], A[ai - 1]];
    else if (b.dataset.act === 'down' && ai < A.length - 1) [A[ai + 1], A[ai]] = [A[ai], A[ai + 1]];
    else if (b.dataset.act === 'del') { if (!confirm(`Hapus area "${A[ai].name}" beserta seluruh jadwalnya?`)) return; A.splice(ai, 1); }
    else return;
    save(); renderEditor();
  });
  $('addArea').addEventListener('click', () => {
    const sh = {}; draft.shifts.forEach(s => sh[s.name] = draft.dates.map(() => ''));
    draft.areas.push({ name: `Area baru ${draft.areas.length + 1}`, shifts: sh });
    save(); renderEditor();
    const inp = $('matrix').querySelector(`[data-areaname="${draft.areas.length - 1}"]`); if (inp) { inp.focus(); inp.select(); }
  });
  $('coordGrid').addEventListener('input', e => { const t = e.target; if (t.dataset.cphone !== undefined) { const c = draft.coordinators[t.dataset.cphone]; if (c.name.trim()) { setPhone(c.name, t.value, c.role); save(); } return; } if (t.dataset.k && t.dataset.c !== undefined) { draft.coordinators[t.dataset.c][t.dataset.k] = t.value; save(); } });
  $('coordGrid').addEventListener('change', e => {
    const t = e.target;
    if (t.dataset.cphone !== undefined) {
      const c = draft.coordinators[t.dataset.cphone];
      if (!c.name.trim()) { t.value = ''; toast('Isi nama koordinator dulu, baru nomornya.'); return; }
      t.value = phoneOf(c.name); t.parentElement.className = validPhone(t.value) ? '' : 'empty'; laterChecks();
      if (t.value && !validPhone(t.value)) toast('Nomor HP sepertinya belum lengkap. Periksa lagi.');
    } else if (t.dataset.k === 'name') {
      const p = $('coordGrid').querySelector(`[data-cphone="${t.dataset.c}"]`); p.value = phoneOf(t.value); p.parentElement.className = validPhone(p.value) ? '' : 'empty'; laterChecks();
    } else if (t.dataset.call !== undefined) { const c = draft.coordinators[t.dataset.call]; c.days = c.days.map(() => t.checked ? 1 : 0); save(); renderCoords(); }
    else if (t.dataset.day !== undefined) { draft.coordinators[t.dataset.c].days[t.dataset.day] = t.checked ? 1 : 0; save(); renderCoords(); }
  });
  $('coordGrid').addEventListener('click', e => { const i = e.target.dataset.delc; if (i === undefined) return; draft.coordinators.splice(i, 1); save(); renderCoords(); });
  $('addCoord').addEventListener('click', () => { draft.coordinators.push({ role: 'Koordinator', name: '', days: draft.dates.map(() => 1) }); save(); renderCoords(); });

  /* ---- Pemeriksaan data ---- */
  function lev(a, b) {
    if (Math.abs(a.length - b.length) > 2) return 3;
    const m = []; for (let i = 0; i <= a.length; i++) { m[i] = [i]; }
    for (let j = 1; j <= b.length; j++) m[0][j] = j;
    for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) m[i][j] = Math.min(m[i - 1][j] + 1, m[i][j - 1] + 1, m[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return m[a.length][b.length];
  }
  function renderChecks() {
    const out = [];
    let empty = 0; const count = new Map();
    draft.areas.forEach(a => draft.shifts.forEach(s => a.shifts[s.name].forEach(v => { const n = v.trim(); if (!n) empty++; else count.set(n, (count.get(n) || 0) + 1); })));
    const total = draft.areas.length * draft.shifts.length * draft.dates.length;
    out.push(empty ? `<div class="check-item warn"><span>⚠ <b>${empty}</b> dari ${total} sel petugas masih kosong (ditandai merah muda).</span></div>` : `<div class="check-item ok"><span>✓ Semua ${total} sel petugas sudah terisi.</span></div>`);
    // dobel dalam satu giliran
    const doubles = [];
    draft.dates.forEach((d, di) => draft.shifts.forEach(s => {
      const seen = new Map();
      draft.areas.forEach(a => { const n = (a.shifts[s.name][di] || '').trim().toLowerCase(); if (!n) return; if (seen.has(n)) doubles.push(`${fmt(d, { day: 'numeric', month: 'short' })} ${s.name}: ${a.shifts[s.name][di].trim()} (${seen.get(n)} & ${a.name})`); else seen.set(n, a.name); });
    }));
    if (doubles.length) out.push(`<details class="check-item warn"><summary>⚠ ${doubles.length} petugas tercatat di dua area pada giliran yang sama</summary>${doubles.map(x => `<div class="sim-row">${esc(x)}</div>`).join('')}</details>`);
    // nama mirip (kemungkinan salah ketik)
    const names = [...count.keys()], sims = [];
    for (let i = 0; i < names.length; i++) for (let j = i + 1; j < names.length; j++) {
      const a = names[i].toLowerCase().replace(/\s+/g, ''), b = names[j].toLowerCase().replace(/\s+/g, '');
      if (Math.min(a.length, b.length) < 6) continue;
      if (a === b || lev(a, b) <= 2) { const [keep, drop] = count.get(names[i]) >= count.get(names[j]) ? [names[i], names[j]] : [names[j], names[i]]; sims.push({ keep, drop }); }
    }
    out.push(...contactIssues(names, true));
    if (sims.length) out.push(`<details class="check-item warn"><summary>⚠ ${sims.length} pasang nama mirip — periksa kemungkinan salah ketik (klik untuk melihat)</summary>${sims.map(s => `<div class="sim-row"><span><b>${esc(s.drop)}</b> (${count.get(s.drop)}×) ↔ <b>${esc(s.keep)}</b> (${count.get(s.keep)}×)</span><button type="button" class="btn soft sm" data-fix="${esc(s.drop)}" data-to="${esc(s.keep)}">Samakan jadi “${esc(s.keep)}”</button></div>`).join('')}<div class="sim-row"><span>Jika memang dua orang berbeda, abaikan saja.</span></div></details>`);
    $('checks').innerHTML = out.join('');
  }
  function replaceName(from, to) {
    let n = 0;
    draft.areas.forEach(a => Object.values(a.shifts).forEach(arr => arr.forEach((v, i) => { if (v.trim() === from) { arr[i] = to; n++; } })));
    draft.coordinators.forEach(c => { if (c.name === from) { c.name = to; n++; } });
    return n;
  }
  function onFixClick(e) {
    const all = e.target.closest('[data-fixall]');
    if (all) {
      let n = 0; JSON.parse(all.dataset.fixall).forEach(([f, t]) => n += replaceName(f, t));
      save(); renderEditor(); renderContacts(); toast(`${n} sel diganti dengan nama sesuai data karyawan.`); return;
    }
    const b = e.target.closest('[data-fix]'); if (!b) return;
    const n = replaceName(b.dataset.fix, b.dataset.to);
    save(); renderEditor(); renderContacts(); toast(`${n} sel diganti menjadi “${b.dataset.to}”.`);
  }
  $('checks').addEventListener('click', onFixClick);
  $('contactChecks').addEventListener('click', onFixClick);
  function saveNewPhone(name) {
    const inp = [...$('contactChecks').querySelectorAll('[data-newphone]')].find(x => x.dataset.newphone === name);
    const phone = window.PiketXlsx.normPhone(inp.value);
    if (!validPhone(phone)) { toast('Nomor HP belum lengkap. Contoh: 081234567890.'); inp.focus(); return; }
    const co = draft.coordinators.find(c => nrm(c.name) === nrm(name));
    setPhone(name, phone, co ? co.role : ''); save(true); renderContacts(); toast(`Nomor ${name} disimpan.`);
  }
  $('contactChecks').addEventListener('click', e => { const b = e.target.closest('[data-savephone]'); if (b) saveNewPhone(b.dataset.savephone); });
  $('contactChecks').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.dataset.newphone) saveNewPhone(e.target.dataset.newphone); });

  /* =================== Kontak =================== */
  const nrm = s => String(s).toLowerCase().replace(/\s+/g, ' ').trim();
  function suggest(name, cands) {
    const t = nrm(name).split(' '), flat = t.join('');
    const scored = [];
    cands.forEach(c => {
      const ct = nrm(c).split(' '), cf = ct.join('');
      const d = lev(flat, cf);
      // Skor kecil = lebih cocok. Kata-per-kata (mis. "Tulus Dawolo" ⊂ "Tulus Indah … Dawolo") diutamakan.
      const used = new Set(); let cost = 0, ok = true;
      t.forEach((tok, i) => {
        if (!ok) return;
        const tol = tok.length >= 5 ? 2 : tok.length >= 4 ? 1 : 0;
        const j = ct.findIndex((x, k) => !used.has(k) && (x === tok || (tol && lev(x, tok) <= tol)));
        if (j < 0 || (i === 0 && j !== 0)) { ok = false; return; }
        used.add(j); cost += ct[j] === tok ? 0 : lev(ct[j], tok);
      });
      const tokScore = ok ? 1 + cost * 2 + (ct.length - t.length) * .5 : Infinity;
      const flatScore = d <= 2 ? d * 2 : Infinity;
      const s = Math.min(tokScore, flatScore);
      if (s < Infinity) scored.push([c, s]);
    });
    scored.sort((a, b) => a[1] - b[1]);
    if (!scored.length) return { best: null, alts: [] };
    const top = scored.filter(s => s[1] === scored[0][1]).map(s => s[0]);
    return top.length === 1 ? { best: top[0], alts: [] } : { best: null, alts: top };
  }
  const validPhone = p => /^62\d{8,13}$/.test(p || '');
  const contactKey = name => Object.keys(draft.contacts).find(k => nrm(k) === nrm(name));
  const phoneOf = name => { const k = contactKey(name); return k ? draft.contacts[k].phone : ''; };
  function setPhone(name, raw, unit) {
    const phone = window.PiketXlsx.normPhone(raw), k = contactKey(name);
    if (k) draft.contacts[k].phone = phone;
    else if (phone) draft.contacts[name.replace(/\s+/g, ' ').trim()] = { phone, unit: unit || '' };
  }
  function scheduleNames() {
    const s = new Set();
    draft.areas.forEach(a => Object.values(a.shifts).forEach(arr => arr.forEach(v => v.trim() && s.add(v.trim()))));
    draft.coordinators.forEach(c => c.name && s.add(c.name));
    return [...s];
  }
  function contactIssues(names, compact) {
    const out = [], cn = Object.keys(draft.contacts);
    if (!cn.length) return compact ? [] : ['<div class="check-item warn"><span>⚠ Belum ada kontak. Impor dari Excel data karyawan atau tambah manual.</span></div>'];
    const set = new Set(cn.map(nrm));
    const missing = (names || scheduleNames()).filter(n => !set.has(nrm(n))).sort((a, b) => a.localeCompare(b, 'id'));
    if (missing.length) {
      const rows = missing.map(n => ({ n, s: suggest(n, cn) }));
      const fixable = rows.filter(r => r.s.best).map(r => [r.n, r.s.best]);
      out.push(`<details class="check-item warn"${compact ? '' : ' open'}><summary>⚠ ${missing.length} nama di jadwal tidak ada di daftar kontak${fixable.length ? ` · ${fixable.length} punya saran` : ''}</summary>
        ${fixable.length > 1 ? `<div class="sim-row"><span>Ganti semua nama di jadwal dengan saran dari data karyawan.</span><button type="button" class="btn primary sm" data-fixall="${esc(JSON.stringify(fixable))}">Samakan semua (${fixable.length})</button></div>` : ''}
        ${rows.map(r => `<div class="sim-row"><span><b>${esc(r.n)}</b>${r.s.best ? ` → ${esc(r.s.best)}` : r.s.alts.length ? ` → mungkin: ${esc(r.s.alts.join(' / '))}` : ' — belum ada di kontak'}</span>${compact ? '' : `<span class="quick-add"><input type="tel" data-newphone="${esc(r.n)}" placeholder="No. HP, mis. 0812…" aria-label="Nomor HP ${esc(r.n)}" /><button type="button" class="btn soft sm" data-savephone="${esc(r.n)}">Simpan nomor</button></span>`}${r.s.best ? `<button type="button" class="btn soft sm" data-fix="${esc(r.n)}" data-to="${esc(r.s.best)}">Samakan</button>` : ''}</div>`).join('')}</details>`);
    } else out.push(`<div class="check-item ok"><span>✓ Semua nama di jadwal ada di daftar kontak.</span></div>`);
    const used = new Set(scheduleNames().map(nrm));
    const noPhone = cn.filter(n => used.has(nrm(n)) && !validPhone(draft.contacts[n].phone));
    if (noPhone.length) out.push(`<div class="check-item warn"><span>⚠ ${noPhone.length} petugas terjadwal belum punya nomor HP valid: ${esc(noPhone.join(', '))}</span></div>`);
    return out;
  }
  const waTest = p => `<a class="wa-test" href="https://wa.me/${esc(p)}" target="_blank" rel="noopener" title="Uji WhatsApp">WA</a>`;
  let crows = [];
  function renderContacts() {
    crows = Object.entries(draft.contacts).sort((a, b) => a[0].localeCompare(b[0], 'id')).map(([name, v]) => ({ name, phone: v.phone, unit: v.unit }));
    drawContactRows();
    $('contactChecks').innerHTML = contactIssues().join('');
  }
  function drawContactRows() {
    const q = nrm($('contactSearch').value || '');
    $('contactTitle').textContent = `Daftar kontak (${crows.length})`;
    $('contactGrid').innerHTML = `<thead><tr><th>#</th><th>Nama (sesuai jadwal)</th><th>No. WhatsApp / HP</th><th>Unit / lokasi</th><th></th></tr></thead><tbody>${crows.map((r, i) => q && !nrm(r.name).includes(q) ? '' :
      `<tr><td class="num">${i + 1}</td><td><input data-ci="${i}" data-k="name" value="${esc(r.name)}" /></td><td class="${validPhone(r.phone) ? '' : 'bad'}"><input data-ci="${i}" data-k="phone" value="${esc(r.phone)}" inputmode="tel" placeholder="belum ada" /></td><td><input data-ci="${i}" data-k="unit" value="${esc(r.unit)}" /></td><td class="tools">${validPhone(r.phone) ? waTest(r.phone) : ''}<button type="button" class="x-btn" data-delci="${i}" title="Hapus">×</button></td></tr>`).join('')}</tbody>`;
  }
  function syncContacts() {
    const obj = {};
    crows.forEach(r => { const n = r.name.replace(/\s+/g, ' ').trim(); if (n) obj[n] = { phone: r.phone, unit: r.unit }; });
    draft.contacts = obj; save();
  }
  $('contactGrid').addEventListener('input', e => { const t = e.target; if (t.dataset.ci === undefined) return; crows[t.dataset.ci][t.dataset.k] = t.value; syncContacts(); });
  $('contactGrid').addEventListener('change', e => {
    // Baris diperbarui di tempat (tidak diurutkan ulang) supaya pengisian tidak terputus.
    const t = e.target; if (t.dataset.ci === undefined) return;
    if (t.dataset.k === 'phone') {
      const r = crows[t.dataset.ci], ok = validPhone(r.phone = window.PiketXlsx.normPhone(t.value));
      t.value = r.phone; t.parentElement.className = ok ? '' : 'bad'; syncContacts();
      const tools = t.closest('tr').querySelector('.tools'), wa = tools.querySelector('.wa-test'); if (wa) wa.remove();
      if (ok) tools.insertAdjacentHTML('afterbegin', waTest(r.phone));
    }
    $('contactChecks').innerHTML = contactIssues().join('');
  });
  $('contactGrid').addEventListener('click', e => { const i = e.target.dataset.delci; if (i === undefined) return; if (!confirm(`Hapus kontak "${crows[i].name}"?`)) return; crows.splice(i, 1); syncContacts(); renderContacts(); });
  $('addContact').addEventListener('click', () => { crows.unshift({ name: '', phone: '', unit: '' }); $('contactSearch').value = ''; drawContactRows(); $('contactGrid').querySelector('input[data-ci="0"]').focus(); });
  $('contactSearch').addEventListener('input', drawContactRows);
  $('contactFile').addEventListener('change', async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    try {
      const res = await window.PiketXlsx.importContacts(f);
      let added = 0, updated = 0;
      Object.entries(res).forEach(([n, v]) => {
        const key = Object.keys(draft.contacts).find(k => nrm(k) === nrm(n)) || n;
        if (draft.contacts[key]) { updated++; draft.contacts[key] = { phone: v.phone || draft.contacts[key].phone, unit: v.unit || draft.contacts[key].unit }; }
        else { added++; draft.contacts[n] = v; }
      });
      save(true); renderContacts(); renderChecks();
      toast(`Data karyawan dibaca: ${added} kontak baru, ${updated} diperbarui.`);
    } catch (err) { toast('Gagal membaca Excel: ' + err.message); }
  });

  /* =================== Impor Excel =================== */
  const drop = $('drop');
  ['dragenter', 'dragover'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.add('over'); }));
  ['dragleave', 'drop'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.remove('over'); }));
  drop.addEventListener('drop', e => { const f = e.dataTransfer.files[0]; if (f) handleFile(f); });
  $('fileInput').addEventListener('change', e => { const f = e.target.files[0]; if (f) handleFile(f); e.target.value = ''; });
  let imported = null;
  async function handleFile(file) {
    const box = $('importResult');
    if (!/\.xlsx$/i.test(file.name)) { box.innerHTML = '<div class="error-box">Format harus .xlsx (Excel 2007 ke atas). Jika berkas .xls, buka di Excel lalu “Simpan sebagai” .xlsx.</div>'; return; }
    box.innerHTML = '<div class="card">Membaca berkas…</div>';
    try {
      imported = await window.PiketXlsx.import(file, { shiftNames: draft.shifts.map(s => s.name) });
      try { imported.contacts = await window.PiketXlsx.importContacts(file); } catch { imported.contacts = null; }
    } catch (err) { imported = null; box.innerHTML = `<div class="error-box">Gagal membaca Excel: ${esc(err.message)}</div>`; return; }
    const r = imported, filled = r.areas.reduce((s, a) => s + Object.values(a.shifts).reduce((x, arr) => x + arr.filter(Boolean).length, 0), 0);
    const d0 = 0;
    box.innerHTML = `<div class="card">
      <h3>Hasil pembacaan: ${esc(file.name)}</h3>
      <div class="summary"><div><b>${r.dates.length}</b><span>hari · ${esc(fmt(r.dates[0], { day: 'numeric', month: 'short', year: 'numeric' }))} – ${esc(fmt(r.dates[r.dates.length - 1], { day: 'numeric', month: 'short', year: 'numeric' }))}</span></div><div><b>${r.areas.length}</b><span>area</span></div><div><b>${filled}</b><span>sel petugas terisi</span></div><div><b>${r.coordinators.length}</b><span>koordinator</span></div></div>
      ${r.warnings.length ? `<ul class="warn-list">${r.warnings.map(w => `<li>${esc(w)}</li>`).join('')}</ul>` : ''}
      ${r.coordinators.length ? `<p><b>Koordinator:</b> ${r.coordinators.map(c => `${esc(c.role)} – ${esc(c.name)}`).join(' · ')}</p>` : ''}
      ${r.standby ? `<p><b>Standby:</b> ${esc(r.standby)}</p>` : ''}
      ${r.contacts ? `<p><b>Kontak:</b> ${Object.keys(r.contacts).length} petugas dari sheet kontak (menggantikan daftar kontak saat ini)</p>` : ''}
      <p><b>Contoh tanggal pertama (${esc(fmt(r.dates[d0], { weekday: 'long', day: 'numeric', month: 'long' }))}):</b></p>
      <div class="table-scroll"><table class="mini"><thead><tr><th>Area</th>${draft.shifts.map(s => `<th>${esc(s.name)}</th>`).join('')}</tr></thead><tbody>${r.areas.map(a => `<tr><td><b>${esc(a.name)}</b></td>${draft.shifts.map(s => `<td>${esc((a.shifts[s.name] || [])[d0] || '—')}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
      <div class="row-gap wrap" style="margin-top:16px"><button class="btn primary" id="applyImport" type="button">Gunakan data ini (ganti draf)</button><span class="hint" style="margin:0">Jam shift dan penandatangan tetap memakai pengaturan saat ini.</span></div>
    </div>`;
    $('applyImport').addEventListener('click', applyImport);
  }
  function applyImport() {
    if (!imported) return;
    const r = imported, stored = stashIfReplaced(r.dates);
    const next = clone(draft);
    next.dates = r.dates; next.start = r.dates[0]; next.end = r.dates[r.dates.length - 1];
    next.areas = r.areas;
    if (r.coordinators.length) next.coordinators = r.coordinators;
    if (r.standby) next.standby = r.standby;
    if (r.unit) next.unit = r.unit;
    if (r.org) next.org = r.org;
    if (r.contacts && Object.keys(r.contacts).length) next.contacts = r.contacts;
    draft = normalize(next);
    save(true); renderInfo(); view = 'matrix';
    $('viewSeg').querySelectorAll('button').forEach(x => x.classList.toggle('active', x.dataset.view === 'matrix'));
    showTab('editor');
    toast(stored ? 'Data Excel dimuat. Jadwal lama tersimpan di Arsip periode.' : 'Data Excel dimuat ke draf. Periksa, lalu terbitkan.');
  }

  /* =================== Terbitkan =================== */
  function buildJs() {
    const out = clone(draft); out.updated = todayIso();
    return `/* Data jadwal Piket Siaga. Diperbarui ${out.updated} lewat admin.html. */\nwindow.PIKET_DATA = ${JSON.stringify(out, null, 1)};\n`;
  }
  function download(name, text, type) {
    const blob = new Blob([text], { type }), url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1500);
  }
  $('dlJs').addEventListener('click', () => { download('schedule.js', buildJs(), 'text/javascript'); toast('schedule.js diunduh. Ganti file lama di folder situs.'); });
  /* Ekspor Excel: format sama dengan template (bisa diimpor kembali) + sheet Kontak */
  function buildXlsx(d = draft) {
    const X = window.PiketXlsx, n = d.dates.length, C0 = 3; // A no, B area/nama, C shift, D.. tanggal
    const serial = s => Date.parse(s + 'T00:00:00Z') / 864e5 + 25569;
    const long = s => new Date(s + 'T00:00:00Z').toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric', timeZone: 'UTC' }).toUpperCase();
    const rows = [], merges = [], blank = () => Array(C0 + n).fill(null);
    const add = r => { rows.push(r); return rows.length; };
    const cell = (v, s) => ({ v, s });
    add([null, cell(window.PiketTheme.resolve(d).labels.printTitle.toUpperCase(), 2)]);
    add([null, cell(`${long(d.dates[0])} - ${long(d.dates[n - 1])}`, 1)]);
    add([null, cell(d.org || '', 1)]);
    add([null, cell(d.unit || '', 1)]);
    add([]);
    // baris bulan
    const mr = blank(); mr[1] = cell('BULAN', 3); mr[2] = cell('', 3);
    let i = 0;
    while (i < n) {
      let j = i; while (j + 1 < n && d.dates[j + 1].slice(0, 7) === d.dates[i].slice(0, 7)) j++;
      mr[C0 + i] = cell(serial(d.dates[i].slice(0, 8) + '01'), 6);
      for (let k = i + 1; k <= j; k++) mr[C0 + k] = cell('', 6);
      const r = rows.length + 1; if (j > i) merges.push(`${X.colName(C0 + i + 1)}${r}:${X.colName(C0 + j + 1)}${r}`);
      i = j + 1;
    }
    add(mr);
    // koordinator
    let lastRole = null;
    d.coordinators.forEach(c => {
      if (!c.name) return;
      if (c.role !== lastRole) { const r = blank(); r[1] = cell(c.role || 'Koordinator', 5); add(r); lastRole = c.role; }
      const r = blank(); r[1] = cell(c.name, 4); r[2] = cell('', 4);
      c.days.forEach((v, k) => r[C0 + k] = cell(v ? 'x' : '', 4)); add(r);
    });
    // header tanggal
    const hr = blank(); hr[0] = cell('NO', 3); hr[1] = cell('AREA / TIM', 3); hr[2] = cell('SHIFT', 3);
    d.dates.forEach((s, k) => hr[C0 + k] = cell(Number(s.slice(8)), 3));
    const hdrRow = add(hr);
    // area
    d.areas.forEach((a, ai) => {
      d.shifts.forEach((sh, si) => {
        const r = blank();
        r[0] = cell(si === 0 ? ai + 1 : '', 5); r[1] = cell(si === 0 ? a.name : '', 5); r[2] = cell(sh.name.toUpperCase(), 4);
        (a.shifts[sh.name] || []).forEach((v, k) => r[C0 + k] = cell(v || '', 4));
        const rn = add(r);
        if (si === 0 && d.shifts.length > 1) merges.push(`A${rn}:A${rn + d.shifts.length - 1}`, `B${rn}:B${rn + d.shifts.length - 1}`);
      });
    });
    add([]);
    if (d.standby) add([null, cell('Petugas standby : ' + d.standby, 1)]);
    const jadwal = { name: 'Jadwal Piket', rows, merges, cols: [5, 32, 9, ...Array(n).fill(28)], freeze: { x: 3, y: hdrRow } };
    const crow = [[cell('NO', 3), cell('NAMA', 3), cell('NO. HP', 3), cell('JABATAN / LOKASI', 3)]];
    Object.keys(d.contacts).sort((a, b) => a.localeCompare(b, 'id')).forEach((nm, k) => {
      const c = d.contacts[nm];
      crow.push([cell(k + 1, 4), cell(nm, 4), cell(c.phone ? c.phone.replace(/^62/, '0') : '', 4), cell(c.unit || '', 4)]);
    });
    const kontak = { name: 'Kontak', rows: crow, cols: [5, 38, 18, 28], freeze: { x: 0, y: 1 } };
    return X.writeWorkbook([jadwal, kontak]);
  }
  function saveXlsx(d) {
    const blob = buildXlsx(d), url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = `jadwal-piket-siaga-${d.dates[0]}.xlsx`; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1500);
    toast('Excel diunduh: sheet Jadwal Piket + Kontak. Bisa diedit lalu diimpor kembali.');
  }
  $('dlXlsx').addEventListener('click', () => saveXlsx(draft));
  $('dlJson').addEventListener('click', () => download(`cadangan-jadwal-${todayIso()}.json`, JSON.stringify(draft, null, 1), 'application/json'));
  $('jsonInput').addEventListener('change', async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    try { const d = JSON.parse(await f.text()); if (!Array.isArray(d.dates) || !d.dates.length) throw new Error(); stashIfReplaced(d.dates); const own = `${d.dates[0]}_${d.dates[d.dates.length - 1]}`; d.archives = [...(d.archives || []), ...draft.archives]; draft = normalize(d); draft.archives = draft.archives.filter(a => a.id !== own); save(true); renderInfo(); renderEditor(); toast('Cadangan dimuat ke draf.'); }
    catch (err) { toast('Berkas cadangan tidak valid.'); }
  });
  $('resetDraft').addEventListener('click', () => {
    if (!confirm('Buang semua perubahan draf (termasuk arsip yang belum diterbitkan) dan kembali ke data yang sedang tayang?')) return;
    draft = normalize(clone(LIVE || blank())); save(true); renderInfo(); renderEditor(); toast('Draf dikembalikan ke data yang tayang.');
  });

  // GitHub
  const gh = JSON.parse(localStorage.getItem(GH_KEY) || '{}');
  (() => {
    const m = location.hostname.match(/^([^.]+)\.github\.io$/i);
    const guessRepo = m ? (location.pathname.split('/').filter(Boolean)[0] || `${m[1]}.github.io`) : '';
    $('ghOwner').value = gh.owner || (m ? m[1] : ''); $('ghRepo').value = gh.repo || guessRepo;
    $('ghBranch').value = gh.branch || 'main'; $('ghPath').value = gh.path || 'schedule.js';
    $('ghToken').value = gh.token || sessionStorage.getItem('piketGhToken') || '';
    if (gh.owner) $('ghRemember').checked = !!gh.token;
  })();
  const b64 = str => { const bytes = new TextEncoder().encode(str); let bin = ''; for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000)); return btoa(bin); };
  function ghConf() {
    return { owner: $('ghOwner').value.trim(), repo: $('ghRepo').value.trim(), branch: $('ghBranch').value.trim() || 'main', path: $('ghPath').value.trim().replace(/^\/+/, '') || 'schedule.js', token: $('ghToken').value.trim() };
  }
  function ghSaveConf(c) {
    localStorage.setItem(GH_KEY, JSON.stringify({ ...c, token: $('ghRemember').checked ? c.token : '' }));
    if ($('ghRemember').checked) sessionStorage.removeItem('piketGhToken'); else sessionStorage.setItem('piketGhToken', c.token);
  }
  const ghReady = () => { const c = ghConf(); return !!(c.owner && c.repo && c.token); };
  function ghStatusLine(ok, text) {
    const st = $('ghStatus');
    if (ok === null) { st.className = 'status-line'; st.textContent = ''; }
    else { st.className = 'status-line ' + (ok ? 'clean' : 'dirty'); st.textContent = text; }
  }
  function refreshGhStatus() {
    const c = ghConf();
    if (ghReady()) ghStatusLine(true, `✓ Terhubung ke ${c.owner}/${c.repo} (${c.branch}). Gunakan tombol “Simpan & terbitkan” di atas.`);
    else ghStatusLine(false, '⚠ Belum terhubung. Isi token di bawah (sekali saja), lalu klik “Hubungkan & uji”.');
    $('quickPublish').classList.toggle('has-changes', isDirty());
  }
  ['ghOwner', 'ghRepo', 'ghBranch', 'ghPath', 'ghToken'].forEach(id => $(id).addEventListener('input', refreshGhStatus));

  const ghErrHelp = m => /401|403/.test(m) ? 'Token ditolak: mungkin salah salin, sudah kedaluwarsa, atau belum diberi izin Contents: Read and write untuk repositori ini.'
    : /404/.test(m) ? 'Repositori/branch tidak ditemukan, atau token tidak diberi akses ke repositori ini.'
    : /409|422/.test(m) ? 'File di GitHub baru saja berubah. Coba klik lagi.'
    : /Failed to fetch|NetworkError/i.test(m) ? 'Tidak ada koneksi internet.' : '';
  async function ghRequest(c, method, body) {
    const api = `https://api.github.com/repos/${encodeURIComponent(c.owner)}/${encodeURIComponent(c.repo)}/contents/${c.path.split('/').map(encodeURIComponent).join('/')}`;
    const headers = { Authorization: `Bearer ${c.token}`, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' };
    if (method === 'GET') return fetch(`${api}?ref=${encodeURIComponent(c.branch)}&t=${Date.now()}`, { headers, cache: 'no-store' });
    return fetch(api, { method, headers: { ...headers, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  }
  async function ghPublish(say = () => { }) {
    const c = ghConf();
    if (!ghReady()) throw new Error('Isi owner, repositori, dan token terlebih dahulu.');
    ghSaveConf(c);
    say(`• Memeriksa ${c.owner}/${c.repo}@${c.branch}:${c.path} …`);
    let sha;
    const g = await ghRequest(c, 'GET');
    if (g.status === 200) sha = (await g.json()).sha;
    else if (g.status !== 404) throw new Error(`GitHub menjawab ${g.status}: ${(await g.json().catch(() => ({}))).message || ''}`);
    say(sha ? '• File ditemukan, mengirim pembaruan…' : '• File belum ada, membuat baru…');
    const p = await ghRequest(c, 'PUT', { message: `Perbarui jadwal piket (${todayIso()})`, content: b64(buildJs()), branch: c.branch, ...(sha ? { sha } : {}) });
    const res = await p.json().catch(() => ({}));
    if (!p.ok) throw new Error(`GitHub menjawab ${p.status}: ${res.message || ''}`);
    localStorage.setItem(PUB_KEY, stable(draft)); updateDirty(); refreshGhStatus();
    say(`✓ Berhasil. Commit ${String(res.commit && res.commit.sha || '').slice(0, 7)}. Situs diperbarui dalam ±1–3 menit.`);
    return res;
  }
  const ghLog = () => { const log = $('ghLog'); log.hidden = false; log.textContent = ''; return m => { log.textContent += m + '\n'; log.scrollTop = log.scrollHeight; }; };

  $('ghPublish').addEventListener('click', async () => {
    const say = ghLog(), btn = $('ghPublish'); btn.disabled = true;
    try { await ghPublish(say); toast('Jadwal berhasil diterbitkan ke GitHub.'); }
    catch (err) { say('✗ ' + (err.message || err)); const h = ghErrHelp(String(err.message || err)); if (h) say('  ' + h); }
    finally { btn.disabled = false; }
  });
  $('ghTest').addEventListener('click', async () => {
    const say = ghLog(), c = ghConf(), btn = $('ghTest');
    if (!ghReady()) { say('✗ Isi owner, repositori, dan token terlebih dahulu.'); return; }
    btn.disabled = true;
    try {
      say(`• Menguji akses ke ${c.owner}/${c.repo} …`);
      const r = await fetch(`https://api.github.com/repos/${encodeURIComponent(c.owner)}/${encodeURIComponent(c.repo)}`, { headers: { Authorization: `Bearer ${c.token}`, Accept: 'application/vnd.github+json' }, cache: 'no-store' });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(`GitHub menjawab ${r.status}: ${j.message || ''}`);
      if (j.permissions && !j.permissions.push) throw new Error('403: token hanya bisa membaca, belum bisa menulis.');
      ghSaveConf(c); refreshGhStatus();
      syncFromGitHub();
      say('✓ Terhubung. Mulai sekarang cukup klik “Simpan & terbitkan” di bagian atas.');
      toast('Terhubung ke GitHub.');
    } catch (err) { say('✗ ' + (err.message || err)); const h = ghErrHelp(String(err.message || err)); if (h) say('  ' + h); }
    finally { btn.disabled = false; }
  });
  $('ghForget').addEventListener('click', () => {
    if (!confirm('Hapus token GitHub dari perangkat ini?')) return;
    $('ghToken').value = ''; sessionStorage.removeItem('piketGhToken'); ghSaveConf(ghConf()); refreshGhStatus(); toast('Token dihapus dari perangkat ini.');
  });

  /* ---- Hubungkan perangkat lain lewat QR ----
     Data ada di bagian "#" alamat, yang tidak ikut terkirim ke server, dan langsung dihapus dari alamat setelah dibaca. */
  const PAIR = '#hubungkan=';
  let pairing = null, qrT;
  function readPairing() {
    if (!location.hash.startsWith(PAIR)) return;
    try {
      const [owner, repo, branch, path, token] = atob(location.hash.slice(PAIR.length).replace(/-/g, '+').replace(/_/g, '/')).split('\n');
      if (owner && repo && token) pairing = { owner, repo, branch, path, token };
    } catch (e) { }
    history.replaceState(null, '', location.pathname + location.search);
    if (!pairing) toast('QR tidak terbaca lengkap. Pindai ulang.');
  }
  function applyPairing() {
    if (!pairing) return;
    const c = pairing; pairing = null;
    if (!confirm(`Hubungkan perangkat ini ke GitHub ${c.owner}/${c.repo}?\n\nToken akan disimpan di perangkat ini. Lanjutkan hanya jika ini perangkat Anda sendiri.`)) return;
    $('ghOwner').value = c.owner; $('ghRepo').value = c.repo; $('ghBranch').value = c.branch || 'main'; $('ghPath').value = c.path || 'schedule.js'; $('ghToken').value = c.token;
    $('ghRemember').checked = true;
    showTab('publish'); $('ghTest').click();
  }
  function pairUrl(c) {
    const local = !/^https:$/.test(location.protocol) || /^(localhost|127\.|\[)/.test(location.hostname);
    const base = local ? `https://${c.owner}.github.io/${c.repo.toLowerCase() === `${c.owner}.github.io`.toLowerCase() ? '' : c.repo + '/'}admin.html` : location.origin + location.pathname;
    return base + PAIR + btoa([c.owner, c.repo, c.branch, c.path, c.token].join('\n')).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function hideQr() {
    clearTimeout(qrT); $('qrBox').hidden = true; $('ghQr').textContent = 'Tampilkan QR';
    const cv = $('qrCanvas'); cv.width = cv.height = 1;
  }
  $('ghQr').addEventListener('click', () => {
    if (!$('qrBox').hidden) { hideQr(); return; }
    if (!ghReady()) { toast('Perangkat ini belum terhubung. Isi token dulu, lalu klik “Hubungkan & uji”.'); return; }
    try { window.PiketQR.draw($('qrCanvas'), pairUrl(ghConf())); } catch (err) { toast('QR gagal dibuat: ' + err.message); return; }
    $('qrBox').hidden = false; $('ghQr').textContent = 'Sembunyikan QR';
    $('qrBox').scrollIntoView({ behavior: 'smooth', block: 'center' });
    qrT = setTimeout(hideQr, 120000);
  });
  window.addEventListener('hashchange', () => { readPairing(); if (draft) applyPairing(); });
  readPairing();

  // Tombol cepat di header
  $('quickPublish').addEventListener('click', async () => {
    if (!ghReady()) {
      showTab('publish');
      const card = $('ghCard'); card.scrollIntoView({ behavior: 'smooth', block: 'start' });
      card.classList.remove('flash'); void card.offsetWidth; card.classList.add('flash');
      toast('Perubahan sudah tersimpan di perangkat ini. Hubungkan ke GitHub sekali dulu agar bisa langsung terbit.');
      return;
    }
    if (!isDirty()) { toast('Tidak ada perubahan baru. Data di GitHub sudah sama.'); return; }
    const what = describeChanges();
    if (!confirm(`Terbitkan ${what} ke situs sekarang?`)) return;
    const btn = $('quickPublish'), label = btn.textContent; btn.disabled = true; btn.textContent = 'Menerbitkan…';
    try { await ghPublish(); toast('✓ Tersimpan & terbit. Situs berubah dalam ±1–3 menit.'); }
    catch (err) {
      const m = String(err.message || err), h = ghErrHelp(m);
      toast('Gagal menerbitkan. ' + (h || m));
      showTab('publish'); const say = ghLog(); say('✗ ' + m); if (h) say('  ' + h);
    } finally { btn.disabled = false; btn.textContent = label; }
  });

  /* =================== Start =================== */
  function start() {
    $('gate').hidden = true; $('app').hidden = false;
    draft = loadDraft();
    renderInfo();
    showTab(sessionStorage.getItem('piketTab') || 'info');
    updateDirty();
    $('saveText').textContent = localStorage.getItem(DRAFT_KEY) ? 'Draf dimuat dari perangkat ini' : 'Memakai data yang sedang tayang';
    refreshGhStatus();
    if (pairing) applyPairing(); else syncFromGitHub();
  }
  /* Ambil schedule.js terbaru langsung dari GitHub (tanpa cache), agar perangkat lain tidak menimpa data yang lebih baru. */
  async function syncFromGitHub() {
    if (!ghReady()) return;
    try {
      const r = await ghRequest(ghConf(), 'GET'); if (!r.ok) return;
      const j = await r.json();
      const bin = atob(String(j.content || '').replace(/\s/g, '')), bytes = Uint8Array.from(bin, ch => ch.charCodeAt(0));
      const txt = new TextDecoder().decode(bytes), remote = JSON.parse(txt.slice(txt.indexOf('{'), txt.lastIndexOf('}') + 1));
      if (LIVE && stable(remote) === stable(LIVE)) return;
      LIVE = remote;
      const local = localStorage.getItem(DRAFT_KEY);
      if (!local || stable(normalize(clone(remote))) === stable(draft)) {
        draft = normalize(clone(remote)); localStorage.removeItem(DRAFT_KEY);
        renderInfo(); showTab(sessionStorage.getItem('piketTab') || 'info'); updateDirty(); refreshGhStatus();
        $('saveText').textContent = 'Data terbaru dari GitHub';
        toast('Data terbaru dimuat dari GitHub.');
      } else {
        updateDirty(); refreshGhStatus();
        toast('Perhatian: data di GitHub sudah diperbarui sejak draf di perangkat ini dibuat. Periksa dulu, atau “Buang draf” di tab Terbitkan untuk memakai data terbaru.');
      }
    } catch (e) { /* abaikan: tetap pakai data lokal */ }
  }
  $('logoutBtn').addEventListener('click', () => { sessionStorage.removeItem('piketAdmin'); location.reload(); });
  window.addEventListener('storage', e => { if (e.key === DRAFT_KEY && e.newValue && draft) { try { draft = normalize(JSON.parse(e.newValue)); renderInfo(); renderEditor(); } catch (_) { } } });
  if (sessionStorage.getItem('piketAdmin') === '1') start(); else pinInput.focus();
})();
