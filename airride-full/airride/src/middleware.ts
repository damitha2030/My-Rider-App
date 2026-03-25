import { NextRequest, NextResponse } from "next/server";
import { verifyAccessToken, ACCESS_COOKIE } from "@/lib/jwt";

// Routes that require authentication
const PROTECTED_PREFIXES = [
  "/api/bookings",
  "/api/admin",
];

// Routes that require ADMIN role
const ADMIN_PREFIXES = ["/api/admin"];

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  const needsAuth  = PROTECTED_PREFIXES.some((p) => pathname.startsWith(p));
  const needsAdmin = ADMIN_PREFIXES.some((p) => pathname.startsWith(p));

  if (!needsAuth) return NextResponse.next();

  const token = req.cookies.get(ACCESS_COOKIE)?.value
    ?? req.headers.get("Authorization")?.replace("Bearer ", "");

  if (!token) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  try {
    const payload = verifyAccessToken(token);

    if (needsAdmin && payload.role !== "ADMIN") {
      return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });
    }

    // Forward user info to API route via headers
    const requestHeaders = new Headers(req.headers);
    requestHeaders.set("x-user-id",   payload.sub);
    requestHeaders.set("x-user-role", payload.role);

    return NextResponse.next({ request: { headers: requestHeaders } });
  } catch {
    return NextResponse.json({ success: false, error: "Invalid or expired token" }, { status: 401 });
  }
}

export const config = {
  matcher: ["/api/:path*"],
};
