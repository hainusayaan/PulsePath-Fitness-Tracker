const STORAGE_KEY = "pulsepath-fitness-records-v1";

const GOALS = {
  steps: 10000,
  minutes: 60,
  calories: 600
};

const dashboardDate = document.getElementById("dashboardDate");
const activityDate = document.getElementById("activityDate");
const activityForm = document.getElementById("activityForm");
const activityType = document.getElementById("activityType");
const stepsInput = document.getElementById("stepsInput");
const minutesInput = document.getElementById("minutesInput");
const caloriesInput = document.getElementById("caloriesInput");
const notesInput = document.getElementById("notesInput");
const formMessage = document.getElementById("formMessage");

const selectedDateText = document.getElementById("selectedDateText");
const momentumScore = document.getElementById("momentumScore");
const mainRing = document.getElementById("mainRing");
const scoreMessage = document.getElementById("scoreMessage");
const activityCount = document.getElementById("activityCount");
const totalMinutes = document.getElementById("totalMinutes");
const streakCount = document.getElementById("streakCount");

const stepsValue = document.getElementById("stepsValue");
const workoutValue = document.getElementById("workoutValue");
const caloriesValue = document.getElementById("caloriesValue");
const stepsBar = document.getElementById("stepsBar");
const workoutBar = document.getElementById("workoutBar");
const caloriesBar = document.getElementById("caloriesBar");
const stepsCaption = document.getElementById("stepsCaption");
const workoutCaption = document.getElementById("workoutCaption");
const caloriesCaption = document.getElementById("caloriesCaption");

const weeklyChart = document.getElementById("weeklyChart");
const weeklySummary = document.getElementById("weeklySummary");
const activityList = document.getElementById("activityList");
const emptyState = document.getElementById("emptyState");
const clearAllButton = document.getElementById("clearAllButton");

let records = loadRecords();

function getToday() {
  const now = new Date();
  const timezoneOffset = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - timezoneOffset).toISOString().split("T")[0];
}

function loadRecords() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(stored) ? stored : [];
  } catch (error) {
    return [];
  }
}

function saveRecords() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
}

function makeId() {
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function numberFrom(input) {
  const value = Number(input.value);
  return Number.isFinite(value) && value > 0 ? Math.round(value) : 0;
}

function localDate(dateString) {
  const [year, month, day] = dateString.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function shortDate(dateString) {
  return localDate(dateString).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short"
  });
}

function longDate(dateString) {
  return localDate(dateString).toLocaleDateString(undefined, {
    weekday: "short",
    day: "numeric",
    month: "short"
  });
}

function totalsFor(dateString) {
  return records
    .filter(record => record.date === dateString)
    .reduce(
      (total, record) => {
        total.steps += record.steps;
        total.minutes += record.minutes;
        total.calories += record.calories;
        total.count += 1;
        return total;
      },
      { steps: 0, minutes: 0, calories: 0, count: 0 }
    );
}

function percent(value, goal) {
  return Math.min(100, Math.round((value / goal) * 100));
}

function calculateScore(totals) {
  const stepsScore = Math.min(totals.steps / GOALS.steps, 1);
  const minuteScore = Math.min(totals.minutes / GOALS.minutes, 1);
  const calorieScore = Math.min(totals.calories / GOALS.calories, 1);
  return Math.round(((stepsScore + minuteScore + calorieScore) / 3) * 100);
}

function updateMetric(valueElement, barElement, captionElement, value, goal) {
  const currentPercent = percent(value, goal);
  valueElement.textContent = value.toLocaleString();
  barElement.style.width = `${currentPercent}%`;
  captionElement.textContent =
    currentPercent >= 100 ? "Goal completed ✦" : `${currentPercent}% completed`;
}

function getScoreMessage(score) {
  if (score === 0) return "Add an activity to begin your day.";
  if (score < 30) return "A calm beginning. Keep building your rhythm.";
  if (score < 60) return "Good momentum. One more session can lift your score.";
  if (score < 90) return "Strong day. You are moving with purpose.";
  return "Excellent work. Your daily goals are almost fully aligned.";
}

function calculateStreak() {
  const activeDates = new Set(records.map(record => record.date));
  let streak = 0;
  const cursor = localDate(getToday());

  while (true) {
    const year = cursor.getFullYear();
    const month = String(cursor.getMonth() + 1).padStart(2, "0");
    const day = String(cursor.getDate()).padStart(2, "0");
    const dateKey = `${year}-${month}-${day}`;

    if (!activeDates.has(dateKey)) break;

    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  return streak;
}

function updateDashboard() {
  const date = dashboardDate.value || getToday();
  const totals = totalsFor(date);
  const score = calculateScore(totals);

  selectedDateText.textContent = longDate(date);
  momentumScore.textContent = score;
  mainRing.style.background =
    `conic-gradient(var(--mint) ${score * 3.6}deg, rgba(255,255,255,.08) ${score * 3.6}deg)`;

  scoreMessage.textContent = getScoreMessage(score);
  activityCount.textContent = totals.count;
  totalMinutes.textContent = totals.minutes;
  streakCount.textContent = calculateStreak();

  updateMetric(stepsValue, stepsBar, stepsCaption, totals.steps, GOALS.steps);
  updateMetric(workoutValue, workoutBar, workoutCaption, totals.minutes, GOALS.minutes);
  updateMetric(caloriesValue, caloriesBar, caloriesCaption, totals.calories, GOALS.calories);

  renderWeeklyChart(date);
  renderActivityList();
}

function lastSevenDays(endDateString) {
  const days = [];
  const endDate = localDate(endDateString);

  for (let offset = 6; offset >= 0; offset -= 1) {
    const current = new Date(endDate);
    current.setDate(endDate.getDate() - offset);

    const year = current.getFullYear();
    const month = String(current.getMonth() + 1).padStart(2, "0");
    const day = String(current.getDate()).padStart(2, "0");

    days.push({
      key: `${year}-${month}-${day}`,
      label: current.toLocaleDateString(undefined, { weekday: "short" }).slice(0, 2)
    });
  }

  return days;
}

function renderWeeklyChart(endDateString) {
  const days = lastSevenDays(endDateString);
  const values = days.map(day => totalsFor(day.key).minutes);
  const highest = Math.max(...values, 1);
  const total = values.reduce((sum, value) => sum + value, 0);

  weeklyChart.innerHTML = "";

  days.forEach((day, index) => {
    const column = document.createElement("div");
    column.className = "day-column";

    const value = document.createElement("span");
    value.className = "day-value";
    value.textContent = `${values[index]}m`;

    const bar = document.createElement("div");
    bar.className = "day-bar";
    bar.style.height = `${Math.max(4, (values[index] / highest) * 175)}px`;
    bar.title = `${day.key}: ${values[index]} workout minutes`;

    const label = document.createElement("span");
    label.className = "day-label";
    label.textContent = day.label;

    column.append(value, bar, label);
    weeklyChart.appendChild(column);
  });

  const average = Math.round(total / 7);
  weeklySummary.textContent =
    total === 0
      ? "No weekly activity recorded yet."
      : `${total} total workout minutes • ${average} minute daily average`;
}

function activityInitial(type) {
  const words = type.trim().split(/\s+/);
  return words.length > 1
    ? `${words[0][0]}${words[1][0]}`.toUpperCase()
    : type.slice(0, 2).toUpperCase();
}

function renderActivityList() {
  activityList.innerHTML = "";

  const sortedRecords = [...records].sort((a, b) => {
    if (a.date === b.date) return b.createdAt - a.createdAt;
    return b.date.localeCompare(a.date);
  });

  emptyState.classList.toggle("hidden", sortedRecords.length > 0);
  clearAllButton.classList.toggle("hidden", sortedRecords.length === 0);

  sortedRecords.forEach(record => {
    const item = document.createElement("article");
    item.className = "activity-item";

    item.innerHTML = `
      <div class="activity-orb">${activityInitial(record.type)}</div>
      <div class="activity-main">
        <strong>${escapeHtml(record.type)}</strong>
        <span>${shortDate(record.date)}${record.notes ? ` • ${escapeHtml(record.notes)}` : ""}</span>
      </div>
      <div class="activity-number">
        <strong>${record.steps.toLocaleString()}</strong>
        <span>steps</span>
      </div>
      <div class="activity-number">
        <strong>${record.minutes}</strong>
        <span>minutes</span>
      </div>
      <div class="activity-number">
        <strong>${record.calories}</strong>
        <span>kcal</span>
      </div>
      <button class="delete-button" type="button" data-id="${record.id}">Delete</button>
    `;

    activityList.appendChild(item);
  });
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

activityForm.addEventListener("submit", event => {
  event.preventDefault();

  const type = activityType.value.trim();
  const date = activityDate.value;
  const steps = numberFrom(stepsInput);
  const minutes = numberFrom(minutesInput);
  const calories = numberFrom(caloriesInput);
  const notes = notesInput.value.trim();

  if (!date || !type) {
    formMessage.textContent = "Please choose a date and activity type.";
    return;
  }

  if (steps === 0 && minutes === 0 && calories === 0) {
    formMessage.textContent = "Enter at least one fitness value.";
    return;
  }

  records.push({
    id: makeId(),
    date,
    type,
    steps,
    minutes,
    calories,
    notes,
    createdAt: Date.now()
  });

  saveRecords();
  dashboardDate.value = date;
  formMessage.textContent = "";
  activityForm.reset();
  activityDate.value = date;
  updateDashboard();
});

activityList.addEventListener("click", event => {
  const button = event.target.closest(".delete-button");
  if (!button) return;

  records = records.filter(record => record.id !== button.dataset.id);
  saveRecords();
  updateDashboard();
});

clearAllButton.addEventListener("click", () => {
  if (records.length === 0) return;

  const confirmed = window.confirm("Delete all saved fitness records?");
  if (!confirmed) return;

  records = [];
  saveRecords();
  updateDashboard();
});

dashboardDate.addEventListener("change", updateDashboard);

const initialDate = getToday();
dashboardDate.value = initialDate;
activityDate.value = initialDate;
updateDashboard();
