# Bài tạ biến thể: tải ảnh từ Free Exercise DB (Unlicense) về www/ex và in khối JS để chèn vào index.html.
# Chạy: python3 scripts/variants.py /đường/dẫn/exercises.json
# Mỗi dòng: khoá, tên Việt, tên Anh, nhóm cơ [chính, phụ...], bài chính (1/0), không tạ (1/0), id Free Exercise DB, loại thay thế (SUBT), gợi ý kỹ thuật
import io, json, os, sys, urllib.request
from PIL import Image

V = [
 # Ngực
 ('dbench', 'Đẩy ngực dốc xuống thanh đòn', 'Decline Bench Press', [0, 4], 0, 0, 'Decline_Barbell_Bench_Press', 'press', 'Ghế dốc xuống 15–30°, móc chân chắc. Hạ thanh về ngực dưới, đẩy lên thẳng tay.'),
 ('idb', 'Đẩy ngực dốc lên tạ đơn', 'Incline Dumbbell Press', [0, 2], 0, 0, 'Incline_Dumbbell_Press', 'press', 'Ghế dốc 30°, hạ tạ ngang ngực trên, khuỷu chếch khoảng 45°, đẩy lên chụm nhẹ.'),
 ('smb', 'Đẩy ngực máy Smith', 'Smith Machine Bench Press', [0, 4], 0, 0, 'Smith_Machine_Bench_Press', 'press', 'Chỉnh ghế để thanh rơi đúng giữa ngực. Bả vai ép ghế, hạ chậm, đẩy lên không khoá khuỷu.'),
 ('licp', 'Đẩy ngực dốc lên máy', 'Incline Machine Press', [0, 2], 0, 0, 'Leverage_Incline_Chest_Press', 'press', 'Tay cầm ngang ngực trên, lưng áp đệm, đẩy ra rồi thu về có kiểm soát.'),
 ('dfp', 'Đẩy ngực tạ đơn trên sàn', 'Dumbbell Floor Press', [0, 4], 0, 0, 'Dumbbell_Floor_Press', 'press', 'Nằm sàn, hạ đến khi cánh tay chạm nhẹ sàn, dừng 1 nhịp rồi đẩy lên. Hợp khi vai khó chịu ở tầm sâu.'),
 ('ifly', 'Ép ngực dốc lên tạ đơn', 'Incline Dumbbell Fly', [0], 0, 0, 'Incline_Dumbbell_Flyes', 'fly', 'Ghế dốc 30°, khuỷu hơi cong cố định, mở tay đến khi ngực trên căng nhẹ, ôm về giữa.'),
 ('cco', 'Ép cáp chéo trên xuống', 'Cable Crossover', [0], 0, 0, 'Cable_Crossover', 'fly', 'Ròng rọc cao, bước lên nửa bước, kéo hai tay chéo xuống trước bụng, siết ngực dưới.'),
 ('lcco', 'Ép cáp dưới lên', 'Low Cable Crossover', [0], 0, 0, 'Low_Cable_Crossover', 'fly', 'Ròng rọc thấp, kéo hai tay vòng lên ngang ngực trên, khuỷu hơi cong.'),
 ('pdk', 'Ép ngực máy (bướm)', 'Pec Deck / Butterfly', [0], 0, 0, 'Butterfly', 'fly', 'Tay cầm ngang ngực, ép về giữa, dừng 1 nhịp, mở ra chậm đến khi ngực căng nhẹ.'),
 ('pov', 'Kéo tạ đơn qua đầu (pullover)', 'Dumbbell Pullover', [0, 1], 0, 0, 'Bent-Arm_Dumbbell_Pullover', 'pullover', 'Nằm ngang ghế, ôm một tạ đơn trên ngực, khuỷu hơi cong, hạ tạ ra sau đầu rồi kéo về.'),
 # Lưng
 ('chin', 'Kéo xà tay ngửa', 'Chin-up', [1, 3], 0, 1, 'Chin-Up', 'vpull', 'Tay ngửa rộng bằng vai, kéo cằm qua xà bằng khuỷu, hạ hết tầm.'),
 ('wpu', 'Kéo xà đeo tạ', 'Weighted Pull-up', [1, 3], 0, 0, 'Weighted_Pull_Ups', 'vpull', 'Đeo đai tạ, kéo ngực lên xà không đung đưa. Chỉ dùng khi đã kéo được ≥ 8 lần không tạ.'),
 ('cgpd', 'Kéo cáp xuống tay hẹp', 'Close-grip Pulldown', [1, 3], 0, 0, 'Close-Grip_Front_Lat_Pulldown', 'vpull', 'Tay cầm hẹp, ngực ưỡn nhẹ, kéo thanh về ngực trên bằng khuỷu.'),
 ('vbpd', 'Kéo cáp xuống tay cầm chữ V', 'V-bar Pulldown', [1, 3], 0, 0, 'V-Bar_Pulldown', 'vpull', 'Tay cầm trung tính, kéo về ngực, khuỷu sát thân, nhả lên giãn hết lưng xô.'),
 ('sapd', 'Kéo cáp tay thẳng', 'Straight-arm Pulldown', [1], 0, 0, 'Straight-Arm_Pulldown', 'pullover', 'Tay gần thẳng, đè thanh từ ngang mặt xuống đùi bằng lưng xô, không gập khuỷu.'),
 ('rgr', 'Chèo tạ đòn tay ngửa', 'Reverse-grip Barbell Row', [1, 3], 0, 0, 'Reverse_Grip_Bent-Over_Rows', 'row', 'Tay ngửa, gập hông ~45°, lưng thẳng, kéo thanh về rốn, ép bả vai.'),
 ('inr', 'Chèo người treo', 'Inverted Row', [1], 0, 1, 'Inverted_Row', 'row', 'Treo dưới thanh đòn thấp, thân thẳng như plank, kéo ngực chạm thanh.'),
 ('lir', 'Chèo máy ngồi', 'Machine Row', [1], 0, 0, 'Leverage_Iso_Row', 'row', 'Ngực áp đệm, kéo tay cầm về sườn, ép bả vai, nhả chậm.'),
 ('lhr', 'Kéo máy từ trên cao', 'High Row Machine', [1], 0, 0, 'Leverage_High_Row', 'vpull', 'Kéo tay cầm từ trên xuống ngang vai, khuỷu hướng xuống và ra sau.'),
 ('sumo', 'Deadlift sumo', 'Sumo Deadlift', [1, 6, 5], 1, 0, 'Sumo_Deadlift', 'hinge', 'Chân rộng, mũi chân mở, tay cầm giữa hai chân. Đẩy gối ra, đạp sàn đứng thẳng, lưng trung tính.'),
 ('tbdl', 'Deadlift thanh lục giác', 'Trap Bar Deadlift', [1, 5, 6], 1, 0, 'Trap_Bar_Deadlift', 'hinge', 'Đứng giữa thanh, tay cầm hai bên, hông thấp hơn deadlift thường, đạp sàn đứng thẳng.'),
 ('rkp', 'Rack pull', 'Rack Pull', [1, 6], 0, 0, 'Rack_Pulls', 'hinge', 'Thanh đặt trên giá ngang gối, kéo đứng thẳng, siết lưng trên. Tầm ngắn nên tạ nặng hơn deadlift.'),
 ('shr', 'Nhún vai tạ đòn', 'Barbell Shrug', [1], 0, 0, 'Barbell_Shrug', 'shrug', 'Tay thẳng, nhún vai thẳng lên về phía tai, giữ 1 nhịp, không xoay vai.'),
 ('dshr', 'Nhún vai tạ đơn', 'Dumbbell Shrug', [1], 0, 0, 'Dumbbell_Shrug', 'shrug', 'Tạ hai bên thân, nhún vai thẳng lên, hạ chậm hết tầm.'),
 # Đùi trước
 ('smsq', 'Squat máy Smith', 'Smith Machine Squat', [5, 6], 0, 0, 'Smith_Machine_Squat', 'squat', 'Bàn chân hơi bước ra trước thanh, ngồi xuống đến đùi song song, đẩy cả bàn chân.'),
 ('dsq', 'Squat tạ đơn', 'Dumbbell Squat', [5, 6], 0, 0, 'Dumbbell_Squat', 'squat', 'Tạ hai bên thân, ngồi xuống giữ ngực thẳng, gối theo mũi chân.'),
 ('plie', 'Squat sumo tạ đơn', 'Sumo (Plié) Dumbbell Squat', [5, 6], 0, 0, 'Plie_Dumbbell_Squat', 'squat', 'Chân rộng, mũi chân mở, ôm tạ giữa hai chân, ngồi thẳng xuống, đẩy gối ra ngoài.'),
 ('nhs', 'Hack squat chân hẹp', 'Narrow-stance Hack Squat', [5], 0, 0, 'Narrow_Stance_Hack_Squats', 'squat', 'Chân hẹp giữa bàn đạp, hạ sâu có kiểm soát, nhấn đùi trước.'),
 ('dlun', 'Chùng chân tạ đơn', 'Dumbbell Lunge', [5, 6], 0, 0, 'Dumbbell_Lunges', 'lunge', 'Cầm tạ hai bên, bước dài, hạ gối sau gần sàn, đẩy gót chân trước về.'),
 ('stu', 'Bước bục tạ đơn', 'Dumbbell Step-up', [5, 6], 0, 0, 'Dumbbell_Step_Ups', 'lunge', 'Cả bàn chân đặt lên bục cao ngang gối, đẩy bằng chân trên, không bật chân dưới.'),
 # Đùi sau & mông
 ('gm', 'Good morning', 'Good Morning', [6, 1], 0, 0, 'Good_Morning', 'hinge', 'Thanh trên lưng, gối hơi chùng, đẩy hông ra sau đến khi thân gần song song sàn. Tạ nhẹ, lưng thẳng.'),
 ('sldl', 'Deadlift chân thẳng tạ đơn', 'Dumbbell Stiff-leg Deadlift', [6], 0, 0, 'Stiff-Legged_Dumbbell_Deadlift', 'hinge', 'Gối hơi chùng, đẩy hông ra sau, tạ trượt sát chân, lưng thẳng, căng đùi sau.'),
 ('slc', 'Móc đùi ngồi', 'Seated Leg Curl', [6], 0, 0, 'Seated_Leg_Curl', 'curl', 'Đệm trên gót, đùi kẹp chặt, cuốn gót xuống dưới ghế, nhả chậm 2–3 giây.'),
 ('gbr', 'Cầu mông thanh đòn', 'Barbell Glute Bridge', [6], 0, 0, 'Barbell_Glute_Bridge', 'hip', 'Nằm sàn, thanh ở nếp hông, đẩy hông lên đến thẳng hàng, siết mông 1 nhịp.'),
 ('slgb', 'Cầu mông một chân', 'Single-leg Glute Bridge', [6], 0, 1, 'Single_Leg_Glute_Bridge', 'hip', 'Một chân co, một chân duỗi, đẩy hông lên bằng gót chân co, không xoay hông.'),
 ('gkb', 'Đá mông cáp', 'Cable Glute Kickback', [6], 0, 0, 'One-Legged_Cable_Kickback', 'hip', 'Dây cáp ở cổ chân, đá chân ra sau bằng mông, không ưỡn lưng.'),
 ('abd', 'Dạng đùi máy', 'Hip Abductor Machine', [6], 0, 0, 'Thigh_Abductor', 'hip', 'Ngồi thẳng, đẩy hai đùi ra ngoài, giữ 1 nhịp, khép lại chậm. Tập mông giữa.'),
 # Bắp chân
 ('scalf', 'Nhón bắp chân ngồi', 'Seated Calf Raise', [7], 0, 0, 'Seated_Calf_Raise', '', 'Đệm trên đùi sát gối, hạ gót sâu, nhón cao nhất và giữ 1 nhịp.'),
 # Vai
 ('arn', 'Đẩy vai Arnold', 'Arnold Press', [2], 0, 0, 'Arnold_Dumbbell_Press', 'press', 'Bắt đầu lòng bàn tay hướng vào mặt, vừa đẩy lên vừa xoay ra ngoài, hạ về ngược lại.'),
 ('msp', 'Đẩy vai máy', 'Machine Shoulder Press', [2], 0, 0, 'Machine_Shoulder_Military_Press', 'press', 'Tay cầm ngang tai, lưng áp đệm, đẩy lên không khoá khuỷu.'),
 ('fdr', 'Nâng tạ trước', 'Front Raise', [2], 0, 0, 'Front_Dumbbell_Raise', 'front', 'Nâng tạ thẳng trước mặt đến ngang vai, không lấy đà, hạ chậm.'),
 ('clr', 'Dang cáp ngang', 'Cable Lateral Raise', [2], 0, 0, 'Cable_Seated_Lateral_Raise', 'side', 'Ròng rọc thấp, kéo tay sang ngang tới ngang vai, giữ căng suốt tầm.'),
 ('uro', 'Kéo tạ dọc thân', 'Upright Row', [2, 1], 0, 0, 'Upright_Barbell_Row', 'side', 'Tay rộng hơn vai, kéo thanh lên ngang ngực dưới, khuỷu dẫn đầu. Không kéo cao quá nếu vai khó chịu.'),
 ('rdr', 'Dang vai sau nằm ghế dốc', 'Incline Rear Delt Raise', [2], 0, 0, 'Dumbbell_Lying_Rear_Lateral_Raise', 'rear', 'Nằm sấp ghế dốc, mở tay sang ngang bằng vai sau, không ép bả vai quá mạnh.'),
 ('crr', 'Chèo cáp vai sau dây thừng', 'Cable Rear Delt Row', [2], 0, 0, 'Cable_Rope_Rear-Delt_Rows', 'rear', 'Dây thừng ngang vai, kéo về mặt, khuỷu cao và mở rộng.'),
 # Tay trước
 ('ezc', 'Cuốn thanh EZ', 'EZ-bar Curl', [3], 0, 0, 'EZ-Bar_Curl', 'curl', 'Cầm đoạn gập của thanh EZ, khuỷu cố định, cuốn lên, hạ chậm. Đỡ đau cổ tay hơn thanh thẳng.'),
 ('idc', 'Cuốn tạ đơn ghế dốc', 'Incline Dumbbell Curl', [3], 0, 0, 'Incline_Dumbbell_Curl', 'curl', 'Ngả lưng ghế dốc 45°, tay buông thẳng, cuốn lên không đưa khuỷu ra trước.'),
 ('conc', 'Cuốn tập trung', 'Concentration Curl', [3], 0, 0, 'Concentration_Curls', 'curl', 'Ngồi, khuỷu tì mặt trong đùi, cuốn lên siết đỉnh, hạ hết tầm.'),
 ('chc', 'Cuốn búa cáp dây thừng', 'Cable Rope Hammer Curl', [3], 0, 0, 'Cable_Hammer_Curls_-_Rope_Attachment', 'curl', 'Dây thừng ở ròng rọc thấp, lòng bàn tay hướng vào nhau, cuốn lên khuỷu cố định.'),
 ('spc', 'Cuốn spider', 'Spider Curl', [3], 0, 0, 'Spider_Curl', 'curl', 'Nằm sấp ghế dốc, tay buông thẳng xuống, cuốn lên siết đỉnh.'),
 ('cpc', 'Cuốn cáp ghế dốc', 'Cable Preacher Curl', [3], 0, 0, 'Cable_Preacher_Curl', 'curl', 'Mặt sau cánh tay áp ghế, cuốn cáp lên, giữ căng ở cuối tầm.'),
 ('rbc', 'Cuốn tạ đòn tay úp', 'Reverse Barbell Curl', [3], 0, 0, 'Reverse_Barbell_Curl', 'curl', 'Tay úp, khuỷu sát thân, cuốn lên. Tập cẳng tay và cơ cánh tay.'),
 # Tay sau
 ('kb', 'Duỗi tay sau tạ đơn (kickback)', 'Dumbbell Kickback', [4], 0, 0, 'Tricep_Dumbbell_Kickback', 'ext', 'Gập người, cánh tay song song sàn, duỗi thẳng tay ra sau, giữ 1 nhịp.'),
 ('stp', 'Duỗi tay sau ngồi qua đầu', 'Seated Overhead Triceps Press', [4], 0, 0, 'Seated_Triceps_Press', 'ext', 'Ngồi thẳng, hai tay giữ một tạ đơn qua đầu, hạ ra sau đầu, khuỷu hướng lên.'),
 ('cgez', 'Đẩy thanh EZ tay hẹp', 'Close-grip EZ-bar Press', [4, 0], 0, 0, 'Close-Grip_EZ-Bar_Press', 'press', 'Nằm ghế, tay cầm hẹp trên thanh EZ, khuỷu sát thân, hạ về ngực dưới, đẩy lên.'),
 ('bdip', 'Chống đẩy ghế', 'Bench Dip', [4], 0, 1, 'Bench_Dips', 'press', 'Tay chống mép ghế sau lưng, hạ đến khuỷu ~90°, đẩy lên. Đặt chân gần cho nhẹ.'),
 ('dpush', 'Hít đất tay hẹp', 'Close-grip Push-up', [4, 0], 0, 1, 'Close-Grip_Push-Up_off_of_a_Dumbbell', 'press', 'Hai tay gần nhau dưới ngực, khuỷu sát thân, hạ ngực rồi đẩy lên.'),
 # Bụng
 ('dcr', 'Gập bụng ghế dốc', 'Decline Crunch', [8], 0, 1, 'Decline_Crunch', '', 'Móc chân ghế dốc, cuộn thân lên đến khi bả vai rời ghế, hạ chậm.'),
 ('abm', 'Gập bụng máy', 'Ab Crunch Machine', [8], 0, 0, 'Ab_Crunch_Machine', '', 'Cuộn thân xuống bằng cơ bụng, không kéo bằng tay, nhả chậm.'),
 ('crc', 'Gập bụng ngược cáp', 'Cable Reverse Crunch', [8], 0, 0, 'Cable_Reverse_Crunch', '', 'Nằm, dây cáp ở cổ chân, cuộn hông lên kéo gối về ngực.'),
 ('fbl', 'Nâng chân nằm ghế', 'Lying Leg Raise', [8], 0, 1, 'Flat_Bench_Lying_Leg_Raise', '', 'Nằm ghế, lưng dưới áp sát, nâng chân lên rồi hạ chậm, không chạm sàn.'),
 ('kr', 'Nâng gối trên xà kép', 'Knee Raise (Captain\'s Chair)', [8], 0, 1, 'Knee_Hip_Raise_On_Parallel_Bars', '', 'Chống tay trên xà kép, lưng tựa đệm, nâng gối lên ngực, không đung đưa.'),
 ('rtw', 'Xoay người kiểu Nga', 'Russian Twist', [8], 0, 1, 'Russian_Twist', '', 'Ngồi ngả 45°, giữ tạ trước ngực, xoay thân sang hai bên, lưng thẳng.'),
 ('dbug', 'Dead bug', 'Dead Bug', [8], 0, 1, 'Dead_Bug', '', 'Nằm ngửa, lưng dưới ép sàn, duỗi tay và chân đối diện chậm rồi đổi bên.'),
 ('pal', 'Pallof press', 'Pallof Press', [8], 0, 0, 'Pallof_Press', '', 'Đứng ngang máy cáp, đẩy tay thẳng ra trước và giữ, chống lại lực xoay.'),
]

if __name__ == '__main__':
    db = {x['id']: x for x in json.load(open(sys.argv[1]))}
    root = os.path.join(os.path.dirname(__file__), '..', 'www', 'ex')
    lib, exi, cue, subt = [], {}, {}, {}
    for k, vn, en, mg, main, bw, fid, st, c in V:
        e = db[fid]
        paths = []
        for j, rel in enumerate(e['images'][:2]):
            out = os.path.join(root, f'{k}_{j}.jpg')
            if not os.path.exists(out):
                raw = urllib.request.urlopen('https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/' + rel).read()
                im = Image.open(io.BytesIO(raw)).convert('RGB'); im.thumbnail((420, 280)); im.save(out, quality=78, optimize=True)
            paths.append(f'ex/{k}_{j}.jpg')
        lib.append([k, vn, en, mg] + ([main, bw] if bw else ([1] if main else [])))
        exi[k] = {'i': paths, 'n': e['name'], 'c': c}; cue[k] = c
        if st: subt[k] = st
    J = lambda o: json.dumps(o, ensure_ascii=False, separators=(',', ':'))
    print('LIB+=' + J(lib)); print('EXI+=' + J(exi)); print('CUE+=' + J(cue)); print('SUBT+=' + J(subt))
