async function loadDashboard(){
    try {
        const response = await fetch("/api/dashboard");

        if(!response.ok){
            throw new Error("Failed to load dashboard data");
        }

        const data = await response.json();

        updateStatistics(data);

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

    updateCostChart(data.monthlyCosts);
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