package com.qurani.smartlock.app;

import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.SharedPreferences;
import org.json.JSONObject;

public class WidgetDataStore {
    public static final String PREFS = "qurani_widgets";
    public static final int TOTAL_VERSES = 6236;

    public static SharedPreferences prefs(Context ctx) {
        return ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    public static void saveFromJson(Context ctx, String jsonStr) {
        try {
            JSONObject o = new JSONObject(jsonStr);
            SharedPreferences.Editor e = prefs(ctx).edit();
            e.putInt("readVersesCount", o.optInt("readVersesCount", 0));
            e.putInt("remainingVerses", o.optInt("remainingVerses", TOTAL_VERSES));
            e.putFloat("completionPercentage", (float) o.optDouble("completionPercentage", 0.0));
            e.putString("surahName", o.optString("surahName", "سورة الفاتحة"));
            e.putInt("ayahNumber", o.optInt("ayahNumber", 1));
            e.putString("verseText", o.optString("verseText", "بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ"));
            e.putString("tafsirSnippet", o.optString("tafsirSnippet", ""));
            e.putString("reciterName", o.optString("reciterName", "العفاسي"));
            e.putString("lockRemainingFormatted", o.optString("lockRemainingFormatted", "15:00"));
            e.putString("tasbihText", o.optString("tasbihText", "سبحان الله وبحمده"));
            if (!prefs(ctx).getBoolean("tasbihPending", false)) {
                e.putInt("tasbihCount", o.optInt("tasbihCount", 0));
            }
            e.putInt("tasbihTarget", o.optInt("tasbihTarget", 33));
            e.apply();
            refreshAllWidgets(ctx);
        } catch (Exception ignored) {}
    }

    public static void incrementReadOne(Context ctx) {
        SharedPreferences p = prefs(ctx);
        int read = p.getInt("readVersesCount", 0) + 1;
        int rem = Math.max(0, TOTAL_VERSES - read);
        float pct = (read * 100.0f) / TOTAL_VERSES;
        int pending = p.getInt("pendingReadIncrements", 0) + 1;
        p.edit()
            .putInt("readVersesCount", read)
            .putInt("remainingVerses", rem)
            .putFloat("completionPercentage", pct)
            .putInt("pendingReadIncrements", pending)
            .apply();
        refreshAllWidgets(ctx);
    }

    public static void incrementTasbih(Context ctx) {
        SharedPreferences p = prefs(ctx);
        int count = p.getInt("tasbihCount", 0) + 1;
        p.edit().putInt("tasbihCount", count).putBoolean("tasbihPending", true).apply();
        refreshAllWidgets(ctx);
    }

    public static void resetTasbih(Context ctx) {
        prefs(ctx).edit().putInt("tasbihCount", 0).putBoolean("tasbihPending", true).apply();
        refreshAllWidgets(ctx);
    }

    public static String consumePendingJson(Context ctx) {
        SharedPreferences p = prefs(ctx);
        int pendingRead = p.getInt("pendingReadIncrements", 0);
        int tasbihCount = p.getInt("tasbihCount", 0);
        try {
            JSONObject o = new JSONObject();
            o.put("pendingReadIncrements", pendingRead);
            if (p.getBoolean("tasbihPending", false)) o.put("tasbihCount", tasbihCount);
            p.edit().putInt("pendingReadIncrements", 0).putBoolean("tasbihPending", false).apply();
            return o.toString();
        } catch (Exception e) {
            return "{}";
        }
    }

    public static void refreshAllWidgets(Context ctx) {
        AppWidgetManager mgr = AppWidgetManager.getInstance(ctx);
        KhatmaWidgetProvider.updateAll(ctx, mgr);
        DailyVerseWidgetProvider.updateAll(ctx, mgr);
        TasbihWidgetProvider.updateAll(ctx, mgr);
        LockTimerWidgetProvider.updateAll(ctx, mgr);
    }
}
