// 1. SAVE EVERYTHING FROM create_acc.html
function saveProfile() {
  localStorage.setItem("userName", document.getElementById("full-name").value);
  localStorage.setItem("userAge", document.getElementById("age").value);
  localStorage.setItem("userBirthday", document.getElementById("birthday").value);
  localStorage.setItem("userBlood", document.getElementById("blood-type").value);

  localStorage.setItem("userDoctor", document.getElementById("doctor").value);
  localStorage.setItem("userClinic", document.getElementById("clinic").value);
  localStorage.setItem("userDoctorPhone", document.getElementById("doctor-contact").value);

  localStorage.setItem("userPrimary", document.getElementById("primary-contact").value);
  localStorage.setItem("userPhone", document.getElementById("phone").value);
  localStorage.setItem("userSecondary", document.getElementById("secondary-contact").value);

  localStorage.setItem("userAllergy1", document.getElementById("allergy1").value);
  localStorage.setItem("userAllergy2", document.getElementById("allergy2").value);
  localStorage.setItem("userAllergy3", document.getElementById("allergy3").value);

  localStorage.setItem("userCond1", document.getElementById("condition1").value);
  localStorage.setItem("userCond2", document.getElementById("condition2").value);
  localStorage.setItem("userCond3", document.getElementById("condition3").value);

  window.location.href = "zAccount.html";
}

// 2. DISPLAY ON zAccount.html
if (document.getElementById("name")) {
  let name = localStorage.getItem("userName");
  let age = localStorage.getItem("userAge");
  let bday = localStorage.getItem("userBirthday");
  let blood = localStorage.getItem("userBlood");

  if (name) {
    document.getElementById("name").textContent = "Welcome, " + name;
    document.getElementById("avatar").textContent = name[0].toUpperCase();
  }

  if (age || bday) {
    document.getElementById("ageDob").textContent = (age || "??") + " years old • DOB: " + (bday || "??");
  }

  if (blood) {
    document.getElementById("blood-type").textContent = blood;
  }

  // Doctor
  let doctor = localStorage.getItem("userDoctor");
  let clinic = localStorage.getItem("userClinic");
  let docPhone = localStorage.getItem("userDoctorPhone");
  if (doctor || clinic) {
    document.getElementById("doctor").textContent = (doctor || "Dr. Name") + " • " + (clinic || "Clinic / Hospital");
  }
  if (docPhone) {
    document.getElementById("doctor-contact").textContent = docPhone;
  }

  // Emergency
  let primary = localStorage.getItem("userPrimary");
  let phone = localStorage.getItem("userPhone");
  let secondary = localStorage.getItem("userSecondary");
  if (primary) {
    document.getElementById("primary").textContent = primary;
  }
  if (phone) {
    document.getElementById("phone").textContent = phone;
  }
  if (secondary) {
    document.getElementById("secondary").textContent = secondary;
  }

  // Conditions
  let conditions = [
    localStorage.getItem("userCond1"),
    localStorage.getItem("userCond2"),
    localStorage.getItem("userCond3")
  ].filter(Boolean);
  if (conditions.length > 0) {
    document.getElementById("conditions").textContent = conditions.join(", ");
  }

  // Allergies
  let allergies = [
    localStorage.getItem("userAllergy1"),
    localStorage.getItem("userAllergy2"),
    localStorage.getItem("userAllergy3")
  ].filter(Boolean);
  if (allergies.length > 0) {
    document.getElementById("Allergy").innerHTML = allergies
      .map(item => '<span class="allergy-pill">' + item + '</span>')
      .join("");
  }
}

// 3. UPLOAD & PREVIEW PHOTO ON create_acc.html
let photoInput = document.getElementById("upload-photo");
let photoPreview = document.getElementById("profile-pic");

if (photoInput && photoPreview) {
  let savedPhoto = localStorage.getItem("userPhoto");
  if (savedPhoto) {
    photoPreview.innerHTML = '<img src="' + savedPhoto + '" style="width:100%; height:100%; object-fit:cover; border-radius:50%;">';
  }

  photoInput.addEventListener("change", function () {
    let file = this.files[0];
    if (file) {
      let reader = new FileReader();
      reader.onload = function (e) {
        let imageData = e.target.result;
        localStorage.setItem("userPhoto", imageData);
        photoPreview.innerHTML = '<img src="' + imageData + '" style="width:100%; height:100%; object-fit:cover; border-radius:50%;">';
      };
      reader.readAsDataURL(file);
    }
  });
}

// 4. zAccount.html AVATAR
let savedPhoto = localStorage.getItem("userPhoto");
if (savedPhoto && document.getElementById("avatar")) {
  document.getElementById("avatar").innerHTML = '<img src="' + savedPhoto + '" style="width:100%; height:100%; object-fit:cover; border-radius:50%;">';
}

// 5. qrrrrrrrr codeeee
let qrImg = document.getElementById("qr-code");
if (qrImg) {
  let qrName = localStorage.getItem("userName") || "Patient";
  let qrBlood = localStorage.getItem("userBlood") || "Unknown";
  let qrAllergies = [
    localStorage.getItem("userAllergy1"),
    localStorage.getItem("userAllergy2"),
    localStorage.getItem("userAllergy3")
  ].filter(Boolean).join(", ") || "None";
  let qrConditions = [
    localStorage.getItem("userCond1"),
    localStorage.getItem("userCond2"),
    localStorage.getItem("userCond3")
  ].filter(Boolean).join(", ") || "None";
  let qrEmergency = localStorage.getItem("userPrimary") || "Not listed";
  let qrPhone = localStorage.getItem("userPhone") || "Not listed";

  let emergencyText =
    "MEDLOG EMERGENCY ID\n" +
    "Name: " + qrName + "\n" +
    "Blood Type: " + qrBlood + "\n" +
    "Allergies: " + qrAllergies + "\n" +
    "Conditions: " + qrConditions + "\n" +
    "Emergency Contact: " + qrEmergency + " (" + qrPhone + ")";

  qrImg.src =
    "https://api.qrserver.com/v1/create-qr-code/?size=150x150&color=2e0e71&bgcolor=f4f1fa&data=" +
    encodeURIComponent(emergencyText);
}

// 6. SIDEBARRRR
if (document.getElementById("sideName")) {
  let name = localStorage.getItem("userName");
  let age = localStorage.getItem("userAge");
  let photo = localStorage.getItem("userPhoto");

  if (name) {
    document.getElementById("sideName").textContent = name;
    if (!photo && document.getElementById("sideAvatar")) {
      document.getElementById("sideAvatar").textContent = name[0].toUpperCase();
    }
  }

  if (photo && document.getElementById("sideAvatar")) {
    document.getElementById("sideAvatar").innerHTML =
      '<img src="' + photo + '" style="width:100%; height:100%; object-fit:cover; border-radius:50%;">';
  }

  if (age && document.getElementById("sideAge")) {
    document.getElementById("sideAge").textContent = "Age: " + age;
  }

  let cond1 = localStorage.getItem("userCond1");
  let cond2 = localStorage.getItem("userCond2");
  let cond3 = localStorage.getItem("userCond3");

  if (cond1) {
    document.getElementById("sideCond1").textContent = cond1;
  } else {
    document.getElementById("sideCond1").style.display = "none";
  }

  if (cond2) {
    document.getElementById("sideCond2").textContent = cond2;
  } else {
    document.getElementById("sideCond2").style.display = "none";
  }

  if (cond3) {
    document.getElementById("sideCond3").textContent = cond3;
  } else {
    document.getElementById("sideCond3").style.display = "none";
  }
}