import { NextResponse } from "next/server";

import { createClient } from "@/lib/supabase/server";
import { bookmarkSyncSchema } from "@/lib/validation/bookmark";

type BookmarkRow = {
  id: string;
  title: string;
  url: string;
  created_at: string;
};

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const payload = await request.json().catch(() => null);
  const parsed = bookmarkSyncSchema.safeParse(payload);

  if (!parsed.success) {
    const fieldErrors = parsed.error.flatten().fieldErrors;
    return NextResponse.json(
      {
        error: "Invalid sync payload.",
        fieldErrors,
      },
      { status: 400 },
    );
  }

  const incomingBookmarks = dedupeBookmarks(parsed.data.bookmarks);

  if (incomingBookmarks.length > 0) {
    const toUpsert = incomingBookmarks.map((bookmark) => ({
      user_id: user.id,
      title: bookmark.title,
      url: bookmark.url,
    }));

    const { error: upsertError } = await supabase
      .from("bookmarks")
      .upsert(toUpsert, {
        onConflict: "user_id,title,url",
        ignoreDuplicates: true,
      });

    if (upsertError) {
      if (isMissingUniqueConstraintError(upsertError)) {
        return NextResponse.json(
          {
            error:
              "Bookmarks sync requires a unique index on (user_id, title, url). Apply the SQL migration and retry.",
          },
          { status: 500 },
        );
      }

      return NextResponse.json(
        { error: "Failed to sync local bookmarks." },
        { status: 500 },
      );
    }
  }

  const { data, error } = await supabase
    .from("bookmarks")
    .select("id,title,url,created_at")
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json(
      { error: "Failed to load synced bookmarks." },
      { status: 500 },
    );
  }

  return NextResponse.json({
    bookmarks: (data ?? []).map((bookmark) => mapBookmarkRow(bookmark as BookmarkRow)),
  });
}

function mapBookmarkRow(bookmark: BookmarkRow) {
  return {
    id: bookmark.id,
    title: bookmark.title,
    url: bookmark.url,
    createdAt: bookmark.created_at,
  };
}

function bookmarkKey(bookmark: { title: string; url: string }) {
  return `${bookmark.title}\u0000${bookmark.url}`;
}

function dedupeBookmarks(bookmarks: Array<{ title: string; url: string }>) {
  const seen = new Set<string>();
  const result: Array<{ title: string; url: string }> = [];

  for (const bookmark of bookmarks) {
    const key = bookmarkKey(bookmark);
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(bookmark);
  }

  return result;
}

function isMissingUniqueConstraintError(error: unknown) {
  if (!isRecord(error)) {
    return false;
  }

  const code = getString(error.code);
  if (code === "42P10") {
    return true;
  }

  const message = getString(error.message);
  return message?.includes("no unique or exclusion constraint") ?? false;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object";
}

function getString(value: unknown) {
  return typeof value === "string" ? value : null;
}
