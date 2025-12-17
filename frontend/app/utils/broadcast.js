"use client";

export const PROXY_CHANNEL_NAME = "proxy-events";

export function createProxyChannel() {
  if (typeof BroadcastChannel === "undefined") return null;
  return new BroadcastChannel(PROXY_CHANNEL_NAME);
}


