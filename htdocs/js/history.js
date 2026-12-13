const grid = document.querySelector('.days-grid');
const period = document.getElementById('period');
const dateInput = document.getElementById('reportDate');
const medicine = document.getElementById('medicine');
const download = document.getElementById('download');
let anchor = new Date();
let medications = [];
let logs = [];
let byDate = new Map();

function dated(offset, day) {
  return new Date(anchor.getFullYear(), anchor.getMonth() + offset, day, 12);
}

function dosesOn(date) {
  const saved = byDate.get(date) || [];
  const doses = saved.slice();
  for (const med of medications) {
    for (const time of doseTimes(med, date)) {
      if (!saved.some(log => log.medicationId === med.id && log.time === time)) {
        doses.push({ medicationId: med.id, name: med.name, time, date, status: 'Scheduled' });
      }
    }
  }
  return doses.sort((a,b) => a.time.localeCompare(b.time) || a.name.localeCompare(b.name));
}

function renderCalendar() {
  document.querySelector('.month-title').textContent = anchor.toLocaleDateString('en-US', {month:'long', year:'numeric'});
  grid.replaceChildren();
  const first = 1 - dated(0, 1).getDay();
  const last = dated(1, 0);
  for (let i = first; i <= last.getDate() + 6 - last.getDay(); i++) {
    const day = dated(0, i);
    const date = medDay(day);
    const cell = document.createElement('div');
    cell.className = 'day-cell';
    cell.classList.toggle('other-month', day.getMonth() !== anchor.getMonth());
    cell.classList.toggle('today', date === medDay(new Date()));
    const number = document.createElement('span');
    number.className = 'day-num';
    number.textContent = day.getDate();
    cell.append(number);
    for (const dose of dosesOn(date)) {
      const chip = document.createElement('div');
      chip.className = 'med-chip ' + (dose.status === 'Scheduled' ? 'upcoming' : dose.status.toLowerCase());
      chip.textContent = dose.time + ' ' + dose.name + ' · ' + dose.status;
      cell.append(chip);
    }
    grid.append(cell);
  }
}

function renderReport() {
  if (!dateInput.value) return;
  anchor = new Date(dateInput.value + 'T12:00');
  const weekly = period.value === 'Weekly';
  const start = weekly ? dated(0, anchor.getDate() - anchor.getDay()) : dated(0, 1);
  const end = weekly ? dated(0, anchor.getDate() - anchor.getDay() + 6) : dated(1, 0);
  const formatDate = day => day.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  document.getElementById('reportRange').textContent = formatDate(start) + ' to ' + formatDate(end);
  const body = document.querySelector('.day-section tbody');
  body.replaceChildren();
  const counts = {Taken: 0, Missed: 0, Scheduled: 0};
  for (const day = new Date(start); day <= end; day.setDate(day.getDate() + 1)) {
    const doses = dosesOn(medDay(day)).filter(dose => !medicine.value || dose.medicationId === medicine.value);
    for (const dose of doses) {
      counts[dose.status]++;
      const row = body.insertRow();
      for (const value of [formatDate(day), dose.name, dose.time, dose.status, dose.reason || '']) row.insertCell().textContent = value;
    }
  }
  if (!body.rows.length) {
    const cell = body.insertRow().insertCell();
    cell.colSpan = 5;
    cell.textContent = 'No medication history for this period.';
  }
  const recorded = counts.Taken + counts.Missed;
  const adherence = recorded ? Math.round(100 * counts.Taken / recorded) + '% taken among recorded doses' : 'No recorded doses';
  document.getElementById('counts').textContent = medDay(start) + ' – ' + medDay(end) + ' · ' + Object.entries(counts).map(([key,n]) => n + ' ' + key.toLowerCase()).join(' · ') + ' · ' + adherence;
}

function exportRows() {
  const doses = new Map();
  const key = dose => JSON.stringify([dose.medicationId, dose.date, dose.time]);
  for (const log of logs) doses.set(key(log), log);
  const periodEnd = period.value === 'Weekly' ? dated(0, anchor.getDate() - anchor.getDay() + 6) : dated(1, 0);
  for (const med of medications) {
    const end = med.endDate || [medDay(new Date()), medDay(periodEnd), med.startDate].sort().pop();
    const day = new Date(med.startDate + 'T12:00');
    for (let date = medDay(day); date <= end; date = medDay(day)) {
      for (const time of doseTimes(med, date)) {
        const dose = { ...med, medicationId: med.id, time, date, status: 'Scheduled' };
        if (!doses.has(key(dose))) doses.set(key(dose), dose);
      }
      day.setDate(day.getDate() + 1);
    }
  }
  return [...doses.values()].sort((a,b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time) || a.name.localeCompare(b.name))
    .map(d => [d.date, d.time, d.name, d.dose, d.form, d.status, d.reason || '', d.recordedAt || '']);
}

const columns = ['Dose date', 'Scheduled time', 'Medication name', 'Dose quantity', 'Medication form', 'Dose status', 'Reason for missed dose', 'Recorded at (UTC)'];

async function downloadHistory() {
  download.disabled = true;
  try {
    const book = new ExcelJS.Workbook();
    const sheet = book.addWorksheet('Medication history', { views: [{ state: 'frozen', ySplit: 1 }] });
    const widths = [17, 19, 32, 17, 22, 17, 42, 27];
    sheet.columns = columns.map((header, i) => ({ header, width: widths[i] }));
    sheet.autoFilter = 'A1:H1';
    const fill = color => ({ type: 'pattern', pattern: 'solid', fgColor: { argb: color } });
    const header = sheet.getRow(1);
    header.height = 26;
    header.eachCell(cell => {
      cell.fill = fill('FF492875');
      cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
      cell.alignment = { vertical: 'middle' };
    });
    const colors = { Taken: 'FFCDEDD7', Missed: 'FFFFD8D0', Scheduled: 'FFE6E1F4' };
    for (const values of exportRows()) {
      const [date, time, name, quantity, form, status, reason, stamp] = values;
      const row = sheet.addRow([new Date(date + 'T00:00:00Z'), time, name, quantity, form, status, reason,
        stamp ? new Date(stamp) : null]);
      row.getCell(1).numFmt = 'yyyy-mm-dd';
      row.getCell(8).numFmt = 'yyyy-mm-dd hh:mm:ss';
      row.getCell(6).fill = fill(colors[status]);
      row.getCell(6).font = { bold: true };
      row.getCell(7).alignment = { wrapText: true };
    }
    const data = await book.xlsx.writeBuffer();
    const url = URL.createObjectURL(new Blob([data], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'medication-history-' + medDay(new Date()) + '.xlsx';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  } catch {
    alert('Could not download the workbook. Refresh and try again.');
  } finally { download.disabled = false; }
}

if (grid) {
  document.querySelectorAll('.nav-arrow').forEach((button,i) => {
    button.onclick = () => { anchor = dated(i ? 1 : -1, 1); renderCalendar(); };
  });
  document.querySelector('.today-btn').onclick = () => { anchor = new Date(); renderCalendar(); };
} else {
  dateInput.value = medDay(anchor);
  period.onchange = dateInput.onchange = medicine.onchange = renderReport;
  download.onclick = downloadHistory;
}

window.addEventListener('pageshow', async () => {
  try {
    [medications, logs] = await Promise.all([readMedications(), readDoseLogs()]);
    logs.sort((a,b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time) || a.name.localeCompare(b.name));
    byDate = new Map();
    for (const log of logs) {
      if (!byDate.has(log.date)) byDate.set(log.date, []);
      byDate.get(log.date).push(log);
    }
    if (grid) { renderCalendar(); return; }
    const selected = medicine.value;
    const names = new Map(logs.map(log => [log.medicationId, log.name]));
    for (const med of medications) names.set(med.id, med.name);
    medicine.replaceChildren(new Option('All medications',''));
    for (const [id,name] of names) medicine.add(new Option(name,id));
    medicine.value = names.has(selected) ? selected : '';
    download.disabled = !logs.length && !medications.length;
    renderReport();
  } catch {
    (grid || document.getElementById('counts')).textContent = 'Could not load medication history. Refresh to try again.';
  }
});