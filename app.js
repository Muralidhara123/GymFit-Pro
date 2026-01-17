document.addEventListener('DOMContentLoaded', () => {
    const STATE_KEY = 'gymfit_data_v3'; // Increment version for Notes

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
    // Views
    const gymView = document.getElementById('gym-view');
    const supplementsView = document.getElementById('supplements-view');
    const notesView = document.getElementById('notes-view');
    const tabBtns = document.querySelectorAll('.tab-btn');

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
                supplements: defaultSuppWeek()
            }));
            state.currentWeekIndex = state.weeks.length - 1;
            state.notes = initialNotes; // User's requested note
            saveState();
        }
        render(); // Initial Render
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
            const view = btn.dataset.view;

            // Toggle Buttons
            tabBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');

            // Toggle Views
            gymView.classList.add('hidden');
            supplementsView.classList.add('hidden');
            notesView.classList.add('hidden');

            if (view === 'gym') gymView.classList.remove('hidden');
            else if (view === 'supplements') supplementsView.classList.remove('hidden');
            else if (view === 'notes') notesView.classList.remove('hidden');
        });
    });

    // --- Rendering ---
    const render = () => {
        renderGym();
        renderSupplements();
        renderNotes(); // New
    };

    const renderGym = () => {
        const week = getCurrentWeek();
        if (!week) return;

        weekLabel.textContent = week.label;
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

        // Navigation State
        prevWeekBtn.disabled = state.currentWeekIndex === 0;
        nextWeekBtn.disabled = state.currentWeekIndex === state.weeks.length - 1;

        // Re-bind inputs
        document.querySelectorAll('.workout-input').forEach(input => {
            input.addEventListener('input', handleWorkoutChange);
        });
    };

    const renderSupplements = () => {
        const week = getCurrentWeek();
        if (!week) return;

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

        const adherence = Math.round((suppCheckedCount / 7) * 100);
        adherenceEl.textContent = `${adherence}%`;
    };

    const renderNotes = () => {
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

    // Note Editing State
    let editingNoteId = null;

    window.editNote = (id) => {
        const note = state.notes.find(n => n.id === id);
        if (!note) return;

        editingNoteId = id;
        noteTitleInput.value = note.title;
        noteContentInput.value = note.content;

        // Set Color
        selectedColor = note.color || '#fef3c7';
        colorOptions.forEach(opt => {
            opt.classList.toggle('selected', opt.dataset.color === selectedColor);
        });

        // Update Modal UI
        document.querySelector('#note-modal h2').textContent = 'Edit Note';
        document.querySelector('#add-note-form button').textContent = 'Update Note';

        noteModal.classList.remove('hidden');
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
            renderGym();
        }
    });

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

    // Note Modal Logic
    let selectedColor = '#fef3c7';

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

    closeNoteModal.addEventListener('click', () => {
        noteModal.classList.add('hidden');
    });

    noteModal.addEventListener('click', (e) => {
        if (e.target === noteModal) noteModal.classList.add('hidden');
    });

    colorOptions.forEach(opt => {
        opt.addEventListener('click', () => {
            colorOptions.forEach(o => o.classList.remove('selected'));
            opt.classList.add('selected');
            selectedColor = opt.dataset.color;
        });
    });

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
