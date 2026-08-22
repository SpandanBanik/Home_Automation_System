import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const ONLINE_THRESHOLD_MS = 25_000; // matches ~15s heartbeat interval + margin

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const role = (session.user as any).role as "admin" | "user";
  const roomId = (session.user as any).roomId as string | null;

  // Admin sees both rooms; user sees only their own room.
  const roomFilter = role === "admin" ? undefined : { roomId: roomId ?? "__none__" };

  const devices = await prisma.device.findMany({
    where: roomFilter,
    orderBy: [{ roomId: "asc" }, { channelId: "asc" }],
  });

  const roomStatuses = await prisma.roomStatus.findMany({
    where: role === "admin" ? undefined : { roomId: roomId ?? "__none__" },
  });

  const now = Date.now();
  const online: Record<string, boolean> = {};
  for (const rs of roomStatuses) {
    online[rs.roomId] = now - new Date(rs.lastSeen).getTime() < ONLINE_THRESHOLD_MS;
  }

  return NextResponse.json({
    devices: devices.map((d) => ({
      id: d.id,
      roomId: d.roomId,
      channelId: d.channelId,
      label: d.label,
      currentState: d.currentState,
    })),
    online,
  });
}
