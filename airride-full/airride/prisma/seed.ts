import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Seeding AirRide database...");

  // ── Admin user ───────────────────────────────────────────
  const admin = await prisma.user.upsert({
    where: { email: "admin@airride.co.uk" },
    update: {},
    create: {
      email:        "admin@airride.co.uk",
      passwordHash: await bcrypt.hash("admin1234", 12),
      firstName:    "Platform",
      lastName:     "Admin",
      role:         "ADMIN",
      isVerified:   true,
    },
  });
  console.log(`  ✓ Admin: ${admin.email}`);

  // ── Driver 1 ─────────────────────────────────────────────
  const driver1User = await prisma.user.upsert({
    where: { email: "james.wilson@example.com" },
    update: {},
    create: {
      email:        "james.wilson@example.com",
      passwordHash: await bcrypt.hash("password123", 12),
      firstName:    "James",
      lastName:     "Wilson",
      phone:        "+44 7700 100001",
      role:         "DRIVER",
      isVerified:   true,
      driver: {
        create: {
          licenceNumber:    "TFL-2024-001",
          licenceAuthority: "Transport for Greater Manchester",
          licenceExpiry:    new Date("2026-12-31"),
          vehicleReg:       "MN21 JWX",
          vehicleType:      "ESTATE",
          vehicleMake:      "Skoda",
          vehicleModel:     "Octavia",
          vehicleColour:    "Silver",
          maxSeats:         4,
          isApproved:       true,
          approvedAt:       new Date(),
          totalRating:      4.9,
          totalReviews:     47,
        },
      },
    },
  });
  console.log(`  ✓ Driver: ${driver1User.email}`);

  // ── Driver 2 ─────────────────────────────────────────────
  const driver2User = await prisma.user.upsert({
    where: { email: "sarah.ahmed@example.com" },
    update: {},
    create: {
      email:        "sarah.ahmed@example.com",
      passwordHash: await bcrypt.hash("password123", 12),
      firstName:    "Sarah",
      lastName:     "Ahmed",
      phone:        "+44 7700 100002",
      role:         "DRIVER",
      isVerified:   true,
      driver: {
        create: {
          licenceNumber:    "RBC-2023-042",
          licenceAuthority: "Rochdale Borough Council",
          licenceExpiry:    new Date("2025-09-30"),
          vehicleReg:       "OL22 SAX",
          vehicleType:      "MPV",
          vehicleMake:      "Ford",
          vehicleModel:     "Galaxy",
          vehicleColour:    "Black",
          maxSeats:         6,
          isApproved:       true,
          approvedAt:       new Date(),
          totalRating:      4.8,
          totalReviews:     32,
        },
      },
    },
  });
  console.log(`  ✓ Driver: ${driver2User.email}`);

  // ── Passenger ────────────────────────────────────────────
  const passenger = await prisma.user.upsert({
    where: { email: "passenger@example.com" },
    update: {},
    create: {
      email:        "passenger@example.com",
      passwordHash: await bcrypt.hash("password123", 12),
      firstName:    "Alex",
      lastName:     "Thompson",
      phone:        "+44 7700 200001",
      role:         "PASSENGER",
      isVerified:   true,
    },
  });
  console.log(`  ✓ Passenger: ${passenger.email}`);

  // ── Sample journeys ───────────────────────────────────────
  const driver1 = await prisma.driver.findUnique({ where: { userId: driver1User.id } });
  const driver2 = await prisma.driver.findUnique({ where: { userId: driver2User.id } });

  if (driver1) {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(6, 0, 0, 0);

    const dropoff1 = new Date(tomorrow);
    dropoff1.setMinutes(45);

    await prisma.journey.upsert({
      where: { id: "seed-journey-1" },
      update: {},
      create: {
        id:               "seed-journey-1",
        driverId:         driver1.id,
        originAddress:    "Rochdale Town Centre, OL16 1AB",
        originLat:        53.6136,
        originLng:        -2.1614,
        destinationName:  "Manchester Airport",
        destinationCode:  "MAN",
        destinationLat:   53.3537,
        destinationLng:   -2.2750,
        viaPoints:        ["Oldham town centre", "Ashton-under-Lyne"],
        pickupAt:         tomorrow,
        estimatedDropoff: dropoff1,
        vehicleType:      "ESTATE",
        luggageAllowance: "STANDARD",
        totalSeats:       3,
        availableSeats:   3,
        pricingType:      "PER_SEAT",
        priceAmount:      22.00,
        notes:            "Meet at the bus station entrance. Happy to assist with luggage.",
        status:           "ACTIVE",
      },
    });
    console.log("  ✓ Sample journey 1 created");
  }

  if (driver2) {
    const dayAfter = new Date();
    dayAfter.setDate(dayAfter.getDate() + 2);
    dayAfter.setHours(5, 30, 0, 0);

    const dropoff2 = new Date(dayAfter);
    dropoff2.setHours(6, 30, 0, 0);

    await prisma.journey.upsert({
      where: { id: "seed-journey-2" },
      update: {},
      create: {
        id:               "seed-journey-2",
        driverId:         driver2.id,
        originAddress:    "Heywood, OL10 1AA",
        originLat:        53.5932,
        originLng:        -2.2215,
        destinationName:  "Manchester Airport",
        destinationCode:  "MAN",
        destinationLat:   53.3537,
        destinationLng:   -2.2750,
        viaPoints:        [],
        pickupAt:         dayAfter,
        estimatedDropoff: dropoff2,
        vehicleType:      "MPV",
        luggageAllowance: "STANDARD",
        totalSeats:       5,
        availableSeats:   5,
        pricingType:      "PER_SEAT",
        priceAmount:      18.00,
        notes:            "Large boot, great for families with lots of bags.",
        status:           "ACTIVE",
      },
    });
    console.log("  ✓ Sample journey 2 created");
  }

  console.log("\n✅ Seed complete!\n");
  console.log("Test accounts:");
  console.log("  Admin:     admin@airride.co.uk     / admin1234");
  console.log("  Driver 1:  james.wilson@example.com / password123");
  console.log("  Driver 2:  sarah.ahmed@example.com  / password123");
  console.log("  Passenger: passenger@example.com    / password123");
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
