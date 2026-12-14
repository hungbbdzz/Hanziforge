// Minimal zero-dependency DOM, LocalStorage & Browser API mock for Node test runner

class MockClassList {
  constructor(el) {
    this.el = el;
    this._set = new Set();
  }
  _syncFromClassName(cls) {
    this._set = new Set(String(cls || '').split(/\s+/).filter(Boolean));
  }
  _syncToClassName() {
    this.el._className = Array.from(this._set).join(' ');
  }
  add(...tokens) {
    tokens.forEach(t => { if (t) this._set.add(t); });
    this._syncToClassName();
  }
  remove(...tokens) {
    tokens.forEach(t => this._set.delete(t));
    this._syncToClassName();
  }
  toggle(token, force) {
    if (force === true) this._set.add(token);
    else if (force === false) this._set.delete(token);
    else if (this._set.has(token)) this._set.delete(token);
    else this._set.add(token);
    this._syncToClassName();
    return this._set.has(token);
  }
  contains(token) {
    return this._set.has(token);
  }
}

class MockElement {
  constructor(tagName = 'div', id = '') {
    this.tagName = tagName.toUpperCase();
    this.id = id;
    this._className = '';
    this.classList = new MockClassList(this);
    this.style = {};
    this.dataset = {};
    this.attributes = {};
    this.children = [];
    this.parentNode = null;
    this.listeners = {};
    this._innerHTML = '';
    this._textContent = '';
    this.value = '';
    this.disabled = false;
    this.draggable = false;
    this.title = '';
    this.scrollTop = 0;
    this.clientHeight = 400;
    this.scrollHeight = 400;
  }

  get className() {
    return this._className;
  }
  set className(val) {
    this._className = String(val || '');
    this.classList._syncFromClassName(this._className);
  }

  get innerHTML() {
    return this._innerHTML;
  }
  set innerHTML(val) {
    this._innerHTML = String(val || '');
    this.children = [];
    if (this._innerHTML) {
      // Lightweight element stubbing for querySelector/querySelectorAll in unit tests
      const tagRe = /<([a-zA-Z0-9-]+)([^>]*)>/g;
      let m;
      while ((m = tagRe.exec(this._innerHTML)) !== null) {
        const tag = m[1];
        const attrs = m[2] || '';
        const child = new MockElement(tag);
        const idM = attrs.match(/\bid=["']([^"']+)["']/);
        const clsM = attrs.match(/\bclass=["']([^"']+)["']/);
        if (idM) child.id = idM[1];
        if (clsM) child.className = clsM[1];
        child.parentNode = this;
        this.children.push(child);
      }
    }
  }

  get textContent() {
    if (this.children.length > 0 && !this._textContent) {
      return this.children.map(c => c.textContent).join('');
    }
    return this._textContent;
  }
  set textContent(val) {
    this._textContent = String(val ?? '');
  }

  get firstElementChild() {
    return this.children[0] || null;
  }

  setAttribute(k, v) {
    this.attributes[k] = String(v);
    if (k === 'id') this.id = String(v);
    if (k === 'class') this.className = String(v);
  }
  getAttribute(k) {
    return this.attributes[k] ?? null;
  }

  appendChild(node) {
    if (!node) return node;
    if (node.tagName === 'FRAGMENT') {
      node.children.forEach(c => this.appendChild(c));
      node.children = [];
      return node;
    }
    node.parentNode = this;
    this.children.push(node);
    return node;
  }

  removeChild(node) {
    const idx = this.children.indexOf(node);
    if (idx !== -1) {
      this.children.splice(idx, 1);
      node.parentNode = null;
    }
    return node;
  }

  remove() {
    if (this.parentNode) {
      this.parentNode.removeChild(this);
    }
  }

  contains(target) {
    if (target === this) return true;
    return this.children.some(c => c.contains(target));
  }

  addEventListener(type, fn) {
    if (!this.listeners[type]) this.listeners[type] = [];
    this.listeners[type].push(fn);
  }

  dispatchEvent(evt) {
    const event = evt || {};
    if (!event.target) event.target = this;
    if (!event.preventDefault) event.preventDefault = () => {};
    if (!event.stopPropagation) event.stopPropagation = () => {};
    const list = this.listeners[event.type] || [];
    list.forEach(fn => fn.call(this, event));
  }

  _matches(selector) {
    if (!selector) return false;
    if (selector.startsWith('#')) return this.id === selector.slice(1);
    if (selector.startsWith('.')) return this.classList.contains(selector.slice(1));
    if (selector.startsWith('[') && selector.endsWith(']')) {
      const inner = selector.slice(1, -1);
      const [k, v] = inner.split('=');
      if (v !== undefined) {
        const cleanV = v.replace(/^["']|["']$/g, '');
        return this.getAttribute(k) === cleanV || (k === 'data-tab' && this.dataset.tab === cleanV);
      }
      return this.getAttribute(k) !== null;
    }
    return this.tagName === selector.toUpperCase();
  }

  querySelectorAll(selector) {
    const res = [];
    const walk = (node) => {
      for (const child of node.children) {
        if (child._matches(selector)) res.push(child);
        walk(child);
      }
    };
    walk(this);
    return res;
  }

  querySelector(selector) {
    return this.querySelectorAll(selector)[0] || null;
  }

  closest(selector) {
    let cur = this;
    while (cur) {
      if (cur._matches && cur._matches(selector)) return cur;
      cur = cur.parentNode;
    }
    return null;
  }

  getBoundingClientRect() {
    return { left: 0, top: 0, right: 400, bottom: 400, width: 400, height: 400 };
  }

  click() {
    this.dispatchEvent({ type: 'click', target: this });
  }
}

function installBrowserMock() {
  const storageMap = new Map();
  const elementsById = new Map();
  const docListeners = {};

  const body = new MockElement('body');
  const rootIds = [
    'spatial-palette-search', 'spatial-radical-palette', 'palette-count-badge',
    'palette-filter-tabs', 'tianzige-2d-board', 'canvas-tokens-layer',
    'magnetic-ghost-guide', 'canvas-empty-prompt', 'spatial-detected-text',
    'spatial-layout-tag', 'crafting-arrow-wrap', 'crafting-output-slot',
    'output-slot-inner', 'crafted-item-display', 'crafted-glyph', 'crafted-pinyin',
    'btn-claim-crafted', 'forge-detail-result', 'spatial-suggestion-alert',
    'spatial-alert-msg', 'btn-flip-components', 'btn-undo-canvas',
    'btn-clear-canvas', 'btn-fuse-canvas', 'forge-history-feed',
    'forge-discovery-count', 'recipe-codex-modal', 'btn-open-codex',
    'btn-close-codex-modal', 'codex-search-input', 'codex-recipes-grid',
    'codex-stat-total', 'codex-stat-unlocked', 'codex-stat-percent',
    'section-builder', 'tab-synergy-filter', 'radicals-grid-container',
    'radical-search-input', 'radical-detail-modal', 'modal-rad-char',
    'modal-rad-name', 'modal-rad-pinyin', 'modal-rad-meaning', 'modal-rad-strokes',
    'modal-rad-desc', 'modal-rad-examples', 'btn-close-rad-modal',
    'btn-modal-learn-rad', 'toast-container', 'btn-toggle-sound',
    'btn-toggle-script', 'hanzi-vocab-modal', 'btn-close-vocab-modal',
    'btn-export-save', 'btn-import-save', 'btn-reset-save', 'save-file-input',
    'dash-completed-grid', 'header-streak-days', 'header-xp-val',
    'header-level-badge', 'dash-chars-count', 'dash-rads-count',
    'dash-streak-count', 'dash-total-xp'
  ];

  rootIds.forEach(id => {
    const el = new MockElement(id.includes('input') || id.includes('search') ? 'input' : 'div', id);
    if (id === 'section-builder') el.classList.add('active');
    elementsById.set(id, el);
    body.appendChild(el);
  });

  const documentMock = {
    readyState: 'complete',
    body,
    createElement(tag) {
      return new MockElement(tag);
    },
    createDocumentFragment() {
      return new MockElement('fragment');
    },
    getElementById(id) {
      return elementsById.get(id) || null;
    },
    querySelectorAll(sel) {
      return body.querySelectorAll(sel);
    },
    querySelector(sel) {
      return body.querySelector(sel);
    },
    addEventListener(type, fn) {
      if (!docListeners[type]) docListeners[type] = [];
      docListeners[type].push(fn);
    }
  };

  const localStorageMock = {
    getItem: (k) => (storageMap.has(k) ? storageMap.get(k) : null),
    setItem: (k, v) => storageMap.set(k, String(v)),
    removeItem: (k) => storageMap.delete(k),
    clear: () => storageMap.clear()
  };

  global.window = global;
  global.document = documentMock;
  global.localStorage = localStorageMock;
  global.navigator = {};
  global.location = { protocol: 'file:', hostname: '' };
  global.Blob = class MockBlob {
    constructor(parts, opts) { this.parts = parts; this.opts = opts; }
  };
  global.URL = {
    createObjectURL: () => 'blob:mock',
    revokeObjectURL: () => {}
  };

  return { documentMock, localStorageMock, elementsById, storageMap };
}

module.exports = { MockElement, installBrowserMock };
