
// ==========================================
// MEDLOG - ADD MEDICATION & SCHEDULE BUILDER
// ==========================================

const DRAFT_KEY = "medicationDraft";
const MEDICATION_KEY = "myMedications";

// Get saved draft
function getDraft() {
    return JSON.parse(localStorage.getItem(DRAFT_KEY)) || {};
}

// Save draft
function saveDraft(draft) {
    localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
}

// Get saved medications
function getMedications() {
    return JSON.parse(localStorage.getItem(MEDICATION_KEY)) || [];
}

// Automatically save form inputs
function saveFormInputs() {
    const draft = getDraft();

    document.querySelectorAll(
        "input[name], select[name], textarea[name]"
    ).forEach(field => {

        if (field.type === "radio" && !field.checked) return;

        if (field.type === "checkbox") {
            draft[field.name] = field.checked;
        } else if (field.type === "radio") {
            draft[field.name] = field.value;
        } else if (field.type !== "file") {
            draft[field.name] = field.value;
        }
    });

    saveDraft(draft);
}

// Restore previous inputs
function restoreFormInputs() {
    const draft = getDraft();

    document.querySelectorAll(
        "input[name], select[name], textarea[name]"
    ).forEach(field => {

        if (!(field.name in draft)) return;

        if (field.type === "checkbox") {
            field.checked = draft[field.name];
        } else if (field.type === "radio") {
            field.checked = field.value === draft[field.name];
        } else if (field.type !== "file") {
            field.value = draft[field.name];
        }
    });
}

// Save whenever the user types or changes a field
document.addEventListener("input", saveFormInputs);
document.addEventListener("change", saveFormInputs);

// Navigate to next step
function nextStep(url) {
    saveFormInputs();
    window.location.href = url;
}

// Navigate to previous step
function previousStep(url) {
    saveFormInputs();
    window.location.href = url;
}

// Convert selected days into an array
function getSelectedDays(value) {
    if (Array.isArray(value)) return value;
    if (!value) return [];

    return value.split(",").map(day => day.trim()).filter(Boolean);
}

// Create medication record
function createMedication() {
    const draft = getDraft();

    const medication = {
        id: Date.now().toString(),

        name: draft.medicationName || "",
        dosage: draft.dosage || "",

        time: draft.timeOfDay || "Morning",

        instructions: draft.instructions || "",

        recurrence: {
            type: draft.recurrenceType || "daily",

            days: getSelectedDays(
                draft.daysOfWeek || ""
            ),

            everyHours: Number(draft.everyHours) || null,

            startDate: draft.startDate || "",
            endDate: draft.endDate || ""
        },

        createdAt: new Date().toISOString(),
        active: true
    };

    return medication;
}

// Final save button
function finishMedication() {

    saveFormInputs();

    const medication = createMedication();

    // Validate required information
    if (!medication.name.trim()) {
        alert("Please enter a medication name.");
        return;
    }

    if (!medication.dosage.trim()) {
        alert("Please enter the dosage.");
        return;
    }

    if (!medication.recurrence.startDate) {
        alert("Please select a start date.");
        return;
    }

    if (
        medication.recurrence.endDate &&
        medication.recurrence.endDate < medication.recurrence.startDate
    ) {
        alert("End date cannot be earlier than start date.");
        return;
    }

    // Save medication
    const medications = getMedications();

    medications.push(medication);

    localStorage.setItem(
        MEDICATION_KEY,
        JSON.stringify(medications)
    );

    // Clear draft after successful saving
    localStorage.removeItem(DRAFT_KEY);

    alert("Medication successfully saved!");

    window.location.href = "My%20Meds.html";
}

// Restore inputs when page loads
document.addEventListener("DOMContentLoaded", function() {
    restoreFormInputs();
});

// Make functions accessible to HTML
window.saveFormInputs = saveFormInputs;
window.nextStep = nextStep;
window.previousStep = previousStep;
window.finishMedication = finishMedication;
