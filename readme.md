# Smart Home Automation System

ESP32 + MQTT + Node-RED + MySQL + Next.js — a two-room smart switch system with a
web dashboard, built for physical control (via wall switches) and cloud control
(via a web dashboard), kept in sync through MQTT.

This repo is a **template** — no live credentials are committed. Every service
(WiFi, MQTT broker, database) is meant to be your own. Plug your credentials into
the spots below, flash the firmware, run the app, and it's live.

---

## How it fits together....

```
Physical switch ──┐
                   ├─→ ESP32 (roomA/roomB) ──MQTT──→ Broker
Relay ◄────────────┘                              │
                                                    ├─→ Node-RED (writes to MySQL)
                                                    │
Browser ──HTTP──→ Next.js API ──MQTT publish───────┘
   ▲                    │
   └────poll every 3s───┘ (reads MySQL via Prisma)
```

- **ESP32 boards** control relays and read physical switches directly — they work
  even with no WiFi/MQTT, since hardware control never depends on the network.
- **MQTT broker** relays messages between the ESP32s and the web server — neither
  side ever needs the other's IP address.
- **Node-RED** listens to MQTT and writes state changes into MySQL.
- **Next.js** reads MySQL for the dashboard and publishes MQTT commands when a
  user toggles something.

---

## Repo structure

```
firmware/
  esp32_roomA/esp32_roomA.ino   ← flash to the roomA ESP32
  esp32_roomB/esp32_roomB.ino   ← flash to the roomB ESP32
nextjs/                          ← web dashboard + API
nodered/flows.json                ← import into your own Node-RED instance
prisma/
  schema.prisma                   ← DB schema
  migrations/                     ← DB migration history
  seed.ts                         ← creates initial devices/rooms
```

---

## What's NOT included (and why)

A few files are intentionally excluded from this repo (see `.gitignore`) because
they either contain real secrets or are auto-generated on each machine:

| Excluded | Why |
|---|---|
| `node_modules/` | Reinstalled per machine via `npm install` |
| `.next/` | Next.js build output, regenerated on every run |
| `nextjs/.env` | Contains your real DB connection string and auth secret — never committed. Copy `nextjs/.env.example` and fill it in yourself. |

The firmware files (`.ino`) and `nodered/flows.json` **are** committed, but with
placeholder credentials — see the setup steps below for exactly where to fill
them in.

---

## Setup — bring your own credentials

You'll need three services of your own: a WiFi network, an MQTT broker (e.g.
[CloudAMQP](https://www.cloudamqp.com/) free tier), and a MySQL database (e.g.
[Aiven](https://aiven.io/) free tier). None of these are provided by this repo.

### 1. Firmware — WiFi + MQTT credentials

Open **both** `firmware/esp32_roomA/esp32_roomA.ino` and
`firmware/esp32_roomB/esp32_roomB.ino`. Near the top of each file, fill in:

```cpp
const char* WIFI_SSID     = "YOUR_WIFI_SSID";
const char* WIFI_PASSWORD = "YOUR_WIFI_PASSWORD";

const char* MQTT_HOST     = "YOUR_MQTT_HOST";
const int   MQTT_PORT     = 8883;
const char* MQTT_USER     = "YOUR_MQTT_VHOST:YOUR_MQTT_USERNAME";
const char* MQTT_PASSWORD = "YOUR_MQTT_PASSWORD";
```

Both boards should point at the **same** broker — they're told apart by
`ROOM_ID`, not by separate credentials. Flash each file to its matching board
via the Arduino IDE.

### 2. Web app — database + auth secret

```bash
cd nextjs
cp .env.example .env
```

Open `nextjs/.env` and fill in:
- `DATABASE_URL` — your MySQL connection string
- `NEXTAUTH_SECRET` — any random string (generate one with `openssl rand -base64 32`)
- Your MQTT broker host/port/user/password (same values as the firmware)

### 3. Database — schema and seed data

From the repo root:

```bash
cd nextjs
npm install
node node_modules/prisma/build/index.js generate --schema=../prisma/schema.prisma
node node_modules/prisma/build/index.js migrate deploy --schema=../prisma/schema.prisma
node node_modules/prisma/build/index.js db seed --schema=../prisma/schema.prisma
```

(If your `npm`/`npx` work normally on your machine, you can use `npx prisma ...`
instead of the `node node_modules/prisma/build/index.js ...` form — the longer
form is only needed on filesystems like exFAT/NTFS that block script execute
permissions, e.g. an external drive.)

### 4. Node-RED — import the flow and fill in credentials

Open your Node-RED instance → menu → **Import** → select `nodered/flows.json`.
After importing, open each MQTT node and each MySQL node in the flow and paste
in your own broker/database credentials — the imported flow ships with
placeholders, not live values.

### 5. Run the dashboard

```bash
cd nextjs
node node_modules/next/dist/bin/next dev
```

Visit `http://localhost:3000`.

---

## Known quirks

- If you're running this off an external drive formatted exFAT/NTFS on Linux,
  `npm run dev` / `npx` may fail with a permission error — use the
  `node node_modules/<package>/...` form shown above instead, or remount the
  drive with exec permissions.
- `schema.prisma` lives at `prisma/schema.prisma` in the repo root, **not**
  inside `nextjs/` — any Prisma CLI command run from inside `nextjs/` needs
  `--schema=../prisma/schema.prisma`.