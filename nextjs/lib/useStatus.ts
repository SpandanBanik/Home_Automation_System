"use client";

import { useEffect, useState } from "react";

export interface DeviceStatus {
  id: number;
  roomId: string;
  channelId: string;
  label: string;
  currentState: "ON" | "OFF";
}

export interface StatusResponse {
  devices: DeviceStatus[];
  online: Record<string, boolean>;
}

const POLL_MS = 3000;

export function useStatus() {
  const [data, setData] = useState<StatusResponse | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function poll() {
      try {
        const res = await fetch("/api/status");
        if (!res.ok) return;
        const json = await res.json();
        if (!cancelled) setData(json);
      } catch {
        // network hiccup — next poll will retry, no need to surface an error UI
      }
    }

    poll();
    const interval = setInterval(poll, POLL_MS);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, []);

  return data;
}
