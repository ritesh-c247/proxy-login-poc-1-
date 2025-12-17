"use client";
import { useProxy } from "../../contexts/ProxyContext";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { getApiHeaders, getJsonApiHeaders } from "../../utils/api";

export default function DriverDocuments() {
  const { proxyState, isLoading: proxyLoading } = useProxy();
  const router = useRouter();
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    // Check if user is logged in (either directly or via proxy)
    const token = localStorage.getItem("token");
    if (!token) {
      router.push("/login");
      return;
    }

    // IMPORTANT: Check if this tab is in proxy mode by checking sessionStorage
    const sessionIdInSessionStorage = sessionStorage.getItem("proxy_session_id");
    const isThisTabInProxyMode = !!sessionIdInSessionStorage;
    
    // Fetch user info to check access
    const headers = {
      "Authorization": `Bearer ${token}`
    };
    
    // Only add proxy token if THIS tab is in proxy mode
    if (isThisTabInProxyMode) {
      const proxyToken = localStorage.getItem("proxy_token");
      if (proxyToken) {
        headers["x-proxy-token"] = proxyToken;
      }
    }
    
    fetch("http://localhost:4001/api/me", {
      headers
    })
      .then(res => res.json())
      .then(data => {
        // Allow access if: in proxy mode OR direct driver login
        if (!proxyState && data.user.role !== "driver") {
          router.push("/admin");
          return;
        }
        fetchDocuments();
      })
      .catch(err => {
        console.error("Error checking access:", err);
        router.push("/login");
      });
  }, [proxyState, proxyLoading, router]);

  const fetchDocuments = async () => {
    try {
      const headers = getApiHeaders();
      console.log("[Fetch Documents] Headers:", {
        hasAuth: !!headers.Authorization,
        hasProxyToken: !!headers["x-proxy-token"],
        proxyToken: headers["x-proxy-token"] ? headers["x-proxy-token"].substring(0, 8) + "..." : null
      });
      
      const res = await fetch("http://localhost:4001/api/driver/documents", {
        headers
      });
      
      console.log("[Fetch Documents] Response status:", res.status);
      
      if (res.status === 403) {
        const errorData = await res.json().catch(() => ({}));
        console.error("[Fetch Documents] 403 Error:", errorData);
        setError(`Access denied: ${errorData.error || "You must be in proxy mode to access this page."}`);
        return;
      }
      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        console.error("[Fetch Documents] Error:", errorData);
        throw new Error(errorData.error || "Failed to fetch documents");
      }
      const data = await res.json();
      console.log("[Fetch Documents] Success:", data);
      setDocuments(data.documents || []);
    } catch (err) {
      console.error("[Fetch Documents] Exception:", err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleUpload = async () => {
    const documentName = prompt("Enter document name:");
    if (!documentName) return;

    try {
      const res = await fetch("http://localhost:4001/api/driver/documents/upload", {
        method: "POST",
        headers: getJsonApiHeaders(),
        body: JSON.stringify({ documentName, documentType: "pdf" })
      });
      
      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error || "Upload failed");
      }
      const data = await res.json();
      setDocuments([...documents, data.document]);
      alert("Document uploaded successfully!");
    } catch (err) {
      alert("Upload failed: " + err.message);
    }
  };

  if (proxyLoading || loading) return <div>Loading...</div>;
  if (error) return <div style={{ color: "red" }}>Error: {error}</div>;

  return (
    <div>
      <div style={{ marginBottom: "20px" }}>
        <Link href="/driver" style={{ marginRight: "10px" }}>← Back to Dashboard</Link>
      </div>
      <h2>Driver Documents</h2>
      <button 
        onClick={handleUpload}
        style={{
          padding: "10px 20px",
          backgroundColor: "#007bff",
          color: "white",
          border: "none",
          borderRadius: "4px",
          cursor: "pointer",
          marginBottom: "20px"
        }}
      >
        Upload Document
      </button>
      <div style={{ display: "grid", gap: "16px" }}>
        {documents.map((doc) => (
          <div
            key={doc.id}
            style={{
              padding: "16px",
              border: "1px solid #ddd",
              borderRadius: "8px",
              backgroundColor: "#f9f9f9"
            }}
          >
            <h3>{doc.name}</h3>
            <p>
              Status: <strong style={{ 
                color: doc.status === "verified" ? "green" : "orange" 
              }}>
                {doc.status}
              </strong>
            </p>
            <p style={{ fontSize: "14px", color: "#666" }}>
              Uploaded: {doc.uploadedAt}
            </p>
          </div>
        ))}
      </div>
      {proxyState ? (
        <div style={{ marginTop: "20px", padding: "10px", backgroundColor: "#e7f3ff", borderRadius: "4px" }}>
          <strong>Proxy Mode:</strong> Viewing as {proxyState.proxyUser.email}
        </div>
      ) : (
        <div style={{ marginTop: "20px", padding: "10px", backgroundColor: "#d4edda", borderRadius: "4px" }}>
          <strong>Direct Login:</strong> You are accessing your own documents.
        </div>
      )}
    </div>
  );
}

