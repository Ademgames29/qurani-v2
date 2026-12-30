package com.qurani.smartlock.app;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.widget.RemoteViews;
import java.util.Locale;

public class KhatmaWidgetProvider extends AppWidgetProvider {
    public static final String ACTION_READ_ONE = "com.qurani.smartlock.app.ACTION_READ_ONE";

    @Override
    public void onUpdate(Context ctx, AppWidgetManager mgr, int[] ids) {
        for (int id : ids) updateOne(ctx, mgr, id);
    }

    @Override
    public void onReceive(Context ctx, Intent intent) {
        super.onReceive(ctx, intent);
        if (ACTION_READ_ONE.equals(intent.getAction())) {
            WidgetDataStore.incrementReadOne(ctx);
        }
    }

    public static void updateAll(Context ctx, AppWidgetManager mgr) {
        int[] ids = mgr.getAppWidgetIds(new ComponentName(ctx, KhatmaWidgetProvider.class));
        for (int id : ids) updateOne(ctx, mgr, id);
    }

    private static void updateOne(Context ctx, AppWidgetManager mgr, int widgetId) {
        SharedPreferences p = WidgetDataStore.prefs(ctx);
        int read = p.getInt("readVersesCount", 0);
        int rem = p.getInt("remainingVerses", WidgetDataStore.TOTAL_VERSES);
        float pct = p.getFloat("completionPercentage", 0.0f);

        RemoteViews v = new RemoteViews(ctx.getPackageName(), R.layout.widget_khatma);
        v.setTextViewText(R.id.tv_percent, String.format(Locale.US, "%.1f%%", pct));
        v.setTextViewText(R.id.tv_counts, "قرأت " + read + " آية · متبقي " + rem);
        v.setProgressBar(R.id.pb_khatma, 100, Math.min(100, Math.round(pct)), false);

        int flags = PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE;
        Intent openIntent = new Intent(ctx, MainActivity.class);
        v.setOnClickPendingIntent(R.id.widget_root, PendingIntent.getActivity(ctx, 10, openIntent, flags));

        Intent plusIntent = new Intent(ctx, KhatmaWidgetProvider.class);
        plusIntent.setAction(ACTION_READ_ONE);
        v.setOnClickPendingIntent(R.id.btn_read_one, PendingIntent.getBroadcast(ctx, 11, plusIntent, flags));

        mgr.updateAppWidget(widgetId, v);
    }
}
