/* Pembuat QR Code (mode byte, koreksi galat M) tanpa pustaka luar. Dipakai admin.html; semua diproses di perangkat ini. */
window.PiketQR = (() => {
  'use strict';
  const ECC = [0, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26];
  const BLOCKS = [0, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16];
  const MAX = 20;

  const rawModules = v => {
    let r = (16 * v + 128) * v + 64;
    if (v >= 2) { const n = Math.floor(v / 7) + 2; r -= (25 * n - 10) * n - 55; if (v >= 7) r -= 36; }
    return r;
  };
  const dataWords = v => Math.floor(rawModules(v) / 8) - ECC[v] * BLOCKS[v];

  const mul = (x, y) => { let z = 0; for (let i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11D); z ^= ((y >>> i) & 1) * x; } return z; };
  function divisor(deg) {
    const res = Array(deg).fill(0); res[deg - 1] = 1; let root = 1;
    for (let i = 0; i < deg; i++) {
      for (let j = 0; j < deg; j++) { res[j] = mul(res[j], root); if (j + 1 < deg) res[j] ^= res[j + 1]; }
      root = mul(root, 2);
    }
    return res;
  }
  function remainder(data, div) {
    const res = div.map(() => 0);
    data.forEach(b => { const f = b ^ res.shift(); res.push(0); div.forEach((c, i) => { res[i] ^= mul(c, f); }); });
    return res;
  }

  function codewords(bytes, v) {
    const bits = [], put = (val, len) => { for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1); };
    put(4, 4); put(bytes.length, v < 10 ? 8 : 16); bytes.forEach(b => put(b, 8));
    const cap = dataWords(v) * 8;
    put(0, Math.min(4, cap - bits.length)); put(0, (8 - bits.length % 8) % 8);
    for (let p = 0xEC; bits.length < cap; p ^= 0xEC ^ 0x11) put(p, 8);
    const data = []; for (let i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(''), 2));

    const nb = BLOCKS[v], el = ECC[v], raw = Math.floor(rawModules(v) / 8), short = nb - raw % nb, slen = Math.floor(raw / nb), div = divisor(el);
    const blocks = []; let k = 0;
    for (let i = 0; i < nb; i++) {
      const d = data.slice(k, k + slen - el + (i < short ? 0 : 1)); k += d.length;
      const e = remainder(d, div); if (i < short) d.push(null);
      blocks.push(d.concat(e));
    }
    const out = [];
    for (let i = 0; i < blocks[0].length; i++) blocks.forEach(b => { if (b[i] !== null) out.push(b[i]); });
    return out;
  }

  function matrix(text) {
    const bytes = [...new TextEncoder().encode(text)];
    let v = 1; while (v <= MAX && 4 + (v < 10 ? 8 : 16) + bytes.length * 8 > dataWords(v) * 8) v++;
    if (v > MAX) throw new Error('Data terlalu panjang untuk QR.');
    const n = v * 4 + 17, M = Array.from({ length: n }, () => Array(n).fill(0)), F = Array.from({ length: n }, () => Array(n).fill(false));
    const set = (x, y, d) => { M[y][x] = d ? 1 : 0; F[y][x] = true; };

    for (let i = 0; i < n; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
    [[3, 3], [n - 4, 3], [3, n - 4]].forEach(([cx, cy]) => {
      for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
        const x = cx + dx, y = cy + dy, d = Math.max(Math.abs(dx), Math.abs(dy));
        if (x >= 0 && x < n && y >= 0 && y < n) set(x, y, d !== 2 && d !== 4);
      }
    });
    if (v > 1) {
      const na = Math.floor(v / 7) + 2, step = Math.ceil((v * 4 + 4) / (na * 2 - 2)) * 2, pos = [6];
      for (let p = n - 7; pos.length < na; p -= step) pos.splice(1, 0, p);
      pos.forEach((cx, i) => pos.forEach((cy, j) => {
        if ((i === 0 && j === 0) || (i === 0 && j === na - 1) || (i === na - 1 && j === 0)) return;
        for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(cx + dx, cy + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
      }));
    }
    function format(mask) {
      let r = mask; for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537); // level M = 00
      const b = ((mask << 10) | r) ^ 0x5412, bit = i => (b >>> i) & 1;
      for (let i = 0; i <= 5; i++) set(8, i, bit(i));
      set(8, 7, bit(6)); set(8, 8, bit(7)); set(7, 8, bit(8));
      for (let i = 9; i < 15; i++) set(14 - i, 8, bit(i));
      for (let i = 0; i < 8; i++) set(n - 1 - i, 8, bit(i));
      for (let i = 8; i < 15; i++) set(8, n - 15 + i, bit(i));
      set(8, n - 8, 1);
    }
    format(0);
    if (v >= 7) {
      let r = v; for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >>> 11) * 0x1F25);
      const b = (v << 12) | r;
      for (let i = 0; i < 18; i++) { const d = (b >>> i) & 1, a = n - 11 + i % 3, c = Math.floor(i / 3); set(a, c, d); set(c, a, d); }
    }

    const cw = codewords(bytes, v); let i = 0;
    for (let right = n - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (let vert = 0; vert < n; vert++) for (let j = 0; j < 2; j++) {
        const x = right - j, up = ((right + 1) & 2) === 0, y = up ? n - 1 - vert : vert;
        if (!F[y][x] && i < cw.length * 8) { M[y][x] = (cw[i >>> 3] >>> (7 - (i & 7))) & 1; i++; }
      }
    }

    const MASK = [(x, y) => (x + y) % 2, (x, y) => y % 2, x => x % 3, (x, y) => (x + y) % 3, (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2,
      (x, y) => x * y % 2 + x * y % 3, (x, y) => (x * y % 2 + x * y % 3) % 2, (x, y) => ((x + y) % 2 + x * y % 3) % 2];
    const apply = m => { for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (!F[y][x] && MASK[m](x, y) === 0) M[y][x] ^= 1; };
    function penalty() {
      let p = 0, dark = 0;
      const lines = [...M, ...M.map((_, x) => M.map(r => r[x]))];
      lines.forEach(l => {
        const s = l.join('');
        (s.match(/0{5,}|1{5,}/g) || []).forEach(r => { p += r.length - 2; });
        const q = '0000' + s + '0000';
        for (let k = 0; k + 11 <= q.length; k++) { const w = q.substr(k, 11); if (w === '10111010000' || w === '00001011101') p += 40; }
      });
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        dark += M[y][x];
        if (x + 1 < n && y + 1 < n && M[y][x] === M[y][x + 1] && M[y][x] === M[y + 1][x] && M[y][x] === M[y + 1][x + 1]) p += 3;
      }
      return p + Math.floor(Math.abs(dark * 20 - n * n * 10) / (n * n)) * 10;
    }
    let best = 0, low = Infinity;
    for (let m = 0; m < 8; m++) { apply(m); format(m); const p = penalty(); if (p < low) { low = p; best = m; } apply(m); }
    apply(best); format(best);
    return M;
  }

  function draw(canvas, text, px = 6) {
    const M = matrix(text), n = M.length, q = 4;
    canvas.width = canvas.height = (n + q * 2) * px;
    const c = canvas.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, canvas.width, canvas.height); c.fillStyle = '#000';
    M.forEach((row, y) => row.forEach((d, x) => { if (d) c.fillRect((x + q) * px, (y + q) * px, px, px); }));
  }
  return { matrix, draw };
})();
