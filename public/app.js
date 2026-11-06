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

        if (userStartDate) {
            const cDay = getCycleDayForDate(userStartDate, userCycleLength);
            const autoPhase = calculatePhaseFromDay(cDay, userCycleLength, userPeriodDuration);
            selectCyclePhase(autoPhase, false);
        }
    };
});

// --- 8. Initialization ---
// Set the input field to today's date by default
const todayStr = new Date().toISOString().split('T')[0];
startInput.value = todayStr;
userStartDate = parseDateInput(todayStr);

// Initial Render
renderCalendar();

// ===================================================================
// 9. Interactive Four-Phase Menstrual Cycle Star Illustration
// ===================================================================

const CYCLE_PHASES = {
  menstrual: {
    id: "menstrual",
    name: "Menstrual Phase",
    days: "Days 1 – 5 • Renewal & Shedding",
    badge: "Menstrual Active",
    icon: "🌸",
    color: "var(--phase-menstrual)",
    bgColor: "var(--phase-menstrual-light)",
    desc: "Period days; the uterine lining sheds as estrogen and progesterone levels reach baseline. A natural time for rest, replenishment, and gentle self-care.",
    hormone: "Estrogen & Progesterone Low",
    energy: "Reflective & Restful",
    nutrition: "Iron-Rich & Warm Foods"
  },
  follicular: {
    id: "follicular",
    name: "Follicular Phase",
    days: "Days 6 – 13 • Renewal & Energy",
    badge: "Follicular Active",
    icon: "🌱",
    color: "var(--phase-follicular)",
    bgColor: "var(--phase-follicular-light)",
    desc: "Follicle stimulating hormone (FSH) promotes egg maturation while rising estrogen rebuilds the uterine lining, boosting mental clarity, optimism, and endurance.",
    hormone: "Rising Estrogen & FSH",
    energy: "Rising & Vibrant",
    nutrition: "Fresh Greens & Complex Carbs"
  },
  ovulation: {
    id: "ovulation",
    name: "Ovulation Phase",
    days: "Day 14 • Peak Fertility & Vitality",
    badge: "Ovulation Peak",
    icon: "✨",
    color: "var(--phase-ovulation)",
    bgColor: "var(--phase-ovulation-light)",
    desc: "A sharp LH surge triggers ovulation as an egg is released. Peak estrogen promotes glowing skin, peak social confidence, and strong natural energy.",
    hormone: "Peak Estrogen & LH Surge",
    energy: "Peak Vitality & Magnetic",
    nutrition: "Antioxidants & Light Fiber"
  },
  luteal: {
    id: "luteal",
    name: "Luteal Phase",
    days: "Days 15 – 28 • Progesterone & Harmony",
    badge: "Luteal Active",
    icon: "🌙",
    color: "var(--phase-luteal)",
    bgColor: "var(--phase-luteal-light)",
    desc: "The corpus luteum secretes progesterone to nourish the uterine lining. Body temperature remains slightly elevated; focus on grounding routines, magnesium, and restorative rest.",
    hormone: "High Progesterone & Moderate Estrogen",
    energy: "Cozy, Focused & Grounded",
    nutrition: "Magnesium & B-Vitamins"
  }
};

let currentSelectedPhase = "menstrual";

function selectCyclePhase(phaseKey, isManual = true) {
  const phase = CYCLE_PHASES[phaseKey];
  if (!phase) return;
  currentSelectedPhase = phaseKey;

  // 1. Update SVG Petals
  document.querySelectorAll(".star-phase-petal").forEach(petal => {
    const isMatch = petal.getAttribute("data-phase") === phaseKey;
    petal.classList.toggle("active", isMatch);
    petal.setAttribute("aria-pressed", isMatch ? "true" : "false");
  });

  // 2. Update Floating Pin Badges around Star
  document.querySelectorAll(".phase-pin-badge").forEach(badge => {
    const isMatch = badge.getAttribute("data-phase") === phaseKey;
    badge.classList.toggle("active", isMatch);
  });

  // 3. Update Quick Switcher Tabs
  document.querySelectorAll(".phase-tab-btn").forEach(tab => {
    const isMatch = tab.getAttribute("data-phase") === phaseKey;
    tab.classList.toggle("active", isMatch);
    tab.setAttribute("aria-selected", isMatch ? "true" : "false");
  });

  // 4. Update Detail Card Elements with smooth transition
  const card = document.getElementById("heroPhaseDetailCard");
  const iconEl = document.getElementById("phaseDetailIcon");
  const titleEl = document.getElementById("phaseDetailTitle");
  const daysEl = document.getElementById("phaseDetailDays");
  const badgeEl = document.getElementById("phaseActiveBadge");
  const descEl = document.getElementById("phaseDetailDesc");
  const hormoneEl = document.getElementById("phaseHormoneVal");
  const energyEl = document.getElementById("phaseEnergyVal");
  const nutritionEl = document.getElementById("phaseNutritionVal");

  if (iconEl) {
    iconEl.textContent = phase.icon;
    iconEl.style.backgroundColor = phase.bgColor;
  }
  if (titleEl) titleEl.textContent = phase.name;
  if (daysEl) daysEl.textContent = phase.days;
  if (badgeEl) {
    badgeEl.textContent = phase.badge;
    badgeEl.style.backgroundColor = phase.color;
  }
  if (descEl) descEl.textContent = phase.desc;
  if (hormoneEl) hormoneEl.textContent = phase.hormone;
  if (energyEl) energyEl.textContent = phase.energy;
  if (nutritionEl) nutritionEl.textContent = phase.nutrition;

  // Subtle pop animation on change
  if (card && isManual) {
    card.classList.remove("phase-fade-in");
    void card.offsetWidth; // Trigger reflow
    card.classList.add("phase-fade-in");
  }
}

// Calculate phase from current cycle day
function calculatePhaseFromDay(cycleDay, cycleLength, periodDuration) {
  const ovulationDay = Math.max(periodDuration + 1, cycleLength - 14);
  if (cycleDay <= periodDuration) return "menstrual";
  if (cycleDay < ovulationDay) return "follicular";
  if (cycleDay === ovulationDay || cycleDay === ovulationDay + 1) return "ovulation";
  return "luteal";
}

// Calculate cycle day based on start date
function getCycleDayForDate(startDate, cycleLength) {
  if (!startDate) return 1;
  const now = new Date();
  const todayUTC = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const diffTime = todayUTC.getTime() - startDate.getTime();
  const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
  if (diffDays < 0) return 1;
  return (diffDays % cycleLength) + 1;
}

// Attach event listeners for all interactive elements
function initInteractiveCycleStar() {
  // SVG Petal Clicks & Keydowns
  document.querySelectorAll(".star-phase-petal").forEach(petal => {
    const phaseKey = petal.getAttribute("data-phase");
    petal.addEventListener("click", () => selectCyclePhase(phaseKey, true));
    petal.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        selectCyclePhase(phaseKey, true);
      }
    });
  });

  // Floating Pin Badge Clicks
  document.querySelectorAll(".phase-pin-badge").forEach(badge => {
    const phaseKey = badge.getAttribute("data-phase");
    badge.addEventListener("click", () => selectCyclePhase(phaseKey, true));
  });

  // Switcher Tab Clicks & Keyboard Navigation
  const tabs = Array.from(document.querySelectorAll(".phase-tab-btn"));
  tabs.forEach((tab, idx) => {
    const phaseKey = tab.getAttribute("data-phase");
    tab.addEventListener("click", () => selectCyclePhase(phaseKey, true));
    tab.addEventListener("keydown", (e) => {
      let targetIdx = null;
      if (e.key === "ArrowRight") targetIdx = (idx + 1) % tabs.length;
      else if (e.key === "ArrowLeft") targetIdx = (idx - 1 + tabs.length) % tabs.length;
      
      if (targetIdx !== null) {
        e.preventDefault();
        tabs[targetIdx].focus();
        selectCyclePhase(tabs[targetIdx].getAttribute("data-phase"), true);
      }
    });
  });

  // Initial phase sync from calendar settings
  if (userStartDate) {
    const cDay = getCycleDayForDate(userStartDate, userCycleLength);
    const initialPhase = calculatePhaseFromDay(cDay, userCycleLength, userPeriodDuration);
    selectCyclePhase(initialPhase, false);
  } else {
    selectCyclePhase("menstrual", false);
  }
}

// Initialize on DOM load or immediately if already loaded
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initInteractiveCycleStar);
} else {
  initInteractiveCycleStar();
}

// Note: Forum posts are managed interactively by forum.js
