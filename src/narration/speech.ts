import type { Narrator, NarratorVoice } from "@/contracts";
import { splitByLanguage, type SpeechLang } from "./lang";

interface VoiceLike {
  lang: string;
  name: string;
  localService?: boolean;
  default?: boolean;
}

/** Regional preferences, best first. Colombian Spanish first for a Colombian novel. */
const PREFERRED: Record<string, string[]> = {
  en: ["en-gb", "en-ie", "en-au", "en-us"],
  es: ["es-co", "es-419", "es-mx", "es-ve", "es-pe", "es-cl", "es-ar", "es-ec", "es-us", "es-es"],
};

/** Names of good Latin American voices (Edge "Natural", Apple, Google). */
const LATIN_NAMES = /salom[eé]|gonzalo|paulina|sabina|dalia|jorge|paloma|alonso|catalina|mar[ií]a|diego|juan|francisca|google espa[ñn]ol de estados unidos/i;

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
    if (i >= 0) s += 30 - i;
    if (base === "en" && /daniel|arthur|george|serena|uk|british/i.test(v.name)) s += 2;
    if (base === "es" && LATIN_NAMES.test(v.name)) s += 2;
    if (/natural|neural|premium|enhanced/i.test(v.name)) s += 3;
    if (v.localService) s += 1;
    return s;
  };
  const same = voices.filter((v) => tag(v).startsWith(base));
  if (same.length === 0) return voices.find((v) => v.default) ?? voices[0];
  return [...same].sort((a, b) => score(b) - score(a))[0];
}

const storageKey = (lang: string) => `haunted-atlas.voice.${lang.slice(0, 2)}`;
const readSaved = (lang: string): string | null => {
  try {
    return window.localStorage.getItem(storageKey(lang));
  } catch {
    return null;
  }
};
const writeSaved = (lang: string, id: string | null) => {
  try {
    if (id) window.localStorage.setItem(storageKey(lang), id);
    else window.localStorage.removeItem(storageKey(lang));
  } catch {
    /* private mode: the choice just is not remembered */
  }
};

/** Narrator over the Web Speech API. Every promise resolves; none rejects or hangs. */
export function createSpeechNarrator(): Narrator {
  const synth = typeof window !== "undefined" ? window.speechSynthesis : undefined;
  const supported = !!synth && typeof SpeechSynthesisUtterance !== "undefined";
  let voices: SpeechSynthesisVoice[] = [];
  let finishCurrent: (() => void) | null = null;
  /** Bumped by stop() and by every new speak(), so an old speak() stops between segments. */
  let generation = 0;

  const loadVoices = () => {
    if (synth) voices = synth.getVoices();
  };
  if (supported) {
    loadVoices();
    synth.addEventListener?.("voiceschanged", loadVoices);
  }

  /** The user's saved voice for the language if it still exists, otherwise the best accent. */
  const choose = (lang: string) => {
    const saved = readSaved(lang);
    const own = saved ? voices.find((v) => v.voiceURI === saved && v.lang.toLowerCase().startsWith(lang.slice(0, 2))) : undefined;
    return own ?? pickVoice(voices, lang);
  };

  const speakOne = (text: string, lang: string) =>
    new Promise<void>((resolve) => {
      finishCurrent?.();
      if (voices.length === 0) loadVoices();
      const voice = choose(lang);
      const utterance = new SpeechSynthesisUtterance(text);
      // Only use the voice if it really speaks the language; otherwise let the browser choose.
      if (voice && voice.lang.toLowerCase().startsWith(lang.slice(0, 2))) utterance.voice = voice;
      utterance.lang = utterance.voice?.lang ?? (lang.startsWith("es") ? "es-CO" : "en-GB");
      utterance.rate = lang.startsWith("es") ? 0.95 : 0.92;
      utterance.pitch = lang.startsWith("es") ? 1 : 0.85;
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
      synth!.speak(utterance);
    });

  return {
    supported,
    async speak(text: string, lang = "en") {
      if (!supported || !text.trim()) return;
      const mine = ++generation;
      const hint: SpeechLang = lang.toLowerCase().startsWith("es") ? "es" : "en";
      // Each sentence is read in its own language, so a Spanish line inside an English page
      // (or the other way round) does not get an accent from the wrong voice.
      for (const segment of splitByLanguage(text, hint)) {
        if (mine !== generation) return;
        await speakOne(segment.text, segment.lang);
      }
    },
    stop() {
      generation++;
      synth?.cancel();
      finishCurrent?.();
    },
    voices(lang: string): NarratorVoice[] {
      if (!supported) return [];
      if (voices.length === 0) loadVoices();
      const base = lang.slice(0, 2).toLowerCase();
      return voices
        .filter((v) => v.lang.toLowerCase().startsWith(base))
        .map((v) => ({ id: v.voiceURI, name: v.name, lang: v.lang }));
    },
    selectedVoice(lang: string): string | null {
      return supported ? readSaved(lang) : null;
    },
    setVoice(lang: string, id: string | null) {
      if (supported) writeSaved(lang, id);
    },
  };
}
