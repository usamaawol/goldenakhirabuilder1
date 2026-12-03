import { beforeEach, describe, expect, it, vi } from "vitest";
import { enqueueSyncItem, getPendingSyncItems, syncPendingQuranData } from "./quranOfflineDb";

const setDocMock = vi.fn().mockResolvedValue(undefined);
const updateDocMock = vi.fn().mockResolvedValue(undefined);
const deleteDocMock = vi.fn().mockResolvedValue(undefined);

vi.mock("./firebase", () => ({
  db: {},
}));

vi.mock("firebase/firestore", () => ({
  doc: vi.fn((_db, col, id) => ({ col, id })),
  serverTimestamp: vi.fn(() => "SERVER_TS"),
  setDoc: (...args: unknown[]) => setDocMock(...args),
  updateDoc: (...args: unknown[]) => updateDocMock(...args),
  deleteDoc: (...args: unknown[]) => deleteDocMock(...args),
}));

describe("quranOfflineDb sync queue", () => {
  beforeEach(() => {
    window.localStorage.clear();
    setDocMock.mockClear();
    updateDocMock.mockClear();
    deleteDocMock.mockClear();
  });

  it("queues offline mutations and syncs them without duplicates when online", async () => {
    Object.defineProperty(navigator, "onLine", { configurable: true, value: false });

    await enqueueSyncItem({
      userId: "user-1",
      entity: "bookmark",
      operation: "upsert",
      collectionName: "quranBookmarks",
      docId: "user-1_1_1",
      payload: { id: "user-1_1_1", ayah: 1 },
      updatedAt: "2026-12-03T10:00:00.000Z",
    });
    await enqueueSyncItem({
      userId: "user-1",
      entity: "bookmark",
      operation: "upsert",
      collectionName: "quranBookmarks",
      docId: "user-1_1_1",
      payload: { id: "user-1_1_1", ayah: 1, label: "Updated" },
      updatedAt: "2026-12-03T10:01:00.000Z",
    });

    // Deduplicated by entity:docId
    expect(await getPendingSyncItems("user-1")).toHaveLength(1);

    // Offline sync does not flush
    const offlineSync = await syncPendingQuranData("user-1");
    expect(offlineSync).toEqual({ synced: 0, remaining: 1 });

    // Reconnect and sync
    Object.defineProperty(navigator, "onLine", { configurable: true, value: true });
    const onlineSync = await syncPendingQuranData("user-1");
    expect(onlineSync).toEqual({ synced: 1, remaining: 0 });
    expect(updateDocMock).toHaveBeenCalledTimes(1);
  });
});
