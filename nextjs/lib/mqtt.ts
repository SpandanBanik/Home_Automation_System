import mqtt, { MqttClient } from "mqtt";

// Singleton MQTT connection used by /api/toggle to publish "set" commands.
// Reuses the same pattern as the dev-mode Prisma singleton, since Next.js
// hot-reloads modules in dev.

const globalForMqtt = global as unknown as { mqttClient?: MqttClient };

function createClient(): MqttClient {
  const client = mqtt.connect(process.env.MQTT_URL as string, {
    username: process.env.MQTT_USERNAME,
    password: process.env.MQTT_PASSWORD,
    rejectUnauthorized: false, // matches secureClient.setInsecure() on the ESP32 side
  });

  client.on("connect", () => console.log("[mqtt] connected"));
  client.on("error", (err) => console.error("[mqtt] error", err));

  return client;
}

export const mqttClient = globalForMqtt.mqttClient || createClient();

if (process.env.NODE_ENV !== "production") globalForMqtt.mqttClient = mqttClient;
