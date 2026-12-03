// Flip physics and per-frame rendering. The same render() draws the live
// preview and every GIF frame, so the download matches what was on screen.
import { PI, FONT, TEX } from './coin-art.js';

function rnd(n) { return crypto.getRandomValues(new Uint32Array(1))[0] % n; }

// A flip is fully described by these numbers, so it can be replayed exactly.
// 0 = heads, 1 = tails. Each half turn flips the visible face, so the parity of
// `turns` is chosen to land on `result`.
export function newFlip() {
  const start = rnd(2), result = rnd(2), turns = 2 * (4 + rnd(4)) + (result ^ start);
  return { start, result, turns, th0: start * PI };
}

// t runs 0..1. The toss lands at t = E, then a small bounce.
export function pose(t, p) {
  const E = .86, u = Math.min(1, t / E);
  const th = p.th0 + p.turns * PI * (1 - Math.pow(1 - u, 1.7));
  let lift;
  if (t < E) lift = 4 * u * (1 - u);
  else { const v = (t - E) / (1 - E); lift = .07 * 4 * v * (1 - v); }
  return { th, lift };
}

// Frame list with GIF delays in centiseconds: short hold, 48 flight frames, long hold on the result.
export function sequence(p) {
  const N = 48, out = [{ t: 0, delay: 50 }];
  for (let i = 1; i <= N; i++) out.push({ t: i / N, delay: 3 });
  const last = out[out.length - 1]; last.delay = 230; last.done = true;
  return out.map(f => Object.assign(f, pose(f.t, p)));
}

// Draws the coin rotating about its horizontal axis: face foreshortened by |cos|,
// reeded edge band with the clad copper core visible when tilted.
function coin(x, cx, cy, R, th) {
  const c = Math.cos(th), s = Math.sin(th), sg = c >= 0 ? 1 : -1, ry = Math.max(R * Math.abs(c), .01), e = R * .144; // 1.75 mm thick / 24.26 mm wide
  const off = -sg * (e / 2) * s, fy = cy + off, by = cy - off, span = by - fy;
  if (Math.abs(span) > .6) {
    const a0 = span > 0 ? 0 : PI;
    const band = (y1, y2) => { x.beginPath(); x.ellipse(cx, y1, R, ry, 0, a0, a0 + PI, false); x.ellipse(cx, y2, R, ry, 0, a0 + PI, a0, true); x.closePath(); };
    const g = x.createLinearGradient(cx - R, 0, cx + R, 0);
    g.addColorStop(0, '#5f6468'); g.addColorStop(.35, '#d0d4d6'); g.addColorStop(.7, '#8b9094'); g.addColorStop(1, '#55595d');
    x.save(); band(fy, by); x.fillStyle = g; x.fill(); x.clip();
    const m = (fy + by) / 2, w = span * .16; band(m - w, m + w); x.fillStyle = '#b8734a'; x.fill();
    x.strokeStyle = 'rgba(28,30,33,.5)'; x.lineWidth = Math.max(1, R / 100); const dir = span > 0 ? 1 : -1;
    for (let i = 0; i < 64; i++) { const ph = (i + .5) / 64 * PI, xx = cx + R * Math.cos(ph), h = ry * Math.sin(ph) * dir; x.beginPath(); x.moveTo(xx, fy + h); x.lineTo(xx, by + h); x.stroke(); }
    x.restore();
  }
  x.save(); x.beginPath(); x.ellipse(cx, fy, R, ry, 0, 0, 2 * PI); x.clip();
  x.imageSmoothingQuality = 'high'; x.drawImage(c >= 0 ? TEX.heads : TEX.tails, cx - R, fy - ry, 2 * R, 2 * ry);
  const dark = .42 * (1 - Math.abs(c)), glint = .2 * Math.max(0, s * sg);
  if (dark > .01) { x.fillStyle = `rgba(0,0,0,${dark})`; x.fill(); }
  if (glint > .01) { x.fillStyle = `rgba(255,255,255,${glint})`; x.fill(); }
  x.restore();
}

// bg: { transparent, css, shadow, lum } from app.js bgInfo()
export function render(x, S, f, p, bg, label) {
  x.clearRect(0, 0, S, S);
  if (!bg.transparent) { x.fillStyle = bg.css; x.fillRect(0, 0, S, S); }
  const R = S * .27, L = f.lift, Rr = R * (1 + .08 * L), cy = S * .45 - L * S * .16, cx = S / 2;
  if (!bg.transparent) {
    const k = 1 - .45 * L; x.fillStyle = bg.shadow;
    x.beginPath(); x.ellipse(cx, S * .8, R * .9 * k, R * .13 * k, 0, 0, 2 * PI); x.fill();
  }
  coin(x, cx, cy, Rr, f.th);
  if (f.done && label) {
    x.font = `700 ${Math.round(S * .075)}px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle';
    const txt = p.result ? 'TAILS' : 'HEADS', y = S * .915;
    if (bg.transparent) { x.lineWidth = S * .012; x.strokeStyle = '#f0f0f0'; x.strokeText(txt, cx, y); x.fillStyle = '#2a2a2a'; }
    else x.fillStyle = bg.lum > 140 ? '#202022' : '#f2f2f2';
    x.fillText(txt, cx, y);
  }
}
