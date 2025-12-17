"use client";
import { useProxy } from "../contexts/ProxyContext";

export default function ProxyBanner() {
  const { proxyState, exitProxy, isLoading } = useProxy();

  if (isLoading || !proxyState) {
    return null;
  }

  // Use proxyState.expiresAt if available; otherwise fall back to shared localStorage value
  const expiresAtMs =
    typeof proxyState.expiresAt === "number"
      ? proxyState.expiresAt
      : Date.parse(localStorage.getItem("proxy_expires_at") || "");

  if (!Number.isFinite(expiresAtMs)) {
    // If we can't compute expiry yet, still show banner but hide countdown
    return (
      <div
        style={{
          position: "sticky",
          top: 0,
          zIndex: 1000,
          backgroundColor: "#ff6b35",
          color: "white",
          padding: "12px 20px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          boxShadow: "0 2px 4px rgba(0,0,0,0.1)",
          borderBottom: "2px solid #e55a2b"
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
          <strong style={{ fontSize: "16px" }}>🔐 Proxy Mode Active</strong>
          <span style={{ fontSize: "14px" }}>
            Logged in as: <strong>{proxyState.proxyUser.email}</strong> ({proxyState.proxyUser.role})
          </span>
        </div>
        <button
          onClick={exitProxy}
          style={{
            backgroundColor: "white",
            color: "#ff6b35",
            border: "none",
            padding: "8px 16px",
            borderRadius: "4px",
            cursor: "pointer",
            fontWeight: "bold",
            fontSize: "14px",
            transition: "all 0.2s"
          }}
        >
          Exit Proxy
        </button>
      </div>
    );
  }

  const timeRemaining = Math.max(0, Math.floor((expiresAtMs - Date.now()) / 1000 / 60));

  return (
    <div
      style={{
        position: "sticky",
        top: 0,
        zIndex: 1000,
        backgroundColor: "#ff6b35",
        color: "white",
        padding: "12px 20px",
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        boxShadow: "0 2px 4px rgba(0,0,0,0.1)",
        borderBottom: "2px solid #e55a2b"
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
        <strong style={{ fontSize: "16px" }}>🔐 Proxy Mode Active</strong>
        <span style={{ fontSize: "14px" }}>
          Logged in as: <strong>{proxyState.proxyUser.email}</strong> ({proxyState.proxyUser.role})
        </span>
        {timeRemaining > 0 && (
          <span style={{ fontSize: "12px", opacity: 0.9 }}>
            Expires in: {timeRemaining} min
          </span>
        )}
      </div>
      <button
        onClick={exitProxy}
        style={{
          backgroundColor: "white",
          color: "#ff6b35",
          border: "none",
          padding: "8px 16px",
          borderRadius: "4px",
          cursor: "pointer",
          fontWeight: "bold",
          fontSize: "14px",
          transition: "all 0.2s"
        }}
        onMouseOver={(e) => {
          e.target.style.backgroundColor = "#f0f0f0";
        }}
        onMouseOut={(e) => {
          e.target.style.backgroundColor = "white";
        }}
      >
        Exit Proxy
      </button>
    </div>
  );
}

