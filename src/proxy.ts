import { NextRequest } from "next/server";
import { updateSession } from "./services/session";

export async function proxy(request: NextRequest) {
  return await updateSession(request);
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * Exclude /reset-password
     */
    "/((?!api|_next/static|_next/image|png|favicon.ico|forgot-password|reset-password|$).*)",
  ],
};
