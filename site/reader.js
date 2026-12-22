// Reads a review the same way tools/train.py does: single words and pairs of words, each with a learned weight.
const TOKEN = /[a-z]+(?:'[a-z]+)?|[!?]|\d+(?:\/\d+)?/g;
export function open(file) {
  const words = new Map();
  for (const row of file.words.split(';')) { const [w, rarity, weight] = row.split(','); words.set(w, [rarity / 100, weight / 100]); }
  return { words, start: file.start, report: file.report };
}
export function tokens(text) { return [...text.toLowerCase().replaceAll('’', "'").matchAll(TOKEN)].map((m) => ({ word: m[0], from: m.index, to: m.index + m[0].length, pull: 0 })); }

/** chance: how likely the review is good, 0 to 1. pull on each token: how far it moved the answer, positive for good. */
export function read(model, text) {
  const list = tokens(text), seen = new Map();
  const note = (key, ...at) => { if (model.words.has(key)) seen.set(key, [...(seen.get(key) || []), at]); };
  list.forEach((t, i) => { note(t.word, i); if (i) note(`${list[i - 1].word} ${t.word}`, i - 1, i); });
  const length = Math.sqrt([...seen.keys()].reduce((n, k) => n + model.words.get(k)[0] ** 2, 0)) || 1;
  let score = model.start;
  for (const [key, places] of seen) {
    const [rarity, weight] = model.words.get(key), push = rarity * weight / length; score += push;
    // A repeated word counts once, so its places share the push. A pair shares it between its two words.
    for (const at of places) for (const i of at) list[i].pull += push / places.length / at.length;
  }
  return { chance: 1 / (1 + Math.exp(-score)), tokens: list, known: seen.size };
}
export const verdict = ({ chance, known }) => (known < 2 ? 'none' : chance >= 0.7 ? 'good' : chance <= 0.3 ? 'bad' : 'unsure');

const SMALL = new Set("a an the and or of to in on at by for with from as is was were are be been it its it's this that these those i i've i'm my me we our you your he she his her they their them have has had do does did will would could should so but if than then there which who what when film movie all one also just about into some two three four part any every more very really".split(' '));
const DENIES = /^(not|no|never|nothing|nobody|without|hardly|cannot|.*n't)$/;
/** The strongest short phrases for one side, in the writer's own words. */
export function quotes(text, { tokens: list }, side, most = 3) {
  const sign = side === 'bad' ? -1 : 1, taken = new Set(), out = [];
  const near = (a, b) => /^[\s,'’-]*$/.test(text.slice(list[a].to, list[b].from));
  const order = list.map((t, i) => [t.pull * sign, i]).filter(([p, i]) => p > 0.08 && /[a-z]/.test(list[i].word) && !SMALL.has(list[i].word)).sort((a, b) => b[0] - a[0]);
  for (const [, i] of order) {
    if (out.length === most) break; if (taken.has(i)) continue;
    let a = i, b = i;
    const joins = (k, next) => k >= 0 && k < list.length && !taken.has(k) && /[a-z]/.test(list[k].word) && near(Math.min(k, next), Math.max(k, next)) && (list[k].pull * sign > 0.05 || DENIES.test(list[k].word));
    while (b - a < 3) { if (joins(a - 1, a)) a--; else if (joins(b + 1, b)) b++; else break; }
    while (a < i && SMALL.has(list[a].word)) a++;
    while (b > i && SMALL.has(list[b].word)) b--;
    const words = text.slice(list[a].from, list[b].to).replace(/\s+/g, ' ');
    if (out.some((q) => q.words.toLowerCase() === words.toLowerCase())) continue;
    for (let k = a; k <= b; k++) taken.add(k);
    out.push({ words, pull: list.slice(a, b + 1).reduce((n, t) => n + t.pull, 0) });
  }
  return out;
}
