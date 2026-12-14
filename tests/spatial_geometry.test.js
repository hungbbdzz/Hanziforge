const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { installBrowserMock } = require('./helpers/dom_mock');

const ROOT = path.resolve(__dirname, '..');

function loadBuilderEnv() {
  installBrowserMock();
  require(path.join(ROOT, 'data/hanzi_data_runtime.js'));
  require(path.join(ROOT, 'data/chinese_variants.js'));
  require(path.join(ROOT, 'data/hsk_etymology.js'));
  require(path.join(ROOT, 'data/sentences_db.js'));
  require(path.join(ROOT, 'js/state.js'));
  require(path.join(ROOT, 'js/app.js'));
  require(path.join(ROOT, 'js/builder.js'));
}

loadBuilderEnv();

test('SpatialGeometry: 2-token LEFT_RIGHT & TOP_BOTTOM primary crafting flows', () => {
  const xiu = global.SpatialGeometry.analyze([
    { id: 't1', radical: '亻', x: 28, y: 50 },
    { id: 't2', radical: '木', x: 72, y: 50 }
  ]);
  assert.equal(xiu.layout, 'LEFT_RIGHT');
  assert.ok(xiu.matchedCandidate);
  assert.equal(xiu.matchedCandidate.character, '休');

  const ming = global.SpatialGeometry.analyze([
    { id: 't1', radical: '日', x: 30, y: 50 },
    { id: 't2', radical: '月', x: 70, y: 50 }
  ]);
  assert.equal(ming.layout, 'LEFT_RIGHT');
  assert.equal(ming.matchedCandidate.character, '明');

  const gu = global.SpatialGeometry.analyze([
    { id: 't1', radical: '十', x: 50, y: 28 },
    { id: 't2', radical: '口', x: 50, y: 72 }
  ]);
  assert.equal(gu.layout, 'TOP_BOTTOM');
  assert.equal(gu.matchedCandidate.character, '古');

  const an = global.SpatialGeometry.analyze([
    { id: 't1', radical: '宀', x: 50, y: 25 },
    { id: 't2', radical: '女', x: 50, y: 75 }
  ]);
  assert.equal(an.layout, 'TOP_BOTTOM');
  assert.equal(an.matchedCandidate.character, '安');
});

test('SpatialGeometry: positional allograph equivalence (人↔亻, 水↔氵, 手↔扌)', () => {
  const xiuViaRen = global.SpatialGeometry.analyze([
    { id: 't1', radical: '人', x: 25, y: 50 },
    { id: 't2', radical: '木', x: 75, y: 50 }
  ]);
  assert.equal(xiuViaRen.layout, 'LEFT_RIGHT');
  assert.equal(xiuViaRen.matchedCandidate?.character, '休');

  const huViaShui = global.SpatialGeometry.analyze([
    { id: 't1', radical: '水', x: 25, y: 50 },
    { id: 't2', radical: '胡', x: 75, y: 50 }
  ]);
  assert.equal(huViaShui.layout, 'LEFT_RIGHT');
  assert.equal(huViaShui.matchedCandidate?.character, '湖');

  const anViaShou = global.SpatialGeometry.analyze([
    { id: 't1', radical: '手', x: 25, y: 50 },
    { id: 't2', radical: '安', x: 75, y: 50 }
  ]);
  assert.equal(anViaShou.layout, 'LEFT_RIGHT');
  assert.equal(anViaShou.matchedCandidate?.character, '按');
});

test('SpatialGeometry: surround & overlaid IDS layouts with proximity gates', () => {
  const guo = global.SpatialGeometry.analyze([
    { id: 't1', radical: '囗', x: 46, y: 48 },
    { id: 't2', radical: '玉', x: 54, y: 52 }
  ]);
  assert.equal(guo.layout, 'SURROUND');
  assert.equal(guo.matchedCandidate?.character, '国');

  const shan = global.SpatialGeometry.analyze([
    { id: 't1', radical: '门', x: 50, y: 42 },
    { id: 't2', radical: '人', x: 50, y: 58 }
  ]);
  assert.equal(shan.layout, 'SURROUND_TOP');
  assert.equal(shan.matchedCandidate?.character, '闪');

  const zhe = global.SpatialGeometry.analyze([
    { id: 't1', radical: '辶', x: 34, y: 62 },
    { id: 't2', radical: '文', x: 62, y: 36 }
  ]);
  assert.equal(zhe.layout, 'SURROUND_BOTTOMLEFT');
  assert.equal(zhe.matchedCandidate?.character, '这');

  const bing = global.SpatialGeometry.analyze([
    { id: 't1', radical: '疒', x: 38, y: 38 },
    { id: 't2', radical: '丙', x: 60, y: 60 }
  ]);
  assert.equal(bing.layout, 'SURROUND_TOPLEFT');
  assert.equal(bing.matchedCandidate?.character, '病');

  const bao = global.SpatialGeometry.analyze([
    { id: 't1', radical: '勹', x: 64, y: 36 },
    { id: 't2', radical: '巳', x: 38, y: 62 }
  ]);
  assert.equal(bao.layout, 'SURROUND_TOPRIGHT');
  assert.equal(bao.matchedCandidate?.character, '包');

  const xiong = global.SpatialGeometry.analyze([
    { id: 't1', radical: '凵', x: 50, y: 62 },
    { id: 't2', radical: '乂', x: 50, y: 42 }
  ]);
  assert.equal(xiong.layout, 'SURROUND_BOTTOM');
  assert.equal(xiong.matchedCandidate?.character, '凶');

  const jiang = global.SpatialGeometry.analyze([
    { id: 't1', radical: '匚', x: 40, y: 50 },
    { id: 't2', radical: '斤', x: 60, y: 50 }
  ]);
  assert.equal(jiang.layout, 'SURROUND_LEFT');
  assert.equal(jiang.matchedCandidate?.character, '匠');

  const dong = global.SpatialGeometry.analyze([
    { id: 't1', radical: '七', x: 48, y: 48 },
    { id: 't2', radical: '小', x: 52, y: 52 }
  ]);
  assert.equal(dong.layout, 'OVERLAID');
  assert.equal(dong.matchedCandidate?.character, '东');
});

test('SpatialGeometry: 3-token layouts (TRIANGLE_PYRAMID, THREE_PART_H, THREE_PART_V) & collinear guard', () => {
  const sen = global.SpatialGeometry.analyze([
    { id: 't1', radical: '木', x: 50, y: 26 },
    { id: 't2', radical: '木', x: 28, y: 70 },
    { id: 't3', radical: '木', x: 72, y: 70 }
  ]);
  assert.equal(sen.layout, 'TRIANGLE_PYRAMID');
  assert.equal(sen.matchedCandidate?.character, '森');

  // Collinear vertical stack of 木+木+木 must NOT falsely trigger TRIANGLE_PYRAMID
  const collinearVerticalWood = global.SpatialGeometry.analyze([
    { id: 't1', radical: '木', x: 50, y: 20 },
    { id: 't2', radical: '木', x: 50, y: 50 },
    { id: 't3', radical: '木', x: 50, y: 80 }
  ]);
  assert.notEqual(collinearVerticalWood.layout, 'TRIANGLE_PYRAMID');
  assert.equal(collinearVerticalWood.matchedCandidate, undefined);

  // Collinear horizontal row of 木+木+木 must NOT falsely trigger TRIANGLE_PYRAMID
  const collinearHorizontalWood = global.SpatialGeometry.analyze([
    { id: 't1', radical: '木', x: 20, y: 50 },
    { id: 't2', radical: '木', x: 50, y: 50 },
    { id: 't3', radical: '木', x: 80, y: 50 }
  ]);
  assert.notEqual(collinearHorizontalWood.layout, 'TRIANGLE_PYRAMID');
  assert.equal(collinearHorizontalWood.matchedCandidate, undefined);

  const hu = global.SpatialGeometry.analyze([
    { id: 't1', radical: '氵', x: 22, y: 50 },
    { id: 't2', radical: '古', x: 50, y: 50 },
    { id: 't3', radical: '月', x: 78, y: 50 }
  ]);
  assert.equal(hu.layout, 'THREE_PART_H');
  assert.equal(hu.matchedCandidate?.character, '湖');

  // Vertical stack of 氵, 古, 月 must NOT falsely match THREE_PART_H
  const huWrongVertical = global.SpatialGeometry.analyze([
    { id: 't1', radical: '氵', x: 50, y: 20 },
    { id: 't2', radical: '古', x: 50, y: 50 },
    { id: 't3', radical: '月', x: 50, y: 80 }
  ]);
  assert.equal(huWrongVertical.layout, 'THREE_PART_V');
  assert.equal(huWrongVertical.matchedCandidate, undefined);

  const liu = global.SpatialGeometry.analyze([
    { id: 't1', radical: '亠', x: 50, y: 22 },
    { id: 't2', radical: '厶', x: 50, y: 50 },
    { id: 't3', radical: '川', x: 50, y: 78 }
  ]);
  assert.equal(liu.layout, 'THREE_PART_V');
  assert.equal(liu.matchedCandidate?.character, '㐬');
});

test('SpatialGeometry: boundary and error cases (0, 1, 4 tokens, distance gate, reversed order)', () => {
  assert.equal(global.SpatialGeometry.analyze([]).layout, null);
  assert.equal(global.SpatialGeometry.analyze([{ id: 't1', radical: '木', x: 50, y: 50 }]).layout, null);
  assert.equal(global.SpatialGeometry.analyze([
    { id: '1', radical: '木', x: 10, y: 10 },
    { id: '2', radical: '木', x: 30, y: 30 },
    { id: '3', radical: '木', x: 50, y: 50 },
    { id: '4', radical: '木', x: 70, y: 70 }
  ]).layout, null);

  // Reversed left/right placement (木 on left, 亻 on right) should NOT match 休 directly
  const reversed = global.SpatialGeometry.analyze([
    { id: 't1', radical: '木', x: 25, y: 50 },
    { id: 't2', radical: '亻', x: 75, y: 50 }
  ]);
  assert.equal(reversed.layout, 'LEFT_RIGHT');
  assert.equal(reversed.matchedCandidate, undefined);

  // Surround pair placed too far apart (dist > 42) falls back to geometric layout without matching surround
  const tooFar = global.SpatialGeometry.analyze([
    { id: 't1', radical: '囗', x: 15, y: 50 },
    { id: 't2', radical: '玉', x: 85, y: 50 }
  ]);
  assert.equal(tooFar.layout, 'LEFT_RIGHT');
  assert.equal(tooFar.matchedCandidate, undefined);
});

test('Smart Synergy Inverted Index & Near-Complete Hints', () => {
  const compatibleWithRen = global.getCompatibleParts(['亻']);
  assert.ok(compatibleWithRen.has('木'), '亻 should list 木 as compatible');
  assert.ok(compatibleWithRen.has('言'), '亻 should list 言 as compatible');

  const compatibleTwo = global.getCompatibleParts(['氵', '古']);
  assert.ok(compatibleTwo.has('月'), '氵+古 should highlight 月 for 湖');

  const hints = global.getNearCompleteHints(['氵', '古']);
  assert.ok(hints.some(h => h.targetChar === '湖' && h.missingPart === '月'));
});
