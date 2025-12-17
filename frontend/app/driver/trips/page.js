"use client";
import { useProxy } from "../../contexts/ProxyContext";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { getApiHeaders } from "../../utils/api";

export default function DriverTrips() {
  const { proxyState, isLoading: proxyLoading } = useProxy();
  const router = useRouter();
  const [trips, setTrips] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      router.push("/login");
      return;
    }

    // IMPORTANT: Check if this tab is in proxy mode
    const sessionIdInSessionStorage = sessionStorage.getItem("proxy_session_id");
    const isThisTabInProxyMode = !!sessionIdInSessionStorage;
    
    const headers = { "Authorization": `Bearer ${token}` };
    if (isThisTabInProxyMode) {
      const proxyToken = localStorage.getItem("proxy_token");
      if (proxyToken) headers["x-proxy-token"] = proxyToken;
    }
    
    fetch("http://localhost:4001/api/me", {
      headers
    })
      .then(res => res.json())
      .then(data => {
        if (!proxyState && data.user.role !== "driver") {
          router.push("/admin");
          return;
        }
        fetchTrips();
      })
      .catch(() => router.push("/login"));
  }, [proxyState, proxyLoading, router]);

  const fetchTrips = async () => {
    try {
      const res = await fetch("http://localhost:4001/api/driver/trips", {
        headers: getApiHeaders()
      });
      if (res.status === 403) {
        setError("Access denied. You must be in proxy mode to access this page.");
        return;
      }
      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error || "Failed to fetch trips");
      }
      const data = await res.json();
      setTrips(data.trips || []);
      setStats({
        totalTrips: data.totalTrips,
        totalEarnings: data.totalEarnings
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (proxyLoading || loading) return <div>Loading...</div>;
  if (error) return <div style={{ color: "red" }}>Error: {error}</div>;

  return (
    <div>
      <div style={{ marginBottom: "20px" }}>
        <Link href="/driver" style={{ marginRight: "10px" }}>← Back to Dashboard</Link>
      </div>
      <h2>Driver Trips</h2>
      
      {stats && (
        <div style={{ 
          display: "grid", 
          gridTemplateColumns: "repeat(2, 1fr)", 
          gap: "16px",
          marginBottom: "24px"
        }}>
          <div style={{ padding: "16px", backgroundColor: "#e7f3ff", borderRadius: "8px" }}>
            <h3 style={{ margin: 0 }}>Total Trips</h3>
            <p style={{ fontSize: "24px", fontWeight: "bold", margin: "8px 0 0 0" }}>
              {stats.totalTrips}
            </p>
          </div>
          <div style={{ padding: "16px", backgroundColor: "#d4edda", borderRadius: "8px" }}>
            <h3 style={{ margin: 0 }}>Total Earnings</h3>
            <p style={{ fontSize: "24px", fontWeight: "bold", margin: "8px 0 0 0" }}>
              ${stats.totalEarnings.toFixed(2)}
            </p>
          </div>
        </div>
      )}

      <div style={{ display: "grid", gap: "16px" }}>
        {trips.map((trip) => (
          <div
            key={trip.id}
            style={{
              padding: "16px",
              border: "1px solid #ddd",
              borderRadius: "8px",
              backgroundColor: "#f9f9f9"
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "start" }}>
              <div>
                <h3 style={{ margin: "0 0 8px 0" }}>Trip #{trip.id}</h3>
                <p style={{ margin: "4px 0" }}>
                  <strong>From:</strong> {trip.from}
                </p>
                <p style={{ margin: "4px 0" }}>
                  <strong>To:</strong> {trip.to}
                </p>
                <p style={{ margin: "4px 0", fontSize: "14px", color: "#666" }}>
                  Date: {trip.date}
                </p>
              </div>
              <div style={{ textAlign: "right" }}>
                <p style={{ fontSize: "20px", fontWeight: "bold", margin: "0 0 8px 0" }}>
                  ${trip.fare}
                </p>
                <span style={{
                  padding: "4px 12px",
                  borderRadius: "12px",
                  backgroundColor: trip.status === "completed" ? "#d4edda" : "#fff3cd",
                  color: trip.status === "completed" ? "#155724" : "#856404",
                  fontSize: "12px"
                }}>
                  {trip.status}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>
      {proxyState ? (
        <div style={{ marginTop: "20px", padding: "10px", backgroundColor: "#e7f3ff", borderRadius: "4px" }}>
          <strong>Proxy Mode:</strong> Viewing as {proxyState.proxyUser.email}
        </div>
      ) : (
        <div style={{ marginTop: "20px", padding: "10px", backgroundColor: "#d4edda", borderRadius: "4px" }}>
          <strong>Direct Login:</strong> You are viewing your own trips.
        </div>
      )}
    </div>
  );
}

