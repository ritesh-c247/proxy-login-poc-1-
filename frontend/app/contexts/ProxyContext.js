"use client";
import { createContext, useContext, useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { createProxyChannel } from "../utils/broadcast";

const ProxyContext = createContext(null);

export function ProxyProvider({ children }) {
  const [proxyState, setProxyState] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();

  // BroadcastChannel listener: sync proxy end/expire across all tabs
  useEffect(() => {
    const bc = createProxyChannel();
    if (!bc) return;

    const onMessage = (event) => {
      const msg = event.data;
      if (!msg || !msg.type) return;

      if (msg.type === "PROXY_CLEARED") {
        // Clear proxy mode in THIS tab
        sessionStorage.removeItem("proxy_session_id");
        setProxyState(null);
      }

      if (msg.type === "LOGOUT") {
        localStorage.removeItem("token");
        localStorage.removeItem("proxy_token");
        localStorage.removeItem("proxy_session_id");
        localStorage.removeItem("proxy_expires_at");
        sessionStorage.removeItem("proxy_session_id");
        setProxyState(null);
        router.push("/login");
      }
    };

    bc.addEventListener("message", onMessage);
    return () => {
      bc.removeEventListener("message", onMessage);
      bc.close();
    };
  }, [router]);

  // Handle proxy expiration - only clear THIS tab's proxy state
  const handleProxyExpiration = useCallback(() => {
    const currentRoute = window.location.pathname;
    // Only clear sessionStorage (this tab's proxy state)
    // Don't clear localStorage - other tabs might still be using proxy
    sessionStorage.removeItem("proxy_session_id");
    setProxyState(null);

    // Only redirect if we're in a driver route (proxy tab scenario)
    // Don't redirect admin tabs or direct driver login tabs
    if (currentRoute.startsWith("/driver") && currentRoute !== "/driver") {
      router.push("/admin");
    }
  }, [router]);

  // Check proxy status on mount and when token changes
  const checkProxyStatus = useCallback(async () => {
    const token = localStorage.getItem("token");
    const proxyToken = localStorage.getItem("proxy_token");
    const sessionIdInSessionStorage = sessionStorage.getItem("proxy_session_id");
    const sessionIdInLocalStorage = localStorage.getItem("proxy_session_id");

    // CRITICAL: Only activate proxy mode if this tab has the session ID in sessionStorage
    // This prevents other tabs (admin or direct driver login) from activating proxy mode
    // sessionStorage is tab-specific, localStorage is shared across tabs
    
    // If no token at all, clear state and return
    if (!token) {
      setProxyState(null);
      setIsLoading(false);
      return;
    }

    // If this tab doesn't have proxy_session_id in sessionStorage, it's NOT a proxy tab
    // This could be:
    // 1. Admin tab (admin token, no proxy session)
    // 2. Direct driver login tab (driver token, no proxy session)
    // In both cases, we should NOT activate proxy mode
    if (!sessionIdInSessionStorage) {
      setProxyState(null);
      setIsLoading(false);
      return;
    }

    // If we have sessionId in sessionStorage but no proxyToken, something is wrong
    if (!proxyToken) {
      // Clear the sessionId from sessionStorage since proxy token is missing
      sessionStorage.removeItem("proxy_session_id");
      setProxyState(null);
      setIsLoading(false);
      return;
    }

    // Double-check: session ID in sessionStorage must match the one in localStorage
    // This ensures only the tab that initiated the proxy session has proxy mode active
    if (sessionIdInLocalStorage && sessionIdInSessionStorage !== sessionIdInLocalStorage) {
      setProxyState(null);
      setIsLoading(false);
      return;
    }

    // At this point, we know:
    // 1. We have a token
    // 2. This tab has proxy_session_id in sessionStorage (it's the proxy tab)
    // 3. We have a proxyToken
    // So we should check the proxy status

    // IMPORTANT (multi-tab consistency):
    // Pre-fill expiry from shared storage so all proxy tabs show the same countdown immediately,
    // even before the first /status poll completes.
    const sharedExpiresIso = localStorage.getItem("proxy_expires_at");
    if (sharedExpiresIso) {
      const sharedMs = Date.parse(sharedExpiresIso);
      if (!Number.isNaN(sharedMs)) {
        setProxyState((prev) => ({
          proxyToken,
          sessionId: sessionIdInSessionStorage,
          proxyUser: prev?.proxyUser || { email: "Loading...", role: "driver" },
          admin: null,
          expiresAt: sharedMs,
          expiresAtIso: sharedExpiresIso,
          createdAt: null,
          reason: null
        }));
      }
    }
    
    try {
      const res = await fetch("http://localhost:4001/api/proxy-login/status", {
        headers: {
          "Authorization": `Bearer ${token}`,
          "x-proxy-token": proxyToken
        }
      });

      const data = await res.json();

      if (res.status === 401 || !data.is_proxy_active) {
        // Proxy expired or invalid - clear this tab's proxy state only
        sessionStorage.removeItem("proxy_session_id");
        setProxyState(null);
        setIsLoading(false);

        // Also clear shared proxy data and broadcast to other tabs (session truly ended)
        localStorage.removeItem("proxy_token");
        localStorage.removeItem("proxy_session_id");
        localStorage.removeItem("proxy_expires_at");
        const bc = createProxyChannel();
        bc?.postMessage({ type: "PROXY_CLEARED" });
        bc?.close();
        return;
      }

      if (data.is_proxy_active) {
        const expiresAtMs = data.expires_at ? Date.parse(data.expires_at) : null;
        if (data.expires_at) {
          // Keep shared copy so other tabs (opened from proxy) display same expiry immediately
          localStorage.setItem("proxy_expires_at", data.expires_at);
        }
        setProxyState({
          proxyToken,
          sessionId: sessionIdInSessionStorage,
          proxyUser: data.proxy_user,
          admin: null,
          expiresAt: expiresAtMs,
          expiresAtIso: data.expires_at,
          createdAt: null,
          reason: null
        });
      } else {
        setProxyState(null);
      }
    } catch (error) {
      console.error("Error checking proxy status:", error);
      // On error, only clear this tab's state, don't clear localStorage (other tabs might need it)
      sessionStorage.removeItem("proxy_session_id");
      setProxyState(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Exit proxy - only affects THIS tab
  const exitProxy = useCallback(async () => {
    const proxyToken = localStorage.getItem("proxy_token");
    const token = localStorage.getItem("token");
    const sessionIdInSessionStorage = sessionStorage.getItem("proxy_session_id");

    // Only allow exit if this tab is actually in proxy mode
    if (!sessionIdInSessionStorage) {
      console.log("Not in proxy mode in this tab");
      return;
    }

    if (!proxyToken || !token) {
      // Clear this tab's proxy state
      sessionStorage.removeItem("proxy_session_id");
      setProxyState(null);
      return;
    }

    try {
      const res = await fetch("http://localhost:4001/api/proxy-login/exit", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${token}`,
          "x-proxy-token": proxyToken,
          "Content-Type": "application/json"
        }
      });

      if (res.ok) {
        // Clear proxy data from localStorage (affects all tabs)
        // But also clear sessionStorage for this tab
        localStorage.removeItem("proxy_token");
        localStorage.removeItem("proxy_session_id");
        localStorage.removeItem("proxy_expires_at");
        sessionStorage.removeItem("proxy_session_id");
        setProxyState(null);

        // Route safety: redirect to admin if current route is not accessible
        router.push("/admin");

        // Broadcast to all tabs to clear proxy mode immediately
        const bc = createProxyChannel();
        bc?.postMessage({ type: "PROXY_CLEARED" });
        bc?.close();
      } else {
        // If exit fails, still clear this tab's state
        sessionStorage.removeItem("proxy_session_id");
        setProxyState(null);
      }
    } catch (error) {
      console.error("Error exiting proxy:", error);
      // Clear this tab's state on error
      sessionStorage.removeItem("proxy_session_id");
      setProxyState(null);
    }
  }, [router]);

  // Initialize proxy state
  useEffect(() => {
    checkProxyStatus();

    // Check proxy status periodically (every 30 seconds)
    const interval = setInterval(checkProxyStatus, 30000);

    return () => clearInterval(interval);
  }, [checkProxyStatus]);

  // Intercept fetch requests to add proxy token
  useEffect(() => {
    if (!proxyState) return;

    const originalFetch = window.fetch;
    window.fetch = async (...args) => {
      const [url, options = {}] = args;
      
      // Only add proxy token to API requests
      if (typeof url === "string" && url.startsWith("http://localhost:4001")) {
        const adminToken = localStorage.getItem("token");
        
        // Create a new options object to avoid mutating the original
        const newOptions = {
          ...options,
          headers: {
            ...(options.headers || {}),
            "Authorization": `Bearer ${adminToken}`,
            "x-proxy-token": proxyState.proxyToken
          }
        };
        
        const response = await originalFetch(url, newOptions);

        // Handle proxy expiration (401 with specific error code)
        if (response.status === 401) {
          try {
            const data = await response.clone().json();
            if (data.code === "PROXY_EXPIRED" || data.code === "PROXY_INVALID") {
              handleProxyExpiration();
            }
          } catch (e) {
            // If response is not JSON, still check if it might be proxy related
            // For now, we'll let the normal auth flow handle it
          }
        }

        return response;
      }

      // For non-API requests, just pass through
      return originalFetch(url, options);
    };

    return () => {
      window.fetch = originalFetch;
    };
  }, [proxyState, handleProxyExpiration]);

  return (
    <ProxyContext.Provider
      value={{
        proxyState,
        isLoading,
        exitProxy,
        checkProxyStatus
      }}
    >
      {children}
    </ProxyContext.Provider>
  );
}

export function useProxy() {
  const context = useContext(ProxyContext);
  if (!context) {
    throw new Error("useProxy must be used within ProxyProvider");
  }
  return context;
}

