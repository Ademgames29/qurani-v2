import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  SlidersHorizontal,
  X,
  Volume2,
  Square,
  RotateCcw,
  Bookmark,
  BookmarkCheck,
  Lock,
  BookOpen,
  Sparkles,
  Check,
  Maximize2,
  Minimize2,
  Headphones
} from 'lucide-react';
import { QuranVerse, QURAN_RECITERS } from '../data/quranData';
import { KhatmaStats, AppLockStatus } from '../utils/quraniLogic';
import { quranAudioManager, AudioPlaybackState } from '../utils/quranAudio';

export type WidgetType =
  | 'daily_verse'
  | 'khatma_ring'
  | 'lock_timer'
  | 'dhikr_counter'
  | 'reciter_player'
  | 'personal_note';

export type WidgetAccent = 'emerald' | 'gold' | 'teal' | 'sky';

export interface CustomWidgetConfig {
  id: string;
  type: WidgetType;
  size: 'half' | 'full';
  title?: string;
  customText?: string;
  dhikrTarget?: number; // 0 = open
  dhikrCount?: number;
  accent?: WidgetAccent;
}

const STORAGE_KEY = 'qurani_custom_widgets_v1';

const DEFAULT_WIDGETS: CustomWidgetConfig[] = [
  {
    id: 'w-dhikr-default',
    type: 'dhikr_counter',
    size: 'half',
    title: 'التسبيح اليومي',
    customText: 'سبحان الله وبحمده',
    dhikrTarget: 33,
    dhikrCount: 0,
    accent: 'emerald'
  },
  {
    id: 'w-timer-default',
    type: 'lock_timer',
    size: 'half',
    title: 'مؤقت القفل الذكي',
    accent: 'gold'
  },
  {
    id: 'w-note-default',
    type: 'personal_note',
    size: 'full',
    title: 'نيتي وهدفي اليوم',
    customText: 'اللهم اجعل القرآن العظيم ربيع قلبي ونور صدري، وأعني على إتمام وردي في وقته.',
    accent: 'teal'
  }
];

const WIDGET_CATALOG: Array<{
  type: WidgetType;
  label: string;
  desc: string;
  defaultSize: 'half' | 'full';
  defaultTitle: string;
  defaultText?: string;
  defaultTarget?: number;
  defaultAccent: WidgetAccent;
}> = [
  {
    type: 'dhikr_counter',
    label: 'مسبحة وذكر مخصص',
    desc: 'عداد لمس تفاعلي مع نص ذكر قابل للتعديل وهدف (33 / 99 / مفتوح)',
    defaultSize: 'half',
    defaultTitle: 'ذكر وتسبيح',
    defaultText: 'أستغفر الله العظيم وأتوب إليه',
    defaultTarget: 33,
    defaultAccent: 'emerald'
  },
  {
    type: 'lock_timer',
    label: 'مؤقت القفل الذكي',
    desc: 'عرض العد التنازلي للقفل مع زر +5 د وقفل فوري',
    defaultSize: 'half',
    defaultTitle: 'القفل الذكي',
    defaultAccent: 'gold'
  },
  {
    type: 'khatma_ring',
    label: 'حلقة إنجاز الختمة',
    desc: 'نسبة الإنجاز اليومية والآيات المتبقية مع زر قراءة آية',
    defaultSize: 'half',
    defaultTitle: 'تقدم الختمة',
    defaultAccent: 'emerald'
  },
  {
    type: 'daily_verse',
    label: 'آية اليوم المفضلة',
    desc: 'بطاقة مدمجة لآيتك الحالية مع استماع وحفظ سريع',
    defaultSize: 'full',
    defaultTitle: 'آية اليوم',
    defaultAccent: 'teal'
  },
  {
    type: 'reciter_player',
    label: 'مشغّل القارئ السريع',
    desc: 'اختر القارئ واستمع للآية الحالية بضغطة واحدة',
    defaultSize: 'full',
    defaultTitle: 'التلاوة السريعة',
    defaultAccent: 'sky'
  },
  {
    type: 'personal_note',
    label: 'هدف أو ملاحظة شخصية',
    desc: 'اكتب نيتك أو دعاءك أو خطتك اليومية وعدّلها في أي وقت',
    defaultSize: 'full',
    defaultTitle: 'ملاحظتي اليومية',
    defaultText: 'سأقرأ بإذن الله وردي اليومي بتدبر وهدوء قبل النوم.',
    defaultAccent: 'gold'
  }
];

const WIDGET_ACCENT_STYLES: Record<
  WidgetAccent,
  { border: string; badge: string; bar: string; ring: string; dot: string }
> = {
  emerald: {
    border: 'border-emerald-500/30',
    badge: 'text-emerald-700 dark:text-emerald-300',
    bar: 'bg-emerald-600 dark:bg-emerald-500',
    ring: '#10b981',
    dot: 'bg-emerald-500'
  },
  gold: {
    border: 'border-[#D6B16B]/40',
    badge: 'text-[#8C621E] dark:text-[#E5B869]',
    bar: 'bg-[#B5832E] dark:bg-[#D6B16B]',
    ring: '#d6b16b',
    dot: 'bg-[#d6b16b]'
  },
  teal: {
    border: 'border-teal-500/35',
    badge: 'text-teal-700 dark:text-teal-300',
    bar: 'bg-teal-600 dark:bg-teal-500',
    ring: '#14b8a6',
    dot: 'bg-teal-500'
  },
  sky: {
    border: 'border-sky-500/35',
    badge: 'text-sky-700 dark:text-sky-300',
    bar: 'bg-sky-600 dark:bg-sky-500',
    ring: '#0ea5e9',
    dot: 'bg-sky-500'
  }
};

interface CustomizableWidgetsProps {
  khatmaStats: KhatmaStats;
  appLockStatus: AppLockStatus;
  primaryVerse?: QuranVerse;
  selectedReciterId: string;
  savedVerseIds: number[];
  onChangeReciter: (reciterId: string) => void;
  onToggleSaveVerse: (verseId: number) => void;
  onQuickReadSingleVerse: (verse: QuranVerse) => void;
  onTriggerLockNow: () => void;
  onAddLockMinutes: (deltaMinutes: number) => void;
  onOpenTafsir: (verse: QuranVerse) => void;
}

export const CustomizableWidgets: React.FC<CustomizableWidgetsProps> = ({
  khatmaStats,
  appLockStatus,
  primaryVerse,
  selectedReciterId,
  savedVerseIds,
  onChangeReciter,
  onToggleSaveVerse,
  onQuickReadSingleVerse,
  onTriggerLockNow,
  onAddLockMinutes,
  onOpenTafsir
}) => {
  const [widgets, setWidgets] = useState<CustomWidgetConfig[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return DEFAULT_WIDGETS;
  });

  const [isEditing, setIsEditing] = useState(false);
  const [showAddDrawer, setShowAddDrawer] = useState(false);
  const [editingWidgetId, setEditingWidgetId] = useState<string | null>(null);
  const [audioState, setAudioState] = useState<AudioPlaybackState>({
    playingVerseId: null,
    reciterId: selectedReciterId,
    isLoading: false,
    error: null
  });

  useEffect(() => {
    return quranAudioManager.subscribe(setAudioState);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(widgets));
    } catch {
      // ignore storage errors
    }
  }, [widgets]);

  const updateWidget = (id: string, patch: Partial<CustomWidgetConfig>) => {
    setWidgets((prev) => prev.map((w) => (w.id === id ? { ...w, ...patch } : w)));
  };

  const removeWidget = (id: string) => {
    setWidgets((prev) => prev.filter((w) => w.id !== id));
    if (editingWidgetId === id) setEditingWidgetId(null);
  };

  const moveWidget = (index: number, direction: -1 | 1) => {
    setWidgets((prev) => {
      const target = index + direction;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [item] = copy.splice(index, 1);
      copy.splice(target, 0, item);
      return copy;
    });
  };

  const addWidget = (type: WidgetType) => {
    const meta = WIDGET_CATALOG.find((c) => c.type === type)!;
    const newWidget: CustomWidgetConfig = {
      id: `w-${type}-${Date.now()}`,
      type,
      size: meta.defaultSize,
      title: meta.defaultTitle,
      customText: meta.defaultText,
      dhikrTarget: meta.defaultTarget,
      dhikrCount: 0,
      accent: meta.defaultAccent
    };
    setWidgets((prev) => [...prev, newWidget]);
    setShowAddDrawer(false);
  };

  const resetDefaults = () => {
    setWidgets(DEFAULT_WIDGETS);
    setEditingWidgetId(null);
  };

  const currentReciter =
    QURAN_RECITERS.find((r) => r.id === selectedReciterId) || QURAN_RECITERS[0];
  const isPlayingPrimary = Boolean(
    primaryVerse && audioState.playingVerseId === primaryVerse.id
  );
  const isPrimarySaved = Boolean(
    primaryVerse && savedVerseIds.includes(primaryVerse.id)
  );

  return (
    <section className="space-y-3" aria-label="الودجت المخصصة">
      {/* Header Row */}
      <div className="flex items-center justify-between gap-2 px-0.5">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-7 h-7 rounded-xl bg-[#14221D] border border-[#D6B16B]/35 flex items-center justify-center shrink-0">
            <Sparkles className="w-3.5 h-3.5 text-[#D6B16B]" />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm font-bold text-[#1A2421] dark:text-[#ECF2EF] leading-tight">
              الودجت المخصصة
            </h2>
            <p className="text-[10px] text-[#5A6B65] dark:text-[#9AB0A8]">
              أضف وعدّل ورتّب بطاقاتك كما تحب
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setIsEditing((v) => !v)}
            className={`min-h-[34px] px-2.5 py-1 rounded-xl border text-[11px] font-bold flex items-center gap-1 transition-colors whitespace-nowrap ${
              isEditing
                ? 'bg-[#1E4D3B] text-white border-transparent'
                : 'bg-white dark:bg-[#15201C] border-[#D8D3C4] dark:border-[#2A3D35] text-[#1A2421] dark:text-[#ECF2EF]'
            }`}
          >
            {isEditing ? (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>تم</span>
              </>
            ) : (
              <>
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>تخصيص</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setShowAddDrawer((v) => !v)}
            className="min-h-[34px] px-2.5 py-1 rounded-xl bg-[#1E4D3B] hover:bg-[#163B2D] text-white text-[11px] font-bold flex items-center gap-1 transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>إضافة</span>
          </button>
        </div>
      </div>

      {/* Add Widget Catalog Drawer */}
      <AnimatePresence>
        {showAddDrawer && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.2 }}
            className="rounded-3xl bg-white dark:bg-[#14201C] border border-[#D6B16B]/40 p-3.5 space-y-2.5 shadow-md"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#1A2421] dark:text-[#ECF2EF]">
                اختر ويدجت لإضافته إلى لوحتك
              </span>
              <button
                type="button"
                onClick={() => setShowAddDrawer(false)}
                className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/10"
                aria-label="إغلاق قائمة الإضافة"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-1.5">
              {WIDGET_CATALOG.map((item) => (
                <button
                  key={item.type}
                  type="button"
                  onClick={() => addWidget(item.type)}
                  className="text-right p-2.5 rounded-2xl bg-[#F7F5F0] dark:bg-[#0F1815] border border-[#E6E2D3] dark:border-[#23332D] hover:border-[#1E4D3B]/50 dark:hover:border-[#D6B16B]/40 transition-colors flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#1A2421] dark:text-[#ECF2EF]">
                      {item.label}
                    </div>
                    <div className="text-[10px] text-[#5A6B65] dark:text-[#9AB0A8] leading-snug">
                      {item.desc}
                    </div>
                  </div>
                  <div className="w-7 h-7 rounded-xl bg-[#1E4D3B]/10 dark:bg-emerald-500/15 text-[#1E4D3B] dark:text-emerald-300 flex items-center justify-center shrink-0">
                    <Plus className="w-4 h-4" />
                  </div>
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Edit Mode Reset Hint */}
      {isEditing && (
        <div className="flex items-center justify-between px-3 py-2 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-[11px] text-amber-900 dark:text-amber-200">
          <span>استخدم الأسهم لإعادة الترتيب، أو بدّل الحجم، أو احذف أي ويدجت.</span>
          <button
            type="button"
            onClick={resetDefaults}
            className="font-bold underline underline-offset-2 shrink-0 mr-2"
          >
            استعادة الافتراضي
          </button>
        </div>
      )}

      {/* Widget Grid */}
      {widgets.length === 0 ? (
        <div className="rounded-3xl bg-white/70 dark:bg-[#15201C]/70 border border-dashed border-[#C8C3B4] dark:border-[#2C4039] p-6 text-center space-y-2">
          <p className="text-xs text-[#5A6B65] dark:text-[#9AB0A8]">
            لا توجد ويدجت مضافة حالياً.
          </p>
          <button
            type="button"
            onClick={() => setShowAddDrawer(true)}
            className="min-h-[38px] px-4 py-1.5 rounded-xl bg-[#1E4D3B] text-white text-xs font-bold inline-flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>إضافة أول ويدجت</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2.5">
          <AnimatePresence mode="popLayout">
            {widgets.map((widget, index) => {
              const accent = widget.accent || 'emerald';
              const style = WIDGET_ACCENT_STYLES[accent];
              const isFull = widget.size === 'full';
              const isSettingsOpen = editingWidgetId === widget.id;

              return (
                <motion.div
                  key={widget.id}
                  layout
                  initial={{ opacity: 0, scale: 0.94 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={{ duration: 0.22 }}
                  className={`${
                    isFull ? 'col-span-2' : 'col-span-1'
                  } rounded-3xl bg-white dark:bg-[#15201C] border ${
                    style.border
                  } p-3.5 shadow-xs flex flex-col justify-between gap-2.5 relative overflow-hidden`}
                >
                  {/* Edit Toolbar Overlay */}
                  {isEditing && (
                    <div className="flex items-center justify-between gap-1 pb-2 border-b border-[#E6E2D3] dark:border-[#23332D]">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => moveWidget(index, -1)}
                          disabled={index === 0}
                          className="w-6 h-6 rounded-lg bg-[#F7F5F0] dark:bg-[#0F1815] flex items-center justify-center disabled:opacity-30"
                          aria-label="تحريك للأعلى"
                        >
                          <ArrowUp className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveWidget(index, 1)}
                          disabled={index === widgets.length - 1}
                          className="w-6 h-6 rounded-lg bg-[#F7F5F0] dark:bg-[#0F1815] flex items-center justify-center disabled:opacity-30"
                          aria-label="تحريك للأسفل"
                        >
                          <ArrowDown className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updateWidget(widget.id, {
                              size: isFull ? 'half' : 'full'
                            })
                          }
                          className="w-6 h-6 rounded-lg bg-[#F7F5F0] dark:bg-[#0F1815] flex items-center justify-center"
                          title={isFull ? 'تصغير لنصف العرض' : 'توسيع لعرض كامل'}
                          aria-label="تغيير الحجم"
                        >
                          {isFull ? (
                            <Minimize2 className="w-3 h-3" />
                          ) : (
                            <Maximize2 className="w-3 h-3" />
                          )}
                        </button>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() =>
                            setEditingWidgetId(isSettingsOpen ? null : widget.id)
                          }
                          className={`px-1.5 h-6 rounded-lg text-[10px] font-bold ${
                            isSettingsOpen
                              ? 'bg-[#1E4D3B] text-white'
                              : 'bg-[#F7F5F0] dark:bg-[#0F1815]'
                          }`}
                        >
                          تعديل
                        </button>
                        <button
                          type="button"
                          onClick={() => removeWidget(widget.id)}
                          className="w-6 h-6 rounded-lg bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center"
                          aria-label="حذف الودجت"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Inline Widget Editor */}
                  {isEditing && isSettingsOpen && (
                    <div className="rounded-2xl bg-[#F7F5F0] dark:bg-[#0F1815] border border-[#E6E2D3] dark:border-[#23332D] p-2.5 space-y-2 text-[11px]">
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-[#5A6B65] dark:text-[#9AB0A8]">
                          عنوان الودجت
                        </label>
                        <input
                          type="text"
                          value={widget.title || ''}
                          onChange={(e) =>
                            updateWidget(widget.id, { title: e.target.value })
                          }
                          className="w-full rounded-xl bg-white dark:bg-[#15201C] border border-[#D8D3C4] dark:border-[#2A3D35] px-2.5 py-1.5 text-xs outline-none"
                        />
                      </div>

                      {(widget.type === 'dhikr_counter' ||
                        widget.type === 'personal_note') && (
                        <div className="space-y-1">
                          <label className="text-[10px] font-bold text-[#5A6B65] dark:text-[#9AB0A8]">
                            {widget.type === 'dhikr_counter'
                              ? 'نص الذكر'
                              : 'النص أو الهدف الشخصي'}
                          </label>
                          <textarea
                            rows={2}
                            value={widget.customText || ''}
                            onChange={(e) =>
                              updateWidget(widget.id, { customText: e.target.value })
                            }
                            className="w-full rounded-xl bg-white dark:bg-[#15201C] border border-[#D8D3C4] dark:border-[#2A3D35] px-2.5 py-1.5 text-xs outline-none resize-none"
                          />
                        </div>
                      )}

                      {widget.type === 'dhikr_counter' && (
                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] text-[#5A6B65] dark:text-[#9AB0A8]">
                            الهدف:
                          </span>
                          {[33, 99, 0].map((targetVal) => (
                            <button
                              key={targetVal}
                              type="button"
                              onClick={() =>
                                updateWidget(widget.id, { dhikrTarget: targetVal })
                              }
                              className={`px-2 py-0.5 rounded-lg text-[10px] font-bold border ${
                                (widget.dhikrTarget ?? 33) === targetVal
                                  ? 'bg-[#1E4D3B] text-white border-transparent'
                                  : 'bg-white dark:bg-[#15201C] border-[#D8D3C4] dark:border-[#2A3D35]'
                              }`}
                            >
                              {targetVal === 0 ? 'مفتوح' : targetVal}
                            </button>
                          ))}
                        </div>
                      )}

                      <div className="flex items-center gap-2 pt-0.5">
                        <span className="text-[10px] text-[#5A6B65] dark:text-[#9AB0A8]">
                          اللون:
                        </span>
                        {(['emerald', 'gold', 'teal', 'sky'] as WidgetAccent[]).map(
                          (colorId) => (
                            <button
                              key={colorId}
                              type="button"
                              onClick={() =>
                                updateWidget(widget.id, { accent: colorId })
                              }
                              aria-label={`اختيار لون ${colorId}`}
                              className={`w-5 h-5 rounded-full ${
                                WIDGET_ACCENT_STYLES[colorId].dot
                              } ${
                                accent === colorId
                                  ? 'ring-2 ring-offset-2 ring-[#1A2421] dark:ring-white dark:ring-offset-[#0F1815]'
                                  : 'opacity-70'
                              }`}
                            />
                          )
                        )}
                      </div>
                    </div>
                  )}

                  {/* -------- WIDGET BODY BY TYPE -------- */}
                  {widget.type === 'dhikr_counter' && (() => {
                    const count = widget.dhikrCount || 0;
                    const target = widget.dhikrTarget ?? 33;
                    const progress =
                      target > 0 ? Math.min(100, Math.round((count / target) * 100)) : 0;
                    const completed = target > 0 && count >= target;

                    return (
                      <div className="flex flex-col justify-between gap-2 h-full">
                        <div className="flex items-center justify-between gap-1">
                          <span className={`text-[10px] font-bold ${style.badge} truncate`}>
                            {widget.title || 'التسبيح اليومي'}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateWidget(widget.id, { dhikrCount: 0 })}
                            className="w-6 h-6 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 flex items-center justify-center text-[#5A6B65] dark:text-[#9AB0A8]"
                            aria-label="تصفير العداد"
                          >
                            <RotateCcw className="w-3 h-3" />
                          </button>
                        </div>

                        <p className="text-[11px] font-medium text-[#1A2421] dark:text-[#ECF2EF] leading-snug line-clamp-2">
                          {widget.customText || 'سبحان الله وبحمده'}
                        </p>

                        {target > 0 && (
                          <div className="w-full h-1.5 rounded-full bg-[#EAE6D7] dark:bg-[#22322C] overflow-hidden">
                            <motion.div
                              className={`h-full rounded-full ${style.bar}`}
                              initial={false}
                              animate={{ width: `${progress}%` }}
                              transition={{ duration: 0.25 }}
                            />
                          </div>
                        )}

                        <motion.button
                          whileTap={{ scale: 0.94 }}
                          type="button"
                          onClick={() =>
                            updateWidget(widget.id, { dhikrCount: count + 1 })
                          }
                          className={`w-full min-h-[38px] rounded-2xl text-white font-bold text-xs flex items-center justify-center gap-1.5 ${style.bar}`}
                        >
                          <span className="font-mono-tabular text-sm">{count}</span>
                          {target > 0 && (
                            <span className="opacity-80 font-mono-tabular text-[11px]">
                              / {target}
                            </span>
                          )}
                          {completed && <Check className="w-3.5 h-3.5" />}
                        </motion.button>
                      </div>
                    );
                  })()}

                  {widget.type === 'lock_timer' && (
                    <div className="flex flex-col justify-between gap-2 h-full">
                      <div className="flex items-center justify-between gap-1">
                        <span className={`text-[10px] font-bold ${style.badge} truncate`}>
                          {widget.title || 'مؤقت القفل الذكي'}
                        </span>
                        <Lock className={`w-3.5 h-3.5 ${style.badge} shrink-0`} />
                      </div>

                      <div className="text-center py-0.5">
                        <div className="text-xl font-bold font-mono-tabular text-[#1A2421] dark:text-[#ECF2EF]">
                          {appLockStatus.formattedRemaining}
                        </div>
                        <div className="text-[10px] text-[#5A6B65] dark:text-[#9AB0A8]">
                          {appLockStatus.isPreLockWarningActive
                            ? 'تنبيه الدقيقة الأخيرة'
                            : 'متبقي للقفل التالي'}
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          onClick={() => onAddLockMinutes(5)}
                          className="min-h-[32px] rounded-xl bg-[#F7F5F0] dark:bg-[#0F1815] border border-[#E6E2D3] dark:border-[#23332D] text-[10px] font-bold"
                        >
                          +5 د
                        </button>
                        <button
                          type="button"
                          onClick={onTriggerLockNow}
                          className={`min-h-[32px] rounded-xl text-white text-[10px] font-bold ${style.bar}`}
                        >
                          قفل الآن
                        </button>
                      </div>
                    </div>
                  )}

                  {widget.type === 'khatma_ring' && (() => {
                    const r = 24;
                    const c = 2 * Math.PI * r;
                    const pct =
                      khatmaStats.readVersesCount === 0
                        ? 0
                        : Math.max(4, Math.min(100, khatmaStats.completionPercentage));
                    const offset = c - (pct / 100) * c;

                    return (
                      <div className="flex flex-col justify-between gap-2 h-full">
                        <span className={`text-[10px] font-bold ${style.badge} truncate`}>
                          {widget.title || 'تقدم الختمة'}
                        </span>

                        <div className="flex items-center justify-center gap-2">
                          <div className="relative w-14 h-14 flex items-center justify-center shrink-0">
                            <svg className="w-full h-full -rotate-90" viewBox="0 0 60 60">
                              <circle
                                cx="30"
                                cy="30"
                                r={r}
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="5"
                                className="text-[#EAE6D7] dark:text-[#22322C]"
                              />
                              <circle
                                cx="30"
                                cy="30"
                                r={r}
                                fill="none"
                                stroke={style.ring}
                                strokeWidth="5"
                                strokeLinecap="round"
                                strokeDasharray={c}
                                strokeDashoffset={offset}
                                className="transition-all duration-500"
                              />
                            </svg>
                            <span className="absolute text-[10px] font-bold font-mono-tabular">
                              {khatmaStats.completionPercentage.toFixed(0)}%
                            </span>
                          </div>
                          <div className="text-[10px] leading-snug text-[#5A6B65] dark:text-[#9AB0A8]">
                            <div>
                              <strong className="text-[#1A2421] dark:text-white font-mono-tabular">
                                {khatmaStats.readVersesCount}
                              </strong>{' '}
                              آية مقروءة
                            </div>
                            <div>
                              متبقي{' '}
                              <strong className="font-mono-tabular">
                                {khatmaStats.remainingVerses}
                              </strong>
                            </div>
                          </div>
                        </div>

                        {primaryVerse && (
                          <button
                            type="button"
                            onClick={() => onQuickReadSingleVerse(primaryVerse)}
                            className={`w-full min-h-[32px] rounded-xl text-white text-[10px] font-bold ${style.bar}`}
                          >
                            +1 آية للختمة
                          </button>
                        )}
                      </div>
                    );
                  })()}

                  {widget.type === 'daily_verse' && primaryVerse && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className={`text-[11px] font-bold ${style.badge}`}>
                          {widget.title || 'آية اليوم'} · {primaryVerse.surahName} ({primaryVerse.ayahNumber})
                        </span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() =>
                              quranAudioManager.togglePlayVerse(
                                primaryVerse,
                                selectedReciterId
                              )
                            }
                            className="w-7 h-7 rounded-xl bg-[#F7F5F0] dark:bg-[#0F1815] border border-[#E6E2D3] dark:border-[#23332D] flex items-center justify-center"
                            aria-label="استماع"
                          >
                            {isPlayingPrimary ? (
                              <Square className="w-3 h-3 fill-current" />
                            ) : (
                              <Volume2 className="w-3.5 h-3.5" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => onToggleSaveVerse(primaryVerse.id)}
                            className="w-7 h-7 rounded-xl bg-[#F7F5F0] dark:bg-[#0F1815] border border-[#E6E2D3] dark:border-[#23332D] flex items-center justify-center"
                            aria-label="حفظ"
                          >
                            {isPrimarySaved ? (
                              <BookmarkCheck className={`w-3.5 h-3.5 ${style.badge}`} />
                            ) : (
                              <Bookmark className="w-3.5 h-3.5" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenTafsir(primaryVerse)}
                            className="w-7 h-7 rounded-xl bg-[#F7F5F0] dark:bg-[#0F1815] border border-[#E6E2D3] dark:border-[#23332D] flex items-center justify-center"
                            aria-label="التفسير"
                          >
                            <BookOpen className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                      <p className="font-quran text-center text-lg leading-[2.1] text-[#141C19] dark:text-[#F3F7F5]">
                        {primaryVerse.textUthmani}
                      </p>
                    </div>
                  )}

                  {widget.type === 'reciter_player' && primaryVerse && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <Headphones className={`w-3.5 h-3.5 ${style.badge} shrink-0`} />
                          <span className={`text-[11px] font-bold ${style.badge} truncate`}>
                            {widget.title || 'التلاوة السريعة'} · {currentReciter.name}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            quranAudioManager.togglePlayVerse(
                              primaryVerse,
                              selectedReciterId
                            )
                          }
                          className={`min-h-[30px] px-3 rounded-xl text-white text-[11px] font-bold flex items-center gap-1 shrink-0 ${style.bar}`}
                        >
                          {isPlayingPrimary ? (
                            <>
                              <Square className="w-3 h-3 fill-current" />
                              <span>إيقاف</span>
                            </>
                          ) : (
                            <>
                              <Volume2 className="w-3.5 h-3.5" />
                              <span>تشغيل</span>
                            </>
                          )}
                        </button>
                      </div>

                      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                        {QURAN_RECITERS.map((r) => {
                          const active = r.id === selectedReciterId;
                          return (
                            <button
                              key={r.id}
                              type="button"
                              onClick={() => {
                                onChangeReciter(r.id);
                                if (isPlayingPrimary) {
                                  quranAudioManager.togglePlayVerse(primaryVerse, r.id);
                                }
                              }}
                              className={`px-2 py-1 rounded-lg text-[10px] font-bold whitespace-nowrap border transition-colors ${
                                active
                                  ? `${style.bar} text-white border-transparent`
                                  : 'bg-[#F7F5F0] dark:bg-[#0F1815] border-[#E6E2D3] dark:border-[#23332D] text-[#5A6B65] dark:text-[#9AB0A8]'
                              }`}
                            >
                              {r.shortName}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {widget.type === 'personal_note' && (
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className={`text-[11px] font-bold ${style.badge}`}>
                          {widget.title || 'ملاحظتي اليومية'}
                        </span>
                        <span className={`w-2 h-2 rounded-full ${style.dot}`} />
                      </div>
                      <p className="text-xs leading-relaxed text-[#2C3A35] dark:text-[#D4E2DC]">
                        {widget.customText || 'اضغط «تخصيص ← تعديل» لكتابة هدفك أو نيتك.'}
                      </p>
                    </div>
                  )}
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}
    </section>
  );
};
