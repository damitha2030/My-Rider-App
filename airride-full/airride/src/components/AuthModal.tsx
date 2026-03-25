"use client";

import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { ApiError } from "@/lib/api";

interface Props {
  onClose: () => void;
  defaultTab?: "login" | "register";
}

export function AuthModal({ onClose, defaultTab = "login" }: Props) {
  const { login, register } = useAuth();
  const [tab,     setTab]     = useState(defaultTab);
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState<string | null>(null);

  // Login state
  const [email,    setEmail]    = useState("");
  const [password, setPassword] = useState("");

  // Register state
  const [firstName,        setFirstName]        = useState("");
  const [lastName,         setLastName]          = useState("");
  const [phone,            setPhone]             = useState("");
  const [isDriver,         setIsDriver]          = useState(false);
  const [licenceNumber,    setLicenceNumber]     = useState("");
  const [licenceAuthority, setLicenceAuthority]  = useState("");
  const [licenceExpiry,    setLicenceExpiry]     = useState("");
  const [vehicleReg,       setVehicleReg]        = useState("");
  const [vehicleType,      setVehicleType]       = useState("ESTATE");
  const [maxSeats,         setMaxSeats]          = useState("4");

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true); setError(null);
    try {
      await login({ email, password });
      onClose();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Login failed");
    } finally {
      setLoading(false);
    }
  }

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true); setError(null);
    try {
      await register({
        email, password, firstName, lastName, phone: phone || undefined,
        ...(isDriver && {
          licenceNumber, licenceAuthority,
          licenceExpiry: new Date(licenceExpiry).toISOString(),
          vehicleReg, vehicleType, maxSeats: Number(maxSeats),
        }),
      });
      onClose();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Registration failed");
    } finally {
      setLoading(false);
    }
  }

  const inputStyle = {
    padding: "10px 14px", border: "1.5px solid #e2e8f0",
    borderRadius: 8, fontSize: 15, outline: "none",
    background: "#f8fafc", width: "100%",
  };
  const labelStyle = { fontSize: 12, fontWeight: 600 as const, color: "#475569" };

  return (
    <div style={{
      position: "fixed", inset: 0, zIndex: 300,
      background: "rgba(10,22,40,0.7)", backdropFilter: "blur(4px)",
      display: "flex", alignItems: "center", justifyContent: "center", padding: "1rem",
    }} onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div style={{
        background: "white", borderRadius: 20, width: "100%", maxWidth: 520,
        overflow: "hidden", maxHeight: "90vh", overflowY: "auto",
      }}>
        {/* Header */}
        <div style={{ background: "#0a1628", padding: "1.25rem 1.5rem", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div>
            <div style={{ fontFamily: "DM Serif Display, serif", fontSize: 20, color: "white" }}>
              {tab === "login" ? "Welcome back" : "Create account"}
            </div>
            <div style={{ color: "rgba(255,255,255,0.5)", fontSize: 13, marginTop: 2 }}>AirRide Driver & Passenger Portal</div>
          </div>
          <button onClick={onClose} style={{ background: "rgba(255,255,255,0.1)", border: "none", borderRadius: 8, color: "white", width: 34, height: 34, cursor: "pointer", fontSize: 16 }}>✕</button>
        </div>

        {/* Tabs */}
        <div style={{ padding: "1rem 1.5rem 0" }}>
          <div style={{ display: "flex", gap: 4, background: "#f1f5f9", padding: 4, borderRadius: 10 }}>
            {(["login", "register"] as const).map(t => (
              <button key={t} onClick={() => { setTab(t); setError(null); }} style={{
                flex: 1, padding: "7px", border: "none", borderRadius: 8,
                fontSize: 13, fontWeight: 500, cursor: "pointer",
                background: tab === t ? "white" : "transparent",
                color: tab === t ? "#0a1628" : "#64748b",
                boxShadow: tab === t ? "0 1px 3px rgba(0,0,0,0.08)" : "none",
                textTransform: "capitalize",
              }}>{t === "login" ? "Sign in" : "Register"}</button>
            ))}
          </div>
        </div>

        <div style={{ padding: "1.25rem 1.5rem 1.5rem" }}>
          {/* Error */}
          {error && (
            <div style={{ marginBottom: 12, padding: "10px 14px", background: "#fee2e2", borderRadius: 8, color: "#dc2626", fontSize: 13 }}>
              {error}
            </div>
          )}

          {/* Login form */}
          {tab === "login" && (
            <form onSubmit={handleLogin} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                <label style={labelStyle}>Email address</label>
                <input type="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" style={inputStyle} />
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                <label style={labelStyle}>Password</label>
                <input type="password" required value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" style={inputStyle} />
              </div>
              <button type="submit" disabled={loading} style={{
                marginTop: 4, padding: "12px", background: "#0a1628", color: "white",
                border: "none", borderRadius: 8, fontSize: 15, fontWeight: 600, cursor: "pointer",
              }}>
                {loading ? "Signing in…" : "Sign in"}
              </button>
            </form>
          )}

          {/* Register form */}
          {tab === "register" && (
            <form onSubmit={handleRegister} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                  <label style={labelStyle}>First name</label>
                  <input required value={firstName} onChange={e => setFirstName(e.target.value)} placeholder="James" style={inputStyle} />
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                  <label style={labelStyle}>Last name</label>
                  <input required value={lastName} onChange={e => setLastName(e.target.value)} placeholder="Wilson" style={inputStyle} />
                </div>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                <label style={labelStyle}>Email address</label>
                <input type="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" style={inputStyle} />
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                  <label style={labelStyle}>Phone</label>
                  <input type="tel" value={phone} onChange={e => setPhone(e.target.value)} placeholder="+44 7700 000000" style={inputStyle} />
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                  <label style={labelStyle}>Password</label>
                  <input type="password" required value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" style={inputStyle} />
                </div>
              </div>

              {/* Driver toggle */}
              <label style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 14px", border: "1.5px solid #e2e8f0", borderRadius: 8, cursor: "pointer", marginTop: 4 }}>
                <input type="checkbox" checked={isDriver} onChange={e => setIsDriver(e.target.checked)} style={{ width: 16, height: 16 }} />
                <span style={{ fontSize: 14, fontWeight: 500, color: "#0a1628" }}>I'm a licensed taxi driver</span>
              </label>

              {/* Driver fields */}
              {isDriver && (
                <div style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 10, padding: "1rem", display: "flex", flexDirection: "column", gap: 10 }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: "#2563eb", textTransform: "uppercase", letterSpacing: "0.08em" }}>Licence details</div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                    <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                      <label style={labelStyle}>Licence number</label>
                      <input required={isDriver} value={licenceNumber} onChange={e => setLicenceNumber(e.target.value)} placeholder="PCO / DVLA number" style={inputStyle} />
                    </div>
                    <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                      <label style={labelStyle}>Issuing authority</label>
                      <input required={isDriver} value={licenceAuthority} onChange={e => setLicenceAuthority(e.target.value)} placeholder="e.g. TfL, Rochdale BC" style={inputStyle} />
                    </div>
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10 }}>
                    <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                      <label style={labelStyle}>Licence expiry</label>
                      <input type="date" required={isDriver} value={licenceExpiry} onChange={e => setLicenceExpiry(e.target.value)} style={inputStyle} />
                    </div>
                    <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                      <label style={labelStyle}>Vehicle reg</label>
                      <input required={isDriver} value={vehicleReg} onChange={e => setVehicleReg(e.target.value.toUpperCase())} placeholder="AB12 CDE" style={inputStyle} />
                    </div>
                    <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                      <label style={labelStyle}>Max seats</label>
                      <input type="number" required={isDriver} value={maxSeats} onChange={e => setMaxSeats(e.target.value)} min={1} max={16} style={inputStyle} />
                    </div>
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                    <label style={labelStyle}>Vehicle type</label>
                    <select value={vehicleType} onChange={e => setVehicleType(e.target.value)} style={inputStyle}>
                      <option value="SALOON">Standard Saloon</option>
                      <option value="ESTATE">Estate</option>
                      <option value="MPV">MPV</option>
                      <option value="MINIVAN">Minivan / Minibus</option>
                      <option value="EXECUTIVE">Executive</option>
                      <option value="WHEELCHAIR_ACCESSIBLE">Wheelchair Accessible</option>
                    </select>
                  </div>
                </div>
              )}

              <button type="submit" disabled={loading} style={{
                marginTop: 4, padding: "12px", background: "#0a1628", color: "white",
                border: "none", borderRadius: 8, fontSize: 15, fontWeight: 600, cursor: "pointer",
              }}>
                {loading ? "Creating account…" : "Create account →"}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
