'use client';

import { useCallback, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { useMachine, useSelector } from '@xstate/react';
import { AnimatePresence, LayoutGroup, motion } from 'motion/react';

import { BookmarkErrorBanner } from '@/components/bookmark/error-banner';
import { BookmarkForm } from '@/components/bookmark/bookmark-form';
import { BookmarkList } from '@/components/bookmark/bookmark-list';
import type { BookmarkItem } from '@/components/bookmark/types';
import { AUTH_SYNC_EVENT_KEY, parseAuthSyncEvent } from '@/lib/auth/cross-tab';
import { mergeBookmarks } from '@/lib/bookmarks/merge';
import { useBookmarksServerState } from '@/lib/hooks/use-bookmarks-server-state';
import { bookmarkMachine } from '@/lib/machines/bookmark-machine';
import { createClient as createBrowserClient } from '@/lib/supabase/client';

type BookmarkAppProps = {
  initialBookmarks: BookmarkItem[];
  isAuthenticated: boolean;
  userId: string | null;
};

export function BookmarkApp({
  initialBookmarks,
  isAuthenticated,
  userId,
}: BookmarkAppProps) {
  const router = useRouter();
  const [, send, actorRef] = useMachine(bookmarkMachine, {
    input: {
      isAuthenticated,
    },
  });

  const title = useSelector(actorRef, (state) => state.context.title);
  const url = useSelector(actorRef, (state) => state.context.url);
  const fieldErrors = useSelector(
    actorRef,
    (state) => state.context.fieldErrors,
  );
  const globalError = useSelector(
    actorRef,
    (state) => state.context.globalError,
  );
  const guestBookmarks = useSelector(
    actorRef,
    (state) => state.context.guestBookmarks,
  );
  const pendingRemoteAdd = useSelector(
    actorRef,
    (state) => state.context.pendingRemoteAdd,
  );
  const pendingRemoteDeleteId = useSelector(
    actorRef,
    (state) => state.context.pendingRemoteDeleteId,
  );
  const syncedRemoteBookmarks = useSelector(
    actorRef,
    (state) => state.context.syncedRemoteBookmarks,
  );
  const pendingSyncCount = guestBookmarks.length;
  const isMachineAuthenticated = useSelector(
    actorRef,
    (state) => state.context.isAuthenticated,
  );
  const isSyncing = useSelector(actorRef, (state) =>
    state.matches('syncingGuestBookmarks'),
  );

  const handleRemoteAddSucceeded = useCallback(() => {
    send({ type: 'REMOTE_ADD_SUCCEEDED' });
  }, [send]);

  const handleRemoteAddFailed = useCallback(
    (message: string) => {
      send({ type: 'REMOTE_ADD_FAILED', message });
    },
    [send],
  );

  const handleRemoteDeleteSucceeded = useCallback(() => {
    send({ type: 'REMOTE_DELETE_SUCCEEDED' });
  }, [send]);

  const handleRemoteDeleteFailed = useCallback(
    (message: string) => {
      send({ type: 'REMOTE_DELETE_FAILED', message });
    },
    [send],
  );

  const handleRealtimeError = useCallback(
    (message: string) => {
      send({ type: 'REALTIME_ERROR', message });
    },
    [send],
  );

  const handleSyncedRemoteApplied = useCallback(() => {
    send({ type: 'SYNC_REMOTE_APPLIED' });
  }, [send]);

  const { remoteBookmarks, isSavingRemote, isDeletingRemote } =
    useBookmarksServerState({
      isAuthenticated,
      userId,
      initialBookmarks,
      pendingRemoteAdd,
      pendingRemoteDeleteId,
      syncedRemoteBookmarks,
      onRemoteAddSucceeded: handleRemoteAddSucceeded,
      onRemoteAddFailed: handleRemoteAddFailed,
      onRemoteDeleteSucceeded: handleRemoteDeleteSucceeded,
      onRemoteDeleteFailed: handleRemoteDeleteFailed,
      onRealtimeError: handleRealtimeError,
      onSyncedRemoteApplied: handleSyncedRemoteApplied,
    });

  const bookmarks = useMemo(
    () =>
      isAuthenticated
        ? mergeBookmarks(remoteBookmarks, guestBookmarks)
        : guestBookmarks,
    [guestBookmarks, isAuthenticated, remoteBookmarks],
  );

  const isBusy = isSyncing || isSavingRemote || isDeletingRemote;
  const isFormBusy = isSyncing || isSavingRemote;

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key !== AUTH_SYNC_EVENT_KEY || !event.newValue) {
        return;
      }

      const payload = parseAuthSyncEvent(event.newValue);
      if (!payload) {
        return;
      }

      if (
        payload.reason === 'SIGNED_OUT' ||
        payload.reason === 'SESSION_INVALIDATED'
      ) {
        window.location.reload();
      }
    };

    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener('storage', onStorage);
    };
  }, [router]);

  useEffect(() => {
    const supabase = createBrowserClient();
    let isDisposed = false;
    let isRefreshing = false;

    const refreshIfNeeded = (hasSession: boolean) => {
      if (isDisposed || isRefreshing || hasSession === isAuthenticated) {
        return;
      }

      isRefreshing = true;
      router.refresh();
      window.setTimeout(() => {
        isRefreshing = false;
      }, 400);
    };

    const verifySession = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      refreshIfNeeded(Boolean(session));
    };

    const { data: authSubscription } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        refreshIfNeeded(Boolean(session));
      },
    );

    const onWindowFocus = () => {
      void verifySession();
    };

    const onVisibilityChange = () => {
      if (document.visibilityState !== 'visible') {
        return;
      }
      void verifySession();
    };

    window.addEventListener('focus', onWindowFocus);
    document.addEventListener('visibilitychange', onVisibilityChange);
    void verifySession();

    return () => {
      isDisposed = true;
      window.removeEventListener('focus', onWindowFocus);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      authSubscription.subscription.unsubscribe();
    };
  }, [isAuthenticated, router]);

  return (
    <LayoutGroup>
      <section className='flex w-full flex-col gap-6'>
        <section>
          <div className='text-muted-foreground mb-2 px-0.5 text-xs font-medium'>
            Composer
          </div>
          <AnimatePresence>
            {globalError ? (
              <BookmarkErrorBanner
                message={globalError}
                onDismiss={() => send({ type: 'DISMISS_ERROR' })}
                onRetry={
                  isMachineAuthenticated && pendingSyncCount > 0
                    ? () => send({ type: 'RETRY_SYNC' })
                    : undefined
                }
              />
            ) : null}
          </AnimatePresence>

          <motion.div
            layout='position'
            transition={{ duration: 0.25, ease: [0.25, 0.1, 0.25, 1] }}
          >
            <BookmarkForm
              title={title}
              url={url}
              isBusy={isFormBusy}
              isAuthenticated={isAuthenticated}
              pendingSyncCount={pendingSyncCount}
              fieldErrors={fieldErrors}
              isSyncing={isSyncing}
              onTitleChange={(value) => send({ type: 'TITLE_CHANGED', value })}
              onUrlChange={(value) => send({ type: 'URL_CHANGED', value })}
              onSubmit={() => send({ type: 'SUBMIT_ADD' })}
            />
          </motion.div>
        </section>

        <section>
          <div className='text-muted-foreground mb-2 px-0.5 text-xs font-medium'>
            Bookmarks
          </div>
          <motion.div
            layout='position'
            transition={{ duration: 0.25, ease: [0.25, 0.1, 0.25, 1] }}
          >
            <BookmarkList
              bookmarks={bookmarks}
              isBusy={isBusy}
              onDeleteAction={(id) => send({ type: 'DELETE_BOOKMARK', id })}
            />
          </motion.div>
        </section>
      </section>
    </LayoutGroup>
  );
}
