# Nạp Đốt — Ma trận chức năng và trạng thái triển khai

**Quan trọng:** "Có mã" không đồng nghĩa đủ chất lượng để phát hành. Ba trạng thái: **Đang có** (đã có trong app chính), **Mới thêm** (có giao diện & xử lý cơ bản trên nhánh này), **Chưa hoàn thiện** (cần backend/dữ liệu/QA chuyên sâu). Bản mới không được quảng bá là AI y tế hoặc đã được kiểm định lâm sàng.

| Nhóm | Chức năng | Trạng thái | Đường dẫn / giới hạn |
|---|---|---|---|
| Hồ sơ | Tuổi, chiều cao, cân nặng, PAL, mục tiêu | Đang có | \`www/index.html\` #diary |
| Hồ sơ | Sàng lọc thai kỳ, cho con bú, rối loạn ăn uống, bệnh lý | Mới thêm | \`health.html\` → ⚙; mục tiêu tự động ở \`index.html\` bị ngừng khi có cờ |
| Calo | RMR, TDEE, mục tiêu theo mục đích | Đang có + kiểm thử mới | \`index.html\`; \`health-core.mjs\` kiểm thử dạng nền |
| Calo | Phân biệt kcal tổng và kcal hoạt động (MET) | Đang có + công thức kiểm thử | \`index.html\`, \`health-core.mjs\` |
| Calo | Hiệu chuẩn trên nhật ký thực tế | Đang có bản ban đầu | Chỉ khi đủ mẫu, cần kiểm thử thực địa |
| Macro | Protein, carb, fat theo gram | Đang có | \`index.html\` #diary; 4/4/9 kiểm thử |
| Vi chất | Tra vi chất đầy đủ khi nguồn có dữ liệu | Đang có một phần | USDA/VN nguồn không đồng nhất, cần provenance |
| Nhật ký | Bữa ăn, lượng gram, nguồn thực phẩm | Đang có | \`index.html\` #diary/#search |
| Nhật ký | Xác nhận ngày ghi đủ | Đang có | \`d.full\`, báo cáo mới chỉ đếm ngày hoàn tất |
| Thực phẩm | Món Việt, USDA, chuỗi, món tự tạo | Đang có | \`data.json\`, \`vn*.json\`; kiểm tra quyền dữ liệu |
| Quét | Barcode | Đang có | \`src/scan.js\`, Open Food Facts khi mạng |
| AI món ăn | Camera và Gemini | Đang có (cần QA) | \`index.html\`, không nên xem calo ảnh là chính xác tuyệt đối |
| Bữa ăn | Gợi ý bữa theo calo | Đang có | \`index.html\` #diary |
| Bữa ăn | Lưu sở thích chay, tránh sữa, dị ứng | Mới thêm | \`health.html\` → Ăn uống, lưu cục bộ |
| Bữa ăn | Thực đơn mẫu đã lọc sơ bộ | Mới thêm | Không tính vi chất/giá, **ẩn khi người dùng khai dị ứng** |
| Bữa ăn | Meal planner theo ngân sách và danh sách đi chợ thực | Chưa hoàn thiện | Mới lưu ngân sách/thời gian; cần thuật toán và data được duyệt |
| Nước | Nhật ký nước và mục tiêu | Đang có | \`index.html\` #diary |
| Gym | Thư viện tập, hình, video, bài thay thế | Đang có | \`index.html\` #gym |
| Gym | Giáo án 2–4 buổi cho người trưởng thành khỏe mạnh | Mới thêm | \`health.html\` → Giáo án; chỉ là template |
| Gym | Lưu hoàn thành bài trong kế hoạch | Mới thêm | Không ghi set vào sổ chính hoặc tính calo |
| Gym | Set, rep, kg, RPE/RIR, nghỉ, PR | Đang có một phần | Cần rà soát chi tiết RIR/RPE |
| Gym | Cardio, pace, thời gian | Đang có một phần | \`index.html\` #gym |
| Gym | Đề xuất tăng tải, đồng hồ nghỉ | Đang có | \`index.html\` |
| Thiết bị | Android bước chân và Health Connect | Đang có | Native plugin; cần QA trên thiết bị thật |
| Thiết bị | iOS HealthKit và hợp nhất trùng đa nguồn | Chưa hoàn thiện/QA | Có dependency chung, chưa xác minh đầy đủ |
| Cơ thể | Cân nặng, vòng eo, đồ thị | Đang có | \`index.html\` #diary |
| Cơ thể | Xu hướng trung bình 7 ngày theo mẫu | Mới thêm | \`health.html\` → Tiến trình |
| Cơ thể | Ảnh tiến trình riêng tư, đo % mỡ, HRV | Chưa hoàn thiện | Đề xuất P1/P2 |
| Phục hồi | Giờ ngủ, stress, mức năng lượng, đau cơ | Mới thêm | \`health.html\` → Phục hồi |
| Phục hồi | Cờ đau ngực/ngất/khó thở/đau dữ dội | Mới thêm | Quy tắc offline ưu tiên dừng tập |
| AI Coach | Gemini hỏi đáp trong app | Đang có | Phụ thuộc API/quyền/giới hạn mô hình |
| AI Coach | Gợi ý quy tắc deterministic + báo thiếu data | Mới thêm | \`health-core.mjs\`, không phải AI sinh |
| AI Coach | Auto thay đổi calo/tạ có phê duyệt/phiên bản | Chưa hoàn thiện | Chỉ nên triển khai sau audit an toàn |
| Báo cáo | Thống kê tập và xu hướng | Đang có | \`index.html\` |
| Báo cáo | Tuần: mẫu đủ, buổi tập, set, bước, nước | Mới thêm | \`health.html\` → Tiến trình |
| Thói quen | Thêm và tick thói quen riêng | Mới thêm | \`health.html\` → Tổng quan |
| Trợ lý | Nhắc nhở hệ điều hành | Đang có một phần | Native notifications |
| UX | Dark/light, tùy chỉnh giao diện | Đang có | \`index.html\` |
| UX | Mobile, bàn phím, khả năng tiếp cận | Mới thêm một phần | \`health.css\`; cần kiểm thử VoiceOver/TalkBack |
| Bảo mật | Firebase Auth/Firestore theo user | Đang có | \`src/sync.js\`, \`firestore.rules\`; cần security review |
| Bảo mật | Xuất/xóa **dữ liệu sức khỏe mở rộng** | Mới thêm | \`health.html\` ⚙; xuất bao gồm nhật ký gốc, xóa chỉ mở rộng |
| Bảo mật | Đồng bộ **dữ liệu sức khỏe mở rộng** | Chưa hoàn thiện | Hiện chỉ \`localStorage('dd-health')\`, không sync Firebase |
| Bảo mật | PT portal/consent/audit logs | Chưa hoàn thiện | Chưa có backend phân quyền |
| Camera | Chấm kỹ thuật tập bằng video | Chưa hoàn thiện | Cần kiểm chứng chuyên môn + chính sách video |
| Pháp lý | Tuân thủ quyền dữ liệu + bản quyền bộ thực phẩm | Chưa xác nhận | Cần chuyên gia kiểm tra trước thương mại hóa |

## Đường dẫn chức năng mới
- \`www/health.html\`: tổng quan, phục hồi, giáo án, ăn uống, tiến trình, quyền riêng tư.
- \`www/health.js\`: UI và lưu trữ cục bộ; không tự gọi AI.
- \`www/health-core.mjs\`: hàm nghiệp vụ độc lập và các quy tắc an toàn.
- \`www/health.css\`: giao diện mobile và accessibility cơ bản.
- \`tests/health-core.test.mjs\`: phép thử định lượng, trường hợp nguy hiểm, thiếu nhật ký.
- \`docs/PRD_NUTRITION_FITNESS.md\`: yêu cầu sản phẩm 19 phần.

## Nguyên tắc tiếp theo
1. **Đầu tiên:** đồng bộ \`dd-health\` an toàn, mở rộng kiểm thử mục tiêu/sàng lọc đến mọi luồng app, dữ liệu nguồn + snapshot nhật ký.
2. **Tiếp theo:** Meal planner thật, hiển thị dị ứng & nhãn tin cậy, chương trình tập có lưu lịch/chu kỳ, check-in và trend thông minh.
3. **Sau:** PT portal, phân quyền dữ liệu, tính năng camera và AI nâng cao — chỉ khi có consent, audit và đánh giá an toàn.

Không dùng bản nháp này thay thế phác đồ giảm cân, phục hồi chức năng hoặc điều trị bệnh.
