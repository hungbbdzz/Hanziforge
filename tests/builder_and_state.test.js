const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { installBrowserMock } = require('./helpers/dom_mock');

const ROOT = path.resolve(__dirname, '..');

function setupCleanEnv() {
  const env = installBrowserMock();
  const capturedToasts = [];
  global.soundEngine = {
    playTap() {},
    playSuccess() {},
    playError() {},
    speakChinese() {}
  };

  require(path.join(ROOT, 'data/hanzi_data_runtime.js'));
  require(path.join(ROOT, 'data/chinese_variants.js'));
  require(path.join(ROOT, 'data/hsk_etymology.js'));
  require(path.join(ROOT, 'data/sentences_db.js'));
  require(path.join(ROOT, 'js/state.js'));
  require(path.join(ROOT, 'js/app.js'));
  require(path.join(ROOT, 'js/builder.js'));

  const origToast = global.showToast;
  global.showToast = (msg, type) => {
    capturedToasts.push({ msg, type });
    if (origToast) origToast(msg, type);
  };

  return { env, capturedToasts };
}

test('HanziBuilder: crafts valid character, unlocks state, and supports recursive crafting', () => {
  const { capturedToasts } = setupCleanEnv();
  const builder = new global.HanziBuilder();

  builder.clearCanvas(false);
  // Step 1: 人 + 人 -> 从
  builder.addTokenToCanvas('人', 'Nhân', 'rén', 28, 50);
  builder.addTokenToCanvas('人', 'Nhân', 'rén', 72, 50);

  assert.equal(builder.canvasTokens.length, 2);
  assert.ok(builder.currentCraftedChar);
  assert.equal(builder.currentCraftedChar.character, '从');
  assert.ok(global.appState.isCompleted('从'));

  // Step 2: Claim onto board and combine 从 (bottom) with 人 (top) -> 众 (recursive crafting)
  builder.playFusionMorphAnimation = (ch, cb) => { if (cb) cb(); };
  builder.claimCraftedCharacter();

  assert.equal(builder.canvasTokens.length, 1);
  assert.equal(builder.canvasTokens[0].radical, '从');

  // Reposition 从 to bottom and place 人 on top
  builder.canvasTokens[0].x = 50;
  builder.canvasTokens[0].y = 72;
  builder.addTokenToCanvas('人', 'Nhân', 'rén', 50, 28);

  assert.ok(builder.currentCraftedChar);
  assert.equal(builder.currentCraftedChar.character, '众');
  assert.ok(capturedToasts.some(t => t.type === 'success' && t.msg.includes('众')));
});

test('HanziBuilder: enforces max 3 tokens limit on quickPlace, drop, and clone + undo error guard', () => {
  const { capturedToasts } = setupCleanEnv();
  const builder = new global.HanziBuilder();
  builder.clearCanvas(false);
  builder.undoStack = [];
  builder.updateUndoButtonState();

  // Error case 1: Undo on empty stack shows info toast and does not mutate canvas
  builder.undoLastAction();
  assert.ok(capturedToasts.some(t => t.type === 'info' && t.msg.includes('hoàn tác')));

  // Place 3 tokens
  builder.quickPlaceFromPalette({ character: '木', name: 'Mộc', pinyin: 'mù' });
  builder.quickPlaceFromPalette({ character: '木', name: 'Mộc', pinyin: 'mù' });
  builder.quickPlaceFromPalette({ character: '木', name: 'Mộc', pinyin: 'mù' });
  assert.equal(builder.canvasTokens.length, 3);

  // Error case 2: 4th token blocked in quickPlaceFromPalette
  builder.quickPlaceFromPalette({ character: '火', name: 'Hỏa', pinyin: 'huǒ' });
  assert.equal(builder.canvasTokens.length, 3);
  assert.ok(capturedToasts.some(t => t.type === 'warning' && t.msg.includes('Tối đa 3')));

  // Error case 3: 4th token blocked in handleCanvasDrop
  const dropCountBefore = capturedToasts.length;
  builder.handleCanvasDrop({
    clientX: 200,
    clientY: 200,
    dataTransfer: {
      getData: () => JSON.stringify({ source: 'palette', radical: '日', name: 'Nhật', pinyin: 'rì' })
    }
  });
  assert.equal(builder.canvasTokens.length, 3);
  assert.ok(capturedToasts.slice(dropCountBefore).some(t => t.type === 'warning'));

  // Error case 4: 4th token blocked on right-click contextmenu clone
  const cloneCountBefore = capturedToasts.length;
  builder.canvasTokens[0].el.dispatchEvent({ type: 'contextmenu' });
  assert.equal(builder.canvasTokens.length, 3);
  assert.ok(capturedToasts.slice(cloneCountBefore).some(t => t.type === 'warning'));

  // Undo restores previous 2-token state cleanly
  builder.undoLastAction();
  assert.equal(builder.canvasTokens.length, 2);
});

test('HanziBuilder: detects reversed placement and flips tokens into valid character', () => {
  setupCleanEnv();
  const builder = new global.HanziBuilder();
  builder.clearCanvas(false);

  // Place 木 on left (28,50) and 亻 on right (72,50) — reversed for 休
  builder.addTokenToCanvas('木', 'Mộc', 'mù', 28, 50);
  builder.addTokenToCanvas('亻', 'Nhân đứng', 'rén', 72, 50);

  assert.equal(builder.currentCraftedChar, null);
  assert.ok(builder.lastReversedChar);
  assert.equal(builder.lastReversedChar.character, '休');

  builder.flipCanvasPositions();
  assert.ok(builder.currentCraftedChar);
  assert.equal(builder.currentCraftedChar.character, '休');
});

test('StateStore: XP idempotency, level formula, streak calculation, and safe JSON import/export', () => {
  setupCleanEnv();
  const store = new global.StateStore();
  store.resetProgress();

  const initialXp = store.state.xp;
  assert.equal(store.markCharacterCompleted('休'), true);
  assert.equal(store.state.xp, initialXp + 25);
  // Duplicate completion must not award duplicate XP
  assert.equal(store.markCharacterCompleted('char_休'), false);
  assert.equal(store.state.xp, initialXp + 25);

  assert.equal(store.markRadicalLearned('火'), true);
  assert.equal(store.markRadicalLearned('火'), false);

  store.state.xp = 245;
  assert.deepEqual(store.getUserLevel(), { level: 3, currentLevelXp: 45, nextLevelXp: 100 });

  // Streak: consecutive day increments streak & grants +15 XP
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const yStr = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, '0')}-${String(yesterday.getDate()).padStart(2, '0')}`;
  store.state.lastActiveDate = yStr;
  store.state.streakDays = 4;
  store.state.xp = 100;
  store.checkStreak();
  assert.equal(store.state.streakDays, 5);
  assert.equal(store.state.xp, 115);

  // Streak: gap >= 2 days resets streak to 1
  const threeDaysAgo = new Date();
  threeDaysAgo.setDate(threeDaysAgo.getDate() - 3);
  store.state.lastActiveDate = `${threeDaysAgo.getFullYear()}-${String(threeDaysAgo.getMonth() + 1).padStart(2, '0')}-${String(threeDaysAgo.getDate()).padStart(2, '0')}`;
  store.checkStreak();
  assert.equal(store.state.streakDays, 1);

  // Import validation & error cases
  const origConsoleErr = console.error;
  console.error = () => {};
  try {
    assert.equal(store.importSaveFile('{broken json').success, false);
    assert.equal(store.importSaveFile('[]').success, false);
    assert.equal(store.importSaveFile('null').success, false);
  } finally {
    console.error = origConsoleErr;
  }

  const res = store.importSaveFile(JSON.stringify({
    saveData: {
      xp: -500,
      streakDays: 0,
      scriptMode: 'invalid_mode',
      completedCharacters: ['char_明', 123, 'char_明'],
      learnedRadicals: ['木', null]
    }
  }));
  assert.equal(res.success, true);
  assert.equal(store.state.xp, 0);
  assert.equal(store.state.streakDays, 1);
  assert.equal(store.state.scriptMode, 'simplified');
  assert.deepEqual(store.state.completedCharacters, ['char_明']);
  assert.deepEqual(store.state.learnedRadicals, ['木']);
});

test('Linguistic helpers: numbered Pinyin tone marks and Trad/Simp conversion', () => {
  setupCleanEnv();
  assert.equal(global.convertNumberedPinyinToAccents('yi1 zui4'), 'yī zuì');
  assert.equal(global.convertNumberedPinyinToAccents('lv4 nu:3'), 'lǜ nǚ');
  assert.equal(global.convertNumberedPinyinToAccents('hao3'), 'hǎo');
  assert.equal(global.convertNumberedPinyinToAccents(''), '');

  const pair = global.getTradSimpPair('国');
  assert.equal(pair.simplified, '国');
  assert.equal(pair.traditional, '國');
  assert.equal(pair.isDifferent, true);
});
