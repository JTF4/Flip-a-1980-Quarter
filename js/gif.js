// Dependency-free GIF89a encoder tuned for this animation.
//
// Palette layout (256 entries, one global color table):
//   0        background color, or the transparent index
//   1..24    background darkened toward 55% (ground shadow)
//   25..40   background blended toward mid gray (antialiased coin edge)
//   41..56   copper ramp (clad core stripe on the coin edge)
//   57..255  199 neutral grays (the coin itself)
// Near-neutral pixels map straight onto the gray ramp, so the silver stays smooth;
// everything else goes through a 15-bit nearest-color lookup table.

export function palette(bg) {
  const P = new Uint8Array(768), set = (i, r, g, b) => { P[i*3] = r; P[i*3+1] = g; P[i*3+2] = b; };
  set(0, bg.r, bg.g, bg.b);
  for (let k = 1; k <= 24; k++) { const m = 1 - .45 * k / 24; set(k, bg.r * m, bg.g * m, bg.b * m); }
  for (let k = 1; k <= 16; k++) { const m = k / 17; set(24 + k, bg.r + (150 - bg.r) * m, bg.g + (150 - bg.g) * m, bg.b + (150 - bg.b) * m); }
  for (let k = 0; k < 16; k++) { const m = k / 15; set(41 + k, 90 + 140 * m, 45 + 115 * m, 25 + 95 * m); }
  for (let i = 57; i < 256; i++) { const l = Math.round((i - 57) * 255 / 198); set(i, l, l, l); }
  return P;
}

// Returns a function (rgbaData, outIndices) that fills palette indices for one frame.
export function mapper(P, bg) {
  const lut = new Uint8Array(32768), s = bg.transparent ? 1 : 0;
  for (let i = 0; i < 32768; i++) {
    const r = ((i >> 10) & 31) * 8 + 4, g = ((i >> 5) & 31) * 8 + 4, b = (i & 31) * 8 + 4;
    let best = s, bd = 1e9;
    for (let j = s; j < 256; j++) {
      const dr = r - P[j*3], dg = g - P[j*3+1], db = b - P[j*3+2], d = dr*dr*3 + dg*dg*4 + db*db*2;
      if (d < bd) { bd = d; best = j; }
    }
    lut[i] = best;
  }
  return (d, o) => {
    const n = d.length >> 2;
    for (let i = 0; i < n; i++) {
      const r = d[i*4], g = d[i*4+1], b = d[i*4+2], a = d[i*4+3];
      if (bg.transparent) { if (a < 128) { o[i] = 0; continue; } }
      else if (Math.abs(r - bg.r) + Math.abs(g - bg.g) + Math.abs(b - bg.b) < 5) { o[i] = 0; continue; }
      const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
      o[i] = mx - mn < 9 ? 57 + Math.round((r + g + b) / 3 * 198 / 255) : lut[(r >> 3) << 10 | (g >> 3) << 5 | b >> 3];
    }
  };
}

// Variable-width LZW, minimum code size 8, clear code when the 4096-entry table fills.
export function lzw(ix) {
  const clear = 256, eoi = 257, bytes = [];
  let cs = 9, next = 258, cur = 0, bits = 0, dict = new Map();
  const emit = c => { cur |= c << bits; bits += cs; while (bits >= 8) { bytes.push(cur & 255); cur >>>= 8; bits -= 8; } };
  emit(clear);
  let pre = ix[0];
  for (let i = 1; i < ix.length; i++) {
    const k = ix[i], key = pre * 256 + k, v = dict.get(key);
    if (v !== undefined) { pre = v; continue; }
    emit(pre);
    if (next < 4096) { dict.set(key, next++); if (next > (1 << cs) && cs < 12) cs++; }
    else { emit(clear); dict = new Map(); cs = 9; next = 258; }
    pre = k;
  }
  emit(pre); emit(eoi);
  if (bits > 0) bytes.push(cur & 255);
  return bytes;
}

// frames: [{ delay (centiseconds), data (LZW bytes) }]. Loops forever.
export function encode(W, H, P, frames, transparent) {
  const o = [], b = v => o.push(v & 255), w = v => { b(v); b(v >> 8); }, s = t => { for (const ch of t) b(ch.charCodeAt(0)); };
  s('GIF89a'); w(W); w(H); b(0xF7); b(0); b(0);
  for (let i = 0; i < 768; i++) b(P[i]);
  b(0x21); b(0xFF); b(11); s('NETSCAPE2.0'); b(3); b(1); w(0); b(0); // loop forever
  for (const f of frames) {
    // Graphic control: disposal 2 (restore to background) + transparency flag when needed, else disposal 1
    b(0x21); b(0xF9); b(4); b(transparent ? 9 : 4); w(f.delay); b(0); b(0);
    b(0x2C); w(0); w(0); w(W); w(H); b(0); b(8);
    const d = f.data;
    for (let i = 0; i < d.length; i += 255) { const n = Math.min(255, d.length - i); b(n); for (let j = 0; j < n; j++) o.push(d[i + j]); }
    b(0);
  }
  b(0x3B);
  return new Uint8Array(o);
}
