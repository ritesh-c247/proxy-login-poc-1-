"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useProxy } from "../contexts/ProxyContext";
import { getApiHeaders } from "../utils/api";
import { createProxyChannel } from "../utils/broadcast";

function buildMenu({ role, isAdmin }) {
  // Same routes for everyone; items visible based on role/permissions.
  // Requirement: if logged-in user is admin, show ALL sidebar items always (even in proxy tab).
  const base = [
    { href: "/dashboard", label: "Dashboard", roles: ["admin", "driver", "agent"] },
    { href: "/organization", label: "Organization", roles: ["admin", "driver", "agent"] },
    { href: "/profile", label: "Profile", roles: ["admin", "driver", "agent"] }
  ];

  const adminOnly = [
    { href: "/drivers", label: "Drivers", roles: ["admin"] },
    // Users should be visible for admin AND driver (shared route)
    { href: "/users", label: "Users", roles: ["admin", "driver", "agent"] },
    { href: "/policy", label: "Policy", roles: ["admin"] }
  ];

  const driverOnly = [
    { href: "/documents", label: "Documents", roles: ["driver"] },
    { href: "/trips", label: "Trips", roles: ["driver"] },
    { href: "/settings", label: "Settings", roles: ["driver"] },
    { href: "/earnings", label: "Earnings", roles: ["driver"] }
  ];

  const all = [...base, ...adminOnly, ...driverOnly];
  if (isAdmin) return all;
  return all.filter((i) => i.roles.includes(role));
}

export default function ShellLayout({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { proxyState } = useProxy();
  const [me, setMe] = useState(null);
  const [loading, setLoading] = useState(true);

  // PostMessage handshake:
  // - New tab loads with ?tabId=...
  // - New tab asks opener for proxy context
  // - Opener responds only if it created the tabId mapping (stored in opener sessionStorage)
  useEffect(() => {
    const tabId = searchParams?.get("tabId");
    if (!tabId) return;
    if (!window.opener) return;

    const origin = window.location.origin;

    const onMessage = (event) => {
      if (event.origin !== origin) return;
      const msg = event.data;
      if (!msg || msg.type !== "PROXY_CONTEXT_RESPONSE") return;
      if (msg.tabId !== tabId) return;

      const ctx = msg.context;
      if (ctx?.proxy_session_id) {
        sessionStorage.setItem("proxy_session_id", ctx.proxy_session_id);
        localStorage.setItem("proxy_session_id", ctx.proxy_session_id);
      }
      if (ctx?.proxy_token) {
        localStorage.setItem("proxy_token", ctx.proxy_token);
      }
      if (ctx?.expires_at) {
        localStorage.setItem("proxy_expires_at", ctx.expires_at);
      }

      // Clean URL (remove tabId) so routes stay clean
      const url = new URL(window.location.href);
      url.searchParams.delete("tabId");
      window.history.replaceState({}, "", url.toString());

      window.removeEventListener("message", onMessage);
    };

    window.addEventListener("message", onMessage);

    // Request context from opener
    window.opener.postMessage({ type: "PROXY_CONTEXT_REQUEST", tabId }, origin);

    // Timeout: if no response, just clean URL after 1.5s
    const t = window.setTimeout(() => {
      const url = new URL(window.location.href);
      url.searchParams.delete("tabId");
      window.history.replaceState({}, "", url.toString());
      window.removeEventListener("message", onMessage);
    }, 1500);

    return () => {
      window.clearTimeout(t);
      window.removeEventListener("message", onMessage);
    };
  }, [searchParams]);

  // Opener-side responder: reply with proxy context if available for tabId.
  useEffect(() => {
    const origin = window.location.origin;

    const handler = (event) => {
      if (event.origin !== origin) return;
      const msg = event.data;
      if (!msg || msg.type !== "PROXY_CONTEXT_REQUEST") return;

      const { tabId } = msg;
      if (!tabId) return;

      // Only respond if this tab is a proxy tab (has proxy session id)
      const proxySessionId = sessionStorage.getItem("proxy_session_id");
      const proxyToken = localStorage.getItem("proxy_token");
      const expiresAt = localStorage.getItem("proxy_expires_at") || null;

      // Contexts mapping exists only in the opener that called openWithProxy()
      let contexts = {};
      try {
        contexts = JSON.parse(sessionStorage.getItem("proxy_tab_contexts") || "{}");
      } catch {
        contexts = {};
      }

      const saved = contexts[tabId];
      if (!saved) return;

      // If opener is no longer in proxy mode, do not share context
      if (!proxySessionId || !proxyToken) return;

      event.source?.postMessage(
        {
          type: "PROXY_CONTEXT_RESPONSE",
          tabId,
          context: {
            proxy_session_id: saved.proxy_session_id || proxySessionId,
            proxy_token: saved.proxy_token || proxyToken,
            expires_at: saved.expires_at || expiresAt
          }
        },
        origin
      );

      // One-time use: remove mapping
      try {
        delete contexts[tabId];
        sessionStorage.setItem("proxy_tab_contexts", JSON.stringify(contexts));
      } catch {}
    };

    window.addEventListener("message", handler);
    return () => window.removeEventListener("message", handler);
  }, []);

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("proxy_token");
    localStorage.removeItem("proxy_session_id");
    localStorage.removeItem("proxy_expires_at");
    sessionStorage.removeItem("proxy_session_id");
    router.push("/login");

    // Broadcast logout to all tabs
    const bc = createProxyChannel();
    bc?.postMessage({ type: "LOGOUT" });
    bc?.close();
  };

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      router.push("/login");
      return;
    }

    fetch("http://localhost:4001/api/me", { headers: getApiHeaders() })
      .then((r) => {
        if (r.status === 401) {
          router.push("/login");
          return null;
        }
        return r.json();
      })
      .then((data) => {
        if (!data) return;
        setMe(data);
      })
      .finally(() => setLoading(false));
  }, [router, proxyState]);

  // effective role: in proxy tab, /api/me returns user=proxyUser (driver), but also returns admin=adminUser
  const effectiveRole = me?.user?.role || "driver";
  const isAdmin = me?.admin?.role === "admin" || me?.user?.role === "admin";
  const menu = useMemo(() => buildMenu({ role: effectiveRole, isAdmin }), [effectiveRole, isAdmin]);

  if (loading) return <div style={{ padding: 20 }}>Loading...</div>;

  return (
    <div style={{ display: "flex", minHeight: "calc(100vh - 0px)" }}>
      <aside
        style={{
          width: 240,
          borderRight: "1px solid #eee",
          padding: 16,
          position: "sticky",
          top: 0,
          height: "100vh",
          background: "#fafafa"
        }}
      >
        <div style={{ fontWeight: 700, marginBottom: 12 }}>App</div>
        <div style={{ fontSize: 12, color: "#666", marginBottom: 16 }}>
          Role: <strong>{effectiveRole}</strong>
          {me?.isProxy ? " (proxy)" : ""}
        </div>
        <nav style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {menu.map((item) => {
            // Keep parent item active for nested routes like /users/123
            const active = pathname === item.href || pathname.startsWith(item.href + "/");
            return (
              <Link
                key={item.href}
                href={item.href}
                style={{
                  padding: "10px 12px",
                  borderRadius: 8,
                  textDecoration: "none",
                  color: active ? "white" : "#222",
                  background: active ? "#007bff" : "transparent"
                }}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </aside>

      <main style={{ flex: 1 }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            padding: "14px 20px",
            borderBottom: "1px solid #eee",
            background: "white",
            position: "sticky",
            top: 0,
            zIndex: 10
          }}
        >
          <div style={{ fontWeight: 600 }}>
            {pathname}
          </div>
          <button
            onClick={logout}
            style={{
              padding: "8px 14px",
              backgroundColor: "#dc3545",
              color: "white",
              border: "none",
              borderRadius: "6px",
              cursor: "pointer",
              fontSize: "14px",
              fontWeight: 600
            }}
          >
            Logout
          </button>
        </div>

        <div style={{ padding: 20 }}>{children}</div>
      </main>
    </div>
  );
}


