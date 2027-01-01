import { auth } from "../auth";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export default auth((req: NextRequest & { auth: { user?: { role?: string } } | null }) => {
  const { pathname } = req.nextUrl;
  const session = req.auth;

  // Not logged in → redirect to login (except for /login itself)
  if (!session && pathname !== "/login") {
    const loginUrl = new URL("/login", req.url);
    loginUrl.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(loginUrl);
  }

  // Signed in already → not the sign-in page (the house's menu leads back to
  // the page it was drawn on, which may have been that one)
  if (session && pathname === "/login") {
    return NextResponse.redirect(new URL("/dashboard/memories", req.url));
  }

  // Admin routes: require admin role
  if (pathname.startsWith("/admin") && session?.user?.role !== "admin") {
    return NextResponse.redirect(new URL("/dashboard/memories", req.url));
  }

  return NextResponse.next();
});

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|icon.svg|house.js|.*favicon.svg).*)",
  ],
};
