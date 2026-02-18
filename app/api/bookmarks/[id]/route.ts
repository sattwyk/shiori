import { NextResponse } from "next/server";

import { createClient } from "@/lib/supabase/server";
import { bookmarkDeleteSchema } from "@/lib/validation/bookmark";

type DeleteBookmarkRouteContext = {
  params: Promise<{
    id: string;
  }>;
};

export async function DELETE(
  _request: Request,
  context: DeleteBookmarkRouteContext,
) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const { id } = await context.params;
  const parsed = bookmarkDeleteSchema.safeParse({ id });

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid bookmark identifier." },
      { status: 400 },
    );
  }

  const { error } = await supabase.from("bookmarks").delete().eq("id", id);

  if (error) {
    return NextResponse.json(
      { error: "Failed to delete bookmark." },
      { status: 500 },
    );
  }

  return NextResponse.json({ success: true });
}
