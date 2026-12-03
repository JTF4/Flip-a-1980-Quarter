// Procedural artwork for both faces of a 1980 Washington quarter.
// Each face is drawn once into a 512x512 offscreen canvas (TEX.heads / TEX.tails)
// and then scaled onto the spinning coin by animation.js.
// All artwork is gray so the GIF palette can spend most of its colors on silver tones.

export const PI = Math.PI;
export const FONT = 'Cinzel, Georgia, serif';
export const TEX = { heads: null, tails: null, mint: null };

/* ---------- drawing helpers ---------- */

// Catmull-Rom spline through points, converted to cubic beziers.
function smooth(pts, closed = true) {
  const p = new Path2D(), n = pts.length;
  p.moveTo(pts[0][0], pts[0][1]);
  const N = closed ? n : n - 1;
  for (let i = 0; i < N; i++) {
    const p0 = closed ? pts[(i - 1 + n) % n] : pts[Math.max(i - 1, 0)];
    const p1 = pts[i], p2 = pts[(i + 1) % n];
    const p3 = closed ? pts[(i + 2) % n] : pts[Math.min(i + 2, n - 1)];
    p.bezierCurveTo(
      p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6,
      p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6,
      p2[0], p2[1]);
  }
  if (closed) p.closePath();
  return p;
}

// Raised relief: dark offset shadow, light offset highlight, then the base surface.
function relief(c, draw, base, depth = 1) {
  c.save(); c.translate(1.9 * depth, 2.2 * depth); c.fillStyle = c.strokeStyle = 'rgba(28,30,33,.62)'; draw(c); c.restore();
  c.save(); c.translate(-1.3 * depth, -1.5 * depth); c.fillStyle = c.strokeStyle = 'rgba(255,255,255,.92)'; draw(c); c.restore();
  c.save(); c.fillStyle = c.strokeStyle = base; draw(c); c.restore();
}

function raised(c) {
  const g = c.createLinearGradient(120, 90, 400, 430);
  g.addColorStop(0, '#eef0f1'); g.addColorStop(.55, '#cfd2d4'); g.addColorStop(1, '#b3b7ba');
  return g;
}

// Incised detail line (hair, feathers, eye): dark upper-left, light lower-right.
function incise(c, path, w = 3) {
  c.lineCap = 'round'; c.lineJoin = 'round'; c.lineWidth = w;
  c.save(); c.translate(-.9, -1); c.strokeStyle = 'rgba(40,42,45,.55)'; c.stroke(path); c.restore();
  c.save(); c.translate(1, 1.1); c.strokeStyle = 'rgba(255,255,255,.55)'; c.stroke(path); c.restore();
}

// Lettering along the rim. top=true reads clockwise across the top,
// top=false reads left to right across the bottom.
function arcText(c, text, r, mid, top, size, sp) {
  const font = `700 ${size}px ${FONT}`; c.font = font;
  const ch = [...text], ws = ch.map(k => c.measureText(k).width + sp), tot = ws.reduce((a, b) => a + b, 0) - sp;
  let a = top ? mid - tot / r / 2 : mid + tot / r / 2;
  ch.forEach((k, i) => {
    const half = (ws[i] - sp) / 2 / r; a += top ? half : -half;
    const x = 256 + r * Math.cos(a), y = 256 + r * Math.sin(a), rot = top ? a + PI / 2 : a - PI / 2;
    relief(c, cc => { cc.save(); cc.translate(x, y); cc.rotate(rot); cc.font = font; cc.textAlign = 'center'; cc.textBaseline = 'middle'; cc.fillText(k, 0, 0); cc.restore(); }, raised(c), .8);
    a += top ? half + sp / r : -(half + sp / r);
  });
}

function flatText(c, t, x, y, size) {
  relief(c, cc => { cc.font = `700 ${size}px ${FONT}`; cc.textAlign = 'center'; cc.textBaseline = 'middle'; cc.fillText(t, x, y); }, raised(c), .7);
}

// Coin field (flat background) plus raised rim.
function field(c) {
  c.clearRect(0, 0, 512, 512); c.save(); c.beginPath(); c.arc(256, 256, 255, 0, 2 * PI); c.clip();
  const g = c.createRadialGradient(190, 170, 10, 256, 256, 270);
  g.addColorStop(0, '#e2e4e6'); g.addColorStop(.7, '#b9bdc0'); g.addColorStop(1, '#9da2a6');
  c.fillStyle = g; c.fillRect(0, 0, 512, 512);
  const rg = c.createLinearGradient(40, 40, 470, 470);
  rg.addColorStop(0, '#f4f5f6'); rg.addColorStop(.5, '#c3c7ca'); rg.addColorStop(1, '#7e8387');
  c.lineWidth = 22; c.strokeStyle = rg; c.beginPath(); c.arc(256, 256, 244, 0, 2 * PI); c.stroke();
  c.lineWidth = 2.5; c.strokeStyle = 'rgba(30,32,35,.45)'; c.beginPath(); c.arc(256, 256, 232.5, 0, 2 * PI); c.stroke();
  c.strokeStyle = 'rgba(30,32,35,.6)'; c.beginPath(); c.arc(256, 256, 254, 0, 2 * PI); c.stroke();
  c.restore();
}

/* ---------- obverse: Washington, facing left ---------- */

const HEAD = [[262,92],[222,104],[196,128],[184,158],[180,186],[172,200],[176,210],[156,246],[155,253],[170,258],[168,270],[176,276],[170,286],[178,294],[172,316],[186,332],[206,338],[214,360],[210,392],[250,403],[300,405],[338,397],[346,380],[356,352],[342,330],[364,300],[372,250],[366,190],[344,136],[306,102]];

function obverse(c, mint) {
  field(c);
  const head = smooth(HEAD);
  relief(c, cc => cc.fill(head), raised(c), 1.5);
  c.save(); c.clip(head);
  incise(c, smooth([[212,104],[220,150],[234,190],[248,214],[254,240],[248,268]], false), 3.2); // hairline
  for (let k = 0; k < 7; k++) { // hair swept back
    const y = 108 + k * 21;
    incise(c, smooth([[214 + k * 5, y + 6], [256, y - 6 + k * 2], [300, y + 6 + k * 4], [336, y + 30 + k * 5], [372, y + 62 + k * 4]], false), 2.2);
  }
  incise(c, smooth([[263,228],[281,233],[285,252],[277,270],[263,272]], false), 3.4); // ear
  incise(c, smooth([[268,240],[276,248],[270,260]], false), 2);
  const eye = new Path2D(); eye.moveTo(188,198); eye.quadraticCurveTo(198,191,209,199); incise(c, eye, 2.6);
  const brow = new Path2D(); brow.moveTo(184,184); brow.quadraticCurveTo(200,176,216,183); incise(c, brow, 2.2);
  const nos = new Path2D(); nos.moveTo(166,251); nos.quadraticCurveTo(172,246,176,252); incise(c, nos, 2);
  const mouth = new Path2D(); mouth.moveTo(172,277); mouth.quadraticCurveTo(182,279,190,274); incise(c, mouth, 2);
  incise(c, smooth([[214,236],[220,270],[214,304],[200,324]], false), 1.6); // cheek
  c.restore();
  for (const [x, y] of [[314,236],[318,272]]) { // rolled curls
    const curl = new Path2D(); curl.ellipse(x, y, 26, 14, -.15, 0, 2 * PI);
    relief(c, cc => cc.fill(curl), raised(c), .9);
    const sp = new Path2D(); sp.ellipse(x + 3, y, 15, 7, -.15, .3, 5.6); incise(c, sp, 2);
  }
  const bow = new Path2D(); bow.ellipse(352,318,20,9,-.9,0,2*PI); bow.moveTo(356,318); bow.ellipse(348,332,18,8,.7,0,2*PI);
  relief(c, cc => cc.fill(bow), raised(c), .9);
  const tails = new Path2D(); tails.moveTo(350,326); tails.quadraticCurveTo(366,350,362,378); tails.moveTo(348,328); tails.quadraticCurveTo(352,356,340,380);
  relief(c, cc => { cc.lineWidth = 7; cc.lineCap = 'round'; cc.stroke(tails); }, raised(c), .8);
  arcText(c, 'LIBERTY', 207, -PI / 2, true, 48, 7);
  flatText(c, 'IN GOD', 122, 334, 21); flatText(c, 'WE TRUST', 122, 358, 21);
  arcText(c, '1980', 207, PI / 2, false, 44, 6);
  flatText(c, mint, 384, 366, 24); // mint mark sits right of the queue on 1968+ quarters
}

/* ---------- reverse: eagle on arrows, olive branches ---------- */

function wingPath() {
  const p = new Path2D(); p.moveTo(246, 242);
  p.bezierCurveTo(232,206,204,176,170,162); p.bezierCurveTo(150,154,132,152,118,154);
  const A = [118,154], B = [238,302], dx = B[0]-A[0], dy = B[1]-A[1], L = Math.hypot(dx, dy), nx = -dy / L, ny = dx / L, n = 8;
  for (let i = 1; i <= n; i++) { // scalloped feather tips
    const t0 = (i - 1) / n, t1 = i / n, tm = (t0 + t1) / 2, bul = (i < 4 ? 18 : 13);
    p.quadraticCurveTo(A[0] + dx * tm - nx * bul, A[1] + dy * tm - ny * bul, A[0] + dx * t1, A[1] + dy * t1);
  }
  p.lineTo(256, 286); p.closePath();
  return { p, A, B, n };
}

function reverse(c) {
  field(c);
  const { p: lw, A, B, n } = wingPath(), M = new DOMMatrix([-1,0,0,1,512,0]), rw = new Path2D(); rw.addPath(lw, M);
  const feathers = new Path2D();
  for (let i = 1; i < n; i++) { const t = i / n; feathers.moveTo(236 - i * 3, 250 + i * 2); feathers.lineTo(A[0] + (B[0]-A[0]) * t + 6, A[1] + (B[1]-A[1]) * t - 4); }
  feathers.moveTo(150,166); feathers.quadraticCurveTo(200,190,226,236);
  const rf = new Path2D(); rf.addPath(feathers, M);
  for (const [w, f] of [[lw, feathers], [rw, rf]]) { relief(c, cc => cc.fill(w), raised(c), 1.2); c.save(); c.clip(w); incise(c, f, 2.2); c.restore(); }
  const tail = new Path2D(); tail.moveTo(238,300); tail.lineTo(220,346); tail.lineTo(292,346); tail.lineTo(274,300); tail.closePath();
  relief(c, cc => cc.fill(tail), raised(c), 1);
  const tl = new Path2D(); for (const x of [240,256,272]) { tl.moveTo(256 + (x - 256) * .4, 304); tl.lineTo(x, 342); } incise(c, tl, 1.8);
  const arrows = new Path2D(); for (const y of [338,345,352]) { arrows.moveTo(184, y); arrows.lineTo(332, y - 4); }
  relief(c, cc => { cc.lineWidth = 4; cc.lineCap = 'round'; cc.stroke(arrows); }, raised(c), .7);
  const heads = new Path2D(); for (const y of [338,345,352]) { heads.moveTo(170, y); heads.lineTo(186, y - 5); heads.lineTo(186, y + 5); heads.closePath(); }
  relief(c, cc => cc.fill(heads), raised(c), .6);
  const body = new Path2D(); body.ellipse(256,264,29,52,0,0,2*PI); relief(c, cc => cc.fill(body), raised(c), 1.2);
  const breast = new Path2D(); for (let k = 0; k < 5; k++) { const y = 236 + k * 14; breast.moveTo(242, y); breast.quadraticCurveTo(256, y + 8, 270, y); } incise(c, breast, 1.8);
  const legs = new Path2D(); legs.ellipse(242,326,8,12,.2,0,2*PI); legs.ellipse(270,326,8,12,-.2,0,2*PI); relief(c, cc => cc.fill(legs), raised(c), .8);
  const head = new Path2D(); head.arc(252,206,22,0,2*PI); head.moveTo(234,198); head.lineTo(210,207); head.quadraticCurveTo(212,219,227,216); head.lineTo(238,214); head.closePath();
  relief(c, cc => cc.fill(head), raised(c), 1.1);
  const eye = new Path2D(); eye.arc(246,201,3.2,0,2*PI); incise(c, eye, 2);
  const neck = new Path2D(); neck.moveTo(240,220); neck.quadraticCurveTo(254,232,270,222); incise(c, neck, 1.8);
  const stem = new Path2D(); stem.arc(256,256,170,PI*.58,PI*.92);
  stem.moveTo(256 + 170 * Math.cos(PI*.42), 256 + 170 * Math.sin(PI*.42)); stem.arc(256,256,170,PI*.42,PI*.08,true);
  relief(c, cc => { cc.lineWidth = 4; cc.lineCap = 'round'; cc.stroke(stem); }, raised(c), .7);
  const leaves = new Path2D();
  for (const side of [-1, 1]) for (let k = 0; k < 9; k++) {
    const a = PI / 2 + side * (PI * .08 + k * PI * .038), o = (k % 2 ? 13 : -13), r = 170 + o;
    const x = 256 + r * Math.cos(a), y = 256 + r * Math.sin(a), rot = a + PI / 2 + side * (k % 2 ? .6 : -.6);
    leaves.moveTo(x + 11 * Math.cos(rot), y + 11 * Math.sin(rot)); leaves.ellipse(x, y, 11, 4.6, rot, 0, 2 * PI);
  }
  relief(c, cc => cc.fill(leaves), raised(c), .6);
  arcText(c, 'UNITED STATES OF AMERICA', 207, -PI / 2, true, 30, 2.5);
  arcText(c, 'E PLURIBUS UNUM', 150, -PI / 2, true, 16, 2);
  arcText(c, 'QUARTER DOLLAR', 207, PI / 2, false, 32, 3);
}

export function buildTextures(mint) {
  for (const side of ['heads', 'tails']) {
    const cv = TEX[side] || document.createElement('canvas'); cv.width = cv.height = 512;
    const c = cv.getContext('2d'); side === 'heads' ? obverse(c, mint) : reverse(c); TEX[side] = cv;
  }
  TEX.mint = mint;
}
