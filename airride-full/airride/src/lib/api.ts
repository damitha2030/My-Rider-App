/**
 * api.ts — typed fetch client for AirRide
 *
 * Features:
 * - Automatic JSON serialisation / deserialisation
 * - Attaches credentials (cookies) on every request
 * - Silent token refresh: if a 401 is received, attempts one refresh
 *   then retries the original request transparently
 * - Typed response helpers for every endpoint
 */

const BASE = process.env.NEXT_PUBLIC_APP_URL ?? "";

// ── Core fetch wrapper ─────────────────────────────────────────────────────

interface RequestOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
  params?: Record<string, string | number | undefined>;
}

async function request<T>(
  path: string,
  options: RequestOptions = {},
  retry = true
): Promise<T> {
  const { body, params, headers, ...rest } = options;

  // Build query string
  let url = `${BASE}${path}`;
  if (params) {
    const qs = Object.entries(params)
      .filter(([, v]) => v !== undefined)
      .map(([k, v]) => `${k}=${encodeURIComponent(String(v))}`)
      .join("&");
    if (qs) url += `?${qs}`;
  }

  const res = await fetch(url, {
    ...rest,
    credentials: "include",                    // always send cookies
    headers: {
      "Content-Type": "application/json",
      ...(headers as Record<string, string>),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  // Silent refresh on 401
  if (res.status === 401 && retry) {
    const refreshed = await fetch(`${BASE}/api/auth/refresh`, {
      method: "POST",
      credentials: "include",
    });
    if (refreshed.ok) {
      // Retry the original request once
      return request<T>(path, options, false);
    }
    // Refresh failed — redirect to login
    if (typeof window !== "undefined") {
      window.location.href = "/login";
    }
    throw new Error("Session expired");
  }

  if (!res.ok) {
    const errBody = await res.json().catch(() => ({ error: res.statusText }));
    throw new ApiError(errBody.error ?? "Request failed", res.status, errBody.details);
  }

  // 204 No Content
  if (res.status === 204) return undefined as unknown as T;

  const json = await res.json();
  return json.data as T;
}

// ── Error class ────────────────────────────────────────────────────────────

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public details?: { field: string; message: string }[]
  ) {
    super(message);
    this.name = "ApiError";
  }
}

// ── HTTP helpers ───────────────────────────────────────────────────────────

export const api = {
  get:    <T>(path: string, params?: RequestOptions["params"]) =>
            request<T>(path, { method: "GET", params }),

  post:   <T>(path: string, body?: unknown) =>
            request<T>(path, { method: "POST", body }),

  patch:  <T>(path: string, body?: unknown) =>
            request<T>(path, { method: "PATCH", body }),

  delete: <T>(path: string) =>
            request<T>(path, { method: "DELETE" }),
};

// ── Typed endpoint helpers ─────────────────────────────────────────────────

export const authApi = {
  register: (data: RegisterPayload)  => api.post<AuthResponse>("/api/auth/register", data),
  login:    (data: LoginPayload)     => api.post<AuthResponse>("/api/auth/login", data),
  logout:   ()                       => api.post("/api/auth/logout"),
  refresh:  ()                       => api.post<{ accessToken: string }>("/api/auth/refresh"),
};

export const journeysApi = {
  search:  (params: JourneySearchParams) => api.get<JourneySearchResult>("/api/journeys", params as Record<string, string>),
  get:     (id: string)                  => api.get<JourneyDetail>(`/api/journeys/${id}`),
  create:  (data: CreateJourneyPayload)  => api.post<Journey>("/api/journeys", data),
  update:  (id: string, data: Partial<CreateJourneyPayload>) =>
                                           api.patch<Journey>(`/api/journeys/${id}`, data),
  cancel:  (id: string)                  => api.delete(`/api/journeys/${id}`),
};

export const bookingsApi = {
  list:    ()                                     => api.get<Booking[]>("/api/bookings"),
  create:  (data: CreateBookingPayload)           => api.post<Booking>("/api/bookings", data),
  update:  (id: string, status: BookingStatus)    => api.patch<Booking>(`/api/bookings/${id}`, { status }),
};

export const driverApi = {
  me: () => api.get<DriverDashboardData>("/api/drivers/me"),
};

// ── Types ──────────────────────────────────────────────────────────────────

export interface RegisterPayload {
  email: string; password: string;
  firstName: string; lastName: string; phone?: string;
  // driver fields
  licenceNumber?: string; licenceAuthority?: string;
  licenceExpiry?: string; vehicleReg?: string;
  vehicleType?: string; maxSeats?: number;
}
export interface LoginPayload    { email: string; password: string; }
export interface AuthResponse    { user: User; accessToken: string; }

export interface User {
  id: string; email: string; firstName: string; lastName: string;
  role: "PASSENGER" | "DRIVER" | "ADMIN"; avatarUrl?: string;
  driver?: { id: string; isApproved: boolean } | null;
}

export interface Journey {
  id: string; originAddress: string;
  destinationName: string; destinationCode: string;
  viaPoints: string[]; pickupAt: string; estimatedDropoff: string;
  vehicleType: string; luggageAllowance: string;
  totalSeats: number; availableSeats: number;
  pricingType: "PER_SEAT" | "WHOLE_CAR";
  priceAmount: number; notes?: string; status: string;
}
export interface JourneyDetail extends Journey {
  driver: { user: { firstName: string; lastName: string; phone?: string }; totalRating: number; };
  bookings: Booking[];
}
export interface JourneySearchParams {
  destinationCode?: string; date?: string;
  seats?: number; maxPrice?: number; page?: number; limit?: number;
}
export interface JourneySearchResult {
  journeys: (Journey & { driver: { user: { firstName: string; lastName: string }; totalRating: number; totalReviews: number; isApproved: boolean; } })[];
  pagination: { page: number; limit: number; total: number; pages: number };
}

export interface CreateJourneyPayload {
  originAddress: string; destinationName: string; destinationCode: string;
  viaPoints?: string[]; pickupAt: string; estimatedDropoff: string;
  vehicleType: string; luggageAllowance?: string;
  totalSeats: number; pricingType: string; priceAmount: number; notes?: string;
}

export type BookingStatus = "PENDING" | "CONFIRMED" | "CANCELLED" | "COMPLETED";
export interface Booking {
  id: string; journeyId: string; passengerId: string;
  seatsBooked: number; totalPrice: number; status: BookingStatus;
  notes?: string; createdAt: string;
  passenger?: { firstName: string; lastName: string; phone?: string; email?: string };
  journey?: Journey & { driver?: { user: { firstName: string; lastName: string; phone?: string } } };
}
export interface CreateBookingPayload {
  journeyId: string; seatsBooked?: number; notes?: string;
}

export interface DriverStats {
  activeJourneys: number; completedJourneys: number;
  pendingBookings: number; confirmedBookings: number;
  earningsLast30Days: number;
}
export interface DriverDashboardData {
  driver: {
    id: string; vehicleType: string; vehicleMake?: string;
    vehicleModel?: string; vehicleColour?: string;
    maxSeats: number; isApproved: boolean;
    totalRating: number; totalReviews: number;
    licenceAuthority: string;
    user: { id: string; firstName: string; lastName: string; email: string; phone?: string; createdAt: string; };
  };
  stats: DriverStats;
  upcomingJourneys: (Journey & {
    _count: { bookings: number };
    bookings: (Booking & { passenger: { firstName: string; lastName: string; phone?: string } })[];
  })[];
}
