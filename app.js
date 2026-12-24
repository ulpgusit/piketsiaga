/* Piket Siaga · halaman publik. Tema & label ada di themes.js */
(() => {
  'use strict';
  const TZ = 'Asia/Jakarta';
  const DAY = 864e5;
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const params = new URLSearchParams(location.search);

  /* ---------- Data ---------- */
  const picked = window.PiketTheme.pick(), data = picked.data;
  if (picked.draft) $('previewBanner').hidden = false;
  const home = picked.draft ? 'index.html?pratinjau=1' : './';
  if (!data || !Array.isArray(data.dates) || !data.dates.length) {
    document.querySelector('main').innerHTML = '<div class="content" style="padding:80px 0"><h2>Data jadwal belum tersedia.</h2><p>Buka halaman admin untuk mengisi jadwal.</p></div>';
    return;
  }

  /* ---------- Tema & label ---------- */
  const T = window.PiketTheme.resolve(data, picked.theme), L = T.labels;
  const VER = (document.querySelector('[data-logo]').getAttribute('src').match(/\?.*/) || [''])[0];
  document.documentElement.dataset.theme = T.id;
  document.querySelectorAll('[data-lb]').forEach(el => { el.textContent = L[el.dataset.lb]; });
  document.querySelectorAll('[data-logo]').forEach(el => { el.src = T.logo + VER; });
  $('favicon').href = T.favicon + VER;
  document.querySelector('meta[name=theme-color]').content = T.themeColor;
  document.title = `${L.eventName} · ${data.unit || 'ULP Gunungsitoli'}`;
  if (T.decor) {
    document.querySelector('body > svg').insertAdjacentHTML('beforeend', T.decor.symbols);
    $('ornaments').innerHTML = T.decor.ornaments;
    $('snow').insertAdjacentHTML('afterend', T.decor.skyline());
  }

  // Waktu uji: ?waktu=2026-12-25T10:00 (untuk pengecekan tampilan)
  let offset = 0;
  if (params.get('waktu')) { const t = new Date(params.get('waktu') + (params.get('waktu').length <= 16 ? ':00+07:00' : '')); if (!isNaN(t)) offset = t - Date.now(); }
  const now = () => new Date(Date.now() + offset);

  const at = (iso, hhmm) => new Date(`${iso}T${hhmm || '00:00'}:00+07:00`);
  const isoOf = d => new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
  const fmtD = (iso, o) => new Intl.DateTimeFormat('id-ID', { timeZone: TZ, ...o }).format(at(iso, '12:00'));
  const fmtLong = iso => fmtD(iso, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const fmtMid = iso => fmtD(iso, { weekday: 'long', day: 'numeric', month: 'long' });
  const fmtShort = iso => fmtD(iso, { weekday: 'short', day: 'numeric', month: 'short' });
  const fmtClock = d => new Intl.DateTimeFormat('id-ID', { timeZone: TZ, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(d).replace(':', '.');
  const hm = s => String(s).replace(':', '.');
  const dur = ms => {
    const m = Math.max(0, Math.round(ms / 6e4)), d = Math.floor(m / 1440), h = Math.floor((m % 1440) / 60), mm = m % 60;
    return d ? `${d} hari ${h} jam` : h ? `${h} jam ${mm} menit` : `${mm} menit`;
  };

  const dates = data.dates;
  const shifts = data.shifts.map((s, i) => ({ ...s, index: i, key: s.name.toLowerCase(), display: `${hm(s.start)}–${hm(s.end)}` }));
  const areas = data.areas || [];
  const unit = data.unit || 'ULP Gunungsitoli';
  const techs = ['teknisi-ceria', 'teknisi-siaga', 'teknisi-ramah', 'teknisi-siap', 'teknisi-bangga', 'teknisi-tegas', 'teknisi-ramah2'].map(n => `assets/${n}.png`);

  const slots = [];
  dates.forEach((date, di) => shifts.forEach(sh => {
    const start = at(date, sh.start); let end = at(date, sh.end);
    if (end <= start) end = new Date(end.getTime() + DAY);
    slots.push({ date, di, shift: sh, start, end, idx: slots.length });
  }));
  const slotOf = (di, si) => slots[di * shifts.length + si];
  const periodStart = slots[0].start, periodEnd = slots[slots.length - 1].end;

  const nameAt = (area, shiftName, di) => ((area.shifts && area.shifts[shiftName]) || [])[di] || '';
  const entries = [];
  areas.forEach(area => shifts.forEach(sh => dates.forEach((date, di) => {
    const name = String(nameAt(area, sh.name, di)).trim();
    if (name) entries.push({ date, di, shift: sh, area: area.name, name, slot: slotOf(di, sh.index) });
  })));
  entries.sort((a, b) => a.slot.idx - b.slot.idx);
  const crewOf = slot => areas.map(a => ({ area: a.name, name: String(nameAt(a, slot.shift.name, slot.di)).trim() }));
  const coordsOf = di => (data.coordinators || []).filter(c => !c.days || c.days[di]);

  /* ---------- Kontak petugas (WhatsApp) ---------- */
  const norm = s => String(s).toLocaleLowerCase('id-ID').replace(/\s+/g, ' ').trim();
  const contacts = data.contacts || {};
  const contactIdx = new Map(Object.keys(contacts).map(k => [norm(k), k]));
  const contactOf = name => { const k = contactIdx.get(norm(name)); return k ? { name: k, ...contacts[k] } : null; };
  const firstName = n => String(n).split(' ')[0];
  function waUrl(name, slot, area) {
    const c = contactOf(name); if (!c || !c.phone) return '';
    let msg = `Halo ${firstName(name)}, saya menghubungi terkait ${L.eventName} ${unit}`;
    if (slot) msg += ` – shift ${slot.shift.name} ${fmtMid(slot.date)} (${slot.shift.display} WIB)${area ? ', ' + area : ''}`;
    return `https://wa.me/${c.phone}?text=${encodeURIComponent(msg + '.')}`;
  }
  const waBtn = (name, slot, area, cls) => {
    const url = name && waUrl(name, slot, area);
    return url ? `<a class="wa-btn ${cls || ''}" href="${esc(url)}" target="_blank" rel="noopener" title="WhatsApp ${esc(name)}" aria-label="Hubungi ${esc(name)} lewat WhatsApp"><svg><use href="#i-wa"/></svg></a>` : '';
  };
  const telOf = name => { const c = contactOf(name); return c && c.phone ? `+${c.phone}` : ''; };

  const festive = T.festive;

  /* ---------- Static text ---------- */
  const period = `${fmtD(dates[0], { day: 'numeric', month: 'long', year: 'numeric' })} – ${fmtD(dates[dates.length - 1], { day: 'numeric', month: 'long', year: 'numeric' })}`;
  $('periodText').textContent = period;
  $('footerPeriod').textContent = period;
  $('cardUnit').textContent = unit.toUpperCase();
  $('brandUnit').textContent = `${unit}${/UP3/i.test(data.org || '') ? ' · ' + (data.org.match(/UP3\s+\w+/i) || [''])[0] : ''}`;
  $('footerOrg').textContent = `${L.team} · ${unit}`;
  if (data.updated) $('footerUpdated').textContent = `Data diperbarui ${fmtD(data.updated, { day: 'numeric', month: 'short', year: 'numeric' })}`;
  const people = new Set(entries.map(e => e.name));
  $('stats').innerHTML = [[dates.length, 'hari'], [areas.length, 'area'], [people.size, 'petugas'], [entries.length, 'giliran']]
    .map(([n, l]) => `<div class="stat"><b>${n}</b><span>${l}</span></div>`).join('');

  /* ---------- Arsip periode ---------- */
  const spanOf = d => `${fmtD(d.dates[0], { day: 'numeric', month: 'short', year: 'numeric' })} – ${fmtD(d.dates[d.dates.length - 1], { day: 'numeric', month: 'short', year: 'numeric' })}`;
  if (picked.arsip) {
    $('archiveBanner').hidden = false;
    $('archiveBanner').innerHTML = `<b>Arsip: ${esc(L.eventName)}</b> (${esc(spanOf(data))}). Ini jadwal lama. <a href="${home}">Ke jadwal sekarang</a>`;
    document.querySelector('.wa-inline').closest('p').textContent = 'Jadwal yang tersimpan sebagai arsip. Tombol hubungi tidak ditampilkan.';
    $('hidePast').checked = false; $('hidePast').closest('label').hidden = true;
  } else {
    const olds = (data.archives || []).filter(a => a.dates[0] <= isoOf(now()));
    $('archiveBox').hidden = !olds.length;
    $('archiveList').innerHTML = olds.map(a => {
      const A = window.PiketTheme.resolve(a);
      return `<a href="index.html?${picked.draft ? 'pratinjau=1&amp;' : ''}arsip=${encodeURIComponent(a.id)}"><img src="${A.logo + VER}" alt="" width="34" height="34" /><span><b>${esc(A.labels.eventName)}</b><small>${esc(spanOf(a))}</small></span></a>`;
    }).join('');
  }

  /* ---------- Toast & clipboard ---------- */
  let toastTimer;
  function toast(msg) { const t = $('toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 2800); }
  async function copyText(text, okMsg) {
    try { await navigator.clipboard.writeText(text); }
    catch (e) { const ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.append(ta); ta.select(); try { document.execCommand('copy'); } catch (_) { } ta.remove(); }
    toast(okMsg || 'Teks disalin.');
  }

  /* ---------- Waktu sekarang & slot aktif ---------- */
  const findActive = n => slots.findIndex(s => n >= s.start && n < s.end);
  function baseSlotIndex(n) {
    const a = findActive(n); if (a >= 0) return a;
    if (n < periodStart) return 0;
    if (n >= periodEnd) return picked.arsip ? 0 : slots.length - 1;
    const up = slots.findIndex(s => s.start > n); return up >= 0 ? up : slots.length - 1;
  }
  let activeIdx = findActive(now());
  let viewed = baseSlotIndex(now());
  const todayIso = () => isoOf(now());

  /* ---------- Clock & countdown ---------- */
  function countdownState(n) {
    for (const ev of T.events) {
      const start = at(ev.date);
      // before/after: ucapan tampil sejak H-before sampai H+after
      const from = start.getTime() - (ev.before || 0) * DAY, dayEnd = start.getTime() + DAY, until = dayEnd + (ev.after || 0) * DAY;
      if (n < from) return { label: ev.label, target: start };
      if (n < until) return { label: n < start ? `${ev.label}: ${dur(start - n)} lagi` : n < dayEnd ? 'Hari ini' : ev.afterLabel, message: ev.message, sub: ev.sub };
    }
    if (n < periodEnd) return { label: 'Periode siaga berakhir dalam', target: periodEnd };
    return { label: 'Periode siaga', message: L.doneText, sub: 'Terima kasih atas dedikasi seluruh petugas.' };
  }
  let cdMode = '';
  function renderCountdown(n) {
    const st = countdownState(n);
    $('cdLabel').textContent = st.label;
    const body = $('cdBody');
    if (st.message) {
      if (cdMode !== st.message) { body.innerHTML = `<div class="cd-message">${esc(st.message)}<small>${esc(st.sub)}</small></div>`; cdMode = st.message; }
      return;
    }
    const s = Math.max(0, Math.floor((st.target - n) / 1000));
    const parts = [[Math.floor(s / 86400), 'hari'], [Math.floor(s % 86400 / 3600), 'jam'], [Math.floor(s % 3600 / 60), 'menit'], [s % 60, 'detik']];
    if (cdMode !== 'units') { body.innerHTML = parts.map(() => '<div class="cd-unit"><b></b><small></small></div>').join(''); cdMode = 'units'; }
    [...body.children].forEach((u, i) => { u.firstChild.textContent = String(parts[i][0]).padStart(2, '0'); u.lastChild.textContent = parts[i][1]; });
  }

  let lastMinute = -1;
  function tick() {
    const n = now();
    $('clockText').innerHTML = `<span class="clock-date">${fmtD(isoOf(n), { weekday: 'short', day: 'numeric', month: 'short' })} · </span>${fmtClock(n)} WIB`;
    renderCountdown(n);
    const minute = Math.floor(n / 6e4);
    if (minute !== lastMinute) {
      lastMinute = minute;
      const a = findActive(n);
      if (a !== activeIdx) {
        const followLive = viewed === activeIdx || activeIdx < 0;
        activeIdx = a;
        if (followLive) viewed = baseSlotIndex(n);
        buildShiftStrip(); renderDateStrip(); renderBoard(); renderSearch();
      }
      renderCards();
    }
  }

  /* ---------- Shift strip ---------- */
  function buildShiftStrip() {
    const activeShift = activeIdx >= 0 ? slots[activeIdx].shift.name : '';
    $('shiftStrip').innerHTML = shifts.map(s => `<div class="shift-chip${s.name === activeShift ? ' active' : ''}"><span class="dot ${s.key}"></span>${esc(s.name)}<b>${s.display}</b></div>`).join('');
  }

  /* ---------- Kartu giliran ---------- */
  const techFor = slot => techs[(slot.shift.index + slot.di * 2) % techs.length];
  function summary(slot) {
    const crew = crewOf(slot).filter(c => c.name);
    if (!crew.length) return 'Petugas belum diisi';
    const first = crew.slice(0, 2).map(c => c.name.split(' ')[0]).join(', ');
    return `${crew.length} area · ${first}${crew.length > 2 ? ` +${crew.length - 2} lainnya` : ''}`;
  }
  function renderNeighbor(prefix, slot) {
    const card = $(prefix + 'Card');
    card.classList.toggle('is-empty', !slot);
    card.setAttribute('aria-disabled', String(!slot));
    if (!slot) { $(prefix + 'Date').textContent = '—'; $(prefix + 'Shift').textContent = '—'; $(prefix + 'Summary').textContent = 'Tidak ada giliran lain'; $(prefix + 'Image').removeAttribute('src'); return; }
    $(prefix + 'Date').textContent = `${fmtShort(slot.date)} · ${slot.shift.display}`;
    $(prefix + 'Shift').textContent = slot.shift.name;
    $(prefix + 'Summary').textContent = summary(slot);
    $(prefix + 'Image').src = techFor(slots[(slot.idx + 3) % slots.length]);
  }
  function renderCards() {
    const n = now();
    const slot = slots[viewed], prev = slots[viewed - 1], next = slots[viewed + 1];
    const live = n >= slot.start && n < slot.end;
    $('todayLabel').textContent = fmtLong(todayIso());
    const wrap = $('currentStatusWrap');
    wrap.classList.toggle('upcoming', !live && slot.start > n);
    wrap.classList.toggle('past', !live && slot.end <= n);
    $('currentStatus').textContent = live ? 'SEDANG BERLANGSUNG' : slot.start > n ? 'AKAN DATANG' : 'SUDAH SELESAI';
    const tag = festive(slot.date);
    $('currentDate').textContent = fmtLong(slot.date) + (tag ? ` · ${tag}` : '');
    $('currentShift').textContent = slot.shift.name;
    $('currentTime').textContent = `${slot.shift.display} WIB`;
    const crew = crewOf(slot);
    const filled = crew.filter(c => c.name).length;
    $('crewCount').textContent = `${filled} dari ${crew.length} area berjaga`;
    const prog = $('shiftProgress');
    if (live) {
      prog.hidden = false;
      prog.querySelector('.progress-bar').hidden = false;
      $('progressFill').style.width = `${Math.min(100, (n - slot.start) / (slot.end - slot.start) * 100).toFixed(1)}%`;
      $('progressText').textContent = `Selesai pukul ${fmtClock(slot.end)} WIB · sisa ${dur(slot.end - n)}`;
    } else if (slot.start > n) {
      prog.hidden = false; prog.querySelector('.progress-bar').hidden = true;
      $('progressText').textContent = `Dimulai dalam ${dur(slot.start - n)}`;
    } else prog.hidden = true;

    const list = $('currentCrew');
    list.innerHTML = crew.length
      ? crew.map(c => `<div class="crew-row${c.name ? '' : ' empty'}"><b>${esc(c.area)}</b><span>${esc(c.name || 'Belum diisi')}</span>${waBtn(c.name, slot, c.area)}</div>`).join('')
      : '<div class="no-data">Belum ada area yang terdaftar.</div>';
    $('currentImage').src = techFor(slot);
    renderNeighbor('previous', prev);
    renderNeighbor('next', next);
    $('carouselCounter').textContent = `${viewed + 1} / ${slots.length}`;
    $('cardCounter').textContent = `GILIRAN ${viewed + 1} DARI ${slots.length}`;
    $('prevBtn').disabled = viewed <= 0;
    $('nextBtn').disabled = viewed >= slots.length - 1;
    $('returnCurrent').hidden = viewed === baseSlotIndex(n);

    const notice = $('periodNotice');
    if (n < periodStart) { notice.hidden = false; notice.textContent = `Periode siaga dimulai ${fmtLong(dates[0])} pukul ${hm(shifts[0].start)} WIB. Kartu menampilkan giliran pertama.`; }
    else if (n >= periodEnd) { notice.hidden = false; notice.textContent = 'Periode siaga ini telah berakhir. Jadwal lengkap tetap bisa dilihat di bawah.'; }
    else notice.hidden = true;

    // Koordinator
    $('dutyDate').textContent = fmtMid(slot.date);
    const cs = coordsOf(slot.di);
    $('dutyList').innerHTML = cs.length ? cs.map(c => `<div class="duty-item"><div><small>${esc(c.role || 'Koordinator')}</small><b>${esc(c.name)}</b></div>${waBtn(c.name, null, '', 'light')}</div>`).join('') : '<span class="muted">Belum ada koordinator yang diisi.</span>';
    const sb = (data.standby || '').split(',').map(s => s.trim()).filter(Boolean);
    $('standbyWrap').hidden = !sb.length;
    $('standbyList').innerHTML = sb.map(s => `<span class="chip">${esc(s)}</span>`).join('');
  }
  const moveView = d => { const v = Math.max(0, Math.min(slots.length - 1, viewed + d)); if (v !== viewed) { viewed = v; renderCards(); } };

  /* ---------- Teks WhatsApp ---------- */
  const header = () => `*${L.eventName.toUpperCase()}*\n${unit}`;
  function slotText(slot) {
    const lines = [header(), '', `*${fmtLong(slot.date)}*`, `Shift *${slot.shift.name}* (${slot.shift.display} WIB)`, ''];
    crewOf(slot).forEach(c => lines.push(`• ${c.area}: ${c.name || '-'}`));
    const cs = coordsOf(slot.di); if (cs.length) { lines.push(''); cs.forEach(c => lines.push(`${c.role}: ${c.name}`)); }
    if (data.standby) lines.push(`${L.standbyLabel}: ${data.standby}`);
    return lines.join('\n');
  }
  function dayText(di) {
    const date = dates[di];
    const lines = [header(), '', `*${fmtLong(date)}*${festive(date) ? ' – ' + festive(date) : ''}`];
    shifts.forEach(sh => {
      lines.push('', `*${sh.name}* (${sh.display} WIB)`);
      areas.forEach(a => lines.push(`• ${a.name}: ${String(nameAt(a, sh.name, di)).trim() || '-'}`));
    });
    const cs = coordsOf(di); if (cs.length) { lines.push(''); cs.forEach(c => lines.push(`${c.role}: ${c.name}`)); }
    if (data.standby) lines.push(`${L.standbyLabel}: ${data.standby}`);
    return lines.join('\n');
  }

  /* ---------- Kartu PNG untuk dibagikan ---------- */
  const loadImg = src => new Promise(res => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });
  async function drawCard(slot, withImages) {
    const W = 1080, H = 1350, c = document.createElement('canvas'); c.width = W; c.height = H;
    const x = c.getContext('2d');
    const bg = x.createLinearGradient(0, 0, W * .4, H); const K = T.card; bg.addColorStop(0, K.from); bg.addColorStop(1, K.to);
    x.fillStyle = bg; x.fillRect(0, 0, W, H);
    x.fillStyle = '#ffffff10'; for (let i = 0; i < 70; i++) { x.beginPath(); x.arc((i * 137) % W, (i * 89) % 520, (i % 3) + 1.5, 0, 7); x.fill(); }
    x.fillStyle = K.accent; x.fillRect(0, 0, W, 10);
    const F = (w, s) => `${w} ${s}px Manrope, "DM Sans", Arial, sans-serif`;
    if (withImages) {
      const [logo, tech] = await Promise.all([loadImg(T.logo), loadImg(techFor(slot))]);
      if (tech) { x.globalAlpha = .22; const h = 560, w = h * tech.width / tech.height; x.drawImage(tech, W - w - 30, 40, w, h); x.globalAlpha = 1; }
      if (logo) x.drawImage(logo, 64, 60, 88, 88);
    }
    const fit = (text, w, size, maxW) => { let s = size; do { x.font = F(w, s); s -= 1; } while (x.measureText(text).width > maxW && s > 14); };
    x.fillStyle = '#ffffff'; fit(L.eventName.toUpperCase(), 800, 38, W - 234); x.fillText(L.eventName.toUpperCase(), 170, 100);
    x.fillStyle = K.soft; x.font = F(600, 27); x.fillText(`${L.team} · ${unit}`, 170, 140);
    const n = now(), live = n >= slot.start && n < slot.end;
    x.fillStyle = live ? '#71cf8c' : K.accent; x.font = F(800, 24); x.fillText(live ? '● SEDANG BERLANGSUNG' : '● JADWAL GILIRAN', 64, 230);
    x.fillStyle = '#e6efe8'; x.font = F(700, 40); x.fillText(fmtLong(slot.date), 64, 292);
    x.fillStyle = K.accent; x.font = F(800, 120); x.fillText(slot.shift.name, 58, 410);
    x.fillStyle = '#d8e3d9'; x.font = F(700, 36); x.fillText(`${slot.shift.display} WIB`, 64, 468);
    let y = 540; x.strokeStyle = '#ffffff30'; x.lineWidth = 2; x.beginPath(); x.moveTo(64, y); x.lineTo(W - 64, y); x.stroke();
    const crew = crewOf(slot), rowH = Math.min(62, Math.floor(560 / Math.max(1, crew.length)));
    crew.forEach((r, i) => {
      const ry = y + 44 + i * rowH;
      x.fillStyle = K.area; fit(r.area.toUpperCase(), 700, 23, 400); x.fillText(r.area.toUpperCase(), 64, ry);
      x.fillStyle = '#ffffff'; fit(r.name || '—', 700, 32, W - 64 - 490); x.fillText(r.name || '—', 490, ry);
      x.strokeStyle = '#ffffff14'; x.beginPath(); x.moveTo(64, ry + 20); x.lineTo(W - 64, ry + 20); x.stroke();
    });
    y = y + 44 + crew.length * rowH + 10;
    const cs = coordsOf(slot.di);
    x.font = F(600, 24); x.fillStyle = K.soft;
    cs.slice(0, 3).forEach((cc, i) => x.fillText(`${cc.role}: ${cc.name}`, 64, y + i * 34));
    x.fillStyle = K.accent; x.fillRect(0, H - 92, W, 92);
    x.fillStyle = K.ink; fit(`✦ ${L.greeting} ✦`, 800, 30, W - 128); x.fillText(`✦ ${L.greeting} ✦`, 64, H - 34);
    return new Promise((res, rej) => { try { c.toBlob(b => b ? res(b) : rej(new Error('blob')), 'image/png'); } catch (e) { rej(e); } });
  }
  async function shareSlot(slot) {
    toast('Menyiapkan gambar…');
    try { await document.fonts?.ready; } catch (e) { }
    let blob;
    try { blob = await drawCard(slot, true); } catch (e) { try { blob = await drawCard(slot, false); } catch (_) { toast('Gambar gagal dibuat.'); return; } }
    const filename = `piket-${slot.date}-${slot.shift.key}.png`;
    const file = new File([blob], filename, { type: 'image/png' });
    try {
      if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: L.eventName, text: `Piket ${slot.shift.name} · ${fmtLong(slot.date)}` }); return; }
    } catch (e) { if (e.name === 'AbortError') return; }
    const url = URL.createObjectURL(blob), a = document.createElement('a'); a.href = url; a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1500);
    toast('Gambar kartu diunduh, siap dibagikan.');
  }

  /* ---------- Jadwal harian ---------- */
  const clampDi = di => Math.max(0, Math.min(dates.length - 1, di));
  function defaultDi() { const t = todayIso(); const i = dates.indexOf(t); return i >= 0 ? i : t < dates[0] || picked.arsip ? 0 : dates.length - 1; }
  let selDi = defaultDi();
  function renderDateStrip() {
    const t = todayIso();
    $('dateStrip').innerHTML = dates.map((d, i) => {
      const f = festive(d), isToday = d === t;
      const cls = ['date-btn', i === selDi ? 'active' : '', isToday ? 'today' : '', f ? 'festive' : '', d < t ? 'past' : ''].join(' ');
      const tagText = isToday ? 'Hari ini' : f;
      return `<button type="button" role="tab" aria-selected="${i === selDi}" class="${cls}" data-di="${i}" title="${esc(fmtLong(d) + (f ? ' · ' + f : ''))}">${tagText ? `<span class="tag">${esc(tagText)}</span>` : ''}<span class="dw">${fmtD(d, { weekday: 'short' })}</span><span class="dd">${fmtD(d, { day: 'numeric' })}</span><span class="dm">${fmtD(d, { month: 'short' })}</span></button>`;
    }).join('');
    centerStrip();
  }
  function centerStrip(smooth) {
    const strip = $('dateStrip'), btn = strip.querySelector('.active');
    if (!btn) return;
    strip.scrollTo({ left: btn.offsetLeft - strip.clientWidth / 2 + btn.offsetWidth / 2, behavior: smooth ? 'smooth' : 'auto' });
  }
  function renderBoard() {
    const date = dates[selDi], n = now(), f = festive(date);
    $('dayTitle').textContent = fmtLong(date);
    const filled = areas.reduce((s, a) => s + shifts.filter(sh => String(nameAt(a, sh.name, selDi)).trim()).length, 0);
    $('daySub').innerHTML = `${f ? `<span class="festive-note">✦ ${esc(f)}</span> · ` : ''}${areas.length} area · ${filled} giliran terisi${date === todayIso() ? ' · <b>hari ini</b>' : ''}`;
    $('dayToday').hidden = selDi === defaultDi();
    const liveSi = shifts.findIndex(sh => { const s = slotOf(selDi, sh.index); return n >= s.start && n < s.end; });
    $('boardHead').innerHTML = `<tr><th>${esc(L.areaLabel)}</th>${shifts.map((sh, i) => `<th class="${i === liveSi ? 'now' : ''}"><span class="dot ${sh.key}"></span>${esc(sh.name)}${i === liveSi ? '<span class="now-badge">SEKARANG</span>' : ''}<span class="th-time">${sh.display} WIB</span></th>`).join('')}</tr>`;
    $('boardBody').innerHTML = areas.map(a => `<tr><td class="area-cell">${esc(a.name)}</td>${shifts.map((sh, i) => {
      const nm = String(nameAt(a, sh.name, selDi)).trim();
      return `<td class="${i === liveSi ? 'now' : ''}" data-label="${esc(sh.name)}" data-shift="${sh.key}">${nm ? `<span class="name-wrap"><button type="button" class="name-btn" data-name="${esc(nm)}">${esc(nm)}</button>${waBtn(nm, slotOf(selDi, sh.index), a.name, 'light sm')}</span>` : '<span class="name-empty">—</span>'}</td>`;
    }).join('')}</tr>`).join('') || `<tr><td colspan="${shifts.length + 1}">Belum ada area.</td></tr>`;
    const cs = coordsOf(selDi);
    const parts = cs.map(c => `<span>${esc(c.role)}: <b>${esc(c.name)}</b></span>`);
    if (data.standby) parts.push(`<span>${esc(L.standbyLabel)}: <b>${esc(data.standby)}</b></span>`);
    $('dayFoot').innerHTML = parts.join('<span class="sep"></span>');
    $('dayFoot').hidden = !parts.length;
  }
  function selectDay(di, smooth) { selDi = clampDi(di); renderDateStrip(); centerStrip(smooth); renderBoard(); }

  /* ---------- Cetak ---------- */
  function buildPrint(mode) {
    const list = mode === 'day' ? [selDi] : dates.map((_, i) => i);
    const days = list.map(di => {
      const d = dates[di], f = festive(d), cs = coordsOf(di);
      return `<section class="pa-day"><h2>${esc(fmtLong(d))}${f ? `<small>${esc(f)}</small>` : ''}</h2>
      <table><thead><tr><th>${esc(L.areaLabel)}</th>${shifts.map(s => `<th>${esc(s.name)} (${s.display})</th>`).join('')}</tr></thead>
      <tbody>${areas.map(a => `<tr><td>${esc(a.name)}</td>${shifts.map(s => `<td>${esc(String(nameAt(a, s.name, di)).trim() || '—')}</td>`).join('')}</tr>`).join('')}</tbody></table>
      ${cs.length || data.standby ? `<div class="pa-coord">${cs.map(c => `${esc(c.role)}: <b>${esc(c.name)}</b>`).join(' · ')}${data.standby ? ` · ${esc(L.standbyLabel)}: ${esc(data.standby)}` : ''}</div>` : ''}</section>`;
    }).join('');
    const sig = (data.signatories || []).filter(s => s.name);
    $('printArea').innerHTML = `<div class="pa-head"><img src="${T.logo}" alt="" /><div><h1>${esc(L.printTitle)}</h1><p>${esc(data.org || '')} · ${esc(unit)} · ${esc(period)}</p></div></div>${days}
      ${mode === 'all' && sig.length ? `<div class="pa-sign">${sig.map(s => `<div><span>${esc(s.label)}<br>${esc(s.role)}</span><b>${esc(s.name)}</b></div>`).join('')}</div>` : ''}`;
  }
  function doPrint(mode) { buildPrint(mode); $('printPop').hidden = true; $('printBtn').setAttribute('aria-expanded', 'false'); setTimeout(() => window.print(), 60); }

  /* ---------- Cari petugas ---------- */
  const nameCount = new Map();
  entries.forEach(e => nameCount.set(e.name, (nameCount.get(e.name) || 0) + 1));
  const allNames = [...nameCount.keys()].sort((a, b) => a.localeCompare(b, 'id'));
  $('nameList').innerHTML = allNames.map(n => `<option value="${esc(n)}"></option>`).join('') + areas.map(a => `<option value="${esc(a.name)}">Area</option>`).join('');
  let shiftFilter = 'all';
  $('shiftSeg').innerHTML = ['all', ...shifts.map(s => s.name)].map(s => `<button type="button" data-shift="${esc(s)}" class="${s === 'all' ? 'active' : ''}">${s === 'all' ? 'Semua' : esc(s)}</button>`).join('');

  function renderSearch() {
    const q = norm($('searchInput').value), hidePast = $('hidePast').checked, n = now();
    const out = $('searchResult');
    if (!q) {
      out.innerHTML = `<div class="directory"><h4>Daftar petugas (${allNames.length})</h4><div class="chips">${allNames.map(nm => `<button type="button" class="chip" data-name="${esc(nm)}">${esc(nm)} <small>${nameCount.get(nm)}×</small></button>`).join('')}</div></div>`;
      return;
    }
    const person = allNames.find(nm => norm(nm) === q);
    let rows = entries.filter(e => person ? e.name === person : (norm(e.name).includes(q) || norm(e.area).includes(q)));
    const totalAll = rows.length;
    if (shiftFilter !== 'all') rows = rows.filter(e => e.shift.name === shiftFilter);
    const visible = hidePast ? rows.filter(e => e.slot.end > n) : rows;
    let html = '';
    if (person) {
      const nextE = entries.find(e => e.name === person && e.slot.end > n);
      const liveE = nextE && n >= nextE.slot.start;
      const initials = person.split(' ').filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase();
      const areasOf = new Set(entries.filter(e => e.name === person).map(e => e.area));
      const ct = contactOf(person), wa = waUrl(person, nextE && nextE.slot, nextE && nextE.area), tel = telOf(person);
      const contactHtml = `<div class="contact-actions">${wa ? `<a class="btn-wa" href="${esc(wa)}" target="_blank" rel="noopener"><svg><use href="#i-wa"/></svg>WhatsApp</a><a class="btn-call" href="tel:${esc(tel)}"><svg><use href="#i-phone"/></svg>Telepon</a><span class="phone-text">${esc(tel.replace(/^\+62/, '0'))}</span>` : '<span class="phone-text muted">Nomor HP belum tersedia</span>'}</div>`;
      html += `<div class="person-card"><div class="avatar">${esc(initials)}</div><div><h3>${esc(person)}</h3><p>${ct && ct.unit ? esc(ct.unit) + ' · ' : ''}${totalAll} giliran · ${areasOf.size} area: ${esc([...areasOf].join(', '))}</p>${contactHtml}</div>
        <div class="next-duty">${nextE ? `<small>${liveE ? 'Sedang bertugas' : 'Giliran berikutnya'}</small><b>${esc(fmtMid(nextE.date))}</b><span>${esc(nextE.shift.name)} ${nextE.shift.display} · ${esc(nextE.area)}</span><br><span style="color:#c4d4cb">${liveE ? 'selesai dalam ' + dur(nextE.slot.end - n) : 'dalam ' + dur(nextE.slot.start - n)}</span>` : '<small>Giliran berikutnya</small><b>Tidak ada lagi</b><span>Semua giliran sudah selesai</span>'}</div></div>`;
    } else {
      const matched = allNames.filter(nm => norm(nm).includes(q));
      if (matched.length) html += `<div class="directory" style="margin-bottom:16px"><h4>Petugas yang cocok</h4><div class="chips">${matched.map(nm => `<button type="button" class="chip" data-name="${esc(nm)}">${esc(nm)} <small>${nameCount.get(nm)}×</small></button>`).join('')}</div></div>`;
    }
    if (!visible.length) {
      html += `<div class="empty-state"><b>${totalAll ? 'Tidak ada giliran yang tersisa' : 'Tidak ditemukan'}</b>${totalAll ? 'Semua giliran untuk pencarian ini sudah lewat. Hilangkan centang “Sembunyikan yang sudah lewat” untuk melihatnya.' : 'Periksa ejaan nama atau coba ketik sebagian nama saja.'}</div>`;
    } else {
      const groups = new Map();
      visible.forEach(e => { if (!groups.has(e.date)) groups.set(e.date, []); groups.get(e.date).push(e); });
      html += `<div class="result-list">${[...groups].map(([d, list]) => {
        const f = festive(d), past = list.every(e => e.slot.end <= n);
        return `<div class="result-group${past ? ' past' : ''}"><div class="result-date"><b>${esc(fmtD(d, { weekday: 'long' }))}</b><small>${esc(fmtD(d, { day: 'numeric', month: 'long', year: 'numeric' }))}${f ? ` · <span class="festive-note">${esc(f)}</span>` : ''}</small></div><div class="result-items">${list.map(e => {
          const isNow = n >= e.slot.start && n < e.slot.end;
          return `<div class="result-item${isNow ? ' is-now' : ''}"><span class="shift-badge ${e.shift.key}">${esc(e.shift.name)} <small>${e.shift.display}</small></span>${person ? '' : `<button type="button" class="name-btn who" data-name="${esc(e.name)}">${esc(e.name)}</button>`}<span class="where">${esc(e.area)}</span>${isNow ? '<span class="now-badge" style="background:var(--yellow);font-size:12px;font-weight:800;padding:3px 8px;border-radius:99px">SEKARANG</span>' : ''}</div>`;
        }).join('')}</div></div>`;
      }).join('')}</div>`;
    }
    out.innerHTML = html;
  }
  function searchFor(name) {
    $('searchInput').value = name; renderSearch();
    document.getElementById('cari').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  /* ---------- Rangkaian hiasan & langit (salju / bintang) ---------- */
  function buildLights() {
    const G = T.decor && T.decor.garland, box = $('lights'), w = box.clientWidth || window.innerWidth, step = G ? G.step : 44, count = Math.ceil(w / step) + 1;
    let path = 'M0 2';
    for (let i = 0; i < count; i++) path += ` Q${i * step + step / 2} 11 ${(i + 1) * step} 2`;
    box.innerHTML = `<svg class="wire" viewBox="0 0 ${w} 12" preserveAspectRatio="none"><path d="${path}" fill="none" stroke="${G ? G.wire : '#33494c'}" stroke-width="1.2"/></svg>` +
      Array.from({ length: count }, (_, i) => G ? G.item(i, i * step + step / 2) : `<span class="bulb c${i % 4}" style="left:${i * step + step / 2 - 4}px;animation-delay:${(i % 5) * -.5}s"></span>`).join('');
  }
  function startSnow() {
    const cv = $('snow'), hero = cv.parentElement;
    const stars = !!T.decor && T.decor.sky === 'stars', still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (still && !stars) return;
    const ctx = cv.getContext('2d');
    let flakes = [], W = 0, H = 0, running = true, raf;
    const resize = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      W = hero.clientWidth; H = hero.clientHeight; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const target = Math.min(90, Math.round(W * H / 11000));
      flakes = Array.from({ length: target }, () => ({ x: Math.random() * W, y: Math.random() * H, r: Math.random() * 2.4 + .8, vy: Math.random() * .5 + .25, ph: Math.random() * 6.28, a: Math.random() * .5 + .45 }));
    };
    const step = () => {
      ctx.clearRect(0, 0, W, H);
      for (const f of flakes) {
        f.ph += .012;
        if (stars) {
          ctx.beginPath(); ctx.arc(f.x, f.y * .72, f.r * .62, 0, 6.283);
          ctx.fillStyle = `rgba(${f.a > .75 ? '255,221,138' : '255,255,255'},${(f.a * (.55 + .45 * Math.sin(f.ph * 2))).toFixed(2)})`; ctx.fill();
          continue;
        }
        f.y += f.vy; f.x += Math.sin(f.ph) * .35;
        if (f.y > H + 4) { f.y = -4; f.x = Math.random() * W; }
        ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 6.283); ctx.fillStyle = `rgba(255,255,255,${f.a})`; ctx.fill();
      }
      if (running && !still) raf = requestAnimationFrame(step);
    };
    resize(); step();
    window.addEventListener('resize', () => { resize(); if (still) step(); });
    if (still) return;
    new IntersectionObserver(([en]) => { const vis = en.isIntersecting && !document.hidden; if (vis && !running) { running = true; step(); } else if (!vis) { running = false; cancelAnimationFrame(raf); } }).observe(hero);
  }

  /* ---------- Navigasi aktif ---------- */
  function scrollSpy() {
    const ids = ['atas', 'sekarang', 'jadwal', 'cari'];
    const links = document.querySelectorAll('[data-nav]');
    const set = id => links.forEach(a => a.classList.toggle('active', a.dataset.nav === id));
    const onScroll = () => {
      const y = window.scrollY + window.innerHeight * .35;
      let cur = 'atas';
      ids.slice(1).forEach(id => { const el = document.getElementById(id); if (el && el.offsetTop <= y) cur = id; });
      if (window.innerHeight + window.scrollY >= document.body.scrollHeight - 4) cur = 'cari';
      set(cur);
      document.body.classList.toggle('past-hero', window.scrollY > document.querySelector('.hero').offsetHeight - 60);
    };
    window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
  }

  /* ---------- Events ---------- */
  $('prevBtn').addEventListener('click', () => moveView(-1));
  $('nextBtn').addEventListener('click', () => moveView(1));
  $('returnCurrent').addEventListener('click', () => { viewed = baseSlotIndex(now()); renderCards(); });
  [['previousCard', -1], ['nextCard', 1]].forEach(([id, d]) => {
    const card = $(id);
    card.addEventListener('click', () => { if (!card.classList.contains('is-empty')) moveView(d); });
    card.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && !card.classList.contains('is-empty')) { e.preventDefault(); moveView(d); } });
  });
  $('carousel').addEventListener('keydown', e => { if (e.key === 'ArrowLeft') moveView(-1); if (e.key === 'ArrowRight') moveView(1); });
  let touchX = 0, touchY = 0;
  $('carousel').addEventListener('touchstart', e => { touchX = e.changedTouches[0].clientX; touchY = e.changedTouches[0].clientY; }, { passive: true });
  $('carousel').addEventListener('touchend', e => { const dx = e.changedTouches[0].clientX - touchX, dy = e.changedTouches[0].clientY - touchY; if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) moveView(dx < 0 ? 1 : -1); }, { passive: true });
  $('copyCurrent').addEventListener('click', () => copyText(slotText(slots[viewed]), 'Daftar petugas disalin. Tempel di WhatsApp.'));
  $('shareCurrent').addEventListener('click', () => shareSlot(slots[viewed]));

  $('dateStrip').addEventListener('click', e => { const b = e.target.closest('.date-btn'); if (b) selectDay(Number(b.dataset.di), true); });
  $('stripPrev').addEventListener('click', () => $('dateStrip').scrollBy({ left: -$('dateStrip').clientWidth * .8, behavior: 'smooth' }));
  $('stripNext').addEventListener('click', () => $('dateStrip').scrollBy({ left: $('dateStrip').clientWidth * .8, behavior: 'smooth' }));
  $('dayToday').addEventListener('click', () => selectDay(defaultDi(), true));
  $('dayCopy').addEventListener('click', () => copyText(dayText(selDi), 'Jadwal tanggal ini disalin. Tempel di WhatsApp.'));
  $('printBtn').addEventListener('click', e => { e.stopPropagation(); const p = $('printPop'); p.hidden = !p.hidden; $('printBtn').setAttribute('aria-expanded', String(!p.hidden)); });
  $('printPop').addEventListener('click', e => { const b = e.target.closest('[data-print]'); if (b) doPrint(b.dataset.print); });
  document.addEventListener('click', e => { if (!e.target.closest('.print-menu')) { $('printPop').hidden = true; $('printBtn').setAttribute('aria-expanded', 'false'); } });
  document.addEventListener('click', e => { const b = e.target.closest('[data-name]'); if (b) searchFor(b.dataset.name); });

  $('searchInput').addEventListener('input', renderSearch);
  $('hidePast').addEventListener('change', renderSearch);
  $('shiftSeg').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    shiftFilter = b.dataset.shift;
    $('shiftSeg').querySelectorAll('button').forEach(x => x.classList.toggle('active', x === b));
    renderSearch();
  });
  window.addEventListener('beforeprint', () => { if (!$('printArea').innerHTML) buildPrint('all'); });
  let rz; window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { buildLights(); centerStrip(); }, 150); });

  /* ---------- Init ---------- */
  if (params.get('nama')) $('searchInput').value = params.get('nama');
  buildShiftStrip(); renderDateStrip(); renderBoard(); renderSearch(); buildLights(); scrollSpy(); startSnow();
  tick(); setInterval(tick, 1000);
  // Konten dibangun setelah halaman dimuat, jadi lompat ulang ke #anchor bila ada.
  if (location.hash.length > 1) { const t = document.getElementById(decodeURIComponent(location.hash.slice(1))); if (t) requestAnimationFrame(() => t.scrollIntoView()); }
})();
