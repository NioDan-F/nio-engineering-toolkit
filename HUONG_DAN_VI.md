# Hướng dẫn chạy thử và đăng GitHub

1. Giải nén thư mục dự án. Cài Python 3.12 64-bit, chọn Add Python to PATH.
2. Nhấn đúp `setup_windows.bat` để cài thư viện vào môi trường riêng.
3. Nhấn đúp `run_windows.bat` để mở ứng dụng.
4. Thử 5 trang, đổi thông số, bấm Calculate, Reset example và Copy results.
5. Mở CMD trong thư mục dự án và chạy `.venv\Scripts\python -m unittest discover -s tests -v`.
6. Nếu muốn đóng gói Windows, chạy `build_windows.bat`. Trước khi phát hành công khai phải kiểm thử EXE và xem giấy phép thư viện Qt/PySide6.
7. Khi đã duyệt mã nguồn, làm theo `docs/RELEASE.md` để tạo repository riêng tư trước và đẩy bản đầu tiên lên GitHub.

Bản 0.1.0 là bản thử nghiệm giao diện tiếng Anh, chưa gồm tính tiết diện dây theo tiêu chuẩn, lựa chọn CB, lưu lịch sử hoặc xuất PDF/Excel. Không dùng kết quả làm căn cứ duy nhất để thiết kế hoặc thi công hệ thống điện.
