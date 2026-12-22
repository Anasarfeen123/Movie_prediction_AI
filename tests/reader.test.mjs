import assert from 'node:assert/strict'; import test from 'node:test'; import { readFileSync } from 'node:fs';
import { open, quotes, read, verdict } from '../site/reader.js';
const json = (p) => JSON.parse(readFileSync(new URL(p, import.meta.url))), model = open(json('../site/model.json'));
test('the page gives the same answers as the training script', () => {
  for (const [text, chance] of json('answers.json')) assert.ok(Math.abs(read(model, text).chance - chance) < 0.02, `${text.slice(0, 60)}: ${read(model, text).chance} not ${chance}`);
});
test('the score on tricky lines is the one the page quotes', () => {
  const lines = json('tricky.json'); assert.equal(lines.filter(([t, good]) => (read(model, t).chance > 0.5) === !!good).length, model.report.tricky[0]);
});
test('clear reviews get clear answers, and nonsense gets none', () => {
  assert.equal(verdict(read(model, 'An absolutely wonderful film with superb acting.')), 'good');
  assert.equal(verdict(read(model, 'A boring, lazy script and awful acting. Avoid.')), 'bad');
  for (const t of ['', '   ', 'zzqx', '你好']) assert.equal(verdict(read(model, t)), 'none');
});
test('the pulls add up to the answer', () => {
  const r = read(model, 'Great cast, great music, but a boring and boring story.'), sum = r.tokens.reduce((n, t) => n + t.pull, model.start);
  assert.ok(Math.abs(1 / (1 + Math.exp(-sum)) - r.chance) < 1e-9);
});
test('quotes are the writer\'s own words, never repeated, four words at most', () => {
  const text = 'What a waste of time. The WORST script, truly awful, not funny at all, awful.', list = quotes(text, read(model, text), 'bad');
  assert.ok(list.length > 1); assert.equal(new Set(list.map((q) => q.words.toLowerCase())).size, list.length);
  for (const { words, pull } of list) { assert.ok(text.includes(words)); assert.ok(words.split(' ').length <= 4); assert.ok(pull < 0); }
});
