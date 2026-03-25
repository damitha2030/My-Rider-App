import { NextResponse } from "next/server";

// ── Standard response shapes ──────────────────────────────

export function ok<T>(data: T, status = 200) {
  return NextResponse.json({ success: true, data }, { status });
}

export function created<T>(data: T) {
  return ok(data, 201);
}

export function noContent() {
  return new NextResponse(null, { status: 204 });
}

export function error(message: string, status = 400, details?: unknown) {
  return NextResponse.json(
    { success: false, error: message, ...(details ? { details } : {}) },
    { status }
  );
}

// ── Common error shortcuts ────────────────────────────────

export const unauthorized = (msg = "Unauthorized") => error(msg, 401);
export const forbidden    = (msg = "Forbidden")     => error(msg, 403);
export const notFound     = (msg = "Not found")     => error(msg, 404);
export const conflict     = (msg = "Conflict")      => error(msg, 409);
export const serverError  = (msg = "Internal server error") => error(msg, 500);

// ── Zod validation helper ────────────────────────────────

import { ZodSchema, ZodError } from "zod";

export function validate<T>(schema: ZodSchema<T>, data: unknown):
  | { success: true; data: T }
  | { success: false; response: NextResponse } {
  const result = schema.safeParse(data);
  if (!result.success) {
    const issues = (result.error as ZodError).issues.map((i) => ({
      field: i.path.join("."),
      message: i.message,
    }));
    return {
      success: false,
      response: error("Validation failed", 422, issues),
    };
  }
  return { success: true, data: result.data };
}
