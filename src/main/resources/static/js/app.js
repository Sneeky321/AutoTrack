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

    updateVehiclesList(data.vehicles);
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
        return;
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

function updateVehiclesList(vehicles){
    const vehiclesList = document.getElementById("vehicles-list");

    vehiclesList.innerHTML = "";

    if(vehiclesList.length === 0) {
        vehiclesList.innerHTML = `
            <div class="empty-state">
                <p>No vehicles added yet.</p>
            </div>
        `;
        return;
    }

    vehicles.forEach(vehicle => {
       const vehicleElement = document.createElement("div");
       vehicleElement.className = "vehicle-item";

       vehicleElement.innerHTML = `
            <div class="vehicle-info">
                <div class="vehicle-icon">⛟</div>
                <div>
                    <h3>${vehicle.brand} ${vehicle.model}</h3>
                    <p>Current mileage: ${vehicle.currentMileage.toLocaleString("en-GB")} km</p>
                </div>
            </div>
            <span class="vehicle-id">#${vehicle.id}</span> 
       `;

       vehiclesList.appendChild(vehicleElement);
    });
}

async function loadVehicles(){
    try {
        const response = await fetch("/api/vehicles");

        if(!response.ok){
            throw new Error("Failed to load vehicles");
        }

        const vehicles = await response.json();

        updateAllVehiclesList(vehicles);
    } catch(error){
        console.error("Vehicles loading error:", error);
    }
}

function updateAllVehiclesList(vehicles){
    const vehiclesList = document.getElementById("all-vehicles-list");
    const vehicleCount = document.getElementById("vehicle-count");

    vehiclesList.innerHTML = "";
    vehicleCount.textContent = `${vehicles.length} vehicles`;

    if(vehicles.length === 0){
        vehiclesList.innerHTML = `
            <tr>
                <td colspan="5">No vehicles added yet.</td>
            </tr>
        `;
        return;
    }

    vehicles.forEach(vehicle => {
        const row = document.createElement("tr");

        row.innerHTML = `
            <td>${vehicle.brand} ${vehicle.model}</td>
            <td>${vehicle.registrationNumber}</td>
            <td>${vehicle.productionYear}</td>
            <td>${vehicle.currentMileage.toLocaleString("en-GB")} km</td>
            <td>
                <button class="action-button edit-button"
                        onclick="editVehicle(${vehicle.id})">
                    Edit
                </button>
                <button class="action-button delete-button"
                        onclick="deleteVehicle(${vehicle.id})">
                    Delete
                </button>
            </td>
        `;

        vehiclesList.appendChild(row);
    });
}

async function editVehicle(vehicleId) {
    try {
        const response = await fetch(`/api/vehicles/${vehicleId}`);

        if(!response.ok){
            throw new Error("Failed to load vehicle data");
        }

        const vehicle = await response.json();

        editingVehicleId = vehicle.id;

        document.getElementById("brand").value = vehicle.brand;
        document.getElementById("model").value = vehicle.model;
        document.getElementById("registration-number").value =
            vehicle.registrationNumber;
        document.getElementById("production-year").value =
            vehicle.productionYear;
        document.getElementById("current-mileage").value =
            vehicle.currentMileage;

        document.getElementById("vehicle-form-title").textContent =
            "Edit Vehicle";

        document.getElementById("save-vehicle-button").textContent =
            "Update Vehicle";

        vehicleFormError.textContent = "";
        vehicleFormContainer.hidden = false;

    } catch(error){
        console.error("Vehicle editing error:", error);
    }
}

async function deleteVehicle(vehicleId){
    const confirmed = confirm(
        "Are you sure you want to delete this vehicle?"
    );

    if(!confirmed){
        return;
    }

    try {
        const response = await fetch(`/api/vehicles/${vehicleId}`, {
            method: "DELETE"
        });

        if(!response.ok){
            const error = await response.json();
            throw new Error(error.message || "Failed to delete vehicle");
        }

        await loadVehicles();
        await loadDashboard();

    } catch (error) {
        alert(error.message);
    }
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
loadVehicles();

const navigationLinks = document.querySelectorAll(".nav-link");
const pageViews = document.querySelectorAll(".page-view");

navigationLinks.forEach(link => {
    link.addEventListener("click", event => {
        event.preventDefault();

        const selectedView = link.dataset.view;

        pageViews.forEach(view => {
            view.hidden = view.id !== `${selectedView}-view`;
        });

        navigationLinks.forEach(navLink => {
            navLink.classList.remove("active");
        });

        link.classList.add("active");
    });
});

const addVehicleButton = document.getElementById("add-vehicle-btn");
const vehicleFormContainer = document.getElementById("vehicle-form-container");
const closeVehicleFormButton = document.getElementById("close-vehicle-form");
const cancelVehicleFormButton = document.getElementById("cancel-vehicle-form");
let editingVehicleId = null;

addVehicleButton.addEventListener("click", () => {
   vehicleFormContainer.hidden = false;
});

function closeVehicleForm(){
    vehicleFormContainer.hidden = true;
    vehicleForm.reset();
    vehicleFormError.textContent = "";
    editingVehicleId = null;

    document.getElementById("vehicle-form-title").textContent =
        "Add New Vehicle";

    document.getElementById("save-vehicle-button").textContent =
        "Save Vehicle";
}

closeVehicleFormButton.addEventListener("click", closeVehicleForm);
cancelVehicleFormButton.addEventListener("click", closeVehicleForm);

const vehicleForm = document.getElementById("vehicle-form");
const vehicleFormError = document.getElementById("vehicle-form-error");

vehicleForm.addEventListener("submit", async event => {
    event.preventDefault();

    const vehicle = {
        brand: document.getElementById("brand").value.trim(),
        model: document.getElementById("model").value.trim(),
        registrationNumber: document.getElementById("registration-number").value.trim(),
        productionYear: Number(document.getElementById("production-year").value),
        currentMileage: Number(document.getElementById("current-mileage").value)
    };

    const isEditing = editingVehicleId !== null;

    const url = isEditing
        ? `/api/vehicles/${editingVehicleId}`
        : "/api/vehicles";

    const method = isEditing ? "PUT" : "POST";

    try {
        const response = await fetch(url, {
            method: method,
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(vehicle)
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.message || "Failed to save vehicle");
        }

        closeVehicleForm();

        await loadVehicles();
        await loadDashboard();

    } catch (error) {
        vehicleFormError.textContent = error.message;
    }
});