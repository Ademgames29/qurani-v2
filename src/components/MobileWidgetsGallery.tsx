import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Apple,
  Smartphone,
  Volume2,
  Square,
  RotateCcw,
  Bookmark,
  BookmarkCheck,
  Lock,
  ImageDown,
  ShieldCheck,
  Sparkles,
  Check,
  Copy,
  Headphones,
  Plus,
  Moon,
  Clock
} from 'lucide-react';
import { QuranVerse, QURAN_RECITERS } from '../data/quranData';
import { KhatmaStats, AppLockStatus } from '../utils/quraniLogic';
import { quranAudioManager, AudioPlaybackState } from '../utils/quranAudio';
import { syncNativeWidgets, detectNativeWidgetHost } from '../utils/nativeWidgetBridge';

type WidgetOS = 'ios' | 'android';
type WidgetThemeId = 'emerald' | 'gold' | 'midnight' | 'paper';

interface ThemePalette {
  id: WidgetThemeId;
  label: string;
  surface: string;
  surfaceAlt: string;
  text: string;
  muted: string;
  accent: string;
  accentHex: string;
  bgHex1: string;
  bgHex2: string;
  textHex: string;
  border: string;
  swatch: string;
}

const WIDGET_THEMES: ThemePalette[] = [
  {
    id: 'emerald',
    label: 'زمردي',
    surface: 'bg-gradient-to-br from-[#163F2F] to-[#0B2219]',
    surfaceAlt: 'bg-black/25',
    text: 'text-[#F4F8F6]',
    muted: 'text-[#A5C6B7]',
    accent: 'text-[#E5C682]',
    accentHex: '#E5C682',
    bgHex1: '#163F2F',
    bgHex2: '#091B14',
    textHex: '#F4F8F6',
    border: 'border-[#D6B16B]/30',
    swatch: 'bg-[#163F2F]'
  },
  {
    id: 'gold',
    label: 'ذهبي دافئ',
    surface: 'bg-gradient-to-br from-[#3C2D14] to-[#1D1508]',
    surfaceAlt: 'bg-black/25',
    text: 'text-[#FFF7E6]',
    muted: 'text-[#D6C198]',
    accent: 'text-[#F2CE82]',
    accentHex: '#F2CE82',
    bgHex1: '#3C2D14',
    bgHex2: '#181106',
    textHex: '#FFF7E6',
    border: 'border-[#F2CE82]/35',
    swatch: 'bg-[#9A7126]'
  },
  {
    id: 'midnight',
    label: 'كحلي ليلي',
    surface: 'bg-gradient-to-br from-[#162238] to-[#0A101C]',
    surfaceAlt: 'bg-black/25',
    text: 'text-[#EEF4FF]',
    muted: 'text-[#9FB2CF]',
    accent: 'text-[#7DD3FC]',
    accentHex: '#7DD3FC',
    bgHex1: '#162238',
    bgHex2: '#080D17',
    textHex: '#EEF4FF',
    border: 'border-sky-400/30',
    swatch: 'bg-[#1E3A5F]'
  },
  {
    id: 'paper',
    label: 'ورقي فاتح',
    surface: 'bg-gradient-to-br from-[#FAF6EC] to-[#EBE2CD]',
    surfaceAlt: 'bg-[#1E4D3B]/10',
    text: 'text-[#1E2622]',
    muted: 'text-[#55635C]',
    accent: 'text-[#1E4D3B]',
    accentHex: '#1E4D3B',
    bgHex1: '#FAF6EC',
    bgHex2: '#E5DAC0',
    textHex: '#1E2622',
    border: 'border-[#1E4D3B]/25',
    swatch: 'bg-[#EFE6D2]'
  }
];

const DHIKR_PRESETS = [
  'سبحان الله وبحمده',
  'أستغفر الله العظيم',
  'الحمد لله رب العالمين',
  'لا إله إلا الله وحده لا شريك له'
];

interface MobileWidgetsGalleryProps {
  khatmaStats: KhatmaStats;
  appLockStatus: AppLockStatus;
  primaryVerse?: QuranVerse;
  selectedReciterId: string;
  savedVerseIds: number[];
  onChangeReciter: (reciterId: string) => void;
  onToggleSaveVerse: (verseId: number) => void;
  onQuickReadSingleVerse: (verse: QuranVerse) => void;
  onTriggerLockNow: (platform?: WidgetOS) => void;
  onGoToDashboardWidgets: () => void;
}

export const MobileWidgetsGallery: React.FC<MobileWidgetsGalleryProps> = ({
  khatmaStats,
  appLockStatus,
  primaryVerse,
  selectedReciterId,
  savedVerseIds,
  onChangeReciter,
  onToggleSaveVerse,
  onQuickReadSingleVerse,
  onTriggerLockNow,
  onGoToDashboardWidgets
}) => {
  const [os, setOs] = useState<WidgetOS>(() => {
    if (typeof window !== 'undefined') {
      const ua = navigator.userAgent.toLowerCase();
      if (/android/.test(ua)) return 'android';
    }
    return 'ios';
  });
  const [themeId, setThemeId] = useState<WidgetThemeId>(() => {
    try {
      const saved = localStorage.getItem('qurani_widget_theme') as WidgetThemeId | null;
      if (saved && WIDGET_THEMES.some((t) => t.id === saved)) return saved;
    } catch {
      // ignore
    }
    return 'emerald';
  });
  const [tasbihText, setTasbihText] = useState<string>(() => {
    try {
      return localStorage.getItem('qurani_gallery_tasbih_text') || DHIKR_PRESETS[0];
    } catch {
      return DHIKR_PRESETS[0];
    }
  });
  const [tasbihCount, setTasbihCount] = useState<number>(() => {
    try {
      return Number(localStorage.getItem('qurani_gallery_tasbih_count') || 0);
    } catch {
      return 0;
    }
  });
  const [tasbihTarget, setTasbihTarget] = useState<number>(33);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [audioState, setAudioState] = useState<AudioPlaybackState>({
    playingVerseId: null,
    reciterId: selectedReciterId,
    isLoading: false,
    error: null
  });

  useEffect(() => quranAudioManager.subscribe(setAudioState), []);

  useEffect(() => {
    try {
      localStorage.setItem('qurani_widget_theme', themeId);
      localStorage.setItem('qurani_gallery_tasbih_text', tasbihText);
      localStorage.setItem('qurani_gallery_tasbih_count', String(tasbihCount));
    } catch {
      // ignore
    }
    const reciter = QURAN_RECITERS.find((r) => r.id === selectedReciterId) || QURAN_RECITERS[0];
    syncNativeWidgets({
      readVersesCount: khatmaStats.readVersesCount,
      remainingVerses: khatmaStats.remainingVerses,
      completionPercentage: khatmaStats.completionPercentage,
      targetKhatmaDays: khatmaStats.targetKhatmaDays,
      surahName: primaryVerse?.surahName || 'سورة الفاتحة',
      ayahNumber: primaryVerse?.ayahNumber || 1,
      verseText: primaryVerse?.textUthmani || 'وَرَتِّلِ الْقُرْآنَ تَرْتِيلًا',
      tafsirSnippet: primaryVerse?.tafsir.muyassar?.slice(0, 140) || '',
      reciterName: reciter.shortName,
      lockRemainingFormatted: appLockStatus.formattedRemaining,
      lockIntervalMinutes: 15,
      tasbihText,
      tasbihCount,
      tasbihTarget,
      updatedAt: Date.now()
    });
  }, [
    themeId,
    tasbihText,
    tasbihCount,
    tasbihTarget,
    khatmaStats.readVersesCount,
    khatmaStats.remainingVerses,
    khatmaStats.completionPercentage,
    khatmaStats.targetKhatmaDays,
    primaryVerse,
    selectedReciterId,
    appLockStatus.formattedRemaining
  ]);

  const nativeHost = detectNativeWidgetHost();

  const theme = WIDGET_THEMES.find((t) => t.id === themeId) || WIDGET_THEMES[0];
  const currentReciter =
    QURAN_RECITERS.find((r) => r.id === selectedReciterId) || QURAN_RECITERS[0];
  const isPlaying = Boolean(primaryVerse && audioState.playingVerseId === primaryVerse.id);
  const isSaved = Boolean(primaryVerse && savedVerseIds.includes(primaryVerse.id));

  const pct =
    khatmaStats.readVersesCount === 0
      ? 0
      : Math.max(3, Math.min(100, khatmaStats.completionPercentage));

  const copyText = async (key: string, value: string, msg: string) => {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = value;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
      } catch {
        // ignore
      }
      document.body.removeChild(ta);
    }
    setCopiedKey(key);
    setSavedNotice(msg);
    setTimeout(() => {
      setCopiedKey(null);
      setSavedNotice(null);
    }, 2400);
  };

  // Export high-res lock-screen / widget card PNG via HTML5 Canvas (works 100% offline in APK & iOS)
  const exportWidgetWallpaperPng = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = 1920;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const grad = ctx.createLinearGradient(0, 0, 1080, 1920);
    grad.addColorStop(0, theme.bgHex1);
    grad.addColorStop(1, theme.bgHex2);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1080, 1920);

    // Subtle geometric circle halo
    ctx.strokeStyle = theme.accentHex;
    ctx.globalAlpha = 0.14;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(540, 860, 420, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Header brand
    ctx.fillStyle = theme.accentHex;
    ctx.font = 'bold 42px Tajawal, sans-serif';
    ctx.textAlign = 'center';
    ctx.direction = 'rtl';
    ctx.fillText('قرآني — رفيق الختمة والقفل الذكي', 540, 260);

    // Main verse text (word wrap)
    const verseText =
      primaryVerse?.textUthmani || 'وَرَتِّلِ الْقُرْآنَ تَرْتِيلًا';
    ctx.fillStyle = theme.textHex;
    ctx.font = 'bold 68px Amiri, Georgia, serif';
    const words = verseText.split(' ');
    const lines: string[] = [];
    let currentLine = '';
    for (const word of words) {
      const test = currentLine ? `${currentLine} ${word}` : word;
      if (ctx.measureText(test).width > 860) {
        lines.push(currentLine);
        currentLine = word;
      } else {
        currentLine = test;
      }
    }
    if (currentLine) lines.push(currentLine);

    const startY = 820 - ((lines.length - 1) * 115) / 2;
    lines.forEach((ln, i) => {
      ctx.fillText(ln, 540, startY + i * 115);
    });

    // Surah label
    if (primaryVerse) {
      ctx.fillStyle = theme.accentHex;
      ctx.font = '600 38px Tajawal, sans-serif';
      ctx.fillText(
        `${primaryVerse.surahName} · آية ${primaryVerse.ayahNumber}`,
        540,
        startY + lines.length * 115 + 40
      );
    }

    // Bottom stats card
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    const bx = 130;
    const by = 1340;
    const bw = 820;
    const bh = 250;
    const r = 44;
    ctx.beginPath();
    ctx.moveTo(bx + r, by);
    ctx.arcTo(bx + bw, by, bx + bw, by + bh, r);
    ctx.arcTo(bx + bw, by + bh, bx, by + bh, r);
    ctx.arcTo(bx, by + bh, bx, by, r);
    ctx.arcTo(bx, by, bx + bw, by, r);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = theme.accentHex;
    ctx.font = 'bold 46px Tajawal, sans-serif';
    ctx.fillText(`نسبة الختمة: ${khatmaStats.completionPercentage.toFixed(1)}%`, 540, 1435);
    ctx.fillStyle = theme.textHex;
    ctx.font = '500 38px Tajawal, sans-serif';
    ctx.fillText(
      `قرأت ${khatmaStats.readVersesCount} آية · ${tasbihText} (${tasbihCount})`,
      540,
      1525
    );

    // Subtle copyright
    ctx.globalAlpha = 0.65;
    ctx.font = '500 30px Tajawal, sans-serif';
    ctx.fillText('© 2026 Ademgames29', 540, 1810);
    ctx.globalAlpha = 1;

    const dataUrl = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `qurani-widget-${os}-${themeId}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setSavedNotice('تم حفظ بطاقة الويدجت كصورة عالية الدقة في التنزيلات!');
    setTimeout(() => setSavedNotice(null), 2800);
  };

  const widgetDeepLink =
    typeof window !== 'undefined' && !window.location.origin.startsWith('file')
      ? `${window.location.origin}/app.html?mobile=1&platform=${os}`
      : 'app.html?mobile=1';

  const ringRadius = 24;
  const ringCirc = 2 * Math.PI * ringRadius;
  const ringOffset = ringCirc - (pct / 100) * ringCirc;

  return (
    <div className="space-y-3.5 pb-4 overflow-x-hidden">
      {/* Header */}
      <div className="rounded-3xl bg-white dark:bg-[#15201C] border border-[#E2DEC9] dark:border-[#23332D] p-3.5 space-y-3 shadow-xs">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <img
              src="/app-logo.png"
              alt="شعار قرآني"
              className="w-9 h-9 rounded-xl object-cover border border-[#D6B16B]/45 shrink-0"
            />
            <div className="min-w-0">
              <h1 className="text-sm font-bold text-[#1A2421] dark:text-[#ECF2EF] truncate">
                استوديو ويدجت الجوال
              </h1>
              <p className="text-[10px] text-[#5A6B65] dark:text-[#9AB0A8] truncate">
                تصاميم خاصة بالآيفون والأندرويد قابلة للتخصيص والتصدير
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onGoToDashboardWidgets}
            className="min-h-[34px] px-2.5 py-1 rounded-xl bg-[#1E4D3B]/10 dark:bg-emerald-500/15 text-[#1E4D3B] dark:text-emerald-300 text-[10px] font-bold flex items-center gap-1 shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>ودجتاتي</span>
          </button>
        </div>

        {/* OS Switcher */}
        <div className="rounded-2xl bg-[#EAE6D7]/80 dark:bg-[#101916] p-1 grid grid-cols-2 gap-1 border border-[#D8D3C4] dark:border-[#23332D]">
          {(['ios', 'android'] as WidgetOS[]).map((platform) => {
            const active = os === platform;
            return (
              <button
                key={platform}
                type="button"
                onClick={() => setOs(platform)}
                className={`relative min-h-[40px] rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 z-10 transition-colors ${
                  active
                    ? platform === 'ios'
                      ? 'text-[#0B1310]'
                      : 'text-white'
                    : 'text-[#5A6B65] dark:text-[#9AB0A8]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="widget-os-switch"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className={`absolute inset-0 rounded-xl -z-10 shadow-xs ${
                      platform === 'ios' ? 'bg-white' : 'bg-emerald-600'
                    }`}
                  />
                )}
                {platform === 'ios' ? (
                  <>
                    <Apple className="w-4 h-4 shrink-0" />
                    <span>آيفون (iOS)</span>
                  </>
                ) : (
                  <>
                    <Smartphone className="w-4 h-4 shrink-0" />
                    <span>أندرويد</span>
                  </>
                )}
              </button>
            );
          })}
        </div>

        {/* Theme Picker */}
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <span className="text-[11px] font-bold text-[#5A6B65] dark:text-[#9AB0A8]">
            ثيم الويدجت:
          </span>
          <div className="flex items-center gap-1.5 flex-wrap">
            {WIDGET_THEMES.map((t) => {
              const active = t.id === themeId;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setThemeId(t.id)}
                  className={`min-h-[30px] px-2.5 py-1 rounded-xl border text-[10px] font-bold flex items-center gap-1.5 transition-all ${
                    active
                      ? 'border-[#1E4D3B] dark:border-[#D6B16B] bg-[#1E4D3B]/10 dark:bg-[#D6B16B]/15 text-[#1A2421] dark:text-white'
                      : 'border-[#E2DEC9] dark:border-[#23332D] text-[#5A6B65] dark:text-[#9AB0A8]'
                  }`}
                >
                  <span className={`w-3 h-3 rounded-full border border-black/15 ${t.swatch}`} />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Saved / Copied Notice */}
      <AnimatePresence>
        {savedNotice && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className="rounded-2xl bg-emerald-600 text-white px-3 py-2 text-[11px] font-bold text-center shadow-sm"
          >
            {savedNotice}
          </motion.div>
        )}
      </AnimatePresence>

      {/* ==================== iOS WIDGETS SUITE ==================== */}
      <AnimatePresence mode="wait">
        {os === 'ios' ? (
          <motion.div
            key="ios-suite"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.22 }}
            className="space-y-3"
          >
            {/* 1. iOS Lock Screen Live Preview */}
            <section className={`rounded-[30px] ${theme.surface} ${theme.border} border p-4 space-y-3 shadow-md relative overflow-hidden`}>
              <div className="flex items-center justify-between text-[10px]">
                <span className={`font-bold ${theme.accent}`}>ويدجت شاشة القفل (iOS)</span>
                <span className={theme.muted}>Inline · Circular · Rect</span>
              </div>

              <div className="text-center space-y-0.5 py-1">
                <div className={`text-[11px] font-medium ${theme.muted}`}>
                  {primaryVerse ? `${primaryVerse.surahName} · آية ${primaryVerse.ayahNumber}` : '﴿ ورتّل القرآن ترتيلاً ﴾'}
                </div>
                <div className={`text-5xl font-bold font-mono-tabular tracking-tight leading-none ${theme.text}`}>
                  09:41
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 pt-1">
                {/* Circular Ring */}
                <div className={`rounded-2xl ${theme.surfaceAlt} backdrop-blur-sm border ${theme.border} p-2 flex flex-col items-center justify-center`}>
                  <div className="relative w-12 h-12 flex items-center justify-center">
                    <svg className="w-full h-full -rotate-90" viewBox="0 0 60 60">
                      <circle cx="30" cy="30" r={ringRadius} fill="none" stroke="currentColor" strokeWidth="5" className="opacity-20" />
                      <circle cx="30" cy="30" r={ringRadius} fill="none" stroke={theme.accentHex} strokeWidth="5" strokeLinecap="round" strokeDasharray={ringCirc} strokeDashoffset={ringOffset} />
                    </svg>
                    <span className={`absolute text-[10px] font-bold font-mono-tabular ${theme.text}`}>
                      {khatmaStats.completionPercentage.toFixed(0)}%
                    </span>
                  </div>
                  <span className={`text-[9px] mt-0.5 ${theme.muted}`}>الختمة</span>
                </div>

                {/* Rectangular Ayah + Lock */}
                <div className={`col-span-2 rounded-2xl ${theme.surfaceAlt} backdrop-blur-sm border ${theme.border} p-2.5 flex flex-col justify-between`}>
                  <div className="flex items-center justify-between text-[10px]">
                    <span className={`font-bold ${theme.accent}`}>القفل القادم</span>
                    <span className={`font-mono-tabular font-bold ${theme.text}`}>
                      {appLockStatus.formattedRemaining}
                    </span>
                  </div>
                  <p className={`font-quran text-xs leading-relaxed line-clamp-2 ${theme.text}`}>
                    {primaryVerse?.textUthmani || 'وَرَتِّلِ الْقُرْآنَ تَرْتِيلًا'}
                  </p>
                </div>
              </div>
            </section>

            {/* 2. iOS Small 2x2 Grid: Khatma + Interactive Tasbih */}
            <div className="grid grid-cols-2 gap-2.5">
              {/* Small Khatma Squircle */}
              <div className={`rounded-[22px] ${theme.surface} border ${theme.border} p-3 flex flex-col justify-between gap-2 min-h-[146px] shadow-sm min-w-0`}>
                <div className="flex items-center justify-between gap-1">
                  <span className={`text-[10px] font-bold truncate ${theme.accent}`}>صغير · الختمة</span>
                  <img src="/app-logo.png" alt="" className="w-5 h-5 rounded-md object-cover shrink-0" />
                </div>
                <div className="flex flex-col items-center">
                  <span className={`text-2xl font-bold font-mono-tabular ${theme.text}`}>
                    {khatmaStats.readVersesCount}
                  </span>
                  <span className={`text-[10px] ${theme.muted}`}>آية مقروءة</span>
                </div>
                {primaryVerse && (
                  <button
                    type="button"
                    onClick={() => onQuickReadSingleVerse(primaryVerse)}
                    className={`w-full min-h-[30px] rounded-xl ${theme.surfaceAlt} border ${theme.border} text-[10px] font-bold ${theme.text}`}
                  >
                    +1 آية الآن
                  </button>
                )}
              </div>

              {/* Small Interactive Tasbih Squircle */}
              <div className={`rounded-[22px] ${theme.surface} border ${theme.border} p-3 flex flex-col justify-between gap-2 min-h-[146px] shadow-sm min-w-0`}>
                <div className="flex items-center justify-between gap-1">
                  <span className={`text-[10px] font-bold truncate ${theme.accent}`}>مسبحة لمس</span>
                  <button
                    type="button"
                    onClick={() => setTasbihCount(0)}
                    className={`${theme.muted} hover:opacity-100 shrink-0`}
                    aria-label="تصفير المسبحة"
                  >
                    <RotateCcw className="w-3 h-3" />
                  </button>
                </div>
                <p className={`text-[10px] font-medium leading-snug text-center line-clamp-2 ${theme.text}`}>
                  {tasbihText}
                </p>
                <motion.button
                  whileTap={{ scale: 0.93 }}
                  type="button"
                  onClick={() => setTasbihCount((c) => c + 1)}
                  className={`w-full min-h-[34px] rounded-xl ${theme.surfaceAlt} border ${theme.border} font-mono-tabular text-xs font-bold ${theme.accent}`}
                >
                  {tasbihCount} / {tasbihTarget}
                </motion.button>
              </div>
            </div>

            {/* 3. iOS Medium 4x2: Daily Verse + Audio */}
            {primaryVerse && (
              <div className={`rounded-[22px] ${theme.surface} border ${theme.border} p-3.5 space-y-2.5 shadow-sm`}>
                <div className="flex items-center justify-between gap-2">
                  <span className={`text-[10px] font-bold ${theme.accent} truncate`}>
                    متوسط (4×2) · {primaryVerse.surahName}
                  </span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => quranAudioManager.togglePlayVerse(primaryVerse, selectedReciterId)}
                      className={`w-7 h-7 rounded-xl ${theme.surfaceAlt} border ${theme.border} flex items-center justify-center ${theme.text}`}
                      aria-label="تشغيل التلاوة"
                    >
                      {isPlaying ? <Square className="w-3 h-3 fill-current" /> : <Volume2 className="w-3.5 h-3.5" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleSaveVerse(primaryVerse.id)}
                      className={`w-7 h-7 rounded-xl ${theme.surfaceAlt} border ${theme.border} flex items-center justify-center ${isSaved ? theme.accent : theme.text}`}
                      aria-label="حفظ الآية"
                    >
                      {isSaved ? <BookmarkCheck className="w-3.5 h-3.5" /> : <Bookmark className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>
                <p className={`font-quran text-center text-lg leading-[2.05] ${theme.text}`}>
                  {primaryVerse.textUthmani}
                </p>
              </div>
            )}

            {/* 4. iOS StandBy Night Mode Preview */}
            <div className="rounded-[24px] bg-[#060908] border border-amber-500/30 p-3.5 flex items-center justify-between gap-3 shadow-sm">
              <div className="space-y-1 min-w-0 flex-1">
                <div className="flex items-center gap-1 text-[10px] font-bold text-amber-400">
                  <Moon className="w-3 h-3 shrink-0" />
                  <span>وضع StandBy الليلي (آيفون)</span>
                </div>
                <p className="font-quran text-sm text-amber-100/90 leading-relaxed line-clamp-2">
                  {primaryVerse?.textUthmani || 'أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ'}
                </p>
              </div>
              <div className="text-left shrink-0">
                <div className="text-2xl font-bold font-mono-tabular text-amber-400 leading-none">
                  09:41
                </div>
                <div className="text-[9px] text-amber-200/70 font-mono-tabular mt-1">
                  {khatmaStats.completionPercentage.toFixed(0)}% ختمة
                </div>
              </div>
            </div>
          </motion.div>
        ) : (
          /* ==================== ANDROID MATERIAL YOU WIDGETS SUITE ==================== */
          <motion.div
            key="android-suite"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.22 }}
            className="space-y-3"
          >
            {/* 1. Material You Pill Khatma Bar */}
            <section className={`rounded-full ${theme.surface} border ${theme.border} px-4 py-2.5 flex items-center justify-between gap-2.5 shadow-sm`}>
              <div className="flex items-center gap-2 min-w-0 flex-1">
                <img src="/app-logo.png" alt="" className="w-8 h-8 rounded-full object-cover border border-[#D6B16B]/40 shrink-0" />
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center justify-between text-[10px]">
                    <span className={`font-bold truncate ${theme.text}`}>ختمة قرآني (Material You)</span>
                    <span className={`font-mono-tabular font-bold shrink-0 ${theme.accent}`}>
                      {khatmaStats.completionPercentage.toFixed(1)}%
                    </span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-black/25 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{ width: `${pct}%`, backgroundColor: theme.accentHex }}
                    />
                  </div>
                </div>
              </div>
              {primaryVerse && (
                <button
                  type="button"
                  onClick={() => onQuickReadSingleVerse(primaryVerse)}
                  className={`min-h-[32px] px-3 rounded-full ${theme.surfaceAlt} border ${theme.border} text-[10px] font-bold shrink-0 ${theme.text}`}
                >
                  +1
                </button>
              )}
            </section>

            {/* 2. Android 4x2 Auto-Lock + Shield Card */}
            <section className={`rounded-[28px] ${theme.surface} border ${theme.border} p-4 space-y-3 shadow-sm`}>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <div className={`w-8 h-8 rounded-2xl ${theme.surfaceAlt} border ${theme.border} flex items-center justify-center shrink-0`}>
                    <ShieldCheck className={`w-4 h-4 ${theme.accent}`} />
                  </div>
                  <div className="min-w-0">
                    <div className={`text-xs font-bold truncate ${theme.text}`}>درع القفل التلقائي (Android)</div>
                    <div className={`text-[10px] truncate ${theme.muted}`}>واتساب · يوتيوب · إنستغرام</div>
                  </div>
                </div>
                <span className={`font-mono-tabular text-base font-bold shrink-0 ${theme.accent}`}>
                  {appLockStatus.formattedRemaining}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => onTriggerLockNow('android')}
                  className="min-h-[38px] px-3 rounded-full bg-emerald-500 hover:bg-emerald-400 text-[#06150E] text-[11px] font-bold flex items-center justify-center gap-1.5"
                >
                  <Lock className="w-3.5 h-3.5 shrink-0" />
                  <span>قفل الآن</span>
                </button>
                <div className={`min-h-[38px] px-3 rounded-full ${theme.surfaceAlt} border ${theme.border} text-[11px] font-bold flex items-center justify-center gap-1.5 ${theme.text}`}>
                  <Clock className="w-3.5 h-3.5 shrink-0" />
                  <span>Overlay نشط</span>
                </div>
              </div>
            </section>

            {/* 3. Android 2x2 Material Tiles */}
            <div className="grid grid-cols-2 gap-2.5">
              {/* Tasbih Material Tile */}
              <div className={`rounded-[28px] ${theme.surface} border ${theme.border} p-3 flex flex-col justify-between gap-2 min-h-[148px] shadow-sm min-w-0`}>
                <div className="flex items-center justify-between gap-1">
                  <span className={`text-[10px] font-bold truncate ${theme.accent}`}>مسبحة أندرويد</span>
                  <button
                    type="button"
                    onClick={() => setTasbihTarget((t) => (t === 33 ? 99 : 33))}
                    className={`text-[9px] font-mono-tabular font-bold px-1.5 py-0.5 rounded-full ${theme.surfaceAlt} ${theme.text} shrink-0`}
                  >
                    {tasbihTarget}
                  </button>
                </div>
                <p className={`text-[10px] text-center leading-snug line-clamp-2 ${theme.text}`}>
                  {tasbihText}
                </p>
                <motion.button
                  whileTap={{ scale: 0.93 }}
                  type="button"
                  onClick={() => setTasbihCount((c) => c + 1)}
                  className="w-full min-h-[36px] rounded-full bg-emerald-500 text-[#06150E] text-xs font-bold font-mono-tabular"
                >
                  {tasbihCount}
                </motion.button>
              </div>

              {/* Verse Snapshot Material Tile */}
              <div className={`rounded-[28px] ${theme.surface} border ${theme.border} p-3 flex flex-col justify-between gap-2 min-h-[148px] shadow-sm min-w-0`}>
                <div className="flex items-center justify-between gap-1">
                  <span className={`text-[10px] font-bold truncate ${theme.accent}`}>آية اليوم</span>
                  <Sparkles className={`w-3.5 h-3.5 shrink-0 ${theme.accent}`} />
                </div>
                <p className={`font-quran text-xs text-center leading-relaxed line-clamp-3 ${theme.text}`}>
                  {primaryVerse?.textUthmani || 'وَرَتِّلِ الْقُرْآنَ تَرْتِيلًا'}
                </p>
                <span className={`text-[9px] text-center truncate ${theme.muted}`}>
                  {primaryVerse?.surahName || 'سورة المزمل'}
                </span>
              </div>
            </div>

            {/* 4. Android Media Player Widget */}
            {primaryVerse && (
              <div className={`rounded-[28px] ${theme.surface} border ${theme.border} p-3.5 space-y-2.5 shadow-sm`}>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <Headphones className={`w-4 h-4 shrink-0 ${theme.accent}`} />
                    <div className="min-w-0">
                      <div className={`text-xs font-bold truncate ${theme.text}`}>
                        {currentReciter.name}
                      </div>
                      <div className={`text-[10px] truncate ${theme.muted}`}>
                        {primaryVerse.surahName} · آية {primaryVerse.ayahNumber}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => quranAudioManager.togglePlayVerse(primaryVerse, selectedReciterId)}
                    className="min-h-[36px] px-3.5 rounded-full bg-emerald-500 text-[#06150E] text-[11px] font-bold flex items-center gap-1 shrink-0"
                  >
                    {isPlaying ? <Square className="w-3 h-3 fill-current" /> : <Volume2 className="w-3.5 h-3.5" />}
                    <span>{isPlaying ? 'إيقاف' : 'تشغيل'}</span>
                  </button>
                </div>

                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                  {QURAN_RECITERS.map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => onChangeReciter(r.id)}
                      className={`px-2.5 py-1 rounded-full text-[10px] font-bold whitespace-nowrap shrink-0 border transition-colors ${
                        r.id === selectedReciterId
                          ? 'bg-emerald-500 text-[#06150E] border-transparent'
                          : `${theme.surfaceAlt} ${theme.border} ${theme.text}`
                      }`}
                    >
                      {r.shortName}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Edit Tasbih Preset Text */}
      <div className="rounded-3xl bg-white dark:bg-[#15201C] border border-[#E2DEC9] dark:border-[#23332D] p-3.5 space-y-2.5 shadow-xs">
        <div className="text-xs font-bold text-[#1A2421] dark:text-[#ECF2EF]">
          تخصيص نص الذكر في الودجت
        </div>
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {DHIKR_PRESETS.map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => setTasbihText(preset)}
              className={`px-2.5 py-1 rounded-xl border text-[10px] font-bold whitespace-nowrap shrink-0 ${
                tasbihText === preset
                  ? 'bg-[#1E4D3B] text-white border-transparent'
                  : 'bg-[#F7F5F0] dark:bg-[#101916] border-[#E2DEC9] dark:border-[#23332D] text-[#5A6B65] dark:text-[#9AB0A8]'
              }`}
            >
              {preset}
            </button>
          ))}
        </div>
        <input
          type="text"
          value={tasbihText}
          onChange={(e) => setTasbihText(e.target.value)}
          placeholder="أو اكتب ذكرك الخاص هنا..."
          className="w-full rounded-xl bg-[#F7F5F0] dark:bg-[#101916] border border-[#D8D3C4] dark:border-[#2A3D35] px-3 py-2 text-xs outline-none text-[#1A2421] dark:text-[#ECF2EF]"
        />
      </div>

      {/* Real Native OS Home-Screen Widgets Info & Downloads */}
      <div className="rounded-3xl bg-white dark:bg-[#15201C] border border-[#D6B16B]/45 p-3.5 space-y-2.5 shadow-xs">
        <div className="flex items-center justify-between gap-2">
          <div className="text-xs font-bold text-[#1A2421] dark:text-[#ECF2EF]">
            إضافة الويدجت على الشاشة الرئيسية للجوال
          </div>
          <span className="text-[9px] font-bold px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 shrink-0">
            {nativeHost === 'web' ? 'معاينة + مزامنة جاهزة' : 'مربوط بالنظام'}
          </span>
        </div>

        <p className="text-[11px] text-[#5A6B65] dark:text-[#9AB0A8] leading-relaxed">
          {os === 'ios'
            ? 'لإضافة ويدجت حقيقية على آيفون (ضغط مطوّل على الشاشة ← + ← قرآني)، تمت إضافة امتداد WidgetKit الكامل (صغير، متوسط، كبير، شاشة القفل، وزر تسبيح تفاعلي iOS 17+) داخل مشروع Xcode المرفق مع ملف بناء تلقائي عبر GitHub Actions.'
            : 'لإضافة 4 ويدجت أصلية على شاشة أندرويد (الختمة 4×2، آية اليوم 4×2، المسبحة التفاعلية 2×2، عداد القفل 2×1)، تمت إضافة كود AppWidgetProvider الأصلي بالكامل مع ملف بناء تلقائي عبر GitHub Actions.'}
        </p>

        <div className="grid grid-cols-1 gap-2">
          <a
            href={os === 'ios' ? '/qurani-ios-xcode-source.zip' : '/qurani-all-in-one-android-ios.zip'}
            download={os === 'ios' ? 'qurani-ios-xcode-source.zip' : 'qurani-all-in-one-android-ios.zip'}
            className="w-full min-h-[42px] px-3 py-2 rounded-2xl bg-[#1E4D3B] hover:bg-[#163B2D] text-white text-xs font-bold flex items-center justify-center gap-2 transition-colors text-center leading-snug"
          >
            {os === 'ios' ? <Apple className="w-4 h-4 shrink-0" /> : <Smartphone className="w-4 h-4 shrink-0" />}
            <span>
              {os === 'ios'
                ? 'تحميل مشروع آبل مع WidgetKit الأصلي (.ZIP)'
                : 'تحميل مشروع أندرويد مع 4 ويدجت أصلية (.ZIP)'}
            </span>
          </a>

          <button
            type="button"
            onClick={exportWidgetWallpaperPng}
            className="w-full min-h-[40px] px-4 py-2 rounded-2xl bg-[#F7F5F0] dark:bg-[#101916] border border-[#D8D3C4] dark:border-[#2A3D35] text-xs font-bold flex items-center justify-center gap-2 text-[#1A2421] dark:text-[#ECF2EF]"
          >
            <ImageDown className="w-4 h-4 shrink-0" />
            <span>حفظ بطاقة الويدجت كخلفية / صورة (PNG)</span>
          </button>

          <button
            type="button"
            onClick={() =>
              copyText(
                'widget-link',
                widgetDeepLink,
                'تم نسخ رابط فتح الودجت والتطبيق!'
              )
            }
            className="w-full min-h-[38px] px-4 py-2 rounded-2xl bg-[#F7F5F0] dark:bg-[#101916] border border-[#D8D3C4] dark:border-[#2A3D35] text-[11px] font-bold flex items-center justify-center gap-1.5 text-[#5A6B65] dark:text-[#9AB0A8]"
          >
            {copiedKey === 'widget-link' ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-600" />
                <span>تم نسخ الرابط!</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {os === 'ios'
                    ? 'نسخ رابط التشغيل لويدجت الآيفون'
                    : 'نسخ رابط التشغيل السريع للأندرويد'}
                </span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
