import { Preferences } from "@capacitor/preferences";

export type PolishProvider = "local" | "dictaste" | "gemini" | "openai" | "xai" | "nvidia" | "ollama";

export interface DictasteSettings {
  provider: PolishProvider;
  language: string;
  apiBaseUrl: string;
  licenseKey: string;
  geminiApiKey: string;
  geminiModel: string;
  openaiApiKey: string;
  openaiModel: string;
  xaiApiKey: string;
  xaiModel: string;
  nvidiaApiKey: string;
  nvidiaModel: string;
  nvidiaDemoApiBaseUrl: string;
  localLlmBaseUrl: string;
  localLlmModel: string;
  localLlmApiKey: string;
  rememberKeys: boolean;
  autoPolish: boolean;
}

const SETTINGS_KEY = "dictaste.mobile.settings.v1";

const VALID_PROVIDERS = new Set<PolishProvider>([
  "local",
  "dictaste",
  "gemini",
  "openai",
  "xai",
  "nvidia",
  "ollama"
]);

const LOOPBACK_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]", "::1"]);
const LANGUAGE_PATTERN = /^[a-z]{2,3}(?:-[A-Za-z0-9]{2,8})*$/;

export const defaultSettings: DictasteSettings = {
  provider: "local",
  language: "en-US",
  apiBaseUrl: "https://dictaste.com",
  licenseKey: "",
  geminiApiKey: "",
  geminiModel: "gemini-3.7-flash",
  openaiApiKey: "",
  openaiModel: "gpt-5.6",
  xaiApiKey: "",
  xaiModel: "grok-4.6",
  nvidiaApiKey: "",
  nvidiaModel: "nvidia/llama-3.3-nemotron-super-49b-v1.5",
  nvidiaDemoApiBaseUrl: "https://dictaste.com",
  localLlmBaseUrl: "http://127.0.0.1:11434/v1",
  localLlmModel: "llama3.2",
  localLlmApiKey: "",
  rememberKeys: false,
  autoPolish: false
};

export function stripSecretKeys(settings: DictasteSettings): DictasteSettings {
  return {
    ...settings,
    licenseKey: "",
    geminiApiKey: "",
    openaiApiKey: "",
    xaiApiKey: "",
    nvidiaApiKey: "",
    localLlmApiKey: ""
  };
}

export function hasAnySavedOrDraftKey(settings: DictasteSettings): boolean {
  return Boolean(
    settings.licenseKey.trim() ||
      settings.geminiApiKey.trim() ||
      settings.openaiApiKey.trim() ||
      settings.xaiApiKey.trim() ||
      settings.nvidiaApiKey.trim() ||
      settings.localLlmApiKey.trim()
  );
}

export async function loadSettings(): Promise<DictasteSettings> {
  const { value } = await Preferences.get({ key: SETTINGS_KEY });
  if (!value) return defaultSettings;

  try {
    const parsed = JSON.parse(value) as unknown;
    if (parsed == null || typeof parsed !== "object" || Array.isArray(parsed)) {
      return defaultSettings;
    }
    const record = parsed as Record<string, unknown>;
    const rememberKeys = record.rememberKeys === true;
    const sanitized: DictasteSettings = {
      provider: isValidProvider(record.provider) ? record.provider : defaultSettings.provider,
      language: sanitizeLanguage(record.language),
      apiBaseUrl: safeOrDefaultApiBase(record.apiBaseUrl, defaultSettings.apiBaseUrl),
      licenseKey: rememberKeys ? readString(record.licenseKey) : "",
      geminiApiKey: rememberKeys ? readString(record.geminiApiKey) : "",
      geminiModel: readNonEmptyString(record.geminiModel, defaultSettings.geminiModel),
      openaiApiKey: rememberKeys ? readString(record.openaiApiKey) : "",
      openaiModel: readNonEmptyString(record.openaiModel, defaultSettings.openaiModel),
      xaiApiKey: rememberKeys ? readString(record.xaiApiKey) : "",
      xaiModel: readNonEmptyString(record.xaiModel, defaultSettings.xaiModel),
      nvidiaApiKey: rememberKeys ? readString(record.nvidiaApiKey) : "",
      nvidiaModel: readNonEmptyString(record.nvidiaModel, defaultSettings.nvidiaModel),
      nvidiaDemoApiBaseUrl: safeOrDefaultApiBase(
        record.nvidiaDemoApiBaseUrl,
        defaultSettings.nvidiaDemoApiBaseUrl
      ),
      localLlmBaseUrl: safeOrDefaultLocalLlmBase(
        record.localLlmBaseUrl,
        defaultSettings.localLlmBaseUrl
      ),
      localLlmModel: readNonEmptyString(record.localLlmModel, defaultSettings.localLlmModel),
      localLlmApiKey: rememberKeys ? readString(record.localLlmApiKey) : "",
      rememberKeys,
      autoPolish: record.autoPolish === true
    };

    if (!rememberKeys && hasRawKeyProperty(record)) {
      await Preferences.set({ key: SETTINGS_KEY, value: JSON.stringify(sanitized) });
    }
    return sanitized;
  } catch {
    return defaultSettings;
  }
}

export async function saveSettings(settings: DictasteSettings): Promise<void> {
  const normalized: DictasteSettings = {
    ...settings,
    apiBaseUrl: validateApiBaseUrl(settings.apiBaseUrl),
    nvidiaDemoApiBaseUrl: validateApiBaseUrl(settings.nvidiaDemoApiBaseUrl),
    localLlmBaseUrl: validateLocalLlmBaseUrl(settings.localLlmBaseUrl)
  };
  const persisted = normalized.rememberKeys ? normalized : stripSecretKeys(normalized);
  await Preferences.set({ key: SETTINGS_KEY, value: JSON.stringify(persisted) });
}

export async function clearSavedKeys(current: DictasteSettings): Promise<DictasteSettings> {
  const cleared: DictasteSettings = {
    ...stripSecretKeys(current),
    rememberKeys: false,
    apiBaseUrl: safeOrDefaultApiBase(current.apiBaseUrl, defaultSettings.apiBaseUrl),
    nvidiaDemoApiBaseUrl: safeOrDefaultApiBase(
      current.nvidiaDemoApiBaseUrl,
      defaultSettings.nvidiaDemoApiBaseUrl
    ),
    localLlmBaseUrl: safeOrDefaultLocalLlmBase(
      current.localLlmBaseUrl,
      defaultSettings.localLlmBaseUrl
    )
  };
  await Preferences.set({ key: SETTINGS_KEY, value: JSON.stringify(cleared) });
  return cleared;
}

export function validateApiBaseUrl(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return defaultSettings.apiBaseUrl;

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error("Enter a valid API URL starting with https://.");
  }

  if (parsed.username || parsed.password) {
    throw new Error("API URL must not include embedded credentials.");
  }

  const isHttps = parsed.protocol === "https:";
  const isLocalHttp = parsed.protocol === "http:" && LOOPBACK_HOSTS.has(parsed.hostname.toLowerCase());
  if (!isHttps && !isLocalHttp) {
    throw new Error("API URL must use HTTPS (http:// is only allowed for localhost).");
  }

  parsed.search = "";
  parsed.hash = "";
  const formatted = parsed.toString().replace(/\/+$/, "");
  return formatted || defaultSettings.apiBaseUrl;
}

export function validateLocalLlmBaseUrl(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return defaultSettings.localLlmBaseUrl;

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error("Local LLM URL must use localhost or 127.0.0.1 (for example http://127.0.0.1:11434/v1).");
  }

  if (parsed.username || parsed.password) {
    throw new Error("API URL must not include embedded credentials.");
  }

  const isAllowedProtocol = parsed.protocol === "http:" || parsed.protocol === "https:";
  const isLoopback = LOOPBACK_HOSTS.has(parsed.hostname.toLowerCase());
  if (!isAllowedProtocol || !isLoopback) {
    throw new Error("Local LLM URL must use localhost or 127.0.0.1 (for example http://127.0.0.1:11434/v1).");
  }

  parsed.search = "";
  parsed.hash = "";
  const cleanPath = parsed.pathname.replace(/\/+$/, "");
  const normalizedPath = !cleanPath ? "/v1" : cleanPath;
  return `${parsed.origin}${normalizedPath}`;
}

export function normalizeApiBase(value: string): string {
  return validateApiBaseUrl(value);
}

function safeOrDefaultApiBase(value: unknown, fallback: string): string {
  if (typeof value !== "string" || !value.trim()) return fallback;
  try {
    return validateApiBaseUrl(value);
  } catch {
    return fallback;
  }
}

function safeOrDefaultLocalLlmBase(value: unknown, fallback: string): string {
  if (typeof value !== "string" || !value.trim()) return fallback;
  try {
    return validateLocalLlmBaseUrl(value);
  } catch {
    return fallback;
  }
}

function isValidProvider(value: unknown): value is PolishProvider {
  return typeof value === "string" && VALID_PROVIDERS.has(value as PolishProvider);
}

function sanitizeLanguage(value: unknown): string {
  if (typeof value !== "string") return defaultSettings.language;
  const trimmed = value.trim();
  return LANGUAGE_PATTERN.test(trimmed) ? trimmed : defaultSettings.language;
}

function readString(value: unknown): string {
  return typeof value === "string" ? value.slice(0, 512) : "";
}

function readNonEmptyString(value: unknown, fallback: string): string {
  if (typeof value !== "string") return fallback;
  const trimmed = value.trim().slice(0, 160);
  return trimmed || fallback;
}

function hasRawKeyProperty(record: Record<string, unknown>): boolean {
  return ["licenseKey", "geminiApiKey", "openaiApiKey", "xaiApiKey", "nvidiaApiKey", "localLlmApiKey"].some(
    (field) => typeof record[field] === "string" && (record[field] as string).length > 0
  );
}
