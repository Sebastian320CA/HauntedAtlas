/** Language of one piece of text, found sentence by sentence so the voice can change with it. */
export type SpeechLang = "es" | "en";

export interface Segment {
  text: string;
  lang: SpeechLang;
}

const SPANISH = new Set(
  "de la que el en los se del las un por con una su para es al lo como más pero sus le ya este sí porque esta entre cuando muy sin sobre también hasta hay donde quien desde todo nos era fue había estaba yo él ella usted señor señora".split(" "),
);
const ENGLISH = new Set(
  "the of and to in is that for it as was with be by on not he this are or his from at which but have an they you were her she there would their we him been has when who will more if out so said what up its about into than them can only other some could time these then my now like our over".split(" "),
);

/** How Spanish (positive) or English (negative) a sentence looks. 0 when there is no evidence. */
export function languageScore(text: string): number {
  let es = 0;
  let en = 0;
  for (const w of (text.toLowerCase().match(/\p{L}+/gu) ?? []).slice(0, 400)) {
    if (SPANISH.has(w)) es++;
    if (ENGLISH.has(w)) en++;
  }
  es += (text.match(/[áéíóúñ¿¡]/gi)?.length ?? 0) * 0.5;
  return es - en;
}

/**
 * Splits text into runs of the same language. A sentence with clear evidence takes its own
 * language; one without evidence (names, "Yes.") keeps the language of the sentence before it,
 * or `hint` at the start. Pure and safe for any input.
 */
export function splitByLanguage(text: string, hint: SpeechLang = "en"): Segment[] {
  const pieces = text.match(/[^.!?…]+[.!?…]*["”’)»]*\s*/g) ?? [text];
  const out: Segment[] = [];
  let current: SpeechLang = hint;
  for (const piece of pieces) {
    const body = piece.trim();
    if (!body) continue;
    const score = languageScore(body);
    if (score >= 2) current = "es";
    else if (score <= -2) current = "en";
    const last = out[out.length - 1];
    if (last && last.lang === current) last.text += ` ${body}`;
    else out.push({ text: body, lang: current });
  }
  return out;
}
