"use client";

import { useEffect, useState } from "react";
import type { Narrator, NarratorVoice } from "@/contracts";
import { useI18n } from "@/i18n";

/** Lets the reader choose the voice for a language. Hidden when the browser offers no choice. */
export default function VoicePicker({ getNarrator, lang }: { getNarrator: () => Narrator | null; lang: string }) {
  const { t } = useI18n();
  const [options, setOptions] = useState<NarratorVoice[]>([]);
  const [selected, setSelected] = useState("");

  // Browsers load their voices late, so look again a few times.
  useEffect(() => {
    const refresh = () => {
      const n = getNarrator();
      setOptions(n?.voices?.(lang) ?? []);
      setSelected(n?.selectedVoice?.(lang) ?? "");
    };
    const ids = [0, 400, 1500, 4000].map((ms) => window.setTimeout(refresh, ms));
    return () => ids.forEach(clearTimeout);
  }, [getNarrator, lang]);

  if (options.length < 2) return null;
  return (
    <label className="flex items-center gap-2 font-caps text-sm tracking-wider text-sepia-2">
      <span className="sr-only sm:not-sr-only">{t("voice.label")}</span>
      <select
        className="max-w-[12rem] rounded-md border border-sepia/30 bg-parchment-2/70 px-2 py-1.5 font-serif text-base normal-case tracking-normal text-sepia"
        value={selected}
        onChange={(e) => {
          const id = e.target.value;
          setSelected(id);
          getNarrator()?.setVoice?.(lang, id || null);
        }}
      >
        <option value="">{t("voice.auto")}</option>
        {options.map((v) => (
          <option key={v.id} value={v.id}>
            {v.name} ({v.lang})
          </option>
        ))}
      </select>
    </label>
  );
}
