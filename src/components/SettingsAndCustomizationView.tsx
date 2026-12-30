import React, { useState, useEffect } from 'react';
import {
  Palette,
  Clock,
  Bell,
  Sparkles,
  Plus,
  Minus,
  Sun,
  Moon,
  BookOpen,
  RotateCcw,
  Check,
  Volume2,
  Square,
  Headphones,
  CalendarClock,
  Mail,
  MessageCircle
} from 'lucide-react';
import {
  ThemeMode,
  AccentColorId,
  AnimationStyleId,
  RescheduleStrategy
} from '../utils/quraniLogic';
import { QURAN_RECITERS, SEQUENTIAL_QURAN_VERSES } from '../data/quranData';
import { quranAudioManager, AudioPlaybackState } from '../utils/quranAudio';
import { NativePermissionsCard } from './NativePermissionsCard';

interface SettingsAndCustomizationViewProps {
  appLockIntervalMinutes: number;
  lockDurationSeconds: number;
  versesPerSession: number;
  targetKhatmaDays: number;
  preLockWarningEnabled: boolean;
  screenWakeLockEnabled: boolean;
  dailyNotificationsEnabled: boolean;
  quietHoursEnabled: boolean;
  selectedReciterId: string;
  rescheduleStrategy: RescheduleStrategy;
  themeMode: ThemeMode;
  accentColor: AccentColorId;
  animationStyle: AnimationStyleId;
  quranFontSize: number;
  accentClasses: {
    bg: string;
    bgSoft: string;
    text: string;
    border: string;
    ring: string;
  };
  onChangeAppLockInterval: (minutes: number) => void;
  onChangeLockDuration: (seconds: number) => void;
  onChangeVersesPerSession: (count: number) => void;
  onChangeTargetKhatmaDays: (days: number) => void;
  onChangeReciter: (reciterId: string) => void;
  onChangeRescheduleStrategy: (strategy: RescheduleStrategy) => void;
  onTogglePreLockWarning: () => void;
  onToggleScreenWakeLock: () => void;
  onToggleDailyNotifications: () => void;
  onToggleQuietHours: () => void;
  onChangeThemeMode: (mode: ThemeMode) => void;
  onChangeAccentColor: (color: AccentColorId) => void;
  onChangeAnimationStyle: (style: AnimationStyleId) => void;
  onChangeQuranFontSize: (size: number) => void;
  onResetKhatmaToZero: () => void;
  onSendTestNotification: () => void;
}

export const SettingsAndCustomizationView: React.FC<SettingsAndCustomizationViewProps> = ({
  appLockIntervalMinutes,
  lockDurationSeconds,
  versesPerSession,
  targetKhatmaDays,
  preLockWarningEnabled,
  screenWakeLockEnabled,
  dailyNotificationsEnabled,
  quietHoursEnabled,
  selectedReciterId,
  rescheduleStrategy,
  themeMode,
  accentColor,
  animationStyle,
  quranFontSize,
  accentClasses,
  onChangeAppLockInterval,
  onChangeLockDuration,
  onChangeVersesPerSession,
  onChangeTargetKhatmaDays,
  onChangeReciter,
  onChangeRescheduleStrategy,
  onTogglePreLockWarning,
  onToggleScreenWakeLock,
  onToggleDailyNotifications,
  onToggleQuietHours,
  onChangeThemeMode,
  onChangeAccentColor,
  onChangeAnimationStyle,
  onChangeQuranFontSize,
  onResetKhatmaToZero,
  onSendTestNotification
}) => {
  const [audioState, setAudioState] = useState<AudioPlaybackState>({
    playingVerseId: null,
    reciterId: selectedReciterId,
    isLoading: false,
    error: null
  });

  useEffect(() => {
    return quranAudioManager.subscribe(setAudioState);
  }, []);

  const ACCENT_OPTIONS: { id: AccentColorId; label: string; swatchClass: string }[] = [
    { id: 'emerald', label: 'زمردي', swatchClass: 'bg-[#1E4D3B]' },
    { id: 'gold', label: 'ذهبي', swatchClass: 'bg-[#B5832E]' },
    { id: 'teal', label: 'فيروزي', swatchClass: 'bg-[#19545E]' },
    { id: 'olive', label: 'زيتوني', swatchClass: 'bg-[#3E522B]' }
  ];

  const ANIMATION_OPTIONS: { id: AnimationStyleId; label: string }[] = [
    { id: 'smooth', label: 'انسيابي مريح' },
    { id: 'breathing', label: 'نبض خاشع' },
    { id: 'minimal', label: 'ثابت مباشر' }
  ];

  return (
    <div className="space-y-4">
      {/* 1. QURAN RECITER SELECTION & VOICE PREVIEW */}
      <section className="rounded-3xl bg-white dark:bg-[#15201C] border border-[#E2DEC9] dark:border-[#23332D] p-4 space-y-3.5 shadow-xs">
        <div className="flex items-center gap-2">
          <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${accentClasses.bgSoft} ${accentClasses.text}`}>
            <Headphones className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-[#1A2421] dark:text-[#ECF2EF]">
              اختيار القارئ المعتمد للتلاوة الصوتية
            </h2>
            <p className="text-[11px] text-[#5A6B65] dark:text-[#9AB0A8]">
              اختر صوت القارئ المفضل لديك عند الضغط على «استماع»
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {QURAN_RECITERS.map((reciter) => {
            const active = reciter.id === selectedReciterId;
            const isPlayingThisReciter =
              audioState.playingVerseId !== null && audioState.reciterId === reciter.id;

            return (
              <div
                key={reciter.id}
                className={`p-2.5 rounded-2xl border flex flex-col justify-between gap-2 transition-all ${
                  active
                    ? `${accentClasses.bgSoft} ${accentClasses.border}`
                    : 'bg-[#F7F5F0] dark:bg-[#101916] border-[#E6E2D3] dark:border-[#23332D]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onChangeReciter(reciter.id)}
                  className="text-right space-y-0.5"
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-bold text-[#1A2421] dark:text-[#ECF2EF] whitespace-nowrap">
                      {reciter.name}
                    </span>
                    {active && <Check className={`w-3.5 h-3.5 shrink-0 ${accentClasses.text}`} />}
                  </div>
                  <div className="text-[10px] text-[#5A6B65] dark:text-[#9AB0A8]">
                    {reciter.style}
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onChangeReciter(reciter.id);
                    quranAudioManager.togglePlayVerse(SEQUENTIAL_QURAN_VERSES[0], reciter.id);
                  }}
                  className={`min-h-[30px] px-2 py-1 rounded-xl text-[10px] font-bold flex items-center justify-center gap-1 transition-colors ${
                    isPlayingThisReciter
                      ? `${accentClasses.bg} text-white`
                      : 'bg-white dark:bg-[#15201C] border border-[#D8D3C4] dark:border-[#2A3D35] text-[#1A2421] dark:text-[#ECF2EF]'
                  }`}
                >
                  {isPlayingThisReciter ? (
                    <>
                      <Square className="w-2.5 h-2.5 fill-current" />
                      <span>إيقاف التجربة</span>
                    </>
                  ) : (
                    <>
                      <Volume2 className="w-3 h-3" />
                      <span>تجربة الصوت</span>
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* 2. APP LOCK INTERVAL & READING GATE TIMERS */}
      <section className="rounded-3xl bg-white dark:bg-[#15201C] border border-[#E2DEC9] dark:border-[#23332D] p-4 space-y-4 shadow-xs">
        <div className="flex items-center gap-2">
          <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${accentClasses.bgSoft} ${accentClasses.text}`}>
            <Clock className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-[#1A2421] dark:text-[#ECF2EF]">
              إعدادات زمن ظهور الآيات وقفل القراءة
            </h2>
            <p className="text-[11px] text-[#5A6B65] dark:text-[#9AB0A8]">
              زيادة أو تقليل الوقت بين ظهور الآيات أثناء استخدام الجوال
            </p>
          </div>
        </div>

        {/* Setting 1: Increase/Decrease Time Between Verse Appearances During App Usage */}
        <div className="rounded-2xl bg-[#F7F5F0] dark:bg-[#101916] border border-[#E6E2D3] dark:border-[#23332D] p-3.5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-xs font-bold text-[#1A2421] dark:text-[#ECF2EF]">
                الفاصل الزمني لقفل التطبيقات أثناء الاستخدام
              </h3>
              <p className="text-[11px] text-[#5A6B65] dark:text-[#9AB0A8]">
                الافتراضي 15 دقيقة مع تنبيه قبل القفل بدقيقة
              </p>
            </div>

            <div className="flex items-center gap-1.5 bg-white dark:bg-[#15201C] border border-[#D8D3C4] dark:border-[#2A3D35] rounded-xl p-1 shrink-0">
              <button
                type="button"
                onClick={() => onChangeAppLockInterval(Math.max(1, appLockIntervalMinutes - 1))}
                aria-label="تقليل الفاصل الزمني دقيقة"
                className="w-8 h-8 rounded-lg flex items-center justify-center"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span className="min-w-[48px] text-center font-mono-tabular font-bold text-xs">
                {appLockIntervalMinutes} د
              </span>
              <button
                type="button"
                onClick={() => onChangeAppLockInterval(Math.min(120, appLockIntervalMinutes + 1))}
                aria-label="زيادة الفاصل الزمني دقيقة"
                className="w-8 h-8 rounded-lg flex items-center justify-center"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-5 gap-1.5">
            {[5, 10, 15, 20, 30].map((mins) => {
              const active = appLockIntervalMinutes === mins;
              return (
                <button
                  key={mins}
                  type="button"
                  onClick={() => onChangeAppLockInterval(mins)}
                  className={`min-h-[34px] rounded-xl text-[11px] font-bold border transition-colors whitespace-nowrap ${
                    active
                      ? `${accentClasses.bg} text-white border-transparent`
                      : 'bg-white dark:bg-[#15201C] border-[#D8D3C4] dark:border-[#2A3D35]'
                  }`}
                >
                  {mins} د
                </button>
              );
            })}
          </div>
        </div>

        {/* Setting 2: Mandatory Reading Lock Countdown (15s or 30s or custom +/-) */}
        <div className="rounded-2xl bg-[#F7F5F0] dark:bg-[#101916] border border-[#E6E2D3] dark:border-[#23332D] p-3.5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-xs font-bold text-[#1A2421] dark:text-[#ECF2EF]">
                مدة قفل القراءة الإلزامي (15 أو 30 ثانية)
              </h3>
              <p className="text-[11px] text-[#5A6B65] dark:text-[#9AB0A8]">
                الزمن اللازم لقراءة الآيات قبل السماح بتجاوز القفل
              </p>
            </div>

            <div className="flex items-center gap-1.5 bg-white dark:bg-[#15201C] border border-[#D8D3C4] dark:border-[#2A3D35] rounded-xl p-1 shrink-0">
              <button
                type="button"
                onClick={() => onChangeLockDuration(Math.max(5, lockDurationSeconds - 5))}
                aria-label="تقليل مدة القراءة 5 ثوان"
                className="w-8 h-8 rounded-lg flex items-center justify-center"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span className="min-w-[48px] text-center font-mono-tabular font-bold text-xs">
                {lockDurationSeconds} ث
              </span>
              <button
                type="button"
                onClick={() => onChangeLockDuration(Math.min(90, lockDurationSeconds + 5))}
                aria-label="زيادة مدة القراءة 5 ثوان"
                className="w-8 h-8 rounded-lg flex items-center justify-center"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {[15, 30].map((secs) => {
              const active = lockDurationSeconds === secs;
              return (
                <button
                  key={secs}
                  type="button"
                  onClick={() => onChangeLockDuration(secs)}
                  className={`min-h-[38px] rounded-xl text-xs font-bold border transition-colors ${
                    active
                      ? `${accentClasses.bg} text-white border-transparent`
                      : 'bg-white dark:bg-[#15201C] border-[#D8D3C4] dark:border-[#2A3D35]'
                  }`}
                >
                  {secs} ثانية (قفل القراءة)
                </button>
              );
            })}
          </div>
        </div>

        {/* Setting 3: Verses per Session & Target Khatma Plan */}
        <div className="grid grid-cols-2 gap-2.5">
          <div className="rounded-2xl bg-[#F7F5F0] dark:bg-[#101916] border border-[#E6E2D3] dark:border-[#23332D] p-3 space-y-2">
            <h3 className="text-xs font-bold text-[#1A2421] dark:text-[#ECF2EF]">
              عدد الآيات في القفلة
            </h3>
            <div className="grid grid-cols-3 gap-1">
              {[1, 2, 3].map((cnt) => (
                <button
                  key={cnt}
                  type="button"
                  onClick={() => onChangeVersesPerSession(cnt)}
                  className={`min-h-[34px] rounded-xl text-[11px] font-bold border ${
                    versesPerSession === cnt
                      ? `${accentClasses.bg} text-white border-transparent`
                      : 'bg-white dark:bg-[#15201C] border-[#D8D3C4] dark:border-[#2A3D35]'
                  }`}
                >
                  {cnt} آية
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl bg-[#F7F5F0] dark:bg-[#101916] border border-[#E6E2D3] dark:border-[#23332D] p-3 space-y-2">
            <h3 className="text-xs font-bold text-[#1A2421] dark:text-[#ECF2EF]">
              هدف الختمة (أقل شيء أسبوع)
            </h3>
            <div className="grid grid-cols-3 gap-1">
              {[7, 14, 30].map((days) => (
                <button
                  key={days}
                  type="button"
                  onClick={() => onChangeTargetKhatmaDays(days)}
                  className={`min-h-[34px] rounded-xl text-[11px] font-bold border ${
                    targetKhatmaDays === days
                      ? `${accentClasses.bg} text-white border-transparent`
                      : 'bg-white dark:bg-[#15201C] border-[#D8D3C4] dark:border-[#2A3D35]'
                  }`}
                >
                  {days === 7 ? 'أسبوع' : `${days}ي`}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 3. AUTOMATED SKIP RESCHEDULING STRATEGY */}
      <section className="rounded-3xl bg-white dark:bg-[#15201C] border border-[#E2DEC9] dark:border-[#23332D] p-4 space-y-3 shadow-xs">
        <div className="flex items-center gap-2">
          <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${accentClasses.bgSoft} ${accentClasses.text}`}>
            <CalendarClock className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-[#1A2421] dark:text-[#ECF2EF]">
              نظام إعادة جدولة الآيات المتخطاة
            </h2>
            <p className="text-[11px] text-[#5A6B65] dark:text-[#9AB0A8]">
              توزيع الآيات المؤجلة للحفاظ على التوازن وضبط وقت التختيم
            </p>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {(
            [
              { id: 'auto_balance', label: 'توازن ذكي تلقائي' },
              { id: 'same_day', label: 'في نفس اليوم' },
              { id: 'next_days', label: 'الأيام التالية' }
            ] as const
          ).map((item) => {
            const active = rescheduleStrategy === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onChangeRescheduleStrategy(item.id)}
                className={`min-h-[40px] px-1.5 py-1.5 rounded-xl border text-[11px] font-bold transition-colors text-center leading-tight ${
                  active
                    ? `${accentClasses.bg} text-white border-transparent`
                    : 'bg-[#F7F5F0] dark:bg-[#101916] border-[#D8D3C4] dark:border-[#2A3D35] text-[#1A2421] dark:text-[#ECF2EF]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* 4. INTERFACE CUSTOMIZATION (Themes, Primary Colors, Smooth Animations, Font Size) */}
      <section className="rounded-3xl bg-white dark:bg-[#15201C] border border-[#E2DEC9] dark:border-[#23332D] p-4 space-y-4 shadow-xs">
        <div className="flex items-center gap-2">
          <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${accentClasses.bgSoft} ${accentClasses.text}`}>
            <Palette className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-[#1A2421] dark:text-[#ECF2EF]">
              تخصيص الثيم والألوان والأنيميشن المريح
            </h2>
            <p className="text-[11px] text-[#5A6B65] dark:text-[#9AB0A8]">
              تصميم هادئ ومريح للعين يناسب القراءة اليومية
            </p>
          </div>
        </div>

        {/* Theme Mode Selection */}
        <div className="space-y-1.5">
          <h3 className="text-xs font-bold text-[#1A2421] dark:text-[#ECF2EF]">ثيم الواجهة</h3>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { id: 'light', label: 'فاتح', icon: Sun },
                { id: 'sepia', label: 'ورقي دافئ', icon: BookOpen },
                { id: 'dark', label: 'داكن', icon: Moon }
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              const active = themeMode === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onChangeThemeMode(item.id)}
                  className={`min-h-[42px] p-2.5 rounded-2xl border flex items-center justify-center gap-1.5 text-xs font-bold ${
                    active
                      ? `${accentClasses.bgSoft} ${accentClasses.border} ${accentClasses.text}`
                      : 'bg-[#F7F5F0] dark:bg-[#101916] border-[#E6E2D3] dark:border-[#23332D]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Primary Accent Color Selection */}
        <div className="space-y-1.5">
          <h3 className="text-xs font-bold text-[#1A2421] dark:text-[#ECF2EF]">
            اللون الأساسي للتطبيق
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {ACCENT_OPTIONS.map((item) => {
              const active = accentColor === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onChangeAccentColor(item.id)}
                  className={`min-h-[40px] p-2 rounded-2xl border flex items-center justify-center gap-1.5 text-xs font-bold ${
                    active
                      ? `${accentClasses.bgSoft} ${accentClasses.border}`
                      : 'bg-[#F7F5F0] dark:bg-[#101916] border-[#E6E2D3] dark:border-[#23332D]'
                  }`}
                >
                  <span className={`w-3.5 h-3.5 rounded-full shrink-0 ${item.swatchClass}`} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Animation Style Selection */}
        <div className="space-y-1.5">
          <h3 className="text-xs font-bold text-[#1A2421] dark:text-[#ECF2EF]">
            نمط الرسوم المتحركة (Animation)
          </h3>
          <div className="grid grid-cols-3 gap-2">
            {ANIMATION_OPTIONS.map((anim) => {
              const active = animationStyle === anim.id;
              return (
                <button
                  key={anim.id}
                  type="button"
                  onClick={() => onChangeAnimationStyle(anim.id)}
                  className={`min-h-[40px] p-1.5 rounded-2xl border text-[11px] font-bold flex items-center justify-center gap-1 text-center leading-tight ${
                    active
                      ? `${accentClasses.bgSoft} ${accentClasses.border} ${accentClasses.text}`
                      : 'bg-[#F7F5F0] dark:bg-[#101916] border-[#E6E2D3] dark:border-[#23332D]'
                  }`}
                >
                  <Sparkles className="w-3 h-3 shrink-0" />
                  <span>{anim.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Quran Font Size */}
        <div className="rounded-2xl bg-[#F7F5F0] dark:bg-[#101916] border border-[#E6E2D3] dark:border-[#23332D] p-3 flex items-center justify-between">
          <span className="text-xs font-bold">حجم خط المصحف</span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onChangeQuranFontSize(Math.max(18, quranFontSize - 2))}
              className="w-8 h-8 rounded-lg bg-white dark:bg-[#15201C] border border-[#D8D3C4] dark:border-[#2A3D35] flex items-center justify-center"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <span className="w-10 text-center font-mono-tabular font-bold text-xs">
              {quranFontSize}
            </span>
            <button
              type="button"
              onClick={() => onChangeQuranFontSize(Math.min(34, quranFontSize + 2))}
              className="w-8 h-8 rounded-lg bg-white dark:bg-[#15201C] border border-[#D8D3C4] dark:border-[#2A3D35] flex items-center justify-center"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* 5. REAL OS PERMISSIONS & BACKGROUND LOCK SERVICE */}
      <NativePermissionsCard />

      {/* 6. NOTIFICATIONS & REMINDERS */}
      <section className="rounded-3xl bg-white dark:bg-[#15201C] border border-[#E2DEC9] dark:border-[#23332D] p-4 space-y-3 shadow-xs">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${accentClasses.bgSoft} ${accentClasses.text}`}>
              <Bell className="w-4 h-4" />
            </div>
            <h2 className="text-sm font-bold text-[#1A2421] dark:text-[#ECF2EF]">
              الإشعارات والتنبيه قبل القفل بدقيقة
            </h2>
          </div>

          <button
            type="button"
            onClick={onSendTestNotification}
            className="min-h-[34px] px-2.5 py-1 rounded-xl border border-[#D8D3C4] dark:border-[#2A3D35] text-[11px] font-bold"
          >
            تجربة إشعار
          </button>
        </div>

        <div className="space-y-2">
          {[
            {
              title: 'تنبيه قبل قفل التطبيقات بدقيقة (60 ثانية)',
              enabled: preLockWarningEnabled,
              onToggle: onTogglePreLockWarning
            },
            {
              title: 'قفل شاشة الجوال بالآيات عند التشغيل',
              enabled: screenWakeLockEnabled,
              onToggle: onToggleScreenWakeLock
            },
            {
              title: 'الإشعارات التذكيرية اليومية للورد القرآني',
              enabled: dailyNotificationsEnabled,
              onToggle: onToggleDailyNotifications
            },
            {
              title: 'ساعات الهدوء أثناء النوم والاجتماعات',
              enabled: quietHoursEnabled,
              onToggle: onToggleQuietHours
            }
          ].map((item) => (
            <div
              key={item.title}
              className="rounded-2xl bg-[#F7F5F0] dark:bg-[#101916] border border-[#E6E2D3] dark:border-[#23332D] p-3 flex items-center justify-between gap-2"
            >
              <span className="text-xs font-bold text-[#1A2421] dark:text-[#ECF2EF]">
                {item.title}
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={item.enabled}
                onClick={item.onToggle}
                className={`w-11 h-6 rounded-full transition-colors p-0.5 flex items-center shrink-0 ${
                  item.enabled ? accentClasses.bg : 'bg-[#C8C3B4] dark:bg-[#2A3D35]'
                }`}
              >
                <span
                  className={`w-5 h-5 rounded-full bg-white shadow-xs transition-transform ${
                    item.enabled ? '-translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={onResetKhatmaToZero}
          className="w-full min-h-[40px] rounded-xl bg-red-500/10 border border-red-500/30 text-red-700 dark:text-red-300 text-xs font-bold flex items-center justify-center gap-1.5"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>تصفير عداد الختمة وسجل التخطي للبدء من الصفر (0 آية)</span>
        </button>
      </section>

      {/* 6. DEVELOPER MARK & COPYRIGHT */}
      <section className="rounded-3xl bg-white dark:bg-[#15201C] border border-[#E2DEC9] dark:border-[#23332D] p-4 space-y-3 shadow-xs">
        <div className="flex items-center gap-3">
          <img
            src="/app-logo.png"
            alt="شعار تطبيق قرآني"
            className="w-11 h-11 rounded-2xl object-cover border border-[#D6B16B]/45 shrink-0 shadow-xs"
          />
          <div className="min-w-0">
            <h2 className="text-sm font-bold text-[#1A2421] dark:text-[#ECF2EF]">
              تطبيق قرآني — الإصدار 1.0.0
            </h2>
            <p className="text-[11px] text-[#5A6B65] dark:text-[#9AB0A8]">
              تطوير وتصميم:{' '}
              <span dir="ltr" className="font-mono-tabular font-bold text-[#8C621E] dark:text-[#D6B16B]">
                @Ademgames29
              </span>
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-2">
          <a
            href="https://wa.me/213796163704"
            target="_blank"
            rel="noopener noreferrer"
            className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/35 text-emerald-800 dark:text-emerald-300 text-xs font-bold flex items-center justify-center gap-2 hover:bg-emerald-500/20 transition-colors"
          >
            <MessageCircle className="w-3.5 h-3.5 shrink-0" />
            <span>واتساب:</span>
            <span dir="ltr" className="font-mono-tabular">
              0796163704
            </span>
          </a>

          <a
            href="mailto:wahabdjaoud@gmail.com"
            className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-[#F7F5F0] dark:bg-[#101916] border border-[#E6E2D3] dark:border-[#23332D] text-[#1A2421] dark:text-[#ECF2EF] text-xs font-medium flex items-center justify-center gap-2 hover:border-[#D6B16B]/50 transition-colors"
          >
            <Mail className="w-3.5 h-3.5 text-[#8C621E] dark:text-[#D6B16B] shrink-0" />
            <span dir="ltr" className="font-mono-tabular">
              wahabdjaoud@gmail.com
            </span>
          </a>
        </div>

        <p className="text-[10px] text-center text-[#5A6B65] dark:text-[#9AB0A8]">
          © 2026 Ademgames29 — جميع الحقوق محفوظة لتطبيق «قرآني».
        </p>
      </section>
    </div>
  );
};
