import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { ok } from "@/lib/response";
import { COOKIE_OPTIONS, ACCESS_COOKIE, REFRESH_COOKIE } from "@/lib/jwt";

export async function POST(req: NextRequest) {
  const refreshToken = req.cookies.get(REFRESH_COOKIE)?.value;

  // Revoke the refresh token from DB if present
  if (refreshToken) {
    await prisma.refreshToken.deleteMany({ where: { token: refreshToken } }).catch(() => {});
  }

  const response = ok({ message: "Logged out successfully" });

  // Clear both cookies
  response.cookies.set(ACCESS_COOKIE,  "", { ...COOKIE_OPTIONS, maxAge: 0 });
  response.cookies.set(REFRESH_COOKIE, "", { ...COOKIE_OPTIONS, maxAge: 0 });

  return response;
}
