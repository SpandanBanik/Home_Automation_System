"use client";

import { useSession, signOut } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useStatus } from "@/lib/useStatus";
import { RoomCard } from "@/components/RoomCard";
import { AnalyticsPanel } from "@/components/AnalyticsPanel";

export default function DashboardPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const statusData = useStatus();

  useEffect(() => {
    if (status === "unauthenticated") router.push("/login");
    if (status === "authenticated" && (session?.user as any).role === "admin") {
      router.push("/admin");
    }
  }, [status, session, router]);

  if (status !== "authenticated" || !statusData) {
    return <p style={{ padding: 40 }}>Loading...</p>;
  }

  const roomId = (session!.user as any).roomId as string;
  const roomDevices = statusData.devices.filter((d) => d.roomId === roomId);
  const online = statusData.online[roomId] ?? false;

  async function handleToggle(deviceId: number, next: "ON" | "OFF") {
    await fetch("/api/toggle", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ deviceId, state: next }),
    });
  }

  return (
    <div style={{ padding: 40 }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 30 }}>
        <h1 style={{ fontSize: 22 }}>My Room</h1>
        <button onClick={() => signOut({ callbackUrl: "/login" })} style={{ cursor: "pointer" }}>
          Log out
        </button>
      </div>

      <RoomCard
        roomId={roomId}
        roomLabel={roomId}
        devices={roomDevices}
        online={online}
        onToggle={handleToggle}
      />

      <AnalyticsPanel />
    </div>
  );
}