---
name: romand-tjlt-performance-ad-factory
description: Playbook kỹ thuật v2 cho rom&nd The Juicy Lasting Tint (bản Renewed 3,5 g) trên Vita Dream — kiến trúc 5 chặng Fail-Closed, sửa sạch 8 lỗi kỹ thuật từ v1 SOLA LAB, tích hợp khung pháp lý Việt Nam (Luật 75/2025/QH15) và ngưỡng đo màu CIEDE2000.
version: 2.0.0
brand: rom&nd
line: The Juicy Lasting Tint (Renewed 3,5 g)
status: TESTED_ON_VITA_QC_FAIL_TO_HITL
---

# rom&nd / Playbook Day 1 v2 — Fail-Closed Performance Ad Factory

Trạng thái hiện tại: **`TESTED_ON_VITA_QC_FAIL_TO_HITL`** (lô sản xuất 36 slot chuẩn D65 vẫn giữ **`PENDING_VITA_RUN`**). Đặc tả luồng (`romand-tjlt-workflow.json`, `26 node / 36 cạnh`), bộ quy tắc tiền kiểm (`compliance_rules.json`), hồ sơ SKU (`sku_truth_pack.json`) và ma trận 36 slot (`creative_slots.json`) đã được kiểm chứng thực tế trên Vita Dream qua các lượt chạy **Run 3–5** (ngày 22/12/2026). Cổng Pre-Gen đã trả `PASS`; cổng QC tự động đã chặn `FAIL` và chuyển đúng sang `agent-hitl` kèm dữ liệu lỗi thực tế (xem Mục 7 và `data/romand/vita_run_log.json`).

Giá trị `HEX` và `CIE L*a*b*` trong `sku_truth_pack.json` đang gắn cờ **`UNVERIFIED_ESTIMATE`** (ước lượng kỹ thuật). Số Phiếu công bố sản phẩm mỹ phẩm VN đang gắn **`PENDING_VN_COSMETIC_NOTIFICATION_NUMBER`**.

---

## 1. Bài toán SKU & Cảnh báo phiên bản (`renewed_3.5g` vs `legacy_5.5g`)

Lý do chọn **rom&nd — *The Juicy Lasting Tint* bản Renewed 3,5 g**: đây là dòng flagship có hai bẫy dữ liệu điển hình khi sản xuất quảng cáo bằng AI ở quy mô lớn: (1) **đổi bao bì và đánh số lại mã màu** gây hoàn hàng khi trộn ảnh cũ/mới; (2) **chất son bóng trong (*tanghulu gloss*) + lớp stain** cực nhạy với tái chiếu sáng (*relighting*) gây trôi màu (*shade drift*).

| Thuộc tính | Bản Renewed (`renewed_3.5g` — Mục tiêu) | Bản Legacy (`legacy_5.5g` — Tránh trộn) |
| --- | --- | --- |
| **Khối lượng tịnh** | **3,5 g** (0,12 oz) | 5,5 g (0,19 oz) |
| **Bao bì** | Thân trụ ngắn hơn, **vỏ ngoài trong suốt bóng 2 lớp + nắp trong bóng cùng tông màu** (*double-layered*, không phải nắp trắng đục); logo `rom&nd` viền mảnh khắc quanh nắp; chữ dọc **`THE JUICY LASTING TINT`** | Thân trụ nhựa đục mờ (*matte frosted*) đồng màu son; chữ dọc **`JUICY LASTING TINT`** (không có `THE`) |
| **Finish** | Bóng trong kiểu kẹo đường, giảm dính, có lớp stain màu | Tint bóng cổ điển |
| **`Nucadamia`** (Warm-Neutral) | **`#02`** *(GS1 `8800258080050`)* | `#23` |
| **`Bare Grape`** (Cool-Neutral) | **`#03`** *(GS1 `8800258080074`)* | `#25` |
| **`Eat Dotori`** (Deep Warm) | **`#13`** *(giữ nguyên số; GS1 `8800258080173`)* | `#13` |

**Quy tắc định danh bắt buộc:** Không gọi mã màu chỉ bằng con số (`#02` hay `#23`). Mọi brief, slot, prompt và caption phải ghi đồng thời `shade_name` + `sku_version` + `shade_number_new` (+ `shade_number_legacy` khi cần giải thích khách cũ).

---

## 2. Đối chiếu nâng cấp: v1 (`SOLA LAB`) → v2 (`rom&nd`)

| Hạng mục | v1 (`SOLA LAB` — `sola-lab-master` / `revised-draft`) | v2 (`rom&nd` — `romand-tjlt-workflow.json`) |
| --- | --- | --- |
| **Quy mô đồ thị** | 18 node / 27 edge (master); 23 node / 31 edge (revised) | **26 node / 36 edge**, đủ 10 `type` hợp lệ của Vita Dream, **0 cycle** (DAG thuần) |
| **Cổng Pre-Gen & nhánh `speech-vo`** | `edge-26` nối thẳng `text-1 → speech-1`, **lách cổng `if-1`** | `speech-vo` **chỉ** nhận duy nhất cạnh `if-pregen-pass` (`port: "then"`) — **0 đường lách cổng** |
| **Nhánh `else` & retry** | 0 cạnh `port: "else"` ở `if-1`; không có cổng QC tự động sau generate | `if-pregen-pass` có `else → agent-copy-rework` và `if-qc-pass` có `else → agent-hitl` (**Circuit Breaker `max_auto_retries=2`** qua prompt; UI chưa có field `maxRetries`) |
| **`sources` / `refs` & `@mention`** | Master để rỗng toàn bộ; revised lệch cạnh/refs trên `image-1..4`, `video-1..2` và có `@mention` trần | Node `text`/`image`/`video`/`music` khớp `refs` (không trỏ node `if`); `agent` nhận dữ liệu qua chip `@[Label](step:<id>)` |
| **Vòng lặp `foreach` & ma trận tỉ lệ** | Master để rỗng `foreach`; revised có node chuyển vô nghĩa `safezone-bofu` (`9:16 → 9:16`) | `foreach-shopee-cover` (1 con `image-shopee-1x1`) & `foreach-vertical-safezone` (3 con chuyển `4:5→9:16` / `1:1→9:16`), tất cả dùng `parentId` + `@step:item` |
| **Tỉ lệ / thời lượng video** | Master xung đột: prompt ghi `9:16 / 4s`, config ghi `16:9 / 6s` | `video-swatch-4s` & `video-texture-4s` đồng bộ `aspectRatio: "9:16"`, `durationSeconds: 4` ở cả `config` lẫn `prompt` |
| **Tiêu chí đo màu & QC** | Khoảng cách màu RGB Euclidean (mẫu `::8`), không OCR chữ, không kiểm dung lượng Shopee | `CIEDE2000 (ΔE00)` chuẩn sáng D65 (`≤ 1,5` PASS / `1,5–2,5` WARN / `> 2,5` FAIL), OCR giữ ký tự `&` trong `rom&nd`, kiểm bounding-box Safe-Zone, Shopee `≤ 2048 KB` |
| **Trạng thái dữ liệu & số liệu** | 20 tệp AI rời không log run, credit `13.516,5` khai báo tay | Ghi rõ log thực chạy Run 3–5 (`vita_run_log.json`), phân tách với lô 36 slot `PENDING_VITA_RUN` & màu `UNVERIFIED_ESTIMATE` |

---

## 3. Kiến trúc 5 chặng khép kín (Fail-Closed)

1. **Chặng 1 — Inputs (`SKU Truth Pack`, 4 node):**
   - `ask-sku-brief`, `media-packshot`, `media-swatch`, `media-logo-safezone`.
   - Khóa phiên bản `renewed_3.5g`, ảnh chụp thật dưới nguồn sáng **D65** kèm ColorChecker và file logo vector `rom&nd`.
2. **Chặng 2 — Strategy & Pre-Gen Compliance Gate (4 node):**
   - `text-strategy` → `text-pregen-audit` → `if-pregen-pass` (`op: "equals"`, `value: "PASS"`).
   - Nhánh `else` đi tới `agent-copy-rework` (giới hạn `max_auto_retries = 2` qua prompt, vẫn lỗi thì gắn cờ `ESCALATE_LEGAL` cho pháp chế duyệt tay).
   - **Không** gọi model sinh ảnh, video, speech hoặc music trước khi câu chữ đạt `PASS`.
3. **Chặng 3 — Anchored Multi-Format Generation (13 node):**
   - Sinh ảnh góc `SWATCH (4:5)`, `TEXTURE (1:1)`, `ROUTINE (4:5)` theo nguyên tắc giữ nguyên pixel thân son gốc (*Product-Anchored Compositing*), AI chỉ dựng nền D65 trung tính.
   - Vòng lặp `foreach-shopee-cover` tạo ảnh bìa `1:1` nền trắng thuần `#FFFFFF`.
   - Vòng lặp `foreach-vertical-safezone` chuyển đổi từ `4:5` / `1:1` sang `9:16` an toàn cho TikTok & Meta Reels.
   - `video-swatch-4s`, `video-texture-4s` (dọc `9:16`, `4s`), `speech-vo` và `music-bgm` chỉ khởi chạy sau nhánh `then`.
4. **Chặng 4 — Automated QC Gate (3 node):**
   - `agent-qc-gate` kiểm định **$\Delta E_{00}$ (CIEDE2000 / D65)** dựa trên thang Konica Minolta: `< 1,0` mắt thường hầu như không phân biệt; áp ngưỡng pipeline **`≤ 1,5` PASS**, **`1,5–2,5` WARN** (chỉnh LUT cân bằng trắng), **`> 2,5` FAIL**.
   - OCR xác nhận chữ **`rom&nd`** không mất ký tự `&`.
   - Kiểm bounding-box Safe-Zone, dung lượng Shopee `≤ 2048 KB`, phát hiện bóng sai finish vỏ hoặc môi phồng kiểu *filler*.
   - `if-qc-pass`: nhánh `then` → Chặng 5; nhánh `else` → `agent-hitl` (**Circuit Breaker `max_auto_retries = 2`**, ngắt mạch chuyển duyệt mắt người).
5. **Chặng 5 — Media Buying Handover Pack (2 node):**
   - `agent-handover` gán tên chuẩn và cờ `disclaimer_included=true`, `ai_disclosure=true`.
   - `text-manifest-csv` xuất `manifest.csv` đủ 28 cột.

---

## 4. Khung pháp lý Việt Nam & Bộ 16 quy tắc tiền kiểm

Căn cứ trực tiếp tại `data/romand/compliance_rules.json` (v2.0.0):

- **Luật số 75/2025/QH15** (thông qua 16/06/2025, **hiệu lực 01/01/2026**): Khoản 8 Điều 2 (định nghĩa người chuyển tải sản phẩm quảng cáo), **Điều 15a** (nghĩa vụ kiểm tra pháp lý & chịu trách nhiệm tính trung thực của KOL/KOC), **Điều 19** (yêu cầu trung thực), **Điều 20** (mỹ phẩm bắt buộc có Phiếu công bố còn hiệu lực), **Điều 23** (nhận diện rõ quảng cáo trên mạng).
- **Nghị định 38/2021/NĐ-CP** (sửa đổi bởi NĐ 129/2021/NĐ-CP): **Điều 34** (hành vi cấm trong quảng cáo), **Điều 51** (vi phạm quy định quảng cáo mỹ phẩm).
- **Nghị định 181/2013/NĐ-CP**: **Điều 4** (nội dung quảng cáo mỹ phẩm phù hợp Phiếu công bố và có tài liệu chứng minh).
- **Thông tư 06/2011/TT-BYT**: quản lý mỹ phẩm; cấm dùng hình ảnh, tên, trang phục của bác sĩ, dược sĩ, cơ sở y tế để quảng cáo mỹ phẩm.
- **Nền tảng:** TikTok Shop VN, Meta Advertising Standards, Shopee Mall Listing Guidelines.

| Nhóm rule (`compliance_rules.json`) | Mức độ | Ví dụ bị chặn | Hướng viết lại an toàn |
| --- | --- | --- | --- |
| `CR01` Từ tuyệt đối | `BLOCK` | *"số 1 Hàn Quốc"*, *"100% hợp mọi tông da"* | Mô tả nhóm undertone Warm-Neutral / Cool-Neutral / Deep Warm |
| `CR02` Tuyên bố chữa bệnh | `BLOCK` | *"trị thâm môi"*, *"chữa nứt nẻ"* | Chỉ mô tả độ bóng và cảm giác ẩm mịn tạm thời |
| `CR03` Mạo danh y tế | `BLOCK` | *"bác sĩ da liễu khuyên dùng"* | Xóa hoàn toàn danh xưng/hình ảnh y tế |
| `CR04` Phóng đại kiểu filler | `BLOCK` | *"hiệu ứng tiêm filler tức thì"* | *"Lớp bóng phản sáng giúp môi trông đầy đặn hơn về mặt thị giác"* |
| `CR05` Thời lượng chưa kiểm chứng | `BLOCK` | *"bền màu 24h"*, *"giữ ẩm 48h"* | *"Để lại lớp stain nhẹ khi lớp bóng dịu xuống"* |
| `CR06` Số liệu % / lâm sàng giả | `BLOCK` | *"99% người dùng hài lòng"* | Xóa nếu chưa có báo cáo gốc khớp Phiếu công bố |
| `CR07` Before/After biến dạng | `BLOCK` | *"trước và sau lột xác ngoạn mục"* | Đổi sang swatch 1–2 lớp trên 3 tông da + disclaimer |
| `CR08` So sánh hạ bệ đối thủ | `BLOCK` | *"đẹp hơn hẳn 3CE"* | Chỉ so sánh nội bộ các mã/dòng của **rom&nd** |
| `CR09` Khan hiếm / ưu đãi giả | `BLOCK` | *"chỉ còn 2 thỏi cuối"*, *"đền gấp 1000 lần"* | Dẫn về trang sản phẩm chính hãng xem tồn kho thật |
| `CR10` Biến đổi thần tốc theo ngày/giây | `BLOCK` | *"hồng môi sau 3 ngày"*, *"5 giây"* | Chỉ mô tả thao tác thoa và hiệu ứng bóng |
| `CR11` Thiếu nhận diện QC/tài trợ | `WARN` | *"tự mua không nhận tiền PR"* | Gắn rõ nhãn *Quảng cáo/Tài trợ* và khai báo AI |
| `CR12` Nhắm khuyết điểm cá nhân | `WARN` | *"môi thâm của bạn"* | *"Tham khảo sắc độ trên nhiều tông da khác nhau"* |
| `CR13` Lẫn phiên bản 3,5 g vs 5,5 g | `WARN` | *"#23 bản Renewed"*, *"Renewed 5,5 g"* | Ghi đúng `3,5 g`: `#02 (cũ #23)`, `#03 (cũ #25)`, `#13` |
| `CR14` Cam kết màu y như ảnh | `WARN` | *"giống 100% ảnh swatch"* | Kèm disclaimer ánh sáng, màn hình và sắc tố môi nền |
| `CR15` Độc quyền / xuất xứ chưa xác minh | `WARN` | *"phân phối độc quyền tại VN"* | Dẫn kênh chính hãng + số Phiếu công bố VN |
| `CR16` Ghi cứng giá sale chưa khóa | `WARN` | *"sale sập sàn chỉ 99k"* | *"Xem mức giá và ưu đãi hiện hành tại gian hàng"* |

---

## 5. Thông số kênh & Vùng an toàn (*Safe-Zone*)

| Kênh | Tỉ lệ | Độ phân giải | Giới hạn dung lượng | Vùng an toàn chính | Lưu ý riêng |
| --- | --- | --- | --- | --- | --- |
| **`TT`** (TikTok Shop VN) | `9:16` | `1080 × 1920 px` | `≤ 15 MB` | Trên `240 px`, dưới `660 px`, trái/phải `120 px`; cột nút phải `300 px` từ `y=840 px` | Gắn nhãn nội dung QC/AI |
| **`META_REELS`** (IG/FB) | `9:16` | `1080 × 1920 px` | `≤ 15 MB` | Trên `270 px` (~14%), dưới `672 px` (35%), hai bên `65 px` (6%) | Dành 40% đáy nếu chèn disclaimer dài |
| **`META_FEED`** (FB/IG) | `4:5` | `1080 × 1350 px` | `≤ 5 MB` | Lề tối thiểu `60 px` mỗi cạnh | Tránh nhắm khuyết điểm cá nhân |
| **`SHOPEE_MALL`** (Cover) | `1:1` | `1024 × 1024 px` | **`≤ 2048 KB`** | Lề `64 px`; sản phẩm **≥ 60%** diện tích khung | **Nền trắng thuần `#FFFFFF`**, không chữ khuyến mãi/badge/viền |

---

## 6. Quy ước đặt tên & `manifest.csv` (28 cột)

**Mẫu đặt tên tệp:**
```text
RMND_{LINE}_{VER}_{SHADE_KEY}_{SKINTONE}_{ANGLE}_{CH}_{RATIO}_{YYYYMMDD}_{RUNID}_v{NN}.{ext}
```
Ví dụ: `RMND_TJLT_R35_NUCADAMIA_VNMED_SWATCH_TT_9x16_20261222_RUN01_v01.mp4`.

**28 cột chuẩn `manifest.csv`:**
`asset_id`, `run_id`, `brand`, `line`, `sku_version`, `shade_number_new`, `shade_number_legacy`, `shade_name`, `undertone`, `finish`, `target_skin_tone`, `channel`, `aspect_ratio`, `px_size`, `file_size_kb`, `creative_angle`, `hook_text`, `cta_text`, `disclaimer_included`, `ai_disclosure`, `pregen_policy_status`, `delta_e00`, `logo_check_status`, `safe_zone_status`, `human_qa_status`, `legal_doc_ref`, `asset_path`, `utm_campaign`.

**Giới hạn hiện tại:** Khoảng giá VND trong `sku_truth_pack.json` là tham khảo thị trường (`MARKET_ESTIMATE`: niêm yết hãng ~350.000–370.000đ, bán lẻ thực tế ~170.000–230.000đ, Flash Sale Mall ~150.000–180.000đ). Ma trận 36 slot trong `creative_slots.json` vẫn giữ trạng thái `PENDING_VITA_RUN` (chờ ảnh RAW D65 và Phiếu công bố VN thật).

---

## 7. Kết quả kiểm chứng thực tế trên Vita Dream (Run 3–5, ngày 22/12/2026)

| Lượt chạy | Trạng thái | Credit biến động | Phát hiện kỹ thuật chính |
| --- | --- | --- | --- |
| **Run 3** (toàn luồng ban đầu) | Lỗi runtime tại `text-pregen-audit` | `80.195 → 79.684` (`-511`) | Đầu ra `text-strategy` dài `36.008` ký tự, bị vượt giới hạn Zod `<= 50.000` ký tự ở bước sau. Đã khắc phục bằng cách siết JSON gọn 12 mục (`4.723` ký tự). |
| **Run 4** (chạy từ `text-strategy`) | `Pre-Gen PASS`, `QC FAIL → HITL` | `79.684 → 49.958` (`-29.726`) | Sinh **16 tài sản thật** (`3` ảnh tĩnh, `3` ảnh Shopee `1:1`, `6` ảnh Safe-Zone `9:16`, `2` video `4s`, `1` giọng đọc `0:34`, `1` nhạc nền `2:55`). Cổng `if-pregen-pass` rẽ `then`; `agent-qc-gate` chặn `FAIL` đúng thiết kế Fail-Closed. |
| **Run 5** (chạy lại chọn lọc sau 4 cụm sửa) | `Pre-Gen PASS`, `QC FAIL → HITL` | `49.280,70 → 28.864,73` (`-20.415,97` theo API số dư) | Đổi 2 video sang `Veo 3.1 Lite` (`9:16`, `4s`, `1080p`, tắt âm, `1.000` cr/clip), sửa prompt Shopee/Safe-Zone, gắn chip `@mention` vào `agent-hitl` & `agent-handover`. `0` rò lưới overlay; `3/6` Safe-Zone đạt; Shopee nền trắng `RGB 252` và `1.531–1.725 KB` đạt nhưng bbox `49,2%–51,5%` `< 60%`; video đạt container `1080×1920` nhưng còn letterbox viền đen (`70,3%`/`71,3%`); `ΔE00` thân son `2,93–4,31`; `agent-hitl` đã đọc trực tiếp JSON QC thật. |

*(Lưu ý: API `/credits/spent` theo từng node trên Vita Dream trả `HTTP 406` nên credit được đối soát theo chênh lệch số dư quỹ chung. Khoảng chênh `~677,30` giữa cuối Run 4 và trước Run 5 không phát sinh từ thao tác chạy lại của bộ kiểm thử này. Toàn bộ dữ liệu chi tiết đã ẩn UUID nội bộ được lưu tại `data/romand/vita_run_log.json`.)*
