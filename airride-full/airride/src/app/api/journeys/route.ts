import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { createJourneySchema, journeyQuerySchema } from "@/lib/schemas";
import { validate, ok, created, serverError, forbidden, error } from "@/lib/response";
import { withAuth } from "@/middleware/auth";

// ── GET /api/journeys — public search ────────────────────

export async function GET(req: NextRequest) {
  const params = Object.fromEntries(req.nextUrl.searchParams);
  const v = validate(journeyQuerySchema, params);
  if (!v.success) return v.response;

  const { destinationCode, date, seats, maxPrice, page, limit } = v.data;

  try {
    const where: Record<string, unknown> = { status: "ACTIVE" };

    if (destinationCode) where.destinationCode = destinationCode.toUpperCase();

    if (date) {
      const start = new Date(date);
      const end   = new Date(date);
      end.setDate(end.getDate() + 1);
      where.pickupAt = { gte: start, lt: end };
    } else {
      // Default: only future journeys
      where.pickupAt = { gte: new Date() };
    }

    if (seats)    where.availableSeats = { gte: seats };
    if (maxPrice) where.priceAmount    = { lte: maxPrice };

    const [journeys, total] = await Promise.all([
      prisma.journey.findMany({
        where,
        orderBy: { pickupAt: "asc" },
        skip: (page - 1) * limit,
        take: limit,
        include: {
          driver: {
            select: {
              id:           true,
              vehicleType:  true,
              vehicleMake:  true,
              vehicleModel: true,
              vehicleColour:true,
              totalRating:  true,
              totalReviews: true,
              isApproved:   true,
              user: {
                select: { firstName: true, lastName: true, avatarUrl: true },
              },
            },
          },
          _count: { select: { bookings: true } },
        },
      }),
      prisma.journey.count({ where }),
    ]);

    return ok({
      journeys,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (err) {
    console.error("[GET /journeys]", err);
    return serverError();
  }
}

// ── POST /api/journeys — driver creates a journey ────────

export const POST = withAuth(async (req) => {
  if (req.user.role !== "DRIVER" && req.user.role !== "ADMIN") {
    return forbidden("Only licensed drivers can post journeys");
  }

  const body = await req.json().catch(() => null);
  if (!body) return error("Invalid JSON body");

  const v = validate(createJourneySchema, body);
  if (!v.success) return v.response;

  try {
    // Get the driver profile
    const driver = await prisma.driver.findUnique({ where: { userId: req.user.sub } });
    if (!driver) return forbidden("No driver profile found for this account");
    if (!driver.isApproved) return forbidden("Your driver account is pending approval");

    const data = v.data;
    const journey = await prisma.journey.create({
      data: {
        driverId:         driver.id,
        originAddress:    data.originAddress,
        originLat:        data.originLat,
        originLng:        data.originLng,
        destinationName:  data.destinationName,
        destinationCode:  data.destinationCode,
        destinationLat:   data.destinationLat,
        destinationLng:   data.destinationLng,
        viaPoints:        data.viaPoints,
        pickupAt:         new Date(data.pickupAt),
        estimatedDropoff: new Date(data.estimatedDropoff),
        vehicleType:      data.vehicleType,
        luggageAllowance: data.luggageAllowance,
        totalSeats:       data.totalSeats,
        availableSeats:   data.totalSeats,   // starts fully available
        pricingType:      data.pricingType,
        priceAmount:      data.priceAmount,
        notes:            data.notes,
      },
    });

    return created(journey);
  } catch (err) {
    console.error("[POST /journeys]", err);
    return serverError();
  }
}, ["DRIVER", "ADMIN"]);
