# 📋 HanziForge — Weekly Development Roadmap

> **Course:** Special Topics in AI Product Development — VKU 2026  
> **Project:** AI-Assisted Chinese Character Learning Platform  
> **Repo:** github.com/hungbbdzz/Hanziforge

---

## 🗂️ Project Structure

```
hanziforge/
├── index.html           ← Single Page Application
├── ROADMAP.md           ← Weekly milestone plan
├── PRD.md               ← Product Requirements Document
├── css/style.css        ← Design system & all UI components
└── js/
    ├── app.js             ← Tab nav, modals, UI controller
    ├── radicals.js        ← 214 KangXi radicals palette & browser
    ├── builder.js         ← Canvas workspace & fusion engine
    ├── state.js           ← (Week 7) XP, levels, LocalStorage
    ├── audio.js           ← (Week 11) Web Speech API
    └── fps_meter.js       ← (Week 12) Performance HUD
```

---

## ✅ Completed (Weeks 1–3)

### Week 1 — 18/08/2026 | Ch.1: AI Introduction
**Commit:** `feat: initial project scaffold`
- HTML5 app structure: header, 3 sections (Builder, Radicals, Progress), 2 modals
- Dark Oriental design system: Imperial Red + Gold + Jade palette
- Google Fonts: Noto Serif SC, Plus Jakarta Sans, Cinzel
- Full CSS component library (palette, canvas, cards, modals, animations)
- Responsive 3-column Spatial Forge layout

### Week 2 — 25/08/2026 | Ch.1 Lab
**Commit:** `feat: add app controller — tab navigation and UI management`
- Tab switching: Builder ↔ Radicals ↔ Progress
- Modal open/close management (character detail + recipe book)
- Sound toggle & Simplified/Traditional script toggle (UI)
- Base user stats display
- Global `window.HanziForge` API surface for module communication

### Week 3 — 01/09/2026 | Ch.2: Prompt Engineering
**Commit:** `feat: add radical palette and canvas workspace`
- 96 KangXi radicals (strokes 1–5) with Sino-Vietnamese readings
- Search + stroke filter for both palette and grid view
- Drag-and-drop from palette onto Tianzige canvas
- Token repositioning via mouse drag within canvas
- Undo last placement
- 15 demo fusion recipes with result display
- Fusion history log
- Basic spatial layout detection preview (Trái–Phải / Trên–Dưới)

---

## 🚀 Upcoming (Weeks 4–13)

### Week 4 — 08/09/2026 | Ch.3: Requirement Analysis & PRD
**Commit:** `feat: add 10-pattern spatial geometry engine and fusion particle effect`
- [x] `ROADMAP.md` update with user stories and acceptance criteria (PRD.md)
- [x] Full `SpatialGeometry` engine: 10 IDS topology patterns
  - `⿰` Left–Right, `⿱` Top–Bottom
  - `⿴⿵⿶⿷⿸⿹⿺` Surround variants
  - `⿲⿳` Three-part, `品` Triangle pyramid
- [x] Curated crafting recipes with spatial layout awareness
- [x] Particle burst fusion animation

### Week 5 — 15/09/2026 | Ch.4: Product Design & Prototype
**Commit:** `feat: add interactive stroke quiz mode and animation controls`
- [x] HanziWriter stroke order animation on all radical cards
- [x] Interactive stroke quiz (draw character in correct order)
- [x] Character detail modal fully wired: HanziWriter + HSK vocab

### Week 6 — 22/09/2026 | Ch.5: Software Architecture
**Commit:** `feat: character detail modal with vocabulary, sentences and audio pronunciation`
- [x] HSK compound vocabulary per character with interactive audio pronunciation
- [x] Accented Pinyin display and tone marks
- [x] Sino-Vietnamese meanings and contextual example sentences
- [x] 7 Stroke order rules guide and character etymology tab
- [x] Web Speech API integration for native Chinese pronunciation

### Week 7 — 22/09/2026 | Ch.6: AI Coding
**Commit:** `feat: game state — XP, levels, streak, save and load persistence`
- [x] `js/state.js` — LocalStorage persistence
- [x] XP award on successful fusion (+10 XP)
- [x] Level calculation (every 100 XP = 1 level)
- [x] Daily streak tracker
- [x] Export / Import JSON save file

### Week 8 — 29/09/2026 | Ch.6 cont.
**Commit:** `feat: full CVDICT data — 9,574 Hanzi with Vietnamese definitions and 8,660 recipes`
- [x] Integrate `hanzi_data_runtime.js` (214 radicals + 8,660 recipes + 9,574 Hanzi)
- [x] Bi-directional Simplified ↔ Traditional toggle (wire `chinese_variants.js`)
- [x] Linguistic pipeline scripts and raw Chinese-Vietnamese corpora

### Week 9 — 06/10/2026 | Ch.7: Code Refactoring
**Commit:** `feat: implement smart synergy partner highlight and compatible ingredient filter`
- [x] Remove inline styles and restructure palette component in `css/style.css`
- [x] Full 214 KangXi radicals dataset categorized by stroke groups (1–17 strokes)
- [x] Smart synergy partner highlight index for compatible ingredients
- [x] Code optimization and component style modularization

### Week 10 — 13/10/2026 | Ch.8: Software Testing
**Commit:** `feat: complete 2D spatial canvas fusion engine with full 8660 recipe catalogue` + `test: add behavioral, data-quality, and AI safety audit test suite`
- [x] Multi-token spatial bonding physics and freeform canvas drag
- [x] 13 IDS layout topological geometry detection engine (with 3-token collinear guard)
- [x] Recursive compound character crafting support
- [x] Interactive Codex recipe book modal with search and locked/unlocked filters
- [x] Zero-dependency Node unit test suite (`tests/*.test.js` — 20 assertions covering main flows, error cases, data quality, and XSS/safety)
- [x] Reproducible performance benchmark (`scripts/run_benchmarks.js`) & CI workflow (`.github/workflows/ci.yml`)

### Week 11 — 20/10/2026 | Ch.9: Technical Documentation
**Planned commit:** `feat: bilingual sentence corpus + audio pronunciation`
- [x] Integrate `sentences_db.js` — 253,427 parallel CN-VI sentences
- [x] `js/audio.js` — Web Speech API pronunciation
- [x] Finalize `HANZIFORGE_SYSTEM_DOCS.md`

### Week 12 — 27/10/2026 | Polish
**Planned commit:** `feat: PWA + performance optimization`
- [x] Service Worker for offline capability
- [x] `js/fps_meter.js` — real-time FPS monitoring HUD
- [x] CSS containment optimization
- [x] PWA manifest + installable on desktop

### Week 13 — 03/11/2026 | Final Prep
**Commit:** `release: final UI polish, quick copy utility & week 13 milestone finalize`
- [x] Copy Hanzi to clipboard utility with toast in vocab inspector
- [x] Delete / Backspace keyboard shortcut to remove selected token on canvas
- [x] Update README and ROADMAP with all release features
- [x] Final UI polish and milestone closure

---

## 📊 Chapter → Feature Mapping

| Chapter | Topic | Reflected in Project |
|---------|-------|---------------------|
| Ch.1 | AI Intro & LLM | Entire project built with Gemini |
| Ch.2 | Prompt Engineering | Data generation, code scaffolding via prompts |
| Ch.3 | Requirement Analysis | This ROADMAP, user stories, PRD |
| Ch.4 | Product Design | UI/UX, wireframe → prototype |
| Ch.5 | Software Architecture | System docs, module design |
| Ch.6 | AI Coding | JS engine, data pipeline |
| Ch.7 | Code Refactoring | Week 9 cleanup sprint |
| Ch.8 | Testing | `tests/*.test.js` (20 assertions), `scripts/run_benchmarks.js`, `docs/TEST_RESULTS.md` |
| Ch.9 | Documentation | Week 11 final docs |
| Ch.10 | Final Presentation | Week 13 demo |
