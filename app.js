document.addEventListener('DOMContentLoaded', () => {
    const STATE_KEY = 'gymfit_data_v3';
    const USER_KEY = 'gymfit_user_v1';

    // --- Login Logic ---
    const loginView = document.getElementById('login-view');
    const mainApp = document.getElementById('main-app');
    const loginForm = document.getElementById('login-form');
    const usernameInput = document.getElementById('username');
    const headerTitle = document.querySelector('.logo h1');

    const checkLogin = () => {
        const user = localStorage.getItem(USER_KEY);
        const currentPage = window.location.pathname.split('/').pop();

        if (user) {
            // Logged In
            if (loginView) loginView.style.display = 'none';
            if (mainApp) mainApp.classList.remove('hidden');
            if (headerTitle) headerTitle.textContent = `${user}'s GymFit`;
            return true;
        } else {
            // Not Logged In
            if (currentPage === 'index.html' || currentPage === '') {
                // Show Login
                if (loginView) loginView.style.display = 'flex';
                if (mainApp) mainApp.classList.add('hidden');
                return false;
            } else {
                // Redirect other pages
                window.location.href = 'index.html';
                return false;
            }
        }
    };

    if (loginForm) {
        loginForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const name = usernameInput.value.trim();
            if (name) {
                localStorage.setItem(USER_KEY, name);
                // Fancy Fade Out
                loginView.style.opacity = '0';
                setTimeout(() => {
                    checkLogin();
                    loginView.style.display = 'none'; // Fully remove
                    loadState(); // Load state after successful login
                }, 500);
            }
        });
    }

    // --- Initial Data for Notes with User's Request ---
    const initialNotes = [
        {
            id: 'note-1',
            title: 'GYM Milestones',
            content: `GYM
1. Gym starts -- 27 nov 2025
2. Wellcore Creatine-- 4 dec 2025
3. Gnc -- 5 jan 2026
4. 7X omega 3 and calcium --  25 dec 2025
5. Oats breakfast - 12 jan 2026
6. Lunch`,
            color: '#fef3c7',
            date: '2026-01-17'
        }
    ];

    // Helper functions for supplements (default)
    const defaultSuppDay = () => ({ checked: false, text: '' });
    const defaultSuppWeek = () => ({
        Mon: defaultSuppDay(), Tue: defaultSuppDay(), Wed: defaultSuppDay(),
        Thu: defaultSuppDay(), Fri: defaultSuppDay(), Sat: defaultSuppDay(), Sun: defaultSuppDay()
    });

    // Default History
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
        currentWeekIndex: 0,
        notes: [] // New Notes Array
    };

    // --- DOM Elements ---
    // Note: We intentionally don't fetch all elements at top level if they might be missing on some pages, 
    // but fetching them by ID returns null which is fine.

    // Views
    const gymView = document.getElementById('gym-view');
    const supplementsView = document.getElementById('supplements-view');
    const notesView = document.getElementById('notes-view');
    const caloriesView = document.getElementById('calories-view');

    // Gym Elements
    const daysContainer = document.getElementById('days-container');
    const weightInput = document.getElementById('week-weight');
    const weekLabel = document.getElementById('current-week-label');
    const workoutsCountEl = document.getElementById('workouts-count');
    const prevWeekBtn = document.getElementById('prev-week');
    const nextWeekBtn = document.getElementById('next-week');
    const addWeekBtn = document.getElementById('add-new-week');
    const clearWeekBtn = document.getElementById('clear-week');

    // Supplement Elements
    const supplementsContainer = document.getElementById('supplements-container');
    const adherenceEl = document.getElementById('supplements-adherence');
    const copySuppBtn = document.getElementById('copy-prev-supplements');

    // Notes Elements
    const notesContainer = document.getElementById('notes-container');
    const addNoteBtn = document.getElementById('add-note-btn');
    const noteModal = document.getElementById('note-modal');
    const closeNoteModal = document.getElementById('close-note-modal');
    const addNoteForm = document.getElementById('add-note-form');
    const noteTitleInput = document.getElementById('note-title');
    const noteContentInput = document.getElementById('note-content');
    const colorOptions = document.querySelectorAll('.color-option');

    // Calorie Elements
    const mealsContainer = document.getElementById('meals-container');
    const macroWeekContainer = document.getElementById('macro-week-container');
    const macroDayTitle = document.getElementById('macro-day-title');
    const macroHistoryContainer = document.getElementById('macro-history-container');
    const addMealForm = document.getElementById('add-meal-form');
    // Using simple input IDs
    const mealNameInput = document.getElementById('meal-name');
    const mealCalsInput = document.getElementById('meal-cals');
    const mealProteinInput = document.getElementById('meal-protein');
    const calTotalEl = document.getElementById('cal-total');
    const proteinTotalEl = document.getElementById('protein-total');
    const resetMacrosBtn = document.getElementById('reset-macros');

    // ...

    const renderCalories = () => {
        if (!caloriesView) return;

        const week = getCurrentWeek();
        if (!week.meals) week.meals = {};

        // Navigation UI Update for Calories Page
        if (weekLabel) weekLabel.textContent = week.label;
        if (prevWeekBtn) prevWeekBtn.disabled = state.currentWeekIndex === 0;
        if (nextWeekBtn) nextWeekBtn.disabled = state.currentWeekIndex === state.weeks.length - 1;


        // Default to today if not set
        if (!state.selectedMacroDay) state.selectedMacroDay = getTodayName();
        const activeDay = state.selectedMacroDay;

        // 1. Render Week Summary List
        // ... (existing helper logic)
        if (macroWeekContainer) {
            macroWeekContainer.innerHTML = '';
            const days = getDaysArray();

            days.forEach(day => {
                const meals = week.meals[day] || [];
                // Calc totals
                const dayCals = meals.reduce((acc, m) => acc + (parseInt(m.cals) || 0), 0);
                const dayProt = meals.reduce((acc, m) => acc + (parseInt(m.protein) || 0), 0);
                const isSelected = day === activeDay;

                const row = document.createElement('div');
                row.className = `day-row ${isSelected ? 'active-macro-day' : ''}`;
                row.style.cursor = 'pointer';
                if (isSelected) {
                    row.style.background = 'rgba(244, 114, 182, 0.1)';
                    row.style.borderColor = '#f472b6';
                }

                row.onclick = () => {
                    state.selectedMacroDay = day;
                    renderCalories();
                };

                row.innerHTML = `
                    <div class="day-label" style="width:50px;">${day}</div>
                    <div style="flex:1; display:flex; justify-content:space-between; align-items:center; color:#e2e8f0;">
                         <span>${dayCals} kcal</span>
                         <span>${dayProt}g prot</span>
                    </div>
                `;
                macroWeekContainer.appendChild(row);
            });
        }

        // 2. Render Details for Active Day
        const activeMeals = week.meals[activeDay] || [];
        if (macroDayTitle) macroDayTitle.textContent = `${activeDay}'s Meals`;

        if (mealsContainer) {
            mealsContainer.innerHTML = '';
            let totalCals = 0;
            let totalProt = 0;

            if (activeMeals.length === 0) {
                mealsContainer.innerHTML = '<div style="opacity:0.5; text-align:center; padding:20px;">No meals logged for ' + activeDay + '</div>';
            } else {
                activeMeals.forEach((meal, index) => {
                    totalCals += parseInt(meal.cals) || 0;
                    totalProt += parseInt(meal.protein) || 0;

                    const row = document.createElement('div');
                    row.className = 'meal-row';
                    row.innerHTML = `
                        <div class="meal-info">
                            <strong>${meal.name}</strong>
                            <span>${meal.cals} kcal • ${meal.protein}g protein</span>
                        </div>
                        <button class="meal-delete-btn" onclick="deleteMeal(${index})"><i class="ph ph-trash"></i></button>
                    `;
                    mealsContainer.appendChild(row);
                });
            }

            if (calTotalEl) calTotalEl.textContent = totalCals;
            if (proteinTotalEl) proteinTotalEl.textContent = totalProt;
        }

        // 3. Render All Weeks History
        if (macroHistoryContainer) {
            macroHistoryContainer.innerHTML = '';
            // Iterate all weeks in reverse order (newest first)
            [...state.weeks].reverse().forEach(w => {
                let weekCals = 0;
                let weekProt = 0;
                const dayCount = 7;

                // If no meals object, skip calc
                if (w.meals) {
                    Object.values(w.meals).forEach(dayList => {
                        dayList.forEach(m => {
                            weekCals += parseInt(m.cals) || 0;
                            weekProt += parseInt(m.protein) || 0;
                        });
                    });
                }

                const avgCals = Math.round(weekCals / dayCount);
                const avgProt = Math.round(weekProt / dayCount);

                const row = document.createElement('div');
                row.className = 'day-row';
                // If this is the currently selected week, highlight it slightly?
                if (w.id === week.id) {
                    row.style.borderLeft = '3px solid #f472b6';
                }

                row.innerHTML = `
                    <div class="day-label" style="width:100px;">${w.label}</div>
                    <div style="flex:1; display:flex; justify-content:space-between; align-items:center; color:#94a3b8;">
                         <span>Avg: ${avgCals} kcal/day</span>
                         <span>Avg: ${avgProt}g prot/day</span>
                    </div>
                `;
                macroHistoryContainer.appendChild(row);
            });
        }
    };

    // --- State Logic ---
    const loadState = () => {
        const stored = localStorage.getItem(STATE_KEY);
        if (stored) {
            const parsed = JSON.parse(stored);
            state.weeks = parsed.weeks;
            state.currentWeekIndex = parsed.currentWeekIndex || state.weeks.length - 1;
            state.notes = parsed.notes || [];
        } else {
            // First time load
            state.weeks = rawHistory.map((w, i) => ({
                id: i + 1,
                label: w.label,
                weight: w.weight,
                workouts: w.workouts,
                supplements: defaultSuppWeek(),
                meals: {} // Init meals
            }));
            state.currentWeekIndex = state.weeks.length - 1;
            state.notes = initialNotes; // User's requested note
            saveState();
        }

        // Init Selected Day for Macros
        state.selectedMacroDay = getTodayName();

        render(); // Initial Render
    };

    const saveState = () => {
        localStorage.setItem(STATE_KEY, JSON.stringify(state));
        updateChart();
    };

    const getCurrentWeek = () => state.weeks[state.currentWeekIndex];
    const getDaysArray = () => ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

    // Helper to get Today's day name (Mon...Sun)
    const getTodayName = () => {
        const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
        const d = new Date();
        const dayName = days[d.getDay()];
        // Our system uses 'Mon'...'Sun'. Sunday is index 0 in JS Date.
        // My system expects specific strings.
        // If today is Monday(1) -> Mon.
        return dayName;
    };

    // --- Rendering ---
    const render = () => {
        if (typeof renderGym === 'function') renderGym();
        if (typeof renderSupplements === 'function') renderSupplements();
        if (typeof renderNotes === 'function') renderNotes();
        if (typeof renderCalories === 'function') renderCalories();
    };

    const renderGym = () => {
        // Guard Check
        if (!gymView) return;

        const week = getCurrentWeek();
        if (!week) return;

        if (weekLabel) weekLabel.textContent = week.label;
        if (weightInput) weightInput.value = week.weight || '';

        if (daysContainer) {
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
            if (workoutsCountEl) workoutsCountEl.textContent = workoutCount;

            // Re-bind inputs
            document.querySelectorAll('.workout-input').forEach(input => {
                input.addEventListener('input', handleWorkoutChange);
            });
        }

        // Navigation State
        if (prevWeekBtn) prevWeekBtn.disabled = state.currentWeekIndex === 0;
        if (nextWeekBtn) nextWeekBtn.disabled = state.currentWeekIndex === state.weeks.length - 1;

        updateChart();
    };

    // ... (Supplements and Notes render functions remain same)

    const renderSupplements = () => {
        if (!supplementsView) return;

        const week = getCurrentWeek();
        if (!week) return;

        if (supplementsContainer) {
            supplementsContainer.innerHTML = '';
            if (!week.supplements) week.supplements = defaultSuppWeek();

            let suppCheckedCount = 0;
            const days = getDaysArray();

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

            if (adherenceEl) {
                const adherence = Math.round((suppCheckedCount / 7) * 100);
                adherenceEl.textContent = `${adherence}%`;
            }
        }
    };

    const renderNotes = () => {
        if (!notesView) return;
        if (!notesContainer) return;

        notesContainer.innerHTML = '';
        state.notes.forEach(note => {
            const noteCard = document.createElement('div');
            noteCard.className = 'note-card';
            noteCard.style.backgroundColor = note.color || '#fef3c7';
            // Adjust text color for dark notes
            if (note.color === '#1e293b') noteCard.style.color = '#f8fafc';
            else noteCard.style.color = '#1e293b'; // Reset for light colors

            // content clickable for edit
            noteCard.onclick = (e) => editNote(note.id);

            noteCard.innerHTML = `
                <button class="delete-note-btn" onclick="deleteNote('${note.id}', event)"><i class="ph ph-x"></i></button>
                <div class="note-title">${note.title}</div>
                <div class="note-content">${note.content}</div>
                <div class="note-date">${note.date}</div>
            `;
            notesContainer.appendChild(noteCard);
        });
    };

    // --- Handlers ---

    // ... (Existing Handlers)
    const handleWorkoutChange = (e) => {
        const day = e.target.dataset.day;
        const val = e.target.value;
        getCurrentWeek().workouts[day] = val;
        saveState();
    };

    window.toggleSupplement = (day) => {
        const week = getCurrentWeek();
        week.supplements[day].checked = !week.supplements[day].checked;
        saveState();
        renderSupplements();
    };

    window.updateSupplementText = (day, text) => {
        const week = getCurrentWeek();
        week.supplements[day].text = text;
        saveState();
    };

    window.deleteNote = (id, event) => {
        event.stopPropagation(); // Prevent opening edit modal
        if (confirm('Delete this note?')) {
            state.notes = state.notes.filter(n => n.id !== id);
            saveState();
            renderNotes();
        }
    };

    // Calorie Handlers
    if (addMealForm) {
        addMealForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const name = mealNameInput.value.trim();
            const cals = parseInt(mealCalsInput.value) || 0;
            const prot = parseInt(mealProteinInput.value) || 0;
            const activeDay = state.selectedMacroDay || getTodayName();

            if (name) {
                const week = getCurrentWeek();
                if (!week.meals) week.meals = {};

                if (!week.meals[activeDay]) week.meals[activeDay] = [];

                week.meals[activeDay].push({ name, cals, protein: prot });
                saveState();
                renderCalories();

                // Clear inputs
                mealNameInput.value = '';
                mealCalsInput.value = '';
                mealProteinInput.value = '';
                mealNameInput.focus();
            }
        });
    }

    if (resetMacrosBtn) {
        resetMacrosBtn.addEventListener('click', () => {
            const activeDay = state.selectedMacroDay || getTodayName();
            if (confirm(`Reset meals for ${activeDay}?`)) {
                const week = getCurrentWeek();
                if (week.meals && week.meals[activeDay]) {
                    week.meals[activeDay] = [];
                    saveState();
                    renderCalories();
                }
            }
        });
    }

    window.deleteMeal = (index) => {
        if (confirm('Remove this meal?')) {
            const week = getCurrentWeek();
            const activeDay = state.selectedMacroDay || getTodayName();
            if (week.meals && week.meals[activeDay]) {
                week.meals[activeDay].splice(index, 1);
                saveState();
                renderCalories();
            }
        }
    };


    // Note Editing State
    let editingNoteId = null;

    window.editNote = (id) => {
        const note = state.notes.find(n => n.id === id);
        if (!note) return;

        editingNoteId = id;
        if (noteTitleInput) noteTitleInput.value = note.title;
        if (noteContentInput) noteContentInput.value = note.content;

        // Set Color
        selectedColor = note.color || '#fef3c7';
        if (colorOptions) {
            colorOptions.forEach(opt => {
                opt.classList.toggle('selected', opt.dataset.color === selectedColor);
            });
        }

        // Update Modal UI
        document.querySelector('#note-modal h2').textContent = 'Edit Note';
        document.querySelector('#add-note-form button').textContent = 'Update Note';

        if (noteModal) noteModal.classList.remove('hidden');
    };

    if (weightInput) {
        weightInput.addEventListener('input', (e) => {
            getCurrentWeek().weight = e.target.value;
            saveState();
        });
    }

    // Navigation (Week Switching)
    // These can stay global as they affect the WEEK index, which is shared state.
    // However, the buttons might only exist on some pages.
    if (prevWeekBtn) {
        prevWeekBtn.addEventListener('click', () => {
            if (state.currentWeekIndex > 0) {
                state.currentWeekIndex--;
                render();
            }
        });
    }

    if (nextWeekBtn) {
        nextWeekBtn.addEventListener('click', () => {
            if (state.currentWeekIndex < state.weeks.length - 1) {
                state.currentWeekIndex++;
                render();
            }
        });
    }

    if (addWeekBtn) {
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
    }

    if (clearWeekBtn) {
        clearWeekBtn.addEventListener('click', () => {
            if (confirm("Clear workouts for this week?")) {
                const week = getCurrentWeek();
                Object.keys(week.workouts).forEach(k => week.workouts[k] = '');
                saveState();
                renderGym();
            }
        });
    }

    if (copySuppBtn) {
        copySuppBtn.addEventListener('click', () => {
            if (state.currentWeekIndex > 0) {
                if (confirm("Copy supplements list from previous week?")) {
                    const prevWeek = state.weeks[state.currentWeekIndex - 1];
                    const currWeek = getCurrentWeek();
                    const days = getDaysArray();
                    days.forEach(day => {
                        currWeek.supplements[day].text = prevWeek.supplements[day].text;
                        currWeek.supplements[day].checked = false;
                    });
                    saveState();
                    renderSupplements();
                }
            } else {
                alert("No previous week to copy from!");
            }
        });
    }

    // Note Modal Logic
    let selectedColor = '#fef3c7';

    if (addNoteBtn) {
        addNoteBtn.addEventListener('click', () => {
            editingNoteId = null; // Reset editing state
            noteTitleInput.value = '';
            noteContentInput.value = '';
            selectedColor = '#fef3c7'; // Default

            // Reset UI
            colorOptions.forEach(opt => {
                opt.classList.toggle('selected', opt.dataset.color === selectedColor);
            });
            document.querySelector('#note-modal h2').textContent = 'New Note';
            document.querySelector('#add-note-form button').textContent = 'Save Note';

            noteModal.classList.remove('hidden');
            noteTitleInput.focus();
        });
    }

    if (closeNoteModal) {
        closeNoteModal.addEventListener('click', () => {
            noteModal.classList.add('hidden');
        });
    }

    if (noteModal) {
        noteModal.addEventListener('click', (e) => {
            if (e.target === noteModal) noteModal.classList.add('hidden');
        });
    }

    if (colorOptions) {
        colorOptions.forEach(opt => {
            opt.addEventListener('click', () => {
                colorOptions.forEach(o => o.classList.remove('selected'));
                opt.classList.add('selected');
                selectedColor = opt.dataset.color;
            });
        });
    }

    if (addNoteForm) {
        addNoteForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const title = noteTitleInput.value.trim();
            const content = noteContentInput.value.trim();

            if (title) {
                if (editingNoteId) {
                    // Update Existing
                    const noteIndex = state.notes.findIndex(n => n.id === editingNoteId);
                    if (noteIndex > -1) {
                        state.notes[noteIndex].title = title;
                        state.notes[noteIndex].content = content;
                        state.notes[noteIndex].color = selectedColor;
                        // Keep original date or update? Let's keep original date for now.
                    }
                } else {
                    // Create New
                    const newNote = {
                        id: Date.now().toString(),
                        title: title,
                        content: content,
                        color: selectedColor,
                        date: new Date().toISOString().split('T')[0]
                    };
                    state.notes.push(newNote);
                }

                saveState();
                renderNotes();

                // Reset & Close
                noteTitleInput.value = '';
                noteContentInput.value = '';
                noteModal.classList.add('hidden');
            }
        });
    }

    // --- Chart ---
    let weightChartInstance = null;
    const updateChart = () => {
        const chartEl = document.getElementById('weightChart');
        if (!chartEl) return;

        const ctx = chartEl.getContext('2d');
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
                    borderColor: '#f472b6',
                    backgroundColor: 'rgba(244, 114, 182, 0.1)',
                    fill: true,
                    tension: 0.4,
                    pointBackgroundColor: '#fff',
                    pointBorderColor: '#f472b6',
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

    // Initial Check
    if (checkLogin()) {
        loadState();
    }
});
