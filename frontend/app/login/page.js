
"use client";
import { useRouter } from "next/navigation";

export default function Login() {
  const router = useRouter();

  const login = async (email) => {
    try {
      const res = await fetch("http://localhost:4001/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email })
      });
      
      if (!res.ok) {
        const error = await res.json();
        alert(`Login failed: ${error.error}`);
        return;
      }
      
      const data = await res.json();
      localStorage.setItem("token", data.token);
      
      // Clear any proxy tokens (for direct login)
      localStorage.removeItem("proxy_token");
      sessionStorage.removeItem("proxy_session_id");
      
      // Redirect based on role
      if (data.user.role === "admin") {
        router.push("/dashboard");
      } else if (data.user.role === "driver") {
        router.push("/dashboard");
      } else {
        router.push("/");
      }
    } catch (error) {
      console.error("Login error:", error);
      alert("Login failed: " + error.message);
    }
  };

  return (
    <div>
      <h2>Login</h2>
      <div style={{ display: "flex", flexDirection: "column", gap: "12px", maxWidth: "300px" }}>
        <div>
          <h3>Admin Login</h3>
          <button 
            onClick={() => login("admin@test.com")}
            style={{
              padding: "10px 20px",
              backgroundColor: "#007bff",
              color: "white",
              border: "none",
              borderRadius: "4px",
              cursor: "pointer",
              width: "100%"
            }}
          >
            Login as Admin
          </button>
        </div>
        
        <div style={{ marginTop: "20px" }}>
          <h3>Driver Login (Direct)</h3>
          <p style={{ fontSize: "14px", color: "#666", marginBottom: "8px" }}>
            Test direct driver access to their routes
          </p>
          <button 
            onClick={() => login("driver1@test.com")}
            style={{
              padding: "10px 20px",
              backgroundColor: "#28a745",
              color: "white",
              border: "none",
              borderRadius: "4px",
              cursor: "pointer",
              width: "100%",
              marginBottom: "8px"
            }}
          >
            Login as Driver 1
          </button>
          <button 
            onClick={() => login("driver2@test.com")}
            style={{
              padding: "10px 20px",
              backgroundColor: "#28a745",
              color: "white",
              border: "none",
              borderRadius: "4px",
              cursor: "pointer",
              width: "100%"
            }}
          >
            Login as Driver 2
          </button>
        </div>
      </div>
    </div>
  );
}
