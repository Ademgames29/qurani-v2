import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import {
  Lock,
  ShieldAlert,
  Bookmark,
  BookmarkCheck,
  BookOpen,
  CheckCircle2,
  Clock,
  Sparkles,
  Volume2,
  Square,
  Smartphone,
  FastForward,
  Headphones
} from 'lucide-react';
import {
  QuranVerse,
  TafsirSources,
  AUTHENTIC_TAFSIR_SOURCES,
  QURAN_RECITERS
} from '../data/quranData';
import { evaluateReadingGate, AnimationStyleId } from '../utils/quraniLogic';
import { quranAudioManager, AudioPlaybackState } from '../utils/quranAudio';

interface ReadingLockModalProps {
  isOpen: boolean;
  triggerReason: 'screen_wake' | 'app_interval' | 'manual';
  activeExternalAppName?: string | null;
  activePlatform?: 'ios' | 'android' | null;
  verses: QuranVerse[];
  requiredDurationSeconds: number;
  preferredTafsirSource: keyof TafsirSources;
  selectedReciterId: string;
  quranFontSize: number;
  animationStyle: AnimationStyleId;
  savedVerseIds: number[];
  accentClasses: {
    bg: string;
    bgSoft: string;
    text: string;
    border: string;
    ring: string;
  };
  onChangeReciter: (reciterId: string) => void;
  onCompleteReading: (versesRead: QuranVerse[]) => void;
  onEmergencyPostpone: (versesPostponed: QuranVerse[]) => void;
  onToggleSaveVerse: (verseId: number, note?: string) => void;
  onOpenFullTafsir: (verse: QuranVerse) => void;
}

export const ReadingLockModal: React.FC<ReadingLockModalProps> = ({
  isOpen,
  triggerReason,
  activeExternalAppName,
  activePlatform,
  verses,
  requiredDurationSeconds,
  preferredTafsirSource,
  selectedReciterId,
  quranFontSize,
  animationStyle,
  savedVerseIds,
  accentClasses,
  onChangeReciter,
  onCompleteReading,
  onEmergencyPostpone,
  onToggleSaveVerse,
  onOpenFullTafsir
}) => {
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [expandedTafsirIds, setExpandedTafsirIds] = useState<number[]>([]);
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
    if (!isOpen) {
      setElapsedSeconds(0);
      setExpandedTafsirIds([]);
      quranAudioManager.stop();
      return;
    }

    const interval = setInterval(() => {
      setElapsedSeconds((prev) => {
        if (prev >= requiredDurationSeconds) {
          return requiredDurationSeconds;
        }
        return prev + 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [isOpen, requiredDurationSeconds]);

  if (!isOpen) return null;

  const gateStatus = evaluateReadingGate(elapsedSeconds, requiredDurationSeconds);
  const activeSourceMeta =
    AUTHENTIC_TAFSIR_SOURCES.find((s) => s.id === preferredTafsirSource) ||
    AUTHENTIC_TAFSIR_SOURCES[0];
  const currentReciter =
    QURAN_RECITERS.find((r) => r.id === selectedReciterId) || QURAN_RECITERS[0];

  const toggleVerseTafsir = (id: number) => {
    setExpandedTafsirIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleListenVerse = (verse: QuranVerse) => {
    quranAudioManager.togglePlayVerse(verse, selectedReciterId);
  };

  const triggerLabel =
    triggerReason === 'screen_wake'
      ? 'شاشة قفل الجوال القرآنية'
      : triggerReason === 'app_interval'
      ? activeExternalAppName
        ? `قفل القراءة أثناء تصفح (${activeExternalAppName})`
        : 'قفل التطبيقات الدوري (15 دقيقة)'
      : 'جلسة الورد القرآني المتسلسل';

  return (
    <motion.div
      dir="rtl"
      initial={{ opacity: 0, scale: 0.985 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.25 }}
      className="absolute inset-0 z-50 bg-[#0D1412] text-[#F7F5F0] flex flex-col justify-between overflow-hidden select-none"
      role="dialog"
      aria-modal="true"
      aria-label="شاشة قفل الجوال القرآنية"
    >
      {/* Top Phone Lock Screen Clock & Header */}
      <div className="px-4 pt-3 pb-2.5 safe-pt bg-[#121C18] border-b border-white/10 space-y-2 shrink-0">
        <div className="flex flex-col items-center text-center">
          <div className="flex items-center gap-2 mb-1">
            <img
              src="/app-logo.png"
              alt="شعار قرآني"
              className="w-7 h-7 rounded-lg object-cover border border-[#D6B16B]/40 shadow-sm"
            />
            <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-300">
              <Lock className="w-3.5 h-3.5" />
              <span>{triggerLabel}</span>
            </div>
          </div>
          <div className="text-2xl font-bold font-mono-tabular tracking-tight text-white">
            09:41
          </div>
          <div className="text-[11px] text-[#9AB0A8]">
            {verses[0]?.surahName} · الجزء {verses[0]?.juz} · صفحة {verses[0]?.page}
            {activePlatform ? ` · ${activePlatform === 'ios' ? 'iOS Shortcuts' : 'Android Overlay'}` : ''}
          </div>
        </div>

        {/* Mandatory Countdown Progress Bar */}
        <div className="rounded-2xl bg-white/5 border border-white/10 p-2.5 flex items-center justify-between gap-2.5">
          <div className="flex-1 space-y-1">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-[#C6D6D0] font-medium">
                {gateStatus.canUnlockReadingGate
                  ? 'اكتمل زمن القراءة — يمكنك فتح الجوال'
                  : 'اقرأ الآيات لفتح قفل الجوال'}
              </span>
              <span className="font-mono-tabular font-bold text-emerald-300">
                {gateStatus.canUnlockReadingGate
                  ? 'جاهز للفتح'
                  : `${gateStatus.remainingLockSeconds} ثانية`}
              </span>
            </div>
            <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
              <div
                className="h-full bg-emerald-500 transition-all duration-500 rounded-full"
                style={{ width: `${gateStatus.progressPercent}%` }}
              />
            </div>
          </div>

          <div
            className={`w-9 h-9 rounded-xl flex items-center justify-center font-mono-tabular text-xs font-bold shrink-0 ${
              gateStatus.canUnlockReadingGate
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                : 'bg-amber-500/15 text-amber-200 border border-amber-400/30'
            }`}
          >
            {gateStatus.progressPercent}%
          </div>
        </div>

        {/* Reciter Selector Strip inside Lock Screen */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
          <div className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-300 shrink-0 pl-1">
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
                  if (audioState.playingVerseId !== null) {
                    const playingVerse = verses.find((v) => v.id === audioState.playingVerseId);
                    if (playingVerse) {
                      quranAudioManager.togglePlayVerse(playingVerse, reciter.id);
                    }
                  }
                }}
                className={`min-h-[26px] px-2 py-0.5 rounded-lg text-[10px] font-bold whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-emerald-600 text-white'
                    : 'bg-white/5 text-[#B6CCC3] hover:bg-white/10'
                }`}
              >
                {reciter.name}
              </button>
            );
          })}
        </div>
      </div>

      {/* Scrollable Sequential Verses inside Phone Lock Screen */}
      <div className="flex-1 overflow-y-auto px-3.5 py-3 space-y-3">
        {audioState.error && (
          <div className="rounded-xl bg-amber-500/20 border border-amber-400/40 px-3 py-2 text-[11px] text-amber-200 font-bold">
            {audioState.error}
          </div>
        )}

        {verses.map((verse) => {
          const isSaved = savedVerseIds.includes(verse.id);
          const isTafsirOpen = expandedTafsirIds.includes(verse.id);
          const isPlayingThis = audioState.playingVerseId === verse.id;

          return (
            <div
              key={verse.id}
              className={`rounded-2xl bg-[#16241F] border border-[#283E36] p-3.5 space-y-3 ${
                animationStyle === 'breathing' ? 'animate-calm-breathe' : ''
              }`}
            >
              {/* Verse Card Top Bar */}
              <div className="flex items-center justify-between gap-1.5 flex-wrap">
                <span className="text-[11px] font-bold text-emerald-300 min-w-0 truncate">
                  {verse.surahName} · آية {verse.ayahNumber}
                </span>

                <div className="flex items-center gap-1.5 flex-wrap shrink-0">
                  <button
                    type="button"
                    onClick={() => handleListenVerse(verse)}
                    aria-label={`استماع للآية ${verse.ayahNumber} بصوت ${currentReciter.name}`}
                    className={`min-h-[34px] px-2.5 py-1 rounded-xl border text-[11px] font-bold flex items-center gap-1 transition-colors ${
                      isPlayingThis
                        ? 'bg-emerald-600 border-emerald-400 text-white'
                        : 'bg-white/5 hover:bg-white/10 border-white/10 text-[#E2ECE8]'
                    }`}
                  >
                    {isPlayingThis ? (
                      <>
                        <Square className="w-3 h-3 fill-current shrink-0" />
                        <span>إيقاف ({currentReciter.shortName})</span>
                      </>
                    ) : (
                      <>
                        <Volume2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        <span>استماع ({currentReciter.shortName})</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => onToggleSaveVerse(verse.id)}
                    aria-label={
                      isSaved
                        ? `إزالة الآية ${verse.ayahNumber} من آياتي المحفوظة`
                        : `حفظ الآية ${verse.ayahNumber} في آياتي المحفوظة`
                    }
                    className={`min-h-[34px] px-2.5 py-1 rounded-xl text-[11px] font-bold flex items-center gap-1 transition-colors ${
                      isSaved
                        ? 'bg-amber-500/20 border border-amber-400/50 text-amber-200'
                        : 'bg-white/5 hover:bg-white/10 border border-white/10 text-[#E2ECE8]'
                    }`}
                  >
                    {isSaved ? (
                      <>
                        <BookmarkCheck className="w-3.5 h-3.5 text-amber-300 shrink-0" />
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

              {/* Quranic Text */}
              <p
                className="font-quran text-center text-[#FAF8F5] py-1 leading-[2.15]"
                style={{ fontSize: `${Math.min(26, quranFontSize)}px` }}
              >
                {verse.textUthmani}
              </p>

              {/* Quick Tafsir & Ruling Actions inside Lock Screen */}
              <div className="pt-2 border-t border-white/10 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => toggleVerseTafsir(verse.id)}
                  className="text-[11px] font-bold text-emerald-300 hover:text-emerald-200 flex items-center gap-1"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>
                    {isTafsirOpen ? 'إخفاء الشرح والحكم' : `الشرح (${activeSourceMeta.name})`}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => onOpenFullTafsir(verse)}
                  className="text-[11px] text-[#A8BEB6] hover:text-white flex items-center gap-1"
                >
                  <Sparkles className="w-3 h-3 text-amber-300" />
                  <span>التفسير الشامل</span>
                </button>
              </div>

              {isTafsirOpen && (
                <div className="rounded-xl bg-black/35 border border-white/10 p-3 space-y-2 text-xs leading-relaxed">
                  <div>
                    <span className="font-bold text-emerald-300">{activeSourceMeta.name}: </span>
                    <span className="text-[#E2ECE8]">{verse.tafsir[preferredTafsirSource]}</span>
                  </div>
                  <div className="pt-1.5 border-t border-white/10">
                    <span className="font-bold text-amber-300">الحكم والفائدة: </span>
                    <span className="text-[#D4E2DC]">{verse.rulingAndWisdom}</span>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Bottom Phone Lock Action Bar: Unlock + Emergency Postpone Button */}
      <div className="px-4 py-3 safe-pb bg-[#121C18] border-t border-white/10 space-y-2 shrink-0">
        <div className="flex items-stretch gap-2">
          <button
            type="button"
            disabled={!gateStatus.canUnlockReadingGate}
            onClick={() => onCompleteReading(verses)}
            className={`flex-1 min-w-0 min-h-[46px] px-2.5 py-2 rounded-2xl font-bold text-xs flex items-center justify-center gap-1.5 transition-all text-center leading-tight ${
              gateStatus.canUnlockReadingGate
                ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg cursor-pointer'
                : 'bg-white/10 text-white/45 border border-white/10 cursor-not-allowed'
            }`}
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>
              {gateStatus.canUnlockReadingGate
                ? `إتمام القراءة وفتح الجوال (+${verses.length})`
                : `إتمام القراءة (${gateStatus.remainingLockSeconds}ث)`}
            </span>
          </button>

          {!gateStatus.canUnlockReadingGate && (
            <button
              type="button"
              onClick={() => setElapsedSeconds(requiredDurationSeconds)}
              title="إنهاء العد التنازلي للمعاينة السريعة"
              className="min-h-[46px] px-2.5 py-2 rounded-2xl bg-white/10 hover:bg-white/15 border border-white/15 text-[11px] font-bold text-emerald-200 flex items-center gap-1 shrink-0"
            >
              <FastForward className="w-3.5 h-3.5 shrink-0" />
              <span>تخطي</span>
            </button>
          )}
        </div>

        {/* Emergency Bypass Button */}
        <button
          type="button"
          onClick={() => onEmergencyPostpone(verses)}
          className="w-full min-h-[42px] px-3 py-2 rounded-2xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/35 text-amber-200 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors text-center leading-snug"
        >
          <ShieldAlert className="w-4 h-4 text-amber-300 shrink-0" />
          <span>زر الطوارئ: تأجيل الآيات وإعادة جدولتها آليًا</span>
        </button>
      </div>
    </motion.div>
  );
};
