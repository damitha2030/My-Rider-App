import type {
  User,
  Driver,
  Journey,
  Booking,
  Role,
  JourneyStatus,
  BookingStatus,
  VehicleType,
  LuggageAllowance,
  PricingType,
} from "@prisma/client";

// ── Re-exports ────────────────────────────────────────────
export type {
  Role, JourneyStatus, BookingStatus,
  VehicleType, LuggageAllowance, PricingType,
};

// ── Safe public user (no password hash) ──────────────────
export type PublicUser = Omit<User, "passwordHash">;

// ── API response wrapper ──────────────────────────────────
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  details?: { field: string; message: string }[];
}

// ── Paginated response ────────────────────────────────────
export interface Paginated<T> {
  items: T[];
  pagination: {
    page:  number;
    limit: number;
    total: number;
    pages: number;
  };
}

// ── Journey with driver info (search results) ─────────────
export type JourneyWithDriver = Journey & {
  driver: Driver & {
    user: Pick<User, "firstName" | "lastName" | "avatarUrl">;
  };
  _count: { bookings: number };
};

// ── Booking with full context ─────────────────────────────
export type BookingWithJourney = Booking & {
  journey: Journey & {
    driver: Driver & {
      user: Pick<User, "firstName" | "lastName" | "phone">;
    };
  };
};

export type BookingWithPassenger = Booking & {
  passenger: Pick<User, "firstName" | "lastName" | "phone" | "email">;
  journey:   Pick<Journey, "originAddress" | "destinationName" | "pickupAt" | "priceAmount">;
};

// ── Admin stats ───────────────────────────────────────────
export interface PlatformStats {
  activeJourneys:    number;
  completedJourneys: number;
  totalBookings:     number;
  totalDrivers:      number;
  totalPassengers:   number;
  pendingApprovals:  number;
}

// ── JWT token payload ─────────────────────────────────────
export interface TokenPayload {
  sub:   string;
  email: string;
  role:  Role;
  iat?:  number;
  exp?:  number;
}
