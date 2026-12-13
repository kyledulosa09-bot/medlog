// ==========================================
// MEDLOG - DAILY CHECKLIST & MEDICATION MANAGEMENT
// ==========================================

const MEDICATION_KEY = "myMedications";
const STATUS_KEY = "medicationStatus";

let checklistSelectedDate = new Date();

// Get medications
function getMedications() {
    return JSON.parse(localStorage.getItem(MEDICATION_KEY)) || [];
}

// Get medication statuses
function getStatuses() {
    return JSON.parse(localStorage.getItem(STATUS_KEY)) || {};
}

// Save statuses
function saveStatuses(statuses) {
    localStorage.setItem(
        STATUS_KEY,
        JSON.stringify(statuses)
    );
}

// Format date
function formatDate(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

// Check whether medication is scheduled
function isScheduled(medication, date) {

    if (medication.active === false) return false;

    const schedule = medication.recurrence || {};

    const selected = formatDate(date);

    if (
        schedule.startDate &&
        selected < schedule.startDate
    ) return false;

    if (
        schedule.endDate &&
        selected > schedule.endDate
    ) return false;

    const type = (schedule.type || "daily").toLowerCase();

    // Specific days
    if (
        type === "specific-days" ||
        type === "specific days" ||
        type === "weekly"
    ) {
        const days = schedule.days || [];

        const weekdays = [
            "Sunday", "Monday", "Tuesday",
            "Wednesday", "Thursday", "Friday", "Saturday"
        ];

        const today = weekdays[date.getDay()];

        return days.includes(today) ||
               days.includes(today.toLowerCase());
    }

    // Daily or every X hours
    return true;
}

// Display selected date
function displayDate() {

    const dateDisplay = document.getElementById("checklistSelectedDate");

    if (dateDisplay) {
        dateDisplay.textContent =
            checklistSelectedDate.toDateString();
    }

    displayWeek();
    displayDailyBoard();
}

// Previous and next dates
function changeDate(days) {

    checklistSelectedDate.setDate(
        checklistSelectedDate.getDate() + days
    );

    displayDate();
}

// Display weekly calendar
function displayWeek() {

    const weekStrip = document.getElementById("weekStrip");

    if (!weekStrip) return;

    weekStrip.innerHTML = "";

    const startDate = new Date(checklistSelectedDate);

    startDate.setDate(
        checklistSelectedDate.getDate() - checklistSelectedDate.getDay()
    );

    for (let i = 0; i < 7; i++) {

        const date = new Date(startDate);

        date.setDate(startDate.getDate() + i);

        const button = document.createElement("button");

        button.type = "button";

        button.innerHTML = `
            <span>
                ${date.toLocaleDateString("en-US", {
                    weekday: "short"
                })}
            </span>

            <strong>${date.getDate()}</strong>
        `;

        if (
            formatDate(date) === formatDate(checklistSelectedDate)
        ) {
            button.classList.add("active");
        }

        button.addEventListener("click", function() {
            checklistSelectedDate = date;
            displayDate();
        });

        weekStrip.appendChild(button);
    }
}

// Update TAKEN or MISSED status
function updateStatus(id, status) {

    const statuses = getStatuses();

    const key = `${formatDate(checklistSelectedDate)}_${id}`;

    statuses[key] = {
        status: status,
        timestamp: new Date().toLocaleString()
    };

    saveStatuses(statuses);

    displayDailyBoard();
}

// Display daily medication board
function displayDailyBoard() {

    const board = document.getElementById("dailyBoard");

    if (!board) return;

    board.innerHTML = "";

    const medications = getMedications().filter(med =>
        isScheduled(med, checklistSelectedDate)
    );

    const statuses = getStatuses();

    const periods = [
        "Morning",
        "Afternoon",
        "Evening"
    ];

    periods.forEach(period => {

        const section = document.createElement("section");

        const heading = document.createElement("h3");

        heading.textContent = period;

        section.appendChild(heading);

        const filtered = medications.filter(med =>
            (med.time || "Morning").toLowerCase() ===
            period.toLowerCase()
        );

        if (filtered.length === 0) {

            const empty = document.createElement("p");

            empty.textContent = "No medications scheduled.";

            section.appendChild(empty);
        }

        filtered.forEach(med => {

            const key =
                `${formatDate(checklistSelectedDate)}_${med.id}`;

            const record = statuses[key];

            const item = document.createElement("div");

            item.className = "medication-item";

            const details = document.createElement("div");

            const name = document.createElement("strong");

            name.textContent = med.name;

            const dosage = document.createElement("p");

            dosage.textContent = med.dosage;

            const status = document.createElement("p");

            status.textContent = record
                ? `${record.status} - ${record.timestamp}`
                : "Not marked yet";

            details.append(name, dosage, status);

            const taken = document.createElement("button");

            taken.textContent = "TAKEN";

            taken.addEventListener("click", function() {
                updateStatus(med.id, "TAKEN");
            });

            const missed = document.createElement("button");

            missed.textContent = "MISSED";

            missed.addEventListener("click", function() {
                updateStatus(med.id, "MISSED");
            });

            item.append(details, taken, missed);

            section.appendChild(item);
        });

        board.appendChild(section);
    });
}

// ==========================================
// MEDICATION DIRECTORY
// ==========================================

// Display medication directory
function displayMedications() {

    const list = document.getElementById("medicationList");

    if (!list) return;

    const search = document.getElementById("searchMedication")
        ?.value.toLowerCase() || "";

    const filter = document.getElementById("timeFilter")
        ?.value || "All";

    const medications = getMedications();

    const filtered = medications.filter(med => {

        const matchesName =
            med.name.toLowerCase().includes(search);

        const matchesTime =
            filter === "All" ||
            (med.time || "Morning") === filter;

        return matchesName && matchesTime;
    });

    list.innerHTML = "";

    if (filtered.length === 0) {

        list.innerHTML = "<p>No medications found.</p>";

        return;
    }

    filtered.forEach(med => {

        const card = document.createElement("div");

        card.className = "medication-card";

        const name = document.createElement("h3");

        name.textContent = med.name;

        const dosage = document.createElement("p");

        dosage.textContent = "Dosage: " + med.dosage;

        const time = document.createElement("p");

        time.textContent = "Time: " + (med.time || "Morning");

        const edit = document.createElement("button");

        edit.textContent = "Edit";

        edit.addEventListener("click", function() {
            editMedication(med.id);
        });

        const remove = document.createElement("button");

        remove.textContent = "Delete";

        remove.addEventListener("click", function() {
            deleteMedication(med.id);
        });

        card.append(name, dosage, time, edit, remove);

        list.appendChild(card);
    });
}

// Edit medication
function editMedication(id) {

    const medications = getMedications();

    const medication = medications.find(med =>
        med.id === id
    );

    if (!medication) return;

    const newName = prompt(
        "Medication name:",
        medication.name
    );

    if (newName === null) return;

    const newDosage = prompt(
        "Dosage:",
        medication.dosage
    );

    if (newDosage === null) return;

    const newTime = prompt(
        "Time (Morning, Afternoon, Evening):",
        medication.time || "Morning"
    );

    if (newTime === null) return;

    const validTimes = [
        "Morning",
        "Afternoon",
        "Evening"
    ];

    if (
        !newName.trim() ||
        !newDosage.trim() ||
        !validTimes.includes(newTime.trim())
    ) {
        alert("Please enter valid information.");
        return;
    }

    medication.name = newName.trim();
    medication.dosage = newDosage.trim();
    medication.time = newTime.trim();

    localStorage.setItem(
        MEDICATION_KEY,
        JSON.stringify(medications)
    );

    displayMedications();
    displayDailyBoard();
}

// Delete medication
function deleteMedication(id) {

    if (!confirm("Are you sure you want to delete this medication?")) {
        return;
    }

    const medications = getMedications().filter(med =>
        med.id !== id
    );

    localStorage.setItem(
        MEDICATION_KEY,
        JSON.stringify(medications)
    );

    // Remove its saved statuses
    const statuses = getStatuses();

    Object.keys(statuses).forEach(key => {

        if (key.endsWith(`_${id}`)) {
            delete statuses[key];
        }
    });

    saveStatuses(statuses);

    displayMedications();
    displayDailyBoard();
}

// ==========================================
// INITIALIZE
// ==========================================

document.addEventListener("DOMContentLoaded", function() {

    document.getElementById("previousDate")
        ?.addEventListener("click", () => changeDate(-1));

    document.getElementById("nextDate")
        ?.addEventListener("click", () => changeDate(1));

    document.getElementById("searchMedication")
        ?.addEventListener("input", displayMedications);

    document.getElementById("timeFilter")
        ?.addEventListener("change", displayMedications);

    displayDate();
    displayMedications();

});

// Make functions accessible to HTML
window.changeDate = changeDate;
window.displayDate = displayDate;
window.displayMedications = displayMedications;