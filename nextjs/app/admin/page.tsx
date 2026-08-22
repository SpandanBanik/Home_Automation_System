"use client";

import { useSession, signOut } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useStatus } from "@/lib/useStatus";
import { RoomCard } from "@/components/RoomCard";
import { AnalyticsPanel } from "@/components/AnalyticsPanel";

export default function AdminPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const statusData = useStatus();

  useEffect(() => {
    if (status === "unauthenticated") router.push("/login");
    if (status === "authenticated" && (session?.user as any).role !== "admin") {
      router.push("/dashboard");
    }
  }, [status, session, router]);

  if (status !== "authenticated" || !statusData || (session!.user as any).role !== "admin") {
    return <p style={{ padding: 40 }}>Loading...</p>;
  }

  const rooms = ["roomA", "roomB"];

  return (
    <div style={{ padding: 40 }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 30 }}>
        <h1 style={{ fontSize: 22 }}>Admin — All Rooms</h1>
        <button onClick={() => signOut({ callbackUrl: "/login" })} style={{ cursor: "pointer" }}>
          Log out
        </button>
      </div>

      <div style={{ display: "flex", gap: 24, flexWrap: "wrap" }}>
        {rooms.map((roomId) => (
          <RoomCard
            key={roomId}
            roomId={roomId}
            roomLabel={roomId}
            devices={statusData.devices.filter((d) => d.roomId === roomId)}
            online={statusData.online[roomId] ?? false}
          />
        ))}
      </div>

      <AnalyticsPanel />
    </div>
  );
}