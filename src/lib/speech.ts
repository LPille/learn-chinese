export const canSpeak = typeof window !== 'undefined' && 'speechSynthesis' in window;

/** Read Chinese text aloud with the browser's built-in voice (if one is installed). */
export function speak(text: string) {
  if (!canSpeak) return;
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'zh-CN';
  u.rate = 0.9;
  const voice = speechSynthesis.getVoices().find((v) => v.lang.toLowerCase().startsWith('zh'));
  if (voice) u.voice = voice;
  speechSynthesis.cancel();
  speechSynthesis.speak(u);
}
