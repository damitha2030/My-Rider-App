"use client";

import { useState } from "react";
import { journeysApi, JourneySearchResult } from "@/lib/api";

const AIRPORTS = [
  { code: "MAN", label: "Manchester Airport (MAN)" },
  { code: "LHR", label: "London Heathrow (LHR)" },
  { code: "LGW", label: "London Gatwick (LGW)" },
  { code: "BHX", label: "Birmingham Airport (BHX)" },
  { code: "LBA", label: "Leeds Bradford (LBA)" },
  { code: "LPL", label: "Liverpool John Lennon (LPL)" },
  { code: "EDI", label: "Edinburgh Airport (EDI)" },
];

export function SearchBar() {
  const [from,     setFrom]     = useState("");
  const [airport,  setAirport]  = useState("");
  const [date,     setDate]     = useState(() => {
    const t = new Date(); t.setDate(t.getDate() + 1);
    return t.toISOString().split("T")[0];
  });
  const [seats,    setSeats]    = useState("1");
  const [results,  setResults]  = useState<JourneySearchResult | null>(null);
  const [loading,  setLoading]  = useState(false);
  const [error,    setError]    = useState<string | null>(null);

  async function search(e: React.FormEvent) {
    e.preventDefault();
    if (!airport) return;
    setLoading(true); setError(null);
    try {
      const data = await journeysApi.search({
        destinationCode: airport,
        date,
        seats: Number(seats),
      });
      setResults(data);
    } catch (err: any) {
      setError(err.message ?? "Search failed");
    } finally {
      setLoading(false);
    }
  }

  async function book(journeyId: string) {
    try {
      await import("@/lib/api").then(({ bookingsApi }) =>
        bookingsApi.create({ journeyId, seatsBooked: Number(seats) })
      );
      alert("Booking requested! The driver will confirm shortly.");
    } catch (err: any) {
      alert(err.message ?? "Booking failed — are you logged in?");
    }
  }

  return (
    <div>
      {/* Search form */}
      <form onSubmit={search} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
            <label style={{ fontSize: 11, fontWeight: 700, color: "#64748b", textTransform: "uppercase", letterSpacing: "0.06em" }}>From</label>
            <input
              type="text"
              placeholder="e.g. Rochdale town centre"
              value={from}
              onChange={e => setFrom(e.target.value)}
              style={{ padding: "10px 14px", border: "1.5px solid #e2e8f0", borderRadius: 8, fontSize: 15, outline: "none", background: "#f8fafc" }}
            />
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
            <label style={{ fontSize: 11, fontWeight: 700, color: "#64748b", textTransform: "uppercase", letterSpacing: "0.06em" }}>Airport</label>
            <select
              required
              value={airport}
              onChange={e => setAirport(e.target.value)}
              style={{ padding: "10px 14px", border: "1.5px solid #e2e8f0", borderRadius: 8, fontSize: 15, outline: "none", background: "#f8fafc" }}
            >
              <option value="">Select airport…</option>
              {AIRPORTS.map(a => <option key={a.code} value={a.code}>{a.label}</option>)}
            </select>
          </div>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr auto", gap: 10 }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
            <label style={{ fontSize: 11, fontWeight: 700, color: "#64748b", textTransform: "uppercase", letterSpacing: "0.06em" }}>Date</label>
            <input type="date" value={date} onChange={e => setDate(e.target.value)}
              style={{ padding: "10px 14px", border: "1.5px solid #e2e8f0", borderRadius: 8, fontSize: 15, outline: "none", background: "#f8fafc" }}
            />
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
            <label style={{ fontSize: 11, fontWeight: 700, color: "#64748b", textTransform: "uppercase", letterSpacing: "0.06em" }}>Passengers</label>
            <select value={seats} onChange={e => setSeats(e.target.value)}
              style={{ padding: "10px 14px", border: "1.5px solid #e2e8f0", borderRadius: 8, fontSize: 15, outline: "none", background: "#f8fafc" }}
            >
              {[1,2,3,4].map(n => <option key={n} value={n}>{n} passenger{n > 1 ? "s" : ""}</option>)}
            </select>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
            <label style={{ fontSize: 11, visibility: "hidden" }}>_</label>
            <button type="submit" disabled={loading} style={{
              padding: "10px 28px", background: "#0a1628", color: "white",
              border: "none", borderRadius: 8, fontSize: 15, fontWeight: 600,
              cursor: loading ? "wait" : "pointer", whiteSpace: "nowrap",
            }}>
              {loading ? "Searching…" : "Search →"}
            </button>
          </div>
        </div>
      </form>

      {/* Error */}
      {error && (
        <div style={{ marginTop: 12, padding: "10px 14px", background: "#fee2e2", borderRadius: 8, color: "#dc2626", fontSize: 13 }}>
          {error}
        </div>
      )}

      {/* Results */}
      {results && (
        <div style={{ marginTop: 20 }}>
          <div style={{ fontSize: 13, color: "#64748b", marginBottom: 10 }}>
            {results.pagination.total} ride{results.pagination.total !== 1 ? "s" : ""} found
          </div>
          {results.journeys.length === 0 ? (
            <div style={{ padding: "2rem", textAlign: "center", color: "#64748b", fontSize: 14 }}>
              No rides match your search. Try a different date or airport.
            </div>
          ) : results.journeys.map(j => (
            <div key={j.id} style={{
              display: "grid", gridTemplateColumns: "48px 1fr auto",
              gap: 12, alignItems: "center",
              border: "1.5px solid #e2e8f0", borderRadius: 12,
              padding: "1rem 1.25rem", marginBottom: 8, background: "white",
            }}>
              <div style={{
                width: 44, height: 44, borderRadius: "50%",
                background: "#eff6ff", border: "2px solid #93c5fd",
                display: "flex", alignItems: "center", justifyContent: "center",
                fontWeight: 700, fontSize: 14, color: "#2563eb",
              }}>
                {j.driver.user.firstName[0]}{j.driver.user.lastName[0]}
              </div>
              <div>
                <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 2 }}>
                  {j.driver.user.firstName} {j.driver.user.lastName}
                  {j.driver.isApproved && (
                    <span style={{ marginLeft: 6, fontSize: 11, background: "#d1fae5", color: "#065f46", padding: "1px 7px", borderRadius: 100, fontWeight: 600 }}>Verified</span>
                  )}
                </div>
                <div style={{ fontSize: 13, color: "#475569" }}>
                  {j.originAddress} → {j.destinationName} · {new Date(j.pickupAt).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })} pickup
                </div>
                <div style={{ fontSize: 12, color: "#94a3b8", marginTop: 2 }}>
                  {j.availableSeats} seats free · {j.vehicleType}
                  {j.driver.totalReviews > 0 && ` · ★ ${j.driver.totalRating.toFixed(1)}`}
                </div>
              </div>
              <div style={{ textAlign: "right" }}>
                <div style={{ fontSize: 20, fontWeight: 700, color: "#0a1628" }}>
                  £{Number(j.priceAmount).toFixed(2)}
                </div>
                <div style={{ fontSize: 11, color: "#94a3b8" }}>per {j.pricingType === "PER_SEAT" ? "seat" : "car"}</div>
                <button onClick={() => book(j.id)} style={{
                  marginTop: 6, padding: "6px 16px",
                  background: "#2563eb", color: "white",
                  border: "none", borderRadius: 7,
                  fontSize: 12, fontWeight: 600, cursor: "pointer",
                }}>
                  Book
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
