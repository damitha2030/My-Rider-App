import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { createBookingSchema } from "@/lib/schemas";
import { validate, ok, created, serverError, error, notFound, conflict } from "@/lib/response";
import { withAuth } from "@/middleware/auth";

// ── GET /api/bookings — list current user's bookings ─────

export const GET = withAuth(async (req) => {
  try {
    const isDriver = req.user.role === "DRIVER";

    let bookings;

    if (isDriver) {
      // Drivers see bookings on their journeys
      const driver = await prisma.driver.findUnique({ where: { userId: req.user.sub } });
      if (!driver) return error("Driver profile not found", 404);

      bookings = await prisma.booking.findMany({
        where: { journey: { driverId: driver.id } },
        include: {
          passenger: { select: { firstName: true, lastName: true, phone: true, email: true } },
          journey:   { select: { originAddress: true, destinationName: true, pickupAt: true, priceAmount: true } },
        },
        orderBy: { createdAt: "desc" },
      });
    } else {
      // Passengers see their own bookings
      bookings = await prisma.booking.findMany({
        where: { passengerId: req.user.sub },
        include: {
          journey: {
            include: {
              driver: {
                include: {
                  user: { select: { firstName: true, lastName: true, phone: true } },
                },
              },
            },
          },
        },
        orderBy: { createdAt: "desc" },
      });
    }

    return ok(bookings);
  } catch (err) {
    console.error("[GET /bookings]", err);
    return serverError();
  }
});

// ── POST /api/bookings — passenger books a journey ───────

export const POST = withAuth(async (req) => {
  const body = await req.json().catch(() => null);
  if (!body) return error("Invalid JSON body");

  const v = validate(createBookingSchema, body);
  if (!v.success) return v.response;

  const { journeyId, seatsBooked, notes } = v.data;

  try {
    // Load the journey
    const journey = await prisma.journey.findUnique({ where: { id: journeyId } });
    if (!journey) return notFound("Journey not found");
    if (journey.status !== "ACTIVE") return error("This journey is no longer available", 409);

    // Prevent driver booking their own journey
    const driver = await prisma.driver.findUnique({ where: { id: journey.driverId } });
    if (driver?.userId === req.user.sub) return error("You cannot book your own journey", 400);

    // Check for duplicate booking
    const existing = await prisma.booking.findUnique({
      where: { journeyId_passengerId: { journeyId, passengerId: req.user.sub } },
    });
    if (existing && existing.status !== "CANCELLED") return conflict("You have already booked this journey");

    // Check seat availability
    if (journey.availableSeats < seatsBooked) {
      return error(`Only ${journey.availableSeats} seat(s) remaining`, 409);
    }

    // Calculate total price
    const unitPrice   = Number(journey.priceAmount);
    const totalPrice  = journey.pricingType === "WHOLE_CAR" ? unitPrice : unitPrice * seatsBooked;

    // Create booking + decrement available seats atomically
    const [booking] = await prisma.$transaction([
      prisma.booking.create({
        data: {
          journeyId,
          passengerId: req.user.sub,
          seatsBooked,
          totalPrice,
          notes,
          status: "PENDING",
        },
      }),
      prisma.journey.update({
        where: { id: journeyId },
        data: { availableSeats: { decrement: seatsBooked } },
      }),
    ]);

    return created(booking);
  } catch (err) {
    console.error("[POST /bookings]", err);
    return serverError();
  }
});
