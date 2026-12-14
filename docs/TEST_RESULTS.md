# ✅ Kết Quả Kiểm Thử & Đo Hiệu Năng (Test & Benchmark Results)

> **Tài liệu đối chiếu:** Rubric `E3` (Test theo hành vi) và `E4` (Kết quả đã kiểm)  
> **Phiên bản mã nguồn/test được đo kiểm:** Commit `c961f64` (và kiểm lại 20/20 pass sau các cập nhật tài liệu; xem CI trực tiếp gắn theo từng SHA tại [GitHub Actions — HanziForge CI](https://github.com/hungbbdzz/Hanziforge/actions/workflows/ci.yml))  
> **Môi trường chạy thực tế:** Windows (`Node.js v24.19.0`) & Ubuntu CI (`Node.js 22`)

---

## 1. Hướng Dẫn Chạy Lại Để Kiểm Chứng (Reproducible Commands)

Không cần cài đặt thư viện ngoài (`npm install`); dự án dùng trực tiếp bộ test runner tích hợp của Node.js:

```powershell
# 1. Chạy toàn bộ 20 test hành vi, chất lượng dữ liệu & kiểm toán an toàn
npm test
# hoặc: node --test tests/*.test.js

# 2. Chạy đo kiểm hiệu năng thực tế (cold boot, synergy index, 2.000 lượt SpatialGeometry, Codex search)
npm run bench
# hoặc: node scripts/run_benchmarks.js
```

---

## 2. Kết Quả Bộ Unit Test (`node --test tests/*.test.js`)

- **Phạm vi:** 4 file test (`tests/spatial_geometry.test.js`, `tests/builder_and_state.test.js`, `tests/data_quality.test.js`, `tests/safety_audit.test.js`) với **20 ca kiểm thử** gồm cả luồng chính (2–3 thẻ, 13 bố cục IDS, biến thể vị trí, ghép đệ quy, XP/streak/JSON backup) và ca lỗi/biên (quá 3 thẻ trên khung, undo khi stack rỗng, đặt ngược chiều, vượt ngưỡng khoảng cách bao bọc, 3 thẻ xếp thẳng hàng, JSON hỏng/quá 2MB/prototype pollution, XSS payload).
- **Kết quả ghi nhận trực tiếp từ terminal:**

```text
✔ HanziBuilder: crafts valid character, unlocks state, and supports recursive crafting (282.4422ms)
✔ HanziBuilder: enforces max 3 tokens limit on quickPlace, drop, and clone + undo error guard (19.8874ms)
✔ HanziBuilder: detects reversed placement and flips tokens into valid character (21.975ms)
✔ StateStore: XP idempotency, level formula, streak calculation, and safe JSON import/export (1.29ms)
✔ Linguistic helpers: numbered Pinyin tone marks and Trad/Simp conversion (0.4409ms)
✔ Data Quality: RADICALS_DATA meets 214+ KangXi radical & variant schema criteria (1.5063ms)
✔ Data Quality: CRAFTING_RECIPES_MAP meets 8,660+ recipe integrity & layout schema criteria (8.0629ms)
✔ Data Quality: CHARACTERS_DB reaches >= 99% Vietnamese definition coverage without raw ASS/HTML noise (4.5266ms)
✔ Data Quality: sentences_db provides clean CN-VI sentences without subtitle/HTML tags (0.803ms)
✔ Safety Audit: RadicalExplorer escapes XSS payload in empty search output (250.7668ms)
✔ Safety Audit: showToast renders user/error strings via textContent without HTML parsing (0.7474ms)
✔ Safety Audit: StateStore.importSaveFile blocks prototype pollution and oversized payloads (0.8051ms)
✔ Safety Audit: client JS/HTML contains no hardcoded secrets, eval(), or unauthorized network endpoints (4.1139ms)
✔ Integrity Audit: every local <script src> and stylesheet/manifest in index.html exists on disk (2.0959ms)
✔ SpatialGeometry: 2-token LEFT_RIGHT & TOP_BOTTOM primary crafting flows (2.0216ms)
✔ SpatialGeometry: positional allograph equivalence (人↔亻, 水↔氵, 手↔扌) (0.4938ms)
✔ SpatialGeometry: surround & overlaid IDS layouts with proximity gates (0.8434ms)
✔ SpatialGeometry: 3-token layouts (TRIANGLE_PYRAMID, THREE_PART_H, THREE_PART_V) & collinear guard (0.3875ms)
✔ SpatialGeometry: boundary and error cases (0, 1, 4 tokens, distance gate, reversed order) (0.5329ms)
✔ Smart Synergy Inverted Index & Near-Complete Hints (30.0025ms)
ℹ tests 20
ℹ pass 20
ℹ fail 0
ℹ skipped 0
ℹ duration_ms 3820.0836
```

---

## 3. Kết Quả Đo Hiệu Năng Thực Tế (`node scripts/run_benchmarks.js`)

| Hạng mục đo kiểm | Số liệu đo được | Ngưỡng mục tiêu | Kết luận |
|---|---|---|---|
| **Dữ liệu runtime đã nạp** | `256` bộ thủ, `8.669` công thức, `9.574` chữ Hán | `>= 214` bộ, `>= 8.660` công thức | ✅ Đạt |
| **Thời gian nạp cold-boot dữ liệu & module** | `224.87 ms` | `< 2.000 ms` (`PRD.md`) | ✅ Đạt |
| **Xây chỉ mục ngược Smart Synergy** | `40.02 ms` (`亻` → `359` bộ tương thích) | `< 100 ms` | ✅ Đạt |
| **Phân tích không gian 2D (`SpatialGeometry.analyze` × 2.000 lượt)** | `mean = 0.0227 ms` • `p95 = 0.0600 ms` • **`p99 = 0.1131 ms`** • `max = 0.7471 ms` | `p99 < 6.94 ms` (ngân sách 144 FPS) | ✅ **PASS** |
| **Tìm kiếm Codex trên 8.669 công thức (× 50 lượt)** | `mean = 3.16 ms` • `p95 = 4.99 ms` | `< 16.67 ms` (60 FPS) | ✅ **PASS** |

- **Output gốc ghi nhận:**

```text
=== HanziForge Runtime & Spatial Engine Benchmark ===
Node Version          : v24.19.0
Runtime Data Loaded   : 256 radicals, 8669 recipes, 9574 chars
Cold Boot Load Time   : 224.87 ms
Synergy Index Build   : 40.02 ms (亻 -> 359 compatible partners)
Spatial Analyze (x2000): mean=0.0227 ms | p95=0.0600 ms | p99=0.1131 ms | max=0.7471 ms
144 FPS Budget Check  : p99 (0.1131 ms) < 6.94 ms -> PASS
Codex 8,669 Search (x50): mean=3.16 ms | p95=4.99 ms
```

---

## 4. Kiểm Tra Nạp Tài Nguyên Tĩnh Qua HTTP

- Đã kiểm tra phục vụ toàn bộ 14 tài nguyên tĩnh (`index.html`, `manifest.json`, `sw.js`, `css/style.css`, `data/*.js`, `js/*.js`) qua Python HTTP server cục bộ: tất cả trả về **`200 OK`**, kiểm tra cú pháp `node -c` đạt **100% không lỗi**.
- GitHub Actions workflow [`.github/workflows/ci.yml`](../.github/workflows/ci.yml) được cấu hình chạy tự động các bước kiểm tra cú pháp, unit test và benchmark trên mỗi commit đẩy lên nhánh `main`.
