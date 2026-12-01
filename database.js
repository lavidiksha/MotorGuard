
import Database from "better-sqlite3";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Create database file in MotorGuard folder
const db = new Database(
    path.join(__dirname, "motorguard.db")
);

// Enable better database performance
db.pragma("journal_mode = WAL");

// Create sensor readings table
db.exec(`
    CREATE TABLE IF NOT EXISTS motor_readings (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        timestamp TEXT NOT NULL,
        vibration REAL,
        current REAL,
        temperature REAL,
        sound REAL,
        rpm REAL,
        status TEXT
    );
`);

// Create alerts table
db.exec(`
    CREATE TABLE IF NOT EXISTS motor_alerts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        timestamp TEXT NOT NULL,
        status TEXT NOT NULL,
        message TEXT
    );
`);

// Prepare sensor reading insert query
const insertReading = db.prepare(`
    INSERT INTO motor_readings
    (timestamp, vibration, current, temperature, sound, rpm, status)
    VALUES (?, ?, ?, ?, ?, ?, ?)
`);

// Prepare alert insert query
const insertAlert = db.prepare(`
    INSERT INTO motor_alerts
    (timestamp, status, message)
    VALUES (?, ?, ?)
`);

// Save sensor data
export function saveReading(data) {

    const timestamp = new Date().toISOString();

    const previous = db.prepare(`
        SELECT status
        FROM motor_readings
        ORDER BY id DESC
        LIMIT 1
    `).get();

    insertReading.run(
        timestamp,
        data.vibration,
        data.current,
        data.temperature,
        data.sound,
        data.rpm,
        data.status
    );

    // Save alert only when status changes
    if (!previous || previous.status !== data.status) {

        insertAlert.run(
            timestamp,
            data.status,
            `Motor status changed to ${data.status}`
        );
    }
}

// Retrieve sensor history
export function getHistory(limit = 100) {

    return db.prepare(`
        SELECT *
        FROM motor_readings
        ORDER BY id DESC
        LIMIT ?
    `).all(limit);
}

// Retrieve alert history
export function getAlerts(limit = 50) {

    return db.prepare(`
        SELECT *
        FROM motor_alerts
        ORDER BY id DESC
        LIMIT ?
    `).all(limit);
}

export default db;

console.log("MotorGuard SQLite database connected!");
