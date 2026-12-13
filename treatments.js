const treatmentList = document.getElementById('treatmentList');
let treatmentDay;
async function showTreatments() {
  const list = document.getElementById('scheduleList');
  treatmentDay = medDay(new Date());
  try {
    const meds = await readMedications();
    const archived = treatmentList.value === 'Archived';
    list.replaceChildren();
    for (const med of meds) {
      if (Boolean(med.endDate && med.endDate < treatmentDay) !== archived) continue;
      const card = document.createElement('div');
      card.className = 'med-card';
      card.textContent = [med.name, med.dose, med.form, archived ? 'Completed ' + med.endDate : med.times.join(' · ')].filter(Boolean).join(' · ');
      list.append(card);
    }
    if (!list.children.length) list.textContent = archived ? 'No completed treatments.' : 'No active medications.';
  } catch { list.textContent = 'Could not load medications.'; }
}
treatmentList.onchange = showTreatments;
window.addEventListener('pageshow', showTreatments);
setInterval(() => { if (medDay(new Date()) !== treatmentDay) showTreatments(); }, 15000);