import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  docs: new Map<string, Record<string, unknown>>(),
  nextId: 1,
  writes: 0,
  whereCalls: [] as Array<{ field: string; value: unknown }>,
}));

vi.mock("./firebase", () => ({ db: { name: "mock-db" } }));

vi.mock("firebase/firestore", () => ({
  collection: (_db: unknown, name: string) => ({ type: "collection", name }),
  doc: (...args: unknown[]) => {
    if (args.length === 1) {
      const ref = args[0] as { type: string; name: string };
      return { id: `generated-${state.nextId++}`, path: `${ref.name}` };
    }
    const id = args[2] as string;
    return { id, path: `${args[1] as string}/${id}` };
  },
  where: (field: string, _operator: string, value: unknown) => {
    state.whereCalls.push({ field, value });
    return { field, value };
  },
  query: (ref: unknown, clause: unknown) => ({ ref, clause }),
  getDocs: async (queryRef: { clause: { field: string; value: unknown } }) => {
    const { field, value } = queryRef.clause;
    return {
      docs: [...state.docs.entries()]
        .filter(([, data]) => data[field] === value)
        .map(([id, data]) => ({ id, data: () => data })),
    };
  },
  getDoc: mockGetDoc,
  setDoc: async (ref: { id: string }, data: Record<string, unknown>) => {
    state.writes += 1;
    state.docs.set(ref.id, data);
  },
  updateDoc: async (ref: { id: string }, patch: Record<string, unknown>) => {
    state.writes += 1;
    state.docs.set(ref.id, { ...state.docs.get(ref.id), ...patch });
  },
  deleteDoc: async (ref: { id: string }) => {
    state.writes += 1;
    state.docs.delete(ref.id);
  },
  runTransaction: async (_db: unknown, callback: (tx: {
    get: typeof mockGetDoc;
    update: (ref: { id: string }, patch: Record<string, unknown>) => void;
  }) => Promise<unknown>) => callback({
    get: mockGetDoc,
    update: (ref, patch) => {
      state.writes += 1;
      state.docs.set(ref.id, { ...state.docs.get(ref.id), ...patch });
    },
  }),
}));

async function mockGetDoc(ref: { id: string }) {
  const data = state.docs.get(ref.id);
  return { exists: () => Boolean(data), data: () => data };
}

import {
  createJournalEntry, deleteJournalEntry, getJournalEntries, JOURNAL_ALLOWED_CATEGORIES, updateJournalEntry,
} from "./journalService";
import { JournalConflictError, JournalOwnershipError, JournalValidationError } from "./journalErrors";
import { JOURNAL_CATEGORIES } from "./journalCatalog";
import type { JournalInput } from "./journalTypes";

const EARLIER = "2026-06-15T08:00:00.000Z";
const NOW = new Date("2026-06-15T09:00:00.000Z");

function input(overrides: Partial<JournalInput> = {}): JournalInput {
  return {
    title: "My reflection",
    content: "الحمد لله، هذا نص عربي كما كتبته.",
    category: null,
    entryDate: "2026-06-15",
    ...overrides,
  };
}

function store(overrides: Record<string, unknown> = {}): string {
  const id = typeof overrides.id === "string"
    ? overrides.id
    : `entry-${state.docs.size + 1}`;
  state.docs.set(id, {
    id,
    userId: "user-1",
    title: "Existing",
    content: "Existing content",
    category: "gratitude",
    entryDate: "2026-06-15",
    createdAt: EARLIER,
    updatedAt: EARLIER,
    revision: 1,
    ...overrides,
  });
  return id;
}

beforeEach(() => {
  state.docs.clear();
  state.nextId = 1;
  state.writes = 0;
  state.whereCalls = [];
});

describe("journal service storage", () => {
  it("creates an owner-scoped entry with exact user text and revision 1", async () => {
    const content = "   نص عربي مع مسافات  \n سطر ثانٍ  ";
    const created = await createJournalEntry("user-1", input({ content }), NOW);
    const stored = state.docs.get(created.id);

    expect(stored).toMatchObject({
      id: created.id,
      userId: "user-1",
      content,
      category: null,
      entryDate: "2026-06-15",
      createdAt: NOW.toISOString(),
      updatedAt: NOW.toISOString(),
      revision: 1,
    });
    expect(stored?.content).toBe(content);
    expect(JOURNAL_ALLOWED_CATEGORIES).toEqual([...JOURNAL_CATEGORIES]);
  });

  it("does not write when input validation fails", async () => {
    await expect(createJournalEntry("user-1", input({ title: " " }), NOW))
      .rejects.toBeInstanceOf(JournalValidationError);
    expect(state.writes).toBe(0);
  });

  it("loads only the authenticated user's valid entries in newest order", async () => {
    store({ id: "older", title: "Older", createdAt: "2026-06-14T08:00:00.000Z" });
    store({ id: "newer", title: "Newer", createdAt: "2026-06-16T08:00:00.000Z" });
    store({ id: "foreign", userId: "user-2" });
    store({ id: "malformed", title: "" });

    const loaded = await getJournalEntries("user-1", 5);
    expect(state.whereCalls).toEqual([{ field: "userId", value: "user-1" }]);
    expect(loaded.map((entry) => entry.id)).toEqual(["newer", "older"]);
  });
});

describe("journal service concurrency and ownership", () => {
  it("updates a matching revision without losing exact user text", async () => {
    const id = store();
    const updated = await updateJournalEntry(
      "user-1", id, input({ title: "   Updated   ", content: " GERİŞ " }), 1, NOW,
    );

    expect(updated.revision).toBe(2);
    expect(updated.title).toBe("   Updated   ");
    expect(updated.content).toBe(" GERİŞ ");
    expect(state.docs.get(id)).toMatchObject({ title: "   Updated   ", content: " GERİŞ ", revision: 2 });
    expect(Date.parse(updated.updatedAt)).toBeGreaterThan(Date.parse(EARLIER));
  });

  it("rejects stale revisions without mutating the document", async () => {
    const id = store({ revision: 3 });
    await expect(updateJournalEntry("user-1", id, input(), 1, NOW))
      .rejects.toBeInstanceOf(JournalConflictError);
    expect(state.docs.get(id)?.title).toBe("Existing");
    expect(state.writes).toBe(0);
  });

  it("rejects another user's document before reading or writing content", async () => {
    const id = store({ userId: "user-2" });
    await expect(updateJournalEntry("user-1", id, input(), 1, NOW))
      .rejects.toBeInstanceOf(JournalOwnershipError);
    await expect(deleteJournalEntry("user-1", id))
      .rejects.toBeInstanceOf(JournalOwnershipError);
    expect(state.docs.has(id)).toBe(true);
  });

  it("deletes only an owned entry", async () => {
    const id = store();
    await deleteJournalEntry("user-1", id);
    expect(state.docs.has(id)).toBe(false);
  });
});
