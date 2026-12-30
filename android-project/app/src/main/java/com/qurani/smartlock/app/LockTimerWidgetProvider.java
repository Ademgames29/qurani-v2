package com.qurani.smartlock.app;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.widget.RemoteViews;

public class LockTimerWidgetProvider extends AppWidgetProvider {
    @Override
    public void onUpdate(Context ctx, AppWidgetManager mgr, int[] ids) {
        for (int id : ids) updateOne(ctx, mgr, id);
    }

    public static void updateAll(Context ctx, AppWidgetManager mgr) {
        int[] ids = mgr.getAppWidgetIds(new ComponentName(ctx, LockTimerWidgetProvider.class));
        for (int id : ids) updateOne(ctx, mgr, id);
    }

    private static void updateOne(Context ctx, AppWidgetManager mgr, int widgetId) {
        SharedPreferences p = WidgetDataStore.prefs(ctx);
        String timer = p.getString("lockRemainingFormatted", "15:00");

        RemoteViews v = new RemoteViews(ctx.getPackageName(), R.layout.widget_lock_timer);
        v.setTextViewText(R.id.tv_timer, timer);

        int flags = PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE;
        Intent lockIntent = new Intent(ctx, MainActivity.class);
        lockIntent.putExtra("qurani_action", "lock_now");
        v.setOnClickPendingIntent(R.id.btn_lock_now, PendingIntent.getActivity(ctx, 41, lockIntent, flags));
        v.setOnClickPendingIntent(R.id.widget_root, PendingIntent.getActivity(ctx, 42, new Intent(ctx, MainActivity.class), flags));

        mgr.updateAppWidget(widgetId, v);
    }
}
