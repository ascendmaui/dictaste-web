import { Preferences } from "@capacitor/preferences";

export interface HistoryItem {
  id: string;
  transcript: string;
  polished: string;
  createdAt: string;
}

const HISTORY_KEY = "dictaste.mobile.history.v1";
const MAX_HISTORY = 20;
const MAX_ITEM_CHARS = 32_000;

export async function loadHistory(): Promise<HistoryItem[]> {
  const { value } = await Preferences.get({ key: HISTORY_KEY });
  if (!value) return [];
  try {
    const parsed = JSON.parse(value) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isValidHistoryItem).slice(0, MAX_HISTORY);
  } catch {
    return [];
  }
}

export async function addHistory(item: HistoryItem): Promise<HistoryItem[]> {
  const current = await loadHistory();
  const sanitized: HistoryItem = {
    id: item.id.slice(0, 128),
    transcript: item.transcript.slice(0, MAX_ITEM_CHARS),
    polished: item.polished.slice(0, MAX_ITEM_CHARS),
    createdAt: item.createdAt.slice(0, 64)
  };
  const next = [sanitized, ...current.filter((entry) => entry.id !== sanitized.id)].slice(0, MAX_HISTORY);
  await Preferences.set({ key: HISTORY_KEY, value: JSON.stringify(next) });
  return next;
}

export async function clearHistory(): Promise<void> {
  await Preferences.remove({ key: HISTORY_KEY });
}

function isValidHistoryItem(entry: unknown): entry is HistoryItem {
  if (entry == null || typeof entry !== "object" || Array.isArray(entry)) return false;
  const record = entry as Record<string, unknown>;
  return (
    typeof record.id === "string" &&
    record.id.length > 0 &&
    record.id.length <= 128 &&
    typeof record.transcript === "string" &&
    record.transcript.length <= MAX_ITEM_CHARS &&
    typeof record.polished === "string" &&
    record.polished.length <= MAX_ITEM_CHARS &&
    typeof record.createdAt === "string" &&
    record.createdAt.length <= 64
  );
}
