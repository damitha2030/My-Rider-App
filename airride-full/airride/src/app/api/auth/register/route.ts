import { NextRequest } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { registerSchema } from "@/lib/schemas";
import { validate, created, conflict, serverError, error } from "@/lib/response";
import { signAccessToken, createRefreshToken, COOKIE_OPTIONS, ACCESS_COOKIE, REFRESH_COOKIE } from "@/lib/jwt";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  if (!body) return error("Invalid JSON body");

  const v = validate(registerSchema, body);
  if (!v.success) return v.response;

  const {
    email, password, firstName, lastName, phone,
    licenceNumber, licenceAuthority, licenceExpiry,
    vehicleReg, vehicleType, vehicleMake, vehicleModel, vehicleColour, maxSeats,
  } = v.data;

  const isDriverRegistration = !!(licenceNumber && licenceAuthority && licenceExpiry && vehicleReg && vehicleType && maxSeats);

  try {
    // Check duplicate email
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) return conflict("An account with this email already exists");

    const passwordHash = await bcrypt.hash(password, 12);

    // Create user (and driver profile if driver fields provided)
    const user = await prisma.user.create({
      data: {
        email,
        passwordHash,
        firstName,
        lastName,
        phone,
        role: isDriverRegistration ? "DRIVER" : "PASSENGER",
        ...(isDriverRegistration && {
          driver: {
            create: {
              licenceNumber: licenceNumber!,
              licenceAuthority: licenceAuthority!,
              licenceExpiry: new Date(licenceExpiry!),
              vehicleReg: vehicleReg!,
              vehicleType: vehicleType!,
              vehicleMake,
              vehicleModel,
              vehicleColour,
              maxSeats: maxSeats!,
            },
          },
        }),
      },
      include: { driver: true },
    });

    // Issue tokens
    const tokenPayload = { sub: user.id, email: user.email, role: user.role };
    const accessToken  = signAccessToken(tokenPayload);
    const refreshToken = await createRefreshToken(user.id);

    const response = created({
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
        driver: user.driver ? { id: user.driver.id, isApproved: user.driver.isApproved } : null,
      },
      accessToken,
    });

    response.cookies.set(ACCESS_COOKIE,  accessToken,  { ...COOKIE_OPTIONS, maxAge: 15 * 60 });
    response.cookies.set(REFRESH_COOKIE, refreshToken, { ...COOKIE_OPTIONS, maxAge: 7 * 24 * 3600 });

    return response;
  } catch (err) {
    console.error("[register]", err);
    return serverError();
  }
}
