// HanziForge — Reproducible Spatial Engine & Data Lookup Performance Benchmark
// Run: node scripts/run_benchmarks.mjs

const path = require('node:path');
const { performance } = require('node:perf_hooks');
const { installBrowserMock } = require('../tests/helpers/dom_mock');

const ROOT = path.resolve(__dirname, '..');

function percentile(sorted, p) {
  if (sorted.length === 0) return 0;
  const idx = Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length));
  return sorted[idx];
}

installBrowserMock();

const tLoadStart = performance.now();
require(path.join(ROOT, 'data/hanzi_data_runtime.js'));
require(path.join(ROOT, 'data/chinese_variants.js'));
require(path.join(ROOT, 'data/hsk_etymology.js'));
require(path.join(ROOT, 'data/sentences_db.js'));
require(path.join(ROOT, 'js/state.js'));
require(path.join(ROOT, 'js/app.js'));
require(path.join(ROOT, 'js/builder.js'));
const tLoadMs = performance.now() - tLoadStart;

// 1. Synergy Inverted Index Build + Query
const tSynStart = performance.now();
const compatRen = global.getCompatibleParts(['亻']);
const tSynMs = performance.now() - tSynStart;

// 2. SpatialGeometry.analyze() Latency across 2,000 operations (2-token, allograph, surround, 3-token)
const cases = [
  [{ id: '1', radical: '亻', x: 28, y: 50 }, { id: '2', radical: '木', x: 72, y: 50 }],
  [{ id: '1', radical: '水', x: 25, y: 50 }, { id: '2', radical: '胡', x: 75, y: 50 }],
  [{ id: '1', radical: '辶', x: 34, y: 62 }, { id: '2', radical: '文', x: 62, y: 36 }],
  [{ id: '1', radical: '木', x: 50, y: 26 }, { id: '2', radical: '木', x: 28, y: 70 }, { id: '3', radical: '木', x: 72, y: 70 }],
  [{ id: '1', radical: '氵', x: 22, y: 50 }, { id: '2', radical: '古', x: 50, y: 50 }, { id: '3', radical: '月', x: 78, y: 50 }]
];

const spatialTimes = [];
for (let i = 0; i < 2000; i++) {
  const sample = cases[i % cases.length];
  const t0 = performance.now();
  const res = global.SpatialGeometry.analyze(sample);
  const dt = performance.now() - t0;
  if (!res || !res.matchedCandidate) {
    throw new Error(`Benchmark sanity failure on case ${i % cases.length}`);
  }
  spatialTimes.push(dt);
}
spatialTimes.sort((a, b) => a - b);
const spatialMean = spatialTimes.reduce((s, x) => s + x, 0) / spatialTimes.length;
const spatialP95 = percentile(spatialTimes, 95);
const spatialP99 = percentile(spatialTimes, 99);
const spatialMax = spatialTimes[spatialTimes.length - 1];

// 3. Codex 8,669-recipe filter latency (50 searches)
const recipes = Object.values(global.CRAFTING_RECIPES_MAP || {});
const queries = ['木', 'minh', 'hưu', '氵', 'người'];
const codexTimes = [];
for (let i = 0; i < 50; i++) {
  const q = queries[i % queries.length];
  const t0 = performance.now();
  const matched = recipes.filter(rec => {
    const partsText = (rec.parts || []).join('');
    return (rec.character || '').includes(q) ||
      partsText.includes(q) ||
      (rec.sino_vietnamese || '').toLowerCase().includes(q) ||
      (rec.pinyin || '').toLowerCase().includes(q) ||
      (rec.meaning || '').toLowerCase().includes(q);
  });
  codexTimes.push(performance.now() - t0);
  if (matched.length === 0 && q === '木') {
    throw new Error('Codex filter sanity failure');
  }
}
codexTimes.sort((a, b) => a - b);
const codexMean = codexTimes.reduce((s, x) => s + x, 0) / codexTimes.length;
const codexP95 = percentile(codexTimes, 95);

console.log('=== HanziForge Runtime & Spatial Engine Benchmark ===');
console.log(`Node Version          : ${process.version}`);
console.log(`Runtime Data Loaded   : ${global.RADICALS_DATA.length} radicals, ${recipes.length} recipes, ${Object.keys(global.CHARACTERS_DB).length} chars`);
console.log(`Cold Boot Load Time   : ${tLoadMs.toFixed(2)} ms`);
console.log(`Synergy Index Build   : ${tSynMs.toFixed(2)} ms (亻 -> ${compatRen.size} compatible partners)`);
console.log(`Spatial Analyze (x2000): mean=${spatialMean.toFixed(4)} ms | p95=${spatialP95.toFixed(4)} ms | p99=${spatialP99.toFixed(4)} ms | max=${spatialMax.toFixed(4)} ms`);
console.log(`144 FPS Budget Check  : p99 (${spatialP99.toFixed(4)} ms) < 6.94 ms -> ${spatialP99 < 6.94 ? 'PASS' : 'FAIL'}`);
console.log(`Codex 8,669 Search (x50): mean=${codexMean.toFixed(2)} ms | p95=${codexP95.toFixed(2)} ms`);
