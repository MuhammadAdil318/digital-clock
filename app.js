/**
 * MODERN CLOCK // Premium Digital Clock Script
 * High Precision Timekeeping, Audio Synthesis, and Modular UI Controller
 */

// --- App State & Configurations ---
let state = {
    currentTab: 'clock',
    activeSubTab: 'stopwatch',
    themes: ['cyberpunk', 'aurora', 'sunset', 'slate'],
    fonts: ['orbitron', 'mono', 'sans'],
    
    // Core Clock preferences (loaded from localStorage if exists)
    settings: {
        theme: 'cyberpunk',
        font: 'orbitron',
        is24h: false,
        showSeconds: true,
        showMs: true,
        audioTicks: false
    },
    
    // World clock cities configured
    worldClocks: [
        { id: '1', zone: 'America/New_York', label: 'New York Office' },
        { id: '2', zone: 'Europe/London', label: 'London HQ' },
        { id: '3', zone: 'Asia/Tokyo', label: 'Tokyo Dev Room' }
    ],

    // Alarms list
    alarms: [],
    
    // Stopwatch State
    stopwatch: {
        isRunning: false,
        startTime: 0,
        elapsedTime: 0,
        timerId: null,
        laps: []
    },

    // Countdown Timer State
    countdown: {
        isRunning: false,
        isPaused: false,
        totalSeconds: 0,
        remainingSeconds: 0,
        timerId: null
    },

    // Firing Alarm details
    firingAlarm: null,
    snoozeAlarms: []
};

// --- Web Audio Context for Synthesizer ---
let audioCtx = null;
function initAudioContext() {
    if (!audioCtx) {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioCtx.state === 'suspended') {
        audioCtx.resume();
    }
}

// --- Session Start Time ---
const sessionStartTime = Date.now();

// --- DOM Selectors ---
const DOM = {
    body: document.body,
    viewTitle: document.getElementById('view-title'),
    viewSubtitle: document.getElementById('view-subtitle'),
    quickTimezone: document.getElementById('quick-timezone'),
    
    // Clock
    hours: document.getElementById('hours'),
    minutes: document.getElementById('minutes'),
    seconds: document.getElementById('seconds'),
    ms: document.getElementById('clock-ms'),
    ampm: document.getElementById('ampm-indicator'),
    formatIndicator: document.getElementById('format-indicator'),
    clockDate: document.getElementById('clock-date'),
    weekdayContainer: document.getElementById('weekday-container'),
    secondsRing: document.getElementById('seconds-ring'),
    sessionDuration: document.getElementById('session-duration'),
    quickAlarmStatus: document.getElementById('quick-alarm-status'),
    
    // Navigation
    navItems: document.querySelectorAll('.nav-menu .nav-item'),
    tabPanels: document.querySelectorAll('.tab-panel'),
    
    // Settings Toggles
    toggle24h: document.getElementById('toggle-24h'),
    toggleSeconds: document.getElementById('toggle-seconds'),
    toggleMs: document.getElementById('toggle-ms'),
    toggleAudioTicks: document.getElementById('toggle-audio-ticks'),
    themeCards: document.querySelectorAll('.theme-card'),
    fontBtns: document.querySelectorAll('.font-select-btn'),
    
    // World Clock
    worldClocksContainer: document.getElementById('world-clocks-container'),
    addTzBtn: document.getElementById('add-tz-btn'),
    tzSelect: document.getElementById('tz-select'),
    tzLabel: document.getElementById('tz-label'),
    
    // Alarm
    alarmsContainer: document.getElementById('alarms-container'),
    alarmEmptyState: document.getElementById('alarm-empty-state'),
    alarmHour: document.getElementById('alarm-hour'),
    alarmMinute: document.getElementById('alarm-minute'),
    alarmAmpm: document.getElementById('alarm-ampm'),
    alarmLabel: document.getElementById('alarm-label'),
    saveAlarmBtn: document.getElementById('save-alarm-btn'),
    daySelectBtns: document.querySelectorAll('.day-select-btn'),
    
    // Stopwatch
    swHours: document.getElementById('sw-hours'),
    swMinutes: document.getElementById('sw-minutes'),
    swSeconds: document.getElementById('sw-seconds'),
    swMs: document.getElementById('sw-ms'),
    swStartBtn: document.getElementById('sw-start-btn'),
    swLapBtn: document.getElementById('sw-lap-btn'),
    swResetBtn: document.getElementById('sw-reset-btn'),
    lapsTbody: document.getElementById('laps-tbody'),
    lapsEmptyState: document.getElementById('laps-empty-state'),
    
    // Countdown
    timerTabBtns: document.querySelectorAll('.timer-tab-btn'),
    subTabPanels: document.querySelectorAll('.sub-tab-panel'),
    cdHours: document.getElementById('cd-hours'),
    cdMinutes: document.getElementById('cd-minutes'),
    cdSeconds: document.getElementById('cd-seconds'),
    startCdBtn: document.getElementById('start-cd-btn'),
    timerSetup: document.getElementById('timer-setup'),
    timerActive: document.getElementById('timer-active'),
    timerProgress: document.getElementById('timer-progress'),
    cdDisplay: document.getElementById('cd-display'),
    cdPauseBtn: document.getElementById('cd-pause-btn'),
    cdCancelBtn: document.getElementById('cd-cancel-btn'),
    
    // Alarm Alert Modal
    alarmTriggerOverlay: document.getElementById('alarm-trigger-overlay'),
    alarmTriggerLabel: document.getElementById('alarm-trigger-label'),
    alarmTriggerTime: document.getElementById('alarm-trigger-time'),
    alarmSnoozeBtn: document.getElementById('alarm-snooze-btn'),
    alarmDismissBtn: document.getElementById('alarm-dismiss-btn'),
    
    // Notification Toast Container
    toastContainer: document.getElementById('toast-container')
};

// ==========================================================================
// TOAST NOTIFICATIONS
// ==========================================================================
function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    
    let iconClass = 'fa-circle-info toast-icon-info';
    if (type === 'success') iconClass = 'fa-circle-check toast-icon-success';
    if (type === 'error') iconClass = 'fa-triangle-exclamation toast-icon-error';
    
    toast.innerHTML = `
        <i class="fa-solid ${iconClass}"></i>
        <span>${message}</span>
    `;
    DOM.toastContainer.appendChild(toast);
    
    setTimeout(() => {
        toast.style.animation = 'fadeOut 0.3s forwards';
        setTimeout(() => toast.remove(), 300);
    }, 4000);
}

// Add CSS keyframe fadeOut dynamically if not present
if (!document.getElementById('keyframes-fadeout')) {
    const style = document.createElement('style');
    style.id = 'keyframes-fadeout';
    style.innerHTML = `@keyframes fadeOut { to { opacity: 0; transform: translateX(120%); } }`;
    document.head.appendChild(style);
}

// ==========================================================================
// THEME & PERSISTENCE ENGINE
// ==========================================================================
function loadSettings() {
    const storedSettings = localStorage.getItem('modern_clock_settings');
    if (storedSettings) {
        state.settings = { ...state.settings, ...JSON.parse(storedSettings) };
    }
    
    const storedClocks = localStorage.getItem('modern_clock_world_clocks');
    if (storedClocks) {
        state.worldClocks = JSON.parse(storedClocks);
    }

    const storedAlarms = localStorage.getItem('modern_clock_alarms');
    if (storedAlarms) {
        state.alarms = JSON.parse(storedAlarms);
    }
}

function saveSettings() {
    localStorage.setItem('modern_clock_settings', JSON.stringify(state.settings));
}

function saveWorldClocks() {
    localStorage.setItem('modern_clock_world_clocks', JSON.stringify(state.worldClocks));
}

function saveAlarms() {
    localStorage.setItem('modern_clock_alarms', JSON.stringify(state.alarms));
}

function applyThemeAndFont() {
    // Remove existing themes
    state.themes.forEach(theme => DOM.body.classList.remove(`theme-${theme}`));
    DOM.body.classList.add(`theme-${state.settings.theme}`);
    
    // Update theme selectors active state
    DOM.themeCards.forEach(card => {
        if (card.dataset.theme === state.settings.theme) {
            card.classList.add('active');
        } else {
            card.classList.remove('active');
        }
    });

    // Remove existing fonts
    state.fonts.forEach(font => DOM.body.classList.remove(`font-${font}`));
    DOM.body.classList.add(`font-${state.settings.font}`);

    // Update font selectors active state
    DOM.fontBtns.forEach(btn => {
        if (btn.dataset.font === state.settings.font) {
            btn.classList.add('active');
        } else {
            btn.classList.remove('active');
        }
    });

    // Apply visibility toggles
    DOM.toggle24h.checked = state.settings.is24h;
    DOM.toggleSeconds.checked = state.settings.showSeconds;
    DOM.toggleMs.checked = state.settings.showMs;
    DOM.toggleAudioTicks.checked = state.settings.audioTicks;

    DOM.formatIndicator.textContent = state.settings.is24h ? '24H' : '12H';

    if (!state.settings.showSeconds) {
        DOM.seconds.parentElement.style.display = 'none'; // hide seconds element entirely
        // Hide separator before seconds as well
        document.querySelectorAll('.digit-separator')[1].style.display = 'none';
        DOM.secondsRing.parentElement.style.display = 'none'; // Hide ring
    } else {
        DOM.seconds.parentElement.style.display = '';
        document.querySelectorAll('.digit-separator')[1].style.display = '';
        DOM.secondsRing.parentElement.style.display = '';
    }

    if (!state.settings.showMs) {
        DOM.ms.style.display = 'none';
    } else {
        DOM.ms.style.display = '';
    }
}

// ==========================================================================
// AUDIO SYNTHESIZER ENGINE (Web Audio API)
// ==========================================================================
let alarmBeepInterval = null;

function playTickSound() {
    if (!state.settings.audioTicks) return;
    try {
        initAudioContext();
        
        // Custom synthesized mechanical analog click sound
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        
        osc.frequency.setValueAtTime(1000, audioCtx.currentTime);
        gain.gain.setValueAtTime(0.015, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.03);
        
        osc.start();
        osc.stop(audioCtx.currentTime + 0.04);
    } catch (e) {
        console.error("Audio Ticking Error:", e);
    }
}

function startAlarmSound() {
    try {
        initAudioContext();
        if (alarmBeepInterval) return;

        let toggle = true;
        alarmBeepInterval = setInterval(() => {
            try {
                const now = audioCtx.currentTime;
                // Dual Oscillator Beeping Synth Melody
                const osc1 = audioCtx.createOscillator();
                const osc2 = audioCtx.createOscillator();
                const gain = audioCtx.createGain();
                
                osc1.connect(gain);
                osc2.connect(gain);
                gain.connect(audioCtx.destination);

                osc1.type = 'triangle';
                osc2.type = 'sine';

                // Alternating frequency pairs for premium futuristic alert tone
                const freq1 = toggle ? 880 : 987.77; // A5 or B5
                const freq2 = toggle ? 1760 : 1975.53; // Harmonic peaks

                osc1.frequency.setValueAtTime(freq1, now);
                osc2.frequency.setValueAtTime(freq2, now);

                gain.gain.setValueAtTime(0.2, now);
                gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);

                osc1.start(now);
                osc2.start(now);

                osc1.stop(now + 0.4);
                osc2.stop(now + 0.4);
                
                toggle = !toggle;
            } catch (innerErr) {
                console.error(innerErr);
            }
        }, 500);
    } catch (e) {
        console.error("Alarm Synth Initialization Failed:", e);
    }
}

function stopAlarmSound() {
    if (alarmBeepInterval) {
        clearInterval(alarmBeepInterval);
        alarmBeepInterval = null;
    }
}

// ==========================================================================
// HIGH PRECISION MAIN CLOCK & RENDER LOOP
// ==========================================================================
let lastSecond = -1;

function updateClock() {
    const now = new Date();
    const curTime = now.getTime();
    
    // Core Clock Values
    let hoursVal = now.getHours();
    const minutesVal = String(now.getMinutes()).padStart(2, '0');
    const secondsVal = now.getSeconds();
    const msVal = String(now.getMilliseconds()).padStart(3, '0');
    
    // Format Display
    let ampmText = '';
    if (!state.settings.is24h) {
        ampmText = hoursVal >= 12 ? 'PM' : 'AM';
        hoursVal = hoursVal % 12;
        hoursVal = hoursVal ? hoursVal : 12; // the hour '0' should be '12'
    } else {
        ampmText = '24H';
    }
    const finalHours = String(hoursVal).padStart(2, '0');

    // Trigger audio tick sound at second boundaries
    if (secondsVal !== lastSecond) {
        playTickSound();
        lastSecond = secondsVal;
        
        // Perform once-a-second checks like alarm check, session tracking, and world clock updates
        checkAlarms(now);
        updateSessionDuration();
        updateWorldClocks();
    }

    // Render numbers in DOM
    DOM.hours.textContent = finalHours;
    DOM.minutes.textContent = minutesVal;
    DOM.seconds.textContent = String(secondsVal).padStart(2, '0');
    DOM.ms.textContent = `.${msVal}`;
    DOM.ampm.textContent = ampmText;

    // Render smooth SVG seconds ring progress
    if (state.settings.showSeconds) {
        // Calculate offset (565.48 is full circumference)
        const preciseSec = secondsVal + (now.getMilliseconds() / 1000);
        const offset = 565.48 - (565.48 * preciseSec / 60);
        DOM.secondsRing.style.strokeDashoffset = offset;
    }

    // Render Date
    const dateOptions = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    DOM.clockDate.textContent = now.toLocaleDateString('en-US', dateOptions);

    // Active Weekday Badge
    const dayOfWeek = now.getDay();
    const dayBadges = DOM.weekdayContainer.querySelectorAll('.day-badge');
    dayBadges.forEach(badge => {
        if (parseInt(badge.dataset.day) === dayOfWeek) {
            badge.classList.add('active');
        } else {
            badge.classList.remove('active');
        }
    });

    // Request next animation frame for smooth millisecond-level rendering
    requestAnimationFrame(updateClock);
}

// Session Timer Tracking
function updateSessionDuration() {
    const delta = Date.now() - sessionStartTime;
    const hrs = String(Math.floor(delta / 3600000)).padStart(2, '0');
    const mins = String(Math.floor((delta % 3600000) / 60000)).padStart(2, '0');
    const secs = String(Math.floor((delta % 60000) / 1000)).padStart(2, '0');
    DOM.sessionDuration.textContent = `Running for: ${hrs}:${mins}:${secs}`;
}

// ==========================================================================
// WORLD CLOCK PANEL
// ==========================================================================
function updateWorldClocks() {
    if (state.currentTab !== 'world' && state.currentTab !== 'clock') return; // Optimize
    
    // If on World page, rebuild or update existing timezone cards
    if (state.currentTab === 'world') {
        renderWorldClocks();
    }
}

function renderWorldClocks() {
    DOM.worldClocksContainer.innerHTML = '';
    
    if (state.worldClocks.length === 0) {
        DOM.worldClocksContainer.innerHTML = `
            <div class="empty-state w-full" style="grid-column: 1 / -1;">
                <i class="fa-solid fa-globe"></i>
                <p>No world clocks added yet</p>
            </div>
        `;
        return;
    }

    state.worldClocks.forEach(item => {
        try {
            const now = new Date();
            
            // Format time for this specific timezone
            const timeOptions = {
                timeZone: item.zone,
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
                hour12: !state.settings.is24h
            };
            
            const dateOptions = {
                timeZone: item.zone,
                weekday: 'short',
                month: 'short',
                day: 'numeric',
                year: 'numeric'
            };

            const timeString = new Intl.DateTimeFormat('en-US', timeOptions).format(now);
            const dateString = new Intl.DateTimeFormat('en-US', dateOptions).format(now);
            
            // Extract AM/PM if not 24h
            let displayDigits = timeString;
            let ampmBadge = '';
            
            if (!state.settings.is24h) {
                const parts = timeString.split(' ');
                displayDigits = parts[0];
                ampmBadge = parts[1] || '';
            }

            const card = document.createElement('div');
            card.className = 'glass-card world-clock-card';
            card.innerHTML = `
                <div class="world-card-header">
                    <div class="world-card-info">
                        <h3>${item.label || item.zone.split('/').pop().replace('_', ' ')}</h3>
                        <div class="timezone-label">${item.zone}</div>
                    </div>
                    <button class="delete-tz-btn" data-id="${item.id}" title="Remove Clock">
                        <i class="fa-solid fa-trash-can"></i>
                    </button>
                </div>
                <div class="world-card-time">
                    <span class="world-time-digits">${displayDigits}</span>
                    ${ampmBadge ? `<span class="world-time-ampm">${ampmBadge}</span>` : ''}
                </div>
                <div class="world-card-date">${dateString}</div>
            `;
            
            // Wire up delete button click
            card.querySelector('.delete-tz-btn').addEventListener('click', () => {
                deleteWorldClock(item.id);
            });

            DOM.worldClocksContainer.appendChild(card);
        } catch (e) {
            console.error("Error rendering timezone card for", item.zone, e);
        }
    });
}

function addWorldClock() {
    const zone = DOM.tzSelect.value;
    const rawLabel = DOM.tzLabel.value.trim();
    const label = rawLabel || zone.split('/').pop().replace('_', ' ');

    // Check duplicate
    const exists = state.worldClocks.find(c => c.zone === zone && c.label === label);
    if (exists) {
        showToast("Timezone card already exists", "error");
        return;
    }

    const newClock = {
        id: Date.now().toString(),
        zone: zone,
        label: label
    };

    state.worldClocks.push(newClock);
    saveWorldClocks();
    renderWorldClocks();
    DOM.tzLabel.value = '';
    showToast(`Added ${label} successfully!`, "success");
}

function deleteWorldClock(id) {
    state.worldClocks = state.worldClocks.filter(c => c.id !== id);
    saveWorldClocks();
    renderWorldClocks();
    showToast("Removed timezone clock", "info");
}

// ==========================================================================
// ALARM CONTROLS & CHECKER
// ==========================================================================
let activeDaysSelected = new Set();

function initAlarmForm() {
    // Setup default values based on current time
    const now = new Date();
    let currentHrs = now.getHours();
    let currentMins = String(now.getMinutes()).padStart(2, '0');
    let ap = 'AM';
    
    if (currentHrs >= 12) {
        ap = 'PM';
        if (currentHrs > 12) currentHrs -= 12;
    } else if (currentHrs === 0) {
        currentHrs = 12;
    }
    
    DOM.alarmHour.value = String(currentHrs).padStart(2, '0');
    DOM.alarmMinute.value = currentMins;
    DOM.alarmAmpm.value = ap;
    DOM.alarmLabel.value = 'Wake Up';
    
    // Reset day selector
    activeDaysSelected.clear();
    DOM.daySelectBtns.forEach(btn => btn.classList.remove('selected'));
}

function toggleDaySelection(btn) {
    const val = parseInt(btn.dataset.val);
    if (activeDaysSelected.has(val)) {
        activeDaysSelected.delete(val);
        btn.classList.remove('selected');
    } else {
        activeDaysSelected.add(val);
        btn.classList.add('selected');
    }
}

function saveAlarm() {
    const rawHour = parseInt(DOM.alarmHour.value);
    const rawMinute = parseInt(DOM.alarmMinute.value);
    const ampm = DOM.alarmAmpm.value;
    const label = DOM.alarmLabel.value.trim() || 'Alarm';

    if (isNaN(rawHour) || rawHour < 1 || rawHour > 12) {
        showToast("Invalid hours set (1-12)", "error");
        return;
    }
    if (isNaN(rawMinute) || rawMinute < 0 || rawMinute > 59) {
        showToast("Invalid minutes set (0-59)", "error");
        return;
    }

    // Convert to standard 24h variables internally for easy checking
    let checkHour = rawHour;
    if (ampm === 'PM' && rawHour < 12) checkHour += 12;
    if (ampm === 'AM' && rawHour === 12) checkHour = 0;

    const newAlarm = {
        id: Date.now().toString(),
        hour: checkHour,
        minute: rawMinute,
        displayHour: String(rawHour).padStart(2, '0'),
        displayMinute: String(rawMinute).padStart(2, '0'),
        ampm: ampm,
        label: label,
        days: Array.from(activeDaysSelected).sort(),
        enabled: true
    };

    state.alarms.push(newAlarm);
    saveAlarms();
    renderAlarms();
    initAlarmForm();
    updateQuickAlarm();
    showToast(`Alarm set for ${newAlarm.displayHour}:${newAlarm.displayMinute} ${newAlarm.ampm}`, "success");
}

function renderAlarms() {
    DOM.alarmsContainer.innerHTML = '';
    
    if (state.alarms.length === 0) {
        DOM.alarmEmptyState.classList.remove('hidden');
        return;
    }
    DOM.alarmEmptyState.classList.add('hidden');

    // Day Mapping Labels
    const daysAbbr = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

    state.alarms.forEach(alarm => {
        const row = document.createElement('div');
        row.className = `alarm-row ${alarm.enabled ? '' : 'disabled-alarm'}`;
        
        let repeatText = 'Once';
        if (alarm.days.length === 7) {
            repeatText = 'Everyday';
        } else if (alarm.days.length > 0) {
            repeatText = alarm.days.map(d => daysAbbr[d]).join(', ');
        }

        row.innerHTML = `
            <div class="alarm-row-info">
                <div class="alarm-row-time">
                    <span class="alarm-row-digits">${alarm.displayHour}:${alarm.displayMinute}</span>
                    <span class="alarm-row-ampm">${alarm.ampm}</span>
                </div>
                <div class="alarm-row-label">${alarm.label} • <span class="alarm-row-days">${repeatText}</span></div>
            </div>
            <div class="alarm-row-controls">
                <label class="toggle-switch">
                    <input type="checkbox" class="alarm-toggle-chk" data-id="${alarm.id}" ${alarm.enabled ? 'checked' : ''}>
                    <span class="slider"></span>
                </label>
                <button class="delete-tz-btn delete-alarm-btn" data-id="${alarm.id}" title="Delete Alarm">
                    <i class="fa-solid fa-trash-can"></i>
                </button>
            </div>
        `;

        // Bind Switch toggle
        row.querySelector('.alarm-toggle-chk').addEventListener('change', (e) => {
            toggleAlarmEnabled(alarm.id, e.target.checked);
        });

        // Bind delete action
        row.querySelector('.delete-alarm-btn').addEventListener('click', () => {
            deleteAlarm(alarm.id);
        });

        DOM.alarmsContainer.appendChild(row);
    });
}

function toggleAlarmEnabled(id, isEnabled) {
    const alarm = state.alarms.find(a => a.id === id);
    if (alarm) {
        alarm.enabled = isEnabled;
        saveAlarms();
        renderAlarms();
        updateQuickAlarm();
        showToast(isEnabled ? "Alarm enabled" : "Alarm disabled", "info");
    }
}

function deleteAlarm(id) {
    state.alarms = state.alarms.filter(a => a.id !== id);
    saveAlarms();
    renderAlarms();
    updateQuickAlarm();
    showToast("Alarm deleted", "info");
}

function updateQuickAlarm() {
    const activeAlarms = state.alarms.filter(a => a.enabled);
    if (activeAlarms.length === 0) {
        DOM.quickAlarmStatus.textContent = 'None scheduled';
        return;
    }
    
    // Sort alarms to find nearest (just basic scheduling display)
    const nearest = activeAlarms[0];
    DOM.quickAlarmStatus.textContent = `${nearest.displayHour}:${nearest.displayMinute} ${nearest.ampm}`;
}

// Alarm checking logic run inside updateClock loop (at 1-second boundary)
let alarmCheckedMinute = -1;

function checkAlarms(dateObj) {
    const currentHour = dateObj.getHours();
    const currentMin = dateObj.getMinutes();
    const currentSec = dateObj.getSeconds();
    const currentDay = dateObj.getDay();

    // Only trigger once per minute boundary
    if (currentMin === alarmCheckedMinute && currentSec < 2) return;
    
    state.alarms.forEach(alarm => {
        if (!alarm.enabled) return;

        // Check hour and minute
        if (alarm.hour === currentHour && alarm.minute === currentMin) {
            // Check days repeat constraints
            if (alarm.days.length === 0 || alarm.days.includes(currentDay)) {
                triggerAlarm(alarm);
                alarmCheckedMinute = currentMin;
            }
        }
    });
}

function triggerAlarm(alarm) {
    state.firingAlarm = alarm;
    
    // Format Display
    DOM.alarmTriggerLabel.textContent = alarm.label || 'ALARM ACTIVE';
    DOM.alarmTriggerTime.textContent = `${alarm.displayHour}:${alarm.displayMinute} ${alarm.ampm}`;
    
    // Show overlay modal
    DOM.alarmTriggerOverlay.classList.remove('hidden');
    
    // Start Audio Beeping Synthesizer
    startAlarmSound();
}

function snoozeAlarm() {
    if (!state.firingAlarm) return;
    
    const currAlarm = state.firingAlarm;
    
    // Snooze adds 5 minutes
    const snoozeTime = new Date();
    snoozeTime.setMinutes(snoozeTime.getMinutes() + 5);

    let checkHour = snoozeTime.getHours();
    const rawMinute = snoozeTime.getMinutes();
    
    let ap = 'AM';
    let rawHour = checkHour;
    if (checkHour >= 12) {
        ap = 'PM';
        if (checkHour > 12) rawHour -= 12;
    } else if (checkHour === 0) {
        rawHour = 12;
    }

    const snoozedAlarm = {
        id: 'snooze_' + Date.now().toString(),
        hour: checkHour,
        minute: rawMinute,
        displayHour: String(rawHour).padStart(2, '0'),
        displayMinute: String(rawMinute).padStart(2, '0'),
        ampm: ap,
        label: `Snooze: ${currAlarm.label}`,
        days: [],
        enabled: true
    };

    state.alarms.push(snoozedAlarm);
    
    showToast(`Snoozed alarm for 5 minutes (${snoozedAlarm.displayHour}:${snoozedAlarm.displayMinute} ${snoozedAlarm.ampm})`, "info");
    dismissAlarm();
}

function dismissAlarm() {
    stopAlarmSound();
    DOM.alarmTriggerOverlay.classList.add('hidden');
    
    // If the alarm was a snooze alarm, remove it so it doesn't clutter
    if (state.firingAlarm && state.firingAlarm.id.startsWith('snooze_')) {
        state.alarms = state.alarms.filter(a => a.id !== state.firingAlarm.id);
        saveAlarms();
        renderAlarms();
    }
    
    state.firingAlarm = null;
}

// ==========================================================================
// PRECISION STOPWATCH CONTROLLER
// ==========================================================================
function updateStopwatch() {
    if (!state.stopwatch.isRunning) return;

    const delta = performance.now() - state.stopwatch.startTime + state.stopwatch.elapsedTime;
    
    const hrs = String(Math.floor(delta / 3600000)).padStart(2, '0');
    const mins = String(Math.floor((delta % 3600000) / 60000)).padStart(2, '0');
    const secs = String(Math.floor((delta % 60000) / 1000)).padStart(2, '0');
    const ms = String(Math.floor((delta % 1000) / 10)).padStart(2, '0'); // hundredths of seconds

    DOM.swHours.textContent = hrs;
    DOM.swMinutes.textContent = mins;
    DOM.swSeconds.textContent = secs;
    DOM.swMs.textContent = `.${ms}`;

    // Loop
    state.stopwatch.timerId = requestAnimationFrame(updateStopwatch);
}

function startStopwatch() {
    initAudioContext();
    if (state.stopwatch.isRunning) {
        // PAUSE Action
        state.stopwatch.isRunning = false;
        cancelAnimationFrame(state.stopwatch.timerId);
        state.stopwatch.elapsedTime += performance.now() - state.stopwatch.startTime;
        
        DOM.swStartBtn.innerHTML = '<i class="fa-solid fa-play"></i> Start';
        DOM.swLapBtn.disabled = true;
        DOM.swResetBtn.disabled = false;
        showToast("Stopwatch paused", "info");
    } else {
        // START Action
        state.stopwatch.isRunning = true;
        state.stopwatch.startTime = performance.now();
        state.stopwatch.timerId = requestAnimationFrame(updateStopwatch);

        DOM.swStartBtn.innerHTML = '<i class="fa-solid fa-pause"></i> Pause';
        DOM.swLapBtn.disabled = false;
        DOM.swResetBtn.disabled = true;
    }
}

function resetStopwatch() {
    state.stopwatch.isRunning = false;
    cancelAnimationFrame(state.stopwatch.timerId);
    state.stopwatch.elapsedTime = 0;
    state.stopwatch.laps = [];

    DOM.swHours.textContent = '00';
    DOM.swMinutes.textContent = '00';
    DOM.swSeconds.textContent = '00';
    DOM.swMs.textContent = '.00';

    DOM.swStartBtn.innerHTML = '<i class="fa-solid fa-play"></i> Start';
    DOM.swLapBtn.disabled = true;
    DOM.swResetBtn.disabled = true;
    
    // Clear Laps DOM
    DOM.lapsTbody.innerHTML = `
        <tr id="laps-empty-state">
            <td colspan="3" class="text-center text-muted">No laps recorded yet</td>
        </tr>
    `;
    showToast("Stopwatch reset", "info");
}

function addStopwatchLap() {
    const delta = performance.now() - state.stopwatch.startTime + state.stopwatch.elapsedTime;
    
    const formattedTime = (val) => {
        const hrs = String(Math.floor(val / 3600000)).padStart(2, '0');
        const mins = String(Math.floor((val % 3600000) / 60000)).padStart(2, '0');
        const secs = String(Math.floor((val % 60000) / 1000)).padStart(2, '0');
        const ms = String(Math.floor((val % 1000) / 10)).padStart(2, '0');
        return `${hrs}:${mins}:${secs}.${ms}`;
    };

    const currentCumulative = formattedTime(delta);
    
    // Calculate difference between this lap and previous lap
    let previousDelta = 0;
    if (state.stopwatch.laps.length > 0) {
        previousDelta = state.stopwatch.laps[0].rawTime;
    }
    const lapDelta = delta - previousDelta;
    const lapTimeStr = formattedTime(lapDelta);

    const lapObj = {
        number: state.stopwatch.laps.length + 1,
        lapTime: lapTimeStr,
        cumulative: currentCumulative,
        rawTime: delta
    };

    // Prepend to array
    state.stopwatch.laps.unshift(lapObj);

    // Render in table
    const empty = document.getElementById('laps-empty-state');
    if (empty) empty.remove();

    const tr = document.createElement('tr');
    tr.innerHTML = `
        <td>Lap ${lapObj.number}</td>
        <td>${lapObj.lapTime}</td>
        <td>${lapObj.cumulative}</td>
    `;
    
    DOM.lapsTbody.insertBefore(tr, DOM.lapsTbody.firstChild);
}

// ==========================================================================
// COUNTDOWN TIMER
// ==========================================================================
let timerProgressLength = 565.48; // Circumference match

function updateCountdownProgress() {
    if (!state.countdown.isRunning || state.countdown.isPaused) return;

    const now = Date.now();
    const remaining = Math.max(0, Math.ceil((state.countdown.endTime - now) / 1000));
    
    state.countdown.remainingSeconds = remaining;

    // Render Display digits
    const hrs = Math.floor(remaining / 3600);
    const mins = Math.floor((remaining % 3600) / 60);
    const secs = remaining % 60;
    
    let displayStr = '';
    if (hrs > 0) {
        displayStr = `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    } else {
        displayStr = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    }
    DOM.cdDisplay.textContent = displayStr;

    // Render Circular Progress
    const ratio = remaining / state.countdown.totalSeconds;
    const offset = timerProgressLength - (timerProgressLength * ratio);
    DOM.timerProgress.style.strokeDashoffset = offset;

    // Timer Ending Alert Condition
    if (remaining <= 0) {
        triggerTimerFinished();
        return;
    }

    state.countdown.timerId = setTimeout(updateCountdownProgress, 200);
}

function startCountdown() {
    initAudioContext();
    const hours = parseInt(DOM.cdHours.value) || 0;
    const minutes = parseInt(DOM.cdMinutes.value) || 0;
    const seconds = parseInt(DOM.cdSeconds.value) || 0;

    const total = (hours * 3600) + (minutes * 60) + seconds;

    if (total <= 0) {
        showToast("Please enter a countdown duration longer than 0 seconds.", "error");
        return;
    }

    state.countdown.totalSeconds = total;
    state.countdown.remainingSeconds = total;
    state.countdown.isRunning = true;
    state.countdown.isPaused = false;
    state.countdown.endTime = Date.now() + (total * 1000);

    // Swap displays
    DOM.timerSetup.classList.add('hidden');
    DOM.timerActive.classList.remove('hidden');

    DOM.timerProgress.style.strokeDashoffset = 0; // Filled starting position

    updateCountdownProgress();
    showToast("Countdown started", "success");
}

function pauseCountdown() {
    if (!state.countdown.isRunning) return;

    if (state.countdown.isPaused) {
        // Resume action
        state.countdown.isPaused = false;
        state.countdown.endTime = Date.now() + (state.countdown.remainingSeconds * 1000);
        DOM.cdPauseBtn.innerHTML = '<i class="fa-solid fa-pause"></i> Pause';
        updateCountdownProgress();
        showToast("Timer resumed", "info");
    } else {
        // Pause action
        state.countdown.isPaused = true;
        clearTimeout(state.countdown.timerId);
        DOM.cdPauseBtn.innerHTML = '<i class="fa-solid fa-play"></i> Resume';
        showToast("Timer paused", "info");
    }
}

function cancelCountdown() {
    clearTimeout(state.countdown.timerId);
    state.countdown.isRunning = false;
    state.countdown.isPaused = false;

    // Reset buttons and interface views
    DOM.cdPauseBtn.innerHTML = '<i class="fa-solid fa-pause"></i> Pause';
    DOM.timerSetup.classList.remove('hidden');
    DOM.timerActive.classList.add('hidden');
    
    showToast("Timer cancelled", "info");
}

function triggerTimerFinished() {
    state.countdown.isRunning = false;
    
    // Flash Overlay Alert Modal
    const dummyAlarm = {
        id: 'timer_finished',
        label: 'COUNTDOWN TIMER FINISHED',
        displayHour: '00',
        displayMinute: '00',
        ampm: 'TIMER',
        enabled: true
    };
    
    triggerAlarm(dummyAlarm);

    // Return to setup layout
    DOM.timerSetup.classList.remove('hidden');
    DOM.timerActive.classList.add('hidden');
}

// ==========================================================================
// TABS CONTROLLER (NAVIGATION)
// ==========================================================================
function switchTab(targetTabId) {
    state.currentTab = targetTabId;

    // Toggle menu button active states
    DOM.navItems.forEach(item => {
        if (item.dataset.tab === targetTabId) {
            item.classList.add('active');
        } else {
            item.classList.remove('active');
        }
    });

    // Show selected panel
    DOM.tabPanels.forEach(panel => {
        if (panel.id === `panel-${targetTabId}`) {
            panel.classList.add('active');
        } else {
            panel.classList.remove('active');
        }
    });

    // Custom Header updates per view
    let title = 'Digital Clock';
    let subtitle = 'Live time, date, and calendar status';
    
    switch (targetTabId) {
        case 'clock':
            title = 'Digital Clock';
            subtitle = 'Live time, date, and calendar status';
            break;
        case 'world':
            title = 'World Clock';
            subtitle = 'Track time zones globally across business offices';
            renderWorldClocks();
            break;
        case 'alarm':
            title = 'Alarms Panel';
            subtitle = 'Add wake alerts and customizable schedule timers';
            renderAlarms();
            break;
        case 'timer':
            title = 'Precision Chronometer';
            subtitle = 'Engineered stopwatches and interval countdown meters';
            switchSubTab(state.activeSubTab);
            break;
        case 'settings':
            title = 'System Configuration';
            subtitle = 'Configure UI aesthetics, sound engines, and dimensions';
            break;
    }

    DOM.viewTitle.textContent = title;
    DOM.viewSubtitle.textContent = subtitle;
}

function switchSubTab(subTabId) {
    state.activeSubTab = subTabId;
    
    DOM.timerTabBtns.forEach(btn => {
        if (btn.dataset.subtab === subTabId) {
            btn.classList.add('active');
        } else {
            btn.classList.remove('active');
        }
    });

    DOM.subTabPanels.forEach(panel => {
        if (panel.id === `subpanel-${subTabId}`) {
            panel.classList.add('active');
        } else {
            panel.classList.remove('active');
        }
    });
}

// ==========================================================================
// EVENT LISTENERS & INITIALIZATION
// ==========================================================================
function bindEvents() {
    // Navigation items
    DOM.navItems.forEach(item => {
        item.addEventListener('click', () => {
            initAudioContext(); // browser autoplay policy bypass
            switchTab(item.dataset.tab);
        });
    });

    // Chrono Tab Toggles (Stopwatch vs Countdown)
    DOM.timerTabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            switchSubTab(btn.dataset.subtab);
        });
    });

    // Settings Interactive Toggles
    DOM.toggle24h.addEventListener('change', (e) => {
        state.settings.is24h = e.target.checked;
        saveSettings();
        applyThemeAndFont();
        renderWorldClocks();
        renderAlarms();
    });

    DOM.toggleSeconds.addEventListener('change', (e) => {
        state.settings.showSeconds = e.target.checked;
        saveSettings();
        applyThemeAndFont();
    });

    DOM.toggleMs.addEventListener('change', (e) => {
        state.settings.showMs = e.target.checked;
        saveSettings();
        applyThemeAndFont();
    });

    DOM.toggleAudioTicks.addEventListener('change', (e) => {
        state.settings.audioTicks = e.target.checked;
        saveSettings();
        applyThemeAndFont();
        initAudioContext();
    });

    // Theme selector
    DOM.themeCards.forEach(card => {
        card.addEventListener('click', () => {
            state.settings.theme = card.dataset.theme;
            saveSettings();
            applyThemeAndFont();
            showToast(`Theme changed to ${card.querySelector('span').textContent}`, "info");
        });
    });

    // Font Selector
    DOM.fontBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            state.settings.font = btn.dataset.font;
            saveSettings();
            applyThemeAndFont();
            showToast("Digital Font Family updated", "info");
        });
    });

    // World Clock add button
    DOM.addTzBtn.addEventListener('click', addWorldClock);

    // Alarm Form actions
    DOM.daySelectBtns.forEach(btn => {
        btn.addEventListener('click', () => toggleDaySelection(btn));
    });
    DOM.saveAlarmBtn.addEventListener('click', saveAlarm);

    // Alarm active firing actions
    DOM.alarmDismissBtn.addEventListener('click', dismissAlarm);
    DOM.alarmSnoozeBtn.addEventListener('click', snoozeAlarm);

    // Stopwatch triggers
    DOM.swStartBtn.addEventListener('click', startStopwatch);
    DOM.swLapBtn.addEventListener('click', addStopwatchLap);
    DOM.swResetBtn.addEventListener('click', resetStopwatch);

    // Countdown triggers
    DOM.startCdBtn.addEventListener('click', startCountdown);
    DOM.cdPauseBtn.addEventListener('click', pauseCountdown);
    DOM.cdCancelBtn.addEventListener('click', cancelCountdown);
}

// App Entrypoint
window.addEventListener('DOMContentLoaded', () => {
    loadSettings();
    applyThemeAndFont();
    bindEvents();
    
    // Core Clock Tick Loops
    requestAnimationFrame(updateClock);
    
    // Init state rendering
    renderAlarms();
    updateQuickAlarm();
    initAlarmForm();
    
    console.log("Modern Clock Initialized Successfully.");
});
