// 0. Load and render all saved medications on stock.html
function renderStockPage() {
  let medsList = JSON.parse(localStorage.getItem("medlog_meds")) || [];
  let container = document.getElementById("medications");
  let dropdown = document.querySelector("#medsStock .dropdown");
  let addMedCard = document.querySelector(".med3");

  if (!container) return;

  // Clear previously rendered dynamic cards (keep the "Add a Med" card)
  container.querySelectorAll(".dynamic-med").forEach(card => card.remove());
  if (dropdown) dropdown.innerHTML = "";

  medsList.forEach(function (med, index) {
    let remaining = Number(med.remaining) || 0;
    let total = Number(med.total) || remaining || 1;
    let percent = Math.round((remaining / total) * 100);

    // Determine LOW / OK / HIGH badge text and color
    let badgeText = "LOW";
    let badgeColor = "#8b0000";
    if (remaining > 0 && percent > 60) {
      badgeText = "HIGH";
      badgeColor = "#0e6b00";
    } else if (remaining > 0 && percent > 25) {
      badgeText = "OK";
      badgeColor = "#b36b00";
    }

    // Create the medication card matching your CSS (.meds.med1)
    let card = document.createElement("div");
    card.className = "meds med1 dynamic-med";
    card.innerHTML = `
      <div class="medInfo">
        <h4>${med.name}</h4>
        <p>${remaining} pill(s) left</p>
      </div>
      <span class="status" style="background-color: ${badgeColor};">${badgeText}</span>
    `;

    // Insert right before the "Add a Med" (.med3) card
    container.insertBefore(card, addMedCard);

    // Add this medicine to the Refill popup dropdown
    if (dropdown) {
      let option = document.createElement("option");
      option.value = index;
      option.textContent = med.name;
      dropdown.appendChild(option);
    }
  });
}

renderStockPage();

// 1. For refill button and number box in stock.html
let refillBtn = document.querySelector(".refillBtn"); 
let amountInput = document.querySelector(".amount");   
let dialogBox = document.getElementById("medsStock");

// 2. For the refill button click event
if (refillBtn) {
  refillBtn.addEventListener("click", function () {
    // Will put what is currently saved (0 if nothing) in the input box
    let CurrentPills = Number(localStorage.getItem("pillCount")) || 0; 

    // Get the value from the input box
    let AddedPills = Number(amountInput.value) || 0;

    // Update the selected medication in medlog_meds
    let medsList = JSON.parse(localStorage.getItem("medlog_meds")) || [];
    let dropdown = document.querySelector("#medsStock .dropdown");

    if (medsList.length > 0 && dropdown) {
      let idx = Number(dropdown.value) || 0;
      medsList[idx].remaining = (Number(medsList[idx].remaining) || 0) + AddedPills;
      medsList[idx].total = (Number(medsList[idx].total) || 0) + AddedPills;
      localStorage.setItem("medlog_meds", JSON.stringify(medsList));
      renderStockPage();
    }

    // Calculate the new total (fallback)
    let NewTotal = CurrentPills + AddedPills;
    localStorage.setItem("pillCount", NewTotal); 
    localStorage.setItem("totalPills", NewTotal);

    updateDisplayStock(); 
    amountInput.value = "";
    dialogBox.close();
  });
}

// 3. To show the current pill count on the stock.html page
function updateDisplayStock() {
  let medsList = JSON.parse(localStorage.getItem("medlog_meds")) || [];
  let dropdown = document.querySelector("#medsStock .dropdown");
  if (medsList.length > 0 && dropdown) {
    let idx = Number(dropdown.value) || 0;
    let rem = Number(medsList[idx].remaining) || 0;
    let popupText = document.querySelector("#medsStock p");
    if (popupText) {
      popupText.textContent = "You currently have " + rem + " pills in stock.";
    }
    return;
  }

  let savedPills = Number(localStorage.getItem("pillCount")) || 0;

  // pop up part
  let popupText = document.querySelector("#medsStock p"); 
  if (popupText) {
    popupText.textContent = "You currently have " + savedPills + " pills in stock.";
  }

  // for medication card ("_ pills left" part)
  let cardText = document.querySelector(".med1 .medInfo p"); 
  if (cardText) {
    cardText.textContent = savedPills + " pill(s) left";
  }
}

updateDisplayStock();

// Update popup pill count when switching medicines in the dropdown
let stockDropdown = document.querySelector("#medsStock .dropdown");
if (stockDropdown) {
  stockDropdown.addEventListener("change", updateDisplayStock);
}

// 4. Subtract dose quantity when clicking the STATUS badge on MY Meds.html / Post-sign-in.html
document.addEventListener("click", function (e) {
  let badge = e.target.closest(".status");
  if (!badge) return;

  // Only run if this badge is on the schedule/meds page (not the stock.html badge)
  if (badge.closest(".meds")) return;

  let medsList = JSON.parse(localStorage.getItem("medlog_meds")) || [];
  let currentPills = Number(localStorage.getItem("pillCount")) || 0;

  // Match the clicked row to its medication in medlog_meds (by data-index or name)
  let row = badge.closest("tr, .med-card, .schedule-item, .med-item");
  let medIndex = badge.dataset.index !== undefined ? Number(badge.dataset.index) : -1;
  if (medIndex === -1 && row) {
    medIndex = medsList.findIndex(m => row.textContent.includes(m.name));
  }

  let doseAmount = (medIndex >= 0 && medsList[medIndex]) ? (Number(medsList[medIndex].dose) || 1) : 1;

  if (badge.textContent.trim() !== "TAKEN") {
    // Mark as TAKEN and subtract the dose quantity (don't go below 0)
    badge.textContent = "TAKEN";
    badge.classList.remove("missed");
    badge.classList.add("taken");

    if (medIndex >= 0 && medsList[medIndex]) {
      medsList[medIndex].remaining = Math.max(0, (Number(medsList[medIndex].remaining) || 0) - doseAmount);
      medsList[medIndex].status = "taken";
      localStorage.setItem("medlog_meds", JSON.stringify(medsList));
    }

    let newTotal = Math.max(0, currentPills - doseAmount);
    localStorage.setItem("pillCount", newTotal);
  } else {
    // Undo if clicked again: mark as MISSED and put the dose quantity back
    badge.textContent = "MISSED";
    badge.classList.remove("taken");
    badge.classList.add("missed");

    if (medIndex >= 0 && medsList[medIndex]) {
      medsList[medIndex].remaining = (Number(medsList[medIndex].remaining) || 0) + doseAmount;
      medsList[medIndex].status = "missed";
      localStorage.setItem("medlog_meds", JSON.stringify(medsList));
    }

    let newTotal = currentPills + doseAmount;
    localStorage.setItem("pillCount", newTotal);
  }
});

// 5. Update the LOW / OK / HIGH badge on stock.html (fallback for static card)
let savedPills = Number(localStorage.getItem("pillCount")) || 0;
let totalPills = Number(localStorage.getItem("totalPills")) || savedPills || 1;
let percent = Math.round((savedPills / totalPills) * 100);
let statusBadge = document.querySelector(".med1 .status");

if (statusBadge && !statusBadge.closest(".dynamic-med")) {
  if (percent <= 25) {
    statusBadge.textContent = "LOW";
    statusBadge.style.backgroundColor = "#8b0000";
  } else if (percent <= 60) {
    statusBadge.textContent = "OK";
    statusBadge.style.backgroundColor = "#b36b00";
  } else {
    statusBadge.textContent = "HIGH";
    statusBadge.style.backgroundColor = "#0e6b00";
  }
}

let medsStockBtn = document.getElementById("medsStockBtn");
if (medsStockBtn && dialogBox) {
  medsStockBtn.onclick = function showModal() {
    updateDisplayStock();
    dialogBox.showModal();
  };
}

let closeBtn = document.getElementById("closeBtn");
if (closeBtn && dialogBox) {
  closeBtn.onclick = function closeModal() {
    dialogBox.close();
  };
}