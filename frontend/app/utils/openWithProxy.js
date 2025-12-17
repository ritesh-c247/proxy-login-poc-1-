"use client";

function safeRandomId() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) return crypto.randomUUID();
  return String(Date.now()) + "-" + Math.random().toString(16).slice(2);
}

const STORAGE_KEY = "proxy_tab_contexts";

function readContexts() {
  try {
    return JSON.parse(sessionStorage.getItem(STORAGE_KEY) || "{}");
  } catch {
    return {};
  }
}

function writeContexts(obj) {
  sessionStorage.setItem(STORAGE_KEY, JSON.stringify(obj));
}

/**
 * Open a URL in a new tab. If current tab is in proxy mode, securely pass proxy context
 * to the new tab via postMessage handshake (no proxy info in URL).
 */
export function openWithProxy(url) {
  const isProxyTab = !!sessionStorage.getItem("proxy_session_id");
  const proxySessionId = sessionStorage.getItem("proxy_session_id");
  const proxyToken = localStorage.getItem("proxy_token");
  const expiresAt = localStorage.getItem("proxy_expires_at") || null;

  const tabId = safeRandomId();
  const u = new URL(url, window.location.origin);
  u.searchParams.set("tabId", tabId);

  if (isProxyTab && proxySessionId && proxyToken) {
    const contexts = readContexts();
    contexts[tabId] = {
      proxy_session_id: proxySessionId,
      proxy_token: proxyToken,
      expires_at: expiresAt,
      created_at: Date.now()
    };
    writeContexts(contexts);

    // Cleanup after 2 minutes to avoid buildup
    window.setTimeout(() => {
      const c = readContexts();
      delete c[tabId];
      writeContexts(c);
    }, 2 * 60 * 1000);
  }

  // IMPORTANT: don't use `noopener` / `noreferrer` here because it breaks `window.opener`,
  // which we need for the postMessage handshake.
  window.open(u.toString(), "_blank");
}


