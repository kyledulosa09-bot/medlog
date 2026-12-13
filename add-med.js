let nextBtn = document.querySelector(".next-btn");
let textInput = document.querySelector(".med-input");
let heading = document.querySelector(".form-header h2");

if (nextBtn) {
  nextBtn.addEventListener("click", function () {
    // Steps 1 & 3: Save text inputs
    if (textInput && heading) {
      if (heading.textContent.includes("What Medicine")) {
        localStorage.setItem("temp_medName", textInput.value);
      } else if (heading.textContent.includes("taking it for")) {
        localStorage.setItem("temp_medCondition", textInput.value);
      } else if (textInput.placeholder.includes("No. of Hours")) {
        localStorage.setItem("temp_medFreq", "Every " + textInput.value + " hours");
      }
    }

    // Steps 2 & 4: Save selected choice buttons
   let selectedChoice = document.querySelector(".choice-btn.selected");
    if (selectedChoice && heading) {
      if (heading.textContent.includes("What form")) {
        localStorage.setItem("temp_medForm", selectedChoice.textContent.trim());
      } else if (heading.textContent.includes("How often")) {
        localStorage.setItem("temp_medFreq", selectedChoice.textContent.trim());
      } else if (heading.textContent.includes("How long")) {
        localStorage.setItem("temp_duration", selectedChoice.textContent.trim());
      } else if (heading.textContent.includes("with food")) {
        localStorage.setItem("temp_foodInstr", selectedChoice.textContent.trim());
      }
    }

    // Step 5 & Optional Start Date: Scroll-Wheel Pickers
    let pillInput = document.getElementById("pillInput");
    let wheels = document.querySelectorAll(".wheel-scroll");

    function getWheelValue(wheel) {
      let index = Math.round(wheel.scrollTop / 42);
      let items = wheel.querySelectorAll(".wheel-item");
      return items[index] ? items[index].textContent.trim() : "";
    }

    if (pillInput && wheels.length === 3) {
      // Step 5: Dose Quantity & Time
      localStorage.setItem("temp_medDose", pillInput.value || "1");
      let hour = getWheelValue(wheels[0]);
      let minute = getWheelValue(wheels[1]);
      let ampm = getWheelValue(wheels[2]);
      localStorage.setItem("temp_medTime", hour + ":" + minute + " " + ampm);
    } else if (!pillInput && wheels.length === 3) {
      // Optional Start Date (runs on tSetStartDate.html)
      let day = getWheelValue(wheels[0]);
      let month = getWheelValue(wheels[1]);
      let year = getWheelValue(wheels[2]);
      localStorage.setItem("temp_startDate", month + " " + day + ", " + year);
    }
  });
}

// Optional Extra Notes: Save textarea when clicking SET (runs on unote.html)
let setBtn = document.querySelector(".set-btn");
let notesBox = document.getElementById("otherNotes");

if (setBtn && notesBox) {
  setBtn.addEventListener("click", function () {
    localStorage.setItem("temp_notes", notesBox.value.trim());
  });
}

// Optional Med Image: Read file and show status (runs on upload-image.html)
let medFileInput = document.getElementById("medFileInput");
let fileStatus = document.getElementById("fileStatus");

if (medFileInput && fileStatus) {
  medFileInput.addEventListener("change", function () {
    let file = medFileInput.files[0];
    if (!file) return;

    fileStatus.textContent = "Selected: " + file.name;

    let reader = new FileReader();
    reader.onload = function () {
      localStorage.setItem("temp_medImage", reader.result);
    };
    reader.readAsDataURL(file);
  });
}

// Step 6: Bundle everything together and save when clicking SAVE (runs on step-6.html)
let saveBtn = document.querySelector(".save-btn");

if (saveBtn) {
  saveBtn.addEventListener("click", function () {
    // 1. Grab the existing list of saved medications (or start a new list)
    let medsList = JSON.parse(localStorage.getItem("medlog_meds")) || [];

   let newMed = {
      name: localStorage.getItem("temp_medName") || "Unnamed Med",
      form: localStorage.getItem("temp_medForm") || "Pill",
      condition: localStorage.getItem("temp_medCondition") || "",
      frequency: localStorage.getItem("temp_medFreq") || "Once a Day",
      dose: Number(localStorage.getItem("temp_medDose")) || 1,
      time: localStorage.getItem("temp_medTime") || "8:00 AM",
      startDate: localStorage.getItem("temp_startDate") || "",
      duration: localStorage.getItem("temp_duration") || "",
      foodInstr: localStorage.getItem("temp_foodInstr") || "",
      notes: localStorage.getItem("temp_notes") || "",
      image: localStorage.getItem("temp_medImage") || "",
      remaining: 0,
      total: 0,
      status: "missed"
    };

    // 3. Add it to the list and save to localStorage!
    medsList.push(newMed);
    localStorage.setItem("medlog_meds", JSON.stringify(medsList));
  });
}

