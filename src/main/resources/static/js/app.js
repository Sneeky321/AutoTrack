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
        populateServiceVehicleOptions(vehicles);
        populateReminderVehicleOptions(vehicles);

    } catch(error){
        console.error("Vehicles loading error:", error);
    }
}

function populateServiceVehicleOptions(vehicles) {
    const vehicleSelect = document.getElementById("service-vehicle");
    const filterSelect = document.getElementById("service-filter");

    vehicleSelect.innerHTML = `
        <option value="">Select vehicle</option>
    `;

    filterSelect.innerHTML = `
        <option value="">All vehicles</option>
    `;

    vehicles.forEach(vehicle => {
       const vehicleName = `${vehicle.brand} ${vehicle.model} (${vehicle.registrationNumber})`;

       const formOption = document.createElement("option");
       formOption.value = vehicle.id;
       formOption.textContent = vehicleName;

       const filterOption = document.createElement("option");
       filterOption.value = vehicle.id;
       filterOption.textContent = vehicleName;

       vehicleSelect.appendChild(formOption);
       filterSelect.appendChild(filterOption);

       loadServiceRecords();
    });
}

async function loadServiceRecords(){
    try {
        const selectedVehicleId =
            document.getElementById("service-filter").value;

        let vehicles;

        const vehicleResponse = await fetch("/api/vehicles");

        if(!vehicleResponse.ok){
            throw new Error("Failed to load vehicles");
        }

        vehicles = await vehicleResponse.json();

        let serviceRecords = [];

        if(selectedVehicleId){
            const response = await fetch(
                `/api/vehicles/${selectedVehicleId}/service-records`
            );

            if(!response.ok){
                throw new Error("Failed to load service records");
            }

            serviceRecords = await response.json();

        } else {
            const requests = vehicles.map(async vehicle => {
                const response = await fetch(
                    `/api/vehicles/${vehicle.id}/service-records`
                );

                if(!response.ok){
                    throw new Error("Failed to load service records");
                }

                return await response.json();
            });

            const recordLists = await Promise.all(requests);
            serviceRecords = recordLists.flat();
        }

        updateServiceRecordsList(serviceRecords, vehicles);

    } catch (error){
        console.error("Service records loading error:", error);
    }
}

function updateServiceRecordsList(records, vehicles) {
    const recordsList = document.getElementById("service-records-list");

    recordsList.innerHTML = "";

    if(records.length === 0){
        recordsList.innerHTML = `
            <tr>
                <td colspan="6">No service records found.</td>
            </tr>
        `;
        return;
    }

    records.forEach(record => {
       const vehicle = vehicles.find(
           item => item.id === record.vehicleId
       );

       const row = document.createElement("tr");

       row.innerHTML = `
            <td>${record.serviceDate}</td>
            <td>${record.title}</td>
            <td>${vehicle ? `${vehicle.brand} ${vehicle.model}` : "Unknown"}</td>
            <td>${record.mileage.toLocaleString("en-GB")} km</td>
            <td>${formatCurrency(record.cost)}</td>
            <td>
                <button class="action-button edit-button"
                        onclick="editServiceRecord(${record.id})">
                    Edit
                </button>
                <button class="action-button delete-button"
                        onclick="deleteServiceRecord(${record.id})">
                    Delete
                </button>
            </td>
       `;

       recordsList.appendChild(row);
    });
}

async function editServiceRecord(recordId) {
    try {
        const response = await fetch(`/api/service-records/${recordId}`);

        if(!response.ok){
            throw new Error("Failed to load service record");
        }

        const record = await response.json();

        editingServiceRecordId = recordId;

        document.getElementById("service-vehicle").value = record.vehicleId;
        document.getElementById("service-title").value = record.title;
        document.getElementById("service-date").value = record.serviceDate;
        document.getElementById("service-mileage").value = record.mileage;
        document.getElementById("service-cost").value = record.cost;
        document.getElementById("service-description").value = record.description || "";

        document.getElementById("service-form-title").textContent = "Edit Service Record";
        document.getElementById("save-service-button").textContent = "Update Record";
        document.getElementById("service-form-error").textContent = "";

        serviceFormContainer.hidden = false;

    } catch (error) {
        alert(error.message);
    }
}

async function deleteServiceRecord(recordId) {
    const confirmed = confirm("Are you sure you want to delete this service record?");

    if(!confirmed){
        return;
    }

    try {
        const response = await fetch(`/api/service-records/${recordId}`, {
           method: "DELETE"
        });

        if(!response.ok){
            throw new Error("Failed to delete service record");
        }

        await loadServiceRecords();
        await loadDashboard();

    } catch (error) {
        alert(error.message);
    }
}

function populateReminderVehicleOptions(vehicles) {
    const vehicleSelect = document.getElementById("reminder-vehicle");
    const filterSelect = document.getElementById("reminder-filter");

    vehicleSelect.innerHTML = `
        <option value="">Select vehicle</option>
    `;

    filterSelect.innerHTML = `
        <option value="">All vehicles</option>
    `;

    vehicles.forEach(vehicle => {
       const vehicleName = `${vehicle.brand} ${vehicle.model} (${vehicle.registrationNumber})`;

       const formOption = document.createElement("option");
       formOption.value = vehicle.id;
       formOption.textContent = vehicleName;

       const filterOption = document.createElement("option");
       filterOption.value = vehicle.id;
       filterOption.textContent = vehicleName;

       vehicleSelect.appendChild(formOption);
       filterSelect.appendChild(filterOption);
    });

    loadAllReminders();
}

async function loadAllReminders() {
    try {
        const selectedVehicleId =
            document.getElementById("reminder-filter").value;

        const vehicleResponse = await fetch("/api/vehicles");

        if(!vehicleResponse.ok){
            throw new Error("Failed to load vehicles");
        }

        const vehicles = await vehicleResponse.json();

        let reminders = [];

        if(selectedVehicleId){
            const response = await fetch(
                `/api/vehicles/${selectedVehicleId}/reminders`
            );

            if(!response.ok){
                throw new Error("Failed to load reminders");
            }

            reminders = await response.json();

        } else {
            const requests = vehicles.map(async vehicle => {
                const response = await fetch(
                    `/api/vehicles/${vehicle.id}/reminders`
                );

                if(!response.ok){
                    throw new Error("Failed to load reminders");
                }

                return await response.json();
            });

            const reminderLists = await Promise.all(requests);
            reminders = reminderLists.flat();
        }

        updateAllRemindersList(reminders, vehicles);

    } catch (error) {
        console.error("Reminders loading error:", error);
    }
}

function updateAllRemindersList(reminders, vehicles) {
    const remindersList = document.getElementById("reminders-table-list");

    remindersList.innerHTML = "";

    if (reminders.length === 0) {
        remindersList.innerHTML = `
            <tr>
                <td colspan="6">No reminders found.</td>
            </tr>
        `;
        return;
    }

    reminders.forEach(reminder => {
        const vehicle = vehicles.find(
            item => item.id === reminder.vehicleId
        );

        const status = reminder.completed
            ? "Completed"
            : reminder.requiredAttention
                ? "Requires Attention"
                : "Upcoming";

        const row = document.createElement("tr");

        row.innerHTML = `
            <td>${reminder.title}</td>
            <td>${vehicle ? `${vehicle.brand} ${vehicle.model}` : "Unknown"}</td>
            <td>${reminder.dueDate || "—"}</td>
            <td>${reminder.dueMileage
            ? reminder.dueMileage.toLocaleString("en-GB") + " km"
            : "—"}</td>
            <td>${status}</td>
            <td>
                <button class="action-button edit-button"
                        onclick="editReminder(${reminder.id})">
                    Edit
                </button>
                <button class="action-button delete-button"
                        onclick="deleteReminder(${reminder.id})">
                    Delete
                </button>
                
                ${!reminder.completed ? `
                    <button class="action-button complete-button"
                            onclick="completeReminder(${reminder.id})">
                        Complete
                    </button>
                ` : ""}
            </td>
        `;

        remindersList.appendChild(row);
    });
}

function closeReminderForm(){
    reminderFormContainer.hidden = true;

    reminderForm.reset();

    editingReminderId = null;

    document.getElementById("reminder-form-title").textContent = "Add Reminder";
    document.getElementById("save-reminder-button").textContent = "Save Reminder";
    document.getElementById("reminder-form-error").textContent = "";
}

async function editReminder(reminderId) {
    try {
        const response = await fetch(`/api/reminders/${reminderId}`);

        if (!response.ok) {
            throw new Error("Failed to load reminder");
        }

        const reminder = await response.json();

        editingReminderId = reminderId;

        document.getElementById("reminder-vehicle").value = reminder.vehicleId;
        document.getElementById("reminder-title").value = reminder.title;
        document.getElementById("reminder-date").value = reminder.dueDate || "";
        document.getElementById("reminder-mileage").value = reminder.dueMileage || "";
        document.getElementById("reminder-description").value = reminder.description || "";

        document.getElementById("reminder-form-title").textContent = "Edit Reminder";
        document.getElementById("save-reminder-button").textContent = "Update Reminder";
        document.getElementById("reminder-form-error").textContent = "";

        reminderFormContainer.hidden = false;

    } catch (error) {
        alert(error.message);
    }
}

async function deleteReminder(reminderId) {
    const confirmed = confirm("Are you sure you want to delete this reminder?");

    if (!confirmed) {
        return;
    }

    try {
        const response = await fetch(`/api/reminders/${reminderId}`, {
            method: "DELETE"
        });

        if (!response.ok) {
            throw new Error("Failed to delete reminder");
        }

        await loadAllReminders();
        await loadDashboard();

    } catch (error) {
        alert(error.message);
    }
}

async function completeReminder(reminderId) {
    try {
        const response = await fetch(`/api/reminders/${reminderId}`);

        if (!response.ok) {
            throw new Error("Failed to load reminder");
        }

        const reminder = await response.json();

        reminder.completed = true;

        const updateResponse = await fetch(`/api/reminders/${reminderId}`, {
            method: "PUT",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(reminder)
        });

        if (!updateResponse.ok) {
            throw new Error("Failed to complete reminder");
        }

        await loadAllReminders();
        await loadDashboard();

    } catch (error) {
        alert(error.message);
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

const navigationLinks = document.querySelectorAll(".nav-link, .view-all");
const pageViews = document.querySelectorAll(".page-view");

navigationLinks.forEach(link => {
    link.addEventListener("click", event => {
        event.preventDefault();

        const selectedView = link.dataset.view;

        pageViews.forEach(view => {
            view.hidden = view.id !== `${selectedView}-view`;
        });

        document.querySelectorAll(".nav-link").forEach(navLink => {
            navLink.classList.toggle(
                "active",
                navLink.dataset.view === selectedView
            );
        });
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

const serviceFilter = document.getElementById("service-filter");

serviceFilter.addEventListener("change", loadServiceRecords);

let editingServiceRecordId = null;

const addServiceRecordButton = document.getElementById("add-service-record-btn");
const serviceFormContainer = document.getElementById("service-form-container");
const serviceForm = document.getElementById("service-form");

addServiceRecordButton.addEventListener("click", () => {
   editingServiceRecordId = null;

   serviceForm.reset();

   document.getElementById("service-form-title").textContent = "Add Service Record";
   document.getElementById("save-service-button").textContent = "Save Record";
   document.getElementById("service-form-error").textContent = "";

   serviceFormContainer.hidden = false;
});

function closeServiceForm() {
    serviceFormContainer.hidden = true;

    serviceForm.reset();

    editingServiceRecordId = null;

    document.getElementById("service-form-title").textContent = "Add Service Record";
    document.getElementById("save-service-button").textContent = "Save Record";
    document.getElementById("service-form-error").textContent ="";
}

document.getElementById("close-service-form").addEventListener("click", closeServiceForm);
document.getElementById("cancel-service-form").addEventListener("click", closeServiceForm);

serviceForm.addEventListener("submit", async event => {
   event.preventDefault();

   const vehicleId = document.getElementById("service-vehicle").value;
   const errorElement = document.getElementById("service-form-error");

   const serviceRecord = {
       vehicleId: Number(vehicleId),
       title: document.getElementById("service-title").value,
       description: document.getElementById("service-description").value,
       serviceDate: document.getElementById("service-date").value,
       mileage: Number(document.getElementById("service-mileage").value),
       cost: Number(document.getElementById("service-cost").value)
   };

   try {
       const isEditing = editingServiceRecordId !== null;

       const url = isEditing
           ? `/api/service-records/${editingServiceRecordId}`
           : `/api/vehicles/${vehicleId}/service-records`;

       const method = isEditing ? "PUT" : "POST";

       const response = await fetch(url, {
           method: method,
           headers: {
               "Content-Type": "application/json"
           },
           body: JSON.stringify(serviceRecord)
       });

       if(!response.ok){
           const error = await response.json();
           throw new Error(error.message || "Failed to save service record");
       }

       closeServiceForm();

       await loadServiceRecords();
       await loadDashboard();

   } catch (error) {
       errorElement.textContent = error.message;
   }
});

const reminderFilter = document.getElementById("reminder-filter");

reminderFilter.addEventListener("change", loadAllReminders);

let editingReminderId = null;

const addReminderButton = document.getElementById("add-reminder-btn");
const reminderFormContainer = document.getElementById("reminder-form-container");
const reminderForm = document.getElementById("reminder-form");

addReminderButton.addEventListener("click", () => {
    editingReminderId = null;

    reminderForm.reset();

    document.getElementById("reminder-form-title").textContent = "Add Reminder";
    document.getElementById("save-reminder-button").textContent = "Save Reminder";
    document.getElementById("reminder-form-error").textContent = "";

    reminderFormContainer.hidden = false;
});

document.getElementById("close-reminder-form")
    .addEventListener("click", closeReminderForm);

document.getElementById("cancel-reminder-form")
    .addEventListener("click", closeReminderForm);

reminderForm.addEventListener("submit", async event => {
    event.preventDefault();

    const vehicleId = document.getElementById("reminder-vehicle").value;
    const dueDate = document.getElementById("reminder-date").value;
    const dueMileage = document.getElementById("reminder-mileage").value;
    const errorElement = document.getElementById("reminder-form-error");

    if (!dueDate && !dueMileage) {
        errorElement.textContent = "Due date or due mileage must be provided.";
        return;
    }

    const reminder = {
        vehicleId: Number(vehicleId),
        title: document.getElementById("reminder-title").value,
        description: document.getElementById("reminder-description").value,
        dueDate: dueDate || null,
        dueMileage: dueMileage ? Number(dueMileage) : null,
        completed: false
    };

    try {
        const isEditing = editingReminderId !== null;

        const url = isEditing
            ? `/api/reminders/${editingReminderId}`
            : `/api/vehicles/${vehicleId}/reminders`;

        const method = isEditing ? "PUT" : "POST";

        const response = await fetch(url, {
            method: method,
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(reminder)
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.message || "Failed to save reminder");
        }

        closeReminderForm();

        await loadAllReminders();
        await loadDashboard();

    } catch (error) {
        errorElement.textContent = error.message;
    }
});