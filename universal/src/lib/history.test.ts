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

import { addHistory, clearHistory, loadHistory } from "./history";

const HISTORY_KEY = "dictaste.mobile.history.v1";

afterEach(() => {
  store.clear();
  vi.clearAllMocks();
});

describe("history storage sanitization", () => {
  it("ignores non-array or malformed entries in storage", async () => {
    store.set(HISTORY_KEY, JSON.stringify({ not: "an-array" }));
    await expect(loadHistory()).resolves.toEqual([]);

    store.set(HISTORY_KEY, JSON.stringify([
      null,
      { id: "", transcript: "bad", polished: "bad", createdAt: "now" },
      { id: "ok-1", transcript: "raw", polished: "Clean.", createdAt: "2026-10-20T00:00:00Z" },
      { id: "bad-2", transcript: 123, polished: {}, createdAt: "now" }
    ]));

    const items = await loadHistory();
    expect(items).toHaveLength(1);
    expect(items[0]?.id).toBe("ok-1");
  });

  it("adds and clears history items cleanly", async () => {
    const updated = await addHistory({
      id: "item-1",
      transcript: "um hello",
      polished: "Hello.",
      createdAt: "2026-10-20T00:00:00Z"
    });
    expect(updated).toHaveLength(1);

    await clearHistory();
    await expect(loadHistory()).resolves.toEqual([]);
  });
});
