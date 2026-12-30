package com.qurani.smartlock.app;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.app.usage.UsageStats;
import android.app.usage.UsageStatsManager;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.SharedPreferences;
import android.content.pm.ServiceInfo;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.provider.Settings;

import java.util.List;
import java.util.SortedMap;
import java.util.TreeMap;

public class LockMonitorService extends Service {
    public static final String MONITOR_CHANNEL_ID = "qurani_monitor_channel";
    public static final String LOCK_CHANNEL_ID = "qurani_lock_channel";
    private static final int FOREGROUND_ID = 1001;
    private static final int ALERT_NOTIFICATION_ID = 1002;
    private static final int TEST_NOTIFICATION_ID = 1003;

    public static final String PREFS = "qurani_lock_service";
    public static final String KEY_ENABLED = "enabled";
    public static final String KEY_INTERVAL_MIN = "interval_min";

    public static volatile boolean isRunning = false;

    private Handler handler;
    private int elapsedMinutes = 0;
    private BroadcastReceiver unlockReceiver;

    private final Runnable tickRunnable = new Runnable() {
        @Override
        public void run() {
            elapsedMinutes++;
            SharedPreferences prefs = getSharedPreferences(PREFS, MODE_PRIVATE);
            int intervalMin = Math.max(2, prefs.getInt(KEY_INTERVAL_MIN, 15));

            if (elapsedMinutes == intervalMin - 1) {
                postLockNotification(
                    LockMonitorService.this,
                    "قرآني — تنبيه قبل القفل بدقيقة",
                    "استعد لقراءة وردك القرآني خلال دقيقة واحدة.",
                    ALERT_NOTIFICATION_ID,
                    false
                );
            } else if (elapsedMinutes >= intervalMin) {
                elapsedMinutes = 0;
                String fg = getForegroundPackage(LockMonitorService.this);
                boolean inSelf = getPackageName().equals(fg);
                if (!inSelf) {
                    triggerReadingLock(LockMonitorService.this, "app_interval");
                }
            }
            if (handler != null) {
                handler.postDelayed(this, 60_000L);
            }
        }
    };

    @Override
    public void onCreate() {
        super.onCreate();
        isRunning = true;
        ensureChannels(this);

        Notification notif = buildMonitorNotification();
        if (Build.VERSION.SDK_INT >= 34) {
            startForeground(FOREGROUND_ID, notif, ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE);
        } else {
            startForeground(FOREGROUND_ID, notif);
        }

        // Listen for phone screen unlock (ACTION_USER_PRESENT)
        unlockReceiver = new BroadcastReceiver() {
            @Override
            public void onReceive(Context context, Intent intent) {
                if (Intent.ACTION_USER_PRESENT.equals(intent.getAction())) {
                    triggerReadingLock(context, "screen_wake");
                }
            }
        };
        IntentFilter filter = new IntentFilter(Intent.ACTION_USER_PRESENT);
        if (Build.VERSION.SDK_INT >= 33) {
            registerReceiver(unlockReceiver, filter, Context.RECEIVER_NOT_EXPORTED);
        } else {
            registerReceiver(unlockReceiver, filter);
        }

        handler = new Handler(Looper.getMainLooper());
        handler.postDelayed(tickRunnable, 60_000L);
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        getSharedPreferences(PREFS, MODE_PRIVATE).edit().putBoolean(KEY_ENABLED, true).apply();
        return START_STICKY;
    }

    @Override
    public void onDestroy() {
        isRunning = false;
        if (handler != null) {
            handler.removeCallbacks(tickRunnable);
        }
        if (unlockReceiver != null) {
            try {
                unregisterReceiver(unlockReceiver);
            } catch (Exception ignored) {}
        }
        super.onDestroy();
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    private Notification buildMonitorNotification() {
        Intent openIntent = new Intent(this, MainActivity.class);
        openIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent pi = PendingIntent.getActivity(
            this, 0, openIntent,
            Build.VERSION.SDK_INT >= 23 ? PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT : PendingIntent.FLAG_UPDATE_CURRENT
        );
        Notification.Builder b = Build.VERSION.SDK_INT >= 26
            ? new Notification.Builder(this, MONITOR_CHANNEL_ID)
            : new Notification.Builder(this);
        b.setContentTitle("قرآني — الحارس الذكي نشط")
         .setContentText("يراقب مؤقت القفل التلقائي ويرسل تنبيهات الورد القرآني.")
         .setSmallIcon(R.mipmap.ic_launcher)
         .setContentIntent(pi)
         .setOngoing(true);
        return b.build();
    }

    public static void ensureChannels(Context ctx) {
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm == null) return;
            NotificationChannel monitor = new NotificationChannel(
                MONITOR_CHANNEL_ID,
                "مراقبة القفل التلقائي",
                NotificationManager.IMPORTANCE_LOW
            );
            monitor.setDescription("إشعار ثابت لضمان استمرار مؤقت القفل التلقائي في الخلفية.");
            nm.createNotificationChannel(monitor);

            NotificationChannel alerts = new NotificationChannel(
                LOCK_CHANNEL_ID,
                "تنبيهات الورد وقفل القراءة",
                NotificationManager.IMPORTANCE_HIGH
            );
            alerts.setDescription("تنبيه قبل القفل بدقيقة وإشعارات الختمة اليومية.");
            alerts.enableVibration(true);
            nm.createNotificationChannel(alerts);
        }
    }

    public static void postLockNotification(Context ctx, String title, String body, int notifId, boolean openLock) {
        ensureChannels(ctx);
        NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return;
        Intent intent = new Intent(ctx, MainActivity.class);
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        if (openLock) {
            intent.putExtra("qurani_action", "lock_now");
        }
        PendingIntent pi = PendingIntent.getActivity(
            ctx, notifId, intent,
            Build.VERSION.SDK_INT >= 23 ? PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT : PendingIntent.FLAG_UPDATE_CURRENT
        );
        Notification.Builder b = Build.VERSION.SDK_INT >= 26
            ? new Notification.Builder(ctx, LOCK_CHANNEL_ID)
            : new Notification.Builder(ctx);
        b.setContentTitle(title)
         .setContentText(body)
         .setSmallIcon(R.mipmap.ic_launcher)
         .setAutoCancel(true)
         .setContentIntent(pi);
        if (Build.VERSION.SDK_INT < 26) {
            b.setPriority(Notification.PRIORITY_HIGH);
        }
        try {
            nm.notify(notifId, b.build());
        } catch (SecurityException ignored) {}
    }

    public static void triggerReadingLock(Context ctx, String reason) {
        postLockNotification(
            ctx,
            "قرآني — حان وقت وردك القرآني",
            "اضغط لفتح شاشة القراءة المتسلسلة وإكمال آية اليوم.",
            ALERT_NOTIFICATION_ID,
            true
        );
        // Launch lock screen over other apps when SYSTEM_ALERT_WINDOW is granted
        if (Build.VERSION.SDK_INT < 23 || Settings.canDrawOverlays(ctx)) {
            Intent lockIntent = new Intent(ctx, MainActivity.class);
            lockIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_REORDER_TO_FRONT);
            lockIntent.putExtra("qurani_action", "lock_now");
            lockIntent.putExtra("qurani_reason", reason);
            try {
                ctx.startActivity(lockIntent);
            } catch (Exception ignored) {}
        }
    }

    public static void sendTestNotification(Context ctx) {
        postLockNotification(
            ctx,
            "قرآني — إشعار تجريبي ناجح",
            "نظام الإشعارات والقفل في الخلفية يعمل الآن على هاتفك.",
            TEST_NOTIFICATION_ID,
            false
        );
    }

    private static String getForegroundPackage(Context ctx) {
        if (Build.VERSION.SDK_INT < 21) return "";
        try {
            UsageStatsManager usm = (UsageStatsManager) ctx.getSystemService(Context.USAGE_STATS_SERVICE);
            if (usm == null) return "";
            long end = System.currentTimeMillis();
            List<UsageStats> stats = usm.queryUsageStats(UsageStatsManager.INTERVAL_DAILY, end - 60_000L, end);
            if (stats == null || stats.isEmpty()) return "";
            SortedMap<Long, UsageStats> map = new TreeMap<>();
            for (UsageStats s : stats) {
                map.put(s.getLastTimeUsed(), s);
            }
            if (!map.isEmpty()) {
                return map.get(map.lastKey()).getPackageName();
            }
        } catch (Exception ignored) {}
        return "";
    }
}
