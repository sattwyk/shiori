import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import type { BookmarkItem } from "@/components/bookmark/types";
import { emitAuthSyncEvent } from "@/lib/auth/cross-tab";
import { createClient as createBrowserClient } from "@/lib/supabase/client";
import type { BookmarkInput } from "@/lib/validation/bookmark";

const MAX_SYNC_ATTEMPTS = 5;
const CROSS_TAB_SYNC_EVENT_KEY = "shiori_bookmarks_cross_tab_sync_v1";

type UseBookmarksServerStateParams = {
  isAuthenticated: boolean;
  userId: string | null;
  initialBookmarks: BookmarkItem[];
  pendingRemoteAdd: BookmarkInput | null;
  pendingRemoteDeleteId: string | null;
  syncedRemoteBookmarks: BookmarkItem[] | null;
  onRemoteAddSucceeded: () => void;
  onRemoteAddFailed: (message: string) => void;
  onRemoteDeleteSucceeded: () => void;
  onRemoteDeleteFailed: (message: string) => void;
  onRealtimeError: (message: string) => void;
  onSyncedRemoteApplied: () => void;
};

type UseBookmarksServerStateResult = {
  remoteBookmarks: BookmarkItem[];
  isSavingRemote: boolean;
  isDeletingRemote: boolean;
};

export function useBookmarksServerState({
  isAuthenticated,
  userId,
  initialBookmarks,
  pendingRemoteAdd,
  pendingRemoteDeleteId,
  syncedRemoteBookmarks,
  onRemoteAddSucceeded,
  onRemoteAddFailed,
  onRemoteDeleteSucceeded,
  onRemoteDeleteFailed,
  onRealtimeError,
  onSyncedRemoteApplied,
}: UseBookmarksServerStateParams): UseBookmarksServerStateResult {
  const queryClient = useQueryClient();
  const handleUnauthorizedSession = () => {
    emitAuthSyncEvent("SESSION_INVALIDATED");
    window.location.reload();
  };

  const bookmarksQuery = useQuery<BookmarkItem[]>({
    queryKey: ["bookmarks", userId ?? "guest"],
    queryFn: fetchRemoteBookmarks,
    enabled: isAuthenticated && Boolean(userId),
    initialData: isAuthenticated ? initialBookmarks : undefined,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });

  const addRemoteMutation = useMutation({
    mutationFn: postBookmark,
    onSuccess: (bookmark) => {
      if (userId) {
        queryClient.setQueryData<BookmarkItem[]>(
          bookmarksQueryKey(userId),
          (current = []) => upsertBookmark(current, bookmark),
        );
        emitCrossTabSync(userId);
      }

      onRemoteAddSucceeded();
    },
    onError: (error) => {
      if (isUnauthorizedError(error)) {
        handleUnauthorizedSession();
        return;
      }

      onRemoteAddFailed(
        getErrorMessage(error, "Failed to save bookmark. Please try again."),
      );
    },
  });

  const deleteRemoteMutation = useMutation({
    mutationFn: deleteBookmarkById,
    onSuccess: (_, bookmarkId) => {
      if (userId) {
        queryClient.setQueryData<BookmarkItem[]>(
          bookmarksQueryKey(userId),
          (current = []) =>
            current.filter((bookmark) => bookmark.id !== bookmarkId),
        );
        emitCrossTabSync(userId);
      }

      onRemoteDeleteSucceeded();
    },
    onError: (error) => {
      if (isUnauthorizedError(error)) {
        handleUnauthorizedSession();
        return;
      }

      onRemoteDeleteFailed(
        getErrorMessage(error, "Failed to delete bookmark. Please try again."),
      );
    },
  });

  const addRemote = addRemoteMutation.mutate;
  const isAddingRemote = addRemoteMutation.isPending;
  const deleteRemote = deleteRemoteMutation.mutate;
  const isDeletingRemote = deleteRemoteMutation.isPending;

  useEffect(() => {
    if (!isUnauthorizedError(bookmarksQuery.error)) {
      return;
    }

    handleUnauthorizedSession();
  }, [bookmarksQuery.error]);

  useEffect(() => {
    if (!isAuthenticated || !userId || !pendingRemoteAdd || isAddingRemote) {
      return;
    }

    addRemote(pendingRemoteAdd);
  }, [
    addRemote,
    isAuthenticated,
    isAddingRemote,
    pendingRemoteAdd,
    userId,
  ]);

  useEffect(() => {
    if (
      !isAuthenticated ||
      !userId ||
      !pendingRemoteDeleteId ||
      isDeletingRemote
    ) {
      return;
    }

    deleteRemote(pendingRemoteDeleteId);
  }, [
    deleteRemote,
    isDeletingRemote,
    isAuthenticated,
    pendingRemoteDeleteId,
    userId,
  ]);

  useEffect(() => {
    if (!isAuthenticated || !userId || !syncedRemoteBookmarks) {
      return;
    }

    queryClient.setQueryData(bookmarksQueryKey(userId), syncedRemoteBookmarks);
    onSyncedRemoteApplied();
  }, [
    isAuthenticated,
    onSyncedRemoteApplied,
    queryClient,
    syncedRemoteBookmarks,
    userId,
  ]);

  useEffect(() => {
    if (!isAuthenticated || !userId) {
      return;
    }

    let cancelled = false;
    let reconcileAttempts = 0;
    let retryTimer: ReturnType<typeof setTimeout> | null = null;
    let immediateReconcileTimer: ReturnType<typeof setTimeout> | null = null;

    const reconcileSnapshot = async () => {
      if (cancelled) {
        return;
      }

      const bookmarks = await fetchRemoteBookmarks();
      queryClient.setQueryData(bookmarksQueryKey(userId), bookmarks);
      reconcileAttempts = 0;

      if (retryTimer) {
        clearTimeout(retryTimer);
      }
      retryTimer = null;
    };

    const scheduleReconcile = () => {
      if (
        cancelled ||
        reconcileAttempts >= MAX_SYNC_ATTEMPTS ||
        retryTimer !== null
      ) {
        return;
      }

      reconcileAttempts += 1;
      const delayMs = getBackoffDelayMs(reconcileAttempts);

      retryTimer = setTimeout(() => {
        void reconcileSnapshot().catch(() => {
          retryTimer = null;
          scheduleReconcile();
        });
      }, delayMs);
    };

    const scheduleImmediateReconcile = () => {
      if (cancelled) {
        return;
      }

      if (immediateReconcileTimer) {
        clearTimeout(immediateReconcileTimer);
      }

      immediateReconcileTimer = setTimeout(() => {
        immediateReconcileTimer = null;
        void reconcileSnapshot().catch(() => {
          scheduleReconcile();
        });
      }, 120);
    };
    const reconcileNow = () => {
      void reconcileSnapshot().catch(() => {
        scheduleReconcile();
      });
    };

    const supabase = createBrowserClient();
    const channel = supabase
      .channel(`bookmarks-realtime:${userId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "bookmarks",
          filter: `user_id=eq.${userId}`,
        },
        (payload) => {
          if (payload.eventType === "INSERT") {
            const bookmark = mapInsertPayload(payload);
            if (bookmark) {
              queryClient.setQueryData<BookmarkItem[]>(
                bookmarksQueryKey(userId),
                (current = []) => upsertBookmark(current, bookmark),
              );
            } else {
              scheduleImmediateReconcile();
            }
          }

          if (payload.eventType === "DELETE") {
            const id = mapDeletePayload(payload);
            if (id) {
              queryClient.setQueryData<BookmarkItem[]>(
                bookmarksQueryKey(userId),
                (current = []) => current.filter((bookmark) => bookmark.id !== id),
              );
            } else {
              scheduleImmediateReconcile();
            }
          }

          if (payload.eventType === "UPDATE") {
            scheduleImmediateReconcile();
          }
        },
      );

    channel.subscribe((status) => {
      if (status === "SUBSCRIBED") {
        void reconcileSnapshot().catch(() => {
          scheduleReconcile();
        });
      }

      if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
        onRealtimeError(
          "Realtime connection failed. Updates from other tabs may be delayed.",
        );
        scheduleReconcile();
      }

      if (status === "CLOSED") {
        scheduleReconcile();
      }
    });

    const onStorage = (event: StorageEvent) => {
      if (event.key !== CROSS_TAB_SYNC_EVENT_KEY || !event.newValue) {
        return;
      }

      const payload = parseCrossTabSyncEvent(event.newValue);
      if (!payload || payload.userId !== userId) {
        return;
      }

      scheduleImmediateReconcile();
    };

    const onWindowFocus = () => {
      reconcileNow();
    };

    const onVisibilityChange = () => {
      if (document.visibilityState !== "visible") {
        return;
      }
      reconcileNow();
    };

    const onOnline = () => {
      reconcileNow();
    };

    window.addEventListener("storage", onStorage);
    window.addEventListener("focus", onWindowFocus);
    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("online", onOnline);

    return () => {
      cancelled = true;

      if (retryTimer) {
        clearTimeout(retryTimer);
      }
      if (immediateReconcileTimer) {
        clearTimeout(immediateReconcileTimer);
      }

      window.removeEventListener("storage", onStorage);
      window.removeEventListener("focus", onWindowFocus);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("online", onOnline);

      void supabase.removeChannel(channel);
    };
  }, [isAuthenticated, onRealtimeError, queryClient, userId]);

  return {
    remoteBookmarks: isAuthenticated ? (bookmarksQuery.data ?? []) : [],
    isSavingRemote: isAddingRemote,
    isDeletingRemote: isDeletingRemote,
  };
}

function bookmarksQueryKey(userId: string) {
  return ["bookmarks", userId] as const;
}

async function fetchRemoteBookmarks() {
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

async function postBookmark(bookmark: BookmarkInput) {
  const response = await fetch("/api/bookmarks", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(bookmark),
  });

  if (!response.ok) {
    throw new Error(await readErrorMessage(response));
  }

  const payload = (await response.json()) as {
    bookmark: BookmarkItem;
  };

  return payload.bookmark;
}

async function deleteBookmarkById(id: string) {
  const response = await fetch(`/api/bookmarks/${id}`, {
    method: "DELETE",
  });

  if (!response.ok) {
    throw new Error(await readErrorMessage(response));
  }
}

async function readErrorMessage(response: Response) {
  const payload = (await response.json().catch(() => null)) as
    | { error?: string }
    | null;
  return payload?.error ?? "Request failed.";
}

function upsertBookmark(bookmarks: BookmarkItem[], nextBookmark: BookmarkItem) {
  const remainingBookmarks = bookmarks.filter(
    (bookmark) => bookmark.id !== nextBookmark.id,
  );
  return [nextBookmark, ...remainingBookmarks];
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

function mapInsertPayload(payload: unknown) {
  if (!isRecord(payload)) {
    return null;
  }

  const next = payload.new;
  if (!isRecord(next)) {
    return null;
  }

  const id = getString(next.id);
  const title = getString(next.title);
  const url = getString(next.url);
  const createdAt = getString(next.created_at);

  if (!id || !title || !url || !createdAt) {
    return null;
  }

  return {
    id,
    title,
    url,
    createdAt,
  } satisfies BookmarkItem;
}

function mapDeletePayload(payload: unknown) {
  if (!isRecord(payload)) {
    return null;
  }

  const previous = payload.old;
  if (!isRecord(previous)) {
    return null;
  }

  return getString(previous.id);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object";
}

function getString(value: unknown) {
  return typeof value === "string" ? value : null;
}

function getErrorMessage(error: unknown, fallback: string) {
  if (error instanceof Error && error.message) {
    return error.message;
  }

  return fallback;
}

function isUnauthorizedError(error: unknown) {
  return error instanceof Error && error.message === "Unauthorized.";
}

function emitCrossTabSync(userId: string) {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.setItem(
    CROSS_TAB_SYNC_EVENT_KEY,
    JSON.stringify({
      userId,
      timestamp: Date.now(),
      nonce: Math.random().toString(36).slice(2),
    }),
  );
}

function parseCrossTabSyncEvent(value: string) {
  try {
    const parsed = JSON.parse(value) as unknown;
    if (!isRecord(parsed)) {
      return null;
    }

    const userId = getString(parsed.userId);
    if (!userId) {
      return null;
    }

    return { userId };
  } catch {
    return null;
  }
}
