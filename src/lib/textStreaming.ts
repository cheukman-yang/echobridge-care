/** TTS OFF モード時の1文字あたりタイピング表示間隔（ms） */
export const TTS_OFF_CHAR_INTERVAL_MS = 45;

/**
 * 再生進行度 ratio（0.0〜1.0）に応じて文字列を文字単位（サロゲートペア・日本語文字対応）で先頭から切り出す。
 */
export function sliceTextByProgress(text: string, ratio: number): string {
  if (!text) return '';
  if (!Number.isFinite(ratio) || ratio >= 1) return text;
  if (ratio <= 0) return '';
  const chars = Array.from(text);
  const count = Math.min(chars.length, Math.max(1, Math.ceil(chars.length * ratio)));
  return chars.slice(0, count).join('');
}
