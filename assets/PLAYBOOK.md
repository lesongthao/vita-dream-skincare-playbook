---
name: sola-lab-performance-ad-factory
description: Full-Funnel Performance Creative Playbook (Inputs -> Steps -> Outputs) cho ngành Skincare D2C trên Vita Dream, giải quyết bài toán Creative Fatigue trên Shopee 1:1, Meta Feed 4:5 và TikTok/Reels 9:16.
version: 1.0.0
brand: SOLA LAB (Invisible Air UV Gel SPF50+ PA++++)
workflow_id: bfa42bcc-f393-4419-8234-21e37bdd42d3
---

# SOLA LAB · Performance Creative Playbook (Vita Dream)

## 1. Bài toán kinh doanh (Why This Playbook Exists)
Trong chạy quảng cáo Skincare D2C trên Meta Ads, TikTok Ads và Shopee, một mẫu quảng cáo thường tụt hiệu quả sau **5–7 ngày** (*Creative Fatigue*). Đội Performance cần tung đều đặn **12–20 biến thể mỗi tuần** theo nhiều góc tâm lý (TOFU/MOFU/BOFU) và nhiều tỉ lệ khung hình (`1:1`, `4:5`, `9:16`, `Video 4s`, `Voiceover`), nhưng phải giữ **3 ràng buộc sống còn**:
1. **Khóa 100% hình dáng & chữ nhãn chai sản phẩm** (không bị méo tên `SOLA LAB` hay mất vòng cổ hổ phách).
2. **Tuân thủ chính sách quảng cáo mỹ phẩm Meta/TikTok** (cấm tuyên bố y tế tuyệt đối gây khóa tài khoản).
3. **Đúng Safe-Zone giao diện nền tảng** (chừa khoảng trống trên/dưới/phải trên `9:16` để nút Like/Comment/CTA không che mất sản phẩm hay dòng Hook).

---

## 2. Inputs (Đầu vào chuẩn hóa cho Workflow)
| Trường đầu vào | Vai trò trong Workflow DAG | Giá trị mẫu áp dụng (SOLA LAB) |
| :--- | :--- | :--- |
| `SKU_Brief` (`ask-1`) | Tên sản phẩm, USP, đối tượng mục tiêu, ưu đãi mùa hè, kênh chạy | SOLA LAB Invisible Air UV Gel SPF50+ PA++++ · Mỏng nhẹ không bí rít cho nắng 38°C VN · Nữ/Nam văn phòng & SV 20–35t |
| `Anchor_01_Bottle` (`media-1`) | Ảnh chai gốc khóa hình dáng & nhãn in xuyên suốt 15 ấn phẩm ảnh/video | `anchor_01_bottle.png` (1024×1024 studio packshot) |
| `Anchor_02_Texture` (`media-2`) | Ảnh macro kết cấu gel nước trong suốt để chứng minh không nâng tông/vệt trắng | `anchor_02_texture.png` (1024×1024 frosted glass swatch) |
| `Brand_DNA` | Bảng màu & ánh sáng nhất quán toàn lô | Ivory `#F7F4EE`, Warm Stone `#DFD8CC`, Amber Gold `#C98A2E`, Deep Espresso `#2B2520`, Aqua Highlight `#B8DDE3` |
| `Compliance_Rules` | Danh sách 12 cụm từ cấm Meta/TikTok Ads + cách viết thay thế an toàn | Xem Mục 4 bên dưới |

---

## 3. Steps (Quy trình 5 Làn / 18 Node trên Vita Dream `/workflows`)
1. **Lane 1 — Intake & Digital Twin (`ask-1`, `media-1`, `media-2`):**
   - Tạo và lưu vĩnh viễn 2 ảnh Master Anchor vào Thư viện Vita Dream trước khi sinh bất kỳ biến thể nào.
   - Mọi node sinh ảnh/video phía sau bắt buộc gắn tham chiếu `@SOLA LAB Sunscreen Bottle` và nhắc rõ các đặc điểm nhận diện cố định (*frosted pearl-white cylinder, frosted pump cap, amber-gold neck ring, 3-line label*).
2. **Lane 2 — Strategy & Compliance Gate (`text-1` → `text-2` → `if-1`):**
   - `text-1` sinh cấu trúc JSON gồm 4 góc đánh Full-Funnel: **TOFU Pain 38°C**, **MOFU Texture Proof**, **MOFU Office Routine**, **BOFU Duo & Compare**.
   - `text-2` rà soát toàn bộ Hook & Primary Copy theo chính sách mỹ phẩm Meta/TikTok.
   - `if-1` (`Quyết định`) chỉ mở nhánh sản xuất media khi `status == PASS`.
3. **Lane 3 — Multi-Ratio Visual Factory (`foreach-1`, `image-1..4`, `foreach-2`):**
   - Tách riêng cấu hình tỉ lệ chip UI (`1:1`, `4:5`, `9:16`) trước khi chạy `Seedream 5.5` (`1K`) để tránh lượt LLM hỏi lại tỉ lệ.
   - **Bắt buộc không nhồi chữ quảng cáo trực tiếp vào ảnh AI** (`zero overlaid text`) để dễ gắn lớp text/giá chuẩn font tiếng Việt và chạy A/B test nhiều Hook trên cùng 1 nền ảnh.
   - Với `9:16`: đặt chủ thể ở vùng trung tâm lệch trái, chừa trống **20% trên**, **25% dưới** và **18% mép phải** cho UI TikTok/Reels.
4. **Lane 4 — Motion & Audio Factory (`video-1`, `video-2`, `speech-1`, `music-1`):**
   - Sinh 3 clip `9:16` (`Veo 3.1 Lite`, `720p`, `4s`, có âm thanh) làm 3 giây đầu giữ chân người xem (scroll-stopper).
   - Sinh 2 bản Voiceover tiếng Việt (`Eleven v4`: `sarah` phong cách UGC đời thường & `daniel` phong cách chuyên gia) + 1 nhạc nền không lời (`Lyria 3 Clip`, 105 BPM).
5. **Lane 5 — Automated QC & Media Buying Assembly (`agent-1`, `text-3`):**
   - Gắn mã chuẩn Media Buyer: `SL_{FUNNEL}_{ANGLE}_{RATIO}` (vd `SL_TOFU_A1_9x16`).
   - Chạy kiểm định tự động (độ phân giải, tỉ lệ, tương phản vùng đặt Hook, mật độ chi tiết vùng Safe-Zone `9:16`, mức âm lượng) và xuất bảng CSV sẵn sàng nạp vào Meta/TikTok Ads Manager.

---

## 4. Compliance Guard (12 Từ Cấm Mỹ Phẩm Meta/TikTok Ads)
| Cụm từ dễ bị từ chối / khóa Ads | Cách viết thay thế an toàn theo Playbook |
| :--- | :--- |
| *Chống nắng 100% / tuyệt đối* | *Hỗ trợ bảo vệ da trước tia UVA/UVB mỗi ngày (SPF50+ PA++++)* |
| *Trị nám / trị mụn / chữa viêm da* | *Mỏng nhẹ, thoáng da, phù hợp cả làn da dễ bí bách ngày nóng* |
| *Trắng bật tông cấp tốc / sau 3 ngày* | *Tiệp da tự nhiên, trong suốt, không để lại vệt trắng* |
| *Cam kết không bao giờ bắt nắng* | *Đồng hành cùng chu trình chống nắng hàng ngày dưới nắng hè* |
| *Hiệu quả vĩnh viễn / cả ngày không cần thoa lại* | *Cảm giác thoáng nhẹ, dễ dàng thoa lại nhiều lần không vón cục* |

---

## 5. Outputs (Sản phẩm bàn giao đã chạy thật trên Vita Dream)
- **01 Master Workflow DAG** (`18 nodes`, `27 edges`): `sola-lab-master-dag.json` + ảnh chụp toàn cảnh `workflow_master_dag.png`.
- **02 Product Master Anchors:** `anchor_01_bottle.png`, `anchor_02_texture.png`.
- **12 Ảnh Performance Ads (4 góc × 3 tỉ lệ):** `SL_TOFU_A1_*`, `SL_MOFU_A2_*`, `SL_MOFU_A3_*`, `SL_BOFU_A4_*`.
- **03 Clip Video Motion `9:16` 4 giây:** `SL_VID_01_TEXTURE.mp4`, `SL_VID_02_SUNLIGHT.mp4`, `SL_VID_03_ROUTINE.mp4`.
- **02 Voiceover Tiếng Việt + 01 Nhạc nền Ambient:** `SL_VO_01_UGC.mp3`, `SL_VO_02_EXPERT.mp3`, `SL_BGM_SUMMER.mp3`.
- **01 Báo cáo QC Audit tự động:** `data/qc_audit.json` & `data/creatives.json`.
