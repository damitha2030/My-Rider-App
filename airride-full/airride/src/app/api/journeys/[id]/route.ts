import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { updateJourneySchema } from "@/lib/schemas";
import { validate, ok, notFound, forbidden, serverError, error } from "@/lib/response";
import { withAuth } from "@/middleware/auth";

type Ctx = { params: { id: string } };

// ── GET /api/journeys/[id] — public ──────────────────────

export async function GET(_req: NextRequest, { params }: Ctx) {
  try {
    const journey = await prisma.journey.findUnique({
      where: { id: params.id },
      include: {
        driver: {
          include: {
            user: { select: { firstName: true, lastName: true, avatarUrl: true, phone: true } },
          },
        },
        bookings: {
          where: { status: { not: "CANCELLED" } },
          select: { seatsBooked: true, status: true },
        },
      },
    });

    if (!journey) return notFound("Journey not found");
    return ok(journey);
  } catch (err) {
    console.error("[GET /journeys/id]", err);
    return serverError();
  }
}

// ── PATCH /api/journeys/[id] — driver edits own journey ──

export const PATCH = withAuth(async (req, ctx) => {
  const { id } = (ctx as Ctx).params;
  const body = await req.json().catch(() => null);
  if (!body) return error("Invalid JSON body");

  const v = validate(updateJourneySchema, body);
  if (!v.success) return v.response;

  try {
    const journey = await prisma.journey.findUnique({
      where: { id },
      include: { driver: true },
    });

    if (!journey) return notFound("Journey not found");

    // Only the owning driver or an admin can edit
    const isOwner = journey.driver.userId === req.user.sub;
    if (!isOwner && req.user.role !== "ADMIN") return forbidden();

    // Prevent editing completed/cancelled journeys
    if (journey.status !== "ACTIVE" && req.user.role !== "ADMIN") {
      return error("Only active journeys can be edited", 409);
    }

    const updated = await prisma.journey.update({
      where: { id },
      data: {
        ...v.data,
        pickupAt:         v.data.pickupAt         ? new Date(v.data.pickupAt)         : undefined,
        estimatedDropoff: v.data.estimatedDropoff ? new Date(v.data.estimatedDropoff) : undefined,
      },
    });

    return ok(updated);
  } catch (err) {
    console.error("[PATCH /journeys/id]", err);
    return serverError();
  }
}, ["DRIVER", "ADMIN"]);

// ── DELETE /api/journeys/[id] — cancel ───────────────────

export const DELETE = withAuth(async (req, ctx) => {
  const { id } = (ctx as Ctx).params;

  try {
    const journey = await prisma.journey.findUnique({
      where: { id },
      include: { driver: true },
    });

    if (!journey) return notFound("Journey not found");

    const isOwner = journey.driver.userId === req.user.sub;
    if (!isOwner && req.user.role !== "ADMIN") return forbidden();

    // Soft delete — set status to CANCELLED
    await prisma.journey.update({
      where: { id },
      data: { status: "CANCELLED" },
    });

    // Also cancel all pending/confirmed bookings on this journey
    await prisma.booking.updateMany({
      where: { journeyId: id, status: { in: ["PENDING", "CONFIRMED"] } },
      data: { status: "CANCELLED", cancelledAt: new Date() },
    });

    return ok({ message: "Journey cancelled" });
  } catch (err) {
    console.error("[DELETE /journeys/id]", err);
    return serverError();
  }
}, ["DRIVER", "ADMIN"]);
