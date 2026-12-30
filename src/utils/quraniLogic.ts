import { QuranVerse, SEQUENTIAL_QURAN_VERSES, TOTAL_QURAN_VERSES, TafsirSources } from '../data/quranData';

export type ThemeMode = 'light' | 'sepia' | 'dark';
export type AccentColorId = 'emerald' | 'gold' | 'teal' | 'olive';
export type AnimationStyleId = 'smooth' | 'breathing' | 'minimal';
export type LockDurationSeconds = 15 | 30;
export type RescheduleStrategy = 'auto_balance' | 'same_day' | 'next_days';

export interface DailyProgressPoint {
  dayLabel: string;
  dateISO: string;
  versesRead: number;
  cumulativeVerses: number;
  lockSessionsCompleted: number;
}

export interface SavedVerseEntry {
  verseId: number;
  savedAt: string;
  preferredSource: keyof TafsirSources;
  personalNote: string;
}

export interface SmartReschedulePlan {
  strategy: RescheduleStrategy;
  skippedSessionsCount: number;
  postponedVersesDebt: number;
  sameDayExtraVerses: number;
  sameDayExtraPerLock: number;
  nextDaysExtraTotal: number;
  nextDaysExtraPerDay: number;
  remainingPlanDays: number;
  adjustedDailyTarget: number;
  adjustedLockBatchSize: number;
  scheduleSummaryAr: string;
}

export interface KhatmaStats {
  readVersesCount: number;
  remainingVerses: number;
  completionPercentage: number;
  dailyReadingRate: number;
  estimatedDaysToFinish: number;
  targetKhatmaDays: number;
  recommendedVersesPerDay: number;
  recommendedVersesPerLock: number;
  postponedVersesDebt: number;
  skippedSessionsCount: number;
  currentJuz: number;
  reschedulePlan: SmartReschedulePlan;
}

export interface AppLockStatus {
  elapsedSeconds: number;
  totalIntervalSeconds: number;
  remainingSeconds: number;
  isPreLockWarningActive: boolean;
  shouldTriggerLock: boolean;
  formattedRemaining: string;
}

/**
 * Normalizes Arabic text for flexible keyword searching (strips tashkeel & unifies Alef/Taa Marbuta)
 */
export function normalizeArabic(text: string): string {
  return text
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '') // remove tashkeel & Quranic marks
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .trim();
}

/**
 * Automated Skip Tracking & Smart Rescheduling Engine:
 * Tracks how many times the user skipped/postponed reading and redistributes the skipped verses
 * either in the same day, across subsequent days, or via smart auto-balancing so the Khatma target date stays intact.
 */
export function calculateSmartReschedulePlan(params: {
  skippedSessionsCount: number;
  postponedVersesCount: number;
  strategy: RescheduleStrategy;
  baseRecommendedPerDay: number;
  baseVersesPerLock: number;
  remainingUnlocksToday: number;
  remainingPlanDays: number;
}): SmartReschedulePlan {
  const skippedSessionsCount = Math.max(0, Math.floor(params.skippedSessionsCount));
  const postponedVersesDebt = Math.max(0, Math.floor(params.postponedVersesCount));
  const remainingUnlocksToday = Math.max(1, Math.floor(params.remainingUnlocksToday));
  const remainingPlanDays = Math.max(1, Math.floor(params.remainingPlanDays));

  let sameDayExtraVerses = 0;
  let nextDaysExtraTotal = 0;

  if (postponedVersesDebt > 0) {
    if (params.strategy === 'same_day') {
      sameDayExtraVerses = postponedVersesDebt;
      nextDaysExtraTotal = 0;
    } else if (params.strategy === 'next_days') {
      sameDayExtraVerses = 0;
      nextDaysExtraTotal = postponedVersesDebt;
    } else {
      // 'auto_balance': absorb up to 4 verses in today's remaining locks, distribute the rest across next days
      const maxAbsorbToday = Math.min(postponedVersesDebt, Math.max(2, Math.min(6, remainingUnlocksToday)));
      if (postponedVersesDebt <= 4) {
        sameDayExtraVerses = postponedVersesDebt;
        nextDaysExtraTotal = 0;
      } else {
        sameDayExtraVerses = maxAbsorbToday;
        nextDaysExtraTotal = Math.max(0, postponedVersesDebt - sameDayExtraVerses);
      }
    }
  }

  const sameDayExtraPerLock =
    sameDayExtraVerses > 0 ? Math.max(1, Math.ceil(sameDayExtraVerses / remainingUnlocksToday)) : 0;

  const nextDaysCount = Math.max(1, remainingPlanDays - 1);
  const nextDaysExtraPerDay =
    nextDaysExtraTotal > 0 ? Math.max(1, Math.ceil(nextDaysExtraTotal / nextDaysCount)) : 0;

  const adjustedDailyTarget =
    params.baseRecommendedPerDay + sameDayExtraVerses + (params.strategy === 'next_days' ? nextDaysExtraPerDay : 0);

  const adjustedLockBatchSize = Math.min(
    6,
    params.baseVersesPerLock + sameDayExtraPerLock
  );

  let scheduleSummaryAr = 'الجدول متوازن 100% — لا توجد آيات متخطاة مؤجلة.';
  if (postponedVersesDebt > 0) {
    if (sameDayExtraVerses > 0 && nextDaysExtraTotal === 0) {
      scheduleSummaryAr = `إعادة جدولة في نفس اليوم: +${sameDayExtraVerses} آية موزعة على قفلات اليوم (+${sameDayExtraPerLock} آية/قفلة) للحفاظ على موعد الختم.`;
    } else if (sameDayExtraVerses === 0 && nextDaysExtraTotal > 0) {
      scheduleSummaryAr = `إعادة جدولة للأيام التالية: +${nextDaysExtraPerDay} آية يوميًا على مدى ${nextDaysCount} أيام لتعويض ${nextDaysExtraTotal} آية متخطاة.`;
    } else {
      scheduleSummaryAr = `توازن ذكي: +${sameDayExtraVerses} آية في قفلات اليوم و+${nextDaysExtraPerDay} آية/يوم للأيام الـ ${nextDaysCount} القادمة.`;
    }
  }

  return {
    strategy: params.strategy,
    skippedSessionsCount,
    postponedVersesDebt,
    sameDayExtraVerses,
    sameDayExtraPerLock,
    nextDaysExtraTotal,
    nextDaysExtraPerDay,
    remainingPlanDays: nextDaysCount,
    adjustedDailyTarget,
    adjustedLockBatchSize,
    scheduleSummaryAr
  };
}

/**
 * Calculates Khatma progress starting strictly from 0 and advancing with every read verse.
 */
export function calculateKhatmaStats(params: {
  readVersesCount: number;
  activeDaysCount: number;
  todayVersesRead: number;
  targetKhatmaDays: number;
  expectedDailyUnlocks: number;
  postponedVersesCount: number;
  skippedSessionsCount?: number;
  rescheduleStrategy?: RescheduleStrategy;
}): KhatmaStats {
  const clampedRead = Math.max(0, Math.min(TOTAL_QURAN_VERSES, Math.floor(params.readVersesCount)));
  const remainingVerses = Math.max(0, TOTAL_QURAN_VERSES - clampedRead);
  const completionPercentage = Number(((clampedRead / TOTAL_QURAN_VERSES) * 100).toFixed(2));

  // Minimum 7 days target for full Quran Khatma as requested
  const safeTargetDays = Math.max(7, params.targetKhatmaDays);
  const baseRecommendedPerDay = Math.ceil(TOTAL_QURAN_VERSES / safeTargetDays);
  const safeUnlocks = Math.max(5, params.expectedDailyUnlocks);
  const baseVersesPerLock = Math.max(1, Math.ceil(baseRecommendedPerDay / safeUnlocks));

  const remainingPlanDays = Math.max(
    1,
    safeTargetDays - Math.max(0, params.activeDaysCount - 1)
  );

  const reschedulePlan = calculateSmartReschedulePlan({
    skippedSessionsCount: params.skippedSessionsCount ?? 0,
    postponedVersesCount: params.postponedVersesCount,
    strategy: params.rescheduleStrategy ?? 'auto_balance',
    baseRecommendedPerDay,
    baseVersesPerLock,
    remainingUnlocksToday: Math.max(4, Math.floor(safeUnlocks / 2)),
    remainingPlanDays
  });

  // Daily reading rate: uses actual verses read across active days
  const effectiveDays = Math.max(1, params.activeDaysCount);
  const measuredRate = clampedRead > 0 ? Math.round(clampedRead / effectiveDays) : 0;
  const dailyReadingRate = Math.max(measuredRate, params.todayVersesRead);

  // If user is at 0, show planned target days; once reading starts, compute dynamic estimate
  const estimatedDaysToFinish =
    remainingVerses === 0
      ? 0
      : dailyReadingRate > 0
      ? Math.ceil(remainingVerses / dailyReadingRate)
      : safeTargetDays;

  const currentJuz = Math.min(30, Math.max(1, Math.ceil(((clampedRead + 1) / TOTAL_QURAN_VERSES) * 30)));

  return {
    readVersesCount: clampedRead,
    remainingVerses,
    completionPercentage,
    dailyReadingRate,
    estimatedDaysToFinish,
    targetKhatmaDays: safeTargetDays,
    recommendedVersesPerDay: reschedulePlan.adjustedDailyTarget,
    recommendedVersesPerLock: reschedulePlan.adjustedLockBatchSize,
    postponedVersesDebt: Math.max(0, params.postponedVersesCount),
    skippedSessionsCount: reschedulePlan.skippedSessionsCount,
    currentJuz,
    reschedulePlan
  };
}

/**
 * Evaluates the active App Usage Lock Timer (e.g. every 15 minutes) and the 1-minute pre-lock warning.
 */
export function evaluateAppLockTimer(
  elapsedSeconds: number,
  intervalMinutes: number = 15
): AppLockStatus {
  const safeMinutes = Math.max(1, intervalMinutes);
  const totalIntervalSeconds = safeMinutes * 60;
  const clampedElapsed = Math.max(0, Math.min(totalIntervalSeconds, Math.floor(elapsedSeconds)));
  const remainingSeconds = Math.max(0, totalIntervalSeconds - clampedElapsed);

  // Pre-lock warning triggers when <= 60 seconds remain before lock
  const isPreLockWarningActive = remainingSeconds > 0 && remainingSeconds <= 60;
  const shouldTriggerLock = remainingSeconds === 0;

  const mins = Math.floor(remainingSeconds / 60);
  const secs = remainingSeconds % 60;
  const formattedRemaining = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

  return {
    elapsedSeconds: clampedElapsed,
    totalIntervalSeconds,
    remainingSeconds,
    isPreLockWarningActive,
    shouldTriggerLock,
    formattedRemaining
  };
}

/**
 * Evaluates whether the mandatory reading lock gate (15s or 30s) can be unlocked.
 */
export function evaluateReadingGate(
  elapsedLockSeconds: number,
  requiredDurationSeconds: number
): {
  remainingLockSeconds: number;
  canUnlockReadingGate: boolean;
  progressPercent: number;
} {
  const safeRequired = Math.max(5, requiredDurationSeconds);
  const clampedElapsed = Math.max(0, Math.min(safeRequired, elapsedLockSeconds));
  const remainingLockSeconds = Math.max(0, Math.ceil(safeRequired - clampedElapsed));
  const canUnlockReadingGate = remainingLockSeconds === 0;
  const progressPercent = Math.min(100, Math.round((clampedElapsed / safeRequired) * 100));

  return {
    remainingLockSeconds,
    canUnlockReadingGate,
    progressPercent
  };
}

/**
 * Retrieves the next 1 or 2 sequential verses for the lock screen based on read count.
 */
export function getNextSequentialVerses(
  readVersesCount: number,
  batchSize: number = 2
): QuranVerse[] {
  const safeBatch = Math.max(1, Math.min(4, batchSize));
  const totalCurated = SEQUENTIAL_QURAN_VERSES.length;
  const startIndex = Math.max(0, readVersesCount) % totalCurated;

  const result: QuranVerse[] = [];
  for (let i = 0; i < safeBatch; i++) {
    const idx = (startIndex + i) % totalCurated;
    result.push(SEQUENTIAL_QURAN_VERSES[idx]);
  }
  return result;
}

/**
 * Searches verses and Tafsir sources by Arabic keyword or phrase.
 */
export function searchVersesAndTafsir(
  verses: QuranVerse[],
  query: string
): QuranVerse[] {
  const normalizedQuery = normalizeArabic(query);
  if (!normalizedQuery) {
    return verses;
  }

  return verses.filter((v) => {
    const haystack = [
      v.surahName,
      v.textPlain,
      v.textUthmani,
      v.tafsir.muyassar,
      v.tafsir.saadi,
      v.tafsir.mukhtasar,
      v.rulingAndWisdom,
      ...v.keywords,
      ...v.vocabulary.map((w) => `${w.word} ${w.meaning}`)
    ]
      .map(normalizeArabic)
      .join(' ');

    return haystack.includes(normalizedQuery);
  });
}
