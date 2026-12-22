import { open, quotes, read, verdict } from './reader.js';
import { draw } from './poster.js';
const $ = (id) => document.getElementById(id), num = (n) => n.toLocaleString('en-IN'), pc = (n) => `${Math.round(n * 100)}%`;
const SAMPLES = {
  Loved: ['The Long Monsoon', 'An absolutely beautiful film. The two leads are superb together and the music stayed with me for days. It starts slowly, but the last half hour is wonderful and I left the hall smiling. Highly recommended.'],
  Hated: ['Galactic Cops 4', 'What a waste of two hours. The plot makes no sense, the jokes are painfully unfunny and the effects look cheap. The worst part is the script, which is lazy from start to finish. Avoid.'],
  Torn: ['The Clockmaker', 'I loved the music and the lead is brilliant, but the story is weak and the ending is a mess.'],
  'Fools it': ['Sunday Matinee', 'This isn\'t bad.'],
};
const SAYS = { good: 'Sounds like a good review', bad: 'Sounds like a bad review', unsure: 'Too close to call', none: 'Write a little more' };
let model, side = 'none';
function update() {
  const text = $('review').value, result = read(model, text), count = result.tokens.filter((t) => /[a-z]/.test(t.word)).length;
  side = verdict(result); const said = side === 'none' ? [] : side === 'unsure' ? [...quotes(text, result, 'good', 1), ...quotes(text, result, 'bad', 1)] : quotes(text, result, side);
  document.body.dataset.side = side; $('verdict').textContent = SAYS[side];
  const words = side === 'none' ? 'It needs a few words it knows.' : `${{ good: 'It leans good', bad: 'It leans bad', unsure: 'It can\'t tell' }[side]}${said.length ? ` because of ${said.map((q) => `“${q.words}”`).join(side === 'unsure' ? ' against ' : ', ')}.` : '.'}`;
  $('why').textContent = words + (side !== 'none' && count < 30 ? ` This is short, and on single sentences it's wrong about 1 time in 4.` : '');
  // The review again, with each word shaded by how hard it pulled.
  const top = Math.max(0.35, ...result.tokens.map((t) => Math.abs(t.pull))); let at = 0; const marked = [];
  for (const t of result.tokens) {
    marked.push(text.slice(at, t.from)); at = t.to; const piece = text.slice(t.from, t.to), force = Math.abs(t.pull) / top;
    if (force < 0.2) { marked.push(piece); continue; }
    const m = document.createElement('mark'); m.className = t.pull > 0 ? 'up' : 'down'; m.textContent = piece; m.style.setProperty('--force', `${Math.round(25 + force * 75)}%`); marked.push(m);
  }
  $('marked').replaceChildren(...marked, text.slice(at)); $('markedpart').hidden = side === 'none';
  const title = $('film').value.trim(); draw($('poster'), { side, title, quotes: said, learned: num(model.report.trained) });
  $('poster').setAttribute('aria-label', `Poster${title ? ` for ${title}` : ''}. ${said.map((q) => q.words).join('. ')}`);
  $('save').disabled = side === 'none';
}
function use([title, text]) { $('film').value = title; $('review').value = text; update(); }
$('samples').append(...Object.entries(SAMPLES).map(([name, s]) => Object.assign(document.createElement('button'), { type: 'button', textContent: name, onclick: () => use(s) })));
$('clear').onclick = () => { use(['', '']); $('review').focus(); };
$('save').onclick = () => $('poster').toBlob((b) => { const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(b), download: `${($('film').value.trim() || 'my review').replace(/[^\w -]+/g, '')} poster.png` }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); });
try {
  const [file] = await Promise.all([fetch('model.json').then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }), document.fonts.load('40px Bowlby'), document.fonts.load('40px SixCaps')]);
  model = open(file); const r = model.report;
  $('tested').textContent = `On ${num(r.tested)} reviews it had never seen, it was right ${pc(r.accuracy)} of the time. On single sentences that drops to ${pc(r.sentence)}. We also wrote ${r.tricky[1]} short, tricky lines, such as “Not a single dull moment”, and it got ${r.tricky[0]} right.`;
  $('film').oninput = $('review').oninput = update; use(SAMPLES.Loved);
} catch { $('verdict').textContent = 'The reader didn\'t load'; $('why').textContent = 'Check your connection and refresh the page.'; }
