import React, { useState, useEffect } from 'react';
import {
  BookOpen,
  Clock,
  CheckCircle2,
  Bookmark,
  BookmarkCheck,
  BellRing,
  Smartphone,
  ShieldAlert,
  TrendingUp,
  RotateCcw,
  Plus,
  Minus,
  Layers,
  Volume2,
  Square,
  Headphones,
  CalendarClock,
  RefreshCw
} from 'lucide-react';
import {
  QuranVerse,
  TafsirSources,
  AUTHENTIC_TAFSIR_SOURCES,
  QURAN_RECITERS
} from '../data/quranData';
import {
  KhatmaStats,
  AppLockStatus,
  DailyProgressPoint,
  AnimationStyleId,
  RescheduleStrategy
} from '../utils/quraniLogic';
import { quranAudioManager, AudioPlaybackState } from '../utils/quranAudio';

interface KhatmaTrackerDashboardProps {
  khatmaStats: KhatmaStats;
  appLockStatus: AppLockStatus;
  appLockIntervalMinutes: number;
  lockDurationSeconds: number;
  isAppTimerPaused: boolean;
  currentBatchVerses: QuranVerse[];
  dailyProgressHistory: DailyProgressPoint[];
  savedVerseIds: number[];
  preferredSource: keyof TafsirSources;
  selectedReciterId: string;
  rescheduleStrategy: RescheduleStrategy;
  quranFontSize: number;
  animationStyle: AnimationStyleId;
  accentClasses: {
    bg: string;
    bgSoft: string;
    text: string;
    border: string;
    ring: string;
    stroke: string;
  };
  onTriggerScreenWakeLock: () => void;
  onSimulateOneMinuteWarning: () => void;
  onTriggerAppIntervalLockNow: () => void;
  onOpenExternalAppSimulator: () => void;
  onTogglePauseAppTimer: () => void;
  onQuickReadSingleVerse: (verse: QuranVerse) => void;
  onToggleSaveVerse: (verseId: number, note?: string) => void;
  onInspectVerseInTafsir: (verse: QuranVerse) => void;
  onAdjustAppLockInterval: (newMinutes: number) => void;
  onResetProgressToZero: () => void;
  onChangeReciter: (reciterId: string) => void;
  onChangeRescheduleStrategy: (strategy: RescheduleStrategy) => void;
  onSimulateSkipAndReschedule: () => void;
  onCompensateSkippedVersesNow: () => void;
}

export const KhatmaTrackerDashboard: React.FC<KhatmaTrackerDashboardProps> = ({
  khatmaStats,
  appLockStatus,
  appLockIntervalMinutes,
  lockDurationSeconds,
  currentBatchVerses,
  dailyProgressHistory,
  savedVerseIds,
  preferredSource,
  selectedReciterId,
  rescheduleStrategy,
  quranFontSize,
  animationStyle,
  accentClasses,
  onTriggerScreenWakeLock,
  onSimulateOneMinuteWarning,
  onTriggerAppIntervalLockNow,
  onOpenExternalAppSimulator,
  onQuickReadSingleVerse,
  onToggleSaveVerse,
  onInspectVerseInTafsir,
  onAdjustAppLockInterval,
  onResetProgressToZero,
  onChangeReciter,
  onChangeRescheduleStrategy,
  onSimulateSkipAndReschedule,
  onCompensateSkippedVersesNow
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

  const primaryVerse = currentBatchVerses[0];
  const isPrimarySaved = primaryVerse ? savedVerseIds.includes(primaryVerse.id) : false;
  const activeSourceMeta =
    AUTHENTIC_TAFSIR_SOURCES.find((s) => s.id === preferredSource) ||
    AUTHENTIC_TAFSIR_SOURCES[0];
  const currentReciter =
    QURAN_RECITERS.find((r) => r.id === selectedReciterId) || QURAN_RECITERS[0];

  // Progress Ring geometry
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const visualPercent =
    khatmaStats.readVersesCount === 0
      ? 0
      : Math.max(4, Math.min(100, khatmaStats.completionPercentage));
  const strokeDashoffset = circumference - (visualPercent / 100) * circumference;

  const maxDailyVerses = Math.max(
    10,
    ...dailyProgressHistory.map((d) => d.versesRead)
  );

  const plan = khatmaStats.reschedulePlan;
  const isPlayingPrimary = primaryVerse && audioState.playingVerseId === primaryVerse.id;

  return (
    <div className="space-y-3.5 pb-4">
      {/* 1. MOBILE KHATMA TRACKER HERO CARD (Starts from 0) */}
      <section className="rounded-3xl bg-white dark:bg-[#15201C] border border-[#E2DEC9] dark:border-[#23332D] p-4 shadow-xs space-y-3.5">
        <div className="flex items-start justify-between gap-2 flex-wrap">
          <div className="min-w-0 flex-1">
            <p className={`text-[11px] font-bold ${accentClasses.text}`}>
              تتبع الختمة الذكي · الخطة: {khatmaStats.targetKhatmaDays} أيام
            </p>
            <h1 className="text-base font-bold text-[#1A2421] dark:text-[#ECF2EF] leading-snug">
              تقدمك في ختم القرآن الكريم
            </h1>
          </div>

          {khatmaStats.readVersesCount > 0 && (
            <button
              type="button"
              onClick={onResetProgressToZero}
              className="min-h-[34px] px-2.5 py-1 rounded-xl border border-[#D8D3C4] dark:border-[#2A3D35] text-[11px] font-semibold text-[#5A6B65] dark:text-[#9AB0A8] flex items-center gap-1 shrink-0"
            >
              <RotateCcw className="w-3 h-3 shrink-0" />
              <span>تصفير (0)</span>
            </button>
          )}
        </div>

        {/* Ring + 4 Core Metrics Grid */}
        <div className="flex items-center gap-3.5 pt-1">
          <div className="relative w-24 h-24 flex items-center justify-center shrink-0">
            <svg className="w-full h-full -rotate-90" viewBox="0 0 104 104">
              <circle
                cx="52"
                cy="52"
                r={radius}
                fill="none"
                stroke="currentColor"
                strokeWidth="8"
                className="text-[#EAE6D7] dark:text-[#22322C]"
              />
              <circle
                cx="52"
                cy="52"
                r={radius}
                fill="none"
                stroke={accentClasses.stroke}
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                className="transition-all duration-700 ease-out"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-sm font-bold font-mono-tabular text-[#1A2421] dark:text-[#ECF2EF]">
                {khatmaStats.completionPercentage.toFixed(2)}%
              </span>
              <span className="text-[10px] text-[#5A6B65] dark:text-[#9AB0A8]">
                الإنجاز
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 flex-1">
            <div className="rounded-2xl bg-[#F7F5F0] dark:bg-[#101916] border border-[#E6E2D3] dark:border-[#23332D] p-2.5">
              <div className="text-[10px] text-[#5A6B65] dark:text-[#9AB0A8]">الآيات المقروءة</div>
              <div className="text-base font-bold font-mono-tabular text-[#1A2421] dark:text-[#ECF2EF]">
                {khatmaStats.readVersesCount}
              </div>
            </div>

            <div className="rounded-2xl bg-[#F7F5F0] dark:bg-[#101916] border border-[#E6E2D3] dark:border-[#23332D] p-2.5">
              <div className="text-[10px] text-[#5A6B65] dark:text-[#9AB0A8]">المتبقية للختم</div>
              <div className="text-base font-bold font-mono-tabular text-[#1A2421] dark:text-[#ECF2EF]">
                {khatmaStats.remainingVerses}
              </div>
            </div>

            <div className="rounded-2xl bg-[#F7F5F0] dark:bg-[#101916] border border-[#E6E2D3] dark:border-[#23332D] p-2.5">
              <div className="text-[10px] text-[#5A6B65] dark:text-[#9AB0A8]">الوقت المقدر</div>
              <div className="text-xs font-bold font-mono-tabular text-[#1A2421] dark:text-[#ECF2EF]">
                {khatmaStats.readVersesCount === 0
                  ? `${khatmaStats.targetKhatmaDays} أيام (مخطط)`
                  : `${khatmaStats.estimatedDaysToFinish} يوم`}
              </div>
            </div>

            <div className="rounded-2xl bg-[#F7F5F0] dark:bg-[#101916] border border-[#E6E2D3] dark:border-[#23332D] p-2.5">
              <div className="text-[10px] text-[#5A6B65] dark:text-[#9AB0A8]">توزيع القفل</div>
              <div className="text-xs font-bold font-mono-tabular text-[#1A2421] dark:text-[#ECF2EF]">
                {khatmaStats.recommendedVersesPerLock} آية / قفلة
              </div>
            </div>
          </div>
        </div>

        {/* Action Buttons to Trigger Phone Screen Lock or Read 1 Verse */}
        <div className="space-y-2 pt-1">
          <button
            type="button"
            onClick={onTriggerScreenWakeLock}
            className={`w-full min-h-[44px] px-3 py-2.5 rounded-2xl text-white font-bold text-xs flex items-center justify-center gap-2 shadow-xs transition-transform active:scale-[0.99] text-center leading-snug ${accentClasses.bg}`}
          >
            <Smartphone className="w-4 h-4 shrink-0" />
            <span>
              قفل وفتح شاشة الجوال ({currentBatchVerses.length} آية · {lockDurationSeconds}ث)
            </span>
          </button>

          {primaryVerse && (
            <button
              type="button"
              onClick={() => onQuickReadSingleVerse(primaryVerse)}
              className="w-full min-h-[42px] px-3 py-2 rounded-2xl border border-[#D8D3C4] dark:border-[#2A3D35] bg-[#F7F5F0] dark:bg-[#101916] text-xs font-bold text-[#1A2421] dark:text-[#ECF2EF] flex items-center justify-center gap-1.5 text-center leading-snug"
            >
              <CheckCircle2 className={`w-4 h-4 shrink-0 ${accentClasses.text}`} />
              <span>إتمام قراءة آية الآن (+1 للختمة)</span>
            </button>
          )}
        </div>
      </section>

      {/* 2. AUTOMATED SKIP TRACKING & SMART RESCHEDULING ENGINE CARD */}
      <section className="rounded-3xl bg-white dark:bg-[#15201C] border border-[#E2DEC9] dark:border-[#23332D] p-4 shadow-xs space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${accentClasses.bgSoft} ${accentClasses.text}`}>
              <CalendarClock className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-[#1A2421] dark:text-[#ECF2EF]">
                التتبع الآلي للتخطي وإعادة الجدولة
              </h2>
              <p className="text-[11px] text-[#5A6B65] dark:text-[#9AB0A8]">
                يعيد جدولة الآيات المتخطاة في نفس اليوم أو الأيام التالية لحفظ التوازن
              </p>
            </div>
          </div>
        </div>

        {/* Skip Counter + Same-Day vs Next-Days Compensation Metrics */}
        <div className="grid grid-cols-3 gap-2">
          <div className="rounded-2xl bg-[#F7F5F0] dark:bg-[#101916] border border-[#E6E2D3] dark:border-[#23332D] p-2.5 text-center">
            <div className="text-[10px] text-[#5A6B65] dark:text-[#9AB0A8]">مرات التخطي</div>
            <div className="text-base font-bold font-mono-tabular text-amber-600 dark:text-amber-400">
              {plan.skippedSessionsCount}
            </div>
            <div className="text-[9px] text-[#5A6B65] dark:text-[#9AB0A8]">
              ({plan.postponedVersesDebt} آية مؤجلة)
            </div>
          </div>

          <div className="rounded-2xl bg-[#F7F5F0] dark:bg-[#101916] border border-[#E6E2D3] dark:border-[#23332D] p-2.5 text-center">
            <div className="text-[10px] text-[#5A6B65] dark:text-[#9AB0A8]">تعويض نفس اليوم</div>
            <div className={`text-base font-bold font-mono-tabular ${accentClasses.text}`}>
              +{plan.sameDayExtraVerses} آية
            </div>
            <div className="text-[9px] text-[#5A6B65] dark:text-[#9AB0A8]">
              (+{plan.sameDayExtraPerLock} لكل قفلة)
            </div>
          </div>

          <div className="rounded-2xl bg-[#F7F5F0] dark:bg-[#101916] border border-[#E6E2D3] dark:border-[#23332D] p-2.5 text-center">
            <div className="text-[10px] text-[#5A6B65] dark:text-[#9AB0A8]">تعويض الأيام التالية</div>
            <div className="text-base font-bold font-mono-tabular text-[#1A2421] dark:text-[#ECF2EF]">
              +{plan.nextDaysExtraTotal} آية
            </div>
            <div className="text-[9px] text-[#5A6B65] dark:text-[#9AB0A8]">
              (+{plan.nextDaysExtraPerDay} آية/يوم)
            </div>
          </div>
        </div>

        {/* Rescheduling Strategy Selector */}
        <div className="space-y-1.5">
          <div className="text-[11px] font-bold text-[#5A6B65] dark:text-[#9AB0A8]">
            طريقة إعادة الجدولة الآلية لحفظ وقت الختم:
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {(
              [
                { id: 'auto_balance', label: 'توازن ذكي' },
                { id: 'same_day', label: 'في نفس اليوم' },
                { id: 'next_days', label: 'الأيام التالية' }
              ] as const
            ).map((opt) => {
              const active = rescheduleStrategy === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChangeRescheduleStrategy(opt.id)}
                  className={`min-h-[36px] px-1.5 py-1.5 rounded-xl border text-[11px] font-bold transition-colors text-center leading-tight ${
                    active
                      ? `${accentClasses.bg} text-white border-transparent`
                      : 'bg-[#F7F5F0] dark:bg-[#101916] border-[#D8D3C4] dark:border-[#2A3D35] text-[#1A2421] dark:text-[#ECF2EF]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Live Schedule Summary Banner */}
        <div className="rounded-2xl bg-[#F7F5F0] dark:bg-[#101916] border border-[#E6E2D3] dark:border-[#23332D] p-2.5 text-[11px] text-[#1A2421] dark:text-[#ECF2EF] leading-relaxed">
          <span className="font-bold">{plan.scheduleSummaryAr}</span>
        </div>

        {/* Quick Actions: Simulate Skip or Compensate Now */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onSimulateSkipAndReschedule}
            className="min-h-[42px] px-2 py-1.5 rounded-xl bg-amber-500/15 border border-amber-500/35 text-amber-900 dark:text-amber-200 text-[11px] font-bold flex items-center justify-center gap-1 text-center leading-snug"
          >
            <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
            <span>تسجيل تخطي وإعادة جدولة</span>
          </button>

          <button
            type="button"
            disabled={plan.postponedVersesDebt === 0}
            onClick={onCompensateSkippedVersesNow}
            className={`min-h-[42px] px-2 py-1.5 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1 text-center leading-snug ${
              plan.postponedVersesDebt > 0
                ? `${accentClasses.bg} text-white`
                : 'bg-[#F7F5F0] dark:bg-[#101916] border border-[#D8D3C4] dark:border-[#2A3D35] text-[#9AB0A8] opacity-60 cursor-not-allowed'
            }`}
          >
            <RefreshCw className="w-3.5 h-3.5 shrink-0" />
            <span>تعويض الآيات المؤجلة</span>
          </button>
        </div>
      </section>

      {/* 3. ACTIVE APP LOCK (15 MINUTES) + 1-MINUTE PRE-LOCK WARNING */}
      <section className="rounded-3xl bg-white dark:bg-[#15201C] border border-[#E2DEC9] dark:border-[#23332D] p-4 shadow-xs space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${accentClasses.bgSoft} ${accentClasses.text}`}>
              <Clock className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-[#1A2421] dark:text-[#ECF2EF]">
                قفل التطبيقات كل {appLockIntervalMinutes} دقيقة
              </h2>
              <p className="text-[11px] text-[#5A6B65] dark:text-[#9AB0A8]">
                مع تنبيه تذكيري قبل القفل بدقيقة
              </p>
            </div>
          </div>

          {/* Direct +/- Interval Controls */}
          <div className="flex items-center gap-1 bg-[#F7F5F0] dark:bg-[#101916] border border-[#E2DEC9] dark:border-[#23332D] rounded-xl p-1 shrink-0">
            <button
              type="button"
              onClick={() => onAdjustAppLockInterval(Math.max(1, appLockIntervalMinutes - 1))}
              aria-label="تقليل زمن قفل التطبيقات دقيقة"
              className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/5"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <span className="px-1.5 text-xs font-bold font-mono-tabular whitespace-nowrap">
              {appLockIntervalMinutes} د
            </span>
            <button
              type="button"
              onClick={() => onAdjustAppLockInterval(Math.min(60, appLockIntervalMinutes + 1))}
              aria-label="زيادة زمن قفل التطبيقات دقيقة"
              className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/5"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Countdown Display */}
        <div className="rounded-2xl bg-[#F7F5F0] dark:bg-[#101916] border border-[#E6E2D3] dark:border-[#23332D] p-3 flex items-center justify-between">
          <div>
            <div className="text-[11px] text-[#5A6B65] dark:text-[#9AB0A8]">
              الوقت المتبقي لقفل القراءة
            </div>
            <div className="text-[10px] text-[#5A6B65] dark:text-[#9AB0A8]">
              {appLockStatus.isPreLockWarningActive
                ? 'تنبيه الدقيقة الأخيرة نشط الآن!'
                : 'يعمل أثناء تصفح الجوال'}
            </div>
          </div>
          <div
            className={`text-xl font-bold font-mono-tabular ${
              appLockStatus.isPreLockWarningActive
                ? 'text-amber-600 dark:text-amber-400'
                : 'text-[#1A2421] dark:text-[#ECF2EF]'
            }`}
          >
            {appLockStatus.formattedRemaining}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onSimulateOneMinuteWarning}
            className="min-h-[40px] px-2 py-2 rounded-xl bg-amber-500/15 border border-amber-500/35 text-amber-900 dark:text-amber-200 text-[11px] font-bold flex items-center justify-center gap-1 text-center leading-tight"
          >
            <BellRing className="w-3.5 h-3.5 shrink-0" />
            <span>تنبيه قبل دقيقة</span>
          </button>

          <button
            type="button"
            onClick={onTriggerAppIntervalLockNow}
            className="min-h-[40px] px-2 py-2 rounded-xl border border-[#D8D3C4] dark:border-[#2A3D35] bg-[#F7F5F0] dark:bg-[#101916] text-[11px] font-bold flex items-center justify-center gap-1 text-center leading-tight"
          >
            <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
            <span>قفل الـ {appLockIntervalMinutes} د الآن</span>
          </button>
        </div>

        <button
          type="button"
          onClick={onOpenExternalAppSimulator}
          className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-[#EFECE1] dark:bg-[#1D2C26] text-xs font-bold flex items-center justify-center gap-1.5 text-[#1A2421] dark:text-[#ECF2EF]"
        >
          <Layers className="w-3.5 h-3.5 shrink-0" />
          <span>تجربة تصفح تطبيقات الجوال (واتساب / يوتيوب) مع القفل</span>
        </button>
      </section>

      {/* 4. CURRENT VERSE PREVIEW + RECITER AUDIO + TAFSIR & SAVE */}
      {primaryVerse && (
        <section
          className={`rounded-3xl bg-white dark:bg-[#15201C] border border-[#E2DEC9] dark:border-[#23332D] p-4 shadow-xs space-y-3 ${
            animationStyle === 'breathing' ? 'animate-calm-breathe' : ''
          }`}
        >
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className={`text-xs font-bold ${accentClasses.text} min-w-0 truncate`}>
              {primaryVerse.surahName} · آية {primaryVerse.ayahNumber}
            </span>

            <div className="flex items-center gap-1.5 flex-wrap shrink-0">
              <button
                type="button"
                onClick={() => quranAudioManager.togglePlayVerse(primaryVerse, selectedReciterId)}
                className={`min-h-[34px] px-2.5 py-1 rounded-xl border text-[11px] font-bold flex items-center gap-1 transition-colors ${
                  isPlayingPrimary
                    ? `${accentClasses.bg} text-white border-transparent`
                    : 'border-[#D8D3C4] dark:border-[#2A3D35] text-[#1A2421] dark:text-[#ECF2EF]'
                }`}
              >
                {isPlayingPrimary ? (
                  <>
                    <Square className="w-3 h-3 fill-current shrink-0" />
                    <span>إيقاف ({currentReciter.shortName})</span>
                  </>
                ) : (
                  <>
                    <Volume2 className="w-3.5 h-3.5 shrink-0" />
                    <span>استماع ({currentReciter.shortName})</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => onToggleSaveVerse(primaryVerse.id)}
                className={`min-h-[34px] px-2.5 py-1 rounded-xl text-[11px] font-bold flex items-center gap-1 border ${
                  isPrimarySaved
                    ? `${accentClasses.bgSoft} ${accentClasses.text} ${accentClasses.border}`
                    : 'border-[#D8D3C4] dark:border-[#2A3D35] text-[#5A6B65] dark:text-[#9AB0A8]'
                }`}
              >
                {isPrimarySaved ? (
                  <>
                    <BookmarkCheck className="w-3.5 h-3.5 shrink-0" />
                    <span>محفوظة</span>
                  </>
                ) : (
                  <>
                    <Bookmark className="w-3.5 h-3.5 shrink-0" />
                    <span>حفظ</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Quick Reciter Selector Strip */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
            <div className="inline-flex items-center gap-1 text-[10px] font-bold text-[#5A6B65] dark:text-[#9AB0A8] shrink-0">
              <Headphones className="w-3 h-3" />
              <span>القارئ:</span>
            </div>
            {QURAN_RECITERS.map((reciter) => {
              const active = reciter.id === selectedReciterId;
              return (
                <button
                  key={reciter.id}
                  type="button"
                  onClick={() => {
                    onChangeReciter(reciter.id);
                    if (isPlayingPrimary) {
                      quranAudioManager.togglePlayVerse(primaryVerse, reciter.id);
                    }
                  }}
                  className={`min-h-[26px] px-2 py-0.5 rounded-lg text-[10px] font-bold whitespace-nowrap transition-colors ${
                    active
                      ? `${accentClasses.bg} text-white`
                      : 'bg-[#F7F5F0] dark:bg-[#101916] text-[#5A6B65] dark:text-[#9AB0A8] border border-[#E6E2D3] dark:border-[#23332D]'
                  }`}
                >
                  {reciter.name}
                </button>
              );
            })}
          </div>

          {audioState.error && (
            <div className="rounded-xl bg-amber-500/15 border border-amber-500/35 px-3 py-1.5 text-[11px] font-bold text-amber-800 dark:text-amber-200">
              {audioState.error}
            </div>
          )}

          <p
            className="font-quran text-center text-[#141C19] dark:text-[#F3F7F5] py-1 leading-[2.15]"
            style={{ fontSize: `${Math.min(24, quranFontSize)}px` }}
          >
            {primaryVerse.textUthmani}
          </p>

          <div className="rounded-2xl bg-[#F7F5F0] dark:bg-[#101916] border border-[#E6E2D3] dark:border-[#23332D] p-3 text-xs leading-relaxed space-y-1">
            <div className={`font-bold ${accentClasses.text}`}>{activeSourceMeta.name}:</div>
            <p className="text-[#2C3A35] dark:text-[#C8D6D0]">
              {primaryVerse.tafsir[preferredSource]}
            </p>
          </div>

          <button
            type="button"
            onClick={() => onInspectVerseInTafsir(primaryVerse)}
            className="w-full min-h-[40px] rounded-xl border border-[#D8D3C4] dark:border-[#2A3D35] text-xs font-bold flex items-center justify-center gap-1.5"
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>فتح الشرح الشامل ومقارنة التفاسير</span>
          </button>
        </section>
      )}

      {/* 5. COMPACT MOBILE PROGRESS CHART OVER TIME */}
      <section className="rounded-3xl bg-white dark:bg-[#15201C] border border-[#E2DEC9] dark:border-[#23332D] p-4 shadow-xs space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <TrendingUp className={`w-4 h-4 ${accentClasses.text}`} />
            <h2 className="text-xs font-bold text-[#1A2421] dark:text-[#ECF2EF]">
              رسم بياني لتقدم القراءة اليومي
            </h2>
          </div>
          <span className="text-[11px] text-[#5A6B65] dark:text-[#9AB0A8]">
            اليوم: <strong className="font-mono-tabular">{khatmaStats.dailyReadingRate}</strong> آية
          </span>
        </div>

        <div className="grid grid-cols-7 gap-1.5 items-end h-28 pt-3 px-1 bg-[#F7F5F0] dark:bg-[#101916] rounded-2xl border border-[#E6E2D3] dark:border-[#23332D] p-2.5">
          {dailyProgressHistory.map((day, idx) => {
            const heightPercent =
              day.versesRead === 0
                ? 8
                : Math.max(18, Math.round((day.versesRead / maxDailyVerses) * 100));
            const isToday = idx === dailyProgressHistory.length - 1;

            return (
              <div key={day.dateISO} className="flex flex-col items-center justify-end h-full gap-1">
                <span className="text-[10px] font-mono-tabular font-bold text-[#5A6B65] dark:text-[#9AB0A8]">
                  {day.versesRead}
                </span>
                <div className="w-full h-14 flex items-end justify-center">
                  <div
                    className={`w-full max-w-[20px] rounded-t-md transition-all duration-500 ${
                      isToday
                        ? accentClasses.bg
                        : day.versesRead > 0
                        ? 'bg-[#8FA99E] dark:bg-[#3A544A]'
                        : 'bg-[#DFDBD0] dark:bg-[#23332D]'
                    }`}
                    style={{ height: `${heightPercent}%` }}
                  />
                </div>
                <span
                  className={`text-[10px] whitespace-nowrap ${
                    isToday ? `font-bold ${accentClasses.text}` : 'text-[#5A6B65] dark:text-[#9AB0A8]'
                  }`}
                >
                  {day.dayLabel}
                </span>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
