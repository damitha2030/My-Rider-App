"use client";

import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { SearchBar } from "@/components/SearchBar";
import { AuthModal } from "@/components/AuthModal";
import { useRouter } from "next/navigation";

export default function HomePage() {
  const { user, logout, loading } = useAuth();
  const [showAuth, setShowAuth]   = useState(false);
  const [authTab,  setAuthTab]    = useState<"login" | "register">("login");
  const router = useRouter();

  function openLogin()    { setAuthTab("login");    setShowAuth(true); }
  function openRegister() { setAuthTab("register"); setShowAuth(true); }

  return (
    <>
      <style>{`
        * { box-sizing: border-box; margin: 0; padding: 0; }
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600&family=DM+Serif+Display:ital@0;1&display=swap');
        body { font-family: 'DM Sans', system-ui, sans-serif; }
        @keyframes fadeUp { from { opacity:0;transform:translateY(18px); } to { opacity:1;transform:translateY(0); } }
        .fade-up { animation: fadeUp 0.55s both; }
        .fade-up-2 { animation: fadeUp 0.55s 0.15s both; }
        .fade-up-3 { animation: fadeUp 0.55s 0.3s both; }
      `}</style>

      {/* Nav */}
      <nav style={{
        position: "fixed", top: 0, left: 0, right: 0, zIndex: 100,
        background: "rgba(10,22,40,0.96)", backdropFilter: "blur(12px)",
        borderBottom: "1px solid rgba(255,255,255,0.07)",
        padding: "0 2rem", height: 64,
        display: "flex", alignItems: "center", justifyContent: "space-between",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{ width: 32, height: 32, background: "#2563eb", borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16 }}>✈</div>
          <span style={{ fontFamily: "DM Serif Display, serif", fontSize: 22, color: "white" }}>AirRide</span>
        </div>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          {!loading && (user ? (
            <>
              {(user.role === "DRIVER" || user.role === "ADMIN") && (
                <button onClick={() => router.push("/dashboard")} style={{
                  padding: "7px 16px", background: "rgba(255,255,255,0.1)",
                  border: "1px solid rgba(255,255,255,0.2)", borderRadius: 8,
                  color: "white", fontSize: 13, fontWeight: 500, cursor: "pointer",
                }}>
                  Dashboard
                </button>
              )}
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <div style={{ width: 32, height: 32, borderRadius: "50%", background: "#2563eb", display: "flex", alignItems: "center", justifyContent: "center", color: "white", fontWeight: 700, fontSize: 12 }}>
                  {user.firstName[0]}{user.lastName[0]}
                </div>
                <span style={{ color: "rgba(255,255,255,0.7)", fontSize: 13 }}>{user.firstName}</span>
              </div>
              <button onClick={logout} style={{
                padding: "7px 16px", background: "transparent",
                border: "1px solid rgba(255,255,255,0.2)", borderRadius: 8,
                color: "rgba(255,255,255,0.6)", fontSize: 13, cursor: "pointer",
              }}>
                Sign out
              </button>
            </>
          ) : (
            <>
              <button onClick={openLogin} style={{
                padding: "7px 16px", background: "transparent", border: "none",
                color: "rgba(255,255,255,0.7)", fontSize: 13, cursor: "pointer",
              }}>Sign in</button>
              <button onClick={openRegister} style={{
                padding: "7px 18px", background: "#f59e0b", border: "none",
                borderRadius: 8, color: "#0a1628", fontSize: 13, fontWeight: 700, cursor: "pointer",
              }}>Post a Journey</button>
            </>
          ))}
        </div>
      </nav>

      {/* Hero */}
      <section style={{
        minHeight: "100vh",
        background: "linear-gradient(160deg, #0a1628 0%, #122040 50%, #0f2d5e 100%)",
        display: "flex", alignItems: "center", justifyContent: "center",
        padding: "100px 1.5rem 60px",
        position: "relative", overflow: "hidden",
      }}>
        {/* Grid background */}
        <div style={{
          position: "absolute", inset: 0,
          backgroundImage: "linear-gradient(rgba(59,130,246,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(59,130,246,0.05) 1px, transparent 1px)",
          backgroundSize: "60px 60px",
          pointerEvents: "none",
        }} />

        <div style={{ maxWidth: 780, width: "100%", textAlign: "center", position: "relative", zIndex: 1 }}>
          <div className="fade-up" style={{
            display: "inline-flex", alignItems: "center", gap: 8,
            background: "rgba(59,130,246,0.15)", border: "1px solid rgba(59,130,246,0.3)",
            color: "#93c5fd", fontSize: 13, fontWeight: 500, padding: "6px 14px",
            borderRadius: 100, marginBottom: "1.5rem", letterSpacing: "0.02em",
          }}>
            ✈ &nbsp;UK's Airport Transfer Marketplace
          </div>

          <h1 className="fade-up-2" style={{
            fontFamily: "DM Serif Display, serif",
            fontSize: "clamp(2.5rem, 6vw, 4rem)",
            color: "white", lineHeight: 1.1, marginBottom: "1.25rem",
          }}>
            Never ride to the airport <em style={{ color: "#93c5fd" }}>alone</em>
          </h1>

          <p className="fade-up-2" style={{
            fontSize: "1.125rem", color: "rgba(255,255,255,0.6)",
            marginBottom: "2.5rem", fontWeight: 300, maxWidth: 520, margin: "0 auto 2.5rem",
          }}>
            Connect with licensed drivers heading your way. Share the journey, split the cost, arrive in comfort.
          </p>

          {/* Search card */}
          <div className="fade-up-3" style={{
            background: "white", borderRadius: 24, padding: "1.75rem",
            boxShadow: "0 20px 60px rgba(0,0,0,0.25)",
            textAlign: "left",
          }}>
            <SearchBar />
          </div>
        </div>
      </section>

      {/* Driver CTA */}
      <div style={{
        background: "#0a1628", borderRadius: 20, padding: "2.5rem",
        margin: "3rem auto", maxWidth: 1000,
        display: "flex", alignItems: "center", justifyContent: "space-between", gap: "2rem",
        flexWrap: "wrap",
      }}>
        <div>
          <h2 style={{ fontFamily: "DM Serif Display, serif", fontSize: 28, color: "white", marginBottom: 6 }}>
            Are you a licensed driver?
          </h2>
          <p style={{ color: "rgba(255,255,255,0.55)", fontSize: 15, fontWeight: 300 }}>
            Turn your empty airport runs into extra income. Post your journey in under 2 minutes.
          </p>
        </div>
        <button onClick={user?.role === "DRIVER" ? () => router.push("/dashboard") : openRegister} style={{
          padding: "13px 32px", background: "#f59e0b", color: "#0a1628",
          border: "none", borderRadius: 10, fontSize: 15, fontWeight: 700,
          cursor: "pointer", flexShrink: 0,
        }}>
          {user?.role === "DRIVER" ? "Go to dashboard →" : "Post your first journey →"}
        </button>
      </div>

      {/* Auth modal */}
      {showAuth && <AuthModal onClose={() => setShowAuth(false)} defaultTab={authTab} />}
    </>
  );
}
