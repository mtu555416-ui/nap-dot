# NẠP ĐỐT — PRD dinh dưỡng, tập luyện và sức khỏe
**Phiên bản:** 1.1 · **Ngày:** 30/11/2026 · **Phạm vi:** iOS/Android/Web, tiếng Việt, người trưởng thành

> Đây là tài liệu triển khai tính năng kết hợp yêu cầu sản phẩm, logic chuyên môn, an toàn, dữ liệu, kiểm thử. Các số đo calo, TDEE và MET là **ước tính**, không phải chẩn đoán hay khuyến nghị y tế cá nhân. **Không được xem mọi yêu cầu dưới đây là đã lập trình xong**; bảng triển khai ở FEATURE_MATRIX.md là nguồn trạng thái thực tế.

## 1. Tầm nhìn và người dùng
Nạp Đốt hỗ trợ ghi nhận dinh dưỡng, vận động, sức mạnh, phục hồi và xu hướng dài hạn. Người dùng: mới tập, người tập lâu năm, người cần quản lý cân nặng, PT và chuyên gia khi cấp quyền chia sẻ. Nguyên tắc: offline-first, cơ chế an toàn không phụ thuộc AI; nhập nhanh; có quyền kiểm soát dữ liệu; không thưởng vì ăn quá ít hoặc tập quá sức.

## 2. Onboarding và hồ sơ
**P0:** tuổi, chiều cao cm, cân nặng kg, giới tính dùng cho công thức, mục tiêu, PAL (hoạt động hằng ngày), lịch tập và thiết bị; sửa được. Sàng lọc tự nguyện dưới 18 tuổi, thai kỳ, cho con bú, rối loạn ăn uống, bệnh lý cần tư vấn chuyên môn. Đối tượng đặc biệt không tự nhận mục tiêu hạn chế calo.
**P1:** chế độ ăn, dị ứng, ngân sách, thời gian nấu, lịch sinh hoạt, sở thích; không suy diễn giới tính từ tên hay ảnh.

## 3. Bộ tính năng lượng
**P0:** RMR/BMR theo Mifflin–St Jeor: \`10×kg+6.25×cm−5×tuổi +5 (nam) / −161 (nữ)\`; thiếu đầu vào thì không trả số. TDEE khởi tạo = RMR×PAL, coi PAL là ước tính. Có thể hiệu chuẩn qua xu hướng cân và ghi ăn đầy đủ. Một chế độ dùng PAL bao gồm tập luyện thì không cộng thêm workout kcal. Một chế độ PAL hoạt động nền tách workout thì chỉ cộng phần không trùng.
**P0:** tính mục tiêu năng lượng dưới dạng ước tính có lý do và phiên bản; cảnh báo mục tiêu bất hợp lý, ngưỡng an toàn không thể xác quyết chỉ từ RMR. **Không** tự đổi mục tiêu.
**QA:** mẫu 70 kg/175 cm/30 tuổi/nam cho RMR=1648.75 và PAL=1.55 cho TDEE=2555.5625.

## 4. Macro, vi chất
**P0:** protein/carb/fat theo gram, kcal gần đúng 4/4/9; biểu đồ tỷ lệ. Phân biệt dữ liệu thiếu (\`null\`) với 0. Protein 1.4–2.0 g/kg/ngày là dải tham khảo dành cho nhiều người trưởng thành khỏe mạnh tập luyện; không áp máy móc với bệnh thận/bệnh lý khác.
**P1:** xơ, natri, đường thêm, kali, canxi, sắt, magie, kẽm, vitamin; hiển thị nguồn, mức độ đầy đủ, đơn vị mg/µg. Không chẩn đoán thiếu vi chất từ nhật ký tự khai.

## 5. Nhật ký ăn
**P0:** sáng/trưa/tối/phụ, thêm/sửa/xóa/sao chép món; gram/ml/khẩu phần phù hợp từng món; cân sống/chín; dầu ăn, nước sốt, đồ uống. Mỗi mục lưu phiên bản nguồn và dinh dưỡng lúc ghi, không sửa lịch sử khi bảng thực phẩm cập nhật.
**P1:** quét mã vạch, OCR nhãn, sửa công thức, nhóm món, chụp ảnh/giọng nói. AI ảnh chỉ đề xuất tên món và khẩu phần; **phải hỏi người dùng xác nhận** và nêu giới hạn nhận diện dầu/sốt/thành phần ẩn.
**QA:** 150 g món 130 kcal/100 g => 195 kcal; ngày chưa hoàn tất là thiếu dữ liệu, không tính 0 kcal.

## 6. Dữ liệu món Việt
Ưu tiên cơm, bún/phở, rau/canh, thịt cá trứng, trà sữa, đồ ăn nhanh, món vùng miền, nhãn đóng gói. Mỗi thực phẩm nên có food_id, alias, barcode, đơn vị, khẩu phần, nutrient_per_100g, chế biến, source, reviewed_at, confidence, allergens, verified_status.
Nguồn: bảng thành phần thực phẩm Việt Nam (kiểm tra quyền khai thác), USDA FoodData Central, nhãn hãng, dữ liệu cộng đồng được kiểm duyệt. Không tự gắn “verified” từ kết quả AI. Chống trùng món và mã vạch.

## 7. Meal planner, nước, thực phẩm bổ sung
**P1:** gợi ý thực đơn theo mục tiêu, ngân sách, giờ nấu, đồ sẵn có, khẩu vị và lọc dị ứng; danh sách mua sắm. Với dị ứng không chắc thành phần/nhiễm chéo, không tuyên bố món an toàn.
**P0:** nước uống theo ml, ly; mục tiêu thích ứng hoàn cảnh, không ép uống quá mức. **P2:** ghi nhận thực phẩm bổ sung, không tự kê thuốc/liều.

## 8. Thư viện bài tập và giáo án
**P0:** tên Việt/Anh, nhóm cơ chính/phụ, chuyển động (squat, hinge, push, pull, lunge, carry, core), thiết bị, mức độ, hướng dẫn kỹ thuật, hình/video có nguồn, biến thể và lỗi thường gặp. Giáo án có khởi động, set/rep, nghỉ, cooldown, ngày hồi phục.
**P1:** các template 2–4 buổi, đổi bài, tăng tải kép, tải theo tuần; trường hợp đau/chấn thương cần đánh giá thực tế. Tham khảo WHO: người lớn hướng đến 150–300 phút aerobic vừa/tuần (hoặc tương đương) và tập sức mạnh từ 2 ngày/tuần.

## 9. Nhật ký tập
**P0:** bài, set, rep, kg, RPE/RIR, thời gian nghỉ, ghi chú, bài khởi động/working set, offline. Cardio ghi loại, phút, km, nhịp tim nếu có. 
**P1:** volume = tổng (reps×tải mỗi set) với quy ước tải minh bạch; e1RM Epley = kg×(1+reps/30) trong giới hạn thích hợp; PR theo bài/biến thể, không khuyến nghị tự thử 1RM với người mới.

## 10. Calo đốt và thiết bị
**P0:** kcal tổng ≈ MET×3.5×kg×phút/200, kcal hoạt động ≈ (MET−1)×3.5×kg×phút/200; chỉ là ước tính. Hiển thị nguồn thiết bị, khoảng thời gian, không bù tập vì ăn. **P1:** Health Connect, Apple HealthKit, wearable sync với quyền riêng; dedup theo ID và giao thoa thời gian, timezone, hồi tố và thu hồi quyền. Tuyệt đối không cộng hai nguồn trùng.

## 11. Cơ thể và phục hồi
**P0:** cân nặng, vòng eo (tùy chọn), trung bình trượt 7 ngày theo mẫu thực, không điền ngày trống. **P1:** ảnh tiến trình riêng tư, giấc ngủ, stress, năng lượng, đau cơ, HRV/nhịp tim nghỉ với nguồn; không suy % mỡ chính xác từ ảnh, không chẩn đoán từ HRV.
Dấu hiệu nguy hiểm khi tập (đau ngực, ngất, khó thở nặng, đau dữ dội) => dừng gợi ý vận động và tìm hỗ trợ y tế khẩn cấp phù hợp.

## 12. AI Coach
Cấu trúc quyết định: mục tiêu -> cờ an toàn -> kiểm tra độ đầy đủ dữ liệu -> tính toán xác định -> giải thích -> xác nhận của người dùng -> lưu phiên bản. Không để mô hình AI tự bịa calo, thẩm quyền y tế hay tự thay mục tiêu.
**P1:** tóm tắt, thay món, nghỉ/tăng tải khi dữ liệu đủ; đề xuất dựa trên 14–28 ngày thay vì 1–2 ngày. **P2:** nhận diện bài tập qua camera cần nghiên cứu hiệu lực và bảo mật.

## 13. UX/UI
Điều hướng gốc: Tra cứu, So sánh, Xếp hạng, Hôm nay, Tập luyện. Trung tâm sức khỏe bổ sung các màn Tổng quan, Phục hồi, Giáo án, Ăn uống, Tiến trình. Trạng thái bắt buộc: loading, empty, offline, lỗi, thiếu quyền và xung đột sync. Dark/light, font tiếng Việt, screen reader, vùng bấm thuận tiện; không tô đỏ thực phẩm hay thưởng cho giảm cân nhanh. Chế độ ẩn calo cần có trên **toàn ứng dụng** trước khi coi là hoàn chỉnh.

## 14. Hành vi và báo cáo
**P0/P1:** nhắc nhẹ theo giờ người dùng chọn, giờ yên lặng; báo cáo tuần theo số mẫu, mức tuân thủ và xu hướng sức mạnh/giấc ngủ. Thói quen nhỏ có thể đánh dấu/đổi, không phạt ngày bỏ lỡ. KPI ưu tiên thời gian ghi món, D7/D30, chất lượng log, lỗi sync, tỷ lệ người duy trì thói quen.

## 15. Dữ liệu và API
Hiện app dùng localStorage/IndexedDB + Firebase Auth/Firestore. Mô hình mục tiêu: User, Profile, Consent, GoalVersion, Food, Recipe, MealLogSnapshot, Exercise, WorkoutSession, SetLog, ActivitySample, BodyMeasurement, SleepLog, CheckIn, Habit, Recommendation, AuditEvent.
Lưu bản ghi immutable khi cần, timestamp + timezone, idempotency, chống trùng, tombstone khi xóa. Nếu mở backend riêng: \`GET /foods\`, \`POST /meals\`, \`POST /workouts/{id}/sets\`, \`POST /sync/batch\`, \`GET /export\`, \`DELETE /account\`, kiểm tra owner trên từng object.

## 16. Quyền riêng tư, giới hạn an toàn
Tối thiểu hóa dữ liệu, giải thích quyền riêng, không đưa dữ liệu sức khỏe vào notification/log/analytics, mã hóa khi truyền/lưu, phân quyền PT riêng, cho phép export/xóa. Chính sách pháp lý và phân loại phần mềm y tế ở Việt Nam phải được kiểm tra trước phát hành. Các kiểm tra an toàn bắt buộc chạy kể cả khi AI ngoại tuyến/lỗi.

## 17. Roadmap phát triển
**P0/MVP:** hồ sơ, mục tiêu rõ giả định, món Việt, food diary, macro, nước, exercise library, set/cardio log, trends, offline, export/delete, cảnh báo.
**P1:** barcode/recipe, quản lý kế hoạch, recovery, báo cáo tuần, tích hợp thiết bị, meal planner thực, AI Coach có xác thực và consent.
**P2:** PT portal có phân quyền, cải tiến kỹ thuật tập bằng camera, kết nối đối tác, phân tích sâu. Không khóa quyền xóa hay cảnh báo an toàn sau paywall.

## 18. QA nghiệm thu
1. RMR/TDEE mẫu, 4/4/9 macro, khẩu phần 100g; nguồn thiếu ≠ 0.
2. Nhật ký incomplete không bị tính là ngày ăn 0, báo cáo ghi n.
3. Buổi tập/steps từ hai thiết bị không nhân đôi; thay đổi nguồn không phá lịch sử.
4. Chuyển đổi kg/lb không làm sai số gốc.
5. Red flag => dừng lời khuyên tập; thai kỳ, dưới 18, rối loạn ăn uống không nhận mục tiêu hạn chế tự động.
6. Mất mạng, reload, thay ngày, timezone; không mất set và log.
7. Auth isolation user A không đọc được B, revoke thiết bị dừng nhập, export/delete được.
8. AI ảnh phải xác nhận trước khi lưu; dị ứng thiếu nguồn phải hỏi.
9. Kiểm tra WCAG/mobile, chuỗi tiếng Việt, tương phản và cỡ chữ.

## 19. Nguồn và giới hạn
- [Mifflin et al. (1990)](https://pubmed.ncbi.nlm.nih.gov/2305711/)
- [WHO Physical Activity](https://www.who.int/europe/news-room/fact-sheets/item/physical-activity)
- [NIDDK Body Weight Planner](https://www.niddk.nih.gov/health-information/weight-management/body-weight-planner)
- [USDA FoodData Central](https://fdc.nal.usda.gov/)
- [Compendium of Physical Activities](https://pacompendium.com/)
- [ISSN protein & exercise (2017)](https://doi.org/10.1186/s12970-017-0177-8)

**Ghi chú:** Dải mục tiêu, thời gian QA, ví dụ và thuật toán khuyến nghị là quy ước thiết kế ban đầu, không phải phác đồ điều trị. Quyền thương mại của dữ liệu thực phẩm Việt Nam cần được đánh giá độc lập trước xuất bản.
