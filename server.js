import express from "express";
import http from "http";
import { Server } from "socket.io";
import cors from "cors";
import {
    saveReading,
    getHistory,
    getAlerts
} from "./database.js";

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(cors());
app.use(express.json());
app.use(express.static("public"));

let motorData = {
    vibration: 2.1,
    current: 1.8,
    temperature: 35,
    sound: 42,
    rpm: 1450,
    status: "NORMAL"
};
let simulationEnabled = true;

// Dashboard page
app.get("/", (req, res) => {
    res.sendFile(process.cwd() + "/public/index.html");
});

// Get latest motor data
app.get("/api/motor", (req, res) => {
    res.json(motorData);
});
// Get historical sensor readings
app.get("/api/history", (req, res) => {

    const limit = Math.min(
        Math.max(Number.parseInt(req.query.limit, 10) || 100, 1),
        500
    );

    res.json(getHistory(limit));
});


// Get saved motor alerts
app.get("/api/alerts", (req, res) => {

    const limit = Math.min(
        Math.max(Number.parseInt(req.query.limit, 10) || 50, 1),
        200
    );

    res.json(getAlerts(limit));
});

// Receive data from ESP32
app.post("/api/motor", (req, res) => {
    const { vibration, current, temperature, sound, rpm } = req.body;

    const values = [vibration, current, temperature, sound, rpm];

    if (!values.every(value =>
        typeof value === "number" && Number.isFinite(value)
    )) {
        return res.status(400).json({
            message: "Invalid sensor data"
        });
    }
    simulationEnabled = false;

    motorData = {
        vibration,
        current,
        temperature,
        sound,
        rpm,
        status: calculateStatus(temperature, vibration, current)
    };
    saveReading(motorData);

    io.emit("motorUpdate", motorData);

    res.json({
        message: "Motor data received",
        data: motorData
    });
});

// Basic demo status logic
function calculateStatus(temp, vibration, current) {
    if (temp > 70 || vibration > 8 || current > 5) {
        return "CRITICAL";
    }

    if (temp > 55 || vibration > 5 || current > 3) {
        return "SUSPICIOUS";
    }

    return "NORMAL";
}

io.on("connection", (socket) => {
    console.log("Dashboard connected");

    socket.emit("motorUpdate", motorData);
});

// Simulated readings for frontend testing only
setInterval(() => {

    if (!simulationEnabled) return;

    motorData = {
        vibration: Number((1.5 + Math.random() * 1.5).toFixed(2)),
        current: Number((1.2 + Math.random() * 1.2).toFixed(2)),
        temperature: Number((32 + Math.random() * 8).toFixed(1)),
        sound: Number((35 + Math.random() * 15).toFixed(1)),
        rpm: Math.round(1400 + Math.random() * 100),
        status: "NORMAL"
    };

    io.emit("motorUpdate", motorData);

}, 2000);

const PORT = 3000;

server.listen(PORT, () => {
    console.log(`MotorGuard running at http://localhost:${PORT}`);
});