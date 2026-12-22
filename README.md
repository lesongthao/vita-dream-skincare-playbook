# rom&nd · The Juicy Lasting Tint (Renewed 3,5 g) — Playbook Ngày 1 v2

Trang web tĩnh theo hướng **Beauty Editorial Playbook**, xây dựng bằng **Astro** (nền cấu trúc từ `satnaing/astro-paper` MIT), **Tailwind CSS v4** và **Cytoscape.js + cytoscape-dagre** để trình bày đặc tả kỹ thuật v2 trên nền tảng Vita Dream.

- **Đường dẫn triển khai GitHub Pages:** `https://lesongthao.github.io/vita-dream-skincare-playbook/`
- **Trạng thái dữ liệu hiện tại:** Đã chạy kiểm chứng thực tế trên Vita Dream qua **3 lượt (Run 3–5)** (`Pre-Gen PASS`, `QC FAIL → HITL`, chi tiết tại `data/romand/vita_run_log.json`). Lô sản xuất **36 slot** chuẩn D65 vẫn giữ trạng thái `PENDING_VITA_RUN` cho tới khi có ảnh chụp RAW + Phiếu công bố mỹ phẩm thật.
- **Trạng thái số liệu màu:** `HEX` / `CIE L*a*b*` trong `data/romand/sku_truth_pack.json` đang gắn cờ `UNVERIFIED_ESTIMATE` cho đến khi đo bằng máy quang phổ dưới ánh sáng D65 kèm ColorChecker.
- **Trạng thái kiểm thử tự động:** `47/47 pytest passed` (`scripts/romand_qc/`).
- **Cấu trúc đồ thị v2:** `26 node / 36 cạnh`, `0` chu trình, đủ 10 `type` hợp lệ (`assets/romand/romand-tjlt-workflow.json`), `0` lỗi validation trên canvas Vita Dream.
- **Độ chính xác công thức `CIEDE2000 (ΔE00)`:** `max_abs_error = 4.12e-5` (ngưỡng `1e-4` trên 8 vector chuẩn Sharma et al.).

## 6 trang chính

| Đường dẫn | Chức năng |
| --- | --- |
| `/` | Editorial Cover, thanh trạng thái trung thực, so sánh vỏ Renewed 3,5 g vs Legacy 5,5 g và bảng 8 lỗi khắc phục từ v1 (`SOLA LAB`) → v2 (`rom&nd`). |
| `/shades/` | Lookbook 3 màu (`#02 Nucadamia [cũ #23]`, `#03 Bare Grape [cũ #25]`, `#13 Eat Dotori`), ảnh `packshot_*` + `swatch_*` + đối chiếu `legacy_packshot_*`, GS1 barcode, bảng màu Hàn `chart_renewed_shades.jpg` và lightbox `<dialog>`. |
| `/workflow/` | Sơ đồ DAG tương tác bằng `Cytoscape.js` + `cytoscape-dagre` (tự động bố cục `LR`/`TB`, compound group `foreach`, cạnh `then`/`else`, lọc 5 chặng, ngăn chi tiết node, tải JSON gốc và 2 file v1 đối chiếu). |
| `/lab/` | Compliance Linter chạy trực tiếp trên trình duyệt theo 16 rule `compliance_rules.json` (hỗ trợ tiếng Việt có dấu & không dấu `đ→d`) + Safe-Zone Simulator theo pixel gốc (`TT 9:16`, `META_REELS 9:16`, `META_FEED 4:5`, `SHOPEE_MALL 1:1`). |
| `/library/` | Ma trận 36 slot `RUN01`, lọc theo màu/góc/kênh/từ khóa, xem chi tiết slot, xuất **CSV 28 cột UTF-8-SIG** khớp `manifest_template.csv` và tải `qc_report.json`. |
| `/playbook/` | Render trực tiếp `PLAYBOOK.md`, `INPUT_GUIDE.md` và `SOURCES.md` kèm mục lục neo và mục Giấy phép / Ghi công MIT. |

## Chạy cục bộ

Yêu cầu: **Node.js >= 22** và **Python 3.12+**.

```powershell
# 1. Cài đặt phụ thuộc giao diện
npm install

# 2. Đồng bộ assets/data gốc vào public/ và chạy dev server
npm run dev

# 3. Kiểm tra kiểu TypeScript/Astro và build tĩnh vào dist/
npm run build

# 4. Chạy bộ kiểm thử Python (QC, đo màu, validator đồ thị, linter)
python -X utf8 -B -m pytest tests -q
```

Script `scripts/sync_public_assets.mjs` chạy tự động ở `predev` và `prebuild` để sao chép một nguồn sự thật duy nhất (`assets/romand/`, `data/romand/`, `assets/sola-lab-*.json`) vào `public/` (thư mục đích đã được đưa vào `.gitignore`).

## Triển khai GitHub Pages

Workflow CI/CD nằm tại `.github/workflows/deploy.yml` (Node 22, `npm ci`, `npm run build`, `actions/upload-pages-artifact@v3`, `actions/deploy-pages@v4`).

Khi bật GitHub Pages lần đầu trên repository: vào **Settings → Pages → Build and deployment → Source** và chọn **`GitHub Actions`**.

## Dữ liệu hồi quy v1 được giữ lại

Hai tệp `assets/sola-lab-master-dag.json` (18 node) và `assets/sola-lab-revised-draft.json` (23 node) được giữ nguyên để phục vụ kiểm thử hồi quy trong `tests/test_workflow_validator.py` và đối chiếu kỹ thuật trên trang `/workflow/`. Toàn bộ mã vỏ UI cũ (`index.html`, `styles.css`, `app.js`, `css/`, `js/`, `fonts/`, `images/`) đã được lưu ở tag Git `archive/sola-lab-v1`.

## Bản quyền & phạm vi sử dụng

Toàn bộ ảnh packshot, swatch, bảng màu và logo `rom&nd` thuộc bản quyền `rom&nd / iFamilySC Co., Ltd.`, chỉ dùng để nghiên cứu và minh họa giáo dục nội bộ, không dùng cho mục đích thương mại. Xem chi tiết giấy phép mã nguồn mở tại [THIRD_PARTY_NOTICES.txt](THIRD_PARTY_NOTICES.txt).
