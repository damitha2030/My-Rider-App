"use client";

import { useState } from "react";
import { useDriverDashboard } from "@/hooks/useDriverDashboard";
import { Journey, Booking } from "@/lib/api";

// ── Helpers ────────────────────────────────────────────────

function fmt(iso: string) {
  const d = new Date(iso);
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}
function fmtTime(iso: string) {
  return new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
}
function fmtMoney(n: number) {
  return `£${n.toFixed(2)}`;
}
function initials(first: string, last: string) {
  return `${first[0]}${last[0]}`.toUpperCase();
}

// ── Sub-components ─────────────────────────────────────────

function StatCard({ label, value, sub, accent }: { label: string; value: string | number; sub?: string; accent?: string }) {
  return (
    <div style={{
      background: "var(--card-bg)",
      border: "1px solid var(--border)",
      borderRadius: 14,
      padding: "1.25rem 1.5rem",
      display: "flex", flexDirection: "column", gap: 4,
    }}>
      <div style={{ fontSize: 12, fontWeight: 600, color: "var(--muted)", textTransform: "uppercase", letterSpacing: "0.08em" }}>{label}</div>
      <div style={{ fontSize: 28, fontWeight: 700, color: accent ?? "var(--text)", lineHeight: 1.1 }}>{value}</div>
      {sub && <div style={{ fontSize: 12, color: "var(--muted)" }}>{sub}</div>}
    </div>
  );
}

function Badge({ status }: { status: string }) {
  const map: Record<string, [string, string]> = {
    ACTIVE:    ["#d1fae5", "#065f46"],
    PENDING:   ["#fef3c7", "#92400e"],
    CONFIRMED: ["#dbeafe", "#1e40af"],
    CANCELLED: ["#fee2e2", "#991b1b"],
    COMPLETED: ["#f3f4f6", "#374151"],
  };
  const [bg, color] = map[status] ?? ["#f3f4f6", "#374151"];
  return (
    <span style={{
      background: bg, color, fontSize: 11, fontWeight: 600,
      padding: "2px 9px", borderRadius: 100, letterSpacing: "0.04em",
    }}>
      {status}
    </span>
  );
}

function JourneyCard({
  journey, onCancel, onBookingAction,
}: {
  journey: any;
  onCancel: (id: string) => void;
  onBookingAction: (id: string, status: "CONFIRMED" | "CANCELLED") => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const bookings = journey.bookings ?? [];
  const pendingCount = bookings.filter((b: Booking) => b.status === "PENDING").length;

  return (
    <div style={{
      background: "var(--card-bg)", border: "1px solid var(--border)",
      borderRadius: 14, overflow: "hidden", marginBottom: 12,
    }}>
      {/* Journey header */}
      <div style={{
        padding: "1rem 1.25rem",
        display: "grid", gridTemplateColumns: "1fr auto auto",
        alignItems: "center", gap: 12,
      }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
            <Badge status={journey.status} />
            {pendingCount > 0 && (
              <span style={{
                background: "#fbbf24", color: "#1c1917", fontSize: 11, fontWeight: 700,
                padding: "2px 8px", borderRadius: 100,
              }}>
                {pendingCount} pending
              </span>
            )}
          </div>
          <div style={{ fontWeight: 600, fontSize: 15, color: "var(--text)", marginBottom: 2 }}>
            {journey.originAddress} → {journey.destinationName}
          </div>
          <div style={{ fontSize: 13, color: "var(--muted)" }}>
            {fmt(journey.pickupAt)} · {fmtTime(journey.pickupAt)} pickup · {journey.availableSeats}/{journey.totalSeats} seats free · {fmtMoney(Number(journey.priceAmount))}/{journey.pricingType === "PER_SEAT" ? "seat" : "car"}
          </div>
          {journey.viaPoints?.length > 0 && (
            <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 3 }}>
              Via: {journey.viaPoints.join(", ")}
            </div>
          )}
        </div>
        <button
          onClick={() => setExpanded(e => !e)}
          style={{
            background: "var(--subtle)", border: "1px solid var(--border)",
            borderRadius: 8, padding: "6px 14px", fontSize: 13, fontWeight: 500,
            color: "var(--text)", cursor: "pointer",
          }}
        >
          {expanded ? "Hide" : `Bookings (${bookings.length})`}
        </button>
        <button
          onClick={() => { if (confirm("Cancel this journey? All bookings will also be cancelled.")) onCancel(journey.id); }}
          style={{
            background: "transparent", border: "1px solid #fca5a5",
            borderRadius: 8, padding: "6px 12px", fontSize: 13, fontWeight: 500,
            color: "#dc2626", cursor: "pointer",
          }}
        >
          Cancel
        </button>
      </div>

      {/* Bookings list */}
      {expanded && (
        <div style={{ borderTop: "1px solid var(--border)", background: "var(--subtle)" }}>
          {bookings.length === 0 ? (
            <div style={{ padding: "1rem 1.25rem", fontSize: 13, color: "var(--muted)" }}>
              No bookings yet on this journey.
            </div>
          ) : bookings.map((b: any) => (
            <div key={b.id} style={{
              display: "grid", gridTemplateColumns: "40px 1fr auto auto",
              alignItems: "center", gap: 12,
              padding: "0.75rem 1.25rem",
              borderBottom: "1px solid var(--border)",
            }}>
              <div style={{
                width: 36, height: 36, borderRadius: "50%",
                background: "var(--accent-pale)", color: "var(--accent)",
                display: "flex", alignItems: "center", justifyContent: "center",
                fontSize: 13, fontWeight: 600,
              }}>
                {initials(b.passenger.firstName, b.passenger.lastName)}
              </div>
              <div>
                <div style={{ fontWeight: 600, fontSize: 14, color: "var(--text)" }}>
                  {b.passenger.firstName} {b.passenger.lastName}
                </div>
                <div style={{ fontSize: 12, color: "var(--muted)" }}>
                  {b.passenger.phone ?? "No phone"} · {b.seatsBooked} seat{b.seatsBooked > 1 ? "s" : ""} · {fmtMoney(Number(b.totalPrice))}
                </div>
              </div>
              <Badge status={b.status} />
              {b.status === "PENDING" && (
                <div style={{ display: "flex", gap: 6 }}>
                  <button onClick={() => onBookingAction(b.id, "CONFIRMED")} style={{
                    background: "#065f46", color: "white", border: "none",
                    borderRadius: 7, padding: "5px 12px", fontSize: 12, fontWeight: 600, cursor: "pointer",
                  }}>Confirm</button>
                  <button onClick={() => onBookingAction(b.id, "CANCELLED")} style={{
                    background: "transparent", color: "#dc2626",
                    border: "1px solid #fca5a5", borderRadius: 7,
                    padding: "5px 10px", fontSize: 12, cursor: "pointer",
                  }}>Decline</button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Main dashboard ─────────────────────────────────────────

export default function DriverDashboard() {
  const { data, loading, error, reload, cancelJourney, updateBooking } = useDriverDashboard();
  const [tab, setTab] = useState<"overview" | "journeys" | "earnings">("overview");

  const css = `
    :root {
      --bg: #f8fafc;
      --card-bg: #ffffff;
      --border: #e2e8f0;
      --text: #0f172a;
      --muted: #64748b;
      --subtle: #f8fafc;
      --accent: #2563eb;
      --accent-pale: #eff6ff;
      --navy: #0a1628;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: 'DM Sans', system-ui, sans-serif; background: var(--bg); color: var(--text); }
    @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=DM+Serif+Display&display=swap');
    @keyframes fadeUp { from { opacity:0; transform:translateY(12px); } to { opacity:1; transform:translateY(0); } }
    .fade-up { animation: fadeUp 0.4s both; }
  `;

  if (loading) {
    return (
      <>
        <style>{css}</style>
        <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 16 }}>
          <div style={{ width: 40, height: 40, border: "3px solid var(--border)", borderTopColor: "var(--accent)", borderRadius: "50%", animation: "spin 0.8s linear infinite" }} />
          <div style={{ color: "var(--muted)", fontSize: 14 }}>Loading dashboard…</div>
          <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
        </div>
      </>
    );
  }

  if (error) {
    return (
      <>
        <style>{css}</style>
        <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 12 }}>
          <div style={{ fontSize: 32 }}>⚠️</div>
          <div style={{ fontWeight: 600, color: "var(--text)" }}>Could not load dashboard</div>
          <div style={{ color: "var(--muted)", fontSize: 14 }}>{error}</div>
          <button onClick={reload} style={{ marginTop: 8, padding: "8px 20px", background: "var(--accent)", color: "white", border: "none", borderRadius: 8, cursor: "pointer", fontWeight: 600 }}>
            Retry
          </button>
        </div>
      </>
    );
  }

  const { driver, stats, upcomingJourneys } = data!;
  const isApproved = driver.isApproved;

  return (
    <>
      <style>{css}</style>

      {/* Top nav */}
      <nav style={{
        background: "var(--navy)", padding: "0 2rem", height: 60,
        display: "flex", alignItems: "center", justifyContent: "space-between",
        position: "sticky", top: 0, zIndex: 50,
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{ width: 28, height: 28, background: "#2563eb", borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14 }}>✈</div>
          <span style={{ fontFamily: "DM Serif Display, serif", fontSize: 20, color: "white" }}>AirRide</span>
          <span style={{ color: "rgba(255,255,255,0.3)", marginLeft: 6, fontSize: 13 }}>Driver Portal</span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ width: 34, height: 34, borderRadius: "50%", background: "#2563eb", display: "flex", alignItems: "center", justifyContent: "center", color: "white", fontWeight: 700, fontSize: 13 }}>
            {initials(driver.user.firstName, driver.user.lastName)}
          </div>
          <div>
            <div style={{ color: "white", fontSize: 13, fontWeight: 600, lineHeight: 1.2 }}>
              {driver.user.firstName} {driver.user.lastName}
            </div>
            <div style={{ color: "rgba(255,255,255,0.45)", fontSize: 11 }}>{driver.user.email}</div>
          </div>
        </div>
      </nav>

      <div style={{ maxWidth: 980, margin: "0 auto", padding: "2rem 1.5rem" }}>

        {/* Approval banner */}
        {!isApproved && (
          <div style={{
            background: "#fef3c7", border: "1px solid #fcd34d",
            borderRadius: 12, padding: "1rem 1.25rem",
            display: "flex", alignItems: "center", gap: 12, marginBottom: "1.5rem",
          }}>
            <span style={{ fontSize: 20 }}>⏳</span>
            <div>
              <div style={{ fontWeight: 600, color: "#78350f", fontSize: 14 }}>Account pending approval</div>
              <div style={{ color: "#92400e", fontSize: 13 }}>Your driver licence is being reviewed. You'll be able to post journeys once approved (usually within 24 hours).</div>
            </div>
          </div>
        )}

        {/* Page header */}
        <div style={{ marginBottom: "1.75rem" }} className="fade-up">
          <h1 style={{ fontFamily: "DM Serif Display, serif", fontSize: 28, color: "var(--text)", marginBottom: 4 }}>
            Good morning, {driver.user.firstName} 👋
          </h1>
          <p style={{ color: "var(--muted)", fontSize: 14 }}>
            {driver.vehicleMake} {driver.vehicleModel} · {driver.vehicleColour} · {driver.licenceAuthority}
            {driver.totalReviews > 0 && ` · ★ ${driver.totalRating.toFixed(1)} (${driver.totalReviews} reviews)`}
          </p>
        </div>

        {/* Tabs */}
        <div style={{ display: "flex", gap: 4, background: "#f1f5f9", padding: 4, borderRadius: 10, marginBottom: "1.5rem", width: "fit-content" }}>
          {(["overview", "journeys", "earnings"] as const).map(t => (
            <button key={t} onClick={() => setTab(t)} style={{
              padding: "7px 18px", border: "none", borderRadius: 8,
              fontSize: 13, fontWeight: 500, cursor: "pointer", transition: "all 0.15s",
              background: tab === t ? "white" : "transparent",
              color: tab === t ? "var(--text)" : "var(--muted)",
              boxShadow: tab === t ? "0 1px 3px rgba(0,0,0,0.08)" : "none",
              textTransform: "capitalize",
            }}>
              {t}
            </button>
          ))}
        </div>

        {/* ── OVERVIEW TAB ── */}
        {tab === "overview" && (
          <div className="fade-up">
            {/* Stats row */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 12, marginBottom: "1.75rem" }}>
              <StatCard label="Active journeys"   value={stats.activeJourneys}    sub="upcoming posted rides" />
              <StatCard label="Pending bookings"  value={stats.pendingBookings}   sub="need your confirmation" accent={stats.pendingBookings > 0 ? "#d97706" : undefined} />
              <StatCard label="Confirmed seats"   value={stats.confirmedBookings} sub="locked in" />
              <StatCard label="Trips completed"   value={stats.completedJourneys} sub="all time" />
              <StatCard label="Last 30 days"      value={fmtMoney(stats.earningsLast30Days)} sub="earnings" accent="#059669" />
            </div>

            {/* Upcoming journeys preview */}
            <div style={{ marginBottom: "0.75rem", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <h2 style={{ fontSize: 16, fontWeight: 600, color: "var(--text)" }}>Upcoming journeys</h2>
              <button onClick={() => setTab("journeys")} style={{ fontSize: 13, color: "var(--accent)", background: "none", border: "none", cursor: "pointer", fontWeight: 500 }}>
                View all →
              </button>
            </div>

            {upcomingJourneys.length === 0 ? (
              <div style={{
                background: "var(--card-bg)", border: "1px solid var(--border)",
                borderRadius: 14, padding: "2.5rem", textAlign: "center",
              }}>
                <div style={{ fontSize: 36, marginBottom: 12 }}>✈️</div>
                <div style={{ fontWeight: 600, color: "var(--text)", marginBottom: 6 }}>No upcoming journeys</div>
                <div style={{ color: "var(--muted)", fontSize: 14 }}>Post your first journey to start filling empty seats.</div>
              </div>
            ) : upcomingJourneys.slice(0, 3).map(j => (
              <JourneyCard key={j.id} journey={j} onCancel={cancelJourney} onBookingAction={updateBooking} />
            ))}
          </div>
        )}

        {/* ── JOURNEYS TAB ── */}
        {tab === "journeys" && (
          <div className="fade-up">
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "1rem" }}>
              <h2 style={{ fontSize: 16, fontWeight: 600, color: "var(--text)" }}>
                All upcoming journeys ({upcomingJourneys.length})
              </h2>
            </div>
            {upcomingJourneys.length === 0 ? (
              <div style={{ background: "var(--card-bg)", border: "1px solid var(--border)", borderRadius: 14, padding: "3rem", textAlign: "center" }}>
                <div style={{ fontSize: 32, marginBottom: 12 }}>🛣️</div>
                <div style={{ fontWeight: 600, marginBottom: 6 }}>No journeys posted</div>
                <div style={{ color: "var(--muted)", fontSize: 14 }}>Use the "Post a Journey" button on the home page to list an upcoming airport run.</div>
              </div>
            ) : upcomingJourneys.map(j => (
              <JourneyCard key={j.id} journey={j} onCancel={cancelJourney} onBookingAction={updateBooking} />
            ))}
          </div>
        )}

        {/* ── EARNINGS TAB ── */}
        {tab === "earnings" && (
          <div className="fade-up">
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: "1.5rem" }}>
              <StatCard label="Last 30 days" value={fmtMoney(stats.earningsLast30Days)} sub="from completed bookings" accent="#059669" />
              <StatCard label="Trips completed" value={stats.completedJourneys} sub="all time" />
            </div>

            <div style={{ background: "var(--card-bg)", border: "1px solid var(--border)", borderRadius: 14, padding: "2rem", textAlign: "center" }}>
              <div style={{ fontSize: 32, marginBottom: 12 }}>📊</div>
              <div style={{ fontWeight: 600, fontSize: 15, color: "var(--text)", marginBottom: 6 }}>Full earnings history</div>
              <div style={{ color: "var(--muted)", fontSize: 14 }}>
                Detailed monthly breakdowns, payout history, and tax reports are coming in the next release. Stripe Connect integration will handle automated payouts directly to your bank.
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
