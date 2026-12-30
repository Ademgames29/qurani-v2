package com.qurani.smartlock.app;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.widget.RemoteViews;

public class DailyVerseWidgetProvider extends AppWidgetProvider {
    @Override
    public void onUpdate(Context ctx, AppWidgetManager mgr, int[] ids) {
        for (int id : ids) updateOne(ctx, mgr, id);
    }

    public static void updateAll(Context ctx, AppWidgetManager mgr) {
        int[] ids = mgr.getAppWidgetIds(new ComponentName(ctx, DailyVerseWidgetProvider.class));
        for (int id : ids) updateOne(ctx, mgr, id);
    }

    private static void updateOne(Context ctx, AppWidgetManager mgr, int widgetId) {
        SharedPreferences p = WidgetDataStore.prefs(ctx);
        String surah = p.getString("surahName", "سورة الفاتحة");
        int ayah = p.getInt("ayahNumber", 1);
        String verse = p.getString("verseText", "بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ");
        String tafsir = p.getString("tafsirSnippet", "اضغط لفتح التفسير الميسر والاستماع للتلاوة");

        RemoteViews v = new RemoteViews(ctx.getPackageName(), R.layout.widget_daily_verse);
        v.setTextViewText(R.id.tv_surah, surah + " · آية " + ayah);
        v.setTextViewText(R.id.tv_verse, verse);
        v.setTextViewText(R.id.tv_tafsir, tafsir.isEmpty() ? "اضغط لفتح التفسير الميسر والاستماع للتلاوة" : tafsir);

        int flags = PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE;
        Intent openIntent = new Intent(ctx, MainActivity.class);
        v.setOnClickPendingIntent(R.id.widget_root, PendingIntent.getActivity(ctx, 20, openIntent, flags));

        mgr.updateAppWidget(widgetId, v);
    }
}
