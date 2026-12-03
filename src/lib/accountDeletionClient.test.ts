import { describe, expect, it, beforeEach, vi } from "vitest";
import type { User } from "firebase/auth";
import {
  clearLocalUserData,
  deleteAuthenticatedAccount,
  getAccountDeletionEndpoint,
} from "./accountDeletionService";
import {
  enqueueSyncItem,
  getAllAudioDownloadRecords,
  getPendingSyncItems,
  saveAudioDownloadRecord,
} from "./quranOfflineDb";

const mockReauthPopup = vi.fn().mockResolvedValue(undefined);
const mockSignOut = vi.fn().mockResolvedValue(undefined);

vi.mock("firebase/auth", async (importOriginal) => {
  const actual = await importOriginal<typeof import("firebase/auth")>();
  return {
    ...actual,
    reauthenticateWithPopup: (...args: unknown[]) => mockReauthPopup(...args),
    signOut: (...args: unknown[]) => mockSignOut(...args),
  };
});

describe("accountDeletionService client behavior & IndexedDB cleanup (I3)", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  it("defaults to /api/delete-account", () => {
    expect(getAccountDeletionEndpoint()).toBe("/api/delete-account");
  });

  it("removes deleted user's syncQueue and localStorage keys while preserving other users and audio downloads", async () => {
    localStorage.setItem("golden-akhira-user:uid-del", '{"name":"Del"}');
    localStorage.setItem("golden-akhira-user:uid-keep", '{"name":"Keep"}');

    await saveAudioDownloadRecord({
      id: "ar.alafasy:1",
      reciterId: "ar.alafasy",
      surahId: 1,
      status: "downloaded",
      downloadedAyahs: 7,
      totalAyahs: 7,
      bytesEstimated: 200000,
      updatedAt: "2026-12-03T00:00:00Z",
    });

    await enqueueSyncItem({
      userId: "uid-del",
      entity: "bookmark",
      operation: "upsert",
      collectionName: "quranBookmarks",
      docId: "uid-del_1_1",
      payload: { userId: "uid-del" },
      updatedAt: "2026-12-03T00:00:00Z",
    });

    await enqueueSyncItem({
      userId: "uid-keep",
      entity: "note",
      operation: "upsert",
      collectionName: "quranNotes",
      docId: "uid-keep_1_2",
      payload: { userId: "uid-keep" },
      updatedAt: "2026-12-03T00:00:00Z",
    });

    await clearLocalUserData("uid-del");

    expect(localStorage.getItem("golden-akhira-user:uid-del")).toBeNull();
    expect(localStorage.getItem("golden-akhira-user:uid-keep")).toBe('{"name":"Keep"}');

    const delQueue = await getPendingSyncItems("uid-del");
    const keepQueue = await getPendingSyncItems("uid-keep");
    expect(delQueue).toHaveLength(0);
    expect(keepQueue).toHaveLength(1);
    expect(keepQueue[0].docId).toBe("uid-keep_1_2");

    const audioDownloads = await getAllAudioDownloadRecords();
    expect(audioDownloads.some((r) => r.id === "ar.alafasy:1")).toBe(true);
  });

  it("does not clear local data or sign out when /api/delete-account fails", async () => {
    localStorage.setItem("golden-akhira-user:uid-del", '{"name":"Del"}');
    const mockUser = {
      uid: "uid-del",
      email: "del@example.com",
      providerData: [{ providerId: "google.com" }],
      getIdToken: vi.fn().mockResolvedValue("fresh-id-token"),
    } as unknown as User;

    const fetchImpl = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ ok: false, error: "Account deletion failed. Please try again later." }), {
        status: 500,
      }),
    );

    await expect(
      deleteAuthenticatedAccount(mockUser, { fetchImpl }),
    ).rejects.toThrow("Account deletion failed. Please try again later.");

    expect(fetchImpl).toHaveBeenCalledWith(
      "/api/delete-account",
      expect.objectContaining({
        method: "POST",
        headers: expect.objectContaining({ Authorization: "Bearer fresh-id-token" }),
      }),
    );
    expect(localStorage.getItem("golden-akhira-user:uid-del")).toBe('{"name":"Del"}');
    expect(mockSignOut).not.toHaveBeenCalled();
  });

  it("clears local data and signs out only after /api/delete-account returns 200 ok", async () => {
    localStorage.setItem("golden-akhira-user:uid-del", '{"name":"Del"}');
    const mockUser = {
      uid: "uid-del",
      email: "del@example.com",
      providerData: [{ providerId: "google.com" }],
      getIdToken: vi.fn().mockResolvedValue("fresh-id-token"),
    } as unknown as User;

    const fetchImpl = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ ok: true, deletedDocs: 14 }), { status: 200 }),
    );

    const res = await deleteAuthenticatedAccount(mockUser, { fetchImpl });
    expect(res).toEqual({ ok: true, deletedDocs: 14 });
    expect(localStorage.getItem("golden-akhira-user:uid-del")).toBeNull();
    expect(mockSignOut).toHaveBeenCalledTimes(1);
  });
});
