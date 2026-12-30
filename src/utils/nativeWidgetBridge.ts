export interface NativeWidgetPayload {
  readVersesCount: number;
  remainingVerses: number;
  completionPercentage: number;
  targetKhatmaDays: number;
  surahName: string;
  ayahNumber: number;
  verseText: string;
  tafsirSnippet: string;
  reciterName: string;
  lockRemainingFormatted: string;
  lockIntervalMinutes: number;
  tasbihText: string;
  tasbihCount: number;
  tasbihTarget: number;
  updatedAt: number;
}

export interface NativePendingWidgetState {
  tasbihCount?: number;
  pendingReadIncrements?: number;
}

declare global {
  interface Window {
    QuraniAndroidWidgets?: {
      syncState: (jsonPayload: string) => void;
      getPendingState?: () => string;
    };
    webkit?: {
      messageHandlers?: {
        quraniWidgetSync?: {
          postMessage: (payload: NativeWidgetPayload) => void;
        };
        quraniPermissionAction?: {
          postMessage: (payload: { action: string }) => void;
        };
      };
    };
  }
}

export function detectNativeWidgetHost(): 'android' | 'ios' | 'web' {
  if (typeof window === 'undefined') return 'web';
  if (window.QuraniAndroidWidgets?.syncState) return 'android';
  if (window.webkit?.messageHandlers?.quraniWidgetSync?.postMessage) return 'ios';
  return 'web';
}

export function syncNativeWidgets(payload: NativeWidgetPayload): boolean {
  if (typeof window === 'undefined') return false;
  try {
    localStorage.setItem('qurani_widget_snapshot', JSON.stringify(payload));
  } catch {
    // ignore storage errors
  }

  let synced = false;
  try {
    if (window.QuraniAndroidWidgets?.syncState) {
      window.QuraniAndroidWidgets.syncState(JSON.stringify(payload));
      synced = true;
    }
  } catch {
    // ignore bridge errors
  }

  try {
    if (window.webkit?.messageHandlers?.quraniWidgetSync?.postMessage) {
      window.webkit.messageHandlers.quraniWidgetSync.postMessage(payload);
      synced = true;
    }
  } catch {
    // ignore bridge errors
  }

  return synced;
}

export function consumeNativePendingWidgetState(): NativePendingWidgetState | null {
  if (typeof window === 'undefined') return null;
  try {
    if (window.QuraniAndroidWidgets?.getPendingState) {
      const raw = window.QuraniAndroidWidgets.getPendingState();
      if (raw) return JSON.parse(raw) as NativePendingWidgetState;
    }
  } catch {
    // ignore
  }
  return null;
}
