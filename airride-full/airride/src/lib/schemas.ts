import { z } from "zod";

// ── Auth ──────────────────────────────────────────────────

export const registerSchema = z.object({
  email:            z.string().email(),
  password:         z.string().min(8, "Password must be at least 8 characters"),
  firstName:        z.string().min(1),
  lastName:         z.string().min(1),
  phone:            z.string().optional(),
  // Optional driver fields — if provided, user becomes a DRIVER
  licenceNumber:    z.string().optional(),
  licenceAuthority: z.string().optional(),
  licenceExpiry:    z.string().datetime().optional(),
  vehicleReg:       z.string().optional(),
  vehicleType:      z.enum(["SALOON","ESTATE","MPV","MINIVAN","EXECUTIVE","WHEELCHAIR_ACCESSIBLE"]).optional(),
  vehicleMake:      z.string().optional(),
  vehicleModel:     z.string().optional(),
  vehicleColour:    z.string().optional(),
  maxSeats:         z.number().int().min(1).max(16).optional(),
});

export const loginSchema = z.object({
  email:    z.string().email(),
  password: z.string().min(1),
});

// ── Journeys ──────────────────────────────────────────────

export const createJourneySchema = z.object({
  originAddress:    z.string().min(3),
  originLat:        z.number().optional(),
  originLng:        z.number().optional(),
  destinationName:  z.string().min(3),
  destinationCode:  z.string().length(3, "Must be a 3-letter IATA code").toUpperCase(),
  destinationLat:   z.number().optional(),
  destinationLng:   z.number().optional(),
  viaPoints:        z.array(z.string()).default([]),
  pickupAt:         z.string().datetime(),
  estimatedDropoff: z.string().datetime(),
  vehicleType:      z.enum(["SALOON","ESTATE","MPV","MINIVAN","EXECUTIVE","WHEELCHAIR_ACCESSIBLE"]),
  luggageAllowance: z.enum(["STANDARD","ONE_LARGE","CABIN_ONLY","NEGOTIABLE"]).default("STANDARD"),
  totalSeats:       z.number().int().min(1).max(16),
  pricingType:      z.enum(["PER_SEAT","WHOLE_CAR"]),
  priceAmount:      z.number().positive(),
  notes:            z.string().max(500).optional(),
});

export const updateJourneySchema = createJourneySchema.partial().extend({
  status: z.enum(["ACTIVE","CANCELLED","COMPLETED"]).optional(),
});

export const journeyQuerySchema = z.object({
  destinationCode: z.string().optional(),
  date:            z.string().optional(),        // ISO date string YYYY-MM-DD
  seats:           z.coerce.number().optional(),
  maxPrice:        z.coerce.number().optional(),
  page:            z.coerce.number().default(1),
  limit:           z.coerce.number().default(20),
});

// ── Bookings ──────────────────────────────────────────────

export const createBookingSchema = z.object({
  journeyId:   z.string().cuid(),
  seatsBooked: z.number().int().min(1).max(8).default(1),
  notes:       z.string().max(300).optional(),
});

export const updateBookingSchema = z.object({
  status: z.enum(["CONFIRMED","CANCELLED","COMPLETED"]),
});
