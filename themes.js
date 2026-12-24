/* Tema acara & label. Dipakai halaman publik (index.html) dan admin (admin.html).
   Pilihan admin tersimpan di schedule.js:
     theme     : 'nataru' | 'idulfitri'
     eventDate : tanggal 1 Syawal (khusus Idul Fitri), mis. '2027-03-10'
     labels    : { umum: {...}, nataru: {...}, idulfitri: {...} } berisi teks yang diubah admin
   Isian yang diganti otomatis di dalam label: {unit} {tahun} {tahun2} {hijriah} */
window.PiketTheme = (() => {
  'use strict';
  const addDays = (iso, n) => new Date(Date.parse(iso + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);

  /* ---------- Tanggal Idul Fitri ---------- */
  // Tanggal resmi SKB 3 Menteri. Tahun lain diperkirakan dari kalender Hijriah dan bisa diubah di admin.
  const EID_OFFICIAL = ['2027-03-10'];
  const hijriFmt = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { timeZone: 'UTC', day: 'numeric', month: 'numeric', year: 'numeric' });
  const hijri = iso => { const o = {}; hijriFmt.formatToParts(new Date(iso + 'T00:00:00Z')).forEach(p => { o[p.type] = parseInt(p.value, 10); }); return o; };
  function eidAfter(startIso) {
    for (let i = 0; i < 400; i++) {
      const d = addDays(startIso, i), h = hijri(d);
      if (h.month === 10 && h.day === 1) return EID_OFFICIAL.find(o => Math.abs(Date.parse(o) - Date.parse(d)) <= 2 * 864e5) || d;
    }
    return addDays(startIso, 0);
  }

  /* ---------- Label ---------- */
  // [kunci, nama di admin, panjang?]
  const FIELDS = [
    ['Nama & sapaan acara', 'tema', [
      ['eventName', 'Nama acara (judul situs)'],
      ['heroEyebrow', 'Teks kecil di atas judul'],
      ['heroTitle1', 'Judul besar, baris 1'],
      ['heroTitle2', 'Judul besar, baris 2'],
      ['lead', 'Kalimat pembuka', 1],
      ['greeting', 'Ucapan (pita bawah & gambar)'],
      ['artTag1', 'Tanda di gambar, baris 1'],
      ['artTag2', 'Tanda di gambar, baris 2'],
      ['closingTitle', 'Judul penutup'],
      ['closingText', 'Kalimat penutup', 1],
      ['doneText', 'Pesan setelah periode selesai'],
      ['printTitle', 'Judul cetak PDF & Excel']
    ]],
    ['Bagian koordinator', 'umum', [
      ['dutyTitle', 'Judul panel koordinator'],
      ['standbyLabel', 'Label petugas standby']
    ]],
    ['Judul bagian halaman', 'umum', [
      ['nowEyebrow', 'Piket sekarang: teks kecil'],
      ['nowTitle', 'Piket sekarang: judul'],
      ['dayEyebrow', 'Jadwal harian: teks kecil'],
      ['dayTitle', 'Jadwal harian: judul'],
      ['daySub', 'Jadwal harian: keterangan', 1],
      ['areaLabel', 'Judul kolom area'],
      ['searchEyebrow', 'Cari petugas: teks kecil'],
      ['searchTitle', 'Cari petugas: judul'],
      ['searchSub', 'Cari petugas: keterangan', 1],
      ['closingEyebrow', 'Penutup: teks kecil']
    ]],
    ['Menu, tombol & identitas', 'umum', [
      ['navNow', 'Menu 1'],
      ['navDay', 'Menu 2'],
      ['navSearch', 'Menu 3'],
      ['ctaNow', 'Tombol utama'],
      ['ctaSearch', 'Tombol kedua'],
      ['team', 'Nama bidang'],
      ['motto', 'Moto di pita bawah'],
      ['place', 'Lokasi & zona waktu']
    ]]
  ];
  const COMMON = {
    dutyTitle: 'Koordinator & K3L', standbyLabel: 'Petugas standby',
    nowEyebrow: 'MONITOR PETUGAS', nowTitle: 'Giliran piket',
    dayEyebrow: 'SATU PERIODE, SEMUA AREA', dayTitle: 'Jadwal harian',
    daySub: 'Pilih tanggal untuk melihat seluruh area dan shift. Ketuk nama untuk melihat semua giliran petugas itu.',
    areaLabel: 'Area / tim',
    searchEyebrow: 'JADWAL PRIBADI', searchTitle: 'Cari & hubungi petugas',
    searchSub: 'Ketik nama petugas atau area untuk melihat semua gilirannya, lalu hubungi langsung lewat WhatsApp atau telepon.',
    closingEyebrow: 'SIAP MENJAGA',
    navNow: 'Piket sekarang', navDay: 'Jadwal harian', navSearch: 'Cari petugas',
    ctaNow: 'Lihat piket sekarang', ctaSearch: 'Cari jadwal saya',
    team: 'Pelayanan Teknik', motto: 'CEPAT · AMAN · ANDAL', place: 'Gunungsitoli · WIB (UTC+7)'
  };

  /* ---------- Hiasan Idul Fitri ---------- */
  const LANTERN = '<symbol id="t-lantern" viewBox="0 0 40 62"><path d="M20 0v7" stroke="#d9a93f" stroke-width="2"/><path d="M20 5 30 16H10Z" fill="#d9a93f"/><path d="M9 16h22l5 15-7 17H11L4 31Z" fill="#b9802a"/><path d="M12 19h6v26h-5L7.500 31Z" fill="#ffe08a"/><path d="M28 19h-6v26h5l5.500-14Z" fill="#ffc94f"/><path d="M11 48h18v4H11Z" fill="#d9a93f"/><path d="M20 52v9M16 52v5M24 52v5" stroke="#d9a93f" stroke-width="1.600" stroke-linecap="round"/></symbol>';
  const KETUPAT = (() => {
    let s = '';
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
      const x = 22 + (c - r) * 5, y = 8 + (c + r) * 5;
      s += `<path d="M${x} ${y}l5 5-5 5-5-5Z" fill="${(r + c) % 2 ? '#4f9d4c' : '#a5d873'}"/>`;
    }
    return `<symbol id="t-ketupat" viewBox="0 0 44 62"><path d="M22 8V0" stroke="#a5d873" stroke-width="2"/>${s}<path d="M22 8 42 28 22 48 2 28Z" fill="none" stroke="#2f7440" stroke-width="1.200"/><path d="M22 48c-1 6-6 7-8 13M22 48c1 6 6 7 8 13" fill="none" stroke="#a5d873" stroke-width="2.400" stroke-linecap="round"/></symbol>`;
  })();
  function skyline() {
    const pylon = x => `<path d="M${x - 24} 220 ${x - 6} 88h12l18 132M${x - 20} 190l32-42M${x + 20} 190l-32-42M${x - 13} 146l20-32M${x + 13} 146l-20-32M${x - 36} 106h72M${x - 27} 88h54M${x} 88V70"/>`;
    const poles = [60, 390, 1080, 1400];
    let wires = '', lamps = '';
    poles.slice(1).forEach((b, i) => {
      const a = poles[i];
      [[-36, 106], [36, 106], [27, 88]].forEach(([dx, y]) => { wires += `<path d="M${a + dx} ${y}Q${(a + b) / 2 + dx} ${y + 46} ${b + dx} ${y}"/>`; });
      const n = Math.round((b - a) / 55);
      for (let k = 1; k < n; k++) { const t = k / n; lamps += `<circle cx="${(a + (b - a) * t + 36).toFixed(1)}" cy="${(106 + 92 * t * (1 - t) + 3).toFixed(1)}" r="2.600" style="animation-delay:${-(k % 5) * .6}s"/>`; }
    });
    const homes = [[-10, 86, 172, 34], [110, 74, 180, 28], [200, 96, 166, 38], [440, 80, 178, 30], [540, 66, 186, 26], [880, 74, 182, 30], [966, 88, 170, 36], [1140, 92, 176, 34], [1246, 70, 184, 26], [1326, 94, 168, 38]];
    const roofs = homes.map(([x, w, y, h]) => `<path d="M${x} 220V${y}h-7l${w / 2 + 7}-${h} ${w / 2 + 7} ${h}h-7V220Z"/>`).join('');
    const win = homes.map(([x, w, y]) => `<path d="M${x + w * .22} ${y + 12}h10v12h-10ZM${x + w * .62} ${y + 12}h10v12h-10Z"/>`).join('');
    return `<svg class="skyline" viewBox="0 0 1440 220" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <path class="hill" d="M0 220V150Q190 96 420 140T860 118T1440 146V220Z"/>
      <g class="pylons">${poles.map(pylon).join('')}</g><g class="wires">${wires}</g><g class="lamps">${lamps}</g>
      <g class="town">${roofs}
        <path d="M650 220v-68h43c0-32 24-42 42-64 18 22 42 32 42 64h43v68Z"/>
        <path d="M652 154c0-14 9-18 16-27 7 9 16 13 16 27ZM786 154c0-14 9-18 16-27 7 9 16 13 16 27Z"/>
        <path d="M618 220V80l8-32 8 32v140ZM613 100h26v7h-26ZM836 220V80l8-32 8 32v140ZM831 100h26v7h-26Z"/>
        <path d="M733.500 90h3V72h-3Z"/><path class="tip" d="M738 58a8 8 0 1 0 3 12 7 7 0 0 1-3-12Z"/></g>
      <g class="windows">${win}<path d="M722 220v-26c0-9 9-11 13-18 4 7 13 9 13 18v26ZM672 196v-14c0-5 5-6 7-10 2 4 7 5 7 10v14ZM784 196v-14c0-5 5-6 7-10 2 4 7 5 7 10v14ZM623 128h6v12h-6ZM841 128h6v12h-6Z"/></g>
    </svg>`;
  }

  /* ---------- Daftar tema ---------- */
  const THEMES = {
    nataru: {
      name: 'Natal & Tahun Baru', desc: 'Lampu warna-warni, salju, ornamen, dan logo pohon Natal.',
      logo: 'assets/logo.svg', favicon: 'favicon.svg', themeColor: '#102e37', swatch: ['#102e37', '#24825a', '#f4c84b', '#d6453d', '#e9f0e6'],
      card: { from: '#174450', to: '#0c2830', accent: '#f4c84b', soft: '#b9d0bf', area: '#9fc3ab', ink: '#102e37' },
      labels: {
        eventName: 'Piket Siaga Nataru', heroEyebrow: 'SIAGA NATAL {tahun} & TAHUN BARU {tahun2}',
        heroTitle1: 'Jaga terang,', heroTitle2: 'siap melayani.',
        lead: 'Siapa yang berjaga sekarang, jadwal tiap hari, dan giliran setiap petugas Pelayanan Teknik {unit}, dalam satu halaman.',
        greeting: 'Selamat Natal {tahun} & Tahun Baru {tahun2}', artTag1: 'SIAGA BERSAMA', artTag2: 'NATARU {tahun}/{tahun2}',
        closingTitle: 'Selamat Natal {tahun} & Tahun Baru {tahun2}.',
        closingText: 'Terima kasih untuk seluruh petugas pelayanan teknik yang bersiaga, agar setiap rumah tetap terang saat berkumpul bersama keluarga.',
        doneText: 'Siaga Nataru telah selesai.', printTitle: 'Daftar Piket Siaga Nataru'
      },
      build(data) {
        const y = Number((data.dates.find(d => d.slice(5, 7) === '12') || data.dates[0]).slice(0, 4));
        return {
          vars: { tahun: y, tahun2: y + 1 }, mainDate: `${y}-12-25`, period: [`${y}-12-18`, `${y + 1}-01-08`],
          tags: iso => ({ '12-24': 'Malam Natal', '12-25': 'Natal', '12-31': 'Malam Tahun Baru', '01-01': 'Tahun Baru' }[iso.slice(5)] || ''),
          events: [
            { date: `${y}-12-25`, before: 1, after: 1, afterLabel: `Hari kedua Natal ${y}`, label: `Menuju Natal ${y}`, message: `Selamat Hari Natal ${y}!`, sub: 'Damai Natal untuk seluruh petugas yang bersiaga.' },
            { date: `${y + 1}-01-01`, label: `Menuju Tahun Baru ${y + 1}`, message: `Selamat Tahun Baru ${y + 1}!`, sub: 'Terima kasih telah menjaga terang di pergantian tahun.' }
          ]
        };
      }
    },
    idulfitri: {
      name: 'Idul Fitri', desc: 'Malam takbiran: bulan sabit, lentera, ketupat, dan kampung yang terang.',
      logo: 'assets/logo-idulfitri.svg', favicon: 'favicon-idulfitri.svg', themeColor: '#0a3a2e', swatch: ['#0a3a2e', '#12805c', '#f0c35a', '#c2572b', '#fbf6e8'],
      card: { from: '#0f5a45', to: '#06251e', accent: '#f0c35a', soft: '#bcd8c5', area: '#9fd0b4', ink: '#0a3a2e' },
      labels: {
        eventName: 'Piket Siaga Idul Fitri', heroEyebrow: 'SIAGA IDUL FITRI {hijriah} H / {tahun} M',
        heroTitle1: 'Jaga terang,', heroTitle2: 'sambut kemenangan.',
        lead: 'Siapa yang berjaga sekarang, jadwal tiap hari, dan giliran setiap petugas Pelayanan Teknik {unit}, dalam satu halaman.',
        greeting: 'Selamat Idul Fitri {hijriah} H · Mohon maaf lahir dan batin', artTag1: 'SIAGA BERSAMA', artTag2: 'LEBARAN {hijriah} H',
        closingTitle: 'Selamat Idul Fitri {hijriah} H.',
        closingText: 'Mohon maaf lahir dan batin. Terima kasih untuk seluruh petugas pelayanan teknik yang bersiaga, agar malam takbiran dan hari raya setiap keluarga tetap terang.',
        doneText: 'Siaga Idul Fitri telah selesai.', printTitle: 'Daftar Piket Siaga Idul Fitri'
      },
      build(data) {
        const from = addDays(data.dates[0], -10), own = data.eventDate;
        const d = own && /^\d{4}-\d\d-\d\d$/.test(own) && own >= from && own <= addDays(from, 400) ? own : eidAfter(from);
        const h = hijri(addDays(d, 3)).year, tag = { [addDays(d, -1)]: 'Malam Takbiran', [d]: 'Idul Fitri', [addDays(d, 1)]: 'Lebaran ke-2' };
        return {
          vars: { tahun: Number(d.slice(0, 4)), hijriah: h }, mainDate: d, period: [addDays(d, -7), addDays(d, 7)],
          tags: iso => tag[iso] || '',
          events: [{ date: d, before: 1, after: 1, afterLabel: `Hari kedua Idul Fitri ${h} H`, label: `Menuju Idul Fitri ${h} H`, message: `Selamat Idul Fitri ${h} H!`, sub: 'Mohon maaf lahir dan batin.' }]
        };
      },
      decor: {
        symbols: LANTERN + KETUPAT, skyline, sky: 'stars',
        ornaments: ['lantern', 'ketupat', 'ketupat', 'lantern'].map((n, i) => `<span class="orn o${i + 1}"><svg><use href="#t-${n}"/></svg></span>`).join(''),
        garland: { step: 58, wire: '#b98f3c', item: (i, x) => `<svg class="hang" style="left:${x}px;animation-delay:${(i % 4) * -.8}s"><use href="#t-${i % 2 ? 'lantern' : 'ketupat'}"/></svg>` }
      }
    }
  };

  const idOf = (data, forced) => THEMES[forced] ? forced : THEMES[data && data.theme] ? data.theme : 'nataru';
  function resolve(data, forced) {
    const id = idOf(data, forced), th = THEMES[id], ctx = th.build(data);
    const vars = { unit: data.unit || 'ULP Gunungsitoli', ...ctx.vars };
    const fill = s => String(s).replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m));
    const base = { ...COMMON, ...th.labels }, own = data.labels || {}, labels = {}, defaults = {};
    Object.keys(base).forEach(k => {
      const mine = (own[k in COMMON ? 'umum' : id] || {})[k];
      defaults[k] = fill(base[k]); labels[k] = mine ? fill(mine) : defaults[k];
    });
    // Teks dari admin disimpan dengan isian {tahun} dst., supaya ikut berubah pada acara berikutnya.
    const unfill = s => Object.entries(vars).reduce((t, [k, v]) => (String(v).length > 3 ? t.split(String(v)).join(`{${k}}`) : t), String(s));
    return { ...th, ...ctx, id, labels, defaults, unfill, festive: ctx.tags };
  }

  /* Data yang ditampilkan halaman publik: jadwal terbit, atau draf admin bila ?pratinjau=1 */
  function pick() {
    const params = new URLSearchParams(location.search); let data = window.PIKET_DATA, draft = false;
    if (params.has('pratinjau')) {
      try { const d = JSON.parse(localStorage.getItem('piketDraft') || 'null'); if (d && Array.isArray(d.dates) && d.dates.length) { data = d; draft = true; } } catch (e) { /* abaikan */ }
    }
    // Arsip periode lama: ?arsip=2026-12-18_2027-01-08
    const all = (data && data.archives) || [], arsip = all.find(a => a.id === params.get('arsip')) || null;
    if (arsip) data = { ...arsip, contacts: {}, archives: [] };
    return { data, draft, arsip, theme: params.get('tema') };
  }
  return { THEMES, FIELDS, COMMON, resolve, pick, idOf, addDays };
})();
