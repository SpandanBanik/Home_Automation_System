"use client";

import { useEffect, useState } from "react";

interface RecentEvent {
  id: number;
  deviceId: number;
  roomId: string;
  channelId: string;
  label: string;
  state: "ON" | "OFF";
  timestamp: string;
}

interface AnalyticsResponse {
  recent: RecentEvent[];
  totals: Record<number, number>; // deviceId -> ms
}

const POLL_MS = 10000; // analytics doesn't need to be as fast as status

function formatDuration(ms: number): string {
  const totalMinutes = Math.floor(ms / 60000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
}

function formatTimestamp(ts: string): string {
  return new Date(ts).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

export function AnalyticsPanel() {
  const [data, setData] = useState<AnalyticsResponse | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function poll() {
      try {
        const res = await fetch("/api/analytics");
        if (!res.ok) return;
        const json = await res.json();
        if (!cancelled) setData(json);
      } catch {
        // next poll retries
      }
    }

    poll();
    const interval = setInterval(poll, POLL_MS);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, []);

  if (!data) return <p style={{ marginTop: 30 }}>Loading analytics...</p>;

  // unique devices seen in recent activity, for the totals row
  const deviceMap = new Map<number, { label: string; roomId: string; channelId: string }>();
  for (const r of data.recent) {
    if (!deviceMap.has(r.deviceId)) {
      deviceMap.set(r.deviceId, { label: r.label, roomId: r.roomId, channelId: r.channelId });
    }
  }

  return (
    <div style={{ marginTop: 40 }}>
      <h2 style={{ fontSize: 18, marginBottom: 16 }}>Device analytics</h2>
      <div style={{ display: "flex", gap: 16, flexWrap: "wrap", marginBottom: 30 }}>
        {Object.entries(data.totals).map(([deviceId, ms]) => {
          const info = deviceMap.get(Number(deviceId));
          return (
            <div key={deviceId} style={styles.totalCard}>
              <div style={{ fontWeight: 600 }}>{info?.label ?? `Device ${deviceId}`}</div>
              <div style={{ fontSize: 13, color: "#6b7280" }}>
                {info ? `${info.roomId} · ${info.channelId}` : ""}
              </div>
              <div style={{ fontSize: 22, marginTop: 8 }}>{formatDuration(ms)}</div>
              <div style={{ fontSize: 12, color: "#6b7280" }}>total ON time</div>
            </div>
          );
        })}
      </div>

      <h2 style={{ fontSize: 18, marginBottom: 16 }}>Recent activity</h2>
      <div style={styles.activityList}>
        {data.recent.map((r) => (
          <div key={r.id} style={styles.activityRow}>
            <span>
              <strong>{r.label}</strong> {r.roomId} · {r.channelId}
            </span>
            <span style={{ color: "#6b7280" }}>{formatTimestamp(r.timestamp)}</span>
            <span style={{ color: r.state === "ON" ? "#16a34a" : "#dc2626", fontWeight: 600 }}>
              {r.state}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  totalCard: {
    border: "1px solid #e5e7eb",
    borderRadius: 12,
    padding: 16,
    minWidth: 180,
  },
  activityList: {
    border: "1px solid #e5e7eb",
    borderRadius: 12,
    overflow: "hidden",
  },
  activityRow: {
    display: "flex",
    justifyContent: "space-between",
    padding: "10px 16px",
    borderBottom: "1px solid #f0f0f0",
    fontSize: 14,
  },
};