"use client";

import { assign, fromPromise, setup } from "xstate";

import type {
  BookmarkFieldErrors,
  BookmarkItem,
} from "@/components/bookmark/types";
import {
  bookmarkInputSchema,
  type BookmarkInput,
} from "@/lib/validation/bookmark";

const GUEST_STORAGE_KEY = "shiori_guest_bookmarks_v1";
const GUEST_SYNC_LOCK_KEY = "shiori_guest_sync_lock_v1";
const GUEST_SYNC_TAB_ID_KEY = "shiori_guest_sync_tab_id_v1";
const MAX_SYNC_ATTEMPTS = 5;
const GUEST_SYNC_LOCK_TTL_MS = 15_000;
const GUEST_SYNC_WAIT_TIMEOUT_MS = 8_000;

type BookmarkMachineContext = {
  isAuthenticated: boolean;
  guestBookmarks: BookmarkItem[];
  title: string;
  url: string;
  fieldErrors: BookmarkFieldErrors;
  globalError: string | null;
  pendingDeleteId: string | null;
  parsedSubmission: BookmarkInput | null;
  pendingRemoteAdd: BookmarkInput | null;
  pendingRemoteDeleteId: string | null;
  syncedRemoteBookmarks: BookmarkItem[] | null;
  syncAttempts: number;
  maxSyncAttempts: number;
};

type BookmarkMachineEvent =
  | { type: "TITLE_CHANGED"; value: string }
  | { type: "URL_CHANGED"; value: string }
  | { type: "SUBMIT_ADD" }
  | { type: "DELETE_BOOKMARK"; id: string }
  | { type: "DISMISS_ERROR" }
  | { type: "RETRY_SYNC" }
  | { type: "REMOTE_ADD_SUCCEEDED" }
  | { type: "REMOTE_ADD_FAILED"; message: string }
  | { type: "REMOTE_DELETE_SUCCEEDED" }
  | { type: "REMOTE_DELETE_FAILED"; message: string }
  | { type: "REALTIME_ERROR"; message: string }
  | { type: "SYNC_REMOTE_APPLIED" };

type BookmarkMachineInput = {
  isAuthenticated: boolean;
};

export const bookmarkMachine = setup({
  types: {} as {
    context: BookmarkMachineContext;
    events: BookmarkMachineEvent;
    input: BookmarkMachineInput;
  },
  actors: {
    syncGuestBookmarks: fromPromise<
      BookmarkItem[],
      { bookmarks: BookmarkItem[] }
    >(async ({ input }) => {
      return runWithGuestSyncMutex(async () => {
        const serializableBookmarks = input.bookmarks.map((bookmark) => ({
          title: bookmark.title,
          url: bookmark.url,
        }));

        if (serializableBookmarks.length === 0 || !hasPersistedGuestBookmarks()) {
          return fetchRemoteBookmarksSnapshot();
        }

        const lock = acquireGuestSyncLock();

        if (!lock.acquired) {
          const settled = await waitForGuestSyncToSettle(GUEST_SYNC_WAIT_TIMEOUT_MS);
          if (!settled) {
            throw new Error(
              "Bookmark sync is already running in another tab. Retrying shortly.",
            );
          }

          return fetchRemoteBookmarksSnapshot();
        }

        try {
          const response = await fetch("/api/bookmarks/sync", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              bookmarks: serializableBookmarks,
            }),
          });

          if (!response.ok) {
            throw new Error(await readErrorMessage(response));
          }

          const payload = (await response.json()) as {
            bookmarks?: BookmarkItem[];
          };

          // Ensure queued tabs observe no pending guest data and skip duplicate sync posts.
          clearGuestBookmarks();

          return payload.bookmarks ?? [];
        } finally {
          releaseGuestSyncLock(lock.ownerId);
        }
      });
    }),
  },
          
  guards: {
    shouldSyncGuestBookmarks: ({ context }) =>
      context.isAuthenticated && context.guestBookmarks.length > 0,
    hasUnsyncedGuestBookmarks: ({ context }) => context.guestBookmarks.length > 0,
    hasValidSubmission: ({ context }) => Boolean(context.parsedSubmission),
    isAuthenticated: ({ context }) => context.isAuthenticated,
    isLocalPendingDelete: ({ context }) =>
      Boolean(context.pendingDeleteId?.startsWith("local-")),
    canRetrySync: ({ context }) =>
      context.guestBookmarks.length > 0 &&
      context.syncAttempts < context.maxSyncAttempts,
  },
  delays: {
    syncBackoffDelay: ({ context }) => getBackoffDelayMs(context.syncAttempts),
  },
  actions: {
    hydrateGuestBookmarks: assign(() => ({
      guestBookmarks: loadGuestBookmarks(),
    })),
    validateSubmission: assign(({ context }) => {
      const parsed = bookmarkInputSchema.safeParse({
        title: context.title,
        url: context.url,
      });

      if (!parsed.success) {
        const fields = parsed.error.flatten().fieldErrors;
        return {
          parsedSubmission: null,
          fieldErrors: {
            title: fields.title?.[0],
            url: fields.url?.[0],
          },
        };
      }

      return {
        parsedSubmission: parsed.data,
        fieldErrors: {},
        globalError: null,
      };
    }),
    queueRemoteAdd: assign(({ context }) => {
      if (!context.parsedSubmission) {
        return {};
      }

      return {
        pendingRemoteAdd: context.parsedSubmission,
      };
    }),
    clearPendingRemoteAdd: assign({
      pendingRemoteAdd: () => null,
    }),
    appendLocalBookmark: assign(({ context }) => {
      if (!context.parsedSubmission) {
        return {};
      }

      const localBookmark = createLocalBookmarkFromInput(context.parsedSubmission);
      return {
        guestBookmarks: [localBookmark, ...context.guestBookmarks],
      };
    }),
    removeLocalBookmark: assign(({ context }) => {
      if (!context.pendingDeleteId) {
        return {};
      }

      return {
        guestBookmarks: context.guestBookmarks.filter(
          (bookmark) => bookmark.id !== context.pendingDeleteId,
        ),
      };
    }),
    persistGuestBookmarks: ({ context }) => {
      saveGuestBookmarks(context.guestBookmarks);
    },
    clearGuestBookmarksStorage: () => {
      clearGuestBookmarks();
    },
    setPendingDeleteId: assign(({ event }) => {
      if (event.type !== "DELETE_BOOKMARK") {
        return {};
      }

      return {
        pendingDeleteId: event.id,
      };
    }),
    clearPendingDeleteId: assign({
      pendingDeleteId: () => null,
    }),
    queueRemoteDelete: assign(({ context }) => ({
      pendingRemoteDeleteId: context.pendingDeleteId,
    })),
    clearPendingRemoteDeleteId: assign({
      pendingRemoteDeleteId: () => null,
    }),
    resetForm: assign({
      title: () => "",
      url: () => "",
      parsedSubmission: () => null,
      fieldErrors: () => ({}),
    }),
    handleSyncFailure: assign(({ context }) => {
      const nextSyncAttempts = context.syncAttempts + 1;
      const hasAutomaticRetry = nextSyncAttempts < context.maxSyncAttempts;
      const previewDelaySeconds = Math.ceil(
        getBaseBackoffDelayMs(nextSyncAttempts) / 1000,
      );

      return {
        syncAttempts: nextSyncAttempts,
        globalError: hasAutomaticRetry
          ? `Could not sync local bookmarks. Retrying in about ${previewDelaySeconds}s (attempt ${nextSyncAttempts}/${context.maxSyncAttempts}).`
          : "Could not sync local bookmarks automatically. Click Retry sync.",
      };
    }),
    resetSyncState: assign({
      syncAttempts: () => 0,
      globalError: () => null,
    }),
    setAddError: assign(({ event }) => {
      if (event.type !== "REMOTE_ADD_FAILED") {
        return {};
      }

      return {
        globalError: event.message,
      };
    }),
    setDeleteError: assign(({ event }) => {
      if (event.type !== "REMOTE_DELETE_FAILED") {
        return {};
      }

      return {
        globalError: event.message,
      };
    }),
    setRealtimeError: assign(({ event }) => {
      if (event.type !== "REALTIME_ERROR") {
        return {};
      }

      return {
        globalError: event.message,
      };
    }),
    clearSyncedRemoteBookmarks: assign({
      syncedRemoteBookmarks: () => null,
    }),
  },
}).createMachine({
  id: "bookmarkApp",
  initial: "bootstrapping",
  context: ({ input }) => ({
    isAuthenticated: input.isAuthenticated,
    guestBookmarks: [],
    title: "",
    url: "",
    fieldErrors: {},
    globalError: null,
    pendingDeleteId: null,
    parsedSubmission: null,
    pendingRemoteAdd: null,
    pendingRemoteDeleteId: null,
    syncedRemoteBookmarks: null,
    syncAttempts: 0,
    maxSyncAttempts: MAX_SYNC_ATTEMPTS,
  }),
  states: {
    bootstrapping: {
      entry: ["hydrateGuestBookmarks"],
      always: [
        {
          guard: "shouldSyncGuestBookmarks",
          target: "syncingGuestBookmarks",
        },
        {
          target: "idle",
        },
      ],
    },
    syncingGuestBookmarks: {
      invoke: {
        src: "syncGuestBookmarks",
        input: ({ context }) => ({
          bookmarks: context.guestBookmarks,
        }),
        onDone: {
          target: "idle",
          actions: [
            assign(({ event }) => ({
              guestBookmarks: [],
              syncAttempts: 0,
              globalError: null,
              syncedRemoteBookmarks: event.output,
            })),
            "clearGuestBookmarksStorage",
          ],
        },
        onError: {
          target: "syncRetryWait",
          actions: "handleSyncFailure",
        },
      },
    },
    syncRetryWait: {
      on: {
        RETRY_SYNC: {
          guard: "hasUnsyncedGuestBookmarks",
          target: "syncingGuestBookmarks",
          actions: "resetSyncState",
        },
      },
      after: {
        syncBackoffDelay: [
          {
            guard: "canRetrySync",
            target: "syncingGuestBookmarks",
          },
          {
            target: "idle",
          },
        ],
      },
    },
    idle: {
      on: {
        RETRY_SYNC: {
          guard: "hasUnsyncedGuestBookmarks",
          target: "syncingGuestBookmarks",
          actions: "resetSyncState",
        },
        TITLE_CHANGED: {
          actions: assign(({ event }) => ({
            title: event.value,
            fieldErrors: {},
          })),
        },
        URL_CHANGED: {
          actions: assign(({ event }) => ({
            url: event.value,
            fieldErrors: {},
          })),
        },
        SUBMIT_ADD: {
          target: "validatingSubmission",
        },
        DELETE_BOOKMARK: {
          target: "decidingDeletion",
          actions: "setPendingDeleteId",
        },
        DISMISS_ERROR: {
          actions: assign({
            globalError: () => null,
          }),
        },
        REMOTE_ADD_SUCCEEDED: {
          actions: assign({
            globalError: () => null,
            pendingRemoteAdd: () => null,
          }),
        },
        REMOTE_ADD_FAILED: {
          actions: ["setAddError", "clearPendingRemoteAdd"],
        },
        REMOTE_DELETE_SUCCEEDED: {
          actions: assign({
            globalError: () => null,
            pendingDeleteId: () => null,
            pendingRemoteDeleteId: () => null,
          }),
        },
        REMOTE_DELETE_FAILED: {
          actions: [
            "setDeleteError",
            "clearPendingDeleteId",
            "clearPendingRemoteDeleteId",
          ],
        },
        REALTIME_ERROR: {
          actions: "setRealtimeError",
        },
        SYNC_REMOTE_APPLIED: {
          actions: "clearSyncedRemoteBookmarks",
        },
      },
    },
    validatingSubmission: {
      entry: ["validateSubmission"],
      always: [
        {
          guard: "hasValidSubmission",
          target: "decidingAddPath",
        },
        {
          target: "idle",
        },
      ],
    },
    decidingAddPath: {
      always: [
        {
          guard: "isAuthenticated",
          target: "idle",
          actions: ["queueRemoteAdd", "resetForm"],
        },
        {
          target: "addingLocalBookmark",
        },
      ],
    },
    addingLocalBookmark: {
      entry: ["appendLocalBookmark", "persistGuestBookmarks", "resetForm"],
      always: {
        target: "idle",
      },
    },
    decidingDeletion: {
      always: [
        {
          guard: "isLocalPendingDelete",
          target: "deletingLocalBookmark",
        },
        {
          guard: "isAuthenticated",
          target: "idle",
          actions: "queueRemoteDelete",
        },
        {
          target: "deletingLocalBookmark",
        },
      ],
    },
    deletingLocalBookmark: {
      entry: [
        "removeLocalBookmark",
        "persistGuestBookmarks",
        "clearPendingDeleteId",
      ],
      always: {
        target: "idle",
      },
    },
  },
});

function createLocalBookmarkFromInput(input: BookmarkInput): BookmarkItem {
  return {
    id: `local-${makeClientId()}`,
    title: input.title,
    url: input.url,
    createdAt: new Date().toISOString(),
  };
}

function loadGuestBookmarks() {
  if (typeof window === "undefined") {
    return [];
  }

  const raw = window.localStorage.getItem(GUEST_STORAGE_KEY);
  if (!raw) {
    return [];
  }

  const parsed = safeJsonParse(raw);
  if (!Array.isArray(parsed)) {
    return [];
  }

  const validated = parsed
    .map((entry) => bookmarkInputSchema.safeParse(entry))
    .filter((result) => result.success)
    .map((result) => result.data);

  return validated.map(createLocalBookmarkFromInput);
}

function saveGuestBookmarks(bookmarks: BookmarkItem[]) {
  if (typeof window === "undefined") {
    return;
  }

  if (bookmarks.length === 0) {
    window.localStorage.removeItem(GUEST_STORAGE_KEY);
    return;
  }

  const serializableBookmarks = bookmarks.map((bookmark) => ({
    title: bookmark.title,
    url: bookmark.url,
  }));

  window.localStorage.setItem(
    GUEST_STORAGE_KEY,
    JSON.stringify(serializableBookmarks),
  );
}

function clearGuestBookmarks() {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.removeItem(GUEST_STORAGE_KEY);
}

function makeClientId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }

  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

async function readErrorMessage(response: Response) {
  const payload = (await response.json().catch(() => null)) as
    | { error?: string }
    | null;
  return payload?.error ?? "Request failed.";
}

function getBaseBackoffDelayMs(attempt: number) {
  const minimumAttempt = Math.max(attempt, 1);
  const exponentialDelay = 1000 * 2 ** (minimumAttempt - 1);
  return Math.min(exponentialDelay, 30_000);
}

function getBackoffDelayMs(attempt: number) {
  const jitter = Math.floor(Math.random() * 500);
  return getBaseBackoffDelayMs(attempt) + jitter;
}

async function fetchRemoteBookmarksSnapshot() {
  const response = await fetch("/api/bookmarks", {
    method: "GET",
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(await readErrorMessage(response));
  }

  const payload = (await response.json()) as {
    bookmarks?: BookmarkItem[];
  };

  return payload.bookmarks ?? [];
}

function acquireGuestSyncLock() {
  const ownerId = getGuestSyncTabId();
  if (!ownerId || typeof window === "undefined") {
    return { acquired: true, ownerId: "server" };
  }

  const now = Date.now();
  const current = readGuestSyncLock();

  if (current && current.ownerId !== ownerId && current.expiresAt > now) {
    return { acquired: false, ownerId };
  }

  const nextLock = {
    ownerId,
    expiresAt: now + GUEST_SYNC_LOCK_TTL_MS,
  };

  window.localStorage.setItem(GUEST_SYNC_LOCK_KEY, JSON.stringify(nextLock));

  const verified = readGuestSyncLock();
  const acquired = verified
    ? verified.ownerId === ownerId && verified.expiresAt >= now
    : false;

  return { acquired, ownerId };
}

function releaseGuestSyncLock(ownerId: string) {
  if (typeof window === "undefined") {
    return;
  }

  const current = readGuestSyncLock();
  if (!current || current.ownerId !== ownerId) {
    return;
  }

  window.localStorage.removeItem(GUEST_SYNC_LOCK_KEY);
}

function readGuestSyncLock() {
  if (typeof window === "undefined") {
    return null;
  }

  const raw = window.localStorage.getItem(GUEST_SYNC_LOCK_KEY);
  if (!raw) {
    return null;
  }

  const parsed = safeJsonParse(raw);
  if (!parsed || typeof parsed !== "object") {
    return null;
  }

  const ownerId =
    "ownerId" in parsed && typeof parsed.ownerId === "string"
      ? parsed.ownerId
      : null;
  const expiresAt =
    "expiresAt" in parsed && typeof parsed.expiresAt === "number"
      ? parsed.expiresAt
      : null;

  if (!ownerId || !expiresAt) {
    return null;
  }

  return { ownerId, expiresAt };
}

function getGuestSyncTabId() {
  if (typeof window === "undefined") {
    return null;
  }

  const existing = window.sessionStorage.getItem(GUEST_SYNC_TAB_ID_KEY);
  if (existing) {
    return existing;
  }

  const next = makeClientId();
  window.sessionStorage.setItem(GUEST_SYNC_TAB_ID_KEY, next);
  return next;
}

async function waitForGuestSyncToSettle(timeoutMs: number) {
  if (typeof window === "undefined") {
    return true;
  }

  const startedAt = Date.now();

  while (Date.now() - startedAt < timeoutMs) {
    const lock = readGuestSyncLock();
    if (!lock || lock.expiresAt <= Date.now()) {
      return true;
    }

    await sleep(120);
  }

  return false;
}

function sleep(ms: number) {
  return new Promise<void>((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

async function runWithGuestSyncMutex<T>(task: () => Promise<T>) {
  if (
    typeof navigator !== "undefined" &&
    "locks" in navigator &&
    typeof navigator.locks?.request === "function"
  ) {
    return navigator.locks.request("shiori-guest-sync", async () => task());
  }

  return task();
}

function hasPersistedGuestBookmarks() {
  if (typeof window === "undefined") {
    return false;
  }

  const raw = window.localStorage.getItem(GUEST_STORAGE_KEY);
  if (!raw) {
    return false;
  }

  const parsed = safeJsonParse(raw);
  return Array.isArray(parsed) && parsed.length > 0;
}

function safeJsonParse(value: string) {
  try {
    return JSON.parse(value) as unknown;
  } catch {
    return null;
  }
}
