# 🎨 Báo Cáo Review Thiết Kế & Phản Hồi Người Dùng (Design Review)

> **Dự án:** HanziForge — Không gian học chữ Hán 2D tương tác  
> **Đối chiếu yêu cầu:** [PRD.md](../PRD.md) (`US-01` → `US-07`)  
> **Cập nhật theo phiên bản:** Commit `9513f3e` / `c961f64`

---

## 1. Đối chiếu Giao diện & Luồng người dùng với PRD

| User Story | Thành phần UI / File triển khai | Flow thực tế đã kiểm tra | Mức độ đáp ứng |
|---|---|---|---|
| **US-01** Khám phá 214 bộ thủ | `index.html` (`#section-radicals`), `js/radicals.js`, `css/style.css` | Grid 256 mục (214 Khang Hy + biến thể vị trí), lọc theo 5 nhóm ngữ nghĩa, tìm kiếm 4-trong-1 bỏ dấu tiếng Việt (`normalizeText`) | ✅ Đạt |
| **US-02** Hoạt họa nét & tự luyện viết | `js/radicals.js:169-263`, `js/app.js:349-449` | Tích hợp `HanziWriter` cho nút Vẽ mẫu, Luyện viết quiz (báo lỗi/đúng theo từng nét + cộng XP), Dừng; fallback mặt chữ chuẩn khi offline | ✅ Đạt |
| **US-03** Kéo thả 2D & nhận diện 10+ bố cục | `index.html` (`#tianzige-2d-board`), `js/builder.js` (`SpatialGeometry`) | Kéo thả/bấm nhanh tối đa 3 thẻ, tự do di chuyển chuột & chạm (`touchstart/move/end`), nhận diện 13 bố cục IDS (kể cả 3 phần ngang/dọc/kim tự tháp), Undo (`Ctrl+Z`) & Delete | ✅ Đạt |
| **US-04** Dung hợp & ghép đệ quy | `js/builder.js:1072-1436`, `#crafting-output-slot`, `#recipe-codex-modal` | Tra cứu $O(1)$ trên 8.669 công thức (`CRAFTING_RECIPES_MAP`), hỗ trợ biến thể vị trí (`ALLOGRAPH_MAP`), tự thu nạp vào kho `⭐ Đã Chế Tác` và hợp nhất lên khung để ghép tiếp | ✅ Đạt |
| **US-05** Từ điển Việt, HSK & câu ví dụ | `js/app.js:245-577`, `data/hanzi_data_runtime.js`, `data/sentences_db.js`, `data/chinese_variants.js` | Modal tra cứu hiển thị Hán Việt, Pinyin có dấu thanh, nhãn HSK 1–6, nghĩa CVDICT, câu chuyện tự nguyên, từ ghép và câu ví dụ song ngữ, chuyển đổi Giản ↔ Phồn thể | ✅ Đạt |
| **US-06** Tiến độ, Chuỗi ngày & Lưu trữ | `index.html` (`#section-progress`), `js/state.js` | Lưu LocalStorage tự động, streak theo ngày local, XP (+10/+15/+25), cấp độ mỗi 100 XP, xuất/nhập JSON backup & reset tiến độ | ✅ Đạt |
| **US-07** Trải nghiệm, Âm thanh & PWA | `js/audio.js`, `js/fps_meter.js`, `manifest.json`, `sw.js`, `css/style.css` | Web Audio ngũ cung, phát âm TTS (`zh-CN`/`zh-TW`), HUD đo FPS thời gian thực (`Alt+F`), chế độ tối mặc định, cấu hình PWA offline | ✅ Đạt |

---

## 2. Nhật ký Phản hồi Thử nghiệm & Các Vòng Review Thiết kế

### Vòng 1 — Review Bảng bộ thủ & Tối ưu CSS (Commit `c91b6c0`, `88f2d99`, `a2b6ff1`)
- **Phản hồi / Vấn đề ghi nhận:**
  1. Bảng bộ thủ ban đầu chỉ có 96 bộ (1–5 nét), thiếu các bộ thủ thông dụng nhiều nét (6–17 nét) khi ghép chữ phức tạp.
  2. Thẻ bộ thủ trong `css/style.css` và template cũ chứa nhiều inline style gây xô lệch khi co giãn màn hình và khó bảo trì theme tối.
  3. Người học mới mở bàn ghép 2D không biết bộ nào kết hợp được với thẻ vừa đặt (tỷ lệ thử sai cao trên kho >200 bộ).
- **Quyết định điều chỉnh thiết kế:**
  - Chuyển toàn bộ style thẻ, badge và lưới sang class CSS chuẩn (`css/style.css`, `+2138/-1086` dòng tại `c91b6c0`).
  - Nạp đủ 214 bộ thủ Khang Hy + 42 biến thể vị trí, bổ sung tab lọc theo số nét (`1–2`, `3–4`, `5–6`, `7+`, `🔥 Cơ bản (20)`).
  - Thêm chế độ **Smart Synergy**: làm nổi bật viền vàng (`.synergy-match`) trên các bộ tương thích và tab lọc nhanh `✨ Ghép được` kèm badge đếm số lượng.
- **Kết quả đối chiếu:** Bảng thành phần hiển thị gọn trên cả desktop và màn hình hẹp; người học chọn đúng bộ tương thích ngay lập tức thay vì dò thủ công 256 thẻ.

### Vòng 2 — Review Trải nghiệm Kéo thả, Đặt ngược & Hiệu năng (Commit `d178cdf`, `3cba082`, `f996185`)
- **Phản hồi người dùng thử nghiệm thực tế:**
  1. *Tình huống đặt ngược vị trí:* Người dùng đặt `木` bên trái và `亻` bên phải thay vì `亻` bên trái, không hiểu vì sao không ra chữ `休`.
  2. *Thao tác trên thiết bị cảm ứng & bàn phím:* Trên màn hình cảm ứng không kéo được thẻ HTML5 drag-and-drop mặc định; trên desktop người dùng muốn bấm `Delete`/`Backspace` để xóa thẻ đang chọn và sao chép nhanh chữ Hán trong modal từ vựng.
  3. *Giật khung hình ở Sách công thức (Codex):* Render toàn bộ 8.669 công thức cùng lúc vào DOM gây khựng trình duyệt.
  4. *Tải chậm khi offline:* Link Google Fonts `<link rel="stylesheet">` chặn quá trình render ban đầu nếu mất mạng.
- **Quyết định điều chỉnh thiết kế:**
  - Bổ sung thanh cảnh báo thông minh `#spatial-suggestion-alert` với nút **1-click Đảo vị trí (`#btn-flip-components`)** tự sắp lại tọa độ đúng bố cục (`LEFT_RIGHT`, `TOP_BOTTOM`, `SURROUND_*`).
  - Bổ sung listener `touchstart` / `touchmove` / `touchend` cho `.canvas-token` (`js/builder.js:993-1021`), phím tắt `Delete`/`Backspace` (`js/builder.js:606-622`) và nút `#btn-vocab-copy-char` (`js/app.js:558-574`).
  - Phân lô hiển thị Codex mỗi lần 24 thẻ khi cuộn (`renderMoreCodexCards(24)`) kết hợp `contain: content;` trong CSS.
  - Chuyển Google Fonts sang tải bất đồng bộ (`media="print" onload="this.media='all'"` trong `index.html:10`).
- **Kết quả đối chiếu:** Cả thao tác ghép 2D, sửa lỗi đặt ngược và cuộn Sách công thức 8.669 mục đều mượt, đạt ngưỡng kiểm tra `< 6.94 ms` cho 144 FPS ở tầng logic xử lý.

### Vòng 3 — Rà soát Đồng bộ Class & Kiểm soát Đầu vào (Commit `9513f3e`)
- **Phát hiện khi rà soát sau nghiệm thu:**
  - Phần tử `#vocab-modal-variant` trong `js/app.js:317` vẫn còn dùng `style.cssText` nội tuyến.
  - Chuỗi tìm kiếm rỗng trong `js/radicals.js:112` chưa escape HTML nếu người dùng nhập ký tự đặc biệt (`<`, `>`).
- **Điều chỉnh & Đối chiếu:**
  - Tách style nhãn Giản/Phồn thể sang class `.detail-variant-pill` trong `css/style.css`.
  - Escape HTML cho chuỗi tìm kiếm và chuyển `showToast` sang `textContent` (`tests/safety_audit.test.js` xác nhận không còn XSS).
