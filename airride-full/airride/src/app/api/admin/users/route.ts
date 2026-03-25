import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { ok, serverError } from "@/lib/response";
import { withAuth } from "@/middleware/auth";

// ── GET /api/admin/users — paginated user list ───────────

export const GET = withAuth(async (req) => {
  const { searchParams } = req.nextUrl;
  const page   = Number(searchParams.get("page")  || 1);
  const limit  = Number(searchParams.get("limit") || 25);
  const role   = searchParams.get("role") || undefined;
  const search = searchParams.get("q")    || undefined;

  try {
    const where: Record<string, unknown> = {};
    if (role)   where.role = role;
    if (search) {
      where.OR = [
        { email:     { contains: search, mode: "insensitive" } },
        { firstName: { contains: search, mode: "insensitive" } },
        { lastName:  { contains: search, mode: "insensitive" } },
      ];
    }

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: "desc" },
        select: {
          id:         true,
          email:      true,
          firstName:  true,
          lastName:   true,
          role:       true,
          isVerified: true,
          isActive:   true,
          createdAt:  true,
          driver: {
            select: {
              id:               true,
              isApproved:       true,
              licenceNumber:    true,
              licenceAuthority: true,
              vehicleType:      true,
              totalRating:      true,
              totalReviews:     true,
            },
          },
          _count: { select: { bookings: true } },
        },
      }),
      prisma.user.count({ where }),
    ]);

    return ok({ users, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
  } catch (err) {
    console.error("[admin GET /users]", err);
    return serverError();
  }
}, ["ADMIN"]);
