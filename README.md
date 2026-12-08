# Nạp Đốt — Calo món Việt & Gym

*Nạp vào – đốt ra.* Tra dinh dưỡng hơn 10.000 thực phẩm và món Việt, tính calo còn lại trong ngày, sổ tập gym.

## Trung tâm sức khỏe (nhánh tính năng mới)

Từ màn **Hôm nay** hoặc **Tập luyện**, chọn **Trung tâm sức khỏe** để mở `health.html`. Module mới gồm:
- Check-in giấc ngủ, stress, năng lượng, đau cơ và cảnh báo red flags.
- Giáo án tham khảo 2–4 buổi/tuần, tick hoàn thành kế hoạch (không tự ghi vào sổ set).
- Sở thích ăn uống, gợi ý bữa ăn mẫu có cảnh báo dị ứng, thói quen và báo cáo tuần.
- Bộ quy tắc offline để giải thích phục hồi; công thức RMR/TDEE/MET và kiểm thử riêng.
- Cài đặt nhóm cần tư vấn chuyên môn: giảm/tăng calo tự động trong màn chính sẽ được tạm ngừng.

**Giới hạn:** Dữ liệu mở rộng nằm trong `localStorage('dd-health')`, hiện **chưa đồng bộ Firebase**. Thực đơn mẫu chưa tính đủ calo/giá/dị ứng; PT portal và AI form camera là backlog. Xem [PRD 19 chương](docs/PRD_NUTRITION_FITNESS.md) và [bảng trạng thái triển khai](docs/FEATURE_MATRIX.md).

Chạy kiểm thử: `npm test`. Giao diện module: `www/health.html`.

---

**Dữ liệu món ăn** (`scripts/`, gộp vào `www/vn2.json` bằng `python3 scripts/build_vn2.py`):
- `build_regional.py`, `build_dishes.py`: món 3 miền và ~170 món thường ngày (cơm nhà, rau, canh, bún/phở/cơm quán, ăn sáng, chè, đồ uống pha chế, eat clean) — tính theo công thức chuẩn, cộng từng nguyên liệu theo Bảng thành phần thực phẩm Việt Nam (thiếu thì USDA). Mỗi món lưu danh sách nguyên liệu để người dùng tự chỉnh công thức trong app.
- `build_chains.py`: đồ ăn nhanh KFC, McDonald's, Burger King, Popeyes, Pizza Hut, Domino's, Subway — số đo của USDA tại Mỹ (các chuỗi ở Việt Nam chưa công bố bảng dinh dưỡng).
- `build_packaged.py`, `build_nutsmilk.py`: đồ đóng gói theo số liệu hãng / Open Food Facts; hạt, ngũ cốc, sữa bò.

**Theo PRD v1.0 (30/11/2026)**: sàng lọc sức khoẻ tự nguyện (mang thai, dưới 18 tuổi, rối loạn ăn uống, bệnh mạn tính → chỉ mục tiêu duy trì), chế độ không đếm calo, đơn vị kcal/kJ, chế độ ăn & dị ứng (cảnh báo trên món, lọc thực đơn), mục tiêu chốt theo ngày (đổi hồ sơ không sửa lịch sử), nhập nhanh kcal/đa lượng, tên bữa tuỳ chỉnh, cốc nước & mục tiêu nước tuỳ chỉnh, RIR + hiệp khởi động + ghi chú đau, cardio có quãng đường/nhịp tim/gắng sức/pace, check-in trước tập (dấu hiệu nguy hiểm → dừng, gọi 115), check-in giấc ngủ/năng lượng/căng thẳng/đau mỏi, báo cáo 7 ngày có mẫu số và so với tuần trước, xuất CSV, thông báo không lộ số liệu và không đề nghị ăn/tập bù.

**Giáo án nâng cao** (`www/programs.js`, kiểm thử `tests/programs.test.mjs`): tạo theo thể trạng (gầy / trung bình / nhiều mỡ) × trình độ (mới / trung cấp / nâng cao / thi đấu) × giai đoạn (tăng cơ, tái cấu trúc, cắt nét, chuẩn bị thi đấu, tuần đỉnh, sau thi) × 2–6 buổi/tuần; chu kỳ 4 tuần RIR 3→2→1→giảm tải; kỹ thuật siêu hiệp, giant set, mini-set (myo-reps), rest-pause, drop set, FST-7 — mở theo trình độ, không bao giờ áp cho squat/deadlift/bài tạ đòn nặng; nạp buổi hôm nay vào sổ tập có nhãn kỹ thuật; cardio, dinh dưỡng và cảnh báo an toàn tuần đỉnh.

**Giáo án thế giới** (`FAM` trong `www/programs.js`): StrongLifts 5×5, GZCLP, 5/3/1 Boring But Big (tạ theo % Training Max, TM tự lấy 90% 1RM ước tính trong sổ tập, sửa tay được), PHUL, PHAT, PPL 6 buổi (Reddit), Arnold Split — cấu trúc công khai, kèm quy tắc tăng tiến.

**Đau theo vùng** (`PAIN`, `applyPain`): vai, khuỷu tay, cổ tay, lưng dưới, gối, hông → thay bài gây đau bằng bài an toàn hơn cùng nhóm cơ (không trùng bài trong buổi, không đưa bài nặng vào siêu hiệp), RIR ≥ 2. **Phục hồi → buổi nhẹ** (`readinessLevel`, `lighten`): check-in ngủ/năng lượng/căng thẳng/đau mỏi ngay trong tab Tập luyện; phục hồi kém thì bớt 1 hiệp mỗi bài, RIR +1, bỏ top set & kỹ thuật kiệt sức (có nút “Tập bản đầy đủ”).

**Số đo cơ thể & ảnh tiến độ**: vòng eo, hông, ngực, đùi, bắp tay (thay đổi so với 4 tuần trước), eo/chiều cao, eo/hông (WHO), ảnh 4 góc so sánh 2 ngày — ảnh chỉ lưu trên máy (IndexedDB), không đồng bộ, không gửi AI.

**Chất lượng dinh dưỡng 7 ngày**: đạm chia đều bữa, natri, kali, chất xơ, đường, béo bão hoà, caffeine, rượu bia → điểm /100 và 2 gợi ý ưu tiên; chỉ số thiếu số liệu ở > 30% món ăn thì không chấm (tránh số thấp giả). Ghi thực phẩm bổ sung (creatine, vitamin D, omega-3, whey, caffeine) kèm liều có bằng chứng và lưu ý an toàn.

**Cắt nét chuyên sâu** (`cutInfo`, `CUTPLAN` trong `www/programs.js`): chu kỳ 8/12/16 tuần chia khối Vào cắt → Tăng mật độ → Nghỉ ăn kiêng (≥ 12 tuần) → Giữ sức mạnh → Hoàn thiện, có tuần giảm tải; khối lượng giảm dần, bài nặng dùng top set + back-off (RIR ≥ 1, không cho người mới), bài phụ nghỉ ngắn hơn; finisher/cardio và bước chân tăng theo khối (không finisher mạnh sau buổi chân); tốc độ giảm cân theo thể trạng và khối (áp vào hồ sơ bằng 1 nút), đạm/chất béo tính ra gam theo cân nặng, refeed, bảng theo dõi, quy tắc điều chỉnh khi chững/giảm nhanh/tụt sức mạnh, cảnh báo an toàn (mức ăn tối thiểu, không thuốc/lợi tiểu, rối loạn kinh nguyệt).

**Lịch tập linh hoạt**: chọn 1–6 buổi/tuần (khuyến nghị theo trình độ chỉ để nhắc, không chặn) và ngày tập; xem trước buổi ngày mai / bất kỳ ngày nào trên thanh tuần; **dời buổi sang hôm sau** (các buổi sau lùi 1 ngày tới ngày nghỉ, không mất buổi) hoặc **đổi chỗ với buổi hôm sau**, có Hoàn tác và “Trả lịch tuần này về mặc định”. Ghi đè lưu trong `prog.ov` (đồng bộ cùng giáo án).

**Tuỳ biến**: chế độ sáng / tối / theo máy, 6 màu chủ đạo, cỡ chữ, tab mở đầu, chỉ hiện món Việt (nút bảng màu trên thanh đầu); món yêu thích ★; tuỳ chỉnh công thức từng món (sửa gam nguyên liệu, giảm dầu / đường) hoặc ghép món mới từ nguyên liệu.

App Android và iOS (Capacitor 8), chạy được cả khi không có mạng. Có tài khoản để đồng bộ dữ liệu qua Firebase.

- `www/`: toàn bộ app: giao diện, dữ liệu dinh dưỡng, ảnh bài tập, font
- `src/sync.js`: đăng nhập, đồng bộ, xoá tài khoản (Firebase)
- `android/`, `ios/`: dự án gốc cho từng hệ điều hành
- `.github/workflows/`: GitHub tự đóng gói APK/AAB và đưa bản web lên GitHub Pages
- `docs/`: trang chính sách quyền riêng tư và trang xoá tài khoản (CH Play bắt buộc)
- `firestore.rules`: luật bảo mật để mỗi người chỉ đọc được dữ liệu của mình

Mã ứng dụng (package name) là **`vn.napdot.app`**. Sau khi đã đăng lên CH Play thì **không đổi được nữa**. Muốn đổi, sửa trong `capacitor.config.json` và `android/app/build.gradle` (namespace, applicationId) **trước** lần đăng đầu tiên.

---

## Bước 1: Tạo Firebase (khoảng 10 phút, miễn phí)

1. Vào https://console.firebase.google.com → **Add project** → đặt tên `nap-dot` → tắt Google Analytics (không cần).
2. **Build → Authentication → Get started → Sign-in method → Email/Password → Enable**.
3. **Build → Firestore Database → Create database** → chọn vị trí `asia-southeast1` (Singapore, gần Việt Nam nhất) → **Production mode**.
4. Mở tab **Rules** của Firestore, dán toàn bộ nội dung file `firestore.rules`, bấm **Publish**.
5. **Project settings (bánh răng) → General → Your apps → biểu tượng `</>` (Web)** → đặt tên `nap-dot-web` → **Register app**. Copy đoạn `firebaseConfig`, ví dụ:
   ```json
   {"apiKey":"AIza...","authDomain":"nap-dot.firebaseapp.com","projectId":"nap-dot","storageBucket":"nap-dot.firebasestorage.app","messagingSenderId":"123","appId":"1:123:web:abc"}
   ```
   Đổi sang đúng định dạng JSON như trên: tên khoá và giá trị đều đặt trong ngoặc kép.
6. **Authentication → Settings → Authorized domains → Add domain**: thêm `TÊN-GITHUB.github.io` cho bản web. App Android/iOS không cần bước này.

## Bước 2: Đưa mã lên GitHub

1. Tạo tài khoản https://github.com (miễn phí) → **New repository** → tên `nap-dot` → **Public** → Create. (Tài khoản GitHub miễn phí chỉ bật được GitHub Pages — bản web cho iPhone — với kho Public. Kho không chứa mật khẩu hay khoá: khoá ký và cấu hình Firebase nằm trong *Secrets*, không ai xem được.)
2. Tải toàn bộ thư mục này lên kho (kéo thả trong trang web GitHub, hoặc dùng `git push`).
3. **Settings → Secrets and variables → Actions → New repository secret**, thêm:
   - `FIREBASE_CONFIG`: đoạn JSON ở Bước 1.5.

## Bước 3: Tạo khoá ký (làm 1 lần)

1. Vào tab **Actions** → chọn **"Tạo khoá ký Android (chạy 1 lần)"** → **Run workflow**.
2. Chạy xong, mở lần chạy đó, tải mục **KHOA-KY-BI-MAT-tai-ve-roi-xoa** về máy. Mục này tự xoá sau 1 ngày.
3. Thêm 4 Secrets, giá trị lấy từ 4 file `.txt` trong gói vừa tải:
   `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`.
4. **Cất file `upload.jks` và mật khẩu ở nơi an toàn** (Google Drive cá nhân, trình quản lý mật khẩu). Khi đăng lên CH Play, hãy dùng **Play App Signing**: nếu mất khoá này, vẫn xin Google cấp lại được.

## Bước 4: Đóng gói

Mỗi lần đẩy mã lên nhánh `main` (hoặc vào **Actions → "Android — build APK & AAB" → Run workflow**), GitHub tạo ra:
- **NapDot-APK-cai-thu**: file `app-debug.apk`, gửi qua Zalo/Drive để cài thử trên Android (bật "Cài từ nguồn không xác định").
- **NapDot-CHPlay-AAB-va-APK**: file `app-release.aab` dùng để tải lên CH Play.

Bản web lên tại `https://TÊN-GITHUB.github.io/nap-dot/`. Để bật: **Settings → Pages → Source: GitHub Actions**. Người dùng iPhone mở link bằng Safari → Chia sẻ → **Thêm vào Màn hình chính** để dùng như một app.

**Trước khi đăng**: mở `docs/privacy.html` và `docs/delete-account.html`, điền các chỗ `[ĐIỀN …]` (tên nhà phát triển, email liên hệ, ngày đăng).

## Bước 5: CH Play (tài khoản cá nhân)

1. **Create app** → tên `Nạp Đốt — Calo món Việt & Gym` → App, Free.
2. **App content** (phải làm đủ):
   - Privacy policy: `https://TÊN-GITHUB.github.io/nap-dot/privacy.html`
   - App access: app dùng được không cần đăng nhập. Chọn "All functionality available without special access".
   - Ads: No.
   - Content rating: làm bảng hỏi (app không có nội dung nhạy cảm).
   - Target audience: **18+**.
   - **Data safety**:
     - Có thu thập: *Personal info → Email address*; *Health and fitness → Health info, Fitness info*; *Photos and videos → Photos*.
     - Mục đích: *App functionality, Account management*.
     - Không chia sẻ cho bên thứ ba. Có mã hoá khi truyền. Việc thu thập là tuỳ chọn (không đăng nhập vẫn dùng được).
     - Người dùng có thể yêu cầu xoá. Delete URL: `https://TÊN-GITHUB.github.io/nap-dot/delete-account.html`.
   - **Health apps declaration**: chọn nhóm *Nutrition and weight management* và *Activity and fitness*; xác nhận app có lời nhắc không thay thế tư vấn y tế (app đã có).
3. **Testing → Closed testing**: tạo track → tải `app-release.aab` lên → thêm **ít nhất 15–20 email tester** (Google yêu cầu tối thiểu 12 người tham gia liên tục 14 ngày). Gửi link tham gia cho họ và nhắc họ mở app vài lần mỗi tuần.
4. Sau 14 ngày: **Apply for production access** → trả lời bảng hỏi → chờ duyệt (thường vài ngày).
5. **Production → Create release** → tải AAB mới nhất → Review → Rollout.

Mỗi lần cập nhật: đẩy mã lên GitHub, tải `app-release.aab` mới (số phiên bản tự tăng theo lần build) lên Production.

## iPhone (App Store)

- Cần **Apple Developer Program (99 USD/năm)** và một máy Mac có Xcode, hoặc dịch vụ build trên mạng (Codemagic, Ionic Appflow…).
- Kiểm tra dự án iOS: **Actions → "iOS — kiểm tra build (không ký)"**.
- Trên Mac: `npm ci && npm run build && npx cap sync ios && npx cap open ios` → chọn Team ở **Signing & Capabilities** → **Product → Archive** → Distribute lên App Store Connect.
- Trong lúc chưa có tài khoản Apple, người dùng iPhone dùng bản web (Bước 4).

## Phát triển trên máy tính

```bash
npm ci
cp firebase.config.example.json firebase.config.json   # dán cấu hình Firebase
npm run build && npx cap sync
npx cap open android      # cần Android Studio
```

## Lưu ý bản quyền dữ liệu trước khi phát hành
- USDA SR28 và ảnh Free Exercise DB: phạm vi công cộng, dùng tự do.
- Bảng thành phần thực phẩm Việt Nam là ấn phẩm của Viện Dinh dưỡng Quốc gia. Khi phát hành thương mại, nên xin phép Viện.
- Bảng món ăn theo khẩu phần (308 món) là bản số hoá cộng đồng, chưa rõ nguồn gốc bản quyền. Nên xác minh nguồn hoặc gỡ ra trước khi phát hành.

## Sao lưu Google Drive (tuỳ chọn)

App dùng quyền `drive.file` (chỉ thấy file do chính app tạo). Google chỉ cho app Android đăng nhập khi app đã được đăng ký với **chữ ký cố định**, nên cần làm sau khi đã có secret `NAPDOT_KEY_PASS`.

1. https://console.cloud.google.com → chọn dự án (dùng chung dự án Firebase nếu có) hoặc tạo mới.
2. **APIs & Services → Library → Google Drive API → Enable**.
3. **Google Auth Platform → Branding**: tên `Nạp Đốt`, email hỗ trợ. **Audience**: External; thêm Gmail của bạn (và người dùng thử) vào *Test users*.
4. **Clients → Create client → Android**: Package name `vn.napdot.app`, SHA-1 lấy trong ghi chú của bản phát hành mới nhất trên trang Releases.
5. Không cần đưa mã client vào app. Mở app → Hôm nay → Sao lưu dữ liệu → **Kết nối Google Drive**.
