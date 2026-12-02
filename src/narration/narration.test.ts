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
