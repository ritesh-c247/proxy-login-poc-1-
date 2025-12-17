"use client";
import { useProxy } from "../../contexts/ProxyContext";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { getApiHeaders, getJsonApiHeaders } from "../../utils/api";

export default function DriverProfile() {
  const { proxyState, isLoading: proxyLoading } = useProxy();
  const router = useRouter();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [editing, setEditing] = useState(false);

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
        fetchProfile();
      })
      .catch(() => router.push("/login"));
  }, [proxyState, proxyLoading, router]);

  const fetchProfile = async () => {
    try {
      const res = await fetch("http://localhost:4001/api/driver/profile", {
        headers: getApiHeaders()
      });
      if (res.status === 403) {
        setError("Access denied. You must be in proxy mode to access this page.");
        return;
      }
      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error || "Failed to fetch profile");
      }
      const data = await res.json();
      setProfile(data.profile);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdate = async () => {
    const phone = prompt("Enter new phone number:", profile.phone);
    const vehicle = prompt("Enter vehicle:", profile.vehicle);
    
    if (!phone || !vehicle) return;

    try {
      const res = await fetch("http://localhost:4001/api/driver/profile", {
        method: "PUT",
        headers: getJsonApiHeaders(),
        body: JSON.stringify({ phone, vehicle })
      });
      
      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error || "Update failed");
      }
      const data = await res.json();
      setProfile(data.profile);
      setEditing(false);
      alert("Profile updated successfully!");
    } catch (err) {
      alert("Update failed: " + err.message);
    }
  };

  if (proxyLoading || loading) return <div>Loading...</div>;
  if (error) return <div style={{ color: "red" }}>Error: {error}</div>;
  if (!profile) return null;

  return (
    <div>
      <div style={{ marginBottom: "20px" }}>
        <Link href="/driver" style={{ marginRight: "10px" }}>← Back to Dashboard</Link>
      </div>
      <h2>Driver Profile</h2>
      
      <div style={{
        padding: "24px",
        border: "1px solid #ddd",
        borderRadius: "8px",
        backgroundColor: "#f9f9f9",
        maxWidth: "600px"
      }}>
        <div style={{ marginBottom: "16px" }}>
          <strong>Name:</strong> {profile.name}
        </div>
        <div style={{ marginBottom: "16px" }}>
          <strong>Email:</strong> {profile.email}
        </div>
        <div style={{ marginBottom: "16px" }}>
          <strong>Phone:</strong> {profile.phone}
        </div>
        <div style={{ marginBottom: "16px" }}>
          <strong>Vehicle:</strong> {profile.vehicle}
        </div>
        <div style={{ marginBottom: "16px" }}>
          <strong>License Number:</strong> {profile.licenseNumber}
        </div>
        <div style={{ marginBottom: "16px" }}>
          <strong>Rating:</strong> ⭐ {profile.rating}
        </div>
        <div style={{ marginBottom: "16px" }}>
          <strong>Total Trips:</strong> {profile.totalTrips}
        </div>
        <div style={{ marginBottom: "16px" }}>
          <strong>Joined:</strong> {profile.joinedDate}
        </div>
        
        <button
          onClick={handleUpdate}
          style={{
            padding: "10px 20px",
            backgroundColor: "#007bff",
            color: "white",
            border: "none",
            borderRadius: "4px",
            cursor: "pointer"
          }}
        >
          Update Profile
        </button>
      </div>

      {proxyState ? (
        <div style={{ marginTop: "20px", padding: "10px", backgroundColor: "#e7f3ff", borderRadius: "4px" }}>
          <strong>Proxy Mode:</strong> Viewing as {proxyState.proxyUser.email}
        </div>
      ) : (
        <div style={{ marginTop: "20px", padding: "10px", backgroundColor: "#d4edda", borderRadius: "4px" }}>
          <strong>Direct Login:</strong> You are viewing your own profile.
        </div>
      )}
    </div>
  );
}

