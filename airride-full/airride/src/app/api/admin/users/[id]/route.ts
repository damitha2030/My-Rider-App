import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { validate, ok, notFound, serverError, error } from "@/lib/response";
import { withAuth } from "@/middleware/auth";

type Ctx = { params: { id: string } };

const adminUserUpdateSchema = z.object({
  isActive:    z.boolean().optional(),
  isVerified:  z.boolean().optional(),
  // Driver-specific
  isApproved:  z.boolean().optional(),
});

export const PATCH = withAuth(async (req, ctx) => {
  const { id } = (ctx as Ctx).params;
  const body = await req.json().catch(() => null);
  if (!body) return error("Invalid JSON body");

  const v = validate(adminUserUpdateSchema, body);
  if (!v.success) return v.response;

  try {
    const user = await prisma.user.findUnique({ where: { id }, include: { driver: true } });
    if (!user) return notFound("User not found");

    const { isActive, isVerified, isApproved } = v.data;

    // Update user fields
    const updatedUser = await prisma.user.update({
      where: { id },
      data: {
        ...(isActive    !== undefined && { isActive }),
        ...(isVerified  !== undefined && { isVerified }),
      },
    });

    // Update driver approval if applicable
    if (isApproved !== undefined && user.driver) {
      await prisma.driver.update({
        where: { id: user.driver.id },
        data: {
          isApproved,
          approvedAt: isApproved ? new Date() : null,
        },
      });
    }

    return ok({ message: "User updated", userId: updatedUser.id });
  } catch (err) {
    console.error("[admin PATCH /users/id]", err);
    return serverError();
  }
}, ["ADMIN"]);
