/**
 * Step 58: 音声ガイド＆耳学習モード（Voice Tutor）
 * Uses Web Speech API (ja-JP) with graceful fallback when unsupported.
 */

let cachedJaVoice: SpeechSynthesisVoice | null = null;

export function isSpeechSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof window.SpeechSynthesisUtterance !== 'undefined'
  );
}

function pickJapaneseVoice(): SpeechSynthesisVoice | null {
  if (!isSpeechSupported()) return null;
  if (cachedJaVoice) return cachedJaVoice;
  try {
    const voices = window.speechSynthesis.getVoices();
    const ja =
      voices.find((v) => v.lang.toLowerCase() === 'ja-jp') ??
      voices.find((v) => v.lang.toLowerCase().startsWith('ja')) ??
      null;
    if (ja) cachedJaVoice = ja;
    return ja;
  } catch {
    return null;
  }
}

function sanitizeForSpeech(raw: string): string {
  return raw
    .replace(/[🧪⚡🚀🌌🔬⚗️👑🔥📝📐🔢💬🥽👻🍅📅🎯💥🛡✅⚠🔗📱🎙🎴🎍🌅🤖]/g, '')
    .replace(/ΔH/g, 'デルタエイチ')
    .replace(/ΔU/g, 'デルタユー')
    .replace(/pH/g, 'ピーエイチ')
    .replace(/mol\/L/g, 'モル毎リットル')
    .replace(/kJ\/mol/g, 'キロジュール毎モル')
    .replace(/m\/s²/g, 'メートル毎秒毎秒')
    .replace(/m\/s/g, 'メートル毎秒')
    .replace(/→/g, 'から')
    .replace(/⇒/g, 'よって')
    .replace(/\s+/g, ' ')
    .trim();
}

export function stopSpeaking(): void {
  if (!isSpeechSupported()) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Non-fatal
  }
}

export function speakJapanese(text: string, enabled: boolean): void {
  if (!enabled || !isSpeechSupported()) return;
  const clean = sanitizeForSpeech(text);
  if (!clean) return;
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(clean);
    utter.lang = 'ja-JP';
    utter.rate = 1.06;
    utter.pitch = 1.0;
    const voice = pickJapaneseVoice();
    if (voice) utter.voice = voice;
    window.speechSynthesis.speak(utter);
  } catch {
    // Graceful fallback in restricted/headless environments
  }
}
