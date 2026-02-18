import type { BookmarkItem } from "@/components/bookmark/types";

export function mergeBookmarks(remote: BookmarkItem[], local: BookmarkItem[]) {
  const remoteKeys = new Set(remote.map(toBookmarkKey));
  const unsyncedLocal = local.filter(
    (bookmark) => !remoteKeys.has(toBookmarkKey(bookmark)),
  );

  return [...unsyncedLocal, ...remote];
}

function toBookmarkKey(bookmark: { title: string; url: string }) {
  return `${bookmark.title}\u0000${bookmark.url}`;
}
