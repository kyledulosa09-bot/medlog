'use strict';

const menuButton = document.querySelector('.nav-toggle');
if (menuButton) {
    const menu = document.getElementById(menuButton.getAttribute('aria-controls'));
    const mobile = window.matchMedia('(max-width: 49rem)');

    function setMenu(open) {
        menuButton.hidden = !mobile.matches;
        menu.hidden = mobile.matches && !open;
        menuButton.setAttribute('aria-expanded', String(mobile.matches && open));
    }

    menuButton.addEventListener('click', () => setMenu(menu.hidden));
    menu.addEventListener('click', event => {
        if (event.target.closest('a')) setMenu(false);
    });
    document.addEventListener('keydown', event => {
        if (event.key === 'Escape' && mobile.matches && !menu.hidden) {
            setMenu(false);
            menuButton.focus();
        }
    });
    mobile.addEventListener('change', () => setMenu(false));
    setMenu(false);
}

for (const input of document.querySelectorAll('.account-card input[type="password"]')) {
    const label = input.closest('label');
    const box = document.createElement('div');
    box.className = 'password-field';
    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'password-toggle';
    const name = input.name === 'confirm_password' ? 'confirmation password' : 'password';

    function showPassword(visible) {
        input.type = visible ? 'text' : 'password';
        toggle.textContent = visible ? 'Hide' : 'Show';
        toggle.setAttribute('aria-label', (visible ? 'Hide ' : 'Show ') + name);
    }

    toggle.addEventListener('click', () => showPassword(input.type === 'password'));
    label.replaceWith(box);
    box.append(label, toggle);
    showPassword(false);
}

const copyCode = document.querySelector('[data-copy-recovery]');
if (copyCode) {
    const code = document.querySelector('.recovery-code');
    copyCode.hidden = false;
    copyCode.addEventListener('click', async () => {
        try {
            await navigator.clipboard.writeText(code.textContent.trim());
            copyCode.textContent = 'Copied';
        } catch {
            const range = document.createRange();
            range.selectNodeContents(code);
            const selection = window.getSelection();
            selection.removeAllRanges();
            selection.addRange(range);
            copyCode.textContent = 'Code selected';
        }
    });
}

const dashboard = document.querySelector('[data-dashboard]');
if (dashboard) {
    setupWeek(dashboard);
    showMedicationRows(dashboard);
}

function setupWeek(dashboard) {
    const panel = dashboard.querySelector('[data-week]');
    const days = panel.querySelector('[data-week-days]');
    const label = panel.querySelector('[data-week-label]');
    const today = new Date();
    const longDate = new Intl.DateTimeFormat(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
    const shortDay = new Intl.DateTimeFormat(undefined, { weekday: 'short' });
    let selected = new Date(today);

    dashboard.querySelector('[data-current-date]').textContent = longDate.format(today);
    panel.querySelector('[data-week-controls]').hidden = false;

    function dateOffset(date, offset) {
        return new Date(date.getFullYear(), date.getMonth(), date.getDate() + offset, 12);
    }

    function renderWeek() {
        const start = dateOffset(selected, -selected.getDay());
        const week = [];
        for (let index = 0; index < 7; index += 1) {
            const date = dateOffset(start, index);
            const button = document.createElement('button');
            const weekday = document.createElement('span');
            const number = document.createElement('span');
            button.type = 'button';
            button.className = 'week-day';
            button.setAttribute('aria-label', longDate.format(date));
            button.setAttribute('aria-pressed', String(date.toDateString() === selected.toDateString()));
            if (date.toDateString() === today.toDateString()) button.setAttribute('aria-current', 'date');
            weekday.textContent = shortDay.format(date);
            number.textContent = date.getDate();
            button.append(weekday, number);
            button.addEventListener('click', () => {
                selected = date;
                renderWeek();
                days.querySelector('[aria-pressed="true"]').focus();
            });
            week.push(button);
        }
        days.replaceChildren(...week);
        label.textContent = longDate.format(selected);
    }

    panel.querySelector('[data-week-prev]').addEventListener('click', () => {
        selected = dateOffset(selected, -7);
        renderWeek();
    });
    panel.querySelector('[data-week-next]').addEventListener('click', () => {
        selected = dateOffset(selected, 7);
        renderWeek();
    });
    renderWeek();
}

function showMedicationRows(dashboard) {
    const list = dashboard.querySelector('[data-medications]');
    let records;
    try {
        records = JSON.parse(localStorage.getItem('medlog_meds_' + dashboard.dataset.userId) ?? '[]');
    } catch {
        return;
    }
    if (!Array.isArray(records)) return;
    const medications = records.filter(record => record && typeof record === 'object');
    if (!medications.length) return;

    for (const medication of medications) {
        const row = document.createElement('li');
        const information = document.createElement('div');
        const name = document.createElement('strong');
        const details = document.createElement('p');
        const status = document.createElement('button');

        row.className = 'medication-line';
        name.textContent = medication.name || 'Medication';
        details.textContent = [[medication.dose, medication.form].filter(Boolean).join(' '), medication.time].filter(Boolean).join(' · ');
        status.type = 'button';
        status.className = 'dose-status';
        status.dataset.state = medication.status === 'taken' ? 'taken' : medication.status === 'missed' ? 'missed' : 'scheduled';
        status.textContent = status.dataset.state[0].toUpperCase() + status.dataset.state.slice(1);
        status.addEventListener('click', () => {
            const taken = status.dataset.state !== 'taken';
            status.dataset.state = taken ? 'taken' : 'missed';
            status.textContent = taken ? 'Taken' : 'Missed';
        });

        information.append(name, details);
        row.append(information, status);
        list.append(row);
    }
    dashboard.querySelector('[data-med-empty]').hidden = true;
    list.hidden = false;
}
