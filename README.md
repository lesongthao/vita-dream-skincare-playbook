# SOLA LAB / Vita Dream ngày 1, phương án A

[Đường dẫn đã nộp](https://lesongthao.github.io/vita-dream-skincare-playbook/)

Bài tập thương hiệu giả định với 20 tệp AI có sẵn. Mở [Playbook](assets/PLAYBOOK.md) để xem đầu vào, các bước dự kiến, danh mục và giới hạn số liệu.

[Sơ đồ ban đầu](assets/sola-lab-master-dag.json) có 18 bước, 27 đường nối và [ảnh toàn cảnh](assets/workflow_master_dag.png).

[Bản nháp](assets/sola-lab-revised-draft.json) có 23 bước và 31 đường nối. Lịch sử được ghi nhận chưa có lượt chạy. Không có căn cứ gán 20 tệp cho một lượt chạy của hai sơ đồ.

[Danh mục](data/creatives.json) gồm 14 ảnh, 3 video và 3 tệp MP3. Mô hình, độ trễ và credit là dữ liệu khai báo chưa đối soát.

[Chỉ báo nội bộ](data/qc_audit.json) dùng ngưỡng tự đặt cho ảnh. Vùng chừa trong khung mô phỏng chỉ là ước lượng. Chưa xác nhận quyền thương mại, kiểm nghiệm công dụng hay phê duyệt quảng cáo.

## Xem cục bộ

Từ thư mục dự án, chạy `python -m http.server 8765 --bind 127.0.0.1` nếu chưa có máy chủ. Mở [trang xem thử](http://127.0.0.1:8765/). Nhấn Ctrl K để tìm tệp hoặc bước. Trong Thư viện, CSV xuất theo bộ lọc hiện tại.

Bảng khai báo trong `scripts/creative_inputs.py` cung cấp nội dung và thông số cho 20 tệp. Lệnh `python -X utf8 -B scripts/audit_batch.py` dùng NumPy và Pillow để tính chỉ báo ảnh và tạo lại hai tệp JSON. Giao diện, CSV và hai kịch bản mẫu trong mục Rà câu chữ cùng đọc từ `data/creatives.json`. Thời lượng và độ phân giải video phải được đối chiếu lại trên trình duyệt nếu thay tệp.
