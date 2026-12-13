const checklist = document.getElementById('scheduleList');
let selectedDay;
let renderNumber = 0;

async function saveStatus(med, date, time, status, reason = '') {
  if (!window.medlogDoseSource || med.id == null) throw new Error('Dose history is not connected yet.');
  await window.medlogDoseSource.save({ medicationId: med.id, date, time, name: med.name,
    dose: med.dose, form: med.form, status, reason, recordedAt: new Date().toISOString() });
}

async function renderChecklist() {
  const date = selectedDay;
  const number = ++renderNumber;
  try {
    const [meds, logs] = await Promise.all([readMedications(),
      readDoseLogs(date)]);
    if (number !== renderNumber) return;
    const doses = meds.flatMap(med => doseTimes(med, date).map(time => ({ med, time })));
    doses.sort((a, b) => a.time.localeCompare(b.time) || a.med.name.localeCompare(b.med.name));
    const drafts = new Map();
    for (const form of checklist.querySelectorAll('.reason-form:not([hidden])')) {
      const input = form.querySelector('input');
      drafts.set(form.dataset.key, {value: input.value, focused: document.activeElement === input,
        start: input.selectionStart, end: input.selectionEnd});
    }
    checklist.replaceChildren();
    const alerts = [];
    let group, lastTime;
    for (const { med, time } of doses) {
      if (time !== lastTime) {
        group = document.createElement('div');
        group.className = 'time-group';
        const heading = document.createElement('h3');
        heading.className = 'time-label';
        heading.textContent = time;
        group.append(heading);
        checklist.append(group);
        lastTime = time;
      }
      const row = document.getElementById('doseCard').content.firstElementChild.cloneNode(true);
      row.querySelector('h4').textContent = med.name;
      row.querySelector('p').textContent = [med.dose, med.form].filter(Boolean).join(' ');
      const log = logs.find(item => item.medicationId === med.id && item.time === time);
      row.querySelector('small').textContent = log ? log.status + ' · Recorded ' + new Date(log.recordedAt).toLocaleString() : 'Scheduled';
      const label = row.querySelector('small');
      if (log?.reason) label.textContent += ' · Reason: ' + log.reason;
      if (!log) {
        const minutes = Math.floor((Date.now() - new Date(date + 'T' + time).getTime()) / 60000);
        if (minutes >= 0) {
          label.textContent = minutes < 15 ? 'Due now' : 'Late · Dose not recorded';
          label.className = 'dose-reminder';
          if (date === medDay(new Date())) alerts.push(med.name + ' (' + time + ') ' + (minutes < 15 ? 'due now' : 'late'));
        }
      }
      const editor = row.querySelector('.reason-form');
      editor.dataset.key = JSON.stringify([med.id, date, time]);
      const input = editor.querySelector('input');
      const buttons = row.querySelectorAll('.dose-actions button');
      async function record(status, reason) {
        const controls = row.querySelectorAll('button');
        controls.forEach(button => { button.disabled = true; });
        try {
          await saveStatus(med, date, time, status, reason);
        } catch {
          controls.forEach(button => { button.disabled = false; });
          alert(window.medlogDoseSource ? 'Could not save the dose status. Please try again.' : 'Dose history is not connected yet.');
          return;
        }
        editor.hidden = true;
        await renderChecklist();
      }
      editor.onsubmit = event => {
        event.preventDefault();
        if (!editor.querySelector('button').disabled) record('Missed', input.value.trim());
      };
      for (const button of buttons) {
        const status = button.textContent;
        const active = log?.status === status;
        button.setAttribute('aria-pressed', active);
        button.classList.toggle(status.toLowerCase(), active);
        if (active && status === 'Missed') button.textContent = 'Edit reason';
        if (status === 'Missed') button.setAttribute('aria-expanded', 'false');
        button.disabled = date > medDay(new Date());
        button.onclick = async () => {
          if (active && status === 'Taken') return;
          if (status === 'Missed') {
            editor.hidden = !editor.hidden;
            button.setAttribute('aria-expanded', String(!editor.hidden));
            if (!editor.hidden) {
              input.value = log?.reason || '';
              input.focus();
            }
            return;
          }
          await record(status, '');
        };
      }
      group.append(row);
      const draft = drafts.get(editor.dataset.key);
      if (draft) {
        editor.hidden = false;
        buttons[1].setAttribute('aria-expanded', 'true');
        input.value = draft.value;
        if (draft.focused) {
          input.focus({preventScroll:true});
          input.setSelectionRange(draft.start, draft.end);
        }
      }
    }
    const banner = document.getElementById('doseAlert');
    const message = alerts.join(' · ');
    if (banner.textContent !== message) banner.textContent = message;
    banner.classList.toggle('dose-reminder', Boolean(message));
    if (!doses.length) checklist.textContent = 'No doses scheduled for this date.';
  } catch {
    if (number === renderNumber) checklist.textContent = 'Could not load the daily checklist. Refresh to try again.';
  }
}

weekStrip(document.getElementById('daysGrid'), document.getElementById('todayLabel'), date => {
  selectedDay = date;
  renderChecklist();
});
window.addEventListener('pageshow', event => { if (event.persisted) renderChecklist(); });

let checklistDay = medDay(new Date());
function refreshReminders() {
  if (document.hidden || checklist.querySelector('.reason-form button:disabled')) return;
  const today = medDay(new Date());
  if (today !== checklistDay && !new URLSearchParams(location.search).has('date')) { location.reload(); return; }
  checklistDay = today;
  renderChecklist();
}
setInterval(refreshReminders, 15000);
document.addEventListener('visibilitychange', refreshReminders);