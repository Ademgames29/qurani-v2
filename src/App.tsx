/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback } from 'react';
import {
  Home,
  BookOpen,
  Settings,
  Smartphone,
  BellRing,
  X,
  Power,
  Wifi,
  BatteryCharging,
  Download,
  Layers,
  QrCode,
  Maximize2,
  Minimize2,
  Usb,
  FolderArchive,
  Apple,
  ExternalLink,
  LayoutGrid
} from 'lucide-react';
import {
  QuranVerse,
  SEQUENTIAL_QURAN_VERSES,
  TafsirSources,
  QURAN_RECITERS
} from './data/quranData';
import {
  ThemeMode,
  AccentColorId,
  AnimationStyleId,
  RescheduleStrategy,
  DailyProgressPoint,
  SavedVerseEntry,
  calculateKhatmaStats,
  evaluateAppLockTimer,
  getNextSequentialVerses
} from './utils/quraniLogic';
import { KhatmaTrackerDashboard } from './components/KhatmaTrackerDashboard';
import { TafsirAndSavedView } from './components/TafsirAndSavedView';
import { SettingsAndCustomizationView } from './components/SettingsAndCustomizationView';
import { ReadingLockModal } from './components/ReadingLockModal';
import { ExternalAppSimulator, SimulatorPlatform } from './components/ExternalAppSimulator';
import { CustomizableWidgets } from './components/CustomizableWidgets';
import { MobileWidgetsGallery } from './components/MobileWidgetsGallery';
import { ApkDownloadCenterModal, DownloadCenterTab } from './components/ApkDownloadCenterModal';
import { IOSInstallGuideModal, OfflineBanner } from './components/IOSInstallGuideModal';
import { usePWAInstall } from './hooks/usePWAInstall';
import { syncNativeWidgets, consumeNativePendingWidgetState } from './utils/nativeWidgetBridge';

type ActiveSection = 'dashboard' | 'widgets' | 'tafsir' | 'saved' | 'settings' | 'phone_apps';

declare global {
  interface Window {
    __QURANI_FORCE_NATIVE_MOBILE__?: boolean;
  }
}

const INITIAL_DAILY_HISTORY: DailyProgressPoint[] = [
  { dayLabel: 'السبت', dateISO: '2026-10-30', versesRead: 0, cumulativeVerses: 0, lockSessionsCompleted: 0 },
  { dayLabel: 'الأحد', dateISO: '2026-10-31', versesRead: 0, cumulativeVerses: 0, lockSessionsCompleted: 0 },
  { dayLabel: 'الإثنين', dateISO: '2026-11-01', versesRead: 0, cumulativeVerses: 0, lockSessionsCompleted: 0 },
  { dayLabel: 'الثلاثاء', dateISO: '2026-11-02', versesRead: 0, cumulativeVerses: 0, lockSessionsCompleted: 0 },
  { dayLabel: 'الأربعاء', dateISO: '2026-11-03', versesRead: 0, cumulativeVerses: 0, lockSessionsCompleted: 0 },
  { dayLabel: 'الخميس', dateISO: '2026-11-04', versesRead: 0, cumulativeVerses: 0, lockSessionsCompleted: 0 },
  { dayLabel: 'اليوم', dateISO: '2026-11-05', versesRead: 0, cumulativeVerses: 0, lockSessionsCompleted: 0 }
];

const ACCENT_PALETTES: Record<
  AccentColorId,
  {
    bg: string;
    bgSoft: string;
    text: string;
    border: string;
    ring: string;
    stroke: string;
  }
> = {
  emerald: {
    bg: 'bg-[#1E4D3B] dark:bg-[#2A6B52]',
    bgSoft: 'bg-[#1E4D3B]/10 dark:bg-[#2A6B52]/20',
    text: 'text-[#1E4D3B] dark:text-[#68C5A0]',
    border: 'border-[#1E4D3B]/40 dark:border-[#68C5A0]/40',
    ring: 'ring-[#1E4D3B]/30',
    stroke: '#1E4D3B'
  },
  gold: {
    bg: 'bg-[#8C621E] dark:bg-[#B5832E]',
    bgSoft: 'bg-[#8C621E]/10 dark:bg-[#B5832E]/20',
    text: 'text-[#8C621E] dark:text-[#E5B869]',
    border: 'border-[#8C621E]/40 dark:border-[#E5B869]/40',
    ring: 'ring-[#8C621E]/30',
    stroke: '#8C621E'
  },
  teal: {
    bg: 'bg-[#19545E] dark:bg-[#257685]',
    bgSoft: 'bg-[#19545E]/10 dark:bg-[#257685]/20',
    text: 'text-[#19545E] dark:text-[#72C8D8]',
    border: 'border-[#19545E]/40 dark:border-[#72C8D8]/40',
    ring: 'ring-[#19545E]/30',
    stroke: '#19545E'
  },
  olive: {
    bg: 'bg-[#3E522B] dark:bg-[#56703C]',
    bgSoft: 'bg-[#3E522B]/10 dark:bg-[#56703C]/20',
    text: 'text-[#3E522B] dark:text-[#A3C97E]',
    border: 'border-[#3E522B]/40 dark:border-[#A3C97E]/40',
    ring: 'ring-[#3E522B]/30',
    stroke: '#3E522B'
  }
};

export default function App() {
  const [activeSection, setActiveSection] = useState<ActiveSection>('dashboard');
  const [activeExternalAppName, setActiveExternalAppName] = useState<string | null>(null);

  // Direct Native Mobile Mode (always clean unless ?frame=1 is explicitly requested)
  const [isDirectMobileMode, setIsDirectMobileMode] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      if (window.__QURANI_FORCE_NATIVE_MOBILE__) return true;
      const params = new URLSearchParams(window.location.search);
      if (params.get('frame') === '1') return false;
      return true;
    }
    return true;
  });

  // PWA Install & Offline Hook (handles standalone detection, iOS Safari, beforeinstallprompt)
  const {
    isInstallable,
    isInstalled,
    isIOS,
    isOnline,
    installNativePrompt
  } = usePWAInstall();
  const [showIOSGuideModal, setShowIOSGuideModal] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      return params.get('guide') === 'ios';
    }
    return false;
  });
  const [showInstallModal, setShowInstallModal] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      return params.get('install') === 'apk' || params.get('install') === 'ios';
    }
    return false;
  });
  const [installCenterTab, setInstallCenterTab] = useState<DownloadCenterTab>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('install') === 'apk' || params.get('platform') === 'android') {
        return 'android';
      }
      if (params.get('install') === 'ios' || params.get('platform') === 'ios') {
        return 'ios';
      }
      const ua = window.navigator.userAgent.toLowerCase();
      if (/iphone|ipad|ipod/.test(ua)) return 'ios';
    }
    return 'ios';
  });

  // Khatma Progress State (starts at 0 and increments with every verse read)
  const [readVersesCount, setReadVersesCount] = useState<number>(() => {
    const saved = localStorage.getItem('qurani_read_verses_count');
    return saved ? Number(saved) : 0;
  });
  const [todayReadVerseIds, setTodayReadVerseIds] = useState<number[]>(() => {
    const saved = localStorage.getItem('qurani_today_verse_ids');
    return saved ? JSON.parse(saved) : [];
  });
  const [postponedVersesCount, setPostponedVersesCount] = useState<number>(() => {
    const saved = localStorage.getItem('qurani_postponed_count');
    return saved ? Number(saved) : 0;
  });
  const [skippedSessionsCount, setSkippedSessionsCount] = useState<number>(() => {
    const saved = localStorage.getItem('qurani_skipped_sessions');
    return saved ? Number(saved) : 0;
  });
  const [rescheduleStrategy, setRescheduleStrategy] = useState<RescheduleStrategy>(() => {
    const saved = localStorage.getItem('qurani_reschedule_strategy') as RescheduleStrategy | null;
    return saved || 'auto_balance';
  });
  const [selectedReciterId, setSelectedReciterId] = useState<string>(() => {
    const saved = localStorage.getItem('qurani_selected_reciter');
    return saved || QURAN_RECITERS[0].id;
  });
  const [dailyHistory, setDailyHistory] = useState<DailyProgressPoint[]>(() => {
    const saved = localStorage.getItem('qurani_daily_history');
    return saved ? JSON.parse(saved) : INITIAL_DAILY_HISTORY;
  });

  // Saved Verses ("آياتي المحفوظة")
  const [savedVerses, setSavedVerses] = useState<SavedVerseEntry[]>(() => {
    const saved = localStorage.getItem('qurani_saved_verses');
    if (saved) return JSON.parse(saved);
    return [
      {
        verseId: 10,
        savedAt: '2026-11-04',
        preferredSource: 'saadi',
        personalNote: 'آية الكرسي جماع التوحيد والحفظ؛ أقرؤها دبر كل صلاة وعند النوم.'
      }
    ];
  });

  // App Lock & Reading Gate Settings
  const [appLockIntervalMinutes, setAppLockIntervalMinutes] = useState<number>(() => {
    const saved = localStorage.getItem('qurani_app_lock_interval_mins');
    return saved ? Number(saved) : 15;
  });
  const [lockDurationSeconds, setLockDurationSeconds] = useState<number>(() => {
    const saved = localStorage.getItem('qurani_lock_duration_secs');
    return saved ? Number(saved) : 15;
  });
  const [versesPerSession, setVersesPerSession] = useState<number>(() => {
    const saved = localStorage.getItem('qurani_verses_per_session');
    return saved ? Number(saved) : 2;
  });
  const [targetKhatmaDays, setTargetKhatmaDays] = useState<number>(() => {
    const saved = localStorage.getItem('qurani_target_khatma_days');
    return saved ? Number(saved) : 7;
  });

  // Notifications & Toggles
  const [preLockWarningEnabled, setPreLockWarningEnabled] = useState<boolean>(true);
  const [screenWakeLockEnabled, setScreenWakeLockEnabled] = useState<boolean>(true);
  const [dailyNotificationsEnabled, setDailyNotificationsEnabled] = useState<boolean>(true);
  const [quietHoursEnabled, setQuietHoursEnabled] = useState<boolean>(false);

  // Theme & Visual Customization
  const [themeMode, setThemeMode] = useState<ThemeMode>(() => {
    const saved = localStorage.getItem('qurani_theme_mode') as ThemeMode | null;
    return saved || 'light';
  });
  const [accentColor, setAccentColor] = useState<AccentColorId>(() => {
    const saved = localStorage.getItem('qurani_accent_color') as AccentColorId | null;
    return saved || 'emerald';
  });
  const [animationStyle, setAnimationStyle] = useState<AnimationStyleId>(() => {
    const saved = localStorage.getItem('qurani_animation_style') as AnimationStyleId | null;
    return saved || 'smooth';
  });
  const [quranFontSize, setQuranFontSize] = useState<number>(() => {
    const saved = localStorage.getItem('qurani_font_size');
    return saved ? Number(saved) : 24;
  });
  const [preferredTafsirSource, setPreferredTafsirSource] = useState<keyof TafsirSources>('muyassar');

  // Live App Usage Timer State
  const [elapsedAppSeconds, setElapsedAppSeconds] = useState<number>(0);
  const [isAppTimerPaused, setIsAppTimerPaused] = useState<boolean>(false);

  // Reading Lock Modal State (also supports real iOS Shortcuts ?lock= deep links)
  const [isLockModalOpen, setIsLockModalOpen] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      return params.get('lock') === 'screen_wake' || params.get('lock') === 'app_interval';
    }
    return false;
  });
  const [lockTriggerReason, setLockTriggerReason] = useState<'screen_wake' | 'app_interval' | 'manual'>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('lock') === 'app_interval') return 'app_interval';
    }
    return 'screen_wake';
  });
  const [activeLockPlatform, setActiveLockPlatform] = useState<SimulatorPlatform | null>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('platform') === 'ios') return 'ios';
      if (params.get('platform') === 'android') return 'android';
    }
    return null;
  });

  // Toast / Notification Banner State
  const [toastBanner, setToastBanner] = useState<string | null>(null);
  const [focusedTafsirVerseId, setFocusedTafsirVerseId] = useState<number | null>(null);

  // Sync theme mode with documentElement class for Tailwind dark mode
  useEffect(() => {
    const root = document.documentElement;
    if (themeMode === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('qurani_theme_mode', themeMode);
  }, [themeMode]);

  // Persist user progress & settings
  useEffect(() => {
    localStorage.setItem('qurani_read_verses_count', String(readVersesCount));
    localStorage.setItem('qurani_today_verse_ids', JSON.stringify(todayReadVerseIds));
    localStorage.setItem('qurani_postponed_count', String(postponedVersesCount));
    localStorage.setItem('qurani_skipped_sessions', String(skippedSessionsCount));
    localStorage.setItem('qurani_reschedule_strategy', rescheduleStrategy);
    localStorage.setItem('qurani_selected_reciter', selectedReciterId);
    localStorage.setItem('qurani_daily_history', JSON.stringify(dailyHistory));
  }, [
    readVersesCount,
    todayReadVerseIds,
    postponedVersesCount,
    skippedSessionsCount,
    rescheduleStrategy,
    selectedReciterId,
    dailyHistory
  ]);

  useEffect(() => {
    localStorage.setItem('qurani_saved_verses', JSON.stringify(savedVerses));
  }, [savedVerses]);

  useEffect(() => {
    localStorage.setItem('qurani_app_lock_interval_mins', String(appLockIntervalMinutes));
    localStorage.setItem('qurani_lock_duration_secs', String(lockDurationSeconds));
    localStorage.setItem('qurani_verses_per_session', String(versesPerSession));
    localStorage.setItem('qurani_target_khatma_days', String(targetKhatmaDays));
    localStorage.setItem('qurani_accent_color', accentColor);
    localStorage.setItem('qurani_animation_style', animationStyle);
    localStorage.setItem('qurani_font_size', String(quranFontSize));
  }, [
    appLockIntervalMinutes,
    lockDurationSeconds,
    versesPerSession,
    targetKhatmaDays,
    accentColor,
    animationStyle,
    quranFontSize
  ]);

  // Live 1-second tick for the App Usage Lock Timer
  useEffect(() => {
    if (isAppTimerPaused || isLockModalOpen) return;

    const timer = setInterval(() => {
      setElapsedAppSeconds((prev) => {
        const next = prev + 1;
        const totalTarget = appLockIntervalMinutes * 60;
        if (next >= totalTarget) {
          setLockTriggerReason('app_interval');
          setIsLockModalOpen(true);
          return 0;
        }
        return next;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isAppTimerPaused, isLockModalOpen, appLockIntervalMinutes]);

  // Read optional intercepted app name from iOS Shortcuts URL (?app=...)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const appParam = params.get('app');
    if (appParam && params.get('lock') === 'app_interval') {
      setActiveExternalAppName(appParam);
    }
  }, []);

  // Listen for Screen Wake / Tab Visibility Change to trigger Screen Wake Reading Lock
  // Persists last hidden timestamp so backgrounding on iOS Safari or Android Chrome resumes accurately
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        try {
          localStorage.setItem('qurani_last_hidden_at', String(Date.now()));
        } catch {
          // ignore
        }
        return;
      }
      if (document.visibilityState === 'visible' && screenWakeLockEnabled && !isLockModalOpen) {
        const isMobileIos = /iphone|ipad|ipod/.test(navigator.userAgent.toLowerCase());
        setActiveLockPlatform(isMobileIos ? 'ios' : 'android');
        setLockTriggerReason('screen_wake');
        setIsLockModalOpen(true);
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [screenWakeLockEnabled, isLockModalOpen]);

  const todayEntry = dailyHistory[dailyHistory.length - 1];
  const todayVersesReadCount = todayEntry ? todayEntry.versesRead : 0;

  const khatmaStats = calculateKhatmaStats({
    readVersesCount,
    activeDaysCount: Math.max(1, dailyHistory.filter((d) => d.versesRead > 0).length),
    todayVersesRead: todayVersesReadCount,
    targetKhatmaDays,
    expectedDailyUnlocks: 25,
    postponedVersesCount,
    skippedSessionsCount,
    rescheduleStrategy
  });

  // Dynamic batch size: respects user's base setting + any same-day rescheduled compensation
  const effectiveBatchCount = Math.max(
    versesPerSession,
    versesPerSession + khatmaStats.reschedulePlan.sameDayExtraPerLock
  );
  const currentBatchVerses = getNextSequentialVerses(readVersesCount, effectiveBatchCount);

  const appLockStatus = evaluateAppLockTimer(elapsedAppSeconds, appLockIntervalMinutes);

  // Sync live progress & verse to native iOS WidgetKit & Android AppWidgets
  useEffect(() => {
    const primaryVerse = currentBatchVerses[0];
    const reciter = QURAN_RECITERS.find((r) => r.id === selectedReciterId) || QURAN_RECITERS[0];
    let tasbihText = 'سبحان الله وبحمده';
    let tasbihCount = 0;
    try {
      tasbihText = localStorage.getItem('qurani_gallery_tasbih_text') || tasbihText;
      tasbihCount = Number(localStorage.getItem('qurani_gallery_tasbih_count') || 0);
    } catch {
      // ignore
    }
    syncNativeWidgets({
      readVersesCount: khatmaStats.readVersesCount,
      remainingVerses: khatmaStats.remainingVerses,
      completionPercentage: khatmaStats.completionPercentage,
      targetKhatmaDays: khatmaStats.targetKhatmaDays,
      surahName: primaryVerse?.surahName || 'سورة الفاتحة',
      ayahNumber: primaryVerse?.ayahNumber || 1,
      verseText: primaryVerse?.textUthmani || 'وَرَتِّلِ الْقُرْآنَ تَرْتِيلًا',
      tafsirSnippet: primaryVerse?.tafsir[preferredTafsirSource]?.slice(0, 140) || '',
      reciterName: reciter.shortName,
      lockRemainingFormatted: appLockStatus.formattedRemaining,
      lockIntervalMinutes: appLockIntervalMinutes,
      tasbihText,
      tasbihCount,
      tasbihTarget: 33,
      updatedAt: Date.now()
    });
  }, [
    khatmaStats.readVersesCount,
    khatmaStats.remainingVerses,
    khatmaStats.completionPercentage,
    khatmaStats.targetKhatmaDays,
    currentBatchVerses,
    preferredTafsirSource,
    selectedReciterId,
    appLockStatus.formattedRemaining,
    appLockIntervalMinutes
  ]);

  // Pull any +1 actions performed directly on native home-screen widgets
  useEffect(() => {
    const pending = consumeNativePendingWidgetState();
    if (!pending) return;
    if (typeof pending.pendingReadIncrements === 'number' && pending.pendingReadIncrements > 0) {
      setReadVersesCount((prev) => prev + pending.pendingReadIncrements!);
    }
    if (typeof pending.tasbihCount === 'number') {
      try {
        localStorage.setItem('qurani_gallery_tasbih_count', String(pending.tasbihCount));
      } catch {
        // ignore
      }
    }
  }, []);

  const recordReadVerses = useCallback((versesRead: QuranVerse[]) => {
    const count = versesRead.length;
    setReadVersesCount((prev) => prev + count);
    setTodayReadVerseIds((prev) => {
      const nextIds = new Set([...prev, ...versesRead.map((v) => v.id)]);
      return Array.from(nextIds);
    });
    setPostponedVersesCount((prev) => Math.max(0, prev - count));
    setDailyHistory((prev) => {
      const updated = [...prev];
      const lastIdx = updated.length - 1;
      updated[lastIdx] = {
        ...updated[lastIdx],
        versesRead: updated[lastIdx].versesRead + count,
        cumulativeVerses: updated[lastIdx].cumulativeVerses + count,
        lockSessionsCompleted: updated[lastIdx].lockSessionsCompleted + 1
      };
      return updated;
    });
  }, []);

  const handleCompleteLockReading = (versesRead: QuranVerse[]) => {
    recordReadVerses(versesRead);
    setIsLockModalOpen(false);
    setElapsedAppSeconds(0);
    setToastBanner(`تقبل الله! تمت قراءة ${versesRead.length} آية وفتح قفل الجوال.`);
  };

  const handleEmergencyPostpone = (versesPostponed: QuranVerse[]) => {
    setSkippedSessionsCount((prev) => prev + 1);
    setPostponedVersesCount((prev) => prev + versesPostponed.length);
    setIsLockModalOpen(false);
    setElapsedAppSeconds(0);
    setToastBanner(
      `تم تسجيل تخطي القراءة وتأجيل ${versesPostponed.length} آية وإعادة جدولتها آليًا للحفاظ على موعد الختمة.`
    );
  };

  const handleSimulateSkipAndReschedule = () => {
    setSkippedSessionsCount((prev) => prev + 1);
    setPostponedVersesCount((prev) => prev + versesPerSession);
    setToastBanner(
      `تم تسجيل تخطي جلسة (+${versesPerSession} آية مؤجلة) وإعادة جدولتها تلقائيًا للحفاظ على توازن الختمة.`
    );
  };

  const handleCompensateSkippedVersesNow = () => {
    setLockTriggerReason('manual');
    setIsLockModalOpen(true);
    setToastBanner('بدء جلسة تعويض الآيات المؤجلة لاستعادة توازن الختمة.');
  };

  const handleQuickReadSingleVerse = (verse: QuranVerse) => {
    recordReadVerses([verse]);
    setToastBanner(`تم تسجيل قراءة الآية ${verse.ayahNumber} من ${verse.surahName} (+1 آية).`);
  };

  const handleToggleSaveVerse = (verseId: number, note?: string) => {
    setSavedVerses((prev) => {
      const exists = prev.some((item) => item.verseId === verseId);
      if (exists) {
        setToastBanner('تمت إزالة الآية من قائمة «آياتي المحفوظة».');
        return prev.filter((item) => item.verseId !== verseId);
      }
      const verseObj = SEQUENTIAL_QURAN_VERSES.find((v) => v.id === verseId);
      setToastBanner(
        `تم حفظ الآية ${verseObj?.ayahNumber || ''} من ${verseObj?.surahName || ''} في «آياتي المحفوظة».`
      );
      return [
        {
          verseId,
          savedAt: '2026-11-04',
          preferredSource: preferredTafsirSource,
          personalNote: note || 'محفوظة للمراجعة والتدبر في الأحكام المستنبطة.'
        },
        ...prev
      ];
    });
  };

  const handleUpdateSavedNote = (verseId: number, note: string) => {
    setSavedVerses((prev) =>
      prev.map((entry) => (entry.verseId === verseId ? { ...entry, personalNote: note } : entry))
    );
    setToastBanner('تم تحديث ملاحظتك في «آياتي المحفوظة».');
  };

  const handleSimulateOneMinuteWarning = () => {
    const targetElapsed = Math.max(0, appLockIntervalMinutes * 60 - 55);
    setElapsedAppSeconds(targetElapsed);
    setToastBanner(
      `تنبيه قبل القفل بدقيقة: متبقي 55 ثانية على قفل القراءة (${appLockIntervalMinutes} دقيقة).`
    );
  };

  const handleTriggerAppIntervalLockNow = (appName?: string, platform?: SimulatorPlatform) => {
    if (appName) setActiveExternalAppName(appName);
    setActiveLockPlatform(platform ?? (isIOS ? 'ios' : 'android'));
    setLockTriggerReason('app_interval');
    setIsLockModalOpen(true);
  };

  const handleTriggerScreenWakeLock = (platform?: SimulatorPlatform) => {
    setActiveExternalAppName(null);
    setActiveLockPlatform(platform ?? (isIOS ? 'ios' : 'android'));
    setLockTriggerReason('screen_wake');
    setIsLockModalOpen(true);
  };

  const handleResetKhatmaToZero = () => {
    setReadVersesCount(0);
    setTodayReadVerseIds([]);
    setPostponedVersesCount(0);
    setSkippedSessionsCount(0);
    setDailyHistory(INITIAL_DAILY_HISTORY);
    setToastBanner('تمت إعادة ضبط عداد الختمة وسجل التخطي ليبدأ من الصفر.');
  };

  const handleInspectVerseInTafsir = (verse: QuranVerse) => {
    setFocusedTafsirVerseId(verse.id);
    setIsLockModalOpen(false);
    setActiveSection('tafsir');
  };

  const handleChangeAppLockInterval = (newMinutes: number) => {
    const clamped = Math.max(1, Math.min(120, newMinutes));
    setAppLockIntervalMinutes(clamped);
    setElapsedAppSeconds(0);
    setToastBanner(`تم ضبط زمن ظهور الآيات أثناء استخدام الجوال إلى ${clamped} دقيقة.`);
  };

  const handleChangeReciter = (reciterId: string) => {
    setSelectedReciterId(reciterId);
    const reciter = QURAN_RECITERS.find((r) => r.id === reciterId);
    if (reciter) {
      setToastBanner(`تم اختيار القارئ: ${reciter.name} (${reciter.style}).`);
    }
  };

  const handleChangeRescheduleStrategy = (strategy: RescheduleStrategy) => {
    setRescheduleStrategy(strategy);
    const label =
      strategy === 'same_day'
        ? 'في نفس اليوم'
        : strategy === 'next_days'
        ? 'على الأيام التالية'
        : 'توازن ذكي تلقائي';
    setToastBanner(`تم ضبط خطة إعادة جدولة الآيات المتخطاة: ${label}.`);
  };

  const handleDirectZipProjectDownload = async () => {
    try {
      setToastBanner('جاري تنزيل الحزمة الشاملة (qurani-all-in-one-android-ios.zip)...');
      const response = await fetch('/qurani-all-in-one-android-ios.zip', { cache: 'no-store' });
      const arrayBuffer = await response.arrayBuffer();
      const blob = new Blob([arrayBuffer], { type: 'application/zip' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'qurani-all-in-one-android-ios.zip';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(url), 10000);
      setToastBanner('تم تنزيل qurani-all-in-one-android-ios.zip! فك الضغط عنه أو ارفعه إلى GitHub لبناء APK و IPA.');
    } catch {
      const link = document.createElement('a');
      link.href = '/qurani-all-in-one-android-ios.zip';
      link.download = 'qurani-all-in-one-android-ios.zip';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  const handleDirectIosZipDownload = async () => {
    try {
      setToastBanner('جاري تنزيل نسخة آبل الكاملة (qurani-ios-xcode-source.zip) شامل مشروع Xcode وملف بناء IPA...');
      const response = await fetch('/qurani-ios-xcode-source.zip', { cache: 'no-store' });
      if (!response.ok) throw new Error('Download failed');
      const arrayBuffer = await response.arrayBuffer();
      const blob = new Blob([arrayBuffer], { type: 'application/zip' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'qurani-ios-xcode-source.zip';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(url), 10000);
      setToastBanner('تم تنزيل qurani-ios-xcode-source.zip! يحتوي على مشروع Xcode وملف GitHub Actions لبناء .IPA.');
    } catch {
      const link = document.createElement('a');
      link.href = '/qurani-ios-xcode-source.zip';
      link.download = 'qurani-ios-xcode-source.zip';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  const handleCopyExternalDownloadPageUrl = async () => {
    const url =
      typeof window !== 'undefined'
        ? `${window.location.origin}/`
        : '/';
    try {
      await navigator.clipboard.writeText(url);
      setToastBanner('تم نسخ رابط صفحة التحميل الخارجية لمشاركته مع الجميع!');
    } catch {
      setToastBanner(`رابط صفحة التحميل: ${url}`);
    }
  };

  const handleDirectApkFileDownload = async () => {
    try {
      setToastBanner('جاري التحقق من ملف الأندرويد (qurani-android.apk)...');
      const response = await fetch('/qurani-android.apk', { cache: 'no-store' });
      const ctype = (response.headers.get('content-type') || '').toLowerCase();
      if (!response.ok || ctype.includes('text/html')) {
        setToastBanner('ملف qurani-android.apk غير مرفوع بعد — شغّل Build Android APK في GitHub Actions.');
        return;
      }
      const arrayBuffer = await response.arrayBuffer();
      const blob = new Blob([arrayBuffer], {
        type: 'application/vnd.android.package-archive'
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'qurani-android.apk';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(url), 10000);
      setToastBanner('تم تنزيل qurani-android.apk! انسخه لجوالك وثبته مباشرة.');
    } catch {
      setToastBanner('تعذر تحميل qurani-android.apk حالياً — تأكد من بنائه عبر GitHub Actions.');
    }
  };

  const handleInstallMobileApp = async () => {
    if (isInstallable) {
      await installNativePrompt();
    } else if (isIOS) {
      setShowIOSGuideModal(true);
    } else {
      setShowInstallModal(true);
    }
  };

  const accentClasses = ACCENT_PALETTES[accentColor];

  const phoneScreenSurfaceClasses =
    themeMode === 'dark'
      ? 'bg-[#0D1412] text-[#ECF2EF]'
      : themeMode === 'sepia'
      ? 'bg-[#F2EAD8] text-[#231F18]'
      : 'bg-[#F7F5F0] text-[#1A2421]';

  const savedVerseIds = savedVerses.map((s) => s.verseId);
  const isRunningInsideBuiltApk =
    typeof window !== 'undefined' && Boolean(window.__QURANI_FORCE_NATIVE_MOBILE__);

  return (
    <div
      dir="rtl"
      className={
        isDirectMobileMode
          ? 'w-full h-dvh overflow-hidden bg-[#0D1412] text-[#ECF2EF] flex flex-col'
          : 'min-h-dvh bg-[#16211D] text-[#ECF2EF] flex flex-col items-center justify-center sm:py-5 sm:px-4'
      }
    >
      <div
        className={
          isDirectMobileMode
            ? 'w-full h-full flex flex-col overflow-hidden'
            : 'w-full max-w-5xl flex flex-col lg:flex-row items-center justify-center gap-6'
        }
      >
        {/* ================= MOBILE PHONE SCREEN (OR DIRECT FULL-SCREEN NATIVE VIEW) ================= */}
        <div
          className={
            isDirectMobileMode
              ? 'relative w-full h-dvh overflow-hidden flex flex-col bg-[#0D1412]'
              : 'relative w-full sm:w-[400px] h-dvh sm:h-[844px] sm:rounded-[48px] sm:border-[10px] sm:border-[#24342E] sm:shadow-2xl overflow-hidden flex flex-col shrink-0 bg-[#0D1412]'
          }
        >
          {/* Physical Side Power Button on Phone Frame (Only in Desktop Frame Mode) */}
          {!isDirectMobileMode && (
            <button
              type="button"
              onClick={() => handleTriggerScreenWakeLock()}
              title="زر الطاقة: قفل وفتح شاشة الجوال"
              className="hidden sm:flex absolute -left-[14px] top-36 w-1.5 h-16 bg-[#3A5249] rounded-l-md cursor-pointer"
              aria-label="زر قفل وفتح شاشة الجوال"
            />
          )}

          {/* Simulated Phone Status Bar (Only shown when in Desktop Phone Frame Mode) */}
          {!isDirectMobileMode && (
            <div
              className={`px-5 pt-2.5 pb-2 flex items-center justify-between text-[11px] font-bold select-none shrink-0 z-30 ${phoneScreenSurfaceClasses}`}
            >
              <span className="font-mono-tabular">09:41</span>

              <button
                type="button"
                onClick={() => handleTriggerScreenWakeLock()}
                className="px-3 py-1 rounded-full bg-[#111916] text-emerald-300 border border-emerald-500/30 flex items-center gap-1.5 text-[10px] font-bold shadow-xs"
              >
                <Smartphone className="w-3 h-3 text-emerald-400 shrink-0" />
                <span>قرآني · القفل خلال {appLockStatus.formattedRemaining}</span>
              </button>

              <div className="flex items-center gap-1.5">
                <Wifi className="w-3.5 h-3.5" />
                <BatteryCharging className="w-4 h-4" />
              </div>
            </div>
          )}

          {/* Mobile Top App Bar */}
          <header
            className={`px-3 py-2.5 border-b border-[#E2DEC9] dark:border-[#23332D] flex items-center justify-between gap-2 shrink-0 z-20 ${
              isDirectMobileMode ? 'pt-[max(0.625rem,env(safe-area-inset-top))]' : ''
            } ${phoneScreenSurfaceClasses}`}
          >
            <div className="flex items-center gap-2 min-w-0 flex-1">
              <img
                src="/app-logo.png"
                alt="شعار قرآني"
                className="w-8 h-8 rounded-xl object-cover shrink-0 border border-[#D6B16B]/45 shadow-xs"
              />
              <div className="min-w-0 flex-1">
                <div className="text-sm font-bold leading-tight truncate">قرآني</div>
                <div className="text-[10px] text-[#5A6B65] dark:text-[#9AB0A8] truncate">
                  {activeSection === 'phone_apps'
                    ? 'مراقب التطبيقات النشط'
                    : activeSection === 'widgets'
                    ? 'استوديو ويدجت آيفون وأندرويد'
                    : `${khatmaStats.readVersesCount} آية · القفل ${appLockStatus.formattedRemaining}`}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {!isRunningInsideBuiltApk && (
                <button
                  type="button"
                  onClick={() => {
                    setInstallCenterTab('ios');
                    setShowInstallModal(true);
                  }}
                  className="min-h-[34px] px-2 py-1 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-[#0D1412] text-[10px] font-bold flex items-center gap-1 whitespace-nowrap shadow-xs"
                >
                  <Apple className="w-3 h-3 shrink-0" />
                  <span>iOS</span>
                </button>
              )}

              {!isRunningInsideBuiltApk && (
                <button
                  type="button"
                  onClick={() => {
                    setInstallCenterTab('android');
                    setShowInstallModal(true);
                  }}
                  className="min-h-[34px] px-2 py-1 rounded-xl bg-emerald-600 text-white text-[10px] font-bold flex items-center gap-1 whitespace-nowrap shadow-xs"
                >
                  <Download className="w-3 h-3 shrink-0" />
                  <span>APK</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => handleTriggerScreenWakeLock()}
                className={`min-h-[34px] px-2.5 py-1 rounded-xl text-[10px] font-bold text-white flex items-center gap-1 whitespace-nowrap ${accentClasses.bg}`}
              >
                <Power className="w-3 h-3 shrink-0" />
                <span>قفل</span>
              </button>
            </div>
          </header>

          {/* Direct One-Click iOS Safari PWA Guide + External Download Banner (hidden when installed as standalone PWA) */}
          {!isRunningInsideBuiltApk && !isInstalled && (
            <div className={`px-3 pt-2 shrink-0 z-20 ${phoneScreenSurfaceClasses}`}>
              <div className="rounded-2xl bg-[#14221D] text-[#ECF2EF] border border-emerald-400/30 p-2.5 flex items-center justify-between gap-2 shadow-xs">
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  <div className="w-7 h-7 rounded-xl bg-white/15 border border-white/25 flex items-center justify-center text-white shrink-0">
                    <Apple className="w-3.5 h-3.5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-[11px] font-bold text-white truncate">
                      {isIOS ? 'ثبّت «قرآني» بملء الشاشة' : 'تثبيت «قرآني» للجوال'}
                    </div>
                    <div className="text-[10px] text-emerald-300 truncate">
                      مشاركة ← الشاشة الرئيسية
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => setShowIOSGuideModal(true)}
                    className="min-h-[32px] px-2 py-1 rounded-xl bg-white hover:bg-slate-100 text-[#0D1412] font-bold text-[10px] flex items-center gap-1 whitespace-nowrap"
                  >
                    <Apple className="w-3 h-3 shrink-0" />
                    <span>تثبيت</span>
                  </button>
                  <a
                    href="/download.html"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[32px] px-2 py-1 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#0B1410] font-bold text-[10px] flex items-center gap-1 whitespace-nowrap"
                  >
                    <ExternalLink className="w-3 h-3 shrink-0" />
                    <span>تحميل</span>
                  </a>
                </div>
              </div>
            </div>
          )}

          {/* Pre-Lock 1-Minute Warning Push Notification Banner */}
          {(toastBanner || (preLockWarningEnabled && appLockStatus.isPreLockWarningActive)) && (
            <div className={`px-3 pt-2 shrink-0 z-20 ${phoneScreenSurfaceClasses}`}>
              <div
                role="status"
                className="rounded-2xl bg-amber-500/20 border border-amber-600/40 text-[#1A2421] dark:text-[#ECF2EF] px-3 py-2 flex items-center justify-between gap-2 text-[11px] font-bold shadow-xs"
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  <BellRing className="w-4 h-4 text-amber-700 dark:text-amber-300 shrink-0" />
                  <span className="leading-snug break-words">
                    {toastBanner ||
                      `تنبيه قبل القفل بدقيقة: سيُفتح قفل القراءة خلال ${appLockStatus.remainingSeconds} ثانية`}
                  </span>
                </div>
                {toastBanner && (
                  <button
                    type="button"
                    onClick={() => setToastBanner(null)}
                    aria-label="إغلاق الإشعار"
                    className="min-h-[28px] min-w-[28px] rounded-lg flex items-center justify-center shrink-0"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Scrollable Mobile Screen Body */}
          <main
            className={`flex-1 overflow-y-auto overflow-x-hidden px-3 py-3.5 space-y-4 ${phoneScreenSurfaceClasses}`}
          >
            {activeSection === 'dashboard' && (
              <>
                <KhatmaTrackerDashboard
                  khatmaStats={khatmaStats}
                  appLockStatus={appLockStatus}
                  appLockIntervalMinutes={appLockIntervalMinutes}
                  lockDurationSeconds={lockDurationSeconds}
                  isAppTimerPaused={isAppTimerPaused}
                  currentBatchVerses={currentBatchVerses}
                  dailyProgressHistory={dailyHistory}
                  savedVerseIds={savedVerseIds}
                  preferredSource={preferredTafsirSource}
                  selectedReciterId={selectedReciterId}
                  rescheduleStrategy={rescheduleStrategy}
                  quranFontSize={quranFontSize}
                  animationStyle={animationStyle}
                  accentClasses={accentClasses}
                  onTriggerScreenWakeLock={() => handleTriggerScreenWakeLock()}
                  onSimulateOneMinuteWarning={handleSimulateOneMinuteWarning}
                  onTriggerAppIntervalLockNow={() => handleTriggerAppIntervalLockNow()}
                  onOpenExternalAppSimulator={() => setActiveSection('phone_apps')}
                  onTogglePauseAppTimer={() => setIsAppTimerPaused((p) => !p)}
                  onQuickReadSingleVerse={handleQuickReadSingleVerse}
                  onToggleSaveVerse={handleToggleSaveVerse}
                  onInspectVerseInTafsir={handleInspectVerseInTafsir}
                  onAdjustAppLockInterval={handleChangeAppLockInterval}
                  onResetProgressToZero={handleResetKhatmaToZero}
                  onChangeReciter={handleChangeReciter}
                  onChangeRescheduleStrategy={handleChangeRescheduleStrategy}
                  onSimulateSkipAndReschedule={handleSimulateSkipAndReschedule}
                  onCompensateSkippedVersesNow={handleCompensateSkippedVersesNow}
                />
                <CustomizableWidgets
                  khatmaStats={khatmaStats}
                  appLockStatus={appLockStatus}
                  primaryVerse={currentBatchVerses[0]}
                  selectedReciterId={selectedReciterId}
                  savedVerseIds={savedVerseIds}
                  onChangeReciter={handleChangeReciter}
                  onToggleSaveVerse={(id) => handleToggleSaveVerse(id)}
                  onQuickReadSingleVerse={handleQuickReadSingleVerse}
                  onTriggerLockNow={() => handleTriggerAppIntervalLockNow()}
                  onAddLockMinutes={(delta) =>
                    handleChangeAppLockInterval(
                      Math.min(60, Math.max(1, appLockIntervalMinutes + delta))
                    )
                  }
                  onOpenTafsir={handleInspectVerseInTafsir}
                />
              </>
            )}

            {activeSection === 'widgets' && (
              <MobileWidgetsGallery
                khatmaStats={khatmaStats}
                appLockStatus={appLockStatus}
                primaryVerse={currentBatchVerses[0]}
                selectedReciterId={selectedReciterId}
                savedVerseIds={savedVerseIds}
                onChangeReciter={handleChangeReciter}
                onToggleSaveVerse={(id) => handleToggleSaveVerse(id)}
                onQuickReadSingleVerse={handleQuickReadSingleVerse}
                onTriggerLockNow={(platform) => handleTriggerAppIntervalLockNow(undefined, platform)}
                onGoToDashboardWidgets={() => setActiveSection('dashboard')}
              />
            )}

            {activeSection === 'phone_apps' && (
              <ExternalAppSimulator
                appLockStatus={appLockStatus}
                appLockIntervalMinutes={appLockIntervalMinutes}
                onSimulateOneMinuteWarning={handleSimulateOneMinuteWarning}
                onTriggerAppLockNow={(appName, p) => handleTriggerAppIntervalLockNow(appName, p)}
                onTriggerScreenWakeLock={(p) => handleTriggerScreenWakeLock(p)}
                onReturnToQuraniApp={() => setActiveSection('dashboard')}
              />
            )}

            {(activeSection === 'tafsir' || activeSection === 'saved') && (
              <TafsirAndSavedView
                key={activeSection}
                initialSubTab={activeSection === 'saved' ? 'saved_verses' : 'all_and_daily'}
                currentBatchVerses={currentBatchVerses}
                todayReadVerseIds={todayReadVerseIds}
                savedVerses={savedVerses}
                preferredSource={preferredTafsirSource}
                selectedReciterId={selectedReciterId}
                quranFontSize={quranFontSize}
                focusedVerseId={focusedTafsirVerseId}
                accentClasses={accentClasses}
                onChangePreferredSource={setPreferredTafsirSource}
                onChangeReciter={handleChangeReciter}
                onToggleSaveVerse={handleToggleSaveVerse}
                onUpdateSavedNote={handleUpdateSavedNote}
              />
            )}

            {activeSection === 'settings' && (
              <SettingsAndCustomizationView
                appLockIntervalMinutes={appLockIntervalMinutes}
                lockDurationSeconds={lockDurationSeconds}
                versesPerSession={versesPerSession}
                targetKhatmaDays={targetKhatmaDays}
                preLockWarningEnabled={preLockWarningEnabled}
                screenWakeLockEnabled={screenWakeLockEnabled}
                dailyNotificationsEnabled={dailyNotificationsEnabled}
                quietHoursEnabled={quietHoursEnabled}
                selectedReciterId={selectedReciterId}
                rescheduleStrategy={rescheduleStrategy}
                themeMode={themeMode}
                accentColor={accentColor}
                animationStyle={animationStyle}
                quranFontSize={quranFontSize}
                accentClasses={accentClasses}
                onChangeAppLockInterval={handleChangeAppLockInterval}
                onChangeLockDuration={(secs) => {
                  setLockDurationSeconds(secs);
                  setToastBanner(`تم ضبط مدة قفل القراءة الإلزامي إلى ${secs} ثانية.`);
                }}
                onChangeVersesPerSession={(cnt) => {
                  setVersesPerSession(cnt);
                  setToastBanner(`تم ضبط عدد الآيات في كل قفلة إلى ${cnt} آية.`);
                }}
                onChangeTargetKhatmaDays={(days) => {
                  setTargetKhatmaDays(days);
                  setToastBanner(`تم تحديث خطة التختيم الذكية إلى ${days} أيام.`);
                }}
                onChangeReciter={handleChangeReciter}
                onChangeRescheduleStrategy={handleChangeRescheduleStrategy}
                onTogglePreLockWarning={() => setPreLockWarningEnabled((v) => !v)}
                onToggleScreenWakeLock={() => setScreenWakeLockEnabled((v) => !v)}
                onToggleDailyNotifications={() => setDailyNotificationsEnabled((v) => !v)}
                onToggleQuietHours={() => setQuietHoursEnabled((v) => !v)}
                onChangeThemeMode={(mode) => {
                  setThemeMode(mode);
                  setToastBanner(
                    `تم تغيير الثيم إلى الوضع ${
                      mode === 'dark' ? 'الداكن' : mode === 'sepia' ? 'الورقي الدافئ' : 'الفاتح'
                    }.`
                  );
                }}
                onChangeAccentColor={(color) => {
                  setAccentColor(color);
                  setToastBanner('تم تحديث اللون الأساسي للتطبيق.');
                }}
                onChangeAnimationStyle={(style) => {
                  setAnimationStyle(style);
                  setToastBanner('تم تحديث نمط الرسوم المتحركة (Animation).');
                }}
                onChangeQuranFontSize={setQuranFontSize}
                onResetKhatmaToZero={handleResetKhatmaToZero}
                onSendTestNotification={() => {
                  setToastBanner(
                    'إشعار تذكيري: «ورتل القرآن ترتيلًا» — تبقى لك خطوات يسيرة في وردك اليومي.'
                  );
                }}
              />
            )}
          </main>

          {/* Mobile Bottom Navigation Bar */}
          <nav
            aria-label="التنقل السفلي لتطبيق الجوال"
            className={`shrink-0 z-20 bg-white/95 dark:bg-[#111916]/95 border-t border-[#E2DEC9] dark:border-[#23332D] px-2 pt-1.5 ${
              isDirectMobileMode ? 'pb-[max(0.625rem,env(safe-area-inset-bottom))]' : 'pb-2.5'
            }`}
          >
            <div className="grid grid-cols-5 items-center gap-1 max-w-md mx-auto">
              <button
                type="button"
                onClick={() => setActiveSection('dashboard')}
                className={`min-h-[46px] min-w-0 flex flex-col items-center justify-center rounded-xl transition-colors ${
                  activeSection === 'dashboard'
                    ? `${accentClasses.text} font-bold`
                    : 'text-[#5A6B65] dark:text-[#9AB0A8]'
                }`}
              >
                <Home className="w-4 h-4 shrink-0" />
                <span className="text-[10px] mt-0.5 truncate max-w-full">الرئيسية</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveSection('widgets')}
                className={`min-h-[46px] min-w-0 flex flex-col items-center justify-center rounded-xl transition-colors ${
                  activeSection === 'widgets'
                    ? `${accentClasses.text} font-bold`
                    : 'text-[#5A6B65] dark:text-[#9AB0A8]'
                }`}
              >
                <LayoutGrid className="w-4 h-4 shrink-0" />
                <span className="text-[10px] mt-0.5 truncate max-w-full">الودجت</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveSection('tafsir')}
                className={`min-h-[46px] min-w-0 flex flex-col items-center justify-center rounded-xl transition-colors ${
                  activeSection === 'tafsir' || activeSection === 'saved'
                    ? `${accentClasses.text} font-bold`
                    : 'text-[#5A6B65] dark:text-[#9AB0A8]'
                }`}
              >
                <BookOpen className="w-4 h-4 shrink-0" />
                <span className="text-[10px] mt-0.5 truncate max-w-full">التفسير</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveSection('phone_apps')}
                className={`min-h-[46px] min-w-0 flex flex-col items-center justify-center rounded-xl transition-colors ${
                  activeSection === 'phone_apps'
                    ? `${accentClasses.text} font-bold`
                    : 'text-[#5A6B65] dark:text-[#9AB0A8]'
                }`}
              >
                <Layers className="w-4 h-4 shrink-0" />
                <span className="text-[10px] mt-0.5 truncate max-w-full">الأقفال</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveSection('settings')}
                className={`min-h-[46px] min-w-0 flex flex-col items-center justify-center rounded-xl transition-colors ${
                  activeSection === 'settings'
                    ? `${accentClasses.text} font-bold`
                    : 'text-[#5A6B65] dark:text-[#9AB0A8]'
                }`}
              >
                <Settings className="w-4 h-4 shrink-0" />
                <span className="text-[10px] mt-0.5 truncate max-w-full">الإعدادات</span>
              </button>
            </div>

            {!isDirectMobileMode && (
              <div className="w-28 h-1 bg-[#C8C3B4] dark:bg-[#2F423B] rounded-full mx-auto mt-2" />
            )}
          </nav>

          {/* Full-Screen Phone Lock Overlay */}
          <ReadingLockModal
            isOpen={isLockModalOpen}
            triggerReason={lockTriggerReason}
            activeExternalAppName={activeExternalAppName}
            activePlatform={activeLockPlatform}
            verses={currentBatchVerses}
            requiredDurationSeconds={lockDurationSeconds}
            preferredTafsirSource={preferredTafsirSource}
            selectedReciterId={selectedReciterId}
            quranFontSize={quranFontSize}
            animationStyle={animationStyle}
            savedVerseIds={savedVerseIds}
            accentClasses={accentClasses}
            onChangeReciter={handleChangeReciter}
            onCompleteReading={handleCompleteLockReading}
            onEmergencyPostpone={handleEmergencyPostpone}
            onToggleSaveVerse={handleToggleSaveVerse}
            onOpenFullTafsir={handleInspectVerseInTafsir}
          />
        </div>

        {/* ================= DESKTOP / ZIP SOURCE & USB APK CONTROLS ================= */}
        {!isDirectMobileMode && (
          <aside className="hidden lg:flex flex-col justify-between w-80 rounded-3xl bg-[#1D2B26] border border-[#2C4039] p-6 space-y-5 text-[#ECF2EF]">
            <div className="space-y-3">
              <div className="inline-flex items-center gap-2 text-xs font-bold text-amber-300">
                <FolderArchive className="w-4 h-4" />
                <span>الكود المصدري (.ZIP) + حزمة (.APK)</span>
              </div>
              <h2 className="text-xl font-bold leading-snug">
                تطبيق الجوال «قرآني»
              </h2>
              <p className="text-xs text-[#A5BDB4] leading-relaxed">
                يمكنك تحميل المشروع كاملًا بصيغة <strong className="text-amber-300">ZIP</strong> للتعديل على جميع ملفاته، أو تحميل حزمة <strong className="text-emerald-300">APK</strong> لتثبيتها على جوالك.
              </p>

              {/* Hardware Controls to Test Phone Lock & App Lock */}
              <div className="space-y-2 pt-1">
                <div className="text-xs font-bold text-emerald-200">أزرار التحكم والمعاينة:</div>

                <button
                  type="button"
                  onClick={() => handleTriggerScreenWakeLock()}
                  className="w-full min-h-[42px] px-4 py-2 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-2 transition-colors"
                >
                  <Power className="w-4 h-4 shrink-0" />
                  <span>زر الطاقة: قفل وفتح شاشة الجوال</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsDirectMobileMode(true)}
                  className="w-full min-h-[42px] px-4 py-2 rounded-2xl bg-[#263831] hover:bg-[#2F463D] border border-[#39544A] text-white font-bold text-xs flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
                >
                  <Maximize2 className="w-4 h-4 shrink-0 text-emerald-300" />
                  <span>فتح بوضع شاشة الجوال الكامل (بدون حواف)</span>
                </button>
              </div>
            </div>

            {/* Direct Download Apple iOS & Android Card */}
            <div className="rounded-2xl bg-[#141F1B] border border-sky-400/35 p-4 space-y-2.5 shadow-md">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-white">تحميل نسخ آبل وأندرويد</span>
                <span className="text-[10px] px-2 py-0.5 rounded-md bg-sky-500/20 text-sky-300 font-bold font-mono-tabular">
                  iOS + APK
                </span>
              </div>
              <p className="text-[11px] text-[#9AB0A8] leading-relaxed">
                حمّل مشروع <strong className="text-white">آبل (Xcode + Swift)</strong> بصيغة ZIP مع ملف تثبيت الآيفون المباشر، أو نسخة الأندرويد:
              </p>

              <button
                type="button"
                onClick={handleDirectIosZipDownload}
                className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-white hover:bg-slate-100 text-[#0D1412] font-bold text-xs flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
              >
                <Apple className="w-4 h-4 shrink-0" />
                <span>تحميل نسخة آبل .ZIP (Xcode)</span>
              </button>

              <button
                type="button"
                onClick={() => setShowIOSGuideModal(true)}
                className="w-full min-h-[40px] px-4 py-2 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/40 text-sky-200 font-bold text-xs flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
              >
                <Apple className="w-3.5 h-3.5 shrink-0" />
                <span>دليل التثبيت على آيفون (Safari)</span>
              </button>

              <a
                href="/download.html"
                target="_blank"
                rel="noopener noreferrer"
                className="w-full min-h-[42px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
              >
                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                <span>فتح صفحة التحميل الخارجية ↗</span>
              </a>

              <a
                href="/qurani-netlify-ready.zip"
                download="qurani-netlify-ready.zip"
                className="w-full min-h-[42px] px-4 py-2 rounded-xl bg-teal-400 hover:bg-teal-300 text-[#071A17] font-bold text-xs flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
              >
                <FolderArchive className="w-3.5 h-3.5 shrink-0" />
                <span>تحميل حزمة الرفع لـ Netlify (.ZIP)</span>
              </a>
              <p className="text-[10px] text-[#9AB0A8] leading-relaxed text-center">
                جاهزة للسحب والإفلات في <span className="text-teal-300 font-mono-tabular">app.netlify.com/drop</span> (صفحة التحميل + iOS + APK)
              </p>

              <div className="border-t border-white/10 pt-2 space-y-2">
                <button
                  type="button"
                  onClick={handleDirectZipProjectDownload}
                  className="w-full min-h-[40px] px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-[#14120A] font-bold text-xs flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
                >
                  <FolderArchive className="w-4 h-4 shrink-0" />
                  <span>أندرويد + كود المشروع .ZIP</span>
                </button>

                <button
                  type="button"
                  onClick={handleDirectApkFileDownload}
                  className="w-full min-h-[40px] px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#0B1410] font-bold text-xs flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
                >
                  <Download className="w-4 h-4 shrink-0" />
                  <span>تحميل qurani-android.apk</span>
                </button>
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={handleCopyExternalDownloadPageUrl}
                  className="min-h-[38px] px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-emerald-200 font-bold text-[11px] flex items-center justify-center gap-1 whitespace-nowrap"
                >
                  <span>نسخ رابط التحميل</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setInstallCenterTab('ios');
                    setShowInstallModal(true);
                  }}
                  className="min-h-[38px] px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-white font-bold text-[11px] flex items-center justify-center gap-1 whitespace-nowrap"
                >
                  <QrCode className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                  <span>مركز التحميل</span>
                </button>
              </div>
            </div>
          </aside>
        )}
      </div>

      {/* Apple iOS Safari PWA Install Guide Modal */}
      <IOSInstallGuideModal
        isOpen={showIOSGuideModal}
        onClose={() => setShowIOSGuideModal(false)}
      />

      {/* Offline Status Indicator Banner */}
      <OfflineBanner isOnline={isOnline} />

      {/* Apple iOS & Android APK Download Center Modal */}
      <ApkDownloadCenterModal
        isOpen={showInstallModal}
        initialTab={installCenterTab}
        canPromptNativeInstall={isInstallable}
        onClose={() => setShowInstallModal(false)}
        onTriggerNativeInstall={handleInstallMobileApp}
      />
    </div>
  );
}
