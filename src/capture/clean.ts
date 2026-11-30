/**
 * Turns raw OCR output into readable text:
 * - joins words split by a hyphen at a line end ("Klausen-\nburgh" -> "Klausenburgh")
 * - joins lines inside a paragraph, keeps paragraph breaks
 * - collapses repeated spaces
 * Idempotent and safe for any input.
 */
export function cleanOcrText(raw: string): string {
  if (typeof raw !== "string") return "";
  return raw
    .replace(/\u0000/g, "")
    .replace(/\r\n?/g, "\n")
    .replace(/[\t\f\v\u00a0]+/g, " ")
    // "Klausen-\nburgh" -> "Klausenburgh"; "Buda-\nPesth" -> "Buda-Pesth"
    .replace(/([\p{L}])[-‐‑][ ]*\n[ ]*(?=\p{Ll})/gu, "$1")
    .replace(/([\p{L}])([-‐‑])[ ]*\n[ ]*(?=\p{Lu})/gu, "$1$2")
    .replace(/[ ]*\n[ ]*\n[\n ]*/g, "\u0000")
    .replace(/[ ]*\n[ ]*/g, " ")
    .replace(/ {2,}/g, " ")
    .split("\u0000")
    .map((p) => p.trim())
    .filter(Boolean)
    .join("\n\n");
}
