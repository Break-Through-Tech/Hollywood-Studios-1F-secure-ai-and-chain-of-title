// Reproduce documentation statistics and figures without adding dependencies.
// Predictions come only from the existing extraction CLI, never from gold values.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
const root = fileURLToPath(new URL('../../', import.meta.url));
const out = resolve(root, 'docs/analysis');
mkdirSync(out, { recursive: true });
const report = JSON.parse(execFileSync(process.execPath,
  ['--experimental-strip-types', 'scripts/eval/evaluate-extractor.ts'], { cwd: root, encoding: 'utf8' }));
const cases = report.perCase.map(c => JSON.parse(readFileSync(resolve(root, 'data/eval/cases', c.id, 'gold.json'), 'utf8')));
const fields = Object.keys(report.perField);
const formats = {};
const tags = {};
const expected = Object.fromEntries(fields.map(f => [f, 0]));
for (const c of cases) {
  const format = Object.keys(c.inputs).sort().join(' + ');
  formats[format] = (formats[format] ?? 0) + 1;
  for (const tag of c.tags) tags[tag] = (tags[tag] ?? 0) + 1;
  for (const f of fields) expected[f] += c.expected[f].length;
}
const groups = Object.entries(formats).map(([format, count]) => {
  const ids = new Set(cases.filter(c => Object.keys(c.inputs).sort().join(' + ') === format).map(c => c.id));
  const totals = report.perCase.filter(c => ids.has(c.id)).flatMap(c => Object.values(c.fields))
    .reduce((a, b) => ({ tp: a.tp + b.tp, fp: a.fp + b.fp, fn: a.fn + b.fn }), { tp: 0, fp: 0, fn: 0 });
  return { format, cases: count, ...totals, precision: totals.tp / (totals.tp + totals.fp) || 0,
    recall: totals.tp / (totals.tp + totals.fn) || 0, f1: 2 * totals.tp / (2 * totals.tp + totals.fp + totals.fn) || 0 };
});
const summary = { cases: cases.length, inputFiles: cases.reduce((n, c) => n + Object.keys(c.inputs).length, 0),
  expectedEntries: Object.values(expected).reduce((a, b) => a + b, 0), formats, expected, tags, groups,
  creditsPerCase: cases.map(c => ({ id: c.id, entries: c.expected.credits.length })) };
writeFileSync(resolve(out, 'evaluation.json'), JSON.stringify(report, null, 2) + '\n');
writeFileSync(resolve(out, 'dataset-summary.json'), JSON.stringify(summary, null, 2) + '\n');
const esc = s => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
function chart(file, title, subtitle, rows, max, unit, note) {
  const height = 180 + rows.length * 43;
  const ticks = Array.from({ length: 5 }, (_, i) => max * i / 4);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="${height}" viewBox="0 0 960 ${height}" role="img" aria-labelledby="title desc">
<title id="title">${esc(title)}</title><desc id="desc">${esc(subtitle)}. ${rows.map(([k,v]) => esc(k) + ': ' + v).join('; ')}. ${esc(note)}</desc>
<rect width="960" height="${height}" fill="#f8fafc"/>
<g font-family="Arial, sans-serif" fill="#0f172a"><text x="28" y="35" font-size="23" font-weight="700">${esc(title)}</text>
<text x="28" y="62" font-size="14" fill="#475569">${esc(subtitle)}</text>
${ticks.map(t => `<line x1="${240+t/max*580}" x2="${240+t/max*580}" y1="80" y2="${88+rows.length*43}" stroke="#e2e8f0"/><text x="${240+t/max*580}" y="${110+rows.length*43}" text-anchor="middle" font-size="12">${Math.round(t)}</text>`).join('')}
${rows.map(([label, value], i) => `<text x="222" y="${105+i*43}" text-anchor="end" font-size="14">${esc(label)}</text><rect x="240" y="${86+i*43}" width="${value/max*580}" height="27" rx="4" fill="#2563eb"/><text x="${250+value/max*580}" y="${105+i*43}" font-size="14" font-weight="700">${value}${unit === '%' ? '%' : ''}</text>`).join('')}
<text x="530" y="${132+rows.length*43}" text-anchor="middle" font-size="12" fill="#475569">${esc(unit === '%' ? 'F1 score (%) — whole-entry matching' : unit)}</text>
<text x="28" y="${height-15}" font-size="13" fill="#334155">${esc(note)}</text></g></svg>`;
  writeFileSync(resolve(out, file), svg + '\n');
}
chart('input-formats.svg', 'Evaluation inputs: biography-heavy coverage', 'Mutually exclusive input combinations; all 30 synthetic cases are counted once.',
  Object.entries(formats).map(([k,v]) => [k.replace('creditList', 'credit list'),v]), 20, 'Number of cases', 'Text fixtures evaluate extraction; they do not measure PDF/DOCX parsing quality.');
chart('expected-fields.svg', 'Expected profile entries by field', `${summary.expectedEntries} manually labeled entries across eight categories; one list item counts as one entry.`,
  Object.entries(expected), 140, 'Number of gold entries', `Credits: ${expected.credits}/${summary.expectedEntries} entries (${(100*expected.credits/summary.expectedEntries).toFixed(1)}%); difficult credit extraction dominates the micro score.`);
chart('field-f1.svg', 'Full-dataset extraction performance', '30/30 cases; values rounded to two decimals. Zero-denominator metrics are reported as zero.',
  fields.map(f => [f, Number((report.perField[f].f1*100).toFixed(2))]), 100, '%', 'Awards extraction is absent; high biography F1 largely reflects copying supplied biography text.');
console.log(JSON.stringify({ ...summary, creditsPerCase: undefined, tags: undefined, overall: report.overall }, null, 2));
