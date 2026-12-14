const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { installBrowserMock } = require('./helpers/dom_mock');

const ROOT = path.resolve(__dirname, '..');

function loadSafetyEnv() {
  const env = installBrowserMock();
  require(path.join(ROOT, 'data/hanzi_data_runtime.js'));
  require(path.join(ROOT, 'data/chinese_variants.js'));
  require(path.join(ROOT, 'js/state.js'));
  require(path.join(ROOT, 'js/app.js'));
  require(path.join(ROOT, 'js/radicals.js'));
  return env;
}

test('Safety Audit: RadicalExplorer escapes XSS payload in empty search output', () => {
  const env = loadSafetyEnv();
  const explorer = new global.RadicalExplorer();
  const payload = '<img src=x onerror="alert(1)">';
  explorer.searchQuery = payload;
  explorer.render();

  const html = env.elementsById.get('radicals-grid-container').innerHTML;
  assert.equal(html.includes('<img'), false, 'Raw <img tag must not appear in rendered HTML');
  assert.ok(html.includes('&lt;img'), 'Search query should be HTML-escaped');
});

test('Safety Audit: showToast renders user/error strings via textContent without HTML parsing', () => {
  const env = loadSafetyEnv();
  const payload = '<script>window.__xss=1</script>';
  global.showToast(payload, 'error');

  const container = env.elementsById.get('toast-container');
  assert.equal(container.children.length, 1);
  const toast = container.children[0];
  assert.equal(toast.innerHTML, '', 'Toast must not interpolate raw HTML via innerHTML');
  assert.equal(toast.children[1].textContent, payload);
});

test('Safety Audit: StateStore.importSaveFile blocks prototype pollution and oversized payloads', () => {
  loadSafetyEnv();
  const store = new global.StateStore();

  const maliciousJson = '{"saveData":{"__proto__":{"polluted":true},"flashcardProgress":{"__proto__":"bad","char_休":"mastered"}}}';
  const res = store.importSaveFile(maliciousJson);
  assert.equal(res.success, true);
  assert.equal(({}).polluted, undefined, 'Object.prototype must not be polluted');
  assert.equal(Object.prototype.hasOwnProperty.call(store.state.flashcardProgress, '__proto__'), false);
  assert.equal(store.state.flashcardProgress.char_休, 'mastered');

  const huge = 'x'.repeat(2 * 1024 * 1024 + 10);
  const origConsoleErr = console.error;
  console.error = () => {};
  let hugeRes;
  try {
    hugeRes = store.importSaveFile(huge);
  } finally {
    console.error = origConsoleErr;
  }
  assert.equal(hugeRes.success, false);
});

test('Safety Audit: client JS/HTML contains no hardcoded secrets, eval(), or unauthorized network endpoints', () => {
  const jsFiles = fs.readdirSync(path.join(ROOT, 'js')).map(f => path.join(ROOT, 'js', f));
  const targets = [path.join(ROOT, 'index.html'), path.join(ROOT, 'sw.js'), ...jsFiles];

  const secretPatterns = [
    /AIza[0-9A-Za-z\-_]{35}/,
    /sk-[0-9A-Za-z]{20,}/,
    /ghp_[0-9A-Za-z]{20,}/,
    /\beval\s*\(/,
    /new\s+Function\s*\(/
  ];

  const allowedOrigins = new Set([
    'https://cdn.jsdelivr.net',
    'https://fonts.googleapis.com'
  ]);

  for (const file of targets) {
    const content = fs.readFileSync(file, 'utf8');
    for (const pat of secretPatterns) {
      assert.equal(pat.test(content), false, `Forbidden pattern ${pat} found in ${path.basename(file)}`);
    }

    const urls = content.match(/https?:\/\/[^\s"'`<>)]+/g) || [];
    for (const u of urls) {
      const origin = u.match(/^https?:\/\/[^/]+/)[0];
      assert.ok(allowedOrigins.has(origin), `Unexpected external URL ${u} in ${path.basename(file)}`);
    }
  }
});

test('Integrity Audit: every local <script src> and stylesheet/manifest in index.html exists on disk', () => {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const refs = [];
  const srcMatches = html.matchAll(/(?:src|href)=["']([^"']+)["']/g);
  for (const m of srcMatches) {
    const val = m[1];
    if (!val.startsWith('http') && !val.startsWith('#') && !val.startsWith('data:')) {
      refs.push(val);
    }
  }
  assert.ok(refs.length >= 10, 'Expected local asset references in index.html');
  for (const rel of refs) {
    const full = path.join(ROOT, rel);
    assert.ok(fs.existsSync(full), `Missing referenced asset: ${rel}`);
  }
});
