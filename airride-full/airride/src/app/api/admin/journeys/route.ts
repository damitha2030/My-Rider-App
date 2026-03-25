import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { ok, serverError } from "@/lib/response";
import { withAuth } from "@/middleware/auth";

// ── GET /api/admin/journeys ───────────────────────────────

export const GET = withAuth(async (req) => {
  const { searchParams } = req.nextUrl;
  const page   = Number(searchParams.get("page")  || 1);
  const limit  = Number(searchParams.get("limit") || 25);
  const status = searchParams.get("status") || undefined;

  try {
    const where: Record<string, unknown> = {};
    if (status) where.status = status;

    const [journeys, total, stats] = await Promise.all([
      prisma.journey.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: "desc" },
        include: {
          driver: {
            include: {
              user: { select: { firstName: true, lastName: true, email: true } },
            },
          },
          _count: { select: { bookings: true } },
        },
      }),
      prisma.journey.count({ where }),
      // Platform-level stats
      prisma.$transaction([
        prisma.journey.count({ where: { status: "ACTIVE" } }),
        prisma.journey.count({ where: { status: "COMPLETED" } }),
        prisma.booking.count({ where: { status: { not: "CANCELLED" } } }),
        prisma.user.count({ where: { role: "DRIVER" } }),
        prisma.user.count({ where: { role: "PASSENGER" } }),
        prisma.driver.count({ where: { isApproved: false } }),
      ]),
    ]);

    const [activeJourneys, completedJourneys, totalBookings, totalDrivers, totalPassengers, pendingApprovals] = stats;

    return ok({
      journeys,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
      stats: {
        activeJourneys,
        completedJourneys,
        totalBookings,
        totalDrivers,
        totalPassengers,
        pendingApprovals,
      },
    });
  } catch (err) {
    console.error("[admin GET /journeys]", err);
    return serverError();
  }
}, ["ADMIN"]);
