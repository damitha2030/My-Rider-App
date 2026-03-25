import { NextRequest } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { loginSchema } from "@/lib/schemas";
import { validate, ok, unauthorized, serverError, error } from "@/lib/response";
import { signAccessToken, createRefreshToken, COOKIE_OPTIONS, ACCESS_COOKIE, REFRESH_COOKIE } from "@/lib/jwt";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  if (!body) return error("Invalid JSON body");

  const v = validate(loginSchema, body);
  if (!v.success) return v.response;

  const { email, password } = v.data;

  try {
    const user = await prisma.user.findUnique({
      where: { email },
      include: { driver: { select: { id: true, isApproved: true, vehicleType: true } } },
    });

    if (!user || !user.isActive) return unauthorized("Invalid credentials");

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) return unauthorized("Invalid credentials");

    const tokenPayload = { sub: user.id, email: user.email, role: user.role };
    const accessToken  = signAccessToken(tokenPayload);
    const refreshToken = await createRefreshToken(user.id);

    const response = ok({
      user: {
        id:        user.id,
        email:     user.email,
        firstName: user.firstName,
        lastName:  user.lastName,
        role:      user.role,
        driver:    user.driver,
      },
      accessToken,
    });

    response.cookies.set(ACCESS_COOKIE,  accessToken,  { ...COOKIE_OPTIONS, maxAge: 15 * 60 });
    response.cookies.set(REFRESH_COOKIE, refreshToken, { ...COOKIE_OPTIONS, maxAge: 7 * 24 * 3600 });

    return response;
  } catch (err) {
    console.error("[login]", err);
    return serverError();
  }
}
