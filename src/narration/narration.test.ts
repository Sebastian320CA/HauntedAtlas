import { describe, expect, it } from "vitest";
import { createMockNarrator, createSpeechNarrator, pickVoice } from "./index";

describe("pickVoice", () => {
  it("prefers British English, then any English", () => {
    const voices = [
      { lang: "es-ES", name: "Mónica" },
      { lang: "en-US", name: "Samantha" },
      { lang: "en-GB", name: "Daniel" },
    ];
    expect(pickVoice(voices)?.name).toBe("Daniel");
    expect(pickVoice(voices.slice(0, 2))?.name).toBe("Samantha");
  });

  it("falls back to the default voice when there is no English voice", () => {
    expect(pickVoice([{ lang: "fr-FR", name: "A" }, { lang: "de-DE", name: "B", default: true }])?.name).toBe("B");
    expect(pickVoice([])).toBeUndefined();
  });
});

describe("pickVoice in Spanish", () => {
  const voices = [
    { lang: "en-GB", name: "Daniel" },
    { lang: "es-ES", name: "Mónica" },
    { lang: "es-MX", name: "Paulina" },
    { lang: "es-CO", name: "Salomé" },
  ];
  it("prefers Colombian Spanish, then Latin American, then Spain", () => {
    expect(pickVoice(voices, "es")?.name).toBe("Salomé");
    expect(pickVoice(voices.slice(0, 3), "es")?.name).toBe("Paulina");
    expect(pickVoice(voices.slice(0, 2), "es")?.name).toBe("Mónica");
    expect(pickVoice(voices, "en")?.name).toBe("Daniel");
  });
});

describe("narrators", () => {
  it("the real narrator reports no support outside a browser and still resolves", async () => {
    const n = createSpeechNarrator();
    expect(n.supported).toBe(false);
    await expect(n.speak("hello")).resolves.toBeUndefined();
    n.stop();
  });

  it("the mock stays silent when speech is not supported", async () => {
    const n = createMockNarrator(false);
    await n.speak("hello");
    expect(n.spoken).toEqual([]);
  });
});

describe("splitByLanguage", () => {
  it("changes language sentence by sentence", async () => {
    const { splitByLanguage } = await import("./lang");
    const segs = splitByLanguage("The count smiled and said nothing at all. Era yo niño aún cuando me alejaron de la casa paterna. Then he left the room.", "en");
    expect(segs.map((s) => s.lang)).toEqual(["en", "es", "en"]);
  });

  it("keeps the hint when there is no evidence, and never throws", async () => {
    const { splitByLanguage } = await import("./lang");
    expect(splitByLanguage("Efraín.", "es")).toEqual([{ text: "Efraín.", lang: "es" }]);
    expect(splitByLanguage("", "en")).toEqual([]);
  });
});

describe("pickVoice prefers a Latin American voice over a US one", () => {
  it("ranks es-CO, then es-419, then es-US, then Spain", () => {
    const voices = [
      { lang: "es-ES", name: "Mónica" },
      { lang: "es-US", name: "Google español de Estados Unidos" },
      { lang: "es-419", name: "Voz latina" },
    ];
    expect(pickVoice(voices, "es")?.name).toBe("Voz latina");
    expect(pickVoice(voices.slice(0, 2), "es")?.lang).toBe("es-US");
  });
});
