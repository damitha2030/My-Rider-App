import { prisma } from "@/lib/prisma";
import { ok, forbidden, notFound, serverError } from "@/lib/response";
import { withAuth } from "@/middleware/auth";

/**
 * GET /api/drivers/me
 * Returns the authenticated driver's profile plus dashboard stats.
 */
export const GET = withAuth(async (req) => {
  try {
    const driver = await prisma.driver.findUnique({
      where: { userId: req.user.sub },
      include: {
        user: {
          select: {
            id: true, firstName: true, lastName: true,
            email: true, phone: true, avatarUrl: true,
            createdAt: true,
          },
        },
      },
    });

    if (!driver) return notFound("Driver profile not found");

    // Dashboard stats — run in parallel
    const now = new Date();
    const thirtyDaysAgo = new Date(now);
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const [
      activeJourneys,
      completedJourneys,
      pendingBookings,
      confirmedBookings,
      recentEarnings,
      upcomingJourneys,
    ] = await Promise.all([
      // Active journey count
      prisma.journey.count({
        where: { driverId: driver.id, status: "ACTIVE", pickupAt: { gte: now } },
      }),

      // Completed journey count (all time)
      prisma.journey.count({
        where: { driverId: driver.id, status: "COMPLETED" },
      }),

      // Pending bookings needing confirmation
      prisma.booking.count({
        where: { journey: { driverId: driver.id }, status: "PENDING" },
      }),

      // Confirmed upcoming bookings
      prisma.booking.count({
        where: {
          journey: { driverId: driver.id, pickupAt: { gte: now } },
          status: "CONFIRMED",
        },
      }),

      // Earnings last 30 days (completed bookings)
      prisma.booking.aggregate({
        where: {
          journey: { driverId: driver.id },
          status: "COMPLETED",
          completedAt: { gte: thirtyDaysAgo },
        },
        _sum: { totalPrice: true },
      }),

      // Next 5 upcoming journeys with booking counts
      prisma.journey.findMany({
        where: { driverId: driver.id, status: "ACTIVE", pickupAt: { gte: now } },
        orderBy: { pickupAt: "asc" },
        take: 5,
        include: {
          _count: { select: { bookings: true } },
          bookings: {
            where: { status: { not: "CANCELLED" } },
            select: {
              id: true, seatsBooked: true, status: true, totalPrice: true,
              passenger: { select: { firstName: true, lastName: true, phone: true } },
            },
          },
        },
      }),
    ]);

    return ok({
      driver: {
        ...driver,
        isApproved: driver.isApproved,
      },
      stats: {
        activeJourneys,
        completedJourneys,
        pendingBookings,
        confirmedBookings,
        earningsLast30Days: Number(recentEarnings._sum.totalPrice ?? 0),
      },
      upcomingJourneys,
    });
  } catch (err) {
    console.error("[GET /drivers/me]", err);
    return serverError();
  }
}, ["DRIVER", "ADMIN"]);
