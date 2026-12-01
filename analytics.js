
const socket = io();

const labels = [];
const readings = {
    temperature: [],
    vibration: [],
    current: [],
    rpm: []
};

let historyData = [];

function createChart(canvasId, label, data, color) {
    const ctx = document.getElementById(canvasId);

    return new Chart(ctx, {
        type: "line",
        data: {
            labels: [...labels],
            datasets: [{
                label: label,
                data: [...data],
                borderColor: color,
                backgroundColor: color + "20",
                borderWidth: 2,
                tension: 0.35,
                fill: true
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            animation: false,
            scales: {
                y: {
                    beginAtZero: true
                }
            }
        }
    });
}

const temperatureChart = createChart(
    "temperatureChart", "Temperature (°C)",
    readings.temperature, "#ff7043"
);

const vibrationChart = createChart(
    "vibrationChart", "Vibration",
    readings.vibration, "#7c4dff"
);

const currentChart = createChart(
    "currentChart", "Current (A)",
    readings.current, "#2196f3"
);

const rpmChart = createChart(
    "rpmChart", "RPM",
    readings.rpm, "#00a884"
);

function updateAverages(data) {
    const source = [...historyData, data].slice(-100);

    if (!source.length) return;

    const average = (key) => {
        const values = source
            .map(item => Number(item[key]))
            .filter(value => Number.isFinite(value));

        if (!values.length) return "--";

        return (
            values.reduce((sum, value) => sum + value, 0) /
            values.length
        ).toFixed(2);
    };

    document.getElementById("avgTemperature").textContent =
        average("temperature") + " °C";

    document.getElementById("avgVibration").textContent =
        average("vibration");

    document.getElementById("avgCurrent").textContent =
        average("current") + " A";

    document.getElementById("avgRPM").textContent =
        average("rpm");
}

function updateCharts(data) {
    const time = new Date().toLocaleTimeString();

    labels.push(time);

    readings.temperature.push(Number(data.temperature));
    readings.vibration.push(Number(data.vibration));
    readings.current.push(Number(data.current));
    readings.rpm.push(Number(data.rpm));

    if (labels.length > 20) {
        labels.shift();

        Object.values(readings).forEach(array => array.shift());
    }

    const charts = [
        temperatureChart,
        vibrationChart,
        currentChart,
        rpmChart
    ];

    charts.forEach(chart => {
        chart.data.labels = [...labels];
        chart.data.datasets[0].data =
            [...readings[chart === temperatureChart ? "temperature" :
                chart === vibrationChart ? "vibration" :
                chart === currentChart ? "current" : "rpm"]];
        chart.update();
    });
}

function processReading(data) {
    if (!data) return;

    updateCharts(data);
    updateAverages(data);
}

// Load previously saved readings from SQLite
async function loadHistory() {
    try {
        const response = await fetch("/api/history");

        if (!response.ok) {
            throw new Error("History API not available");
        }

        const data = await response.json();

        if (!Array.isArray(data)) return;

        historyData = data.reverse();

        historyData.forEach(reading => {
            updateCharts(reading);
        });

        if (historyData.length) {
            updateAverages(null);
        }

    } catch (error) {
        console.error("History loading error:", error);
    }
}

// Live motor readings
socket.on("motorUpdate", (data) => {
    processReading(data);
});

// Load saved history when page opens
loadHistory();
