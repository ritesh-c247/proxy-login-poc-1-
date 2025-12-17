
"use client";
import { useSearchParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

export default function ProxyEntry() {
  const params = useSearchParams();
  const router = useRouter();
  const [error, setError] = useState(null);

  useEffect(() => {
    const token = params.get("token");
    const sessionId = params.get("sessionId");
    const expiresAt = params.get("expiresAt");

    if (!token) {
      setError("Missing proxy token");
      return;
    }

    // Store proxy token in localStorage (shared across tabs for backend validation)
    localStorage.setItem("proxy_token", token);

    // Store proxy expiry (shared) so every tab can show the same countdown immediately
    if (expiresAt) {
      localStorage.setItem("proxy_expires_at", expiresAt);
    }
    
    // Store session ID in sessionStorage (tab-specific) - this is the key!
    // Only this tab will have this session ID, so only this tab will activate proxy mode
    if (sessionId) {
      sessionStorage.setItem("proxy_session_id", sessionId);
      // Also store in localStorage for backend reference, but check sessionStorage for activation
      localStorage.setItem("proxy_session_id", sessionId);
    }

    // Ensure the current logged-in user is admin (drivers must NOT use proxy)
    const adminToken = localStorage.getItem("token");
    if (!adminToken) {
      setError("Admin session not found. Please login first.");
      return;
    }

    fetch("http://localhost:4001/api/me", {
      headers: { Authorization: `Bearer ${adminToken}` }
    })
      .then((r) => r.json())
      .then((me) => {
        if (!me?.user || me.user.role !== "admin") {
          setError("Only admin can start a proxy session.");
          return;
        }

        // Redirect into unified shell
        router.replace("/dashboard");
      })
      .catch(() => setError("Unable to verify admin session."));

  }, [params, router]);

  if (error) {
    return (
      <div style={{ padding: "20px" }}>
        <p style={{ color: "red" }}>Error: {error}</p>
        <button onClick={() => router.push("/login")}>Go to Login</button>
      </div>
    );
  }

  return (
    <div style={{ padding: "20px", textAlign: "center" }}>
      <p>Starting proxy session...</p>
    </div>
  );
}
