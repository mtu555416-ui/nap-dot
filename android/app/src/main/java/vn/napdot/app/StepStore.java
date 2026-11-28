package vn.napdot.app;

import android.content.Context;
import android.content.SharedPreferences;
import java.util.ArrayList;
import java.util.Calendar;
import java.util.Collections;
import java.util.Iterator;
import java.util.List;
import java.util.Locale;
import org.json.JSONObject;

/** Lưu số bước theo ngày từ cảm biến TYPE_STEP_COUNTER (bộ đếm cộng dồn từ lúc bật máy). */
public final class StepStore {
    static final String PREF = "napdot_steps";

    private StepStore() { }

    static String dkey(long t) {
        Calendar c = Calendar.getInstance();
        c.setTimeInMillis(t);
        return String.format(Locale.US, "%04d-%02d-%02d", c.get(Calendar.YEAR), c.get(Calendar.MONTH) + 1, c.get(Calendar.DAY_OF_MONTH));
    }

    private static long nextMidnight(long t) {
        Calendar c = Calendar.getInstance();
        c.setTimeInMillis(t);
        c.set(Calendar.HOUR_OF_DAY, 0); c.set(Calendar.MINUTE, 0); c.set(Calendar.SECOND, 0); c.set(Calendar.MILLISECOND, 0);
        c.add(Calendar.DAY_OF_MONTH, 1);
        return c.getTimeInMillis();
    }

    static JSONObject days(Context ctx) {
        try { return new JSONObject(ctx.getSharedPreferences(PREF, 0).getString("d", "{}")); }
        catch (Exception e) { return new JSONObject(); }
    }

    private static void add(JSONObject d, String k, double v) {
        try { d.put(k, d.optDouble(k, 0) + v); } catch (Exception ignored) { }
    }

    /** Ghi một lần đọc cảm biến. Bước giữa hai lần đọc chia cho các ngày theo thời gian nếu qua nửa đêm. */
    static synchronized void record(Context ctx, float counter, long now) {
        SharedPreferences sp = ctx.getSharedPreferences(PREF, 0);
        JSONObject d = days(ctx);
        if (sp.contains("c")) {
            float last = sp.getFloat("c", 0f);
            long lastT = sp.getLong("t", now);
            // Bộ đếm về 0 khi khởi động lại máy: số hiện tại chính là số bước từ lúc bật máy
            double delta = counter < last ? counter : counter - last;
            if (delta > 0 && delta < 200000) {
                if (now <= lastT || dkey(lastT).equals(dkey(now))) add(d, dkey(now), delta);
                else {
                    long start = lastT, span = now - lastT; double rem = delta;
                    while (true) {
                        long end = Math.min(nextMidnight(start), now);
                        double part = end == now ? rem : delta * (end - start) / (double) span;
                        add(d, dkey(start), part);
                        rem -= part;
                        if (end == now) break;
                        start = end;
                    }
                }
            }
        }
        // chỉ giữ 400 ngày gần nhất
        List<String> ks = new ArrayList<>();
        for (Iterator<String> it = d.keys(); it.hasNext(); ) ks.add(it.next());
        Collections.sort(ks);
        while (ks.size() > 400) d.remove(ks.remove(0));
        sp.edit().putFloat("c", counter).putLong("t", now).putString("d", d.toString()).apply();
    }

    /** Không có sự kiện mới từ cảm biến = không có bước mới: dời mốc thời gian để chia ngày cho đúng. */
    static synchronized void touch(Context ctx, long now) {
        SharedPreferences sp = ctx.getSharedPreferences(PREF, 0);
        if (sp.contains("c")) sp.edit().putLong("t", now).apply();
    }
}
