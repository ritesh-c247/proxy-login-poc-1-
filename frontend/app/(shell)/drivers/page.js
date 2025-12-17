"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { getApiHeaders } from "../../utils/api";

export default function DriversPage() {
  const router = useRouter();

  // Guard: only admin can see/use this page
  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      router.replace("/login");
      return;
    }

    fetch("http://localhost:4001/api/me", { headers: getApiHeaders() })
      .then((r) => r.json())
      .then((me) => {
        if (!me?.user || me.user.role !== "admin") {
          router.replace("/dashboard");
        }
      })
      .catch(() => router.replace("/dashboard"));
  }, [router]);

  const startProxy = async (id) => {
    const token = localStorage.getItem("token");
    const res = await fetch("http://localhost:4001/api/proxy-login/start", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({
        target_user_id: id,
        reason: "Support"
      })
    });
    const data = await res.json();
    if (!res.ok) {
      alert(data.error || "Failed");
      return;
    }
    // Pass expires_at so all proxy tabs show the exact same remaining time immediately
    window.open(
      `/proxy-entry?token=${encodeURIComponent(data.proxy_token)}&sessionId=${encodeURIComponent(
        data.session_id
      )}&expiresAt=${encodeURIComponent(data.expires_at)}`,
      "_blank"
    );
  };

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <h2 style={{ marginTop: 0 }}>Drivers</h2>
      </div>

      <p style={{ color: "#666" }}>Admin-only page: start proxy session as a driver in a new tab.</p>
      <div style={{ display: "flex", flexDirection: "column", gap: 8, maxWidth: 420 }}>
        <button onClick={() => startProxy(101)} style={{ padding: 10, cursor: "pointer" }}>
          Proxy as Driver 1 (ID 101)
        </button>
        <button onClick={() => startProxy(102)} style={{ padding: 10, cursor: "pointer" }}>
          Proxy as Driver 2 (ID 102)
        </button>
      </div>
    </div>
  );
}


