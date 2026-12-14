# 🤖 Nhật Ký Giao Việc AI, Tiêu Chí Chất Lượng & Truy Vết Sửa Lỗi

> **Tài liệu đối chiếu:** Rubric `D1` (Giao việc cho AI) và `D2` (Review AI & sửa)  
> **Công cụ sử dụng chính:** Google Gemini (phân tích, sinh script xử lý dữ liệu, review & refactor)  
> **Cập nhật theo commit:** `c961f64`

---

## Phần A — Đặc Tả Giao Việc Cho AI (Ngữ Cảnh, Giới Hạn & Tiêu Chí Đạt)

### Tác vụ 1: Xây dựng Pipeline Xử Lý Dữ Liệu Ngôn Ngữ (`scripts/build_data.ps1`, `scripts/export_runtime.ps1`)
- **Ngữ cảnh:** Kho dữ liệu gốc gồm `data/dictionary.txt` (MakeMeAHanzi, 9.574 chữ & chuỗi IDS), `data/unihan/Unihan_Readings.txt` (thẻ `kVietnamese`) và `data/CVDICT.u8` (122.591 mục từ tiếng Việt). Cần hợp nhất thành file runtime tĩnh `data/hanzi_data_runtime.js` để trình duyệt tra cứu $O(1)$ không cần backend.
- **Phạm vi & Giới hạn giao cho AI:**
  - Không được chỉnh sửa trực tiếp các file dữ liệu nguồn thô (`CVDICT.u8`, `dictionary.txt`, `Unihan_Readings.txt`).
  - Không dùng thư viện ngoài hay API dịch tự động online lúc chạy; toàn bộ xử lý phải thực hiện offline qua PowerShell deterministic script.
  - Không lấy nghĩa họ người (`họ [X]`, `tên [X]`, `viết tắt của...`) làm nghĩa chính nếu mục từ có nghĩa danh/động/tính từ thực.
- **Tiêu chí nghiệm thu chất lượng dữ liệu giao cho AI kiểm tra (Data Quality Criteria):**
  1. **Độ phủ bộ thủ:** Phải xuất đủ **214 bộ thủ Khang Hy chuẩn** (kèm biến thể vị trí đạt **256 mục** trong `RADICALS_DATA`), không trùng lặp ký tự, có đủ `character`, `name` (âm Hán–Việt viết hoa chữ cái đầu), và `stroke_count >= 1`.
  2. **Độ phủ nghĩa tiếng Việt (`CHARACTERS_DB`):** Tổng số `9.574` mục chữ Hán, tỷ lệ có nghĩa tiếng Việt sạch đạt **`>= 99%`** (đo thực tế: **99.58%**, tức 9.534/9.574 chữ), **0** thẻ ASS subtitle (`{\fn...}`) hoặc HTML rác.
  3. **Toàn vẹn công thức (`CRAFTING_RECIPES_MAP`):** Số lượng **`>= 8.660` công thức** (đo thực tế: **8.669** công thức), mọi công thức phải có `layout` nằm trong 13 mã IDS hợp lệ và mảng `parts` từ 2–3 thành phần; tỷ lệ có nghĩa >= 99%.
  4. **Kiểm chứng tự động:** Toàn bộ các tiêu chí trên được mã hóa thành assertion trong [`tests/data_quality.test.js`](../tests/data_quality.test.js) và chạy bắt buộc qua `node --test`.

### Tác vụ 2: Engine Hình Học Không Gian 2D & Biến Thể Bộ Thủ (`js/builder.js`, `js/app.js`)
- **Ngữ cảnh:** Người học kéo thả tự do tối đa 3 thẻ lên khung Tianzige 100×100%. Cần xác định bố cục không gian theo tọa độ tương đối và khớp công thức có xét biến thể vị trí (`ALLOGRAPH_MAP`).
- **Giới hạn:** Không ép lưới cứng (freeform drag); độ trễ một lần phân tích phải nằm gọn trong khung ngân sách 144 FPS (`< 6.94 ms`).
- **Tiêu chí đạt:** Nhận diện chính xác 13 layout IDS (`LEFT_RIGHT`, `TOP_BOTTOM`, 7 dạng `SURROUND*`, `OVERLAID`, `THREE_PART_H/V`, `TRIANGLE_PYRAMID`), phát hiện đặt ngược 2 thành phần, phân biệt 3 thẻ thẳng hàng với hình tam giác, và p99 latency `< 6.94 ms` qua `scripts/run_benchmarks.js`.

### Tác vụ 3: Chuẩn Hóa Dữ Liệu Câu Ví Dụ Song Ngữ & Giao Diện Đa Phương Tiện (`data/sentences_db.js`, `js/audio.js`, `js/fps_meter.js`)
- **Ngữ cảnh:** Cung cấp câu ví dụ Trung–Việt sạch cho modal từ vựng và hiệu ứng âm thanh ngũ cung + TTS.
- **Giới hạn:** Không phụ thuộc file `.tsv` 23MB lúc runtime trên trình duyệt; không chứa tag phụ đề ASS hay HTML; âm thanh phải tự tắt an toàn nếu trình duyệt không hỗ trợ AudioContext/SpeechSynthesis.
- **Tiêu chí đạt:** Mỗi câu ví dụ trong `SENTENCES_DB` có đủ trường `zh`, `vi` sạch (0 tag HTML/ASS) và có fallback sinh câu ngữ cảnh từ `CHARACTERS_DB` cho các chữ chưa có câu mẫu riêng.

---

## Phần B — Nhật Ký Review AI & Truy Vết Sửa Lỗi (Phát Hiện → Quyết Định → Sửa → Kiểm Lại)

| Đợt | Nguồn hỗ trợ & Phát hiện (AI phát hiện) | Lý do chọn sửa & Đánh đổi (Quyết định) | Thay đổi đã thực hiện (Sửa) | Kết quả kiểm lại (Verify) |
|---|---|---|---|---|
| **1. Dọn Inline CSS & Bố cục Palette** *(Commit `c91b6c0`)* | Khi mở rộng từ 96 lên 214 bộ thủ, Gemini rà và phát hiện nhiều thẻ bộ thủ dùng inline CSS rải rác trong template/JS gây khó chỉnh responsive và thiếu nhất quán dark theme. | **Lý do chọn:** Tách style ra CSS tập trung giúp tận dụng CSS Containment và dễ đồng bộ hover/synergy state. **Đánh đổi:** Chỉ giữ inline `style.left/top` cho tọa độ động (%) của thẻ trên canvas 2D và `display` toggle đơn giản. | Tái cấu trúc `css/style.css` (`+2138/-1086`), sau đó gom thêm `.detail-variant-pill` trong `css/style.css` và `js/app.js` (commit `9513f3e`). | Giao diện palette 256 bộ thủ và badge Giản/Phồn hiển thị đồng nhất, không còn vỡ layout. |
| **2. Allograph & Tải Font Bất Đồng Bộ** *(Commit `3cba082`)* | Rà soát trải nghiệm ghép thực tế cho thấy người dùng hay kéo `人`, `水`, `手` thay vì `亻`, `氵`, `扌` dẫn tới trượt công thức; đồng thời Google Fonts `<link>` đồng bộ gây chậm khởi động khi offline. | **Lý do chọn:** Thay vì nhân đôi hàng nghìn key trong `CRAFTING_RECIPES_MAP` (tăng dung lượng JS), chọn giải pháp tra chéo qua bảng ánh xạ nhỏ `ALLOGRAPH_MAP` (103 key). Với font, chọn `media="print" onload="this.media='all'"` để không block First Paint. | Thêm `ALLOGRAPH_MAP` vào `data/hanzi_data_runtime.js`, viết `findRecipeWithAllographs()` trong `js/builder.js`, sửa thẻ `<link>` trong `index.html:10`. | Kiểm tra HTTP 200 OK toàn bộ tài nguyên; `tests/spatial_geometry.test.js` xác nhận `人+木→休`, `水+胡→湖`, `手+安→按` khớp đúng. |
| **3. Phân Biệt Hình Học 3 Thành Phần** *(Commit `9513f3e`)* | Khi viết unit test kiểm tra luồng ghép 3 thẻ, phát hiện `SpatialGeometry.analyze()` kiểm tra `TRIANGLE_PYRAMID`, `THREE_PART_H`, `THREE_PART_V` chỉ theo tên bộ thủ mà bỏ qua điều kiện hình học — đặt `木+木+木` thẳng hàng dọc hoặc ngang vẫn nhận nhầm thành `森` (kim tự tháp), và `氵+古+月` xếp dọc vẫn nhận nhầm thành `湖` (3 phần ngang). | **Lý do chọn:** Phản hồi không gian phải trung thực với vị trí người dùng kéo thả. **Đánh đổi:** Không đặt ngưỡng quá hẹp (như `y < 45%`) vì sẽ làm hỏng luồng bấm nhanh `quickPlaceFromPalette` (đặt 3 thẻ tại `(30,50)`, `(70,50)`, `(50,75)`). Chọn ngưỡng `baseSpanX >= 12 && verticalSpread >= 10` cho tam giác, và `xSpread >= 15 && xSpread >= ySpread * 0.6` cho 3 phần ngang. | Cập nhật điều kiện 3 thành phần trong `js/builder.js:264-322`. | `tests/spatial_geometry.test.js` kiểm chứng: xếp thẳng hàng `木+木+木` không còn nhận nhầm `森`, trong khi `(50,26), (28,70), (72,70)` vẫn ra `森` và `氵+古+月` xếp dọc không ra `湖`. |
| **4. Chống DOM XSS Ở Ô Tìm Kiếm & Toast** *(Commit `9513f3e`)* | Rà bảo mật tĩnh phát hiện `js/radicals.js:112` nội suy trực tiếp `this.searchQuery` vào `innerHTML` khi không tìm thấy kết quả, và `js/app.js:218` nội suy `message` vào `toast.innerHTML`. | **Lý do chọn:** Mọi đầu vào người dùng hoặc thông báo lỗi từ file lưu import đều có thể chứa ký tự `<script>` / `<img>`. Đã rà toàn bộ 25 lời gọi `showToast()` đều là plain text nên chuyển sang `textContent` là an toàn và sạch nhất. | Thêm hàm `escapeHtml()` trong `js/app.js`, thoát chuỗi tìm kiếm trong `js/radicals.js`, sửa `showToast()` dùng `textContent`. | `tests/safety_audit.test.js` chạy payload `<img src=x onerror="alert(1)">` và `<script>...</script>` xác nhận không xuất hiện thẻ HTML sống trong DOM. |
| **5. Gia Cố Import File Lưu JSON (`importSaveFile`)** *(Commit `9513f3e`)* | Kiểm toán `js/state.js:206-228` phát hiện `this.state = { ...DEFAULT_STATE, ...data }` cho phép gán key lạ / prototype pollution (`__proto__`), không giới hạn kích thước file và chấp nhận XP âm hoặc `scriptMode` sai. | **Lý do chọn:** Dù là app offline, file JSON chia sẻ giữa người học có thể bị chỉnh sửa hỏng cấu trúc. Chọn whitelist từng trường dữ liệu hợp lệ thay cho spread toàn bộ object. | Viết lại `importSaveFile()` và validate `recordQuiz()` trong `js/state.js` (giới hạn 2MB, lọc chuỗi, bỏ qua `__proto__/constructor/prototype`, clamp `xp >= 0`, `streakDays >= 1`). | `tests/builder_and_state.test.js` và `tests/safety_audit.test.js` pass các ca JSON hỏng, mảng, file >2MB, XP âm và payload `__proto__`. |
