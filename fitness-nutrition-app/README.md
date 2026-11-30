# VitaTrack — Nutrition & Fitness MVP

Ứng dụng web mobile-first **tiếng Việt**, theo dõi dinh dưỡng và luyện tập dựa trên bản PRD *AI Nutrition & Personal Trainer* (30/11/2026).

## Chạy ngay
Mở \`index.html\` bằng trình duyệt hiện đại. Để dùng tính năng cài PWA và service worker, cần chạy với localhost hoặc HTTPS: \`python3 -m http.server 8080\`, sau đó mở http://localhost:8080/fitness-nutrition-app/ nếu chạy từ gốc repository.

## Có trong MVP
- Hồ sơ cá nhân, ước tính RMR Mifflin–St Jeor và TDEE bằng PAL, với cảnh báo giới hạn.
- Mục tiêu duy trì; mục tiêu giảm/tăng chỉ là định hướng (không tự áp mức cắt/thặng dư tùy tiện).
- Nhật ký món ăn theo ngày, khối lượng gram, bữa ăn, macro; tìm không dấu; món tùy chỉnh.
- Nước uống, nhật ký tập (sets, reps, kg, thời lượng, RPE); tiến trình cân nặng; thống kê tuần.
- Xuất/nhập JSON, xóa dữ liệu; chế độ ẩn calo; dark mode; sử dụng offline khi đã tải lần đầu.

## Giới hạn bắt buộc
- **Dữ liệu thực phẩm có sẵn chỉ là mẫu minh họa chưa xác minh**, tuyệt đối không coi là bảng thành phần thực phẩm chuẩn.
- Dữ liệu chỉ lưu trong \`localStorage\` trên trình duyệt hiện tại; xóa cache hoặc đổi thiết bị có thể mất dữ liệu. Chưa có tài khoản/cloud.
- Không tự động tính calo đốt trong lúc tập, không kết nối wearable, không nhận diện ảnh món ăn, không có AI Coach, không có báo cáo vi chất.
- Công thức Mifflin dùng hệ số sinh lý +5/−161 theo mô hình gốc, không khái quát cho tất cả mọi người. Thể trạng và bệnh lý cần chuyên gia.
- Không hỗ trợ mục tiêu giảm/tăng tự động cho nhóm cần đánh giá chuyên môn. Đây là sản phẩm wellness dành cho người lớn, không chẩn đoán hoặc điều trị.

## File
- \`index.html\`: các màn hình
- \`styles.css\`: giao diện responsive
- \`app.js\`: logic ghi nhận, tính toán, xuất/nhập
- \`manifest.webmanifest\`: khai báo cài ứng dụng
- \`sw.js\`: bộ nhớ đệm offline

## Tiếp theo (không được mô tả là đã có)
1. Backend, đăng nhập, đồng bộ và quyền riêng tư cấp tài khoản.
2. Cơ sở dữ liệu thực phẩm Việt Nam có bản quyền và kiểm định nguồn.
3. Thư viện bài tập được PT duyệt và giáo án có lịch.
4. Đồng bộ Apple Health/Health Connect có cơ chế khử trùng lặp.
5. AI nhận diện món ăn, hỏi khẩu phần trước khi lưu; AI Coach giải thích nhưng không tự thay đổi mục tiêu.

## Bảo mật
Mặc định tất cả dữ liệu ở thiết bị, không gửi ra máy chủ. Không đưa dữ liệu thật vào issue công khai. Khi bổ sung backend cần phân quyền, mã hóa, quyền xóa/xuất và kiểm toán theo pháp luật hiện hành.

## Nguồn chuyên môn cơ sở
Mifflin et al. (1990): https://pubmed.ncbi.nlm.nih.gov/2305711/ ; WHO physical activity: https://www.who.int/news-room/fact-sheets/detail/physical-activity ; USDA FDC: https://fdc.nal.usda.gov/
