# 🤖 Nhật Ký Giao Việc AI, Tiêu Chí Chất Lượng & Truy Vết Sửa Lỗi

> **Tài liệu đối chiếu:** Rubric `D1` (Giao việc cho AI — lưu đủ đầu vào & tiêu chí), `D2` (Review AI & sửa — nối lần sửa với kiểm lại đúng đoạn), và `D3` (Kiểm soát AI — người duyệt xác nhận kết quả)  
> **Công cụ sử dụng chính:** Google Gemini (phân tích, sinh script xử lý dữ liệu, review & refactor)  
> **Người giao việc & phê duyệt (Human Owner):** Nguyễn Văn Hùng (`@hungbbdzz`)

---

## Phần A — Đặc Tả & Đầu Vào Giao Việc Cho AI (Đầu Vào Đầy Đủ, Giới Hạn & Tiêu Chí Đạt)

### Tác vụ 1: Xây dựng Pipeline Xử Lý Dữ Liệu Ngôn Ngữ (`scripts/build_data.ps1`, `scripts/export_runtime.ps1`)
- **Đầu vào giao việc (Task Brief & Sample Schemas):**
  - *Tệp nguồn cung cấp (chỉ đọc schema mẫu, không sửa file gốc):*
    1. `data/dictionary.txt` (MakeMeAHanzi JSONL): `{"character":"休","definition":"...","pinyin":["xiu1"],"decomposition":"⿰亻木","radical":"亻",...}`
    2. `data/unihan/Unihan_Readings.txt` (tab-delimited): `U+4F11\tkVietnamese\thưu`
    3. `data/CVDICT.u8` (CC-CEDICT format): `休 休 [xiu1] /nghỉ; nghỉ ngơi; hưu/`
  - *Prompt / Chỉ dẫn giao việc tóm tắt:* *"Viết script PowerShell đọc Unihan `kVietnamese`, từ điển tiếng Việt `CVDICT.u8` và bảng phân tách `dictionary.txt`. Ưu tiên lọc bỏ nghĩa họ người (`họ [X]`, `tên [X]`, `viết tắt của`) ở vòng 2, phân tách cấu trúc IDS sang khóa tra cứu $O(1)$ (`LEFT_RIGHT`, `TOP_BOTTOM`, `SURROUND*`, `THREE_PART_*`, `TRIANGLE_PYRAMID`), và đóng gói vào `data/hanzi_data_runtime.js`."*
- **Phạm vi & Giới hạn giao cho AI:**
  - Không được chỉnh sửa trực tiếp các file dữ liệu nguồn thô (`CVDICT.u8`, `dictionary.txt`, `Unihan_Readings.txt`).
  - Không dùng thư viện ngoài hay API dịch tự động online lúc chạy; toàn bộ xử lý thực hiện offline qua PowerShell deterministic script.
- **Tiêu chí nghiệm thu chất lượng dữ liệu giao cho AI kiểm tra (Data Quality Criteria):**
  1. **Độ phủ bộ thủ:** Phải xuất đủ **214 bộ thủ Khang Hy chuẩn** (kèm biến thể vị trí đạt **256 mục** trong `RADICALS_DATA`), không trùng lặp ký tự, có đủ `character`, `name` (âm Hán–Việt viết hoa chữ cái đầu), và `stroke_count >= 1`.
  2. **Độ phủ nghĩa tiếng Việt (`CHARACTERS_DB`):** Tổng số `9.574` mục chữ Hán, tỷ lệ có nghĩa tiếng Việt sạch đạt **`>= 99%`** (đo thực tế: **99.58%**, tức 9.534/9.574 chữ), **0** thẻ ASS subtitle (`{\fn...}`) hoặc HTML rác.
  3. **Toàn vẹn công thức (`CRAFTING_RECIPES_MAP`):** Số lượng **`>= 8.660` công thức** (đo thực tế: **8.669** công thức), mọi công thức phải có `layout` nằm trong 13 mã IDS hợp lệ và mảng `parts` từ 2–3 thành phần; tỷ lệ có nghĩa `>= 99%`.
  4. **Kiểm chứng tự động:** Toàn bộ các tiêu chí trên được mã hóa thành assertion trong [`tests/data_quality.test.js`](../tests/data_quality.test.js) và chạy bắt buộc qua `node --test`.

### Tác vụ 2: Engine Hình Học Không Gian 2D & Biến Thể Bộ Thủ (`js/builder.js`, `js/app.js`)
- **Đầu vào giao việc:**
  - *Đầu vào hàm `SpatialGeometry.analyze(tokens)`:* mảng `tokens` tối đa 3 phần tử `[{ id, radical, x, y }]` với tọa độ chuẩn hóa `%` (`0..100`), kết hợp `window.CRAFTING_RECIPES_MAP` và `window.ALLOGRAPH_MAP`.
  - *Prompt / Chỉ dẫn giao việc:* *"Thiết kế bộ phân tích tọa độ 2D tự do (không ép lưới cứng) nhận diện 13 bố cục IDS cho 2–3 thẻ, hỗ trợ biến thể vị trí (`ALLOGRAPH_MAP`), phát hiện đặt ngược 2 thẻ, và xây dựng chỉ mục ngược Smart Synergy $O(1)$."*
- **Giới hạn:** Không dùng framework/DOM ảo; độ trễ phân tích phải nằm gọn trong ngân sách 144 FPS (`< 6.94 ms`).
- **Tiêu chí đạt:** Nhận diện chính xác 13 layout IDS, phân biệt 3 thẻ thẳng hàng với hình tam giác, cảnh báo đúng ca đặt ngược (`findReversedCharacter`), và p99 latency `< 6.94 ms` qua [`scripts/run_benchmarks.js`](../scripts/run_benchmarks.js).

### Tác vụ 3: Ngữ Liệu Câu Ví Dụ, Âm Thanh & Gia Cố An Toàn Đầu Vào (`data/sentences_db.js`, `js/audio.js`, `js/state.js`, `js/radicals.js`)
- **Đầu vào giao việc:**
  - *Đầu vào:* Tập câu mẫu HSK 1–6 (`CURATED_SENTENCES`), cấu trúc state `DEFAULT_STATE` (`learnedRadicals`, `completedCharacters`, `flashcardProgress`, `scriptMode`, `quizStats`, `xp`, `streakDays`, `lastActiveDate`), và các điểm nhập liệu UI (`#radical-search-input`, `#save-file-input`, `showToast`).
  - *Prompt / Chỉ dẫn giao việc:* *"Cung cấp câu ví dụ Trung–Việt sạch + fallback tổng hợp từ `CHARACTERS_DB`, bộ tổng hợp Web Audio FX/TTS, và rà soát toàn bộ đầu vào người dùng để chặn DOM XSS và lỗi JSON import."*
- **Giới hạn:** Không phụ thuộc file `.tsv` 23MB lúc runtime; không chứa tag ASS/HTML; không gọi endpoint mạng ngoài ngoài `cdn.jsdelivr.net` và `fonts.googleapis.com`; không đưa file save thật của người dùng vào prompt.
- **Tiêu chí đạt:** 0 tag HTML/ASS trong `SENTENCES_DB`, payload XSS & `__proto__` bị chặn bởi assertion trong [`tests/safety_audit.test.js`](../tests/safety_audit.test.js).

---

## Phần B — Nhật Ký Review AI & Truy Vết Sửa Lỗi (Phát Hiện → Quyết Định → Sửa → Kiểm Lại)

| Đợt | Nguồn hỗ trợ & Phát hiện (AI phát hiện) | Lý do chọn sửa & Đánh đổi (Quyết định) | Thay đổi đã thực hiện (Đoạn mã / File) | Kết quả kiểm lại gắn SHA / Test |
|---|---|---|---|---|
| **1. Dọn Inline CSS & Bố cục Palette** | Rà soát `css/style.css` và template cũ khi mở rộng lên 214 bộ thủ phát hiện nhiều inline style gây xô lệch responsive và khó duy trì theme tối. | **Lý do chọn:** Tập trung style về CSS class để dùng `contain: content` và đồng bộ trạng thái hover/synergy. **Đánh đổi:** Chỉ giữ inline `left/top` (%) cho tọa độ kéo thả động và toggle `display`. | Tái cấu trúc `css/style.css` (`+2138/-1086`, commit `c91b6c0`); tách nốt `.detail-variant-pill` tại `js/app.js#L328` & `css/style.css#L2798-L2807` (commit `9513f3e`). | Giao diện 256 bộ thủ và badge Giản/Phồn hiển thị đồng nhất, không vỡ grid ở commit `88f2d99` và `9513f3e`. |
| **2. Allograph & Tải Font Bất Đồng Bộ** | Rà soát luồng ghép thực tế thấy người dùng hay đặt `人`, `水`, `手` thay cho `亻`, `氵`, `扌` gây trượt công thức; thẻ `<link>` Google Fonts đồng bộ làm chậm khởi động offline. | **Lý do chọn:** Tra chéo qua bảng ánh xạ nhỏ `ALLOGRAPH_MAP` (103 key) thay vì nhân bản hàng nghìn key công thức. Chuyển font sang `media="print" onload="this.media='all'"` để không block render. | Thêm `ALLOGRAPH_MAP` vào `data/hanzi_data_runtime.js`, viết `findRecipeWithAllographs()` (`js/builder.js#L41-L75`), sửa `index.html#L10` (commit `3cba082`). | HTTP 200 OK toàn bộ tài nguyên; `tests/spatial_geometry.test.js#L54-L74` pass các ca `人+木→休`, `水+胡→湖`, `手+安→按` (commit `e5dd7bb`). |
| **3. Phân Biệt Hình Học 3 Thành Phần** | Kiểm thử logic 3 thẻ phát hiện `SpatialGeometry.analyze()` bỏ qua kiểm tra hình học cho `TRIANGLE_PYRAMID` / `THREE_PART_H` / `THREE_PART_V`: xếp `木+木+木` thẳng hàng dọc/ngang vẫn khớp nhầm `森`, `氵+古+月` xếp dọc vẫn khớp nhầm `湖`. | **Lý do chọn:** Phản hồi phải khớp bố cục hình học thực tế. **Đánh đổi:** Dùng ngưỡng vừa đủ (`baseSpanX >= 12 && verticalSpread >= 10`, `xSpread >= 15 && xSpread >= ySpread * 0.6`) để giữ hoạt động cho luồng bấm nhanh `quickPlaceFromPalette` (`(30,50),(70,50),(50,75)`). | Cập nhật nhánh 3 thành phần tại `js/builder.js#L264-L334` (commit `9513f3e`). | `tests/spatial_geometry.test.js#L139-L195` kiểm chứng: xếp thẳng hàng `木+木+木` không còn nhận nhầm `森`; tam giác `森`, ngang `湖`, dọc `㐬` vẫn khớp đúng (commit `e5dd7bb`). |
| **4. Chống DOM XSS Ở Ô Tìm Kiếm & Toast** | Rà bảo mật tĩnh thấy `js/radicals.js#L112` nội suy thẳng `this.searchQuery` vào `innerHTML`, và `js/app.js#L218` nội suy `message` vào `toast.innerHTML`. | **Lý do chọn:** Chuỗi tìm kiếm hoặc thông báo lỗi từ file JSON có thể chứa thẻ HTML. Đã rà toàn bộ 25 lời gọi `showToast()` đều truyền văn bản thuần nên chuyển sang `textContent` và thêm `escapeHtml()`. | Thêm `escapeHtml()` (`js/app.js#L205-L213`), sửa `showToast()` dùng `textContent` (`js/app.js#L215-L233`), escape chuỗi tại `js/radicals.js#L110-L115` (commit `9513f3e`). | `tests/safety_audit.test.js#L18-L39` xác nhận payload `<img src=x onerror=...>` và `<script>` không tạo phần tử HTML sống (commit `e5dd7bb`). |
| **5. Gia Cố Import File Lưu JSON (`importSaveFile`)** | Kiểm toán `js/state.js` thấy `{ ...DEFAULT_STATE, ...data }` cho phép chèn key lạ / prototype pollution (`__proto__`), không giới hạn dung lượng và nhận XP âm. | **Lý do chọn:** Thay spread bằng whitelist từng trường hợp lệ, chặn `__proto__`/`constructor`/`prototype`, giới hạn kích thước 2MB, clamp `xp >= 0` & `streakDays >= 1`. | Cập nhật `recordQuiz()` (`js/state.js#L142-L162`) và viết lại `importSaveFile()` (`js/state.js#L211-L271`, commit `9513f3e`). | `tests/builder_and_state.test.js#L165-L191` & `tests/safety_audit.test.js#L41-L63` xác nhận chặn JSON lỗi, file >2MB và `__proto__` (commit `e5dd7bb`). |

---

## Phần C — Xác Nhận Phê Duyệt Của Người Duyệt (Human Sign-Off Log)

| Đợt rà soát | Commit đối chiếu | Phạm vi xác nhận | Người duyệt (Human Reviewer) | Trạng thái phê duyệt |
|---|---|---|---|---|
| **Đợt 1 (UI & CSS)** | `c91b6c0` / `88f2d99` | Đọc lại `css/style.css`, kiểm tra hiển thị lưới 214+ bộ thủ trên trình duyệt cục bộ | Nguyễn Văn Hùng (`@hungbbdzz`) | ✅ Đã duyệt & merge `main` |
| **Đợt 2 (Engine v2 & Allograph)** | `3cba082` | Kiểm tra nạp HTTP 200 OK toàn bộ 14 tài nguyên, test ghép biến thể và Web Audio/FPS HUD | Nguyễn Văn Hùng (`@hungbbdzz`) | ✅ Đã duyệt & push `main` |
| **Đợt 3 (Sửa lỗi logic & An toàn)** | `9513f3e`, `e5dd7bb`, `c961f64` | Rà soát từng diff bảo mật (`escapeHtml`, `importSaveFile`, 3-token bounds), chạy trực tiếp `npm test` (20/20 pass) & `npm run bench` (`p99 = 0.0932 ms`) | Nguyễn Văn Hùng (`@hungbbdzz`) | ✅ Đã duyệt & ký nhận kết quả kiểm thử |
