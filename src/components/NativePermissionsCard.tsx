import React, { useState, useEffect, useCallback } from 'react';
import {
  ShieldCheck,
  Bell,
  Layers,
  Activity,
  BatteryCharging,
  Power,
  Send,
  RefreshCw,
  CheckCircle2,
  AlertTriangle
} from 'lucide-react';

interface NativePermissionStatus {
  platform: 'android' | 'ios' | 'web';
  notifications: boolean;
  overlay: boolean;
  usageStats: boolean;
  batteryUnrestricted: boolean;
  serviceRunning: boolean;
}

declare global {
  interface Window {
    QuraniAndroidPermissions?: {
      getStatus: () => string;
      requestNotifications: () => void;
      openOverlaySettings: () => void;
      openUsageStatsSettings: () => void;
      openBatterySettings: () => void;
      startLockService: () => void;
      stopLockService: () => void;
      sendTestNotification: () => void;
    };
  }
}

export const NativePermissionsCard: React.FC = () => {
  const [status, setStatus] = useState<NativePermissionStatus>({
    platform: 'web',
    notifications: false,
    overlay: false,
    usageStats: false,
    batteryUnrestricted: false,
    serviceRunning: false
  });
  const [feedback, setFeedback] = useState<string | null>(null);

  const readStatus = useCallback(() => {
    if (typeof window === 'undefined') return;
    if (window.QuraniAndroidPermissions?.getStatus) {
      try {
        const parsed = JSON.parse(window.QuraniAndroidPermissions.getStatus());
        setStatus({
          platform: 'android',
          notifications: Boolean(parsed.notifications),
          overlay: Boolean(parsed.overlay),
          usageStats: Boolean(parsed.usageStats),
          batteryUnrestricted: Boolean(parsed.batteryUnrestricted),
          serviceRunning: Boolean(parsed.serviceRunning)
        });
        return;
      } catch {
        // fallback below
      }
    }
    if (window.webkit?.messageHandlers?.quraniPermissionAction) {
      const notifGranted =
        typeof Notification !== 'undefined' && Notification.permission === 'granted';
      setStatus({
        platform: 'ios',
        notifications: notifGranted,
        overlay: false,
        usageStats: false,
        batteryUnrestricted: true,
        serviceRunning: notifGranted
      });
      return;
    }
    const notifGranted =
      typeof Notification !== 'undefined' && Notification.permission === 'granted';
    setStatus({
      platform: 'web',
      notifications: notifGranted,
      overlay: false,
      usageStats: false,
      batteryUnrestricted: false,
      serviceRunning: false
    });
  }, []);

  useEffect(() => {
    readStatus();
    const onFocus = () => readStatus();
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onFocus);
    return () => {
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onFocus);
    };
  }, [readStatus]);

  const showMsg = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 3200);
  };

  const handleRequestNotifications = async () => {
    if (window.QuraniAndroidPermissions) {
      window.QuraniAndroidPermissions.requestNotifications();
      showMsg('تم فتح طلب إذن الإشعارات في الأندرويد.');
      setTimeout(readStatus, 1000);
      return;
    }
    if (window.webkit?.messageHandlers?.quraniPermissionAction) {
      window.webkit.messageHandlers.quraniPermissionAction.postMessage({
        action: 'request_notifications'
      });
      showMsg('تم طلب إذن الإشعارات في الآيفون.');
      setTimeout(readStatus, 1000);
      return;
    }
    if (typeof Notification !== 'undefined') {
      const res = await Notification.requestPermission();
      readStatus();
      showMsg(res === 'granted' ? 'تم تفعيل إشعارات المتصفح بنجاح.' : 'لم يتم منح إذن الإشعارات.');
    } else {
      showMsg('لتفعيل أذونات النظام الكاملة، ثبّت نسخة APK / IPA المبنية من GitHub Actions.');
    }
  };

  const handleSendTestNotification = () => {
    if (window.QuraniAndroidPermissions) {
      window.QuraniAndroidPermissions.sendTestNotification();
      showMsg('تم إرسال إشعار حقيقي إلى شريط إشعارات الأندرويد.');
      return;
    }
    if (window.webkit?.messageHandlers?.quraniPermissionAction) {
      window.webkit.messageHandlers.quraniPermissionAction.postMessage({
        action: 'test_notification'
      });
      showMsg('تم إرسال إشعار تجريبي إلى مركز الإشعارات في الآيفون.');
      return;
    }
    if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
      new Notification('قرآني — رفيق الختمة', {
        body: 'تنبيه تجريبي: حان موعد قراءة وردك القرآني الآن.',
        icon: '/app-logo.png'
      });
      showMsg('تم إرسال إشعار تجريبي بنجاح.');
    } else {
      showMsg('فعّل إذن الإشعارات أولاً لتصلك التنبيهات على الجوال.');
    }
  };

  const isAndroid = status.platform === 'android';
  const isIos = status.platform === 'ios';

  return (
    <section className="rounded-3xl bg-white dark:bg-[#15201C] border border-[#D6B16B]/45 p-3.5 space-y-3 shadow-xs overflow-hidden min-w-0">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h2 className="text-xs sm:text-sm font-bold text-[#1A2421] dark:text-[#ECF2EF] leading-snug">
              أذونات الهاتف والإشعارات والقفل في الخلفية
            </h2>
            <p className="text-[10px] text-[#5A6B65] dark:text-[#9AB0A8] leading-snug">
              {isAndroid
                ? 'مربوط بنظام أندرويد — فعّل الأذونات ليقفل خارج التطبيق'
                : isIos
                ? 'مربوط بنظام آيفون — فعّل الإشعارات وربط الاختصارات'
                : 'المعاينة داخل المتصفح — الأذونات الكاملة تعمل في نسخة APK/IPA المترجمة'}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={readStatus}
          aria-label="تحديث حالة الأذونات"
          className="w-8 h-8 rounded-xl bg-[#F7F5F0] dark:bg-[#101916] border border-[#E2DEC9] dark:border-[#23332D] flex items-center justify-center shrink-0"
        >
          <RefreshCw className="w-3.5 h-3.5 text-[#5A6B65] dark:text-[#9AB0A8]" />
        </button>
      </div>

      {feedback && (
        <div className="rounded-xl bg-emerald-500/15 border border-emerald-500/35 px-3 py-2 text-[11px] font-bold text-emerald-800 dark:text-emerald-200 leading-snug">
          {feedback}
        </div>
      )}

      {/* Permission rows */}
      <div className="space-y-2">
        {/* Notifications */}
        <div className="rounded-2xl bg-[#F7F5F0] dark:bg-[#101916] border border-[#E6E2D3] dark:border-[#23332D] p-2.5 flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <Bell className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <div className="min-w-0">
              <div className="text-[11px] font-bold text-[#1A2421] dark:text-[#ECF2EF]">
                إشعارات الجوال (قبل القفل بدقيقة + التذكير)
              </div>
              <div className="text-[10px] flex items-center gap-1 text-[#5A6B65] dark:text-[#9AB0A8]">
                {status.notifications ? (
                  <>
                    <CheckCircle2 className="w-3 h-3 text-emerald-500 shrink-0" />
                    <span>مفعّل</span>
                  </>
                ) : (
                  <>
                    <AlertTriangle className="w-3 h-3 text-amber-500 shrink-0" />
                    <span>يحتاج تفعيل</span>
                  </>
                )}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={handleRequestNotifications}
            className="min-h-[32px] px-3 py-1 rounded-xl bg-[#1E4D3B] text-white text-[10px] font-bold shrink-0"
          >
            {status.notifications ? 'مفعّل' : 'تفعيل'}
          </button>
        </div>

        {/* Android-specific system lock permissions */}
        {(isAndroid || status.platform === 'web') && (
          <>
            <div className="rounded-2xl bg-[#F7F5F0] dark:bg-[#101916] border border-[#E6E2D3] dark:border-[#23332D] p-2.5 flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2 min-w-0 flex-1">
                <Layers className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                <div className="min-w-0">
                  <div className="text-[11px] font-bold text-[#1A2421] dark:text-[#ECF2EF]">
                    الظهور فوق التطبيقات (قفل الشاشة خارج التطبيق)
                  </div>
                  <div className="text-[10px] text-[#5A6B65] dark:text-[#9AB0A8]">
                    {status.overlay ? 'مفعّل — يعمل القفل فوق الجوال' : 'SYSTEM_ALERT_WINDOW'}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (window.QuraniAndroidPermissions) {
                    window.QuraniAndroidPermissions.openOverlaySettings();
                  } else {
                    showMsg('يُفتح تلقائياً بعد تثبيت APK المترجم من GitHub Actions.');
                  }
                }}
                className="min-h-[32px] px-3 py-1 rounded-xl bg-amber-500/20 border border-amber-500/40 text-amber-900 dark:text-amber-200 text-[10px] font-bold shrink-0"
              >
                فتح الإذن
              </button>
            </div>

            <div className="rounded-2xl bg-[#F7F5F0] dark:bg-[#101916] border border-[#E6E2D3] dark:border-[#23332D] p-2.5 flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2 min-w-0 flex-1">
                <Activity className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
                <div className="min-w-0">
                  <div className="text-[11px] font-bold text-[#1A2421] dark:text-[#ECF2EF]">
                    معرفة التطبيق المفتوح (UsageStats)
                  </div>
                  <div className="text-[10px] text-[#5A6B65] dark:text-[#9AB0A8]">
                    {status.usageStats ? 'مفعّل' : 'لمراقبة واتساب / يوتيوب'}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (window.QuraniAndroidPermissions) {
                    window.QuraniAndroidPermissions.openUsageStatsSettings();
                  } else {
                    showMsg('يُفتح تلقائياً بعد تثبيت APK المترجم من GitHub Actions.');
                  }
                }}
                className="min-h-[32px] px-3 py-1 rounded-xl bg-sky-500/15 border border-sky-500/35 text-sky-900 dark:text-sky-200 text-[10px] font-bold shrink-0"
              >
                فتح الإذن
              </button>
            </div>

            <div className="rounded-2xl bg-[#F7F5F0] dark:bg-[#101916] border border-[#E6E2D3] dark:border-[#23332D] p-2.5 flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2 min-w-0 flex-1">
                <BatteryCharging className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <div className="min-w-0">
                  <div className="text-[11px] font-bold text-[#1A2421] dark:text-[#ECF2EF]">
                    عدم إيقاف التطبيق في الخلفية (البطارية)
                  </div>
                  <div className="text-[10px] text-[#5A6B65] dark:text-[#9AB0A8]">
                    {status.batteryUnrestricted ? 'مستثنى من توفير البطارية' : 'لضمان استمرار العدّاد'}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (window.QuraniAndroidPermissions) {
                    window.QuraniAndroidPermissions.openBatterySettings();
                  } else {
                    showMsg('يُفتح تلقائياً بعد تثبيت APK المترجم من GitHub Actions.');
                  }
                }}
                className="min-h-[32px] px-3 py-1 rounded-xl bg-white dark:bg-[#15201C] border border-[#D8D3C4] dark:border-[#2A3D35] text-[10px] font-bold shrink-0"
              >
                ضبط
              </button>
            </div>
          </>
        )}
      </div>

      {/* Action buttons */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
        <button
          type="button"
          onClick={() => {
            if (window.QuraniAndroidPermissions) {
              if (status.serviceRunning) {
                window.QuraniAndroidPermissions.stopLockService();
                showMsg('تم إيقاف خدمة القفل في الخلفية.');
              } else {
                window.QuraniAndroidPermissions.startLockService();
                showMsg('تم تشغيل خدمة القفل في الخلفية والإشعارات.');
              }
              setTimeout(readStatus, 600);
            } else {
              handleRequestNotifications();
            }
          }}
          className="min-h-[40px] px-3 py-2 rounded-xl bg-[#1E4D3B] hover:bg-[#163B2D] text-white text-[11px] font-bold flex items-center justify-center gap-1.5 text-center leading-tight"
        >
          <Power className="w-3.5 h-3.5 shrink-0" />
          <span>
            {isAndroid
              ? status.serviceRunning
                ? 'إيقاف خدمة القفل بالخلفية'
                : 'تشغيل خدمة القفل بالخلفية'
              : 'تفعيل أذونات الإشعارات'}
          </span>
        </button>

        <button
          type="button"
          onClick={handleSendTestNotification}
          className="min-h-[40px] px-3 py-2 rounded-xl bg-amber-500/15 border border-amber-500/40 text-amber-900 dark:text-amber-200 text-[11px] font-bold flex items-center justify-center gap-1.5 text-center leading-tight"
        >
          <Send className="w-3.5 h-3.5 shrink-0" />
          <span>إرسال إشعار تجريبي للجوال</span>
        </button>
      </div>
    </section>
  );
};
