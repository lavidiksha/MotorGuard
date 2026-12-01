
const socket = io();

let previousStatus = null;

let counts = {
    NORMAL: 0,
    SUSPICIOUS: 0,
    CRITICAL: 0
};

const alertHistory = document.getElementById("alertHistory");

function updateCounts() {
    document.getElementById("normalCount").textContent =
        counts.NORMAL;

    document.getElementById("warningCount").textContent =
        counts.SUSPICIOUS;

    document.getElementById("criticalCount").textContent =
        counts.CRITICAL;
}

function addAlert(status) {
    const time = new Date().toLocaleString();

    counts[status]++;
    updateCounts();

    // Remove empty message
    const emptyMessage = alertHistory.querySelector(".empty-alert");
    if (emptyMessage) emptyMessage.remove();

    const item = document.createElement("div");
    item.className = "alert-item";

    item.textContent = `${time} — Motor status: ${status}`;

    alertHistory.prepend(item);

    // Keep the latest 30 events
    while (alertHistory.children.length > 30) {
        alertHistory.lastElementChild.remove();
    }
}

function processMotorData(data) {
    if (data.status !== previousStatus) {
        if (Object.prototype.hasOwnProperty.call(counts, data.status)) {
            addAlert(data.status);
        }

        previousStatus = data.status;
    }
}

// Load latest status
fetch("/api/alerts?limit=50")
    .then(response => response.json())
    .then(rows => {

        alertHistory.innerHTML = "";

        counts = {
            NORMAL: 0,
            SUSPICIOUS: 0,
            CRITICAL: 0
        };

        rows.forEach(alert => {

            if (!Object.prototype.hasOwnProperty.call(counts, alert.status)) {
                return;
            }

            counts[alert.status]++;

            const item = document.createElement("div");
            item.className = "alert-item";

            item.textContent =
                `${new Date(alert.timestamp).toLocaleString()} — ${alert.message}`;

            alertHistory.appendChild(item);
        });

        if (rows.length === 0) {
            alertHistory.innerHTML =
                '<p class="empty-alert">No alerts recorded yet.</p>';
        }

        updateCounts();

    })
    .catch(error => console.error(error));onsole.error("Alerts API error:", error));

// Listen for live status changes
socket.on("motorUpdate", processMotorData);
