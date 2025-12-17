"use client";
import { useEffect, useState } from "react";
import { getApiHeaders } from "../../utils/api";

export default function Dashboard() {
  const [me, setMe] = useState(null);

  useEffect(() => {
    fetch("http://localhost:4001/api/me", { headers: getApiHeaders() })
      .then((r) => r.json())
      .then(setMe)
      .catch(() => {});
  }, []);

  return (
    <div>
      <h2 style={{ marginTop: 0 }}>Dashboard</h2>
      <p style={{ color: "#666" }}>
        Same layout for all roles. Sidebar items are shown/hidden based on effective role (proxy-aware).
      </p>
      {me && (
        <pre style={{ background: "#f6f8fa", padding: 12, borderRadius: 8, overflow: "auto" }}>
          {JSON.stringify(me, null, 2)}
        </pre>
      )}
    </div>
  );
}


