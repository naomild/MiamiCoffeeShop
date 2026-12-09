/**
 * Voice with the browser's own Web Speech API: no extra service or key.
 * Read-aloud uses speechSynthesis (on-device on most systems). Dictation uses SpeechRecognition where the
 * browser offers it (Chrome sends the audio to its own speech service); the mic button hides otherwise.
 */
type Recognition = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onend: (() => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  start(): void;
  stop(): void;
};

const RecognitionCtor = (globalThis as unknown as { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition }).SpeechRecognition
  ?? (globalThis as unknown as { webkitSpeechRecognition?: new () => Recognition }).webkitSpeechRecognition;

export const canSpeak = typeof speechSynthesis !== "undefined";
export const canListen = Boolean(RecognitionCtor);

export function speak(text: string, onEnd?: () => void): void {
  if (!canSpeak) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = /[¿¡ñáéíóú]/i.test(text) && !/\bthe\b/i.test(text) ? "es-US" : "en-US";
  u.onend = () => onEnd?.();
  u.onerror = () => onEnd?.();
  speechSynthesis.speak(u);
}

export function stopSpeaking(): void {
  if (canSpeak) speechSynthesis.cancel();
}

/** Starts dictation; returns a stop function. onText gets the running transcript. */
export function listen(lang: string, onText: (text: string) => void, onEnd: (error?: string) => void): () => void {
  if (!RecognitionCtor) {
    onEnd("Voice input isn't supported in this browser.");
    return () => {};
  }
  const rec = new RecognitionCtor();
  rec.lang = lang;
  rec.interimResults = true;
  rec.continuous = false;
  rec.onresult = (e) => onText(Array.from(e.results).map((r) => r[0].transcript).join(""));
  rec.onerror = (e) => onEnd(e.error === "not-allowed" ? "Microphone permission was denied." : undefined);
  rec.onend = () => onEnd();
  rec.start();
  return () => rec.stop();
}
