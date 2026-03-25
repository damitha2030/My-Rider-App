import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  verifyRefreshToken,
  signAccessToken,
  rotateRefreshToken,
  COOKIE_OPTIONS,
  ACCESS_COOKIE,
  REFRESH_COOKIE,
} from "@/lib/jwt";
import { ok, unauthorized, serverError } from "@/lib/response";

/**
 * POST /api/auth/refresh
 *
 * Silent token rotation — called automatically by the client when an
 * access token expires. Reads the refresh token from the httpOnly cookie,
 * verifies it against the DB, issues a new access token, and rotates
 * the refresh token (old one is deleted, new one is stored).
 *
 * This implements refresh token rotation: each refresh token can only
 * be used once, which limits the blast radius of token theft.
 */
export async function POST(req: NextRequest) {
  const refreshToken = req.cookies.get(REFRESH_COOKIE)?.value;
  if (!refreshToken) return unauthorized("No refresh token");

  try {
    // 1. Verify the JWT signature of the refresh token
    const payload = verifyRefreshToken(refreshToken);

    // 2. Check it exists in the DB and hasn't expired
    const stored = await prisma.refreshToken.findUnique({
      where: { token: refreshToken },
    });

    if (!stored) return unauthorized("Refresh token not recognised — please log in again");
    if (stored.expiresAt < new Date()) {
      // Clean up expired token
      await prisma.refreshToken.delete({ where: { token: refreshToken } }).catch(() => {});
      return unauthorized("Refresh token expired — please log in again");
    }

    // 3. Confirm user still exists and is active
    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: { id: true, email: true, role: true, isActive: true },
    });

    if (!user || !user.isActive) {
      return unauthorized("Account not found or suspended");
    }

    // 4. Rotate: delete old refresh token, create new one
    const newRefreshToken = await rotateRefreshToken(refreshToken, user.id);

    // 5. Issue fresh access token
    const newAccessToken = signAccessToken({
      sub:   user.id,
      email: user.email,
      role:  user.role,
    });

    // 6. Return new tokens via cookies
    const response = ok({ accessToken: newAccessToken });
    response.cookies.set(ACCESS_COOKIE,  newAccessToken,  { ...COOKIE_OPTIONS, maxAge: 15 * 60 });
    response.cookies.set(REFRESH_COOKIE, newRefreshToken, { ...COOKIE_OPTIONS, maxAge: 7 * 24 * 3600 });

    return response;
  } catch (err) {
    console.error("[POST /auth/refresh]", err);
    // Don't leak error details — just say unauthorized
    return unauthorized("Invalid refresh token");
  }
}
