import { afterEach, describe, expect, it, vi } from "vitest";

const store = new Map<string, string>();

vi.mock("@capacitor/preferences", () => ({
  Preferences: {
    get: vi.fn(async ({ key }: { key: string }) => ({ value: store.get(key) ?? null })),
    set: vi.fn(async ({ key, value }: { key: string; value: string }) => {
      store.set(key, value);
    }),
    remove: vi.fn(async ({ key }: { key: string }) => {
      store.delete(key);
    })
  }
}));

import {
  clearSavedKeys,
  defaultSettings,
  hasAnySavedOrDraftKey,
  loadSettings,
  saveSettings,
  validateApiBaseUrl,
  validateLocalLlmBaseUrl
} from "./settings";

const SETTINGS_KEY = "dictaste.mobile.settings.v1";

afterEach(() => {
  store.clear();
  vi.clearAllMocks();
});

describe("settings security and BYOK storage hygiene", () => {
  it("strips all BYOK and license keys from persistent storage unless rememberKeys is opted in", async () => {
    await saveSettings({
      ...defaultSettings,
      provider: "openai",
      rememberKeys: false,
      licenseKey: "dt_live_secret12345",
      openaiApiKey: "sk-proj-secret1234567890",
      geminiApiKey: "AIzaSySecret123456789012345",
      xaiApiKey: "xai-secret1234567890",
      nvidiaApiKey: "nvapi-secret1234567890"
    });

    const raw = store.get(SETTINGS_KEY) ?? "";
    expect(raw).not.toContain("dt_live_");
    expect(raw).not.toContain("sk-proj-");
    expect(raw).not.toContain("AIzaSy");
    expect(raw).not.toContain("xai-");
    expect(raw).not.toContain("nvapi-");

    const loaded = await loadSettings();
    expect(loaded.provider).toBe("openai");
    expect(loaded.openaiApiKey).toBe("");
    expect(loaded.licenseKey).toBe("");
  });

  it("scrubs leftover stored keys on load if rememberKeys is false", async () => {
    store.set(SETTINGS_KEY, JSON.stringify({
      provider: "openai",
      rememberKeys: false,
      openaiApiKey: "sk-leftover-secret-123456789"
    }));

    const loaded = await loadSettings();
    expect(loaded.openaiApiKey).toBe("");
    expect(store.get(SETTINGS_KEY)).not.toContain("sk-leftover");
  });

  it("wipes all keys from memory and persistent storage via clearSavedKeys", async () => {
    const withKeys = {
      ...defaultSettings,
      provider: "gemini" as const,
      rememberKeys: true,
      geminiApiKey: "AIzaSyRememberedKey1234567890"
    };
    await saveSettings(withKeys);
    expect(hasAnySavedOrDraftKey(withKeys)).toBe(true);
    expect(store.get(SETTINGS_KEY)).toContain("AIzaSyRememberedKey");

    const cleared = await clearSavedKeys(withKeys);
    expect(cleared.rememberKeys).toBe(false);
    expect(hasAnySavedOrDraftKey(cleared)).toBe(false);
    expect(store.get(SETTINGS_KEY)).not.toContain("AIzaSyRememberedKey");
  });

  it("enforces HTTPS on remote API URLs while permitting localhost HTTP", () => {
    expect(validateApiBaseUrl("https://dictaste.com///")).toBe("https://dictaste.com");
    expect(validateApiBaseUrl("https://dictaste.com?leak=1#frag")).toBe("https://dictaste.com");
    expect(validateApiBaseUrl("http://localhost:4173/")).toBe("http://localhost:4173");
    expect(validateApiBaseUrl("http://127.0.0.1:4173")).toBe("http://127.0.0.1:4173");

    expect(() => validateApiBaseUrl("http://dictaste.com")).toThrow(/HTTPS/i);
    expect(() => validateApiBaseUrl("http://evil.example:8080")).toThrow(/HTTPS/i);
    expect(() => validateApiBaseUrl("https://user:pass@dictaste.com")).toThrow(/credentials/i);
    expect(() => validateApiBaseUrl("javascript:alert(1)")).toThrow(/HTTPS/i);
  });

  it("recovers safely from tampered or malformed stored settings", async () => {
    store.set(SETTINGS_KEY, JSON.stringify({
      provider: "evil-provider",
      language: "<script>alert(1)</script>",
      apiBaseUrl: "http://evil.example",
      rememberKeys: "yes"
    }));

    const loaded = await loadSettings();
    expect(loaded.provider).toBe("local");
    expect(loaded.language).toBe("en-US");
    expect(loaded.apiBaseUrl).toBe("https://dictaste.com");
    expect(loaded.rememberKeys).toBe(false);
  });

  it("restricts local LLM URLs to localhost/127.0.0.1 and normalizes /v1", () => {
    expect(validateLocalLlmBaseUrl("")).toBe("http://127.0.0.1:11434/v1");
    expect(validateLocalLlmBaseUrl("http://127.0.0.1:11434")).toBe("http://127.0.0.1:11434/v1");
    expect(validateLocalLlmBaseUrl("http://localhost:1234/v1/")).toBe("http://localhost:1234/v1");

    expect(() => validateLocalLlmBaseUrl("http://192.168.1.50:11434/v1")).toThrow(/localhost or 127\.0\.0\.1/i);
    expect(() => validateLocalLlmBaseUrl("https://evil.example/v1")).toThrow(/localhost or 127\.0\.0\.1/i);
    expect(() => validateLocalLlmBaseUrl("http://user:pass@127.0.0.1:11434/v1")).toThrow(/credentials/i);
  });
});
