const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { installBrowserMock } = require('./helpers/dom_mock');

const ROOT = path.resolve(__dirname, '..');
installBrowserMock();
require(path.join(ROOT, 'data/hanzi_data_runtime.js'));
require(path.join(ROOT, 'data/chinese_variants.js'));
require(path.join(ROOT, 'data/hsk_etymology.js'));
require(path.join(ROOT, 'js/app.js'));
require(path.join(ROOT, 'data/sentences_db.js'));

test('Data Quality: RADICALS_DATA meets 214+ KangXi radical & variant schema criteria', () => {
  const rads = global.RADICALS_DATA;
  assert.ok(Array.isArray(rads));
  assert.ok(rads.length >= 214, `Expected >= 214 radicals, got ${rads.length}`);

  const seenChars = new Set();
  for (const r of rads) {
    assert.ok(r.character && typeof r.character === 'string', 'Radical missing character');
    assert.ok(r.name && typeof r.name === 'string', `Radical ${r.character} missing Sino-Vietnamese name`);
    assert.ok(Number.isInteger(r.stroke_count) && r.stroke_count >= 1, `Radical ${r.character} invalid stroke_count`);
    seenChars.add(r.character);
  }
  assert.equal(seenChars.size, rads.length, 'Radicals dataset should not contain duplicate characters');
});

test('Data Quality: CRAFTING_RECIPES_MAP meets 8,660+ recipe integrity & layout schema criteria', () => {
  const recipes = global.CRAFTING_RECIPES_MAP;
  const entries = Object.entries(recipes);
  assert.ok(entries.length >= 8660, `Expected >= 8,660 recipes, got ${entries.length}`);

  const validLayouts = new Set([
    'LEFT_RIGHT', 'TOP_BOTTOM', 'SURROUND', 'SURROUND_TOP',
    'SURROUND_BOTTOM', 'SURROUND_LEFT', 'SURROUND_TOPLEFT',
    'SURROUND_TOPRIGHT', 'SURROUND_BOTTOMLEFT', 'OVERLAID',
    'THREE_PART_H', 'THREE_PART_V', 'TRIANGLE_PYRAMID'
  ]);

  let withMeaning = 0;
  for (const [key, rec] of entries) {
    assert.ok(rec.character && typeof rec.character === 'string', `Recipe ${key} missing character`);
    assert.ok(validLayouts.has(rec.layout), `Recipe ${key} invalid layout ${rec.layout}`);
    assert.ok(Array.isArray(rec.parts) && rec.parts.length >= 2 && rec.parts.length <= 3, `Recipe ${key} invalid parts length`);
    if (rec.meaning && rec.meaning.trim().length > 0) withMeaning++;
  }
  const coverage = withMeaning / entries.length;
  assert.ok(coverage >= 0.99, `Expected >= 99% recipe meaning coverage, got ${(coverage * 100).toFixed(2)}%`);
});

test('Data Quality: CHARACTERS_DB reaches >= 99% Vietnamese definition coverage without raw ASS/HTML noise', () => {
  const db = global.CHARACTERS_DB;
  const chars = Object.values(db);
  assert.equal(chars.length, 9574, `Expected 9,574 characters, got ${chars.length}`);

  let withViMeaning = 0;
  let dirtyTags = 0;
  for (const c of chars) {
    const m = (c.meaning || '').trim();
    if (m.length > 0) withViMeaning++;
    if (/\{\\fn|<script|<img/i.test(m)) dirtyTags++;
  }

  const coverage = withViMeaning / chars.length;
  assert.ok(coverage >= 0.99, `Expected >= 99% Vietnamese meaning coverage, got ${(coverage * 100).toFixed(2)}%`);
  assert.equal(dirtyTags, 0, 'CHARACTERS_DB should contain zero subtitle ASS or HTML tags');
});

test('Data Quality: sentences_db provides clean CN-VI sentences without subtitle/HTML tags', () => {
  const curated = global.SENTENCES_DB;
  const keys = Object.keys(curated);
  assert.ok(keys.length >= 20);

  for (const k of keys) {
    const list = curated[k];
    assert.ok(Array.isArray(list) && list.length >= 1);
    for (const s of list) {
      assert.ok(s.zh && s.vi, `Sentence for ${k} missing zh/vi`);
      assert.equal(/\{\\fn|<[^>]+>/i.test(s.zh + s.vi), false, `Dirty tag in sentence for ${k}`);
    }
  }

  // Dynamic fallback synthesis for character in CHARACTERS_DB
  const dynamic = global.getSentencesForCharacter('湖');
  assert.ok(Array.isArray(dynamic) && dynamic.length >= 1);
  assert.ok(dynamic.every(s => s.zh && s.vi));
});
