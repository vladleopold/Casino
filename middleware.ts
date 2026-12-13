import { NextRequest, NextResponse } from "next/server";

const PUBLIC_PRELAUNCH_ROUTES = new Set(["/", "/registration"]);

export default function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (
    pathname.startsWith("/api/") ||
    pathname.startsWith("/_next/") ||
    pathname.startsWith("/operator/") ||
    pathname.startsWith("/ops/") ||
    pathname === "/operator" ||
    pathname === "/ops" ||
    pathname === "/login"
  ) {
    return NextResponse.next();
  }

  if (PUBLIC_PRELAUNCH_ROUTES.has(pathname)) {
    return NextResponse.next();
  }

  const localized = pathname.match(/^\/(uk|en|ru)(\/.*)?$/);
  if (localized) {
    const localizedPath = localized[2] || "/";
    if (PUBLIC_PRELAUNCH_ROUTES.has(localizedPath)) {
      return NextResponse.redirect(new URL(localizedPath, request.url), 308);
    }
  }

  return NextResponse.redirect(new URL("/", request.url), 302);
}

export const config = {
  matcher: ["/", "/(uk|en|ru)/:path*", "/((?!api|trpc|_next|_vercel|.*\\..*).*)"]
};
