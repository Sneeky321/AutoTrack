async function loadDashboard(){
    try {
        const response = await fetch("/api/dashboard");

        if(!response.ok){
            throw new Error("Failed to load dashboard data");
        }

        const data = await response.json();

        updateStatistics(data);
        updateCostChart(data.monthlyCosts);

        await loadReminders(data.vehicles);

    } catch (error) {
        console.error("Dashboard loading error:", error);
    }
}

function updateStatistics(data) {
    document.getElementById("total-vehicles").textContent =
        data.totalVehicles;

    document.getElementById("total-cost").textContent =
        formatCurrency(data.totalServiceCost);

    document.getElementById("monthly-cost").textContent =
        formatCurrency(data.currentMonthCost);

    document.getElementById("pending-reminders").textContent =
        data.remindersRequiringAttention;
}

function updateCostChart(monthlyCosts){
    const chartContainer = document.getElementById("cost-chart");

    const maxCost = Math.max(
        ...monthlyCosts.map(item => item.cost),
        0
    );

    chartContainer.innerHTML = "";

    monthlyCosts.forEach(item => {
        const barHeight = maxCost > 0
            ? (item.cost / maxCost) * 100
            : 0;

        const monthElement = document.createElement("div");
        monthElement.className = "chart-month";

        monthElement.innerHTML = `
            <div class="chart-bar-container">
                <span class="chart-value">${formatCurrency(item.cost)}</span>
                <div class="chart-bar" style="height: ${barHeight}%"></div>
            </div>    
            <span class="chart-label">${formatMonth(item.month)}</span>
        `;

        chartContainer.appendChild(monthElement);
    });
}

async function loadReminders(vehicles) {
    const reminderRequests = vehicles.map(async vehicle => {
        const response = await fetch(
            `/api/vehicles/${vehicle.id}/reminders`
        );

        if(!response.ok){
            throw new Error("Failed to load reminders");
        }

        return await response.json();
    });

    const reminderLists = await Promise.all(reminderRequests);

    const reminders = reminderLists.flat();

    const attentionReminders = reminders.filter(
        reminder => reminder.requiredAttention
    );

    updateRemindersList(attentionReminders, vehicles);
}

function updateRemindersList(reminders, vehicles){
    const remindersList = document.getElementById("reminders-list");

    remindersList.innerHTML = "";

    if(reminders.length === 0){
        remindersList.innerHTML = `
            <div class="empty-state">
                <p>No reminders requiring attention.</p>
            </div>
        `;
    }

    reminders.forEach(reminder => {
        const vehicle = vehicles.find(
            item => item.id === reminder.vehicleId
        );

        const reminderElement = document.createElement("div");
        reminderElement.className = "reminder-item";

        const dueInfo = reminder.dueDate
            ? `Due date: ${reminder.dueDate}`
            : `Due mileage: ${reminder.dueMileage.toLocaleString("en-GB")} km`;

        reminderElement.innerHTML = `
            <div class="reminder-info">
                <h3>${reminder.title}</h3>
                <p>${vehicle.brand} ${vehicle.model}</p>
                <span>${dueInfo}</span>
            </div>
            <span class="reminder-status">Attention</span>    
        `;

        remindersList.appendChild(reminderElement);
    });
}

function formatMonth(month){
    const [year, monthNumber] = month.split("-");

    return new Date(year, monthNumber - 1)
        .toLocaleDateString("en-GB", {month: "short"});
}

function formatCurrency(amount) {
    return new Intl.NumberFormat("en-GB", {
        style: "currency",
        currency: "PLN"
    }).format(amount);
}

loadDashboard();