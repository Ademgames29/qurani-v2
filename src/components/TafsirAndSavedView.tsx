import React, { useState, useMemo, useEffect } from 'react';
import {
  Search,
  Bookmark,
  BookmarkCheck,
  BookOpen,
  Scale,
  Columns,
  Sparkles,
  Trash2,
  Check,
  X,
  Volume2,
  Square,
  Headphones
} from 'lucide-react';
import {
  QuranVerse,
  SEQUENTIAL_QURAN_VERSES,
  AUTHENTIC_TAFSIR_SOURCES,
  TafsirSources,
  QURAN_RECITERS
} from '../data/quranData';
import { SavedVerseEntry, searchVersesAndTafsir } from '../utils/quraniLogic';
import { quranAudioManager, AudioPlaybackState } from '../utils/quranAudio';

interface TafsirAndSavedViewProps {
  initialSubTab?: 'all_and_daily' | 'saved_verses';
  currentBatchVerses: QuranVerse[];
  todayReadVerseIds: number[];
  savedVerses: SavedVerseEntry[];
  preferredSource: keyof TafsirSources;
  selectedReciterId: string;
  quranFontSize: number;
  focusedVerseId?: number | null;
  accentClasses: {
    bg: string;
    bgSoft: string;
    text: string;
    border: string;
    ring: string;
  };
  onChangePreferredSource: (source: keyof TafsirSources) => void;
  onChangeReciter: (reciterId: string) => void;
  onToggleSaveVerse: (verseId: number, note?: string) => void;
  onUpdateSavedNote: (verseId: number, note: string) => void;
}

export const TafsirAndSavedView: React.FC<TafsirAndSavedViewProps> = ({
  initialSubTab = 'all_and_daily',
  currentBatchVerses,
  todayReadVerseIds,
  savedVerses,
  preferredSource,
  selectedReciterId,
  quranFontSize,
  focusedVerseId,
  accentClasses,
  onChangePreferredSource,
  onChangeReciter,
  onToggleSaveVerse,
  onUpdateSavedNote
}) => {
  const [subTab, setSubTab] = useState<'all_and_daily' | 'saved_verses'>(initialSubTab);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterScope, setFilterScope] = useState<'all' | 'daily'>('all');
  const [compareAllSourcesId, setCompareAllSourcesId] = useState<number | null>(
    focusedVerseId || null
  );
  const [editingNoteId, setEditingNoteId] = useState<number | null>(null);
  const [noteDraft, setNoteDraft] = useState('');
  const [audioState, setAudioState] = useState<AudioPlaybackState>({
    playingVerseId: null,
    reciterId: selectedReciterId,
    isLoading: false,
    error: null
  });

  useEffect(() => {
    return quranAudioManager.subscribe(setAudioState);
  }, []);

  const savedIds = useMemo(() => savedVerses.map((s) => s.verseId), [savedVerses]);
  const currentReciter =
    QURAN_RECITERS.find((r) => r.id === selectedReciterId) || QURAN_RECITERS[0];

  const dailyPoolIds = useMemo(() => {
    const currentIds = currentBatchVerses.map((v) => v.id);
    return Array.from(new Set([...currentIds, ...todayReadVerseIds]));
  }, [currentBatchVerses, todayReadVerseIds]);

  const filteredVerses = useMemo(() => {
    let baseList = SEQUENTIAL_QURAN_VERSES;
    if (subTab === 'saved_verses') {
      baseList = SEQUENTIAL_QURAN_VERSES.filter((v) => savedIds.includes(v.id));
    } else if (filterScope === 'daily') {
      baseList = SEQUENTIAL_QURAN_VERSES.filter((v) => dailyPoolIds.includes(v.id));
    }
    return searchVersesAndTafsir(baseList, searchQuery);
  }, [subTab, filterScope, dailyPoolIds, savedIds, searchQuery]);

  const QUICK_KEYWORDS = ['الصبر', 'الدعاء', 'آية الكرسي', 'الرحمة', 'اليسر', 'التوحيد'];

  const startEditingNote = (verseId: number) => {
    const existing = savedVerses.find((s) => s.verseId === verseId);
    setEditingNoteId(verseId);
    setNoteDraft(existing?.personalNote || '');
  };

  const saveNoteEdit = (verseId: number) => {
    onUpdateSavedNote(verseId, noteDraft);
    setEditingNoteId(null);
  };

  return (
    <div className="space-y-4 min-w-0 w-full max-w-full overflow-x-hidden">
      {/* Header & Sub-Tabs ("شرح الآيات والبحث" vs "آياتي المحفوظة") */}
      <div className="rounded-3xl bg-white dark:bg-[#15201C] border border-[#E2DEC9] dark:border-[#23332D] p-3.5 space-y-3.5 shadow-xs overflow-hidden min-w-0">
        <div className="flex flex-col gap-3">
          <div>
            <p className={`text-xs font-bold ${accentClasses.text}`}>
              مكتبة التدبر والتفسير الموثوق
            </p>
            <h1 className="text-lg font-bold text-[#1A2421] dark:text-[#ECF2EF]">
              تفسير الآيات وشرح الأحكام
            </h1>
          </div>

          <div className="grid grid-cols-2 gap-1.5 bg-[#F7F5F0] dark:bg-[#101916] p-1 rounded-2xl border border-[#E2DEC9] dark:border-[#23332D]">
            <button
              type="button"
              onClick={() => setSubTab('all_and_daily')}
              className={`min-h-[40px] px-2 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all text-center leading-tight ${
                subTab === 'all_and_daily'
                  ? `${accentClasses.bg} text-white shadow-xs`
                  : 'text-[#5A6B65] dark:text-[#9AB0A8]'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5 shrink-0" />
              <span>التفسير والبحث</span>
            </button>

            <button
              type="button"
              onClick={() => setSubTab('saved_verses')}
              className={`min-h-[40px] px-2 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all text-center leading-tight ${
                subTab === 'saved_verses'
                  ? `${accentClasses.bg} text-white shadow-xs`
                  : 'text-[#5A6B65] dark:text-[#9AB0A8]'
              }`}
            >
              <BookmarkCheck className="w-3.5 h-3.5 shrink-0" />
              <span>آياتي ({savedVerses.length})</span>
            </button>
          </div>
        </div>

        {/* Keyword Search Input */}
        <div className="space-y-2.5">
          <div className="relative">
            <Search className="w-4 h-4 text-[#5A6B65] dark:text-[#9AB0A8] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحث بكلمة مفتاحية (مثل: الصبر، الدعاء، الكرسي)..."
              className="w-full min-h-[44px] pr-10 pl-9 py-2 rounded-2xl bg-[#F7F5F0] dark:bg-[#101916] border border-[#D8D3C4] dark:border-[#2A3D35] text-xs text-[#1A2421] dark:text-[#ECF2EF] placeholder-[#7B8C86] focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="مسح البحث"
                className="absolute left-2.5 top-1/2 -translate-y-1/2 p-1 rounded-lg text-[#5A6B65]"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Quick Keyword Chips */}
          <div className="flex flex-wrap items-center gap-1.5">
            {QUICK_KEYWORDS.map((kw) => {
              const active = searchQuery === kw;
              return (
                <button
                  key={kw}
                  type="button"
                  onClick={() => setSearchQuery(active ? '' : kw)}
                  className={`min-h-[30px] px-2.5 py-1 rounded-xl text-[11px] font-semibold transition-colors ${
                    active
                      ? `${accentClasses.bg} text-white`
                      : 'bg-[#F7F5F0] dark:bg-[#101916] border border-[#E2DEC9] dark:border-[#253630] text-[#4B5B55] dark:text-[#B0C4BC]'
                  }`}
                >
                  {kw}
                </button>
              );
            })}

            {subTab === 'all_and_daily' && (
              <button
                type="button"
                onClick={() => setFilterScope(filterScope === 'daily' ? 'all' : 'daily')}
                className={`min-h-[30px] px-2.5 py-1 rounded-xl text-[11px] font-bold border ${
                  filterScope === 'daily'
                    ? `${accentClasses.bgSoft} ${accentClasses.text} ${accentClasses.border}`
                    : 'border-[#D8D3C4] dark:border-[#2A3D35] text-[#5A6B65]'
                }`}
              >
                {filterScope === 'daily' ? 'عرض كل الآيات' : `آيات اليوم (${dailyPoolIds.length})`}
              </button>
            )}
          </div>
        </div>

        {/* Reciter Selector Strip inside Tafsir */}
        <div className="w-full max-w-full min-w-0 flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar pt-2 border-t border-[#E6E2D3] dark:border-[#23332D]">
          <div className="inline-flex items-center gap-1 text-[10px] font-bold text-[#5A6B65] dark:text-[#9AB0A8] shrink-0">
            <Headphones className="w-3 h-3 shrink-0" />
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
                    const playingVerse = SEQUENTIAL_QURAN_VERSES.find(
                      (v) => v.id === audioState.playingVerseId
                    );
                    if (playingVerse) {
                      quranAudioManager.togglePlayVerse(playingVerse, reciter.id);
                    }
                  }
                }}
                className={`min-h-[28px] px-2.5 py-0.5 rounded-lg text-[10px] font-bold whitespace-nowrap shrink-0 transition-colors ${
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

        {/* Authentic Tafsir Source Selector */}
        <div className="pt-2 border-t border-[#E6E2D3] dark:border-[#23332D] grid grid-cols-3 gap-1.5 min-w-0">
          {AUTHENTIC_TAFSIR_SOURCES.map((source) => {
            const isSelected = preferredSource === source.id;
            return (
              <button
                key={source.id}
                type="button"
                onClick={() => onChangePreferredSource(source.id)}
                className={`p-2 rounded-xl border text-right transition-all min-w-0 overflow-hidden ${
                  isSelected
                    ? `${accentClasses.bgSoft} ${accentClasses.border}`
                    : 'bg-[#F7F5F0] dark:bg-[#101916] border-[#E6E2D3] dark:border-[#23332D]'
                }`}
              >
                <div className="flex items-center justify-between gap-1 min-w-0">
                  <span className="font-bold text-[10px] sm:text-[11px] text-[#1A2421] dark:text-[#ECF2EF] leading-tight break-words min-w-0">
                    {source.name}
                  </span>
                  {isSelected && <Check className={`w-3 h-3 shrink-0 ${accentClasses.text}`} />}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Verses & Tafsir Cards List */}
      {filteredVerses.length === 0 ? (
        <div className="rounded-3xl bg-white dark:bg-[#15201C] border border-[#E2DEC9] dark:border-[#23332D] p-8 text-center space-y-2">
          <BookOpen className="w-8 h-8 mx-auto text-[#5A6B65] dark:text-[#9AB0A8]" />
          <h3 className="text-sm font-bold text-[#1A2421] dark:text-[#ECF2EF]">
            {subTab === 'saved_verses'
              ? 'قائمة «آياتي المحفوظة» فارغة حاليًا'
              : 'لا توجد آيات مطابقة لكلمة البحث'}
          </h3>
          <p className="text-xs text-[#5A6B65] dark:text-[#9AB0A8]">
            {subTab === 'saved_verses'
              ? 'احفظ أي آية أثناء قفل الشاشة أو من قسم التفسير للرجوع إلى شرحها وحكمها.'
              : 'جرب البحث بكلمة أخرى أو اختر إحدى الكلمات المفتاحية أعلاه.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3.5">
          {filteredVerses.map((verse) => {
            const isSaved = savedIds.includes(verse.id);
            const savedEntry = savedVerses.find((s) => s.verseId === verse.id);
            const isComparing = compareAllSourcesId === verse.id;
            const isPlayingThis = audioState.playingVerseId === verse.id;

            return (
              <article
                key={verse.id}
                className="rounded-3xl bg-white dark:bg-[#15201C] border border-[#E2DEC9] dark:border-[#23332D] p-3.5 shadow-xs space-y-3.5 overflow-hidden min-w-0"
              >
                {/* Verse Top Metadata & Save Button */}
                <div className="flex items-start justify-between gap-2 flex-wrap">
                  <div className="min-w-0">
                    <span className={`text-xs font-bold ${accentClasses.text}`}>
                      {verse.surahName} · آية {verse.ayahNumber}
                    </span>
                    <span className="block text-[10px] text-[#5A6B65] dark:text-[#9AB0A8]">
                      الجزء {verse.juz} · صفحة {verse.page}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 flex-wrap">
                    <button
                      type="button"
                      onClick={() => quranAudioManager.togglePlayVerse(verse, selectedReciterId)}
                      className={`min-h-[34px] px-2 py-1 rounded-xl border text-[11px] font-bold flex items-center gap-1 ${
                        isPlayingThis
                          ? `${accentClasses.bg} text-white border-transparent`
                          : 'border-[#D8D3C4] dark:border-[#2A3D35] text-[#1A2421] dark:text-[#ECF2EF]'
                      }`}
                    >
                      {isPlayingThis ? (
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
                      onClick={() => setCompareAllSourcesId(isComparing ? null : verse.id)}
                      className={`min-h-[34px] px-2 py-1 rounded-xl border text-[11px] font-bold flex items-center gap-1 ${
                        isComparing
                          ? `${accentClasses.bgSoft} ${accentClasses.text} ${accentClasses.border}`
                          : 'border-[#D8D3C4] dark:border-[#2A3D35] text-[#4B5B55] dark:text-[#9AB0A8]'
                      }`}
                    >
                      <Columns className="w-3.5 h-3.5 shrink-0" />
                      <span>{isComparing ? 'تفسير واحد' : 'مقارنة الـ 3'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onToggleSaveVerse(verse.id)}
                      className={`min-h-[34px] px-2 py-1 rounded-xl text-[11px] font-bold flex items-center gap-1 ${
                        isSaved
                          ? `${accentClasses.bg} text-white`
                          : 'bg-[#F7F5F0] dark:bg-[#101916] border border-[#D8D3C4] dark:border-[#2A3D35] text-[#1A2421] dark:text-[#ECF2EF]'
                      }`}
                    >
                      {isSaved ? (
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

                {/* Quranic Verse Text */}
                <div className="rounded-2xl bg-[#F7F5F0] dark:bg-[#101916] border border-[#E6E2D3] dark:border-[#23332D] p-3 overflow-hidden min-w-0">
                  <p
                    className="font-quran text-center text-[#141C19] dark:text-[#F3F7F5] leading-[2.2] break-words"
                    style={{ fontSize: `${Math.min(24, quranFontSize)}px` }}
                  >
                    {verse.textUthmani}
                  </p>
                </div>

                {/* Tafsir Explanation: Single Preferred vs All 3 Authentic Sources */}
                {isComparing ? (
                  <div className="space-y-2.5 min-w-0">
                    {AUTHENTIC_TAFSIR_SOURCES.map((src) => (
                      <div
                        key={src.id}
                        className="rounded-2xl bg-[#F7F5F0] dark:bg-[#101916] border border-[#E6E2D3] dark:border-[#23332D] p-3 space-y-1 overflow-hidden min-w-0"
                      >
                        <div className={`text-xs font-bold leading-snug break-words ${accentClasses.text}`}>
                          {src.name} ({src.institution})
                        </div>
                        <p className="text-xs leading-relaxed text-[#2C3A35] dark:text-[#D0DDD8] break-words">
                          {verse.tafsir[src.id]}
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="rounded-2xl bg-[#F7F5F0] dark:bg-[#101916] border border-[#E6E2D3] dark:border-[#23332D] p-3 space-y-1.5 overflow-hidden min-w-0">
                    <div className="flex items-start justify-between gap-2 flex-wrap min-w-0">
                      <span className={`text-xs font-bold shrink-0 ${accentClasses.text}`}>
                        {AUTHENTIC_TAFSIR_SOURCES.find((s) => s.id === preferredSource)?.name}
                      </span>
                      <span className="text-[10px] text-[#5A6B65] dark:text-[#9AB0A8] leading-snug break-words min-w-0">
                        {AUTHENTIC_TAFSIR_SOURCES.find((s) => s.id === preferredSource)?.institution}
                      </span>
                    </div>
                    <p className="text-xs leading-relaxed text-[#23302B] dark:text-[#D5E2DD] break-words">
                      {verse.tafsir[preferredSource]}
                    </p>
                  </div>
                )}

                {/* Ruling & Wisdom ("الحكم والفائدة المستنبطة") */}
                <div className="rounded-2xl bg-amber-500/10 border border-amber-600/25 p-3 space-y-1">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-amber-900 dark:text-amber-300">
                    <Scale className="w-3.5 h-3.5" />
                    <span>الحكم والفائدة العملية</span>
                  </div>
                  <p className="text-xs leading-relaxed text-[#2C3A35] dark:text-[#D8E3DE]">
                    {verse.rulingAndWisdom}
                  </p>
                </div>

                {/* Word Vocabulary */}
                <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                  {verse.vocabulary.map((item) => (
                    <div
                      key={item.word}
                      className="max-w-full px-2.5 py-1 rounded-xl bg-[#F7F5F0] dark:bg-[#101916] border border-[#E6E2D3] dark:border-[#23332D] text-[11px] break-words leading-snug"
                    >
                      <span className={`font-bold ${accentClasses.text}`}>{item.word}: </span>
                      <span className="text-[#4B5B55] dark:text-[#B0C4BC]">{item.meaning}</span>
                    </div>
                  ))}
                </div>

                {/* Personal Reflection Note inside Saved Verses */}
                {isSaved && (
                  <div className="pt-2.5 border-t border-[#E6E2D3] dark:border-[#23332D]">
                    {editingNoteId === verse.id ? (
                      <div className="space-y-2">
                        <textarea
                          rows={2}
                          value={noteDraft}
                          onChange={(e) => setNoteDraft(e.target.value)}
                          placeholder="اكتب خاطرتك أو الفائدة التي استوقفتك في هذه الآية..."
                          className="w-full rounded-xl p-2.5 text-xs bg-[#F7F5F0] dark:bg-[#101916] border border-[#D8D3C4] dark:border-[#2A3D35]"
                        />
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => saveNoteEdit(verse.id)}
                            className={`min-h-[34px] px-3 py-1 rounded-xl text-xs font-bold text-white ${accentClasses.bg}`}
                          >
                            حفظ الملاحظة
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingNoteId(null)}
                            className="min-h-[34px] px-3 py-1 rounded-xl text-xs border border-[#D8D3C4] dark:border-[#2A3D35]"
                          >
                            إلغاء
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-start justify-between gap-2 flex-wrap bg-[#F7F5F0] dark:bg-[#101916] p-2.5 rounded-xl min-w-0">
                        <div className="text-xs text-[#4B5B55] dark:text-[#B0C4BC] min-w-0 flex-1 break-words leading-relaxed">
                          <Sparkles className={`w-3.5 h-3.5 inline ml-1 ${accentClasses.text}`} />
                          <span className="font-bold">ملاحظتي: </span>
                          <span>
                            {savedEntry?.personalNote || 'محفوظة للمراجعة والتدبر.'}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => startEditingNote(verse.id)}
                            className={`text-[11px] font-bold underline ${accentClasses.text}`}
                          >
                            تعديل
                          </button>
                          <button
                            type="button"
                            onClick={() => onToggleSaveVerse(verse.id)}
                            aria-label="حذف من آياتي المحفوظة"
                            className="p-1 text-red-600 dark:text-red-400"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
