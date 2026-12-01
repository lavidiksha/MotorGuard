const socket = io();

const vibrationEl = document.getElementById("vibration");
const currentEl = document.getElementById("current");
const temperatureEl = document.getElementById("temperature");
const soundEl = document.getElementById("sound");
const rpmEl = document.getElementById("rpm");

const statusEl = document.getElementById("motorStatus");
const statusMessage = document.getElementById("statusMessage");
const alertList = document.getElementById("alertList");

let previousStatus = "";
let temperatureHistory = [];
let timeLabels = [];


// Create temperature graph
const ctx = document.getElementById("motorChart");

const motorChart = new Chart(ctx, {
    type: "line",

    data: {
        labels: timeLabels,

        datasets: [{
            label: "Temperature",
            data: temperatureHistory,
            borderColor: "#2dd4bf",
            backgroundColor: "rgba(45, 212, 191, 0.12)",
            fill: true,
            tension: 0.4
        }]
    },

    options: {
        responsive: true,

        plugins: {
            legend: {
                labels: {
                    color: "#cbd5e1"
                }
            }
        },

        scales: {
            x: {
                ticks: { color: "#8291a8" },
                grid: { color: "#26364c" }
            },

            y: {
                ticks: { color: "#8291a8" },
                grid: { color: "#26364c" }
            }
        }
    }
});


// Update dashboard with backend data
function updateDashboard(data) {

    vibrationEl.textContent = data.vibration.toFixed(2);
    currentEl.textContent = data.current.toFixed(2);
    temperatureEl.textContent = data.temperature.toFixed(1);
    soundEl.textContent = data.sound.toFixed(1);
    rpmEl.textContent = Math.round(data.rpm);

    statusEl.textContent = data.status;

    statusEl.className = "";

    if (data.status === "NORMAL") {
        statusEl.classList.add("status-normal");
        statusMessage.textContent = "Motor is operating normally";
    }

    else if (data.status === "SUSPICIOUS") {
        statusEl.classList.add("status-suspicious");
        statusMessage.textContent = "Unusual motor behaviour detected";
    }

    else {
        statusEl.classList.add("status-critical");
        statusMessage.textContent = "Critical motor condition detected";
    }


    // Update graph
    const now = new Date().toLocaleTimeString();

    timeLabels.push(now);
    temperatureHistory.push(data.temperature);

    if (timeLabels.length > 12) {
        timeLabels.shift();
        temperatureHistory.shift();
    }

    motorChart.update();


    // Add alert when status changes
    if (previousStatus !== data.status) {

        const alert = document.createElement("div");
        alert.className = "alert-item";

        alert.textContent =
            `${now} — Motor status changed to ${data.status}`;

        alertList.prepend(alert);

        if (alertList.children.length > 5) {
            alertList.lastElementChild.remove();
        }

        previousStatus = data.status;
    }
}


// Receive real-time data from backend
socket.on("motorUpdate", (data) => {
    updateDashboard(data);
});


// Connection status
socket.on("connect", () => {
    document.querySelector(".live-tag").textContent = "● CONNECTED";
});

socket.on("disconnect", () => {
    document.querySelector(".live-tag").textContent = "● DISCONNECTED";
});