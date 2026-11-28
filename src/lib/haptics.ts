/**
 * マイクロ触覚フィードバック（Haptics）ヘルパー。
 * Android Chrome 等の対応端末で微細な振動を与え、iOS Safari・デスクトップ・テスト環境では安全にスキップする。
 */
export type HapticPatternType = 'tap' | 'step' | 'confirm' | 'alert';

const HAPTIC_PATTERNS: Record<HapticPatternType, number | number[]> = {
  tap: 12,
  step: 18,
  confirm: [15, 35, 20],
  alert: [40, 60, 40, 60, 50],
};

export function triggerHaptic(type: HapticPatternType = 'tap'): boolean {
  if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') {
    return false;
  }
  try {
    return navigator.vibrate(HAPTIC_PATTERNS[type]);
  } catch {
    return false;
  }
}
