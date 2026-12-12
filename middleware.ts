import createMiddleware from "next-intl/middleware";
import { routing } from "./apps/web/src/i18n";

export default createMiddleware(routing);

export const config = {
  matcher: [
    "/",
    "/(uk|en|ru|it)/:path*",
    // NextAuth and API routes must bypass locale redirects so OAuth state
    // cookies are created and returned on the same unmodified endpoint.
    "/((?!api|trpc|_next|_vercel|.*\\..*).*)",
  ],
};
