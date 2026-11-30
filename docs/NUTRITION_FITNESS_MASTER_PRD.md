# Nạp Đốt — Nutrition & Fitness Master PRD

Nguồn: Bộ đặc tả AI Nutrition & Personal Trainer, phiên bản 30/11/2026 (19 chương). Tài liệu này phân biệt rõ chức năng đã tồn tại, chức năng bổ sung trong nhánh này và backlog chưa hoàn thành. Không được xem đây là chứng nhận y khoa.

## 1. Bản đồ 19 chương

| Chương PRD | Hiện trạng và yêu cầu tiếp |
|---|---|
| 01. Tầm nhìn | Wellness dành cho người trưởng thành, offline-first, dữ liệu riêng tư; PT portal chưa có |
| 02. Onboarding | Hồ sơ tuổi/cao/nặng/mức hoạt động đã có; Wellness Hub thêm sàng lọc tự nguyện, mục tiêu; cần consent riêng từng mục đích |
| 03. Năng lượng | RMR/TDEE/ước tiêu hao đã có; bổ sung dừng mục tiêu tăng/giảm khi sàng lọc có nguy cơ; cần hiệu chỉnh mô hình và sai số |
| 04. Macro/vi chất | App tra cứu trên 30 chỉ số; Wellness Hub hiển thị macro; cần ghi rõ khi thiếu vi chất |
| 05. Nhật ký ăn | Thêm/sửa/xóa, khẩu phần, barcode, AI ảnh đã có; cần snapshot phiên bản dưỡng chất |
| 06. Thực phẩm Việt | Dữ liệu món Việt + USDA + nhãn; cần kiểm chứng nguồn, quyền sử dụng và quy trình duyệt |
| 07. Meal planner | Gợi ý ăn theo ngày đã có; Wellness Hub bổ sung ghi kế hoạch từng bữa, danh sách mua và mục tiêu nước; chưa có thuật toán đi chợ và tối ưu dị ứng |
| 08. Thư viện tập | Thư viện, hình minh họa, template có sẵn; thêm lịch 7 ngày; cần chu kỳ, deload, biến thể theo hạn chế |
| 09. Workout log | Ghi set/reps/tạ, cardio, đồng hồ nghỉ đã có; bổ sung RPE/RIR buổi, cần RPE/RIR từng set |
| 10. Đồng bộ thiết bị | Bước chân, GPS, Health Connect đã có; còn cần chống trùng theo ID nguồn dữ liệu |
| 11. Phục hồi | Cân/eo có sẵn; thêm ngủ, stress, mức mỏi, đau, check-in tự nguyện |
| 12. AI Coach | Đã có Gemini; phải lấy chỉ số từ engine chính, xác nhận trước khi thay đổi kế hoạch; thích ứng 14–28 ngày chưa phát triển |
| 13. Dashboard | Thêm Wellness Hub responsive vào tab Hôm nay/Tập luyện; cần nghiên cứu lại IA 5 tab và a11y |
| 14. Thói quen | Thêm check-in thói quen và báo cáo 7/28/90 ngày; nhắc quiet hours và báo cáo có nguồn vẫn cần tiếp |
| 15. Dữ liệu/API | Dùng localStorage + Firestore hiện tại; trường mới nằm trong profile.wellness và days[date].wellness; chưa chuyển PostgreSQL |
| 16. An toàn dữ liệu | Có sàng lọc, consent tùy chọn; cần kiểm thử quyền truy cập, xóa backup, minh bạch thời gian lưu |
| 17. Lộ trình | MVP trước, P1 tiếp, P2 cho PT/video/monetization; không khóa cảnh báo an toàn sau paywall |
| 18. QA | Cần đủ test đơn vị, UI, offline, thiết bị, bảo mật và tình huống an toàn |
| 19. Nguồn | Xem phần tài liệu tham khảo cuối |

## 2. Sử dụng phần đã triển khai trong nhánh này

Mở tab Hôm nay > Trung tâm sức khỏe hoặc tab Tập luyện > Lịch tập tuần · Phục hồi · Tiến trình. Có các mục Tổng quan, Dinh dưỡng, Tập luyện, Phục hồi, Tiến trình, Hồ sơ & an toàn. Chế độ lưu riêng check-in, phục hồi và thông tin sàng lọc yêu cầu người dùng bật đồng ý trong Hồ sơ & an toàn.

**Chức năng sử dụng được:** check-in mức năng lượng/stress/triệu chứng/ghi chú; ghi thói quen; ghi kế hoạch bữa và danh sách mua; chọn mục tiêu nước; lưu giáo án 7 ngày; ghi RPE/RIR buổi; ghi giờ ngủ/mỏi/mệt/đau; báo cáo 7/28/90 ngày, số ngày nhật ký hoàn tất, set, phút tập, bước, ngủ, thay đổi cân nặng; lưu trên máy và sử dụng cơ chế đồng bộ hiện có khi người dùng đăng nhập.

**Chưa hoàn thành:** tự tổng hợp danh sách đi chợ có định lượng, hệ thống thực đơn tự động theo dị ứng, snapshot dưỡng chất bất biến, đồng bộ nhiều thiết bị chống trùng theo workout ID, AI điều chỉnh mục tiêu có phê duyệt, phân tích tư thế qua video, PT portal, giao diện ẩn calo trên toàn bộ ứng dụng, thanh toán premium, nâng cấp API/backend.

## 3. Hợp đồng dữ liệu mới

- profile.wellness: consentHealth, screen, goal, allergies, budget, gear, hideCalories (chỉ Wellness Hub), waterGoal, trainingPlan, updatedAt.
- days[yyyy-mm-dd].wellness: energy, stress, symptom, note, habits, mealPlan, shopping, sessionRpe, rir, sleep, soreness, fatigue, pain, updatedAt.
- Dữ liệu của hồ sơ và ngày nằm trong cấu trúc hiện có, do đó có thể backup qua hệ thống hiện tại. Không lưu dữ liệu sàng lọc nếu người dùng chưa chủ động đồng ý.
- Nếu có cờ thai kỳ, cho con bú, tiền sử rối loạn ăn uống, bệnh tim/thận/đái tháo đường, chấn thương nặng hoặc triệu chứng bất thường, engine sẽ đặt tạm điều chỉnh kcal bằng 0 và hiển thị cảnh báo tham vấn chuyên gia.

## 4. Tiêu chí nghiệm thu cần đạt

QA-01: 150 g thực phẩm với 130 kcal/100 g tạo đúng 195 kcal.  
QA-02: 120 g protein + 260 g carbohydrate + 80 g chất béo theo 4/4/9 = 2240 kcal.  
QA-03: Mifflin–St Jeor tại 70 kg, 175 cm, 30 tuổi, S=+5 = 1648.75; PAL 1.55 tạo TDEE 2555.56 trước làm tròn.  
QA-04: Bật cờ sức khỏe làm tạm dừng mục tiêu điều chỉnh calo tự động.  
QA-05: Sửa hồ sơ cơ bản vẫn bảo toàn profile.wellness.  
QA-06: Ngày chỉ có check-in không bị xóa khi lưu các ngày khác.  
QA-07: Ngày chưa ghi đủ không được tính vào trung bình calo các ngày đã ghi đủ.  
QA-08: Mất mạng, ghi phục hồi, đóng rồi mở lại vẫn còn dữ liệu.  
QA-09: Có thể rút consent và xóa riêng thông tin Wellness Hub mà không xóa nhật ký ăn và tập.  
QA-10: Ghi chú do người dùng nhập phải escape HTML; kiểm tra không bị XSS.  
QA-11: Dữ liệu đồng hồ, cảm biến và nhập tay không tính trùng kcal hoặc bước.  
QA-12: Cần người dùng xác nhận trước khi AI lưu ảnh món ăn hoặc điều chỉnh mục tiêu.  
QA-13: Trường đau/mỏi có số 0 hợp lệ khác với trường chưa nhập.  
QA-14: Kiểm thử screen reader, bàn phím, dark mode, thiết bị nhỏ, Android/iOS.  
QA-15: Người A không đọc được lịch sử/ảnh của người B qua Firebase.

## 5. Ưu tiên phát triển kế tiếp

P0: kiểm thử tích hợp, sửa sai số năng lượng, snapshot thực phẩm, quyền riêng tư, nâng cấp consent, sync và QA.  
P1: recipe builder, meal planner có định lượng, thiết bị chống trùng, RPE từng set, báo cáo xu hướng và AI Coach có kiểm soát.  
P2: PT portal, camera kỹ thuật tập, premium, backend phân tích mở rộng.

## 6. Rủi ro & giới hạn cần công bố

Không thể quy đổi thâm hụt trong một ngày trực tiếp thành số gram mỡ; không dự đoán ngày đạt cân nặng bằng đường thẳng. TDEE từ công thức, đồng hồ và dữ liệu cân vẫn là ước tính. Những ngưỡng sàn trong engine cũ là quy tắc kỹ thuật chứ không phải mức an toàn y khoa cho mọi người. Có thể có sai số khẩu phần, chế biến, nhãn; nguyên liệu có dị ứng phải xác minh nguồn. Chế độ ẩn calo hiện chỉ có trong báo cáo của Wellness Hub, chưa phải toàn app.

## 7. Tham khảo

Mifflin (1990): https://pubmed.ncbi.nlm.nih.gov/2305711/  
NIDDK Body Weight Planner: https://www.niddk.nih.gov/health-information/weight-management/body-weight-planner  
WHO physical activity: https://www.who.int/europe/news-room/fact-sheets/item/physical-activity  
NIDDK weight management: https://www.niddk.nih.gov/health-information/weight-management/adult-overweight-obesity/eating-physical-activity  
ISSN protein (2017): https://doi.org/10.1186/s12970-017-0177-8  
USDA FoodData Central: https://fdc.nal.usda.gov/  
Adult Compendium: https://pacompendium.com/
