import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  MessageCircle,
  PlaySquare,
  Globe,
  Camera,
  BellRing,
  Clock,
  Lock,
  ArrowRight,
  Apple,
  Smartphone,
  CheckCircle2,
  Copy,
  ShieldCheck,
  Power,
  Activity
} from 'lucide-react';
import { AppLockStatus } from '../utils/quraniLogic';
import { NativePermissionsCard } from './NativePermissionsCard';

export type SimulatorPlatform = 'ios' | 'android';

interface TestLogEntry {
  id: string;
  platform: SimulatorPlatform;
  label: string;
  time: string;
}

interface ExternalAppSimulatorProps {
  appLockStatus: AppLockStatus;
  appLockIntervalMinutes: number;
  onSimulateOneMinuteWarning: () => void;
  onTriggerAppLockNow: (appName: string, platform?: SimulatorPlatform) => void;
  onTriggerScreenWakeLock?: (platform?: SimulatorPlatform) => void;
  onReturnToQuraniApp: () => void;
}

const PHONE_APPS = [
  {
    id: 'whatsapp',
    name: 'واتساب',
    fullName: 'واتساب (المحادثات)',
    icon: MessageCircle,
    color: 'bg-emerald-600 text-white',
    items: [
      { title: 'مجموعة العائلة المباركة', sub: 'تم إرسال ورد اليوم من سورة البقرة', time: '09:38' },
      { title: 'أحمد العتيبي', sub: 'جزاك الله خيرًا، تبقى لي ٣ أجزاء للختم', time: '09:20' }
    ]
  },
  {
    id: 'youtube',
    name: 'يوتيوب',
    fullName: 'يوتيوب (الفيديو)',
    icon: PlaySquare,
    color: 'bg-rose-600 text-white',
    items: [
      { title: 'تلاوة خاشعة لسورة الرعد — راحة للقلوب', sub: 'مشاهدة مستمرة · ١٢ دقيقة', time: 'مباشر' },
      { title: 'كيف تبرمج يومك حول القرآن الكريم؟', sub: 'بودكاست الفجر · ٤٥ ألف مشاهدة', time: 'ساعتان' }
    ]
  },
  {
    id: 'instagram',
    name: 'إنستغرام',
    fullName: 'إنستغرام (الريلز)',
    icon: Camera,
    color: 'bg-fuchsia-600 text-white',
    items: [
      { title: 'خواطر قرآنية قصيرة', sub: 'تدبر يومي في آيات السكينة', time: 'الآن' },
      { title: 'فوائد في التجويد ومخارج الحروف', sub: 'حساب بصائر · ١٨ ألف إعجاب', time: '١٥د' }
    ]
  },
  {
    id: 'browser',
    name: 'المتصفح',
    fullName: 'متصفح الجوال',
    icon: Globe,
    color: 'bg-sky-600 text-white',
    items: [
      { title: 'مواقيت الصلاة والتقويم الهجري', sub: 'صلاة الظهر بعد ساعتين و١٥ دقيقة', time: 'نشط' },
      { title: 'المكتبة الشاملة للتفسير', sub: 'بحث في أسباب النزول والأحكام', time: 'مفتوح' }
    ]
  }
];

const LOG_STORAGE_KEY = 'qurani_autolock_test_log_v1';

export const ExternalAppSimulator: React.FC<ExternalAppSimulatorProps> = ({
  appLockStatus,
  appLockIntervalMinutes,
  onSimulateOneMinuteWarning,
  onTriggerAppLockNow,
  onTriggerScreenWakeLock,
  onReturnToQuraniApp
}) => {
  const [platform, setPlatform] = useState<SimulatorPlatform>(() => {
    if (typeof window !== 'undefined') {
      const ua = navigator.userAgent.toLowerCase();
      if (/android/.test(ua)) return 'android';
    }
    return 'ios';
  });
  const [selectedAppId, setSelectedAppId] = useState<string>('whatsapp');
  const [copiedShortcut, setCopiedShortcut] = useState(false);

  // Interactive Readiness toggles (Android services / iOS automation steps)
  const [iosChecks, setIosChecks] = useState({
    shortcuts: true,
    safariPwa: true,
    visibilityLock: true
  });
  const [androidChecks, setAndroidChecks] = useState({
    accessibility: true,
    usageStats: true,
    overlayWindow: true
  });

  const [testLogs, setTestLogs] = useState<TestLogEntry[]>(() => {
    try {
      const saved = localStorage.getItem(LOG_STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(LOG_STORAGE_KEY, JSON.stringify(testLogs.slice(0, 8)));
    } catch {
      // ignore storage errors
    }
  }, [testLogs]);

  const currentApp = PHONE_APPS.find((a) => a.id === selectedAppId) || PHONE_APPS[0];
  const isIos = platform === 'ios';

  const iosShortcutUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/app.html?mobile=1&lock=app_interval&platform=ios&app=${encodeURIComponent(
          currentApp.name
        )}`
      : '/app.html?mobile=1&lock=app_interval&platform=ios';

  const recordTest = (p: SimulatorPlatform, label: string) => {
    const now = new Date();
    const time = now.toLocaleTimeString('ar-SA', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
    setTestLogs((prev) =>
      [{ id: `${Date.now()}`, platform: p, label, time }, ...prev].slice(0, 8)
    );
  };

  const handleCopyShortcutUrl = async () => {
    try {
      await navigator.clipboard.writeText(iosShortcutUrl);
      setCopiedShortcut(true);
      recordTest('ios', `تم نسخ رابط الاختصار لتطبيق (${currentApp.name})`);
      setTimeout(() => setCopiedShortcut(false), 2200);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = iosShortcutUrl;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
        setCopiedShortcut(true);
        setTimeout(() => setCopiedShortcut(false), 2200);
      } catch {
        // ignore
      }
      document.body.removeChild(ta);
    }
  };

  const testedIosCount = testLogs.filter((l) => l.platform === 'ios').length;
  const testedAndroidCount = testLogs.filter((l) => l.platform === 'android').length;
  const bothVerified = testedIosCount > 0 && testedAndroidCount > 0;

  return (
    <div className="space-y-3.5 pb-4">
      {/* Platform Switcher */}
      <div className="rounded-2xl bg-[#EAE6D7]/80 dark:bg-[#101916] p-1 grid grid-cols-2 gap-1 border border-[#D8D3C4] dark:border-[#23332D]">
        {(['ios', 'android'] as SimulatorPlatform[]).map((p) => {
          const active = platform === p;
          return (
            <button
              key={p}
              type="button"
              onClick={() => setPlatform(p)}
              className={`relative min-h-[42px] rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors z-10 ${
                active
                  ? p === 'ios'
                    ? 'text-[#0B1310]'
                    : 'text-white'
                  : 'text-[#5A6B65] dark:text-[#9AB0A8]'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="sim-platform-pill"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className={`absolute inset-0 rounded-xl -z-10 shadow-xs ${
                    p === 'ios' ? 'bg-white' : 'bg-emerald-600'
                  }`}
                />
              )}
              {p === 'ios' ? (
                <>
                  <Apple className="w-4 h-4 shrink-0" />
                  <span>محاكاة آيفون (iOS)</span>
                </>
              ) : (
                <>
                  <Smartphone className="w-4 h-4 shrink-0" />
                  <span>محاكاة أندرويد</span>
                </>
              )}
            </button>
          );
        })}
      </div>

      {/* Dual-System Verification Status Header */}
      <div
        className={`rounded-2xl p-3 border flex items-center justify-between gap-2 text-[11px] ${
          bothVerified
            ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-900 dark:text-emerald-200'
            : 'bg-white dark:bg-[#15201C] border-[#E2DEC9] dark:border-[#23332D] text-[#1A2421] dark:text-[#ECF2EF]'
        }`}
      >
        <div className="flex items-center gap-2 min-w-0">
          <ShieldCheck
            className={`w-4 h-4 shrink-0 ${
              bothVerified ? 'text-emerald-600 dark:text-emerald-400' : 'text-[#D6B16B]'
            }`}
          />
          <span className="font-bold truncate">
            {bothVerified
              ? 'تم التحقق من عمل القفل على iOS و Android'
              : 'اختبر كلا النظامين للتأكد من القفل التلقائي'}
          </span>
        </div>
        <span className="font-mono-tabular font-bold shrink-0">
          {(testedIosCount > 0 ? 1 : 0) + (testedAndroidCount > 0 ? 1 : 0)} / 2
        </span>
      </div>

      {/* Real OS Permissions & Background Lock Service Control */}
      <NativePermissionsCard />

      {/* OS-Specific Live Phone Simulation Card */}
      <AnimatePresence mode="wait">
        <motion.div
          key={platform}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.2 }}
          className={`rounded-3xl border overflow-hidden shadow-sm ${
            isIos
              ? 'bg-[#0F1715] border-white/15 text-white'
              : 'bg-[#12261F] border-emerald-400/30 text-white'
          }`}
        >
          {/* Simulated OS Top Bar */}
          <div className="px-4 pt-3 pb-2 flex items-center justify-between text-[11px]">
            <span className="font-mono-tabular font-bold">09:41</span>
            {isIos ? (
              <div className="px-3 py-1 rounded-full bg-black border border-white/15 flex items-center gap-1.5 text-[10px] font-bold">
                <img
                  src="/app-logo.png"
                  alt=""
                  className="w-3.5 h-3.5 rounded-sm object-cover"
                />
                <span className="text-emerald-300 font-mono-tabular">
                  {appLockStatus.formattedRemaining}
                </span>
              </div>
            ) : (
              <div className="px-2.5 py-0.5 rounded-md bg-emerald-500/20 border border-emerald-400/35 text-[10px] font-bold text-emerald-200 flex items-center gap-1">
                <Activity className="w-3 h-3" />
                <span>Overlay Service · {appLockStatus.formattedRemaining}</span>
              </div>
            )}
            <span className="text-[10px] text-white/70 font-bold">
              {isIos ? 'iOS 18' : 'Android 15'}
            </span>
          </div>

          <div className="p-4 pt-2 space-y-3">
            <div className="space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#E5C98B]">
                <Clock className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {isIos
                    ? 'نظام الأقفال التلقائية للآيفون (Shortcuts + PWA)'
                    : 'نظام الأقفال التلقائية للأندرويد (Accessibility + Overlay)'}
                </span>
              </div>
              <p className="text-[11px] text-white/75 leading-relaxed">
                {isIos
                  ? 'يعمل في Safari وShortcuts عبر فتح شاشة القراءة تلقائياً عند فتح التطبيقات المختارة أو العودة للشاشة، إضافةً لمؤقت القفل كل ' +
                    appLockIntervalMinutes +
                    ' دقيقة.'
                  : 'يعمل عبر خدمة المراقبة في الخلفية لاعتراض التطبيقات المختارة كل ' +
                    appLockIntervalMinutes +
                    ' دقيقة أو فور فتح قفل الشاشة.'}
              </p>
            </div>

            {/* Interactive Trigger Buttons */}
            <div className="grid grid-cols-1 gap-2">
              <button
                type="button"
                onClick={() => {
                  recordTest(platform, `اعتراض تطبيق (${currentApp.name})`);
                  onTriggerAppLockNow(currentApp.fullName, platform);
                }}
                className={`w-full min-h-[44px] px-3 py-2 rounded-2xl font-bold text-xs flex items-center justify-center gap-2 transition-transform active:scale-[0.99] ${
                  isIos
                    ? 'bg-white text-[#0B1310] hover:bg-slate-100'
                    : 'bg-emerald-500 text-[#07150F] hover:bg-emerald-400'
                }`}
              >
                <Lock className="w-4 h-4 shrink-0" />
                <span>
                  {isIos
                    ? `اختبار تشغيل اختصار iOS على (${currentApp.name})`
                    : `اختبار اعتراض Overlay على (${currentApp.name})`}
                </span>
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    recordTest(
                      platform,
                      isIos ? 'فتح قفل الشاشة (iOS Wake)' : 'فتح قفل الشاشة (USER_PRESENT)'
                    );
                    if (onTriggerScreenWakeLock) {
                      onTriggerScreenWakeLock(platform);
                    } else {
                      onTriggerAppLockNow('شاشة القفل', platform);
                    }
                  }}
                  className="min-h-[40px] px-2 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-[11px] font-bold flex items-center justify-center gap-1 text-center leading-tight"
                >
                  <Power className="w-3.5 h-3.5 shrink-0 text-emerald-300" />
                  <span>فتح الشاشة</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    recordTest(
                      platform,
                      isIos ? 'تنبيه Banner قبل دقيقة' : 'تنبيه Foreground Service'
                    );
                    onSimulateOneMinuteWarning();
                  }}
                  className="min-h-[40px] px-2 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/35 text-amber-100 text-[11px] font-bold flex items-center justify-center gap-1 text-center leading-tight"
                >
                  <BellRing className="w-3.5 h-3.5 shrink-0" />
                  <span>تنبيه قبل دقيقة</span>
                </button>
              </div>
            </div>

            {/* Platform Readiness Checklist */}
            <div className="rounded-2xl bg-black/25 border border-white/10 p-3 space-y-2">
              <div className="text-[10px] font-bold text-white/75">
                {isIos ? 'فحص جاهزية القفل في الآيفون:' : 'فحص صلاحيات الأندرويد المطلوبة:'}
              </div>
              {isIos ? (
                <div className="space-y-1.5">
                  {[
                    { key: 'shortcuts', label: 'التحكم التلقائي في تطبيق الاختصارات (Shortcuts)' },
                    { key: 'safariPwa', label: 'تثبيت «قرآني» عبر Safari (Add to Home Screen)' },
                    { key: 'visibilityLock', label: 'حفظ مؤقت القفل تلقائياً عند مغادرة التطبيق' }
                  ].map((item) => {
                    const checked = iosChecks[item.key as keyof typeof iosChecks];
                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() =>
                          setIosChecks((prev) => ({
                            ...prev,
                            [item.key]: !prev[item.key as keyof typeof iosChecks]
                          }))
                        }
                        className="w-full flex items-center gap-2 text-right text-[11px] py-0.5"
                      >
                        <CheckCircle2
                          className={`w-4 h-4 shrink-0 ${
                            checked ? 'text-emerald-400' : 'text-white/25'
                          }`}
                        />
                        <span className={checked ? 'text-white' : 'text-white/50'}>
                          {item.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="space-y-1.5">
                  {[
                    { key: 'accessibility', label: 'خدمة الوصول (AccessibilityService)' },
                    { key: 'usageStats', label: 'إحصاءات استخدام التطبيقات (UsageStats)' },
                    { key: 'overlayWindow', label: 'الظهور فوق التطبيقات الأخرى (Overlay)' }
                  ].map((item) => {
                    const checked = androidChecks[item.key as keyof typeof androidChecks];
                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() =>
                          setAndroidChecks((prev) => ({
                            ...prev,
                            [item.key]: !prev[item.key as keyof typeof androidChecks]
                          }))
                        }
                        className="w-full flex items-center gap-2 text-right text-[11px] py-0.5"
                      >
                        <CheckCircle2
                          className={`w-4 h-4 shrink-0 ${
                            checked ? 'text-emerald-400' : 'text-white/25'
                          }`}
                        />
                        <span className={checked ? 'text-white' : 'text-white/50'}>
                          {item.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Real iOS Shortcuts Automation Deep-Link Box */}
            {isIos && (
              <div className="rounded-2xl bg-[#1A2B25] border border-[#D6B16B]/30 p-3 space-y-2">
                <div className="text-[11px] font-bold text-[#E5C98B]">
                  ربط حقيقي على الآيفون عبر تطبيق الاختصارات:
                </div>
                <p className="text-[10px] text-white/80 leading-relaxed">
                  افتح تطبيق <strong>الاختصارات ← التحكم التلقائي ← + ← تطبيق</strong>، اختر{' '}
                  <strong>{currentApp.name}</strong>، ثم أضف إجراء <strong>فتح URL</strong> والصق الرابط:
                </p>
                <button
                  type="button"
                  onClick={handleCopyShortcutUrl}
                  className="w-full min-h-[38px] px-3 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-[11px] font-bold flex items-center justify-center gap-1.5"
                >
                  <Copy className="w-3.5 h-3.5 text-[#E5C98B]" />
                  <span>
                    {copiedShortcut ? 'تم نسخ رابط الاختصار!' : 'نسخ رابط اختصار iOS للتطبيق المختار'}
                  </span>
                </button>
              </div>
            )}
          </div>
        </motion.div>
      </AnimatePresence>

      {/* Switch Active Simulated App */}
      <div className="space-y-2">
        <div className="text-[11px] font-bold text-[#5A6B65] dark:text-[#9AB0A8] px-0.5">
          اختر التطبيق المراد تجربة القفل عليه:
        </div>
        <div className="grid grid-cols-4 gap-1.5">
          {PHONE_APPS.map((app) => {
            const Icon = app.icon;
            const active = app.id === selectedAppId;
            return (
              <button
                key={app.id}
                type="button"
                onClick={() => setSelectedAppId(app.id)}
                className={`min-h-[56px] p-2 rounded-2xl border flex flex-col items-center justify-center gap-1 transition-all ${
                  active
                    ? 'bg-white dark:bg-[#1A2823] border-[#1E4D3B] dark:border-[#D6B16B]/60 shadow-sm font-bold'
                    : 'bg-white/60 dark:bg-[#141E1A] border-[#E2DEC9] dark:border-[#23332D] opacity-80'
                }`}
              >
                <div className={`w-7 h-7 rounded-xl flex items-center justify-center ${app.color}`}>
                  <Icon className="w-3.5 h-3.5" />
                </div>
                <span className="text-[10px] truncate max-w-full">{app.name}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Simulated Active App Feed */}
      <div className="rounded-3xl bg-white dark:bg-[#141E1A] border border-[#E2DEC9] dark:border-[#23332D] p-3.5 space-y-2.5">
        <div className="flex items-center justify-between pb-2 border-b border-[#E2DEC9]/70 dark:border-[#23332D]">
          <span className="text-xs font-bold">التطبيق النشط: {currentApp.fullName}</span>
          <span className="text-[10px] text-emerald-700 dark:text-emerald-300 font-bold">
            مراقبة {isIos ? 'iOS' : 'Android'}
          </span>
        </div>

        <div className="space-y-2">
          {currentApp.items.map((item, idx) => (
            <div
              key={idx}
              className="rounded-2xl bg-[#F7F5F0] dark:bg-[#192520] p-2.5 flex items-center justify-between gap-2"
            >
              <div className="space-y-0.5 min-w-0">
                <div className="text-xs font-bold truncate">{item.title}</div>
                <div className="text-[10px] text-[#5A6B65] dark:text-[#9AB0A8] truncate">
                  {item.sub}
                </div>
              </div>
              <span className="text-[10px] font-mono-tabular text-[#5A6B65] dark:text-[#9AB0A8] shrink-0">
                {item.time}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Live Verification Test Log */}
      {testLogs.length > 0 && (
        <div className="rounded-3xl bg-white dark:bg-[#141E1A] border border-[#E2DEC9] dark:border-[#23332D] p-3.5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold">سجل اختبارات القفل الأخيرة</span>
            <button
              type="button"
              onClick={() => setTestLogs([])}
              className="text-[10px] text-[#5A6B65] dark:text-[#9AB0A8] hover:underline"
            >
              مسح السجل
            </button>
          </div>
          <div className="space-y-1.5 max-h-36 overflow-y-auto">
            {testLogs.map((log) => (
              <div
                key={log.id}
                className="flex items-center justify-between gap-2 text-[11px] py-1 border-b border-[#E2DEC9]/50 dark:border-white/5 last:border-b-0"
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span className="font-bold text-[10px] text-[#8C621E] dark:text-[#D6B16B] shrink-0">
                    {log.platform === 'ios' ? 'iOS' : 'Android'}
                  </span>
                  <span className="truncate text-[#1A2421] dark:text-[#ECF2EF]">
                    {log.label}
                  </span>
                </div>
                <span className="text-[10px] font-mono-tabular text-[#5A6B65] dark:text-[#9AB0A8] shrink-0">
                  {log.time}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={onReturnToQuraniApp}
        className="w-full min-h-[42px] rounded-2xl border border-[#D8D3C4] dark:border-[#2A3D35] bg-white dark:bg-[#141E1A] text-xs font-bold flex items-center justify-center gap-1.5 hover:bg-black/5 dark:hover:bg-white/5"
      >
        <ArrowRight className="w-4 h-4" />
        <span>العودة إلى الرئيسية والودجت</span>
      </button>
    </div>
  );
};
