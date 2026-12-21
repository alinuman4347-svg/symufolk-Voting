import { NextResponse, type NextRequest } from "next/server";
import { createServiceClient, createUserClient, supabaseConfigured } from "@/lib/supabase/server";
import { allowedDomains, normaliseEmail } from "@/lib/validation";

/**
 * Microsoft (Azure AD) sign-in lands here. We exchange the code for a session, then
 * admit the person only if their Microsoft email is on the roster (voters) or is an
 * admin. Anyone else is signed straight back out.
 */
export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const audience = url.searchParams.get("aud") === "admin" ? "admin" : "voter";
  const back = audience === "admin" ? "/admin/login" : "/verify";
  const fail = (code: string) => NextResponse.redirect(new URL(`${back}?error=${code}`, url.origin));

  const code = url.searchParams.get("code");
  if (!supabaseConfigured || !code || url.searchParams.get("error")) return fail("MICROSOFT_FAILED");

  const sb = await createUserClient();
  const { data, error } = await sb.auth.exchangeCodeForSession(code);
  const user = data?.user;
  if (error || !user?.email) return fail("MICROSOFT_FAILED");

  const email = normaliseEmail(user.email);
  const reject = async (c: string) => {
    await sb.auth.signOut();
    return fail(c);
  };
  if (!allowedDomains().some((d) => email.endsWith(`@${d}`))) return reject("INVALID_DOMAIN");

  const svc = createServiceClient();
  if (audience === "voter") {
    const { data: emp } = await svc.from("employees").select("id, auth_user_id, is_active").eq("email", email).maybeSingle();
    if (!emp || !emp.is_active) return reject("NOT_REGISTERED");
    // Votes are keyed to the employee, not the login, so re-linking can never allow a second vote.
    if (emp.auth_user_id !== user.id) {
      const { error: linkErr } = await svc.from("employees").update({ auth_user_id: user.id }).eq("id", emp.id);
      if (linkErr) return reject("MICROSOFT_FAILED");
    }
    return NextResponse.redirect(new URL("/vote", url.origin));
  }

  const { data: adm } = await svc.from("admin_users").select("user_id").eq("email", email).maybeSingle();
  if (!adm) return reject("NOT_ADMIN");
  if (adm.user_id !== user.id) {
    const { error: linkErr } = await svc.from("admin_users").update({ user_id: user.id }).eq("email", email);
    if (linkErr) return reject("MICROSOFT_FAILED");
  }
  return NextResponse.redirect(new URL("/admin", url.origin));
}
