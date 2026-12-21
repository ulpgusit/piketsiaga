/* Pembaca Excel (.xlsx) tanpa pustaka luar + pengurai format "Daftar Piket Siaga".
   Dipakai oleh admin.html. Mengandalkan DecompressionStream (Chrome/Edge/Firefox/Safari modern). */
(() => {
  'use strict';
  const MONTHS = { januari: 1, februari: 2, maret: 3, april: 4, mei: 5, juni: 6, juli: 7, agustus: 8, september: 9, oktober: 10, november: 11, desember: 12, jan: 1, feb: 2, mar: 3, apr: 4, jun: 6, jul: 7, agu: 8, agt: 8, aug: 8, sep: 9, okt: 10, oct: 10, nov: 11, des: 12, dec: 12 };
  const KEEP_UPPER = new Set(['LBS', 'GH', 'K3L', 'ULP', 'UP3', 'PLN', 'REC', 'GI', 'GD', 'SUTM', 'TL', 'II', 'III', 'IV']);

  /* ---------- ZIP ---------- */
  async function unzip(buf) {
    const dv = new DataView(buf);
    let eocd = -1;
    for (let i = buf.byteLength - 22; i >= Math.max(0, buf.byteLength - 65557); i--) if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
    if (eocd < 0) throw new Error('Berkas bukan .xlsx yang valid (struktur ZIP tidak ditemukan).');
    const count = dv.getUint16(eocd + 10, true); let p = dv.getUint32(eocd + 16, true);
    const files = {}, dec = new TextDecoder();
    for (let k = 0; k < count; k++) {
      if (dv.getUint32(p, true) !== 0x02014b50) break;
      const method = dv.getUint16(p + 10, true), csize = dv.getUint32(p + 20, true);
      const nl = dv.getUint16(p + 28, true), el = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true), off = dv.getUint32(p + 42, true);
      files[dec.decode(new Uint8Array(buf, p + 46, nl))] = { method, csize, off };
      p += 46 + nl + el + cl;
    }
    async function read(name) {
      const key = Object.keys(files).find(n => n.toLowerCase() === name.toLowerCase());
      if (!key) return null;
      const f = files[key];
      const start = f.off + 30 + dv.getUint16(f.off + 26, true) + dv.getUint16(f.off + 28, true);
      const raw = new Uint8Array(buf, start, f.csize);
      if (f.method === 0) return dec.decode(raw);
      if (typeof DecompressionStream === 'undefined') throw new Error('Peramban ini belum mendukung pembacaan Excel. Gunakan Chrome/Edge versi terbaru.');
      const out = await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer();
      return dec.decode(out);
    }
    return { read };
  }

  const xml = s => new DOMParser().parseFromString(s, 'application/xml');
  const tags = (node, name) => [...node.getElementsByTagNameNS('*', name)];
  const colNum = ref => { let n = 0; for (const ch of ref.replace(/\d+/g, '').toUpperCase()) n = n * 26 + ch.charCodeAt(0) - 64; return n; };

  /* ---------- Sheet → grid ---------- */
  async function readGrid(file) { return (await readGrids(file, 1))[0].grid; }
  async function readGrids(file, max = 99) {
    const zip = await unzip(await file.arrayBuffer());
    const wb = await zip.read('xl/workbook.xml');
    if (!wb) throw new Error('Isi workbook tidak ditemukan. Pastikan berkas disimpan sebagai .xlsx.');
    const sheets = tags(xml(wb), 'sheet').slice(0, max);
    const relsXml = await zip.read('xl/_rels/workbook.xml.rels');
    const rels = relsXml ? tags(xml(relsXml), 'Relationship') : [];
    const strings = [];
    const ss = await zip.read('xl/sharedStrings.xml');
    if (ss) tags(xml(ss), 'si').forEach(si => strings.push(tags(si, 't').filter(t => t.parentNode.localName !== 'rPh').map(t => t.textContent).join('')));
    const out = [];
    for (let i = 0; i < Math.max(1, sheets.length); i++) {
      const sh = sheets[i];
      const rid = sh && (sh.getAttribute('r:id') || sh.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id'));
      let path = `xl/worksheets/sheet${i + 1}.xml`;
      const rel = rels.find(r => r.getAttribute('Id') === rid);
      if (rel) { const t = rel.getAttribute('Target'); path = t.startsWith('/') ? t.slice(1) : 'xl/' + t.replace(/^\.\//, ''); }
      const sheetXml = await zip.read(path);
      if (!sheetXml) { if (i === 0) throw new Error('Lembar kerja pertama tidak dapat dibaca.'); continue; }
      out.push({ name: sh ? sh.getAttribute('name') : 'Sheet1', grid: gridOf(sheetXml, strings) });
    }
    return out;
  }
  function gridOf(sheetXml, strings) {
    const grid = new Map();
    tags(xml(sheetXml), 'c').forEach(c => {
      const ref = c.getAttribute('r'); if (!ref) return;
      const t = c.getAttribute('t'), v = tags(c, 'v')[0];
      let val = null;
      if (t === 's') val = v ? strings[Number(v.textContent)] : null;
      else if (t === 'inlineStr') val = tags(c, 't').map(x => x.textContent).join('');
      else if (v) val = t === 'str' || t === 'b' || t === 'e' ? v.textContent : (isNaN(Number(v.textContent)) ? v.textContent : Number(v.textContent));
      if (val === null || val === '') return;
      const r = Number(ref.replace(/[A-Z]+/i, '')), col = colNum(ref);
      if (!grid.has(r)) grid.set(r, new Map());
      grid.get(r).set(col, val);
    });
    return grid;
  }

  /* ---------- Helpers ---------- */
  const clean = s => String(s ?? '').replace(/\s+/g, ' ').trim();
  function titleCase(s) {
    return clean(s).split(/([ /\-(),.])/).map(w => {
      if (!w || /^[ /\-(),.]$/.test(w)) return w;
      if (KEEP_UPPER.has(w.toUpperCase())) return w.toUpperCase();
      if (/\d/.test(w) && w.length <= 4) return w.toUpperCase();
      return w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();
    }).join('');
  }
  const serialToYM = n => { const d = new Date(Math.round((n - 25569) * 864e5)); return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate() }; };
  const iso = (y, m, d) => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  const isDayNum = v => (typeof v === 'number' && Number.isInteger(v) && v >= 1 && v <= 31) || (typeof v === 'string' && /^\s*\d{1,2}\s*$/.test(v) && +v >= 1 && +v <= 31);
  const isSerial = v => typeof v === 'number' && v > 30000 && v < 80000;

  /* ---------- Pengurai format piket ---------- */
  function parse(grid, opts = {}) {
    const shiftNames = (opts.shiftNames && opts.shiftNames.length ? opts.shiftNames : ['Pagi', 'Sore', 'Malam']);
    const shiftMap = new Map(shiftNames.map(s => [s.toUpperCase(), s]));
    const rows = [...grid.keys()].sort((a, b) => a - b);
    const warnings = [];

    // 1. Baris shift
    const shiftRows = [];
    rows.forEach(r => grid.get(r).forEach((v, c) => { const k = clean(v).toUpperCase(); if (shiftMap.has(k)) shiftRows.push({ r, c, shift: shiftMap.get(k) }); }));
    if (!shiftRows.length) throw new Error(`Tidak menemukan kolom keterangan shift (${shiftNames.join('/')}). Pastikan formatnya sama dengan template.`);
    const firstShift = Math.min(...shiftRows.map(s => s.r));
    const shiftCol = shiftRows[0].c;

    // 2. Baris tanggal (nomor hari) terdekat di atas baris shift pertama
    let hdr = null, dayCols = [];
    for (const r of rows.filter(r => r < firstShift).reverse()) {
      const cols = [...grid.get(r).entries()].filter(([c, v]) => c > shiftCol && (isDayNum(v) || isSerial(v))).map(([c]) => c).sort((a, b) => a - b);
      if (cols.length >= 3) { hdr = r; dayCols = cols; break; }
    }
    if (!hdr) throw new Error('Baris tanggal (angka 1–31 di atas tabel petugas) tidak ditemukan.');

    // 3. Bulan/tahun: dari sel tanggal Excel di baris atas (mis. "DESEMBER 2026"), atau dari judul.
    const monthCells = [];
    rows.filter(r => r < hdr).forEach(r => grid.get(r).forEach((v, c) => { if (isSerial(v)) monthCells.push({ c, ...serialToYM(v) }); }));
    let titleStart = null;
    titleLoop: for (const r of rows.filter(r => r < firstShift)) for (const v of grid.get(r).values()) {
      const m = typeof v === 'string' && v.toLowerCase().match(/(\d{1,2})\s+([a-z]+)\s+(\d{4})/);
      if (m && MONTHS[m[2]]) { titleStart = { y: +m[3], m: MONTHS[m[2]], d: +m[1] }; break titleLoop; }
    }
    const dates = []; let prev = null;
    for (const c of dayCols) {
      const v = grid.get(hdr).get(c);
      let y, m, d;
      if (isSerial(v)) ({ y, m, d } = serialToYM(v));
      else {
        d = Number(v);
        const mc = monthCells.filter(x => x.c <= c).sort((a, b) => b.c - a.c)[0];
        if (mc) { y = mc.y; m = mc.m; }
        else if (prev) { y = prev.y; m = prev.m; if (d < prev.d) { m++; if (m > 12) { m = 1; y++; } } }
        else if (titleStart) { y = titleStart.y; m = titleStart.m; }
        else if (opts.fallbackStart) { [y, m] = opts.fallbackStart.split('-').map(Number); }
        else throw new Error('Bulan & tahun tidak dapat ditentukan. Tulis periode di judul, mis. "18 DESEMBER 2026 - 08 JANUARI 2027".');
      }
      const test = new Date(Date.UTC(y, m - 1, d));
      if (test.getUTCDate() !== d) throw new Error(`Tanggal tidak valid pada kolom ke-${c} (${d}/${m}/${y}).`);
      dates.push(iso(y, m, d)); prev = { y, m, d };
    }
    for (let i = 1; i < dates.length; i++) {
      if (Date.parse(dates[i]) - Date.parse(dates[i - 1]) !== 864e5) warnings.push(`Tanggal tidak berurutan: ${dates[i - 1]} → ${dates[i]}.`);
    }

    // 4. Area & nama petugas
    const areas = []; let cur = null;
    shiftRows.sort((a, b) => a.r - b.r).forEach(sr => {
      const row = grid.get(sr.r);
      const label = [...row.entries()].filter(([c, v]) => c < sr.c && typeof v === 'string' && clean(v)).sort((a, b) => a[0] - b[0])[0];
      if (label || !cur) {
        cur = { name: label ? titleCase(label[1]) : `Area ${areas.length + 1}`, shifts: {} };
        shiftNames.forEach(s => cur.shifts[s] = dates.map(() => ''));
        areas.push(cur);
      }
      cur.shifts[sr.shift] = dayCols.map(c => { const v = row.get(c); return v === undefined || v === null ? '' : titleCase(v); });
    });

    // 5. Koordinator (baris nama + tanda "x" per tanggal) di atas tabel teknisi
    const coordinators = []; let label = null;
    const firstMonthRow = monthCells.length ? Math.min(...rows.filter(r => r < hdr && [...grid.get(r).values()].some(isSerial))) : 0;
    rows.filter(r => r > firstMonthRow && r < hdr).forEach(r => {
      const row = grid.get(r);
      if (dayCols.some(c => isDayNum(row.get(c)) || isSerial(row.get(c)))) return; // baris header
      const text = [...row.entries()].filter(([c, v]) => c <= shiftCol && typeof v === 'string' && clean(v)).sort((a, b) => a[0] - b[0])[0];
      if (!text || /^(NAMA|KETERANGAN|NO\.?|PIKET TEKNISI)$/i.test(clean(text[1]))) return;
      const marks = dayCols.map(c => { const v = row.get(c); return v !== undefined && clean(v) !== '' && clean(v) !== '-' ? 1 : 0; });
      if (marks.some(Boolean)) coordinators.push({ role: label || 'Koordinator', name: titleCase(text[1]), days: marks });
      else label = clean(text[1]);
    });

    // 6. Info tambahan
    let standby = '', unit = '', org = '';
    rows.forEach(r => grid.get(r).forEach(v => {
      if (typeof v !== 'string') return;
      const t = clean(v), m = t.match(/^petugas standby\s*:?\s*(.*)$/i);
      if (m) standby = m[1];
      if (r < firstShift && /^ULP\s+/i.test(t) && !unit) unit = titleCase(t);
      if (r < firstShift && /UP3/i.test(t) && !org) org = titleCase(t).replace(/Pt\.?\s*PLN/i, 'PT PLN').replace(/\(persero\)/i, '(Persero)');
    }));

    const empty = areas.reduce((s, a) => s + Object.values(a.shifts).reduce((x, arr) => x + arr.filter(n => !n).length, 0), 0);
    if (empty) warnings.push(`${empty} sel petugas kosong.`);
    return { dates, areas, coordinators, standby, unit, org, warnings };
  }

  /* ---------- Data karyawan: kolom NAMA, NO. HP, (JABATAN / LOKASI) ---------- */
  const normPhone = v => {
    let p = String(v ?? '').replace(/\D/g, '');
    if (p.startsWith('0')) p = '62' + p.slice(1); else if (p.startsWith('8')) p = '62' + p;
    return p;
  };
  function parseContacts(grid) {
    const rows = [...grid.keys()].sort((a, b) => a - b);
    let hdr = null, cName, cPhone, cUnit;
    for (const r of rows) {
      const cells = [...grid.get(r).entries()].map(([c, v]) => [c, clean(v).toUpperCase()]);
      const n = cells.find(([, v]) => v === 'NAMA' || v === 'NAMA PEGAWAI' || v === 'NAMA PETUGAS');
      const p = cells.find(([, v]) => /(^|\W)(HP|TELP|TELEPON|WA|WHATSAPP|PONSEL)(\W|$)/.test(v));
      if (n && p) { hdr = r; cName = n[0]; cPhone = p[0]; const u = cells.find(([, v]) => /JABATAN|LOKASI|UNIT|PENEMPATAN/.test(v)); cUnit = u && u[0]; break; }
    }
    if (!hdr) return null;
    const out = {};
    rows.filter(r => r > hdr).forEach(r => {
      const row = grid.get(r), nm = row.get(cName);
      if (typeof nm !== 'string' || !clean(nm) || /^\d+$/.test(clean(nm))) return;
      let unit = cUnit ? clean(row.get(cUnit)) : '';
      unit = unit.replace(/^Pelaksana\s*\/\s*/i, '').replace(/Gunung Sitoli/gi, 'Gunungsitoli');
      if (unit && unit === unit.toUpperCase()) unit = titleCase(unit);
      out[titleCase(nm)] = { phone: normPhone(row.get(cPhone)), unit };
    });
    return out;
  }

  /* ---------- Penulis .xlsx (ZIP tanpa kompresi) ---------- */
  const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  const crc32 = b => { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  function zipStore(files) {
    const enc = new TextEncoder(), parts = [], central = []; let offset = 0;
    const now = new Date(), dosTime = (now.getHours() << 11) | (now.getMinutes() << 5), dosDate = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();
    files.forEach(f => {
      const name = enc.encode(f.name), data = enc.encode(f.data), crc = crc32(data);
      const lh = new DataView(new ArrayBuffer(30));
      lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true); lh.setUint16(8, 0, true);
      lh.setUint16(10, dosTime, true); lh.setUint16(12, dosDate, true); lh.setUint32(14, crc, true);
      lh.setUint32(18, data.length, true); lh.setUint32(22, data.length, true); lh.setUint16(26, name.length, true);
      parts.push(lh.buffer, name, data);
      const ch = new DataView(new ArrayBuffer(46));
      ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true);
      ch.setUint16(12, dosTime, true); ch.setUint16(14, dosDate, true); ch.setUint32(16, crc, true);
      ch.setUint32(20, data.length, true); ch.setUint32(24, data.length, true); ch.setUint16(28, name.length, true); ch.setUint32(42, offset, true);
      central.push(ch.buffer, name);
      offset += 30 + name.length + data.length;
    });
    const cdSize = central.reduce((s, p) => s + p.byteLength, 0);
    const end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true);
    end.setUint32(12, cdSize, true); end.setUint32(16, offset, true);
    return new Blob([...parts, ...central, end.buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  }
  const xesc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '');
  const colName = n => { let s = ''; while (n > 0) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); } return s; };
  // Gaya: 0 biasa, 1 tebal, 2 judul, 3 header (tebal+isi+garis, tengah), 4 garis, 5 tebal+garis, 6 header bulan (mmmm yyyy)
  const STYLES = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="1"><numFmt numFmtId="164" formatCode="mmmm yyyy"/></numFmts><fonts count="3"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="14"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE3F1E7"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left style="thin"><color auto="1"/></left><right style="thin"><color auto="1"/></right><top style="thin"><color auto="1"/></top><bottom style="thin"><color auto="1"/></bottom><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="7"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf><xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1"/><xf numFmtId="0" fontId="1" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf><xf numFmtId="164" fontId="1" fillId="2" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center"/></xf></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
  function sheetXml(sh) {
    let x = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">';
    if (sh.freeze) x += `<sheetViews><sheetView workbookViewId="0"><pane xSplit="${sh.freeze.x}" ySplit="${sh.freeze.y}" topLeftCell="${colName(sh.freeze.x + 1)}${sh.freeze.y + 1}" activePane="bottomRight" state="frozen"/></sheetView></sheetViews>`;
    if (sh.cols) x += '<cols>' + sh.cols.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('') + '</cols>';
    x += '<sheetData>';
    sh.rows.forEach((row, ri) => {
      if (!row || !row.length) return;
      let cells = '';
      row.forEach((c, ci) => {
        if (c === null || c === undefined) return;
        const o = typeof c === 'object' ? c : { v: c }, ref = colName(ci + 1) + (ri + 1), s = o.s ? ` s="${o.s}"` : '';
        if (o.v === '' || o.v === undefined || o.v === null) { if (o.s) cells += `<c r="${ref}"${s}/>`; return; }
        cells += typeof o.v === 'number' ? `<c r="${ref}"${s}><v>${o.v}</v></c>` : `<c r="${ref}"${s} t="inlineStr"><is><t xml:space="preserve">${xesc(o.v)}</t></is></c>`;
      });
      if (cells) x += `<row r="${ri + 1}">${cells}</row>`;
    });
    x += '</sheetData>';
    if (sh.merges && sh.merges.length) x += `<mergeCells count="${sh.merges.length}">${sh.merges.map(m => `<mergeCell ref="${m}"/>`).join('')}</mergeCells>`;
    return x + '</worksheet>';
  }
  function writeWorkbook(sheets) {
    const files = [
      { name: '[Content_Types].xml', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>${sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>` },
      { name: '_rels/.rels', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>' },
      { name: 'xl/workbook.xml', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${sheets.map((s, i) => `<sheet name="${xesc(s.name.slice(0, 31))}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>` },
      { name: 'xl/_rels/workbook.xml.rels', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>` },
      { name: 'xl/styles.xml', data: STYLES },
      ...sheets.map((s, i) => ({ name: `xl/worksheets/sheet${i + 1}.xml`, data: sheetXml(s) }))
    ];
    return zipStore(files);
  }

  window.PiketXlsx = {
    async import(file, opts) { return parse(await readGrid(file), opts); },
    async importContacts(file) {
      for (const { grid } of await readGrids(file)) { const r = parseContacts(grid); if (r) return r; }
      throw new Error('Kolom "NAMA" dan "NO. HP" tidak ditemukan di sheet mana pun.');
    },
    writeWorkbook, colName, titleCase, normPhone
  };
})();
