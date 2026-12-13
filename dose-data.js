async function readMedications() {
  const source = window.medlogDoseSource;
  const meds = source ? await source.medications() : JSON.parse(localStorage.getItem('medlog_meds') || '[]');
  return meds.map(med => {
    const startDate = med.startDate || medDay(new Date());
    let endDate = med.endDate;
    if (!endDate && Number(med.durationDays) > 0) {
      const end = new Date(startDate + 'T12:00');
      end.setDate(end.getDate() + Number(med.durationDays) - 1);
      endDate = medDay(end);
    }
    return { ...med, startDate, endDate, times: med.times || (med.time ? [med.time] : []) };
  });
}

async function readDoseLogs(date) {
  if (!window.medlogDoseSource) return [];
  const logs = await window.medlogDoseSource.logs(date);
  return date ? logs.filter(log => log.date === date) : logs;
}

function medDay(date) {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  return [date.getFullYear(), month, String(date.getDate()).padStart(2, '0')].join('-');
}

function doseTimes(med, date) {
  if (date < med.startDate || (med.endDate && date > med.endDate)) return [];
  if (med.frequency !== 'Every X hours') return med.times;
  const interval = med.intervalHours * 60;
  if (!Number.isInteger(interval) || interval < 60) return [];
  if (!med.times[0]) return [];
  const [hours, minutes] = med.times[0].split(':').map(Number);
  const elapsed = (Date.parse(date) - Date.parse(med.startDate)) / 60000;
  const anchor = hours * 60 + minutes - elapsed;
  const first = anchor < 0 ? (anchor % interval + interval) % interval : anchor;
  const times = [];
  for (let t = first; t < 1440; t += interval) {
    times.push(String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0'));
  }
  return times;
}

function weekStrip(grid, label, onSelect) {
  let selected = new Date();
  const date = new URLSearchParams(location.search).get('date');
  if (/^\d{4}-\d{2}-\d{2}$/.test(date) && medDay(new Date(date + 'T12:00')) === date) {
    selected = new Date(date + 'T12:00');
  }
  function render() {
    const first = new Date(selected);
    first.setDate(first.getDate() - first.getDay());
    grid.replaceChildren();
    for (let i = 0; i < 7; i++) {
      const day = new Date(first);
      day.setDate(first.getDate() + i);
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'day-pill';
      const active = medDay(day) === medDay(selected);
      button.classList.toggle('selected', active);
      button.setAttribute('aria-pressed', active);
      button.setAttribute('aria-label', day.toDateString());
      button.innerHTML = '<span></span><span></span>';
      button.firstChild.textContent = day.toLocaleDateString('en-US', {weekday: 'short'});
      button.lastChild.textContent = day.getDate();
      button.onclick = () => { selected = day; render(); };
      grid.append(button);
    }
    label.textContent = (medDay(selected) === medDay(new Date()) ? 'Today, ' : '') +
      selected.toLocaleDateString('en-US', {month: 'long', day: 'numeric', year: 'numeric'});
    const url = new URL(location.href);
    if (medDay(selected) === medDay(new Date())) url.searchParams.delete('date');
    else url.searchParams.set('date', medDay(selected));
    history.replaceState(null, '', url);
    onSelect(medDay(selected));
  }
  for (const arrow of document.querySelectorAll('[data-week]')) {
    arrow.onclick = () => { selected.setDate(selected.getDate() + 7 * Number(arrow.dataset.week)); render(); };
  }
  render();
}