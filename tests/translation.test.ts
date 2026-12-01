import { afterEach, describe, expect, it, vi } from "vitest";
import { parseTranslateInput, translateTexts, TranslationError } from "@/lib/translation";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("translate input", () => {
  it("accepts texts and known languages only, within the limits", () => {
    expect(parseTranslateInput({ texts: ["Plaque"], targets: ["it", "de", "it"] })).toEqual({
      texts: ["Plaque"],
      targets: ["it", "de"],
    });
    expect(parseTranslateInput({ texts: [], targets: ["it"] })).toBeNull();
    expect(parseTranslateInput({ texts: [""], targets: ["it"] })).toBeNull();
    expect(parseTranslateInput({ texts: ["x"], targets: ["pt"] })).toBeNull();
    expect(parseTranslateInput({ texts: [42], targets: ["it"] })).toBeNull();
    expect(parseTranslateInput({ texts: ["x".repeat(8001)], targets: ["it"] })).toBeNull();
    expect(parseTranslateInput({ texts: Array(21).fill("x"), targets: ["it"] })).toBeNull();
  });
});

describe("DeepL translation", () => {
  it("refuses to run without a key", async () => {
    vi.stubEnv("DEEPL_API_KEY", "");
    await expect(translateTexts(["Plaque"], ["it"])).rejects.toBeInstanceOf(TranslationError);
  });

  it("uses the free host for :fx keys, British English and reports the detected language", async () => {
    vi.stubEnv("DEEPL_API_KEY", "abc:fx");
    const fetchMock = vi.fn(async (_url: string, init: RequestInit) => {
      const body = JSON.parse(String(init.body)) as { text: string[]; target_lang: string };
      return new Response(
        JSON.stringify({
          translations: body.text.map((text) => ({ text: `${body.target_lang}:${text}`, detected_source_language: "FR" })),
        }),
      );
    });
    vi.stubGlobal("fetch", fetchMock);
    const result = await translateTexts(["Plaque", "Belle"], ["it", "en"]);
    expect(fetchMock.mock.calls[0][0]).toBe("https://api-free.deepl.com/v2/translate");
    expect((fetchMock.mock.calls[0][1].headers as Record<string, string>).Authorization).toBe("DeepL-Auth-Key abc:fx");
    expect(result).toEqual({
      detected: "fr",
      translations: { it: ["IT:Plaque", "IT:Belle"], en: ["EN-GB:Plaque", "EN-GB:Belle"] },
    });
  });

  it("reads the texts in the given source language and returns it unchanged", async () => {
    vi.stubEnv("DEEPL_API_KEY", "abc:fx");
    const fetchMock = vi.fn(async (_url: string, init: RequestInit) => {
      const body = JSON.parse(String(init.body)) as { text: string[]; target_lang: string; source_lang?: string };
      return new Response(
        JSON.stringify({
          translations: body.text.map((text) => ({ text: `${body.target_lang}:${text}`, detected_source_language: "EN" })),
        }),
      );
    });
    vi.stubGlobal("fetch", fetchMock);
    const result = await translateTexts(["POP Naruto"], ["fr", "it"], "fr");
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(JSON.parse(String(fetchMock.mock.calls[0][1].body))).toMatchObject({ source_lang: "FR", target_lang: "IT" });
    expect(result).toEqual({ detected: "fr", translations: { fr: ["POP Naruto"], it: ["IT:POP Naruto"] } });
    expect(parseTranslateInput({ texts: ["x"], targets: ["it"], source: "fr" })).toEqual({
      texts: ["x"],
      targets: ["it"],
      source: "fr",
    });
    expect(parseTranslateInput({ texts: ["x"], targets: ["it"], source: "pt" })).toBeNull();
  });

  it("turns DeepL errors into translation_failed", async () => {
    vi.stubEnv("DEEPL_API_KEY", "abc");
    vi.stubGlobal("fetch", vi.fn(async () => new Response("quota", { status: 456 })));
    await expect(translateTexts(["Plaque"], ["it"])).rejects.toMatchObject({ code: "translation_failed" });
  });
});
