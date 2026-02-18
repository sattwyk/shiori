import { NextResponse } from "next/server";

import { createClient } from "@/lib/supabase/server";
import { bookmarkInputSchema } from "@/lib/validation/bookmark";

type BookmarkRow = {
  id: string;
  title: string;
  url: string;
  created_at: string;
};

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const { data, error } = await supabase
    .from("bookmarks")
    .select("id,title,url,created_at")
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json(
      { error: "Failed to load bookmarks." },
      { status: 500 },
    );
  }

  return NextResponse.json({
    bookmarks: (data ?? []).map((bookmark) => mapBookmarkRow(bookmark as BookmarkRow)),
  });
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const payload = await request.json().catch(() => null);
  const parsed = bookmarkInputSchema.safeParse(payload);

  if (!parsed.success) {
    const fieldErrors = parsed.error.flatten().fieldErrors;
    return NextResponse.json(
      {
        error: "Invalid bookmark payload.",
        fieldErrors,
      },
      { status: 400 },
    );
  }

  const { data, error } = await supabase
    .from("bookmarks")
    .upsert(
      {
        user_id: user.id,
        title: parsed.data.title,
        url: parsed.data.url,
      },
      {
        onConflict: "user_id,title,url",
      },
    )
    .select("id,title,url,created_at")
    .single();

  if (error) {
    if (isMissingUniqueConstraintError(error)) {
      return NextResponse.json(
        {
          error:
            "Bookmark writes require a unique index on (user_id, title, url). Apply the SQL migration and retry.",
        },
        { status: 500 },
      );
    }

    return NextResponse.json(
      { error: "Failed to create bookmark." },
      { status: 500 },
    );
  }

  if (!data) {
    return NextResponse.json(
      { error: "Failed to create bookmark." },
      { status: 500 },
    );
  }

  return NextResponse.json({
    bookmark: mapBookmarkRow(data as BookmarkRow),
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
