"use client";
import { useProxy } from "../../contexts/ProxyContext";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { getApiHeaders, getJsonApiHeaders } from "../../utils/api";

export default function DriverSettings() {
  const { proxyState, isLoading: proxyLoading } = useProxy();
  const router = useRouter();
  const [settings, setSettings] = useState(null);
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
        fetchSettings();
      })
      .catch(() => router.push("/login"));
  }, [proxyState, proxyLoading, router]);

  const fetchSettings = async () => {
    try {
      const res = await fetch("http://localhost:4001/api/driver/settings", {
        headers: getApiHeaders()
      });
      if (res.status === 403) {
        setError("Access denied. You must be in proxy mode to access this page.");
        return;
      }
      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error || "Failed to fetch settings");
      }
      const data = await res.json();
      setSettings(data.settings);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdate = async (updates) => {
    // Prevent updates in proxy mode
    if (proxyState) {
      alert("Settings cannot be modified in proxy mode. Only viewing is allowed.");
      return;
    }

    try {
      const res = await fetch("http://localhost:4001/api/driver/settings", {
        method: "PUT",
        headers: getJsonApiHeaders(),
        body: JSON.stringify(updates)
      });
      
      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error || "Update failed");
      }
      const data = await res.json();
      setSettings(data.settings);
      alert("Settings updated successfully!");
    } catch (err) {
      alert("Update failed: " + err.message);
    }
  };

  if (proxyLoading || loading) return <div>Loading...</div>;
  if (error) return <div style={{ color: "red" }}>Error: {error}</div>;
  if (!settings) return null;

  return (
    <div>
      <div style={{ marginBottom: "20px" }}>
        <Link href="/driver" style={{ marginRight: "10px" }}>← Back to Dashboard</Link>
      </div>
      <h2>Driver Settings</h2>
      
      <div style={{
        padding: "24px",
        border: "1px solid #ddd",
        borderRadius: "8px",
        backgroundColor: "#f9f9f9",
        maxWidth: "600px"
      }}>
        {proxyState && (
          <div style={{ 
            padding: "12px", 
            backgroundColor: "#fff3cd", 
            border: "1px solid #ffc107",
            borderRadius: "4px",
            marginBottom: "20px"
          }}>
            <strong>⚠️ Read-Only Mode:</strong> Settings cannot be modified in proxy mode. You can only view the current settings.
          </div>
        )}

        <h3>Notifications</h3>
        <div style={{ marginBottom: "16px" }}>
          <label>
            <input
              type="checkbox"
              checked={settings.notifications.email}
              disabled={!!proxyState}
              onChange={(e) => handleUpdate({
                ...settings,
                notifications: { ...settings.notifications, email: e.target.checked }
              })}
            />
            Email Notifications
          </label>
        </div>
        <div style={{ marginBottom: "16px" }}>
          <label>
            <input
              type="checkbox"
              checked={settings.notifications.sms}
              disabled={!!proxyState}
              onChange={(e) => handleUpdate({
                ...settings,
                notifications: { ...settings.notifications, sms: e.target.checked }
              })}
            />
            SMS Notifications
          </label>
        </div>
        <div style={{ marginBottom: "24px" }}>
          <label>
            <input
              type="checkbox"
              checked={settings.notifications.push}
              disabled={!!proxyState}
              onChange={(e) => handleUpdate({
                ...settings,
                notifications: { ...settings.notifications, push: e.target.checked }
              })}
            />
            Push Notifications
          </label>
        </div>

        <h3>Availability</h3>
        <div style={{ marginBottom: "16px" }}>
          <strong>Status:</strong> {settings.availability.status}
        </div>
        <div style={{ marginBottom: "24px" }}>
          <label>
            <input
              type="checkbox"
              checked={settings.availability.autoAccept}
              disabled={!!proxyState}
              onChange={(e) => handleUpdate({
                ...settings,
                availability: { ...settings.availability, autoAccept: e.target.checked }
              })}
            />
            Auto Accept Rides
          </label>
        </div>

        <h3>Preferences</h3>
        <div style={{ marginBottom: "16px" }}>
          <strong>Language:</strong> {settings.preferences.language}
        </div>
        <div style={{ marginBottom: "16px" }}>
          <strong>Currency:</strong> {settings.preferences.currency}
        </div>
      </div>

      {proxyState ? (
        <div style={{ marginTop: "20px", padding: "10px", backgroundColor: "#e7f3ff", borderRadius: "4px" }}>
          <strong>Proxy Mode:</strong> Viewing as {proxyState.proxyUser.email}
        </div>
      ) : (
        <div style={{ marginTop: "20px", padding: "10px", backgroundColor: "#d4edda", borderRadius: "4px" }}>
          <strong>Direct Login:</strong> You are viewing your own settings.
        </div>
      )}
    </div>
  );
}

