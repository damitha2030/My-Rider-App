import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { updateBookingSchema } from "@/lib/schemas";
import { validate, ok, notFound, forbidden, serverError, error } from "@/lib/response";
import { withAuth } from "@/middleware/auth";

type Ctx = { params: { id: string } };

// ── PATCH /api/bookings/[id] — confirm or complete ───────
// Driver confirms a PENDING booking.
// Passenger or driver can mark COMPLETED.
// Either party can CANCEL.

export const PATCH = withAuth(async (req, ctx) => {
  const { id } = (ctx as Ctx).params;
  const body = await req.json().catch(() => null);
  if (!body) return error("Invalid JSON body");

  const v = validate(updateBookingSchema, body);
  if (!v.success) return v.response;

  const { status } = v.data;

  try {
    const booking = await prisma.booking.findUnique({
      where: { id },
      include: {
        journey: { include: { driver: true } },
        passenger: { select: { id: true } },
      },
    });

    if (!booking) return notFound("Booking not found");

    const isPassenger = booking.passenger.id === req.user.sub;
    const isDriverOwner = booking.journey.driver.userId === req.user.sub;
    const isAdmin = req.user.role === "ADMIN";

    if (!isPassenger && !isDriverOwner && !isAdmin) return forbidden();

    // Permission matrix
    if (status === "CONFIRMED" && !isDriverOwner && !isAdmin) {
      return forbidden("Only the driver can confirm a booking");
    }
    if (status === "COMPLETED" && !isDriverOwner && !isAdmin) {
      return forbidden("Only the driver can mark a journey as completed");
    }

    const now = new Date();
    const updateData: Record<string, unknown> = { status };
    if (status === "CONFIRMED")  updateData.confirmedAt  = now;
    if (status === "CANCELLED")  updateData.cancelledAt  = now;
    if (status === "COMPLETED")  updateData.completedAt  = now;

    const updated = await prisma.booking.update({ where: { id }, data: updateData });

    // If cancelled — restore the seats
    if (status === "CANCELLED" && ["PENDING","CONFIRMED"].includes(booking.status)) {
      await prisma.journey.update({
        where: { id: booking.journeyId },
        data: { availableSeats: { increment: booking.seatsBooked } },
      });
    }

    return ok(updated);
  } catch (err) {
    console.error("[PATCH /bookings/id]", err);
    return serverError();
  }
});
