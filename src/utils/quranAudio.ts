import { QuranVerse, buildEveryAyahAudioUrls } from '../data/quranData';

export interface AudioPlaybackState {
  playingVerseId: number | null;
  reciterId: string;
  isLoading: boolean;
  error: string | null;
}

type Listener = (state: AudioPlaybackState) => void;

class QuranAudioManager {
  private audio: HTMLAudioElement | null = null;
  private queue: string[] = [];
  private currentIndex = 0;
  private state: AudioPlaybackState = {
    playingVerseId: null,
    reciterId: 'alafasy',
    isLoading: false,
    error: null
  };
  private listeners: Set<Listener> = new Set();

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    listener(this.state);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit(partial: Partial<AudioPlaybackState>) {
    this.state = { ...this.state, ...partial };
    this.listeners.forEach((listener) => listener(this.state));
  }

  stop() {
    if (this.audio) {
      this.audio.pause();
      this.audio.src = '';
      this.audio = null;
    }
    this.queue = [];
    this.currentIndex = 0;
    this.emit({
      playingVerseId: null,
      isLoading: false,
      error: null
    });
  }

  togglePlayVerse(verse: QuranVerse, reciterId: string) {
    if (this.state.playingVerseId === verse.id && this.state.reciterId === reciterId) {
      this.stop();
      return;
    }

    this.stop();
    const urls = buildEveryAyahAudioUrls(
      verse.surahNumber,
      verse.ayahNumbers || [verse.ayahNumber],
      reciterId
    );
    this.queue = urls;
    this.currentIndex = 0;

    this.emit({
      playingVerseId: verse.id,
      reciterId,
      isLoading: true,
      error: null
    });

    this.playCurrentInQueue(verse.id);
  }

  private playCurrentInQueue(verseId: number) {
    if (this.currentIndex >= this.queue.length) {
      this.stop();
      return;
    }

    const url = this.queue[this.currentIndex];
    const audio = new Audio(url);
    this.audio = audio;

    audio.onplaying = () => {
      this.emit({ isLoading: false, error: null });
    };

    audio.onended = () => {
      this.currentIndex += 1;
      if (this.currentIndex < this.queue.length) {
        this.playCurrentInQueue(verseId);
      } else {
        this.stop();
      }
    };

    audio.onerror = () => {
      this.emit({
        playingVerseId: null,
        isLoading: false,
        error: 'تعذر تحميل التلاوة الصوتية، تحقق من اتصال الإنترنت.'
      });
    };

    audio.play().catch(() => {
      this.emit({
        playingVerseId: null,
        isLoading: false,
        error: 'تعذر تشغيل الصوت تلقائيًا، اضغط مرة أخرى للاستماع.'
      });
    });
  }
}

export const quranAudioManager = new QuranAudioManager();
