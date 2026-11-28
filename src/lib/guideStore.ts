/**
 * 初回利用時の浮動コーチマーク矢印（Floating Guide Arrow）の表示状態ストア。
 * - 初回訪問時はデフォルトで ON（'visible'）
 * - ユーザーが閉じると localStorage (`echobridge.care.guideDismissed.v1` = `'1'`) に保存
 * - ヘッダーの「? ガイド」ボタンからいつでも再表示・トグル可能
 */
export const GUIDE_DISMISSED_STORAGE_KEY = 'echobridge.care.guideDismissed.v1';

const guideListeners = new Set<() => void>();
let memoryDismissed: boolean | null = null;
let languageTouchedInSession = false;

export function isGuideVisibleSnapshot(): boolean {
  if (memoryDismissed !== null) return !memoryDismissed;
  if (typeof window === 'undefined') return true;
  try {
    return window.localStorage?.getItem(GUIDE_DISMISSED_STORAGE_KEY) !== '1';
  } catch {
    return true;
  }
}

export function getServerGuideVisibleSnapshot(): boolean {
  return true;
}

export function setGuideVisible(visible: boolean): void {
  memoryDismissed = !visible;
  if (typeof window !== 'undefined') {
    try {
      if (visible) {
        window.localStorage?.removeItem(GUIDE_DISMISSED_STORAGE_KEY);
      } else {
        window.localStorage?.setItem(GUIDE_DISMISSED_STORAGE_KEY, '1');
      }
      memoryDismissed = null;
    } catch {
      // プライベートブラウジング等ではメモリ状態を保持
    }
  }
  guideListeners.forEach((l) => l());
}

export function toggleGuideVisible(): void {
  setGuideVisible(!isGuideVisibleSnapshot());
}

export function markGuideLanguageSelected(): void {
  if (languageTouchedInSession) return;
  languageTouchedInSession = true;
  guideListeners.forEach((l) => l());
}

export function hasGuideLanguageSelectedSnapshot(): boolean {
  return languageTouchedInSession;
}

export function getServerGuideLanguageSelectedSnapshot(): boolean {
  return false;
}

export function resetGuideStoreForTests(): void {
  memoryDismissed = null;
  languageTouchedInSession = false;
  if (typeof window !== 'undefined') {
    try {
      window.localStorage?.removeItem(GUIDE_DISMISSED_STORAGE_KEY);
    } catch {
      // ignore
    }
  }
  guideListeners.forEach((l) => l());
}

export function subscribeGuideStore(listener: () => void): () => void {
  guideListeners.add(listener);
  if (typeof window === 'undefined') {
    return () => {
      guideListeners.delete(listener);
    };
  }
  const onStorage = (event: StorageEvent) => {
    if (event.key === GUIDE_DISMISSED_STORAGE_KEY || event.key === null) {
      listener();
    }
  };
  window.addEventListener('storage', onStorage);
  return () => {
    guideListeners.delete(listener);
    window.removeEventListener('storage', onStorage);
  };
}
