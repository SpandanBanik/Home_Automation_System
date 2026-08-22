// Run once before the exhibition: npx ts-node prisma/seed.ts
// Seeds the 4 fixed devices, 2 room_status rows, and prints bcrypt hashes
// for the 3 accounts you'll paste into nextjs/lib/users.ts.
//
// Nothing here is dynamic — you run this once, values stay fixed for demo day.

import * as dotenv from "dotenv";
import * as path from "path";

// seed.ts lives in prisma/, but .env lives in nextjs/ — point at it explicitly
// so DATABASE_URL is available whether you run this from the repo root or nextjs/.
dotenv.config({ path: path.resolve(__dirname, "../nextjs/.env") });


import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  // ---------- devices (2 rooms x 2 channels = 4 rows) ----------
  const devices = [
    { roomId: "roomA", channelId: "relay1", label: "Light",  ownerUsername: "userA" },
    { roomId: "roomA", channelId: "relay2", label: "Fan",    ownerUsername: "userA" },
    { roomId: "roomB", channelId: "relay1", label: "Light",  ownerUsername: "userB" },
    { roomId: "roomB", channelId: "relay2", label: "Socket", ownerUsername: "userB" },
  ];

  for (const d of devices) {
    await prisma.device.upsert({
      where: { room_channel_unique: { roomId: d.roomId, channelId: d.channelId } },
      update: {},
      create: d,
    });
  }

  // ---------- room_status (heartbeat rows, start "seen" at seed time) ----------
  for (const roomId of ["roomA", "roomB"]) {
    await prisma.roomStatus.upsert({
      where: { roomId },
      update: {},
      create: { roomId, lastSeen: new Date() },
    });
  }

  console.log("Devices + room_status seeded.\n");

  // ---------- account password hashes for nextjs/lib/users.ts ----------
  // Change these plaintext passwords before running, then copy the hashes.
  const accounts = [
    { username: "admin", password: "admin123", role: "admin", roomId: null },
    { username: "userA", password: "roomA123", role: "user", roomId: "roomA" },
    { username: "userB", password: "roomB123", role: "user", roomId: "roomB" },
  ];

  console.log("Paste this into nextjs/lib/users.ts:\n");
  console.log("export const USERS = [");
  for (const a of accounts) {
    const hash = await bcrypt.hash(a.password, 10);
    console.log(
      `  { username: "${a.username}", passwordHash: "${hash}", role: "${a.role}", roomId: ${a.roomId ? `"${a.roomId}"` : "null"} },`
    );
  }
  console.log("];");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
