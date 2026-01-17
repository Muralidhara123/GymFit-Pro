document.addEventListener('DOMContentLoaded', () => {
    const STATE_KEY = 'gymfit_data_v2'; // Upgrading key for new structure

    // --- Data Migration / Default ---
    // We need to add 'supplements' to the weeks structure if not present.
    // Supplements structure: { Mon: { checked: true, text: 'Omega 3' }, Tue: ... }

    // Helper to generate default supplement day object
    const defaultSuppDay = () => ({ checked: false, text: '' });
    const defaultSuppWeek = () => ({
        Mon: defaultSuppDay(), Tue: defaultSuppDay(), Wed: defaultSuppDay(),
        Thu: defaultSuppDay(), Fri: defaultSuppDay(), Sat: defaultSuppDay(), Sun: defaultSuppDay()
    });

    const defaultWeeks = [
        // ... (Previous gym data) ...
        // We will hydrate this below dynamically to save space in code.
    ];

    // Re-create the user's initial data but with supplement fields
    const rawHistory = [
        { label: '1st Week', weight: 77.6, workouts: { Mon: 'all', Tue: 'chest', Wed: 'shoulder', Thu: 'biceps', Fri: 'back', Sat: 'leg', Sun: '' } },
        { label: '2nd Week', weight: 77.7, workouts: { Mon: 'Chest', Tue: 'shoulder', Wed: 'biceps', Thu: 'triceps', Fri: 'back', Sat: 'leg', Sun: '' } },
        { label: '3rd Week', weight: 77.4, workouts: { Mon: 'Chest', Tue: 'shoulder', Wed: 'biceps', Thu: 'triceps', Fri: 'back', Sat: 'leg', Sun: '' } },
        { label: '4th Week', weight: 77.2, workouts: { Mon: 'Chest', Tue: 'shoulder', Wed: 'biceps', Thu: 'triceps', Fri: 'back', Sat: 'leg', Sun: '' } },
        { label: '5th Week', weight: 77.3, workouts: { Mon: 'Chest', Tue: 'shoulder', Wed: 'biceps', Thu: 'triceps', Fri: 'back', Sat: 'chest', Sun: '' } },
        { label: '6th Week', weight: 76.8, workouts: { Mon: 'Chest', Tue: 'shoulder', Wed: 'rest', Thu: 'biceps and triceps', Fri: 'leg', Sat: 'back', Sun: '' } },
        { label: '7th Week', weight: null, workouts: { Mon: 'Chest', Tue: 'Shoulder', Wed: 'biceps and triceps', Thu: 'Chest', Fri: 'Leg', Sat: '', Sun: '' } }
    ];

    let state = {
        weeks: [],
        currentWeekIndex: 0
    };

    // --- DOM Elements ---
    const gymView = document.getElementById('gym-view');
    const supplementsView = document.getElementById('supplements-view');
    const tabBtns = document.querySelectorAll('.tab-btn');

    const daysContainer = document.getElementById('days-container');
    const supplementsContainer = document.getElementById('supplements-container');

    const weightInput = document.getElementById('week-weight');
    const weekLabel = document.getElementById('current-week-label');
    const workoutsCountEl = document.getElementById('workouts-count');
    const adherenceEl = document.getElementById('supplements-adherence');

    const prevWeekBtn = document.getElementById('prev-week');
    const nextWeekBtn = document.getElementById('next-week');
    const addWeekBtn = document.getElementById('add-new-week');
    const clearWeekBtn = document.getElementById('clear-week');
    const copySuppBtn = document.getElementById('copy-prev-supplements');

    // --- State Logic ---
    const loadState = () => {
        const stored = localStorage.getItem(STATE_KEY);
        if (stored) {
            const parsed = JSON.parse(stored);
            state.weeks = parsed.weeks;
            state.currentWeekIndex = parsed.currentWeekIndex || state.weeks.length - 1;
        } else {
            // First time load: Map raw history to full objects
            state.weeks = rawHistory.map((w, i) => ({
                id: i + 1,
                label: w.label,
                weight: w.weight,
                workouts: w.workouts,
                supplements: defaultSuppWeek() // Add new field
            }));
            state.currentWeekIndex = state.weeks.length - 1;
            saveState();
        }
    };

    const saveState = () => {
        localStorage.setItem(STATE_KEY, JSON.stringify(state));
        updateChart();
    };

    const getCurrentWeek = () => state.weeks[state.currentWeekIndex];
    const getDaysArray = () => ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

    // --- View Switching ---
    tabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const view = btn.dataset.view; // 'gym' or 'supplements'

            // Toggle Buttons
            tabBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');

            // Toggle Views
            if (view === 'gym') {
                gymView.classList.remove('hidden');
                supplementsView.classList.add('hidden');
            } else {
                gymView.classList.add('hidden');
                supplementsView.classList.remove('hidden');
            }
        });
    });

    // --- Rendering ---
    const render = () => {
        const week = getCurrentWeek();
        if (!week) return;

        weekLabel.textContent = week.label;

        // 1. Gym View Render
        weightInput.value = week.weight || '';
        daysContainer.innerHTML = '';
        const days = getDaysArray();
        let workoutCount = 0;

        days.forEach(day => {
            const workoutText = week.workouts[day] || '';
            if (workoutText.trim()) workoutCount++;

            const row = document.createElement('div');
            row.className = 'day-row';
            row.innerHTML = `
                <div class="day-label">${day}</div>
                <input type="text" class="workout-input" 
                    data-day="${day}" 
                    value="${workoutText}" 
                    placeholder="Type workout..."
                >
            `;
            daysContainer.appendChild(row);
        });
        workoutsCountEl.textContent = workoutCount;

        // 2. Supplements View Render
        supplementsContainer.innerHTML = '';
        if (!week.supplements) week.supplements = defaultSuppWeek(); // Safety check

        let suppCheckedCount = 0;
        days.forEach(day => {
            const data = week.supplements[day] || defaultSuppDay();
            if (data.checked) suppCheckedCount++;

            const row = document.createElement('div');
            row.className = `supplements-row ${data.checked ? 'checked' : ''}`;

            row.innerHTML = `
                <div class="checkbox-container" onclick="toggleSupplement('${day}')">
                    <div class="custom-checkbox">
                        <i class="ph ph-check" weight="bold"></i>
                    </div>
                </div>
                <div class="supp-input-group">
                    <div class="supp-day-label">${day}</div>
                    <input type="text" class="supp-input" 
                        data-day="${day}" 
                        value="${data.text || ''}" 
                        placeholder="e.g. Omega 3, Calcium..."
                        onchange="updateSupplementText('${day}', this.value)"
                    >
                </div>
            `;
            supplementsContainer.appendChild(row);
        });

        const adherence = Math.round((suppCheckedCount / 7) * 100);
        adherenceEl.textContent = `${adherence}%`;

        // Bind events for gym inputs
        document.querySelectorAll('.workout-input').forEach(input => {
            input.addEventListener('input', handleWorkoutChange);
        });

        // Navigation State
        prevWeekBtn.disabled = state.currentWeekIndex === 0;
        nextWeekBtn.disabled = state.currentWeekIndex === state.weeks.length - 1;
    };

    // --- Handlers ---
    const handleWorkoutChange = (e) => {
        const day = e.target.dataset.day;
        const val = e.target.value;
        getCurrentWeek().workouts[day] = val;
        saveState();
        // Don't re-render entire list to avoid focus loss
    };

    window.toggleSupplement = (day) => {
        const week = getCurrentWeek();
        if (!week.supplements[day]) week.supplements[day] = defaultSuppDay();

        week.supplements[day].checked = !week.supplements[day].checked;
        saveState();
        render(); // Re-render to show checkbox update
    };

    window.updateSupplementText = (day, text) => {
        const week = getCurrentWeek();
        if (!week.supplements[day]) week.supplements[day] = defaultSuppDay();

        week.supplements[day].text = text;
        saveState();
    };

    weightInput.addEventListener('input', (e) => {
        getCurrentWeek().weight = e.target.value;
        saveState();
    });

    // Navigation
    prevWeekBtn.addEventListener('click', () => {
        if (state.currentWeekIndex > 0) {
            state.currentWeekIndex--;
            render();
        }
    });

    nextWeekBtn.addEventListener('click', () => {
        if (state.currentWeekIndex < state.weeks.length - 1) {
            state.currentWeekIndex++;
            render();
        }
    });

    addWeekBtn.addEventListener('click', () => {
        const newId = state.weeks.length + 1;
        let nextNum = state.weeks.length + 1;
        let suffix = 'th';
        if (nextNum % 10 === 1 && nextNum !== 11) suffix = 'st';
        else if (nextNum % 10 === 2 && nextNum !== 12) suffix = 'nd';
        else if (nextNum % 10 === 3 && nextNum !== 13) suffix = 'rd';

        const newWeek = {
            id: newId,
            label: `${nextNum}${suffix} Week`,
            weight: null,
            workouts: { Mon: '', Tue: '', Wed: '', Thu: '', Fri: '', Sat: '', Sun: '' },
            supplements: defaultSuppWeek()
        };

        state.weeks.push(newWeek);
        state.currentWeekIndex = state.weeks.length - 1;
        saveState();
        render();
    });

    clearWeekBtn.addEventListener('click', () => {
        if (confirm("Clear workouts for this week?")) {
            const week = getCurrentWeek();
            Object.keys(week.workouts).forEach(k => week.workouts[k] = '');
            saveState();
            render();
        }
    });

    copySuppBtn.addEventListener('click', () => {
        if (state.currentWeekIndex > 0) {
            if (confirm("Copy supplements list from previous week?")) {
                const prevWeek = state.weeks[state.currentWeekIndex - 1];
                const currWeek = getCurrentWeek();

                // Deep copy supplement text, but maybe reset checked status? 
                // Usually user wants the plan copied, not the checks.
                const days = getDaysArray();
                days.forEach(day => {
                    currWeek.supplements[day].text = prevWeek.supplements[day].text;
                    currWeek.supplements[day].checked = false; // Reset checks
                });

                saveState();
                render();
            }
        } else {
            alert("No previous week to copy from!");
        }
    });

    // --- Chart ---
    let weightChartInstance = null;
    const updateChart = () => {
        const ctx = document.getElementById('weightChart').getContext('2d');
        const labels = state.weeks.map(w => w.label.split(' ')[0]);
        const data = state.weeks.map(w => w.weight ? parseFloat(w.weight) : null);

        if (weightChartInstance) {
            weightChartInstance.destroy();
        }

        weightChartInstance = new Chart(ctx, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Weight (kg)',
                    data: data,
                    borderColor: '#ec4899',
                    backgroundColor: 'rgba(236, 72, 153, 0.1)',
                    fill: true,
                    tension: 0.4,
                    pointBackgroundColor: '#fff',
                    pointBorderColor: '#ec4899',
                    pointRadius: 4,
                    spanGaps: true
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    y: {
                        grid: { color: 'rgba(255, 255, 255, 0.05)' },
                        ticks: { color: '#94a3b8' }
                    },
                    x: {
                        grid: { display: false },
                        ticks: { color: '#94a3b8' }
                    }
                },
                plugins: { legend: { display: false } }
            }
        });
    };

    loadState();
});
