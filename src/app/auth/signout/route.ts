import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";

/**
 * Signs the browser out. Runs as a plain form POST, ends the Supabase session for
 * this browser, and removes every auth cookie on the redirect response itself, so
 * sign-out works even when the network call to Supabase fails.
 */
export async function POST(request: NextRequest) {
  const form = await request.formData().catch(() => null);
  const to = form?.get("to") === "/admin/login" ? "/admin/login" : "/";
  const response = NextResponse.redirect(new URL(to, request.url), 303);

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (url && key) {
    const supabase = createServerClient(url, key, {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: () => {}, // cookies are cleared below
      },
    });
    await supabase.auth.signOut({ scope: "local" }).catch(() => {});
  }

  for (const c of request.cookies.getAll()) {
    if (c.name.startsWith("sb-") || c.name === "eoty_demo_session") {
      response.cookies.set(c.name, "", { path: "/", maxAge: 0 });
    }
  }
  response.headers.set("Cache-Control", "no-store");
  return response;
}
