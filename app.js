// Articles Data
const articles = [
  {
    title: "Understanding Your Cycle",
    text: "Learn the phases of the menstrual cycle and how they affect your body.",
  },
  {
    title: "Nutrition & Wellness",
    text: "Discover how diet impacts reproductive health.",
  },
  {
    title: "Preventing Early Pregnancies",
    text: "Tips and resources for informed decision-making.",
  },
  {
    title: "STIs and Protection",
    text: "Stay informed about sexually transmitted infections and prevention.",
  },
];

// Render Articles + Search
const articlesContainer = document.getElementById("articlesContainer");
const searchInput = document.getElementById("searchInput");
function renderArticles(filter = "") {
  articlesContainer.innerHTML = "";
  articles
    .filter((a) => a.title.toLowerCase().includes(filter.toLowerCase()))
    .forEach((article) => {
      const card = document.createElement("div");
      card.className = "article-card";
      card.innerHTML = `<h3>${article.title}</h3><p>${article.text}</p><a href="#" class="btn-secondary">Read More</a>`;
      articlesContainer.appendChild(card);
    });
}
searchInput.addEventListener("input", (e) => renderArticles(e.target.value));
renderArticles();

// Cycle Tracker Prediction
/* Helpers (UTC-safe) */
function parseDateInput(value) {
  if (!value) return null;
  const [y, m, d] = value.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}
const MS_PER_DAY = 24 * 60 * 60 * 1000;
function addDaysUTC(date, days) {
  return new Date(
    Date.UTC(
      date.getUTCFullYear(),
      date.getUTCMonth(),
      date.getUTCDate() + days
    )
  );
}
function daysBetweenUTC(a, b) {
  // integer days a->b
  return Math.round(
    (Date.UTC(b.getUTCFullYear(), b.getUTCMonth(), b.getUTCDate()) -
      Date.UTC(a.getUTCFullYear(), a.getUTCMonth(), a.getUTCDate())) /
      MS_PER_DAY
  );
}

/* DOM refs */
const form = document.getElementById("calendarTrackerForm");
const resetBtn = document.getElementById("ctReset");
const output = document.getElementById("calendarOutput");
const monthsWrap = document.querySelector("#monthsWrap");

function clearOutput() {
  monthsWrap.innerHTML = "";
  output.classList.add("hidden");
}

/* create month grid data: returns array of Date objects for cells (including previous/next month fill) */
function createMonthGrid(year, monthIndex) {
  // first day of month (UTC)
  const first = new Date(Date.UTC(year, monthIndex, 1));
  const last = new Date(Date.UTC(year, monthIndex + 1, 0)); // last day of month
  const startWeekday = first.getUTCDay(); // 0..6 (Sun..Sat)
  const totalDays = last.getUTCDate();

  // start from previous month's leftover days (to align Sun start)
  const cells = [];
  // previous month days
  for (let i = startWeekday - 1; i >= 0; i--) {
    const d = new Date(Date.UTC(year, monthIndex, 1 - (i + 1)));
    cells.push({ date: d, outside: true });
  }
  // current month days
  for (let d = 1; d <= totalDays; d++) {
    cells.push({
      date: new Date(Date.UTC(year, monthIndex, d)),
      outside: false,
    });
  }
  
  
  while (cells.length % 7 !== 0) {
    const lastCellDate = cells[cells.length - 1].date;
    const next = new Date(
      Date.UTC(
        lastCellDate.getUTCFullYear(),
        lastCellDate.getUTCMonth(),
        lastCellDate.getUTCDate() + 1
      )
    );
    cells.push({ date: next, outside: true });
  }
  return cells;
}

/* mark ranges: returns a map dateKey-> {period:true/false, fertile:true/false, ovulation:true/false} */
function buildMarks(predictedStarts, periodLength) {
  const marks = new Map();
  function markDay(d, keyName) {
    const key = d.toISOString().slice(0, 10);
    if (!marks.has(key))
      marks.set(key, { period: false, fertile: false, ovulation: false });
    marks.get(key)[keyName] = true;
  }

  predictedStarts.forEach((start) => {
    // mark period days
    for (let i = 0; i < periodLength; i++) {
      const pd = addDaysUTC(start, i);
      markDay(pd, "period");
    }
    // ovulation relative to the start: ovulation = start - 14
    const ov = addDaysUTC(start, -14);
    markDay(ov, "ovulation");
    // fertile window: ov -4 to ov +1
    for (let i = -4; i <= 1; i++) {
      markDay(addDaysUTC(ov, i), "fertile");
    }
  });
  return marks;
}

/* generate predicted start dates: firstStart = lastEnd + 28; then +28 for each next cycle */
function generatePredictedStarts(lastEndUTC, cycles = 6) {
  const starts = [];
  let s = addDaysUTC(lastEndUTC, 28); // exact 28 days after last end
  for (let i = 0; i < cycles; i++) {
    starts.push(
      new Date(Date.UTC(s.getUTCFullYear(), s.getUTCMonth(), s.getUTCDate()))
    ); // copy
    s = addDaysUTC(s, 28);
  }
  return starts;
}

/* Render months and mark days according to marks map */
function renderThreeMonths(startAfterDateUTC, marks, periodLength) {
  // months: start from the month *after* startAfterDateUTC
  const firstMonth = new Date(
    Date.UTC(
      startAfterDateUTC.getUTCFullYear(),
      startAfterDateUTC.getUTCMonth() + 1,
      1
    )
  );
  monthsWrap.innerHTML = "";

  for (let m = 0; m < 3; m++) {
    const month = new Date(
      Date.UTC(firstMonth.getUTCFullYear(), firstMonth.getUTCMonth() + m, 1)
    );
    const year = month.getUTCFullYear();
    const monthIdx = month.getUTCMonth();
    const monthName = month.toLocaleString(undefined, {
      month: "long",
      year: "numeric",
    });

    const card = document.createElement("div");
    card.className = "month-card";

    // header
    const header = document.createElement("div");
    header.className = "month-header";
    header.textContent = monthName;
    card.appendChild(header);

    // weekdays
    const weekdays = document.createElement("div");
    weekdays.className = "weekdays";
    ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].forEach((w) => {
      const wEl = document.createElement("div");
      wEl.textContent = w;
      weekdays.appendChild(wEl);
    });
    card.appendChild(weekdays);

    // days grid
    const grid = document.createElement("div");
    grid.className = "days-grid";
    const cells = createMonthGrid(year, monthIdx);
    const todayKey = new Date().toISOString().slice(0, 10);

    cells.forEach((cell) => {
      const cellEl = document.createElement("div");
      cellEl.className = "day-cell" + (cell.outside ? " outside" : "");
      const key = cell.date.toISOString().slice(0, 10);

      const num = document.createElement("div");
      num.className = "day-num";
      num.textContent = cell.date.getUTCDate();

      // apply marks
      const mark = marks.get(key);
      if (mark) {
        if (mark.period) num.classList.add("period");
        else if (mark.fertile) num.classList.add("fertile");
        if (mark.ovulation) {
          // make ovulation distinct by ovulation class (border)
          num.classList.remove("fertile"); // ovulation visual priority
          num.classList.add("ovulation");
        }
      }

      // today
      if (key === todayKey) cellEl.classList.add("today");

      cellEl.appendChild(num);
      grid.appendChild(cellEl);
    });

    card.appendChild(grid);
    monthsWrap.appendChild(card);
  }
}

/* Main submit handler */
form.addEventListener("submit", (ev) => {
  ev.preventDefault();
  monthsWrap.innerHTML = "";

  const startVal = document.getElementById("ctStart").value;
  const endVal = document.getElementById("ctEnd").value;
  const startUTC = parseDateInput(startVal);
  const endUTC = parseDateInput(endVal);

  if (!startUTC || !endUTC) {
    alert("Please provide both start and end dates.");
    return;
  }
  if (endUTC < startUTC) {
    alert("End date must be same or after start date.");
    return;
  }

  // period length inclusive
  const periodLength = daysBetweenUTC(startUTC, endUTC) + 1;

  // predicted starts for several cycles (we'll compute enough to cover 3 months window)
  const predictedStarts = generatePredictedStarts(endUTC, 6); // 6 cycles -> covers many months

  // build marks map
  const marks = buildMarks(predictedStarts, periodLength);

  // render 3 months starting after last end date
  renderThreeMonths(endUTC, marks, periodLength);

  output.classList.remove("hidden");
});

/* Reset */
resetBtn.addEventListener("click", () => {
  document.getElementById("ctStart").value = "";
  document.getElementById("ctEnd").value = "";
  clearOutput();
});

/* init: clear default */
clearOutput();

// Forum Posts (Fake Data)
const forumPosts = [
  { user: "Anna", content: "How do you deal with cramps naturally?" },
  {
    user: "Mary",
    content: "Anyone tried tracking with apps? Which ones help?",
  },
  { user: "Grace", content: "Tips on balancing school and health routines?" },
];
const forumContainer = document.getElementById("forumPosts");
forumPosts.forEach((post) => {
  const preview = document.createElement("div");
  preview.className = "forum-post";
  preview.innerHTML = `<strong>${post.user}</strong>: ${post.content}`;
  forumContainer.appendChild(preview);
});
