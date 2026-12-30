package com.qurani.smartlock.app;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.widget.RemoteViews;

public class TasbihWidgetProvider extends AppWidgetProvider {
    public static final String ACTION_INC = "com.qurani.smartlock.app.ACTION_TASBIH_INC";
    public static final String ACTION_RESET = "com.qurani.smartlock.app.ACTION_TASBIH_RESET";

    @Override
    public void onUpdate(Context ctx, AppWidgetManager mgr, int[] ids) {
        for (int id : ids) updateOne(ctx, mgr, id);
    }

    @Override
    public void onReceive(Context ctx, Intent intent) {
        super.onReceive(ctx, intent);
        if (ACTION_INC.equals(intent.getAction())) {
            WidgetDataStore.incrementTasbih(ctx);
        } else if (ACTION_RESET.equals(intent.getAction())) {
            WidgetDataStore.resetTasbih(ctx);
        }
    }

    public static void updateAll(Context ctx, AppWidgetManager mgr) {
        int[] ids = mgr.getAppWidgetIds(new ComponentName(ctx, TasbihWidgetProvider.class));
        for (int id : ids) updateOne(ctx, mgr, id);
    }

    private static void updateOne(Context ctx, AppWidgetManager mgr, int widgetId) {
        SharedPreferences p = WidgetDataStore.prefs(ctx);
        String dhikr = p.getString("tasbihText", "سبحان الله وبحمده");
        int count = p.getInt("tasbihCount", 0);
        int target = p.getInt("tasbihTarget", 33);

        RemoteViews v = new RemoteViews(ctx.getPackageName(), R.layout.widget_tasbih);
        v.setTextViewText(R.id.tv_dhikr, dhikr);
        v.setTextViewText(R.id.tv_count, count + " / " + target);

        int flags = PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE;
        Intent inc = new Intent(ctx, TasbihWidgetProvider.class).setAction(ACTION_INC);
        Intent rst = new Intent(ctx, TasbihWidgetProvider.class).setAction(ACTION_RESET);
        Intent open = new Intent(ctx, MainActivity.class);

        v.setOnClickPendingIntent(R.id.btn_tasbih_plus, PendingIntent.getBroadcast(ctx, 31, inc, flags));
        v.setOnClickPendingIntent(R.id.btn_tasbih_reset, PendingIntent.getBroadcast(ctx, 32, rst, flags));
        v.setOnClickPendingIntent(R.id.tv_dhikr, PendingIntent.getActivity(ctx, 33, open, flags));

        mgr.updateAppWidget(widgetId, v);
    }
}
