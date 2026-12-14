# 🛡️ Chính Sách Kiểm Soát AI, Bảo Mật & Giới Hạn Phạm Vi (AI Governance)

> **Tài liệu đối chiếu:** Rubric `D3` (Kiểm soát AI — giới hạn quyền, kiểm soát dữ liệu đưa cho trợ lý và dấu vết áp dụng thực tế)  
> **Cập nhật theo commit:** `c961f64`

---

## 1. Giới Hạn Dữ Liệu Đưa Cho Trợ Lý AI (Data Minimization & Privacy)

Khi làm việc với công cụ AI (Gemini / coding assistant) trong quá trình phát triển HanziForge:
1. **Không đưa dữ liệu người dùng & bí mật hệ thống vào prompt:**
   - Tuyệt đối không dán nội dung file sao lưu thực tế (`hanziforge_save_*.json`), dữ liệu `localStorage`, `.git/config`, thông tin tài khoản GitHub hay API key vào ngữ cảnh hội thoại AI.
   - Khi cần debug lỗi lưu/nạp trạng thái, chỉ cung cấp schema JSON giả lập (synthetic fixture) như trong [`tests/builder_and_state.test.js`](../tests/builder_and_state.test.js).
2. **Không gửi toàn bộ kho từ điển thô lên prompt:**
   - Các tập tin nguồn dung lượng lớn (`data/CVDICT.u8` 10.8 MB, `data/unihan/Unihan_Readings.txt` 8.8 MB, `data/dictionary.txt` 2.5 MB) chỉ đọc vài dòng mẫu schema khi thiết kế regex/parser cho [`scripts/build_data.ps1`](../scripts/build_data.ps1).

---

## 2. Giới Hạn Quyền & Phạm Vi Thao Tác (Permission & Scope Boundaries)

| Vùng tài nguyên | Quyền đối với trợ lý AI | Cơ chế kiểm soát |
|---|---|---|
| **Nguồn ngôn ngữ gốc** (`data/CVDICT.u8`, `data/dictionary.txt`, `data/unihan/Unihan_Readings.txt`) | **Chỉ đọc (Read-only)** — không sửa tay | Mọi chuyển đổi sang runtime JS phải đi qua script có kiểm chứng (`scripts/build_data.ps1`, `scripts/export_runtime.ps1`) và đạt ngưỡng [`tests/data_quality.test.js`](../tests/data_quality.test.js). |
| **Mã nguồn ứng dụng** (`index.html`, `css/`, `js/`) | Đọc & đề xuất sửa theo tác vụ | Không được chèn SDK theo dõi, analytics, `eval()`, `new Function()`, hoặc lời gọi API LLM từ phía client. |
| **Git & Quy trình đẩy nhánh** (`.agents/rules/AGENTS.md`) | Không tạo branch milestone ảo, không sửa lịch sử ép buộc | Đẩy trực tiếp nhánh `main` sau khi mọi test và kiểm tra cú pháp đều đạt. |
| **Tên miền ngoài cho phép (Allowlist)** | Chỉ CDN font & nét viết đã phê duyệt | Chỉ cho phép `https://cdn.jsdelivr.net` (HanziWriter) và `https://fonts.googleapis.com` (Google Fonts); kiểm tra tự động trong [`tests/safety_audit.test.js`](../tests/safety_audit.test.js). |

---

## 3. Dấu Vết Thực Thi & Cưỡng Chế Trong Mã Nguồn + CI (Enforced Traces)

Quy tắc văn bản chỉ là phần khai báo; dự án áp dụng kiểm soát thực tế qua **3 lớp kỹ thuật**:

1. **Lớp bảo vệ đầu vào & DOM XSS tại runtime:**
   - [`js/app.js`](../js/app.js) (`escapeHtml`, `showToast` dùng `textContent`) và [`js/radicals.js`](../js/radicals.js) (escape `searchQuery`) chặn thực thi mã HTML/JS khi người dùng nhập chuỗi độc hại.
   - [`js/state.js`](../js/state.js) (`importSaveFile`) từ chối payload > 2 MB, bỏ qua khóa `__proto__`/`constructor`/`prototype`, whitelist từng trường dữ liệu và giới hạn biên giá trị (`xp >= 0`, `streakDays >= 1`).
2. **Lớp kiểm toán an toàn tự động ([`tests/safety_audit.test.js`](../tests/safety_audit.test.js)):**
   - Kiểm tra tự động trên toàn bộ `js/*.js`, `index.html`, `sw.js`:
     - Không tồn tại khóa bí mật (`AIza...`, `sk-...`, `ghp_...`) hay hàm động nguy hiểm (`eval`, `new Function`).
     - Mọi URL ngoài đều phải thuộc allowlist (`cdn.jsdelivr.net`, `fonts.googleapis.com`).
     - Mọi asset cục bộ khai báo trong `index.html` đều tồn tại thực tế trên đĩa.
     - Xác nhận payload XSS và prototype pollution bị chặn thành công.
3. **Lớp cổng kiểm tra CI tự động ([`.github/workflows/ci.yml`](../.github/workflows/ci.yml)):**
   - Mọi push/PR lên `main` đều tự động chạy `node -c`, `node --test tests/*.test.js` (gồm cả `safety_audit` và `data_quality`) và `node scripts/run_benchmarks.js`.

---

## 4. Quy Trình Phê Duyệt Bởi Người Thực Hiện (Human-in-the-Loop Sign-Off)

Mọi mã nguồn hoặc thay đổi dữ liệu do AI đề xuất chỉ được coi là hợp lệ sau khi **người duyệt trực tiếp (`Nguyễn Văn Hùng / @hungbbdzz`)** hoàn tất 3 bước kiểm soát trước khi commit lên `main`:
1. **Rà soát phạm vi & bảo mật (`git diff`):** Xác nhận AI không chạm vào dữ liệu nguồn gốc (`CVDICT.u8`, `dictionary.txt`, `Unihan_Readings.txt`), không thêm URL ngoài allowlist, và không sinh secret/code đánh giá thiếu an toàn.
2. **Chạy kiểm chứng bắt buộc:** Tự chạy `npm test` (đạt 20/20 pass) và `npm run bench` (đạt `p99 < 6.94 ms`).
3. **Ký nhận kết quả kiểm tra:** Ghi nhận commit đối chiếu và trạng thái phê duyệt của người duyệt vào bảng **Phần C — Human Sign-Off Log** trong [`docs/AI_WORKFLOW_LOG.md`](AI_WORKFLOW_LOG.md).
