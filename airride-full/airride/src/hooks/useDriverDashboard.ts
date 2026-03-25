"use client";

import { useState, useEffect, useCallback } from "react";
import { driverApi, journeysApi, bookingsApi, DriverDashboardData, ApiError } from "@/lib/api";

export function useDriverDashboard() {
  const [data,    setData]    = useState<DriverDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await driverApi.me();
      setData(result);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load dashboard");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const cancelJourney = useCallback(async (id: string) => {
    await journeysApi.cancel(id);
    load();
  }, [load]);

  const updateBooking = useCallback(async (id: string, status: "CONFIRMED" | "CANCELLED") => {
    await bookingsApi.update(id, status);
    load();
  }, [load]);

  return { data, loading, error, reload: load, cancelJourney, updateBooking };
}
