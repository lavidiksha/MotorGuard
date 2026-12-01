
const socket = io();

const sensorConnection = document.getElementById("sensorConnection");

function updateSensors(data) {
    document.getElementById("vibration").textContent =
        Number(data.vibration).toFixed(2) + " m/s²";

    document.getElementById("current").textContent =
        Number(data.current).toFixed(2) + " A";

    document.getElementById("temperature").textContent =
        Number(data.temperature).toFixed(1) + " °C";

    document.getElementById("sound").textContent =
        Number(data.sound).toFixed(1);

    document.getElementById("rpm").textContent =
        Math.round(data.rpm) + " RPM";

    sensorConnection.textContent =
        "Data received successfully from backend";

    sensorConnection.style.color = "#2dd4bf";
}

// Load latest data
fetch("/api/motor")
    .then(response => response.json())
    .then(data => updateSensors(data))
    .catch(error => {
        sensorConnection.textContent = "Unable to connect to backend";
        console.error(error);
    });

// Live updates
socket.on("motorUpdate", updateSensors);

socket.on("disconnect", () => {
    sensorConnection.textContent = "Backend disconnected";
    sensorConnection.style.color = "#f87171";
});

socket.on("connect", () => {
    sensorConnection.textContent = "Backend connected";
    sensorConnection.style.color = "#2dd4bf";
});
