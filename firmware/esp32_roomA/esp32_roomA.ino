#include <WiFi.h>
#include <WiFiClientSecure.h>
#include <PubSubClient.h>

// ============ THIS BOARD'S IDENTITY ============
// Fixed per board — no registration, no auto-discovery.
const char* ROOM_ID = "roomA";

// ---------- WiFi ----------
// >>> FILL IN: your WiFi network name and password <<<
const char* WIFI_SSID     = "YOUR_WIFI_SSID";
const char* WIFI_PASSWORD = "YOUR_WIFI_PASSWORD";

// ---------- MQTT broker (e.g. CloudAMQP free tier) ----------
// >>> FILL IN: your broker's host, port, username, and password <<<
const char* MQTT_HOST     = "YOUR_MQTT_HOST";      // e.g. something.rmq2.cloudamqp.com
const int   MQTT_PORT     = 8883;                   // standard MQTT-over-TLS port
const char* MQTT_USER     = "YOUR_MQTT_VHOST:YOUR_MQTT_USERNAME";
const char* MQTT_PASSWORD = "YOUR_MQTT_PASSWORD";

// ---------- Relay wiring (2 channels) ----------
const int RELAY_PINS[2]  = { 13, 14 };

// ---------- Physical switch wiring (2 channels, same order as relays) ----------
const int SWITCH_PINS[2] = { 25, 26 };

// Channel names — must match devices.channel_id in the DB and Node-RED topics.
const char* CHANNEL_NAMES[2] = { "relay1", "relay2" };

#define RELAY_ACTIVE_LOW true

// ---------- Timing ----------
#define DEBOUNCE_MS 30                  // stable window before a press counts (bounce-safe)
#define HEARTBEAT_INTERVAL_MS 5000UL    // heartbeat while online
#define WIFI_RETRY_MS 3000UL            // background WiFi (re)connect attempt interval
#define MQTT_RETRY_MS 1000UL            // background MQTT (re)connect attempt interval

bool relayState[2] = { false, false };
int  lastRawState[2];
int  lastStableState[2];
unsigned long lastDebounceTime[2] = { 0, 0 };
unsigned long lastHeartbeat = 0;
unsigned long lastWifiAttempt = 0;
unsigned long lastMqttAttempt = 0;

WiFiClientSecure secureClient;
PubSubClient client(secureClient);

// ---------- helpers ----------
void applyRelay(int idx) {
  bool on = relayState[idx];
  int level;
#if RELAY_ACTIVE_LOW
  level = on ? LOW : HIGH;
#else
  level = on ? HIGH : LOW;
#endif
  digitalWrite(RELAY_PINS[idx], level);
}

void publishStatus(int idx) {
  if (!client.connected()) return; // offline: state is still applied locally, just not published
  String topic = "home/" + String(ROOM_ID) + "/" + String(CHANNEL_NAMES[idx]) + "/status";
  String payload = relayState[idx] ? "ON" : "OFF";
  client.publish(topic.c_str(), payload.c_str());
  Serial.printf("Published %s -> %s\n", topic.c_str(), payload.c_str());
}

void publishHeartbeat() {
  if (!client.connected()) return;
  String topic = "home/" + String(ROOM_ID) + "/heartbeat";
  client.publish(topic.c_str(), "1");
  Serial.printf("Heartbeat -> %s\n", topic.c_str());
}

// Single source of truth for changing a relay's state — always applies locally
// first (works with zero network), then tries to publish if connected.
void setChannel(int idx, bool on) {
  relayState[idx] = on;
  applyRelay(idx);
  publishStatus(idx);
}

// Pure toggle: flips whatever the current state is, once, per call.
void toggleChannel(int idx) {
  setChannel(idx, !relayState[idx]);
}

// ---------- MQTT callback ----------
void mqttCallback(char* topic, byte* payload, unsigned int length) {
  String message;
  for (unsigned int i = 0; i < length; i++) message += (char)payload[i];
  String topicStr = String(topic);
  Serial.printf("Received %s -> %s\n", topic, message.c_str());

  for (int i = 0; i < 2; i++) {
    String setTopic = "home/" + String(ROOM_ID) + "/" + String(CHANNEL_NAMES[i]) + "/set";
    if (topicStr == setTopic) {
      setChannel(i, message == "ON");
    }
  }
}

// ---------- physical switch polling (debounced, position-based) ----------
// Runs every loop() iteration unconditionally — WiFi/MQTT state never blocks this.
void pollSwitches() {
  for (int i = 0; i < 2; i++) {
    int raw = digitalRead(SWITCH_PINS[i]); // LOW = pressed (pull-up)

    if (raw != lastRawState[i]) {
      lastDebounceTime[i] = millis();
      lastRawState[i] = raw;
    }

    if ((millis() - lastDebounceTime[i]) > DEBOUNCE_MS) {
      // Maintained toggle switch: position IS the state.
      if (raw != lastStableState[i]) {
        lastStableState[i] = raw;
        bool wantOn = (raw == LOW);
        setChannel(i, wantOn);
        Serial.printf("ch%d switch -> %s\n", i + 1, relayState[i] ? "ON" : "OFF");
      }
    }
  }
}

// ---------- non-blocking WiFi ----------
void serviceWiFi() {
  if (WiFi.status() == WL_CONNECTED) return;
  unsigned long now = millis();
  if (now - lastWifiAttempt < WIFI_RETRY_MS) return;
  lastWifiAttempt = now;

  Serial.println("WiFi: attempting connection...");
  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
}

// ---------- non-blocking MQTT ----------
void serviceMQTT() {
  if (WiFi.status() != WL_CONNECTED) return;
  if (client.connected()) return;

  unsigned long now = millis();
  if (now - lastMqttAttempt < MQTT_RETRY_MS) return;
  lastMqttAttempt = now;

  Serial.print("MQTT: attempting connection...");
  String clientId = "ESP32-" + String(ROOM_ID) + "-" + String(WiFi.macAddress());
  if (client.connect(clientId.c_str(), MQTT_USER, MQTT_PASSWORD)) {
    Serial.println("connected");
    for (int i = 0; i < 2; i++) {
      String setTopic = "home/" + String(ROOM_ID) + "/" + String(CHANNEL_NAMES[i]) + "/set";
      client.subscribe(setTopic.c_str());
      Serial.printf("Subscribed to %s\n", setTopic.c_str());
      publishStatus(i); // resync dashboard with current local state on (re)connect
    }
    publishHeartbeat();
    lastHeartbeat = millis();
  } else {
    Serial.print("failed, rc=");
    Serial.print(client.state());
    Serial.printf(" retrying in %lums\n", MQTT_RETRY_MS);
  }
}

// ---------- setup / loop ----------
void setup() {
  Serial.begin(115200);
  delay(200);

  for (int i = 0; i < 2; i++) {
    pinMode(RELAY_PINS[i], OUTPUT);
    relayState[i] = false;
    applyRelay(i);

    pinMode(SWITCH_PINS[i], INPUT_PULLUP);
    lastRawState[i]    = digitalRead(SWITCH_PINS[i]);
    lastStableState[i] = lastRawState[i];
  }

  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  lastWifiAttempt = millis();

  secureClient.setInsecure();
  client.setServer(MQTT_HOST, MQTT_PORT);
  client.setCallback(mqttCallback);

  Serial.println("Setup complete. Switches are live even without WiFi/MQTT.");
}

void loop() {
  pollSwitches();

  serviceWiFi();
  serviceMQTT();
  if (client.connected()) client.loop();

  if (client.connected() && millis() - lastHeartbeat >= HEARTBEAT_INTERVAL_MS) {
    publishHeartbeat();
    lastHeartbeat = millis();
  }
}
