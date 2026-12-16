// Articles Data
const articles = [
  {
    title: "Understanding Your Cycle",
    category: "Health",
    text: "Learn the phases of the menstrual cycle and how they affect your body.",
    link: "https://pmc.ncbi.nlm.nih.gov/articles/PMC8098749/?utm_source=chatgpt.com"
  },
  {
    title: "Nutrition & Wellness",
    category: "Wellness",
    text: "Discover how diet impacts reproductive health and hormone balance.",
    link: "https://pmc.ncbi.nlm.nih.gov/articles/PMC12083016/"
  },
  {
    title: "Safe Decision Making",
    category: "Safety",
    text: "Resources and tips for informed reproductive health choices.",
    link: "https://link.springer.com/article/10.1186/s12889-021-11926-y"
  },
  {
    title: "STIs and Protection",
    category: "Health",
    text: "Stay informed about sexually transmitted infections and prevention methods.",
    link: "https://pmc.ncbi.nlm.nih.gov/articles/PMC9332350/"
  },
];

const articlesContainer = document.getElementById("articlesContainer");
const searchInput = document.getElementById("searchInput");
const filterBtns = document.querySelectorAll(".filter-btn");

let currentCategory = "all";

function renderArticles() {
  const searchTerm = searchInput.value.toLowerCase();
  articlesContainer.innerHTML = "";

  const filtered = articles.filter((a) => {
    const matchesSearch = a.title.toLowerCase().includes(searchTerm);
    const matchesCategory = currentCategory === "all" || a.category === currentCategory;
    return matchesSearch && matchesCategory;
  });

  if (filtered.length === 0) {
    articlesContainer.innerHTML = `<p style="grid-column: 1/-1; text-align: center; padding: 2rem;">No articles found matching your search.</p>`;
    return;
  }

  filtered.forEach((article) => {
    const card = document.createElement("div");
    card.className = "article-card";
    card.innerHTML = `
      <div class="article-content">
        <span class="article-tag">${article.category}</span>
        <h3>${article.title}</h3>
        <p>${article.text}</p>
        <a href="${article.link}" target="_blank" class="read-more">Read Article ➔</a>
      </div>
    `;
    articlesContainer.appendChild(card);
  });
}

// Search Event
searchInput.addEventListener("input", renderArticles);

// Filter Button Events
filterBtns.forEach(btn => {
  btn.addEventListener("click", () => {
    // UI Update
    filterBtns.forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    
    // Logic Update
    currentCategory = btn.getAttribute("data-category");
    renderArticles();
  });
});

// Initial Render
renderArticles();
// Cycle Tracker Prediction
/**
 * My Calendar Clone - Core Logic
 * Handles infinite navigation and cycle predictions
 */

// --- 1. Initial State ---
let viewDate = new Date(); // Controls which month the user is LOOKING at
let userStartDate = new Date(); // The anchor date for predictions
let userCycleLength = 28;
let userPeriodDuration = 5;

// --- 2. DOM Elements ---
const monthDisplay = document.getElementById("currentMonthDisplay");
const gridContainer = document.getElementById("singleMonthWrap");
const startInput = document.getElementById("ctStart");
const cycleInput = document.getElementById("ctCycle");
const durationInput = document.getElementById("ctDuration");
const hasTracker = !!(monthDisplay && gridContainer && startInput && cycleInput && durationInput);


if (hasTracker) {
// --- 3. Helper Functions (UTC Safe) ---
const parseDateInput = (val) => {
    if (!val) return null;
    const [y, m, d] = val.split("-").map(Number);
    return new Date(Date.UTC(y, m - 1, d));
};

const addDaysUTC = (date, days) => {
    const result = new Date(date);
    result.setUTCDate(result.getUTCDate() + days);
    return result;
};

// --- 4. Prediction Engine ---
function calculateCycleMarks() {
    const marks = new Map();
    if (!userStartDate) return marks;

    // We start generating cycles from 6 months before the user's "Last Start Date"
    // to ensure the calendar is populated if the user scrolls backward.
    let currentCycleStart = new Date(userStartDate);
    currentCycleStart = addDaysUTC(currentCycleStart, -(userCycleLength * 6));

    // Generate 18 consecutive cycles (approx 1.5 years of data)
    for (let i = 0; i < 18; i++) {
        // A. Mark Period Days (Pink Dots)
        for (let p = 0; p < userPeriodDuration; p++) {
            const d = addDaysUTC(currentCycleStart, p);
            marks.set(d.toISOString().slice(0, 10), { period: true });
        }
        
        // B. Calculate Ovulation (Standard: 14 days before the NEXT period)
        const nextCycleStart = addDaysUTC(currentCycleStart, userCycleLength);
        const ovulationDay = addDaysUTC(nextCycleStart, -14);
        const ovKey = ovulationDay.toISOString().slice(0, 10);
        
        // C. Mark Fertile Window (Teal Dots: 4 days before to 1 day after ovulation)
        for (let f = -4; f <= 1; f++) {
            const fertileDay = addDaysUTC(ovulationDay, f);
            const fKey = fertileDay.toISOString().slice(0, 10);
            // Only mark as fertile if it's not already marked as a period day
            if (!marks.has(fKey)) marks.set(fKey, {});
            marks.get(fKey).fertile = true;
        }

        // D. Mark Ovulation (Teal Circle)
        if (!marks.has(ovKey)) marks.set(ovKey, {});
        marks.get(ovKey).ovulation = true;

        currentCycleStart = nextCycleStart;
    }
    return marks;
}

// --- 5. Calendar Grid Generator ---
function createMonthGrid(year, monthIndex) {
    const first = new Date(Date.UTC(year, monthIndex, 1));
    const last = new Date(Date.UTC(year, monthIndex + 1, 0));
    const startDay = first.getUTCDay(); // 0 = Sunday
    const cells = [];

    // Fill leading empty spaces from the previous month
    for (let i = startDay - 1; i >= 0; i--) {
        cells.push({ date: addDaysUTC(first, -(i + 1)), outside: true });
    }
    // Fill current month days
    for (let d = 1; d <= last.getUTCDate(); d++) {
        cells.push({ date: new Date(Date.UTC(year, monthIndex, d)), outside: false });
    }
    // Fill trailing spaces to complete the 7-column grid
    while (cells.length % 7 !== 0) {
        const lastDate = cells[cells.length - 1].date;
        cells.push({ date: addDaysUTC(lastDate, 1), outside: true });
    }
    return cells;
}

// --- 6. UI Renderer ---
function renderCalendar() {
    gridContainer.innerHTML = "";
    
    // Update Month Label (e.g., "October 2026")
    monthDisplay.textContent = viewDate.toLocaleString('default', { month: 'long', year: 'numeric' });

    const marks = calculateCycleMarks();
    const year = viewDate.getUTCFullYear();
    const monthIdx = viewDate.getUTCMonth();
    const cells = createMonthGrid(year, monthIdx);
    const todayKey = new Date().toISOString().slice(0, 10);

    // Create S M T W T F S header
    const weekHeader = document.createElement("div");
    weekHeader.className = "weekdays";
    ['S','M','T','W','T','F','S'].forEach(day => {
        const d = document.createElement("div");
        d.textContent = day;
        weekHeader.appendChild(d);
    });
    gridContainer.appendChild(weekHeader);

    // Create the grid of days
    const daysGrid = document.createElement("div");
    daysGrid.className = "days-grid";

    cells.forEach(cell => {
        const cellEl = document.createElement("div");
        cellEl.className = "day-cell" + (cell.outside ? " outside" : "");
        const key = cell.date.toISOString().slice(0, 10);

        const num = document.createElement("div");
        num.className = "day-num";
        num.textContent = cell.date.getUTCDate();

        // Apply Predictions
        const mark = marks.get(key);
        if (mark) {
            if (mark.period) num.classList.add("period");
            else if (mark.fertile) num.classList.add("fertile");
            if (mark.ovulation) {
                num.classList.remove("fertile"); // Circle takes priority over dot
                num.classList.add("ovulation");
            }
        }

        // Highlight "Today"
        if (key === todayKey) cellEl.classList.add("today");

        cellEl.appendChild(num);
        daysGrid.appendChild(cellEl);
    });

    gridContainer.appendChild(daysGrid);
}

// --- 7. Interaction Listeners ---

// Month Navigation
document.getElementById("prevMonth").onclick = () => {
    viewDate.setMonth(viewDate.getMonth() - 1);
    renderCalendar();
};

document.getElementById("nextMonth").onclick = () => {
    viewDate.setMonth(viewDate.getMonth() + 1);
    renderCalendar();
};

// Live Update Settings
[startInput, cycleInput, durationInput].forEach(input => {
    input.oninput = () => {
        userStartDate = parseDateInput(startInput.value);
        userCycleLength = parseInt(cycleInput.value) || 28;
        userPeriodDuration = parseInt(durationInput.value) || 5;
        renderCalendar();
    };
});

// --- 8. Initialization ---
// Set the input field to today's date by default
const todayStr = new Date().toISOString().split('T')[0];
startInput.value = todayStr;
userStartDate = parseDateInput(todayStr);

// Initial Render
renderCalendar();

// Note: Forum posts are managed interactively by forum.js

// --- 9. Cycle Entry Persistence (local + server) ---
const CYCLE_ENTRIES_KEY = 'hercycleEntries';

function loadSavedCycleEntries() {
  try { return JSON.parse(localStorage.getItem(CYCLE_ENTRIES_KEY) || '[]'); }
  catch { return []; }
}

function saveCycleEntryLocal(entry) {
  const entries = loadSavedCycleEntries().filter(e => e.period_start_date !== entry.period_start_date);
  entries.push(entry);
  entries.sort((a,b) => a.period_start_date.localeCompare(b.period_start_date));
  localStorage.setItem(CYCLE_ENTRIES_KEY, JSON.stringify(entries));
  localStorage.setItem('hercycleLastCycle', JSON.stringify(entry));
  return entries;
}

function getLatestCycleEntry() {
  const entries = loadSavedCycleEntries();
  if (entries.length) return entries[entries.length - 1];
  try { return JSON.parse(localStorage.getItem('hercycleLastCycle') || 'null'); } catch { return null; }
}

function applyCycleEntry(entry, options = {}) {
  if (!entry || !entry.period_start_date) return;
  userStartDate = parseDateInput(entry.period_start_date);
  userCycleLength = parseInt(entry.cycle_length, 10) || 28;
  userPeriodDuration = parseInt(entry.period_duration, 10) || 5;
  startInput.value = entry.period_start_date;
  cycleInput.value = String(userCycleLength);
  durationInput.value = String(userPeriodDuration);
  if (options.jumpToDate && userStartDate) {
    viewDate = new Date(Date.UTC(userStartDate.getUTCFullYear(), userStartDate.getUTCMonth(), 1));
  }
  renderCalendar();
}

function formatDateLong(iso) {
  const d = parseDateInput(iso);
  if (!d) return iso;
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
}

function renderSavedEntries() {
  const list = document.getElementById('savedEntriesList');
  const count = document.getElementById('savedEntriesCount');
  if (!list) return;
  const entries = loadSavedCycleEntries().slice().sort((a,b) => b.period_start_date.localeCompare(a.period_start_date));
  const latest = entries[0]?.period_start_date || null;
  if (count) {
    count.textContent = entries.length
      ? `${entries.length} saved • Latest ${formatDateLong(latest)}`
      : 'No entries yet';
  }
  if (!entries.length) {
    list.innerHTML = '<p class="empty-entries">No saved entries yet. Save your first cycle to build your monthly tracking history.</p>';
    return;
  }
  list.innerHTML = entries.slice(0, 8).map((entry, index) => {
    const active = entry.period_start_date === latest ? ' active' : '';
    const label = index === 0 ? 'Latest' : 'Saved';
    return `
      <button type="button" class="saved-entry-item${active}" data-date="${entry.period_start_date}" title="View this saved cycle">
        <span class="saved-entry-date">${label}: ${formatDateLong(entry.period_start_date)}</span>
        <span class="saved-entry-meta">${entry.cycle_length} day cycle • ${entry.period_duration} day period</span>
      </button>`;
  }).join('');

  list.querySelectorAll('.saved-entry-item').forEach(btn => {
    btn.addEventListener('click', () => {
      const date = btn.getAttribute('data-date');
      const entry = loadSavedCycleEntries().find(e => e.period_start_date === date);
      if (entry) {
        localStorage.setItem('hercycleLastCycle', JSON.stringify(entry));
        applyCycleEntry(entry, { jumpToDate: true });
        renderSavedEntries();
        const msg = document.getElementById('cycleSaveMsg');
        if (msg) {
          msg.textContent = `Showing saved entry: ${formatDateLong(entry.period_start_date)}.`;
          msg.className = 'cycle-save-msg success';
        }
      }
    });
  });
}

async function fetchServerCycles() {
  try {
    const res = await fetch('/auth/cycle', { credentials: 'same-origin' });
    if (!res.ok) return null;
    const data = await res.json();
    if (!data.success || !Array.isArray(data.cycles)) return null;
    return data.cycles;
  } catch { return null; }
}

async function hydrateCycleTracker() {
  const msg = document.getElementById('cycleSaveMsg');
  const serverCycles = await fetchServerCycles();

  // serverCycles === null means not logged in / request failed -> keep local data as-is.
  // An array (even empty) means logged in -> server is the source of truth.
  if (Array.isArray(serverCycles)) {
    const byDate = new Map();

    // Start with server entries (source of truth)
    serverCycles.forEach(c => {
      const iso = String(c.period_start_date || "").slice(0, 10);
      if (!iso) return;
      byDate.set(iso, {
        period_start_date: iso,
        cycle_length: parseInt(c.cycle_length, 10) || 28,
        period_duration: parseInt(c.period_duration, 10) || 5,
      });
    });

    // Sync any local-only entries (e.g. saved while logged out) up to the account.
    // Keep local entries visible even if sync fails (retry on next load).
    const localEntries = loadSavedCycleEntries();
    for (const local of localEntries) {
      const iso = String(local?.period_start_date || "").slice(0, 10);
      if (!iso) continue;
      const entry = {
        period_start_date: iso,
        cycle_length: parseInt(local.cycle_length, 10) || 28,
        period_duration: parseInt(local.period_duration, 10) || 5,
      };
      if (byDate.has(iso)) continue;
      byDate.set(iso, entry); // keep visible now
      try {
        await fetch("/auth/cycle", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "same-origin",
          body: JSON.stringify(entry),
        });
      } catch {
        // Kept locally; will retry on next logged-in load.
      }
    }

    const merged = Array.from(byDate.values()).sort((a, b) =>
      a.period_start_date.localeCompare(b.period_start_date)
    );
    localStorage.setItem(CYCLE_ENTRIES_KEY, JSON.stringify(merged));
    if (merged.length) {
      localStorage.setItem('hercycleLastCycle', JSON.stringify(merged[merged.length - 1]));
      if (msg) {
        msg.textContent = `Loaded ${merged.length} saved cycle ${merged.length === 1 ? 'entry' : 'entries'} from your account.`;
        msg.className = 'cycle-save-msg success';
      }
    } else {
      localStorage.removeItem('hercycleLastCycle');
      if (msg) {
        msg.textContent = 'No saved cycle entries yet. Save your last period date to start tracking.';
        msg.className = 'cycle-save-msg';
      }
    }
  }

  const latest = getLatestCycleEntry();
  if (latest) {
    applyCycleEntry(latest, { jumpToDate: true });
  } else {
    // keep default today setup
    startInput.value = todayStr;
    userStartDate = parseDateInput(todayStr);
    renderCalendar();
  }
  renderSavedEntries();
}

// Override form handler with richer feedback + persistence
const trackerForm = document.getElementById("calendarTrackerForm");
if (trackerForm) {
  trackerForm.addEventListener("submit", async function (e) {
    e.preventDefault();
    const saveBtn = document.getElementById('saveCycleBtn');
    const msg = document.getElementById('cycleSaveMsg');
    const period_start_date = startInput.value;
    const cycle_length = parseInt(cycleInput.value, 10) || 28;
    const period_duration = parseInt(durationInput.value, 10) || 5;

    if (!period_start_date) {
      if (msg) { msg.textContent = 'Please select your last period start date.'; msg.className = 'cycle-save-msg error'; }
      return;
    }

    const entry = { period_start_date, cycle_length, period_duration };
    applyCycleEntry(entry, { jumpToDate: true });
    saveCycleEntryLocal(entry);
    renderSavedEntries();

    if (saveBtn) { saveBtn.disabled = true; saveBtn.textContent = 'Saving...'; }
    if (msg) { msg.textContent = 'Saved locally. Syncing to your account...'; msg.className = 'cycle-save-msg pending'; }

    try {
      const response = await fetch("/auth/cycle", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify(entry),
      });
      const data = await response.json().catch(() => ({}));
      if (response.ok && data.success) {
        if (msg) { msg.textContent = `Saved ${formatDateLong(period_start_date)} to your account. It will be here when you log in again.`; msg.className = 'cycle-save-msg success'; }
      } else if (response.status === 401) {
        if (msg) { msg.textContent = 'Saved on this device only (you are not logged in). Log in to save it to your account.'; msg.className = 'cycle-save-msg warning'; }
      } else {
        if (msg) { msg.textContent = (data.error || 'Saved on this device, but account sync failed.'); msg.className = 'cycle-save-msg warning'; }
      }
    } catch (error) {
      console.error(error);
      if (msg) { msg.textContent = 'Saved on this device. Network unavailable for account sync.'; msg.className = 'cycle-save-msg warning'; }
    } finally {
      if (saveBtn) { saveBtn.disabled = false; saveBtn.textContent = 'Save Cycle Entry'; }
    }
  });
}

}

function hydrateTrackerIfPresent() {
  if (!hasTracker) return;
  hydrateCycleTracker();
}

hydrateTrackerIfPresent();

const phaseDetails = {
  menstrual: {
    kicker: 'Phase 1',
    title: 'Menstrual phase',
    text: 'Your period begins as the uterine lining sheds. Energy may be lower, so rest and comfort matter most.',
    tip: 'Use warmth, hydration, and gentle movement. Track flow and symptoms to learn your pattern.'
  },
  follicular: {
    kicker: 'Phase 2',
    title: 'Follicular phase',
    text: 'After your period, estrogen rises and your body prepares an egg. Many people feel a fresh boost in energy and focus.',
    tip: 'Plan active tasks, try new workouts, and nourish yourself with balanced meals.'
  },
  ovulation: {
    kicker: 'Phase 3',
    title: 'Ovulation phase',
    text: 'An egg is released. This is your peak fertile window and often comes with your highest energy and confidence.',
    tip: 'If you are tracking fertility, this is the key window to note. Stay hydrated and listen to your body.'
  },
  luteal: {
    kicker: 'Phase 4',
    title: 'Luteal phase',
    text: 'After ovulation, progesterone rises. You may notice PMS symptoms as your body prepares for the next cycle.',
    tip: 'Prioritize sleep, steady meals, and stress relief. Be kind to yourself during mood or energy shifts.'
  }
};

function setPhaseDetails(phaseKey) {
  const details = phaseDetails[phaseKey];
  if (!details) return;
  document.querySelectorAll('.phase-orb').forEach(btn => {
    const isActive = btn.dataset.phase === phaseKey;
    btn.classList.toggle('is-active', isActive);
    btn.setAttribute('aria-pressed', String(isActive));
  });
  const card = document.getElementById('phaseDetailCard');
  const kicker = document.getElementById('phaseDetailKicker');
  const title = document.getElementById('phaseDetailTitle');
  const text = document.getElementById('phaseDetailText');
  const tip = document.getElementById('phaseDetailTipText');
  if (kicker) kicker.textContent = details.kicker;
  if (title) title.textContent = details.title;
  if (text) text.textContent = details.text;
  if (tip) tip.textContent = details.tip;
  if (card) {
    card.classList.remove('pulse');
    // restart animation
    void card.offsetWidth;
    card.classList.add('pulse');
  }
}

document.querySelectorAll('.phase-orb').forEach(btn => {
  btn.addEventListener('click', () => setPhaseDetails(btn.dataset.phase));
  btn.addEventListener('mouseenter', () => setPhaseDetails(btn.dataset.phase));
  btn.addEventListener('focus', () => setPhaseDetails(btn.dataset.phase));
});

// default phase
if (document.querySelector('.phase-orb')) setPhaseDetails('menstrual');

