// Draws the poster on a canvas, so what you see is exactly what you save.
const W = 1000, H = 1500;
const LOOK = { good: { back: '#ffbf1f', ray: '#ffd35c', ink: '#5a0f2b' }, bad: { back: '#8fa9bd', ray: '#7f9ab0', ink: '#13293d' }, unsure: { back: '#d9cfe6', ray: '#cbbedd', ink: '#3a2352' } };
LOOK.none = LOOK.unsure;
function backdrop(g, side, { back, ray }) {
  g.fillStyle = back; g.fillRect(0, 0, W, H); g.fillStyle = ray; g.strokeStyle = ray;
  if (side === 'good') for (let i = 0; i < 24; i += 2) { const a = i * Math.PI / 12, b = a + Math.PI / 12; g.beginPath(); g.moveTo(W / 2, 1180); g.lineTo(W / 2 + 2200 * Math.cos(a), 1180 + 2200 * Math.sin(a)); g.lineTo(W / 2 + 2200 * Math.cos(b), 1180 + 2200 * Math.sin(b)); g.fill(); }
  else if (side === 'bad') { g.lineWidth = 7; for (let i = 0; i < 130; i++) { const x = (i * 137) % 1180, y = (i * 311) % 1560 - 60; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 26, y + 92); g.stroke(); } }
  else for (let i = 0; i < 9; i++) g.fillRect(0, i * 170, W, 85);
}
function lines(g, words, size, width) {
  g.font = `${size}px Bowlby`; const out = ['']; 
  for (const w of words.split(' ')) { const next = `${out.at(-1)} ${w}`.trim(); if (g.measureText(next).width <= width) out[out.length - 1] = next; else if (size > 12 && (!out.at(-1) || g.measureText(w).width > width)) return null; else out.push(w); }
  return out;
}
export function draw(canvas, { side, title, quotes, learned }) {
  canvas.width = W; canvas.height = H; const g = canvas.getContext('2d'), look = LOOK[side], wide = W - 140;
  backdrop(g, side, look); g.fillStyle = look.ink; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  const top = title ? 250 : 90, bottom = 1290;
  if (title) { let s = 84; do { g.font = `${s}px Bowlby`; s -= 3; } while (g.measureText(title).width > wide && s > 20); g.fillText(title, W / 2, 165, wide); g.fillRect(70, 205, wide, 8); }
  const said = quotes.length ? quotes.map((q) => `“${q.words.toUpperCase()}”`) : [side === 'none' ? 'YOUR REVIEW HERE' : 'NO COMMENT'];
  // The first quote is the biggest. A long word only shrinks its own quote; then everything shrinks together until it fits.
  const fit = (q, size) => { let rows; while (!(rows = lines(g, q, size, wide))) size -= 4; return { size, rows }; };
  for (let scale = 1.3; scale > 0.1; scale -= 0.02) {
    const set = said.map((q, i) => fit(q, [210, 150, 120][i] * scale));
    const gap = 64 * scale, tall = set.reduce((n, s) => n + s.rows.length * s.size * 1.06, 0) + gap * (set.length - 1);
    if (tall > bottom - top) continue;
    let y = top + (bottom - top - tall) / 2;
    for (const { size, rows } of set) { g.font = `${size}px Bowlby`; for (const r of rows) { g.fillText(r, W / 2, y + size * 0.86); y += size * 1.06; } y += gap; }
    break;
  }
  g.font = '86px SixCaps'; g.letterSpacing = '5px';
  g.fillText({ good: 'THE WORDS THAT MADE IT SOUND GOOD', bad: 'THE WORDS THAT MADE IT SOUND BAD', unsure: 'IT COULDN’T DECIDE', none: 'WRITE A REVIEW TO FILL THE POSTER' }[side], W / 2, 1382, wide);
  g.font = '54px SixCaps'; g.fillText(`READ BY PULL QUOTE   LEARNED FROM ${learned} REVIEWS   MADE BY ANAS ARFEEN`, W / 2, 1450, wide); g.letterSpacing = '0px';
}
