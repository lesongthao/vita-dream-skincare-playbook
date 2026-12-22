---
name: romand-tjlt-input-guide
description: Hướng dẫn kỹ thuật chụp ảnh tham chiếu chuẩn D65, đo hiệu chuẩn CIE L*a*b*, chuẩn bị hồ sơ pháp lý và nạp workflow rom&nd The Juicy Lasting Tint (Renewed 3,5 g) lên Vita Dream.
version: 2.0.0
status: TESTED_ON_VITA_QC_FAIL_TO_HITL
---

# Hướng dẫn chuẩn bị đầu vào & chạy trên Vita Dream (`rom&nd` v2)

Tài liệu này mô tả thao tác cần làm để chuyển bộ đặc tả từ trạng thái `PENDING_VITA_RUN` / `UNVERIFIED_ESTIMATE` sang lượt chạy thực tế có thể kiểm chứng $\Delta E_{00}$ và pháp lý.

---

## 1. Checklist bắt buộc trước khi chạy

| Hạng mục | Yêu cầu cụ thể | Tệp đích / Node nhận |
| --- | --- | --- |
| **Mẫu son vật lý (3 màu)** | Đúng bản **Renewed 3,5 g**: vỏ ngoài trong suốt bóng 2 lớp + nắp trong bóng cùng tông màu (không phải nắp trắng đục), logo `rom&nd` viền mảnh khắc quanh nắp, chữ dọc **`THE JUICY LASTING TINT`**: `#02 Nucadamia` (GS1 `8800258080050`), `#03 Bare Grape` (GS1 `8800258080074`), `#13 Eat Dotori` (GS1 `8800258080173`). Không lẫn bản Legacy 5,5 g vỏ nhựa đục mờ in `JUICY LASTING TINT` (không có `THE`). | Chụp `packshot_*` và `swatch_*` |
| **Hồ sơ pháp lý VN** | Số Phiếu công bố sản phẩm mỹ phẩm còn hiệu lực + danh mục **Approved Claims** đã được pháp chế duyệt. | Node `ask-sku-brief` (`legal_doc_ref`) |
| **Thiết bị chuẩn màu** | Thẻ xám 18% hoặc **ColorChecker Classic/Passport** đặt cùng mặt phẳng với sản phẩm. | Cân bằng trắng D65 & đo `L*a*b*` |
| **Vector logo gốc** | PNG nền trong suốt độ phân giải cao (hoặc SVG) giữ nguyên chữ **`rom&nd`** (đủ ký tự `&`). | `assets/romand/anchors/logo_romand.png` → `media-logo-safezone` |
| **Khung Safe-Zone PNG** | 4 tệp overlay trong suốt đúng pixel: `TT` (`1080×1920`), `META_REELS` (`1080×1920`), `META_FEED` (`1080×1350`), `SHOPEE_MALL` (`1024×1024`). | Node `media-logo-safezone` |
| **Kiểm soát bản quyền** | Xác nhận quyền sử dụng thương mại cho nhạc nền, giọng đọc, ảnh tham chiếu trước khi chạy paid ads. | Node `music-bgm`, `media-*` |

---

## 2. Quy chuẩn chụp ảnh Packshot & Swatch chuẩn sáng D65

### 2.1 Thiết lập ánh sáng & máy ảnh
1. **Nguồn sáng:** LED studio nhiệt độ màu **5000–6500K (D65)**, chỉ số hoàn màu **CRI ≥ 95**, đặt hai bên có tản sáng (*softbox*) để khử phản xạ cháy sáng trên vỏ bóng 2 lớp. Tắt đèn huỳnh quang/đèn vàng phòng.
2. **Định dạng chụp:** Chụp **RAW** (`.DNG`/`.CR3`/`.ARW`), **tắt** Auto White Balance, **tắt** chế độ làm mịn da/làm đẹp/HDR tự động.
3. **Khóa thông số:** Cố định ISO thấp (100–200), tốc độ màn trập, khẩu độ và lấy nét tay suốt buổi chụp để 3 màu có cùng độ phơi sáng.
4. **Đặt ColorChecker:** Đặt thẻ xám 18% / ColorChecker ở cạnh mẫu trong khung hình đầu tiên của mỗi góc chụp, sau đó mới bỏ thẻ ra ở khung chính (giữ nguyên đèn và vị trí máy).

### 2.2 Ảnh Packshot (`media-packshot`)
- **Nền:** Xám trung tính hoặc trắng sạch `#FFFFFF` không bóng đổ gắt.
- **Góc máy:** Chính diện rõ logo **`rom&nd`** viền mảnh khắc quanh nắp trong bóng cùng tông màu, thân trụ trong suốt bóng 2 lớp, chữ dọc **`THE JUICY LASTING TINT`**, đáy in dung tích `3.5 g` / mã màu `#02`, `#03`, `#13`.
- **Độ phân giải xuất:** Tối thiểu `1024 × 1024 px` (ưu tiên `2048 × 2048 px` PNG sRGB, dung lượng Shopee Mall sau xuất ≤ `2048 KB`). *(Lưu ý: bộ ảnh tham khảo hiện tải trong `assets/romand/anchors/` là JPEG `.jpg` 1000×1000 px từ nguồn e-commerce để đối chiếu bao bì; ảnh sản xuất thật cần chụp lại RAW D65).*
- **Tên tệp tham khảo hiện có tại `assets/romand/anchors/`:**
  - `packshot_nucadamia_02.jpg` *(Legacy đối chiếu: `legacy_packshot_nucadamia_23.jpg`)*
  - `packshot_bare_grape_03.jpg` *(Legacy đối chiếu: `legacy_packshot_bare_grape_25.jpg`)*
  - `packshot_eat_dotori_13.jpg` *(Legacy đối chiếu: `legacy_packshot_eat_dotori_13.jpg`)*

### 2.3 Ảnh Swatch (`media-swatch`)
- **Thực hiện:** Quệt **1 lớp mỏng** và **2 lớp chồng** sát nhau trên mặt trong cẳng tay hoặc môi của người mẫu đại diện đủ 3 nhóm tông da: `VN_FAIR`, `VN_MEDIUM`, `VN_TAN`.
- **Thời điểm bấm máy:** Chụp **sau khi thoa 30–60 giây** (lớp bóng ổn định), ghi lại thêm 1 khung sau khi thấm nhẹ bằng khăn giấy để tham chiếu lớp stain thực.
- **Tên tệp tham khảo hiện có tại `assets/romand/anchors/`** *(JPEG 1500×1500 px đã qua chỉnh studio e-commerce, cần thay bằng ảnh chụp RAW D65 trước khi đo `L*a*b*`)*:
  - `swatch_nucadamia_02.jpg`
  - `swatch_bare_grape_03.jpg`
  - `swatch_eat_dotori_13.jpg`
  - *(Bảng màu & dàn thỏi đối chiếu: `chart_renewed_shades.jpg`, `lineup_renewed_35g.jpg`)*

---

## 3. Hiệu chuẩn giá trị `HEX` & `CIE L*a*b*` (xóa nhãn `UNVERIFIED_ESTIMATE`)

1. Mở ảnh RAW có ColorChecker trong Lightroom / Darktable / Capture One; chấm công cụ cân bằng trắng vào ô xám trung tính 18% (hoặc áp ICC/DCP profile tạo từ ColorChecker).
2. Xuất ảnh **TIFF 16-bit hoặc PNG sRGB** không nén mất dữ liệu.
3. Lấy mẫu trung bình vùng `20×20 px` **tránh điểm lóa bóng trắng (*specular highlight*)** ở phần màu son đồng nhất trên swatch chuẩn 2 lớp.
4. Quy đổi sang **`CIE L*a*b* (D65, 2°)`** bằng công cụ đo màu hoặc script Python chuẩn (tái dùng lõi `rgb_to_lab` trong bộ kiểm định QC).
5. Cập nhật `hex_ref`, `lab_ref` trong `data/romand/sku_truth_pack.json`, đổi `color_ref_status` từ `"UNVERIFIED_ESTIMATE"` sang `"MEASURED_D65"`, ghi rõ ngày đo, thiết bị và nguồn sáng trong `color_ref_note`.
6. Cập nhật kiểm kê `assets/romand/anchors/anchors_manifest.json` kèm mã băm SHA-256 của từng ảnh.

---

## 4. Quy trình nạp & chạy thử trên Vita Dream

1. **Import đồ thị:** Tải tệp `assets/romand/romand-tjlt-workflow.json` (26 node, 36 edge) vào Vita Dream. Kiểm tra không có node nào mất liên kết `step:<id>` hoặc cảnh báo `refs`. *(Lưu ý thực nghiệm: bước `text` giới hạn đầu vào `<= 50.000` ký tự; cổng `if` chỉ hỗ trợ 6 toán tử `là`, `không là`, `là một trong`, `không thuộc`, `trống`, `có kết quả`; mô hình video `Mặc định` khóa theo khung đầu nên chọn `Veo 3.1 Lite` nếu cần mở khóa `9:16`.)*
2. **Nạp dữ liệu vào 4 node đầu vào (Chặng 1):**
   - `ask-sku-brief`: điền số Phiếu công bố VN thật thay cho `PENDING_VN_COSMETIC_NOTIFICATION_NUMBER`, xác nhận `sku_version = renewed_3.5g`, mã `RUN01`.
   - `media-packshot`: tải 3 ảnh `packshot_*`, thay chuỗi `PENDING_VITA_UPLOAD: ...`.
   - `media-swatch`: tải 3 ảnh `swatch_*` tương ứng 3 tông da.
   - `media-logo-safezone`: tải `logo_romand.png` và 4 tệp overlay Safe-Zone PNG.
3. **Kiểm tra tiền kiểm cục bộ (trước khi tốn credit render):**
   - Chạy linter `data/romand/compliance_rules.json` trên toàn bộ `hook_text`, `cta_text`, `primary_copy` và kịch bản VO. Yêu cầu **`0 BLOCK`**. (Kiểm thử ngược lại với `VO_RISKY_DEMO` trong `creative_slots.json` phải bắt được các lỗi `BLOCK`/`WARN` tương ứng).
4. **Chạy lô thử nghiệm (*canary run*) 1 màu trước:**
   - Khuyến nghị chạy riêng **`#02 Nucadamia`** trước (12 slot) thay vì chạy đồng loạt cả 36 slot.
   - Xác minh đầu ra `if-pregen-pass`: nhánh `speech-vo` chỉ kích hoạt khi `text-pregen-audit` trả `"PASS"`.
   - Nếu `if-pregen-pass` rẽ `else` → `agent-copy-rework` tự chỉnh lại tối đa **2 lần**; quá 2 lần sẽ gắn `ESCALATE_LEGAL`, dừng và chuyển người duyệt.
5. **Đọc kết quả cổng QC (`if-qc-pass`) & xử lý Circuit Breaker:**
   - $\Delta E_{00} \le 1,5$: đạt màu, chuyển kiểm OCR (`rom&nd`), Safe-Zone và dung lượng Shopee (`≤ 2048 KB`).
   - $1,5 < \Delta E_{00} \le 2,5$: cảnh báo (`WARN`), cân chỉnh LUT cân bằng trắng nhẹ rồi đo lại.
   - $\Delta E_{00} > 2,5$ hoặc mất ký tự `&` / lấn UI Safe-Zone: chặn cứng (`FAIL`) sang `agent-hitl` (**`max_auto_retries = 2`**). Hết 2 lượt sửa mask/LUT vẫn lỗi thì bắt buộc duyệt mắt người (*Human-in-the-loop*), không xuất sang `agent-handover`.
6. **Xuất bàn giao & mở rộng:**
   - Sau khi lô thử `#02 Nucadamia` đạt toàn bộ chỉ số, mở rộng sang `#03 Bare Grape` và `#13 Eat Dotori` để hoàn tất **36 slot**, xuất `manifest.csv` đủ 28 cột và lưu log thực chạy (`RUN_ID`, model version, chi phí credit thực tế).

---

## 5. Vệ sinh bảo mật & metadata trước khi xuất bản

- Loại bỏ toàn bộ **URL ký (signed URL), token, email, đường dẫn máy cục bộ** khỏi JSON workflow trước khi commit Git hoặc chia sẻ.
- Rà và xóa metadata XMP/GPS/thông tin định danh không cần thiết trong ảnh/audio/video thành phẩm (lưu ý ở bản v1 từng sót 14 mã XMP và dấu C2PA trong 6 tệp audio/video). Giữ nguyên nhãn công bố AI (`ai_disclosure: true`) theo yêu cầu minh bạch Luật 75/2025/QH15 và chính sách TikTok/Meta.
