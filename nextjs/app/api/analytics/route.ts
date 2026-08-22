import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const role = (session.user as any).role as "admin" | "user";
  const roomId = (session.user as any).roomId as string | null;

  const deviceFilter = role === "admin" ? undefined : { roomId: roomId ?? "__none__" };

  const devices = await prisma.device.findMany({ where: deviceFilter });
  const deviceIds = devices.map((d) => d.id);

  // start of today, local server time
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  // Recent activity — last 20 events across visible devices (today only)
  const recent = await prisma.deviceLog.findMany({
    where: {
      deviceId: { in: deviceIds },
      timestamp: { gte: startOfToday },
    },
    orderBy: { timestamp: "desc" },
    take: 20,
    include: { device: true },
  });

  // Total ON time per device — today only
  const totals: Record<number, number> = {};
  for (const device of devices) {
    const logs = await prisma.deviceLog.findMany({
      where: {
        deviceId: device.id,
        timestamp: { gte: startOfToday },
      },
      orderBy: { timestamp: "asc" },
    });

    let totalMs = 0;
    let onSince: Date | null = null;

    for (const log of logs) {
      if (log.state === "ON") {
        onSince = log.timestamp;
      } else if (log.state === "OFF" && onSince) {
        totalMs += log.timestamp.getTime() - onSince.getTime();
        onSince = null;
      }
    }
    // still ON right now — count up to this moment
    if (onSince) {
      totalMs += Date.now() - onSince.getTime();
    }

    totals[device.id] = totalMs;
  }

  return NextResponse.json({
    recent: recent.map((r) => ({
      id: r.id,
      deviceId: r.deviceId,
      roomId: r.device.roomId,
      channelId: r.device.channelId,
      label: r.device.label,
      state: r.state,
      timestamp: r.timestamp,
    })),
    totals,
  });
}