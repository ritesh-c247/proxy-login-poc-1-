// Helper function to get headers with auth and proxy token
export function getApiHeaders() {
  const token = localStorage.getItem("token");
  
  const headers = {
    "Authorization": `Bearer ${token}`
  };
  
  // CRITICAL: Only add proxy token if THIS tab is in proxy mode
  // Check sessionStorage to determine if this tab is the proxy tab
  // sessionStorage is tab-specific, so only the proxy tab will have this
  const sessionIdInSessionStorage = sessionStorage.getItem("proxy_session_id");
  const isThisTabInProxyMode = !!sessionIdInSessionStorage;
  
  if (isThisTabInProxyMode) {
    const proxyToken = localStorage.getItem("proxy_token");
    if (proxyToken) {
      headers["x-proxy-token"] = proxyToken;
      // Debug logging
      console.log("[API Headers] Proxy token included (proxy tab):", proxyToken.substring(0, 8) + "...");
    }
  } else {
    // This is a direct login tab - don't send proxy token even if it exists in localStorage
    console.log("[API Headers] Direct login tab - no proxy token");
  }
  
  return headers;
}

// Helper function for JSON requests
export function getJsonApiHeaders() {
  return {
    ...getApiHeaders(),
    "Content-Type": "application/json"
  };
}

