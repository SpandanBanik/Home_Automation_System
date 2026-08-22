import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { mqttClient } from "@/lib/mqtt";

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const role = (session.user as any).role as "admin" | "user";
  const sessionRoomId = (session.user as any).roomId as string | null;

  const { deviceId, state } = await req.json();
  if (!deviceId || (state !== "ON" && state !== "OFF")) {
    return NextResponse.json({ error: "bad request" }, { status: 400 });
  }

  const device = await prisma.device.findUnique({ where: { id: deviceId } });
  if (!device) {
    return NextResponse.json({ error: "device not found" }, { status: 404 });
  }

  // A regular user can only toggle devices in their own room.
  if (role !== "admin" && device.roomId !== sessionRoomId) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  const topic = `home/${device.roomId}/${device.channelId}/set`;
  mqttClient.publish(topic, state);

  // Note: we don't update current_state here — the ESP32 will publish its
  // own /status after applying the change, and Node-RED writes that to the
  // DB. This keeps the ESP32 as the single source of truth, matching the
  // offline-first design.

  return NextResponse.json({ ok: true, topic, state });
}
