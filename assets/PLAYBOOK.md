---
name: sola-lab-performance-ad-factory
description: Tài liệu Playbook bài tập ngày 1 hướng A trên Vita Dream cho thương hiệu kem chống nắng giả định SOLA LAB (Inputs -> Steps -> Outputs, kèm đối chiếu hai phiên bản cấu hình Workflow và giới hạn nguồn dữ liệu).
version: 1.3.0
brand: SOLA LAB (Invisible Air UV Gel SPF50+ PA++++ - đề bài giả định)
---

# SOLA LAB / Playbook ngày 1, phương án A

SOLA LAB và thông số Invisible Air UV Gel SPF50+ PA++++ là giả định của bài tập. Ảnh, video và âm thanh do AI tạo để minh họa. Chưa có dữ liệu kiểm nghiệm công dụng hoặc kết quả duyệt quảng cáo.

## 1. Bài toán và mục tiêu

Nhóm tiếp thị muốn thử bốn cách giới thiệu kem chống nắng trong ngày hè. Kịch bản đặt mục tiêu 12 đến 20 biến thể mỗi 5 đến 7 ngày. Các con số này là giả định để lập kế hoạch, chưa có thống kê ngành hay số liệu chiến dịch.

1. Đối chiếu dáng chai trắng, vòng cổ hổ phách và chữ SOLA LAB với ảnh tham chiếu. Kiểm tra chữ nhỏ ở góc nghiêng và trong video.
2. Rà cụm từ cam kết tuyệt đối và điều trị bệnh, sau đó đọc lại toàn bộ nội dung.
3. Thử chừa 20% phía trên, 25% phía dưới và 18% mép phải khung dọc 9:16. Đây là ước lượng cho khung mô phỏng. Giao diện thật có thể che các vùng khác.

## 2. Đầu vào chuẩn hóa (Inputs)
| Thành phần đầu vào | Vai trò trong Playbook | Giá trị giả định áp dụng (SOLA LAB) |
| :--- | :--- | :--- |
| `SKU_Brief` (`ask-1`) | Thông tin đề bài mẫu, đối tượng người xem và kênh định dạng | SOLA LAB Gel chống nắng (thông số giả định SPF50+ PA++++) cho bối cảnh ngày nắng nóng và đi làm văn phòng |
| `Anchor_01_Bottle` (`media-1`) | Ảnh mẫu chai tham chiếu (tạo bằng AI) để neo ngoại quan chai | `anchor_01_bottle.png` (1024x1024 px) |
| `Anchor_02_Texture` (`media-2`) | Ảnh mẫu kết cấu gel tham chiếu (tạo bằng AI) trên kính mờ | `anchor_02_texture.png` (1024x1024 px, không chứa thân chai) |
| `Sample_Phrase_List` | Danh sách 9 nhóm cụm từ mẫu cần tránh trong bản nháp | Xem Mục 4 bên dưới |

## 3. Các bước dự kiến và hai bản cấu hình

Từ đề bài và hai ảnh mẫu, soạn bốn hướng nội dung gồm nắng hè, cận cảnh gel, buổi sáng đi làm và so sánh hoặc bộ đôi. Rà câu chữ trước khi tạo ảnh. Dự kiến chuyển bố cục sang các tỉ lệ khác, tạo video và âm thanh, sau đó đối chiếu tệp và tổng hợp bảng nội dung. Câu lệnh trong JSON mô tả ý định thiết kế.

| Thành phần | Sơ đồ ban đầu | Bản nháp đã sửa |
| --- | --- | --- |
| Tệp cấu hình | `sola-lab-master-dag.json` | `sola-lab-revised-draft.json` |
| Cấu trúc | 18 bước, 27 đường nối | 23 bước, 31 đường nối, trong đó 5 bước con được tính trong 23 bước |
| Hai ảnh mẫu | Hai mảng `sources` rỗng | Mỗi mảng có một mục. Đường dẫn đã ẩn, chưa kiểm tra khả năng truy cập |
| Vòng lặp thứ nhất | Chưa có bước con | Thêm `image-5` cho ảnh vuông |
| Vòng lặp thứ hai | Chưa có bước con và thiếu bốn kết nối từ các bước ảnh | Thêm bốn bước con cho khung dọc và nối từ `image-1` đến `image-4` vào vòng lặp |
| Tham chiếu ảnh và video | Mảng `refs` rỗng | Đã khai báo tham chiếu cho các bước ảnh và video |
| Hai bước video | 16:9, 6 giây | 9:16, 4 giây |

Trong cả hai sơ đồ, `if-1` so sánh đầu ra `text-2` với chuỗi `PASS`. Nhánh giọng đọc `speech-1` nối trực tiếp từ `text-1`. Vì vậy cần rà riêng kịch bản giọng đọc. Điều kiện trong sơ đồ chưa chứng minh rằng nội dung được duyệt.

**Lịch sử được ghi nhận cho bản nháp chưa có lượt chạy nào.** Chưa kiểm chứng việc thực thi, chi phí hoặc đầu ra tự động. Hai bước video trong sơ đồ cũng không đủ căn cứ để xác định nguồn của ba video hiện có.

Ảnh `workflow_master_dag.png` chỉ minh họa sơ đồ ban đầu. Bản vẽ tương tác sắp lại các bước theo nhóm. Nét đứt thể hiện quan hệ bước con với vòng lặp và không tính vào số đường nối. Ví dụ, `image-5` thuộc `foreach-1` và tham chiếu `media-1`. JSON không ghi cạnh trực tiếp vào hoặc ra ở bước này. Các bản JSON công khai đã ẩn định danh và đường dẫn riêng, chỉ dùng để đọc cấu hình.

## 4. Rà lời quảng cáo

Công cụ dò chín nhóm từ mẫu dưới đây và rà thêm các cụm trong hai lời đọc AI. Chọn “Giọng AI chia sẻ” hoặc “Giọng AI thuyết minh” để đối chiếu kịch bản với phần được đánh dấu. Có thể thử bản viết lại và khôi phục câu ban đầu. Thao tác này chỉ sửa chữ trong ô soạn thảo, giữ nguyên tệp âm thanh và dữ liệu thư viện.

Với câu tự nhập, công cụ đánh dấu vị trí cần viết lại để người soạn tự chỉnh. Một câu không trùng mẫu vẫn cần đọc lại theo ngữ cảnh và đối chiếu hồ sơ sản phẩm.

| Ví dụ cần rà | Hướng biên tập |
| --- | --- |
| Chống nắng 100% | Bỏ cam kết tuyệt đối |
| Không bao giờ bắt nắng | Mô tả bối cảnh dùng trong ngày hè |
| Cả ngày không cần thoa lại | Đối chiếu hướng dẫn sử dụng |
| Trị mụn | Bỏ lời hứa điều trị |
| Trị nám | Tránh suy diễn tác dụng từ ảnh mẫu |
| Chữa viêm da | Bỏ tuyên bố chữa bệnh |
| Trắng sau 3 ngày | Bỏ mốc thời gian chưa có thử nghiệm |
| Hiệu quả vĩnh viễn | Mô tả kết cấu thay cho cam kết dài hạn |
| Bác sĩ cam kết khỏi | Bỏ lời chứng thực chưa xác minh |

## 5. Thư viện có sẵn và cách kiểm tra

Thư viện có 20 tệp với tổng dung lượng 29.876.383 byte (28,49 MiB). Chưa có nhật ký liên kết bộ tệp này với một lượt chạy của hai sơ đồ.

**Hình ảnh**

2 ảnh tham chiếu 1024 × 1024 px và 12 ảnh quảng cáo theo bốn ý tưởng, mỗi ý tưởng có ba tỉ lệ 1:1, 4:5 và 9:16.

**Video**

3 video MP4 dọc 720 × 1280 px, mỗi video dài 4 giây. Các tệp lần lượt minh họa chất gel, nắng hè và buổi sáng.

**Âm thanh**

3 tệp MP3 rời. Khi xem thử, trình duyệt có thể phát song song video tắt âm gốc và một tệp MP3.

| Tệp | Thời lượng phát trên Edge | Nhãn phút và giây |
| --- | --- | --- |
| `SL_VO_01_UGC.mp3` | 10,19 giây | 0:10 |
| `SL_VO_02_EXPERT.mp3` | 12,93 giây | 0:12 |
| `SL_BGM_SUMMER.mp3` | 30,77 giây | 0:30 |

Nhãn bỏ phần lẻ của giây. Hai giọng AI chỉ mô phỏng cách chia sẻ và thuyết minh. Mọi công dụng trong lời thoại đều chưa có bằng chứng. Giọng AI chia sẻ nhắc đến cảm giác thoáng nhẹ, thấm nhanh trong năm giây, không vệt trắng và không bí rít. Lời thuyết minh còn đề cập đến cảm giác mỏng nhẹ, độ tiệp da nhanh và sự phù hợp với khí hậu nóng ẩm. Các nội dung này chưa được kiểm chứng. Chỉ số bảo vệ trên nhãn là giả định. Chưa xác minh quyền sử dụng thương mại của nhạc nền.

**Xuất danh mục**

Trong Thư viện, chọn nhóm hoặc tỉ lệ rồi tải CSV. Mỗi dòng tương ứng một tệp. Câu mở đầu, văn bản, nút mẫu và ghi chú dùng chung dữ liệu với giao diện. Hai dòng giọng đọc giữ lời thoại để đối chiếu. Cột `note` ghi giới hạn từng tệp, cột `scope` ghi giới hạn chung. Danh mục này phục vụ bài tập, chưa được duyệt để chạy quảng cáo.

## 6. Nguồn số liệu và giới hạn

**Thông số tệp**

`scripts/audit_batch.py` đọc kích thước ảnh và dung lượng từ tệp. Thời lượng phát và độ phân giải video được ghi lại từ trình phát Edge. Cần đo lại nếu đổi tệp.

**Mô hình và chi phí**

Trong `data/creatives.json`, tên mô hình, độ trễ và credit do người soạn khai báo trong mã nguồn. Tổng 13.516,5 credit là phép cộng các giá trị khai báo, chưa đối soát với nhật ký hay hóa đơn. Chưa có cơ sở quy đổi ra tiền hoặc tính chi phí bản nháp.

**Chỉ báo về ảnh**

`data/qc_audit.json` chỉ chấm 14 ảnh theo ngưỡng tự đặt về tỉ lệ, độ biến thiên độ sáng và khoảng cách màu. Dải phải dùng 18% chiều rộng từ 35% đến 85% chiều cao trên ảnh dọc. Phép đo không nhận diện chai hoặc chữ bị che. Từ 100 điểm, trừ 15 nếu sai số tỉ lệ lớn hơn 0,02, trừ 8 nếu độ lệch chuẩn độ sáng dải trên vượt 0,22, trừ 7 nếu dải phải của ảnh dọc vượt 0,20 và trừ 6 nếu điểm gần bảng màu dưới 70. Ảnh `SL_BOFU_A4_9x16.png` bị trừ 8, 7 và 6 điểm, còn 79/100. Ảnh dưới ngưỡng nội bộ 85 nên cần rà vị trí chai bên phải trên khung mô phỏng. Video và âm thanh chưa chấm điểm.

**Kiểm tra thủ công**

Khi rà từng tệp, mở ảnh gốc, so với mẫu chai hoặc mẫu gel, bật vùng chừa trên khung dọc, nghe từng tệp và rà lời quảng cáo. Chưa có chứng nhận chất lượng, an toàn bố cục hoặc hiệu quả kinh doanh.
