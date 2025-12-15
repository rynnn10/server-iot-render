const mqtt = require("mqtt");
const webpush = require("web-push");
const express = require("express");
const bodyParser = require("body-parser");
const cors = require("cors");

const app = express();

// 1. IZINKAN AKSES DARI LUAR (CORS)
app.use(cors({
    origin: '*',
    methods: ['GET', 'POST', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(bodyParser.json());

// 2. KONFIGURASI VAPID (Kunci Notifikasi Anda)
const publicVapidKey = "BH87Hu1vcKvV64Kkry2V41-xPwUITDZVeMoSAEKhmI_ZKZYd89LYVjEhavk1qXEG45SjE7GUr8T1yZII5zb5V1E";
const privateVapidKey = "I6XY8ffl3sssZJgO2xQDzgdr41ZLsffU1ZmfgcV-FfA";

webpush.setVapidDetails(
  "mailto:riyan@contoh.com",
  publicVapidKey,
  privateVapidKey
);

let subscribers = [];

// 3. KONEKSI MQTT
const client = mqtt.connect("wss://broker.hivemq.com:8884/mqtt");
const TOPIC_SECURITY = "projek/belajar/perintah_kipas";
const TOPIC_FAN = "projek/belajar/sensoe_suhu_riyan10_bro/control";

client.on("connect", () => {
  console.log("✅ Render Server Terhubung ke MQTT");
  client.subscribe([TOPIC_SECURITY, TOPIC_FAN]);
});

client.on("message", (topic, message) => {
  const msg = message.toString();
  console.log(`📩 Pesan Masuk [${topic}]: ${msg}`);

  let notifData = null;

  // LOGIKA NOTIFIKASI KEAMANAN
  if (topic === TOPIC_SECURITY) {
    if (msg === "ALARM_API") notifData = { title: "🔥 BAHAYA API!", body: "Sensor Api terdeteksi!", icon: "https://img.icons8.com/color/96/fire-alarm.png" };
    else if (msg === "ALARM_LASER") notifData = { title: "🚨 PENYUSUP!", body: "Laser terputus!", icon: "https://img.icons8.com/color/96/laser-beam.png" };
    else if (msg === "ALARM_IR") notifData = { title: "⚠️ GERAKAN!", body: "Ada pergerakan!", icon: "https://img.icons8.com/color/96/motion-sensor.png" };
    else if (msg === "ALARM_HC") notifData = { title: "📏 OBJEK DEKAT!", body: "Objek terlalu dekat!", icon: "https://img.icons8.com/color/96/measure.png" };
    else if (msg === "DOOR_UNLOCK") notifData = { title: "🔓 PINTU TERBUKA", body: "Pintu dibuka.", icon: "https://img.icons8.com/color/96/door-opened.png" };
    else if (msg === "DOOR_LOCK") notifData = { title: "🔒 PINTU TERKUNCI", body: "Pintu dikunci.", icon: "https://img.icons8.com/color/96/door-lock.png" };
  }
  
  // LOGIKA NOTIFIKASI KIPAS
  if (topic === TOPIC_FAN) {
    if (msg === "1" || msg === "2" || msg === "3") notifData = { title: "💨 KIPAS ON", body: `Speed ${msg}`, icon: "https://img.icons8.com/color/96/fan.png" };
    else if (msg === "0" || msg === "OFF") notifData = { title: "🛑 KIPAS MATI", body: "Kipas dimatikan", icon: "https://img.icons8.com/color/96/fan-off.png" };
  }

  // KIRIM KE HP
  if (notifData) {
    const payload = JSON.stringify(notifData);
    subscribers.forEach(sub => {
        webpush.sendNotification(sub, payload).catch(e => console.log("Gagal kirim:", e));
    });
  }
});

// 4. HALAMAN DEPAN (Wajib agar UptimeRobot bisa Ping)
app.get("/", (req, res) => {
  res.send("SERVER IOT RENDER AKTIF!");
});

// 5. API UNTUK WEB SUBSCRIBE
app.post("/subscribe", (req, res) => {
  const subscription = req.body;
  subscribers.push(subscription);
  console.log("📱 User baru terdaftar notifikasi!");
  res.status(201).json({});
});

// 6. JALANKAN SERVER
const port = process.env.PORT || 3000;
app.listen(port, () => {
  console.log(`🚀 Server berjalan di port ${port}`);
});
