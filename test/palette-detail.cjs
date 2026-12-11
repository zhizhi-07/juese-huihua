const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const source = path.resolve(process.argv[2] || path.join(__dirname, '../js/pixel-import.js'));
class ImageData {
  constructor(w, h) { this.width = w; this.height = h; this.data = new Uint8ClampedArray(w * h * 4); }
}
const sandbox = { window: {}, ImageData, document: { addEventListener() {} } };
sandbox.window = sandbox;
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(source, 'utf8'), sandbox, { filename: source });
const PE = sandbox.PE;
function image(colors) {
  const result = new ImageData(colors.length, 1);
  colors.forEach((c, i) => result.data.set([...c.slice(0, 3), c[3] ?? 255], i * 4));
  return result;
}
function rgb(result, i = 0) { return [...result.data.slice(i * 4, i * 4 + 3)]; }
function count(result) {
  const colors = new Set();
  for (let i = 0; i < result.width; i++) if (result.data[i * 4 + 3]) colors.add(rgb(result, i).join(','));
  return colors.size;
}
const palette = PE.otterisk96.map(c => [...c]);
const report = { source, palette: palette.length, modes: {} };
for (const fn of ['adaptOtterisk96', 'adaptOtterisk96Cozy']) {
  const all = image(palette);
  PE[fn](all);
  const exact = palette.filter((c, i) => c.join(',') === rgb(all, i).join(',')).length;
  const rare = image([...Array.from({ length: 100 }, () => palette[40]), palette[41], palette[1]]);
  PE[fn](rare);
  const alpha = image([[90, 110, 115, 73], [11, 22, 33, 0]]);
  PE[fn](alpha);
  let contextualChanges = 0;
  for (let i = 0; i < 200; i++) {
    const a = [60 + i % 130, 90 + i % 110, 100 + i % 100];
    const b = a.map(v => v + 8);
    const solo = PE[fn](image([a]));
    const mixed = PE[fn](image([...Array.from({ length: 80 }, () => b), a]));
    if (rgb(solo).join(',') !== rgb(mixed, 80).join(',')) contextualChanges++;
  }
  report.modes[fn] = { exact, outputColors: count(all), rareAccent: rgb(rare, 100), darkDetail: rgb(rare, 101), contextualChanges, alpha: [...alpha.data] };
}
console.log(JSON.stringify(report, null, 2));
if (process.argv.includes('--observe')) process.exit(0);
for (const [fn, r] of Object.entries(report.modes)) {
  assert.equal(r.exact, 96, `${fn}: legal palette colors stay exact`);
  assert.equal(r.outputColors, 96, `${fn}: no automatic reduction to a smaller palette`);
  assert.deepEqual(r.rareAccent, palette[41], `${fn}: single-pixel accent survives`);
  assert.deepEqual(r.darkDetail, palette[1], `${fn}: dark detail is not forced into outline color`);
  // Direct mapping remains context-free; strict structure mode intentionally uses nearby SOURCE pixels.
  if(fn==='adaptOtterisk96')assert.equal(r.contextualChanges, 0, `${fn}: direct mapping is context-free`);
  assert.equal(r.alpha[3], 73);
  assert.deepEqual(r.alpha.slice(4), [11, 22, 33, 0]);
}
const explicit = PE.adaptOtterisk96Cozy(image(palette), 8);
assert.equal(count(explicit), 8, 'explicit reduction remains opt-in');
const direct = PE.adaptOtterisk96(image(palette));
const original = image(palette);
assert.deepEqual(direct.data, original.data);
console.log('PASS: 96 exact colors, dark shades, rare accents, context-free direct mapping, alpha and explicit 8-color reduction; structure mode tested by palette-strict.cjs.');
