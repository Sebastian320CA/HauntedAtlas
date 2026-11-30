import type { Narrator } from "@/contracts";

interface VoiceLike {
  lang: string;
  name: string;
  localService?: boolean;
  default?: boolean;
}

/** Prefers a British English voice (it is a Victorian novel), then any English voice. Pure. */
export function pickVoice<V extends VoiceLike>(voices: readonly V[]): V | undefined {
  const score = (v: V) => {
    const lang = v.lang.toLowerCase().replace("_", "-");
    let s = 0;
    if (lang.startsWith("en")) s += 10;
    if (lang === "en-gb") s += 5;
    if (/daniel|arthur|george|serena|male|uk|british/i.test(v.name)) s += 2;
    if (v.localService) s += 1;
    return s;
  };
  const english = voices.filter((v) => v.lang.toLowerCase().startsWith("en"));
  if (english.length === 0) return voices.find((v) => v.default) ?? voices[0];
  return [...english].sort((a, b) => score(b) - score(a))[0];
}

/** Narrator over the Web Speech API. Every promise resolves; none rejects or hangs. */
export function createSpeechNarrator(): Narrator {
  const synth = typeof window !== "undefined" ? window.speechSynthesis : undefined;
  const supported = !!synth && typeof SpeechSynthesisUtterance !== "undefined";
  let voice: SpeechSynthesisVoice | undefined;
  let finishCurrent: (() => void) | null = null;

  const loadVoice = () => {
    if (synth) voice = pickVoice(synth.getVoices());
  };
  if (supported) {
    loadVoice();
    synth.addEventListener?.("voiceschanged", loadVoice);
  }

  return {
    supported,
    speak(text: string) {
      if (!supported || !text.trim()) return Promise.resolve();
      return new Promise<void>((resolve) => {
        finishCurrent?.();
        const utterance = new SpeechSynthesisUtterance(text);
        if (voice) utterance.voice = voice;
        utterance.lang = voice?.lang ?? "en-GB";
        utterance.rate = 0.92;
        utterance.pitch = 0.85;
        let settled = false;
        const done = () => {
          if (settled) return;
          settled = true;
          clearTimeout(guard);
          if (finishCurrent === done) finishCurrent = null;
          resolve();
        };
        // Some browsers never fire "end". Give up after a generous estimate.
        const guard = setTimeout(done, 4000 + text.length * 110);
        utterance.onend = done;
        utterance.onerror = done;
        finishCurrent = done;
        synth.speak(utterance);
      });
    },
    stop() {
      synth?.cancel();
      finishCurrent?.();
    },
  };
}
