# Runbook Chạy Thủ Công / Kiểm Chứng Trên Vita Dream (`rom&nd` v2)

- **Workflow nguồn:** `assets/romand/romand-tjlt-workflow.json` (`26` node / `45` cạnh)
- **Nguyên tắc tiết kiệm credit:** Chạy thử nghiệm (Pilot) riêng **`#02 Nucadamia`** trước; kiểm tra vỏ `3,5 g` bóng 2 lớp, chữ `rom&nd` đủ `&`, và màu `Warm-Neutral` ổn rồi mới mở rộng sang `#03 Bare Grape` và `#13 Eat Dotori`.

## 1. Bảng tệp tải lên 3 node `media`

| Node ID | Tệp tải lên từ `assets/romand/` |
| --- | --- |
| `media-packshot` | `anchors/packshot_nucadamia_02.jpg`, `anchors/packshot_bare_grape_03.jpg`, `anchors/packshot_eat_dotori_13.jpg` |
| `media-swatch` | `anchors/swatch_nucadamia_02.jpg`, `anchors/swatch_bare_grape_03.jpg`, `anchors/swatch_eat_dotori_13.jpg` |
| `media-logo-safezone` | `anchors/logo_romand.png`, `overlays/safezone_tt_9x16.png`, `overlays/safezone_meta_reels_9x16.png`, `overlays/safezone_meta_feed_4x5.png`, `overlays/safezone_shopee_mall_1x1.png` |

## 2. Danh sách đầy đủ các node & prompt copy-paste

### 1. `ask-sku-brief` — Thông tin SKU Truth Pack & chiến dịch
- type=`ask`

### 2. `media-packshot` — Anchor 01 · Packshot Renewed 3,5 g
- type=`media`

### 3. `media-swatch` — Anchor 02 · Swatch thật 3 tông da
- type=`media`

### 4. `media-logo-safezone` — Anchor 03 · Logo rom&nd & Safe-Zone PNG
- type=`media`

### 5. `text-strategy` — Chiến lược 4 góc phễu (JSON)
- type=`text`
- refs: `step:ask-sku-brief`

```text
Lập kế hoạch JSON cho 4 góc creative (SWATCH, TEXTURE, ROUTINE, DEAL) trên 3 màu Renewed 3,5 g (#02 Nucadamia [cũ #23], #03 Bare Grape [cũ #25], #13 Eat Dotori) × 3 tông da (VN_FAIR, VN_MEDIUM, VN_TAN) × 3 kênh chính (TT 9:16, META_FEED 4:5, SHOPEE_MALL 1:1). Ghi rõ hook_text, primary_copy, cta_text, kịch bản VO và disclaimer màu sắc phụ thuộc ánh sáng/sắc tố môi nền. Không dùng số liệu kiểm nghiệm giả định. Đầu vào: @[Thông tin SKU Truth Pack & chiến dịch](step:ask-sku-brief).
```

### 6. `text-pregen-audit` — Tiền kiểm pháp lý & chính sách (Pre-Gen)
- type=`text`
- refs: `step:text-strategy`

```text
Kiểm toán toàn bộ hook_text, primary_copy, cta_text và kịch bản VO trong @[Chiến lược 4 góc phễu (JSON)](step:text-strategy) theo 16 quy tắc compliance_rules.json (Luật 75/2025/QH15, NĐ 38/2021/NĐ-CP, NĐ 181/2013/NĐ-CP, TT 06/2011/TT-BYT, TikTok Shop VN, Meta Ads). Xóa/chặn claim tuyệt đối, điều trị bệnh, hiệu ứng tiêm filler, số liệu % giả định, nhầm lẫn 3,5 g vs 5,5 g và thiếu nhãn QC/AI. Xuất trường status duy nhất là "PASS" (khi 0 vi phạm BLOCK) hoặc "FIX" kèm danh sách rule_id cần sửa.
```

### 7. `if-pregen-pass` — Cổng Pre-Gen Compliance Gate
- type=`if`, if=`@step:text-pregen-audit equals PASS`

### 8. `agent-copy-rework` — Sửa copy & VO (tối đa 2 lần)
- type=`agent`

```text
Nhánh else của cổng tiền kiểm @[Cổng Pre-Gen Compliance Gate](step:if-pregen-pass). Đọc danh sách rule_id vi phạm và viết lại copy/VO theo rewrite_guidance trong compliance_rules.json. Giới hạn retry <= 2 lượt tự động; nếu vẫn còn lỗi BLOCK sau lượt 2 thì dừng quy trình và gắn cờ ESCALATE_LEGAL cho nhân sự pháp chế duyệt tay (không tự động chuyển sang khâu sinh ảnh/video/speech).
```

### 9. `image-swatch-4x5` — SWATCH · 3 tông da · 4:5
- type=`image`, ratio=`4:5`
- refs: `step:if-pregen-pass`, `step:media-packshot`, `step:media-swatch`

```text
Tạo bố cục ảnh 4:5 cho Meta Feed (1080x1350) góc SWATCH sau khi đạt @[Cổng Pre-Gen Compliance Gate](step:if-pregen-pass). Khóa nguyên pixel thỏi son vỏ ngoài trong suốt bóng 2 lớp + nắp trong bóng cùng tông màu, logo rom&nd viền mảnh khắc quanh nắp, chữ dọc THE JUICY LASTING TINT bản 3,5 g từ @[Anchor 01 · Packshot Renewed 3,5 g](step:media-packshot) và sắc son từ @[Anchor 02 · Swatch thật 3 tông da](step:media-swatch). Nền studio trung tính D65, không ám vàng/xanh, chừa lề 60 px cho chữ và disclaimer.
```

### 10. `image-texture-1x1` — TEXTURE · Cận cảnh chất son · 1:1
- type=`image`, ratio=`1:1`
- refs: `step:if-pregen-pass`, `step:media-packshot`, `step:media-swatch`

```text
Tạo ảnh macro 1:1 (1080x1080) góc TEXTURE sau khi đạt @[Cổng Pre-Gen Compliance Gate](step:if-pregen-pass). Đặt thân son 3,5 g nguyên gốc từ @[Anchor 01 · Packshot Renewed 3,5 g](step:media-packshot) cạnh vệt chất son bóng trong từ @[Anchor 02 · Swatch thật 3 tông da](step:media-swatch). Ánh sáng D65 trung tính, giữ đúng chữ 'rom&nd' và không biến dạng hình học thân son.
```

### 11. `image-routine-4x5` — ROUTINE · Ứng dụng đi làm · 4:5
- type=`image`, ratio=`4:5`
- refs: `step:if-pregen-pass`, `step:media-packshot`, `step:media-swatch`

```text
Tạo ảnh 4:5 cho Meta Feed (1080x1350) góc ROUTINE sau khi đạt @[Cổng Pre-Gen Compliance Gate](step:if-pregen-pass). Bối cảnh bàn trang điểm ánh sáng ban ngày trung tính, giữ nguyên sản phẩm 3,5 g từ @[Anchor 01 · Packshot Renewed 3,5 g](step:media-packshot) và màu son thực tế từ @[Anchor 02 · Swatch thật 3 tông da](step:media-swatch). Không chèn hiệu ứng Before/After.
```

### 12. `foreach-shopee-cover` — Lặp ảnh bìa Shopee Mall 1:1
- type=`foreach`

### 13. `image-shopee-1x1` — Ảnh bìa Shopee Mall 1:1 nền trắng
- type=`image`, parent=`foreach-shopee-cover`, ratio=`1:1`
- refs: `step:media-packshot`

```text
Tạo ảnh bìa Shopee Mall tỉ lệ 1:1 (1024x1024, <= 2048 KB) cho mục hiện tại: @step:item. Nền trắng thuần #FFFFFF, sản phẩm chiếm tối thiểu 60% khung hình, tuyệt đối không chèn text khuyến mãi, badge giá hay viền. Khóa nguyên thân son và chữ rom&nd từ @[Anchor 01 · Packshot Renewed 3,5 g](step:media-packshot).
```

### 14. `foreach-vertical-safezone` — Lặp Safe-Zone dọc 9:16 (TT / Reels)
- type=`foreach`

### 15. `image-sz-swatch-9x16` — Safe-Zone 9:16 · SWATCH (từ 4:5)
- type=`image`, parent=`foreach-vertical-safezone`, ratio=`9:16`
- refs: `step:image-swatch-4x5`, `step:media-logo-safezone`

```text
Mở rộng khung ảnh nguồn 4:5 sang 9:16 (1080x1920) theo vùng an toàn: @step:item. Chừa vùng giao diện theo lưới ở @[Anchor 03 · Logo rom&nd & Safe-Zone PNG](step:media-logo-safezone), đặt chủ thể và chữ ở vùng trung tâm an toàn, giữ nguyên màu son từ @[SWATCH · 3 tông da · 4:5](step:image-swatch-4x5). Không thêm claim mới.
```

### 16. `image-sz-texture-9x16` — Safe-Zone 9:16 · TEXTURE (từ 1:1)
- type=`image`, parent=`foreach-vertical-safezone`, ratio=`9:16`
- refs: `step:image-texture-1x1`, `step:media-logo-safezone`

```text
Mở rộng khung ảnh nguồn 1:1 sang 9:16 (1080x1920) theo vùng an toàn: @step:item. Dùng khung lưới ở @[Anchor 03 · Logo rom&nd & Safe-Zone PNG](step:media-logo-safezone), giữ nguyên vỏ bóng 2 lớp và chất son từ @[TEXTURE · Cận cảnh chất son · 1:1](step:image-texture-1x1). Không đổi màu hoặc thêm chữ khuyến mãi.
```

### 17. `image-sz-routine-9x16` — Safe-Zone 9:16 · ROUTINE (từ 4:5)
- type=`image`, parent=`foreach-vertical-safezone`, ratio=`9:16`
- refs: `step:image-routine-4x5`, `step:media-logo-safezone`

```text
Mở rộng khung ảnh nguồn 4:5 sang 9:16 (1080x1920) theo vùng an toàn: @step:item. Dùng khung lưới ở @[Anchor 03 · Logo rom&nd & Safe-Zone PNG](step:media-logo-safezone), giữ nguyên sắc son và bố cục bàn trang điểm từ @[ROUTINE · Ứng dụng đi làm · 4:5](step:image-routine-4x5). Không thêm Before/After.
```

### 18. `video-swatch-4s` — Video 01 · Swatch bóng 9:16 · 4s
- type=`video`, ratio=`9:16`, duration=`4s`
- refs: `step:image-swatch-4x5`, `step:media-swatch`

```text
Video dọc 9:16 thời lượng 4s (1080x1920): chuyển động chậm cận cảnh vệt swatch tint bóng dưới ánh sáng D65 trung tính, bám sát bố cục @[SWATCH · 3 tông da · 4:5](step:image-swatch-4x5) và đúng tông màu từ @[Anchor 02 · Swatch thật 3 tông da](step:media-swatch). Không làm phồng môi hay lệch sắc nền.
```

### 19. `video-texture-4s` — Video 02 · Xoay vỏ 3,5 g 9:16 · 4s
- type=`video`, ratio=`9:16`, duration=`4s`
- refs: `step:image-texture-1x1`, `step:media-packshot`

```text
Video dọc 9:16 thời lượng 4s (1080x1920): xoay nhẹ 30 độ quanh thân trụ vỏ ngoài trong suốt bóng 2 lớp + nắp trong bóng cùng tông màu (logo rom&nd viền mảnh khắc quanh nắp, chữ dọc THE JUICY LASTING TINT) bản 3,5 g dưới dải phản sáng trắng trung tính D65, tham chiếu @[TEXTURE · Cận cảnh chất son · 1:1](step:image-texture-1x1) và giữ nguyên chữ rom&nd từ @[Anchor 01 · Packshot Renewed 3,5 g](step:media-packshot).
```

### 20. `speech-vo` — Giọng đọc AI (sau cổng Pre-Gen)
- type=`speech`

```text
Nội dung quảng cáo có sử dụng bối cảnh hỗ trợ AI. Phiên bản Renewed 3,5 g của rom&nd The Juicy Lasting Tint có vỏ bóng trong suốt hai lớp, gồm ba sắc tiêu biểu: #02 Nucadamia đỏ nâu nude trung tính ấm, #03 Bare Grape hồng nho lạnh và #13 Eat Dotori đỏ nâu gạch ấm. Màu sắc hiển thị phụ thuộc ánh sáng, màn hình và sắc tố môi nền. @[Cổng Pre-Gen Compliance Gate](step:if-pregen-pass)
```

### 21. `music-bgm` — Nhạc nền không lời (Ambient sáng)
- type=`music`
- refs: `step:if-pregen-pass`

```text
Nhạc nền không lời nhẹ nhàng 104 BPM, âm sắc trong trẻo trung tính phù hợp nội dung làm đẹp tối giản, kích hoạt sau @[Cổng Pre-Gen Compliance Gate](step:if-pregen-pass). Kiểm tra giấy phép thương mại trước khi chạy quảng cáo.
```

### 22. `agent-qc-gate` — Automated QC Gate (Delta E00, OCR, Safe-Zone)
- type=`agent`

```text
Kiểm định tự động Fail-Closed cho toàn bộ tài sản từ @[Lặp ảnh bìa Shopee Mall 1:1](step:foreach-shopee-cover), @[Lặp Safe-Zone dọc 9:16 (TT / Reels)](step:foreach-vertical-safezone), @[Video 01 · Swatch bóng 9:16 · 4s](step:video-swatch-4s), @[Video 02 · Xoay vỏ 3,5 g 9:16 · 4s](step:video-texture-4s), @[Giọng đọc AI (sau cổng Pre-Gen)](step:speech-vo) và @[Nhạc nền không lời (Ambient sáng)](step:music-bgm) đối chiếu @[Anchor 01 · Packshot Renewed 3,5 g](step:media-packshot) cùng @[Anchor 03 · Logo rom&nd & Safe-Zone PNG](step:media-logo-safezone). Tiêu chí: (1) CIEDE2000 Delta E00 <= 1,5 PASS / 1,5–2,5 WARN / > 2,5 FAIL; (2) OCR chữ 'rom&nd' không mất ký tự '&'; (3) Bounding-box không lấn vùng UI TikTok/Meta; (4) Shopee Mall nền trắng #FFFFFF, <= 2048 KB, sản phẩm >= 60%, không chữ; (5) Không sai finish vỏ hoặc môi phồng kiểu filler. Trả duy nhất "PASS" hoặc "FAIL" kèm JSON chỉ số chi tiết.
```

### 23. `if-qc-pass` — Cổng QC Gate (Pass / HITL)
- type=`if`, if=`@step:agent-qc-gate equals PASS`

### 24. `agent-hitl` — HITL & Circuit Breaker (max_auto_retries=2)
- type=`agent`

```text
Nhánh else của @[Cổng QC Gate (Pass / HITL)](step:if-qc-pass). Áp dụng Circuit Breaker max_auto_retries=2: nếu retry_count < 2, xuất khuyến nghị chỉnh LUT cân bằng trắng D65 / siết mask khóa thỏi son gốc để chạy lại cục bộ; nếu chạm ngưỡng 2 lần mà vẫn Delta E00 > 2,5 hoặc lỗi OCR/Safe-Zone, ngắt mạch tự động và chuyển hàng đợi duyệt tay Human-in-the-loop.
```

### 25. `agent-handover` — Đóng gói bàn giao Media Buying
- type=`agent`

```text
Chỉ chạy từ nhánh then của @[Cổng QC Gate (Pass / HITL)](step:if-qc-pass). Gán tên chuẩn RMND_{LINE}_{VER}_{SHADE_KEY}_{SKINTONE}_{ANGLE}_{CH}_{RATIO}_{YYYYMMDD}_{RUNID}_v{NN}.{ext}, gắn disclaimer_included=true, ai_disclosure=true và utm_campaign đồng bộ theo sku_truth_pack.json.
```

### 26. `text-manifest-csv` — Xuất manifest.csv (28 cột)
- type=`text`
- refs: `step:agent-handover`

```text
Xuất bảng manifest.csv từ @[Đóng gói bàn giao Media Buying](step:agent-handover) đủ 28 cột: asset_id, run_id, brand, line, sku_version, shade_number_new, shade_number_legacy, shade_name, undertone, finish, target_skin_tone, channel, aspect_ratio, px_size, file_size_kb, creative_angle, hook_text, cta_text, disclaimer_included, ai_disclosure, pregen_policy_status, delta_e00, logo_check_status, safe_zone_status, human_qa_status, legal_doc_ref, asset_path, utm_campaign.
```
