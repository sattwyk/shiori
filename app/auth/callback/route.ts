import { NextResponse } from "next/server";

import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");
  const nextPath = sanitizeNextPath(requestUrl.searchParams.get("next"));

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error) {
      const forwardedHost = request.headers.get("x-forwarded-host");
      const forwardedProto = request.headers.get("x-forwarded-proto") ?? "https";
      const isLocal = process.env.NODE_ENV === "development";

      if (!isLocal && forwardedHost) {
        return NextResponse.redirect(
          `${forwardedProto}://${forwardedHost}${nextPath}`,
        );
      }

      return NextResponse.redirect(new URL(nextPath, requestUrl.origin));
    }
  }

  const homeUrl = new URL("/", requestUrl.origin);
  homeUrl.searchParams.set(
    "error",
    "Authentication callback failed. Please try signing in again.",
  );

  return NextResponse.redirect(homeUrl);
}

function sanitizeNextPath(nextPath: string | null) {
  if (!nextPath || !nextPath.startsWith("/")) {
    return "/";
  }

  return nextPath;
}
