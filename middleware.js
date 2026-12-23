import { NextResponse } from "next/server";
// Desk routes require sign-in when the Amplify backend is configured.
// Cookie existence only here (edge-safe, no SDK import); server pages/APIs
// validate the session and RLS enforces data access. Browser client uses
// sessionStore "cookie" + storageKey "partnerproof", so the session cookie
// is __Host-partnerproof.session (https) or partnerproof.session (http dev).
export function middleware(request) {
  if (!process.env.AMPLIFY_BACKEND_URL || !process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY)
    return NextResponse.next();
  const has = ["__Host-partnerproof.session", "partnerproof.session",
    "__Host-amplifygen3.session_token", "amplifygen3.session_token"]
    .some((name) => request.cookies.get(name)?.value);
  if (has) return NextResponse.next();
  const url = new URL("/login", request.url);
  url.searchParams.set("next", request.nextUrl.pathname);
  return NextResponse.redirect(url);
}
export const config = { matcher: ["/dashboard/:path*", "/pipeline/:path*", "/calendar/:path*",
  "/money/:path*", "/settings/:path*", "/utm/:path*", "/placements/:path*"] };
