import type { Narrator } from "@/contracts";

interface VoiceLike {
  lang: string;
  name: string;
  localService?: boolean;
  default?: boolean;
}

/** Regional preferences, best first. Colombian Spanish first for a Colombian novel. */
const PREFERRED: Record<string, string[]> = {
  en: ["en-gb", "en-ie", "en-au", "en-us"],
  es: ["es-co", "es-419", "es-mx", "es-us", "es-ar", "es-es"],
};

/**
 * Picks the voice for a language ("en", "es"). Prefers the regional accents above, then
 * any voice of that language, then the browser default. Pure.
 */
export function pickVoice<V extends VoiceLike>(voices: readonly V[], lang = "en"): V | undefined {
  const base = lang.toLowerCase().split(/[-_]/)[0];
  const tag = (v: V) => v.lang.toLowerCase().replace("_", "-");
  const regional = PREFERRED[base] ?? [];
  const score = (v: V) => {
    const t = tag(v);
    let s = 0;
    const i = regional.indexOf(t);
    if (i >= 0) s += 20 - i;
    if (base === "en" && /daniel|arthur|george|serena|uk|british/i.test(v.name)) s += 2;
    if (/natural|neural|premium|enhanced/i.test(v.name)) s += 3;
    if (v.localService) s += 1;
    return s;
  };
  const same = voices.filter((v) => tag(v).startsWith(base));
  if (same.length === 0) return voices.find((v) => v.default) ?? voices[0];
  return [...same].sort((a, b) => score(b) - score(a))[0];
}

/** Narrator over the Web Speech API. Every promise resolves; none rejects or hangs. */
export function createSpeechNarrator(): Narrator {
  const synth = typeof window !== "undefined" ? window.speechSynthesis : undefined;
  const supported = !!synth && typeof SpeechSynthesisUtterance !== "undefined";
  let voices: SpeechSynthesisVoice[] = [];
  let finishCurrent: (() => void) | null = null;

  const loadVoices = () => {
    if (synth) voices = synth.getVoices();
  };
  if (supported) {
    loadVoices();
    synth.addEventListener?.("voiceschanged", loadVoices);
  }

  return {
    supported,
    speak(text: string, lang = "en") {
      if (!supported || !text.trim()) return Promise.resolve();
      return new Promise<void>((resolve) => {
        finishCurrent?.();
        if (voices.length === 0) loadVoices();
        const voice = pickVoice(voices, lang);
        const utterance = new SpeechSynthesisUtterance(text);
        // Only use the voice if it really speaks the language; otherwise let the browser choose.
        if (voice && voice.lang.toLowerCase().startsWith(lang.slice(0, 2))) utterance.voice = voice;
        utterance.lang = utterance.voice?.lang ?? (lang.startsWith("es") ? "es-CO" : "en-GB");
        utterance.rate = 0.92;
        utterance.pitch = lang.startsWith("es") ? 0.95 : 0.85;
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
