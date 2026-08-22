"use client";

import { DeviceStatus } from "@/lib/useStatus";

interface Props {
  roomId: string;
  roomLabel: string;
  devices: DeviceStatus[];
  online: boolean;
  onToggle?: (deviceId: number, next: "ON" | "OFF") => void;
}

export function RoomCard({ roomId, roomLabel, devices, online, onToggle }: Props) {
  return (
    <div style={styles.card}>
      <div style={styles.header}>
        <h2 style={styles.title}>{roomLabel}</h2>
        <div style={styles.statusPill}>
          <span
            style={{
              ...styles.dot,
              backgroundColor: online ? "#22c55e" : "#ef4444",
            }}
          />
          {online ? "Online" : "Offline"}
        </div>
      </div>

      <div style={styles.channelList}>
        {devices.map((d) => (
          <div key={d.id} style={styles.channelRow}>
            <span style={styles.channelLabel}>{d.label}</span>
            {onToggle ? (
              <button
                onClick={() => onToggle(d.id, d.currentState === "ON" ? "OFF" : "ON")}
                style={{
                  ...styles.toggleBtn,
                  backgroundColor: d.currentState === "ON" ? "#22c55e" : "#e5e7eb",
                  color: d.currentState === "ON" ? "#fff" : "#374151",
                }}
              >
                {d.currentState}
              </button>
            ) : (
              <span
                style={{
                  ...styles.toggleBtn,
                  backgroundColor: d.currentState === "ON" ? "#22c55e" : "#e5e7eb",
                  color: d.currentState === "ON" ? "#fff" : "#374151",
                  cursor: "default",
                  display: "inline-block",
                  textAlign: "center",
                }}
              >
                {d.currentState}
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  card: {
    border: "1px solid #e5e7eb",
    borderRadius: 12,
    padding: 20,
    minWidth: 280,
    background: "#fff",
  },
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  title: { margin: 0, fontSize: 18 },
  statusPill: {
    display: "flex",
    alignItems: "center",
    gap: 6,
    fontSize: 13,
    color: "#374151",
  },
  dot: { width: 10, height: 10, borderRadius: "50%", display: "inline-block" },
  channelList: { display: "flex", flexDirection: "column", gap: 10 },
  channelRow: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
  },
  channelLabel: { fontSize: 15 },
  toggleBtn: {
    border: "none",
    borderRadius: 8,
    padding: "6px 16px",
    fontSize: 13,
    fontWeight: 600,
    cursor: "pointer",
    minWidth: 56,
  },
};