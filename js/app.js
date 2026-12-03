// UI wiring: the coin and Flip button, plus the optional GIF download.
import { PI, TEX, buildTextures } from './coin-art.js';
import { newFlip, sequence, render } from './animation.js';
import { palette, mapper, lzw, encode } from './gif.js';

const $ = id => document.getElementById(id);
const cv = $('cv'), ctx = cv.getContext('2d'), PS = cv.width;
let last = null, busy = false, heads = 0, tails = 0, gifURL = null;

function solid(r, g, b, css) {
  return { transparent: false, css: css || `rgb(${r},${g},${b})`, r, g, b, lum: .3 * r + .59 * g + .11 * b, shadow: `rgb(${r * .62 | 0},${g * .62 | 0},${b * .62 | 0})` };
}
// The GIF uses the background chosen under Options.
function gifBg() {
  const v = $('bg').value, css = v === 'custom' ? $('bgc').value : v;
  if (css === 'transparent') return { transparent: true, r: 40, g: 40, b: 40, lum: 40 };
  return solid(parseInt(css.slice(1, 3), 16), parseInt(css.slice(3, 5), 16), parseInt(css.slice(5, 7), 16), css);
}
// The on-page coin sits on the page color, so it follows light and dark mode.
function pageBg() {
  const m = getComputedStyle(document.body).backgroundColor.match(/[\d.]+/g) || [232, 233, 234];
  const [r, g, b] = m.slice(0, 3).map(Math.round), bg = solid(r, g, b);
  bg.shadow = `rgba(0,0,0,${bg.lum > 140 ? .16 : .4})`; // softer than the GIF shadow
  return bg;
}

function still() {
  const p = last || { th0: 0, turns: 0, result: 0 };
  render(ctx, PS, { th: p.th0 + p.turns * PI, lift: 0, done: !!last }, p, pageBg(), false);
}
function setBusy(v) {
  busy = v;
  $('flip').disabled = v;
  $('gif').disabled = v || !last;
  $('stage').classList.toggle('busy', v);
}
function ensureTex() { if (TEX.mint !== $('mint').value) buildTextures($('mint').value); }
function announce(p) {
  $('res').textContent = p.result ? 'Tails' : 'Heads';
  p.result ? tails++ : heads++;
  $('tally').textContent = `${heads} ${heads === 1 ? 'head' : 'heads'}, ${tails} ${tails === 1 ? 'tail' : 'tails'}`;
}

function flip() {
  if (busy) return;
  ensureTex(); setBusy(true);
  const p = newFlip(), seq = sequence(p), bg = pageBg();
  last = p; $('res').textContent = '';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let i = reduce ? seq.length - 1 : 1;
  const step = () => {
    render(ctx, PS, seq[i], p, bg, false);
    if (++i < seq.length) setTimeout(step, 30);
    else {
      announce(p); setBusy(false);
      $('status').textContent = `Download saves this ${p.result ? 'tails' : 'heads'} flip as a looping GIF.`;
    }
  };
  step();
}

async function exportGif() {
  if (busy || !last) return;
  ensureTex(); setBusy(true);
  const S = +$('size').value, bg = gifBg(), label = $('label').checked, p = last;
  const oc = document.createElement('canvas'); oc.width = oc.height = S;
  const x = oc.getContext('2d', { willReadFrequently: true });
  $('giftext').textContent = 'Preparing...';
  await new Promise(r => setTimeout(r, 20));
  const P = palette(bg), map = mapper(P, bg), seq = sequence(p), frames = [];
  for (let i = 0; i < seq.length; i++) {
    render(x, S, seq[i], p, bg, label);
    const ix = new Uint8Array(S * S); map(x.getImageData(0, 0, S, S).data, ix);
    frames.push({ delay: seq[i].delay, data: lzw(ix) });
    $('prog').style.width = ((i + 1) / seq.length * 100) + '%';
    $('giftext').textContent = `Making GIF ${Math.round((i + 1) / seq.length * 100)}%`;
    await new Promise(r => setTimeout(r, 0));
  }
  const bytes = encode(S, S, P, frames, bg.transparent);
  const name = `1980-${$('mint').value}-quarter-${p.result ? 'tails' : 'heads'}.gif`;
  if (gifURL) URL.revokeObjectURL(gifURL);
  gifURL = URL.createObjectURL(new Blob([bytes], { type: 'image/gif' }));
  const a = document.createElement('a'); a.href = gifURL; a.download = name; document.body.appendChild(a); a.click(); a.remove();

  const st = $('status'), open = document.createElement('a');
  open.href = gifURL; open.target = '_blank'; open.rel = 'noopener'; open.textContent = 'open it here';
  st.replaceChildren(`Saved ${name} (${(bytes.length / 1024).toFixed(0)} KB). No download? `, open, '.');
  $('giftext').textContent = 'Download this flip as a GIF';
  setBusy(false);
  setTimeout(() => { $('prog').style.width = '0'; }, 800);
}

$('flip').addEventListener('click', flip);
$('stage').addEventListener('click', flip);
$('gif').addEventListener('click', exportGif);
$('bg').addEventListener('change', () => { $('bgc').disabled = $('bg').value !== 'custom'; });
$('mint').addEventListener('change', () => { if (!busy) { ensureTex(); still(); } });
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { if (!busy) still(); });
document.addEventListener('keydown', e => { if (e.code === 'Space' && e.target === document.body) { e.preventDefault(); flip(); } });

// Draw immediately with fallback fonts, then redraw the coin faces once Cinzel loads.
buildTextures('P'); still();
const fontsReady = document.fonts
  ? Promise.race([document.fonts.load('700 40px Cinzel'), new Promise(r => setTimeout(r, 2500))])
  : Promise.resolve();
fontsReady.then(() => { TEX.mint = null; ensureTex(); if (!busy) still(); });
