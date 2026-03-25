import { NextRequest } from "next/server";
import { verifyAccessToken, ACCESS_COOKIE, JwtPayload } from "@/lib/jwt";
import { unauthorized, forbidden } from "@/lib/response";

export type AuthedRequest = NextRequest & { user: JwtPayload };

// ── withAuth ─────────────────────────────────────────────
// Wraps a route handler and injects verified user into context.
//
// Usage:
//   export const GET = withAuth(async (req) => { req.user ... })
//   export const POST = withAuth(async (req) => { ... }, ["DRIVER", "ADMIN"])

type Handler = (req: AuthedRequest, ctx?: unknown) => Promise<Response>;

export function withAuth(handler: Handler, allowedRoles?: string[]) {
  return async (req: NextRequest, ctx?: unknown) => {
    // 1. Extract token — try cookie first, then Authorization header
    let token = req.cookies.get(ACCESS_COOKIE)?.value;

    if (!token) {
      const authHeader = req.headers.get("Authorization");
      if (authHeader?.startsWith("Bearer ")) {
        token = authHeader.slice(7);
      }
    }

    if (!token) return unauthorized("No token provided");

    // 2. Verify
    let payload: JwtPayload;
    try {
      payload = verifyAccessToken(token);
    } catch {
      return unauthorized("Invalid or expired token");
    }

    // 3. Role check
    if (allowedRoles && !allowedRoles.includes(payload.role)) {
      return forbidden("Insufficient permissions");
    }

    // 4. Attach user to request and call handler
    (req as AuthedRequest).user = payload;
    return handler(req as AuthedRequest, ctx);
  };
}
