"use client";

import { useCallback, useSyncExternalStore } from "react";
import { STRINGS, type StringKey } from "./strings";

export type Lang = "en" | "es";
export const LANGS: Lang[] = ["en", "es"];
export type { StringKey };

const STORAGE_KEY = "haunted-atlas:lang";
const listeners = new Set<() => void>();
let current: Lang | null = null;

function detect(): Lang {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === "en" || saved === "es") return saved;
  } catch {
    // Private mode or storage blocked: fall through to the browser language.
  }
  const langs = navigator.languages?.length ? navigator.languages : [navigator.language];
  return langs.some((l) => l?.toLowerCase().startsWith("es")) ? "es" : "en";
}

function getLang(): Lang {
  if (current === null) {
    current = detect();
    document.documentElement.lang = current;
  }
  return current;
}

export function setLang(lang: Lang) {
  current = lang;
  try {
    window.localStorage.setItem(STORAGE_KEY, lang);
  } catch {
    // Not saved; the choice still applies for this visit.
  }
  document.documentElement.lang = lang;
  listeners.forEach((l) => l());
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

/** Fills {name} placeholders. Pure. */
export function format(template: string, vars?: Record<string, string | number>): string {
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));
}

/** Translation for a key, in a language. Falls back to English. Pure. */
export function translate(lang: Lang, key: StringKey, vars?: Record<string, string | number>): string {
  const entry = STRINGS[key];
  return format(entry[lang] ?? entry.en, vars);
}

export type T = (key: StringKey, vars?: Record<string, string | number>) => string;

/**
 * The interface language: the visitor's saved choice, else the browser language.
 * English while the page is prerendered, so the server HTML and the first render match.
 */
export function useI18n(): { lang: Lang; setLang: (l: Lang) => void; t: T } {
  const lang = useSyncExternalStore(subscribe, getLang, () => "en" as Lang);
  const t = useCallback<T>((key, vars) => translate(lang, key, vars), [lang]);
  return { lang, setLang, t };
}
