// HanziForge — State Management Store (js/state.js)
// LocalStorage persistence, accurate local-date streak calculation, XP/Level progression & JSON Backup

const DEFAULT_STATE = {
  learnedRadicals: ["亻", "木", "氵"],
  completedCharacters: [], // ["char_休", "char_明", ...]
  flashcardProgress: {},    // { "char_休": "mastered" }
  scriptMode: 'simplified', // 'simplified' (Giản thể) | 'traditional' (Phồn thể)
  quizStats: {
    totalPlayed: 0,
    totalCorrect: 0,
    bestScore: 0,
    history: []
  },
  xp: 120,
  streakDays: 3,
  lastActiveDate: null
};

function getLocalDateString(dateObj = new Date()) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

class StateStore {
  constructor() {
    this.key = 'hanziforge_storage_v1';
    this.subscribers = [];
    this.state = this.loadState();
    this.checkStreak();
  }

  getScriptMode() {
    return this.state.scriptMode || 'simplified';
  }

  setScriptMode(mode) {
    this.state.scriptMode = mode === 'traditional' ? 'traditional' : 'simplified';
    this.saveState();
  }

  toggleScriptMode() {
    const nextMode = this.getScriptMode() === 'simplified' ? 'traditional' : 'simplified';
    this.setScriptMode(nextMode);
    return nextMode;
  }

  loadState() {
    try {
      const data = localStorage.getItem(this.key);
      if (data) {
        const parsed = JSON.parse(data);
        return {
          ...DEFAULT_STATE,
          ...parsed,
          learnedRadicals: Array.isArray(parsed.learnedRadicals) ? [...parsed.learnedRadicals] : [...DEFAULT_STATE.learnedRadicals],
          completedCharacters: Array.isArray(parsed.completedCharacters) ? [...parsed.completedCharacters] : []
        };
      }
    } catch (e) {
      console.warn("Error loading localStorage state:", e);
    }
    return {
      ...DEFAULT_STATE,
      learnedRadicals: [...DEFAULT_STATE.learnedRadicals],
      completedCharacters: [],
      lastActiveDate: getLocalDateString()
    };
  }

  saveState() {
    try {
      localStorage.setItem(this.key, JSON.stringify(this.state));
    } catch (e) {
      console.warn("Error saving localStorage state:", e);
    }
    this.notifySubscribers();
  }

  checkStreak() {
    const todayStr = getLocalDateString();
    const lastStr = this.state.lastActiveDate;

    if (!lastStr) {
      this.state.lastActiveDate = todayStr;
      this.state.streakDays = Math.max(1, this.state.streakDays || 1);
      this.saveState();
      return;
    }

    if (lastStr !== todayStr) {
      const todayDate = new Date(todayStr + 'T00:00:00');
      const lastDate = new Date(lastStr + 'T00:00:00');
      const diffDays = Math.round((todayDate - lastDate) / (1000 * 60 * 60 * 24));

      if (diffDays === 1) {
        // Consecutive day! Increment streak and award daily login bonus
        this.state.streakDays = (this.state.streakDays || 1) + 1;
        this.addXP(15);
      } else if (diffDays > 1) {
        // Missed one or more days — reset streak to 1
        this.state.streakDays = 1;
      }
      this.state.lastActiveDate = todayStr;
      this.saveState();
    }
  }

  markCharacterCompleted(charId) {
    if (!charId) return false;
    const normalizedId = charId.startsWith('char_') ? charId : `char_${charId}`;
    if (!this.state.completedCharacters.includes(normalizedId)) {
      this.state.completedCharacters.push(normalizedId);
      this.addXP(25);
      this.saveState();
      return true;
    }
    return false;
  }

  markRadicalLearned(radicalChar) {
    if (!radicalChar) return false;
    if (!this.state.learnedRadicals.includes(radicalChar)) {
      this.state.learnedRadicals.push(radicalChar);
      this.addXP(10);
      this.saveState();
      return true;
    }
    return false;
  }

  updateFlashcard(charId, status) {
    this.state.flashcardProgress[charId] = status;
    if (status === 'mastered') {
      this.addXP(15);
    }
    this.saveState();
  }

  recordQuiz(score, total) {
    const safeScore = Number.isFinite(score) ? Math.max(0, Math.floor(score)) : 0;
    const safeTotal = Number.isFinite(total) ? Math.max(1, Math.floor(total)) : 1;
    this.state.quizStats.totalPlayed++;
    this.state.quizStats.totalCorrect += safeScore;
    if (safeScore > this.state.quizStats.bestScore) {
      this.state.quizStats.bestScore = safeScore;
    }
    this.state.quizStats.history.push({
      date: new Date().toISOString(),
      score: safeScore,
      total: safeTotal
    });
    if (this.state.quizStats.history.length > 200) {
      this.state.quizStats.history.shift();
    }
    this.addXP(safeScore * 10);
    this.saveState();
  }

  addXP(amount) {
    this.state.xp = Math.max(0, (this.state.xp || 0) + amount);
  }

  getUserLevel() {
    const xp = this.state.xp || 0;
    const level = Math.floor(xp / 100) + 1;
    const currentLevelXp = xp % 100;
    return { level, currentLevelXp, nextLevelXp: 100 };
  }

  isCompleted(charId) {
    if (!this.state || !this.state.completedCharacters) return false;
    const raw = charId.replace(/^char_/, '');
    return this.state.completedCharacters.includes(`char_${raw}`) ||
           this.state.completedCharacters.includes(raw);
  }

  getUnlockedCharactersList() {
    if (!this.state || !Array.isArray(this.state.completedCharacters)) return [];
    return this.state.completedCharacters.map(id => id.replace(/^char_/, '')).filter(Boolean);
  }

  // ── Offline Game Save / Export / Import ──────────────────────────────────
  exportSaveFile() {
    try {
      const payload = {
        app: "HanziForge",
        version: "2.0",
        exportedAt: new Date().toISOString(),
        saveData: this.state
      };
      const jsonStr = JSON.stringify(payload, null, 2);
      const blob = new Blob([jsonStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `hanziforge_save_${getLocalDateString()}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      return { success: true };
    } catch (err) {
      console.error("Export save failed:", err);
      return { success: false, error: err.message };
    }
  }

  importSaveFile(jsonStr) {
    try {
      if (typeof jsonStr !== 'string' || jsonStr.length > 2 * 1024 * 1024) {
        throw new Error("Tập tin lưu không hợp lệ hoặc vượt quá giới hạn 2MB!");
      }
      const parsed = JSON.parse(jsonStr);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        throw new Error("Tập tin lưu không đúng định dạng HanziForge!");
      }
      const hasOwn = (obj, k) => Object.prototype.hasOwnProperty.call(obj, k);
      const data = hasOwn(parsed, 'saveData') ? parsed.saveData : parsed;
      if (!data || typeof data !== 'object' || Array.isArray(data)) {
        throw new Error("Tập tin lưu không đúng định dạng HanziForge!");
      }

      const cleanStringArray = (arr, maxLen) => {
        if (!Array.isArray(arr)) return null;
        const out = [];
        const seen = new Set();
        for (const item of arr) {
          if (typeof item === 'string' && item.length > 0 && item.length <= 32 && !seen.has(item)) {
            seen.add(item);
            out.push(item);
            if (out.length >= maxLen) break;
          }
        }
        return out;
      };

      const safeCompleted = cleanStringArray(data.completedCharacters, 10000) || [];
      const safeRadicals = cleanStringArray(data.learnedRadicals, 500) || [...DEFAULT_STATE.learnedRadicals];
      const safeFlashcards = {};
      if (data.flashcardProgress && typeof data.flashcardProgress === 'object' && !Array.isArray(data.flashcardProgress)) {
        for (const [k, v] of Object.entries(data.flashcardProgress)) {
          if (k !== '__proto__' && k !== 'constructor' && k !== 'prototype' && typeof v === 'string' && v.length <= 32) {
            safeFlashcards[k] = v;
          }
        }
      }

      const rawQuiz = (data.quizStats && typeof data.quizStats === 'object' && !Array.isArray(data.quizStats)) ? data.quizStats : {};
      const safeQuiz = {
        totalPlayed: Number.isFinite(rawQuiz.totalPlayed) && rawQuiz.totalPlayed >= 0 ? Math.floor(rawQuiz.totalPlayed) : 0,
        totalCorrect: Number.isFinite(rawQuiz.totalCorrect) && rawQuiz.totalCorrect >= 0 ? Math.floor(rawQuiz.totalCorrect) : 0,
        bestScore: Number.isFinite(rawQuiz.bestScore) && rawQuiz.bestScore >= 0 ? Math.floor(rawQuiz.bestScore) : 0,
        history: Array.isArray(rawQuiz.history) ? rawQuiz.history.slice(-200) : []
      };

      this.state = {
        learnedRadicals: safeRadicals,
        completedCharacters: safeCompleted,
        flashcardProgress: safeFlashcards,
        scriptMode: data.scriptMode === 'traditional' ? 'traditional' : 'simplified',
        quizStats: safeQuiz,
        xp: typeof data.xp === 'number' && Number.isFinite(data.xp) && data.xp >= 0 ? Math.floor(data.xp) : 0,
        streakDays: typeof data.streakDays === 'number' && Number.isFinite(data.streakDays) && data.streakDays >= 1 ? Math.floor(data.streakDays) : 1,
        lastActiveDate: getLocalDateString()
      };
      this.saveState();
      return { success: true, count: this.state.completedCharacters.length };
    } catch (err) {
      console.error("Import save failed:", err);
      return { success: false, error: err.message };
    }
  }

  resetProgress() {
    this.state = {
      ...DEFAULT_STATE,
      learnedRadicals: [...DEFAULT_STATE.learnedRadicals],
      completedCharacters: [],
      lastActiveDate: getLocalDateString()
    };
    this.saveState();
  }

  subscribe(callback) {
    if (!this.subscribers) this.subscribers = [];
    this.subscribers.push(callback);
  }

  notifySubscribers() {
    if (this.subscribers) {
      this.subscribers.forEach(cb => {
        try { cb(this.state); } catch (e) { console.warn(e); }
      });
    }
  }
}

if (typeof window !== 'undefined') {
  window.StateStore = StateStore;
  window.appState = new StateStore();
} else if (typeof global !== 'undefined') {
  global.StateStore = StateStore;
}
