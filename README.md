# SOLA LAB · Autonomous Performance Creative OS (Vita Dream Day 1 · Option A)

Live Interactive Ad Lab: **https://lesongthao.github.io/vita-dream-skincare-playbook/**

Hệ thống Playbook + 18-Node Master Workflow DAG + 20 ấn phẩm đa phương thức sản xuất thật trên **Vita Dream** cho bài toán chống *Creative Fatigue* ngành Skincare D2C (`SOLA LAB — Invisible Air UV Gel SPF50+ PA++++`).

## Cấu trúc bàn giao
- `assets/PLAYBOOK.md` — Tài liệu Playbook chuẩn `Inputs → Steps → Outputs`, bộ lọc 12 từ cấm Meta/TikTok Ads và quy chuẩn Safe-Zone 3 nền tảng.
- `assets/sola-lab-master-dag.json` & `assets/workflow_master_dag.png` — Workflow DAG 18 nút / 27 luồng xuất trực tiếp từ Vita Dream.
- `assets/` — 20 ấn phẩm thật: 2 Product Master Anchors (`1024×1024`), 12 Ảnh Performance Ads (`4 góc × 3 tỉ lệ 1:1, 4:5, 9:16`), 3 Video `9:16` 4s (`Veo 3.1 Lite`), 2 Voiceover tiếng Việt (`Eleven v4`), 1 Nhạc nền ambient (`Lyria 3 Clip`).
- `scripts/audit_batch.py`, `data/creatives.json`, `data/qc_audit.json` — Kết quả kiểm định Python QC tự động và bảng đo Unit Economics thực tế (`13.516,5` credits, `19/20 PASS`, `28,49 MB`).
- `index.html`, `styles.css`, `app.js`, `js/` — Trung tâm điều hành tương tác (Live Shopee/Meta/TikTok Ad Simulator, Safe-Zone 9:16 Overlay, Ad Policy Compliance Linter, Anchor Consistency Compare, Export Campaign CSV).
