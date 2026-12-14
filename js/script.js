/* =========================================================
   Questify — Gamified Daily Planner (Vanilla JavaScript)
   ========================================================= */

"use strict";

// Storage keys in localStorage
const TASKS_STORAGE_KEY = "questify_tasks";
const GAMIFICATION_STORAGE_KEY = "questify_gamification";

// Gamification & Schedule Rules
const XP_PER_TASK = 20;
const DAILY_BONUS_XP = 50;
const XP_PER_LEVEL = 100;
const BREAK_DURATION_MINUTES = 60;

// Level titles for progression feedback
const LEVEL_TITLES = [
  "Seedling Planner",
  "Planner Apprentice",
  "Focus Explorer",
  "Quest Master",
  "Time Strategist",
  "Productivity Legend"
];

// Achievement badge definitions
const ACHIEVEMENTS = [
  {
    id: "first-step",
    name: "First Step",
    description: "Complete your very first task.",
    target: 1,
    type: "completedTasks"
  },
  {
    id: "getting-momentum",
    name: "Getting Momentum",
    description: "Complete 3 tasks total.",
    target: 3,
    type: "completedTasks"
  },
  {
    id: "quest-crusher",
    name: "Quest Crusher",
    description: "Complete 5 tasks total.",
    target: 5,
    type: "completedTasks"
  },
  {
    id: "productivity-pro",
    name: "Productivity Pro",
    description: "Complete 10 tasks total.",
    target: 10,
    type: "completedTasks"
  },
  {
    id: "perfect-day",
    name: "Perfect Day",
    description: "Complete all tasks in a day to earn a 50 XP bonus.",
    target: 1,
    type: "dailyBonuses"
  },
  {
    id: "rising-star",
    name: "Rising Star",
    description: "Reach Level 2 (100+ total XP).",
    target: 2,
    type: "level"
  }
];

// Application State
const state = {
  tasks: [],
  gamification: {
    xp: 0,
    level: 1,
    dailyBonusDates: [],
    unlockedBadges: []
  },
  activeView: "dashboard",
  activeDate: getTodayDateString(),
  dashboardFilter: "all",
  pendingDeleteId: null,
  suggestedSlotTime: null
};

// Cached DOM Elements
const dom = {};

// =========================================================
// Initialization
// =========================================================

document.addEventListener("DOMContentLoaded", () => {
  cacheDomElements();
  loadFromStorage();
  recalculateGamification({ notify: false });
  setupEventListeners();

  dom.activeDateInput.value = state.activeDate;
  updateGreetingAndDate();
  renderAll();
});

function cacheDomElements() {
  // Navigation & Sidebar
  dom.sidebar = document.getElementById("sidebar");
  dom.sidebarOverlay = document.getElementById("sidebar-overlay");
  dom.mobileMenuBtn = document.getElementById("mobile-menu-btn");
  dom.mobileXpPill = document.getElementById("mobile-xp-pill");
  dom.navItems = document.querySelectorAll(".nav-item");
  dom.viewSections = document.querySelectorAll(".view-section");

  // Sidebar Level Card
  dom.sidebarLevelBadge = document.getElementById("sidebar-level-badge");
  dom.sidebarXpText = document.getElementById("sidebar-xp-text");
  dom.sidebarRankName = document.getElementById("sidebar-rank-name");
  dom.sidebarLevelFill = document.getElementById("sidebar-level-fill");
  dom.sidebarNextLevel = document.getElementById("sidebar-next-level");

  // Top Bar
  dom.greetingText = document.getElementById("greeting-text");
  dom.currentDateText = document.getElementById("current-date-text");
  dom.activeDateInput = document.getElementById("active-date-input");
  dom.openAddTaskBtn = document.getElementById("open-add-task-btn");

  // Dashboard Stats & Progress
  dom.statPendingCount = document.getElementById("stat-pending-count");
  dom.statPendingHint = document.getElementById("stat-pending-hint");
  dom.statCompletedCount = document.getElementById("stat-completed-count");
  dom.statCompletedHint = document.getElementById("stat-completed-hint");
  dom.statTotalXp = document.getElementById("stat-total-xp");
  dom.statXpHint = document.getElementById("stat-xp-hint");
  dom.statLevel = document.getElementById("stat-level");
  dom.statLevelTitle = document.getElementById("stat-level-title");

  dom.progressCardTitle = document.getElementById("progress-card-title");
  dom.dailyProgressFraction = document.getElementById("daily-progress-fraction");
  dom.dailyBonusBadge = document.getElementById("daily-bonus-badge");
  dom.dailyProgressPercent = document.getElementById("daily-progress-percent");
  dom.dailyProgressBar = document.getElementById("daily-progress-bar");
  dom.dailyProgressFill = document.getElementById("daily-progress-fill");

  // Dashboard Lists
  dom.dashboardTasksSubtitle = document.getElementById("dashboard-tasks-subtitle");
  dom.dashFilterBtns = document.querySelectorAll("[data-dash-filter]");
  dom.dashboardTaskList = document.getElementById("dashboard-task-list");
  dom.dashboardScheduleList = document.getElementById("dashboard-schedule-list");

  // My Tasks View
  dom.tasksViewSummary = document.getElementById("tasks-view-summary");
  dom.taskSearchInput = document.getElementById("task-search-input");
  dom.filterStatusSelect = document.getElementById("filter-status-select");
  dom.filterPrioritySelect = document.getElementById("filter-priority-select");
  dom.filterDateSelect = document.getElementById("filter-date-select");
  dom.allTasksList = document.getElementById("all-tasks-list");

  // Daily Planner View
  dom.plannerSubtitle = document.getElementById("planner-subtitle");
  dom.plannerPrevDay = document.getElementById("planner-prev-day");
  dom.plannerTodayBtn = document.getElementById("planner-today-btn");
  dom.plannerNextDay = document.getElementById("planner-next-day");
  dom.plannerTaskCount = document.getElementById("planner-task-count");
  dom.plannerFocusTime = document.getElementById("planner-focus-time");
  dom.plannerBreakTime = document.getElementById("planner-break-time");
  dom.plannerScheduleList = document.getElementById("planner-schedule-list");

  // Achievements View
  dom.achievementsSummaryText = document.getElementById("achievements-summary-text");
  dom.achievementsUnlockedPill = document.getElementById("achievements-unlocked-pill");
  dom.achievementsCompletedPill = document.getElementById("achievements-completed-pill");
  dom.achievementsGrid = document.getElementById("achievements-grid");

  // Task Modal
  dom.taskModal = document.getElementById("task-modal");
  dom.modalTitle = document.getElementById("modal-title");
  dom.closeTaskModal = document.getElementById("close-task-modal");
  dom.cancelTaskModal = document.getElementById("cancel-task-modal");
  dom.taskForm = document.getElementById("task-form");
  dom.taskIdInput = document.getElementById("task-id-input");
  dom.taskTitleInput = document.getElementById("task-title-input");
  dom.taskDescInput = document.getElementById("task-desc-input");
  dom.taskPriorityInput = document.getElementById("task-priority-input");
  dom.taskDateInput = document.getElementById("task-date-input");
  dom.taskStartInput = document.getElementById("task-start-input");
  dom.taskDurationInput = document.getElementById("task-duration-input");
  dom.presetChips = document.querySelectorAll(".preset-chip");
  dom.taskTimePreview = document.getElementById("task-time-preview");
  dom.formErrorBox = document.getElementById("form-error-box");
  dom.formErrorText = document.getElementById("form-error-text");
  dom.useSuggestedTimeBtn = document.getElementById("use-suggested-time-btn");

  // Delete Modal
  dom.deleteModal = document.getElementById("delete-modal");
  dom.deleteModalMessage = document.getElementById("delete-modal-message");
  dom.cancelDeleteBtn = document.getElementById("cancel-delete-btn");
  dom.confirmDeleteBtn = document.getElementById("confirm-delete-btn");

  // Toast Container
  dom.toastContainer = document.getElementById("toast-container");
}

function setupEventListeners() {
  // Mobile drawer toggle
  dom.mobileMenuBtn.addEventListener("click", toggleMobileSidebar);
  dom.sidebarOverlay.addEventListener("click", closeMobileSidebar);

  // Navigation switching
  dom.navItems.forEach((btn) => {
    btn.addEventListener("click", () => {
      switchView(btn.dataset.view);
      closeMobileSidebar();
    });
  });

  // Active date selector
  dom.activeDateInput.addEventListener("change", (event) => {
    if (event.target.value) {
      state.activeDate = event.target.value;
      renderAll();
    }
  });

  // Open add task modal
  dom.openAddTaskBtn.addEventListener("click", () => openTaskModal());

  // Dashboard task filter tabs
  dom.dashFilterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      state.dashboardFilter = btn.dataset.dashFilter;
      dom.dashFilterBtns.forEach((b) => b.classList.toggle("active", b === btn));
      renderDashboardTasks();
    });
  });

  // My Tasks filters
  dom.taskSearchInput.addEventListener("input", renderAllTasksView);
  dom.filterStatusSelect.addEventListener("change", renderAllTasksView);
  dom.filterPrioritySelect.addEventListener("change", renderAllTasksView);
  dom.filterDateSelect.addEventListener("change", renderAllTasksView);

  // Daily Planner date steppers
  dom.plannerPrevDay.addEventListener("click", () => shiftActiveDate(-1));
  dom.plannerNextDay.addEventListener("click", () => shiftActiveDate(1));
  dom.plannerTodayBtn.addEventListener("click", () => {
    state.activeDate = getTodayDateString();
    dom.activeDateInput.value = state.activeDate;
    renderAll();
  });

  // Task Modal controls
  dom.closeTaskModal.addEventListener("click", closeTaskModal);
  dom.cancelTaskModal.addEventListener("click", closeTaskModal);
  dom.taskModal.addEventListener("click", (event) => {
    if (event.target === dom.taskModal) {
      closeTaskModal();
    }
  });

  // Live slot preview & conflict check inside modal
  dom.taskDateInput.addEventListener("change", updateModalTimePreview);
  dom.taskStartInput.addEventListener("input", updateModalTimePreview);
  dom.taskDurationInput.addEventListener("input", updateModalTimePreview);

  dom.presetChips.forEach((chip) => {
    chip.addEventListener("click", () => {
      dom.taskDurationInput.value = chip.dataset.duration;
      updateModalTimePreview();
    });
  });

  dom.useSuggestedTimeBtn.addEventListener("click", () => {
    if (state.suggestedSlotTime) {
      dom.taskStartInput.value = state.suggestedSlotTime;
      hideFormError();
      updateModalTimePreview();
    }
  });

  dom.taskForm.addEventListener("submit", handleTaskFormSubmit);

  // Delete Modal controls
  dom.cancelDeleteBtn.addEventListener("click", closeDeleteModal);
  dom.deleteModal.addEventListener("click", (event) => {
    if (event.target === dom.deleteModal) {
      closeDeleteModal();
    }
  });
  dom.confirmDeleteBtn.addEventListener("click", confirmDeleteTask);

  // Close modals on Escape key
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      if (!dom.taskModal.hidden) closeTaskModal();
      if (!dom.deleteModal.hidden) closeDeleteModal();
      closeMobileSidebar();
    }
  });
}

// =========================================================
// localStorage Persistence
// =========================================================

function loadFromStorage() {
  try {
    const rawTasks = localStorage.getItem(TASKS_STORAGE_KEY);
    if (rawTasks) {
      const parsedTasks = JSON.parse(rawTasks);
      if (Array.isArray(parsedTasks)) {
        state.tasks = parsedTasks.filter(isValidStoredTask);
      }
    }
  } catch (error) {
    console.warn("Could not read tasks from localStorage:", error);
    state.tasks = [];
  }

  try {
    const rawGamification = localStorage.getItem(GAMIFICATION_STORAGE_KEY);
    if (rawGamification) {
      const parsedGame = JSON.parse(rawGamification);
      if (parsedGame && typeof parsedGame === "object") {
        state.gamification = {
          xp: Number(parsedGame.xp) || 0,
          level: Number(parsedGame.level) || 1,
          dailyBonusDates: Array.isArray(parsedGame.dailyBonusDates)
            ? parsedGame.dailyBonusDates
            : [],
          unlockedBadges: Array.isArray(parsedGame.unlockedBadges)
            ? parsedGame.unlockedBadges
            : []
        };
      }
    }
  } catch (error) {
    console.warn("Could not read gamification data from localStorage:", error);
  }
}

function saveToStorage() {
  localStorage.setItem(TASKS_STORAGE_KEY, JSON.stringify(state.tasks));
  localStorage.setItem(
    GAMIFICATION_STORAGE_KEY,
    JSON.stringify(state.gamification)
  );
}

function isValidStoredTask(task) {
  return (
    task &&
    typeof task.id === "string" &&
    typeof task.title === "string" &&
    typeof task.date === "string" &&
    typeof task.startTime === "string" &&
    !Number.isNaN(timeToMinutes(task.startTime)) &&
    typeof task.duration === "number" &&
    task.duration >= 5 &&
    task.duration <= 480 &&
    ["low", "medium", "high"].includes(task.priority)
  );
}

// =========================================================
// Navigation & Greeting Helpers
// =========================================================

function switchView(viewName) {
  state.activeView = viewName;

  dom.navItems.forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.view === viewName);
  });

  dom.viewSections.forEach((section) => {
    section.classList.toggle("active", section.id === `view-${viewName}`);
  });
}

function toggleMobileSidebar() {
  const isOpen = dom.sidebar.classList.toggle("open");
  dom.sidebarOverlay.classList.toggle("visible", isOpen);
  dom.mobileMenuBtn.setAttribute("aria-expanded", String(isOpen));
}

function closeMobileSidebar() {
  dom.sidebar.classList.remove("open");
  dom.sidebarOverlay.classList.remove("visible");
  dom.mobileMenuBtn.setAttribute("aria-expanded", "false");
}

function updateGreetingAndDate() {
  const now = new Date();
  const hour = now.getHours();

  let greeting = "Good evening!";
  if (hour < 12) {
    greeting = "Good morning!";
  } else if (hour < 17) {
    greeting = "Good afternoon!";
  }

  dom.greetingText.textContent = `${greeting} Ready to tackle your quests?`;
  dom.currentDateText.textContent = now.toLocaleDateString(undefined, {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric"
  });
}

// =========================================================
// Date & Time Utilities
// =========================================================

function getTodayDateString() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function shiftActiveDate(offsetDays) {
  const [y, m, d] = state.activeDate.split("-").map(Number);
  const dateObj = new Date(y, m - 1, d);
  dateObj.setDate(dateObj.getDate() + offsetDays);

  const year = dateObj.getFullYear();
  const month = String(dateObj.getMonth() + 1).padStart(2, "0");
  const day = String(dateObj.getDate()).padStart(2, "0");

  state.activeDate = `${year}-${month}-${day}`;
  dom.activeDateInput.value = state.activeDate;
  renderAll();
}

function formatReadableDate(dateStr) {
  const todayStr = getTodayDateString();
  if (dateStr === todayStr) return "Today";

  const [y, m, d] = dateStr.split("-").map(Number);
  const dateObj = new Date(y, m - 1, d);
  return dateObj.toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric"
  });
}

function timeToMinutes(timeStr) {
  if (!timeStr || !timeStr.includes(":")) return NaN;
  const [hours, mins] = timeStr.split(":").map(Number);
  return hours * 60 + mins;
}

function minutesToTimeInput(totalMinutes) {
  const clamped = Math.max(0, Math.min(totalMinutes, 1439));
  const hours = Math.floor(clamped / 60);
  const mins = clamped % 60;
  return `${String(hours).padStart(2, "0")}:${String(mins).padStart(2, "0")}`;
}

function formatMinutes12h(totalMinutes) {
  const normalized = Math.min(totalMinutes, 1440);
  if (normalized === 1440) return "12:00 AM";

  const hours24 = Math.floor(normalized / 60);
  const mins = normalized % 60;
  const period = hours24 >= 12 ? "PM" : "AM";
  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
  return `${hours12}:${String(mins).padStart(2, "0")} ${period}`;
}

function formatDuration(minutes) {
  if (minutes < 60) return `${minutes}m`;
  const hrs = Math.floor(minutes / 60);
  const rem = minutes % 60;
  return rem === 0 ? `${hrs}h` : `${hrs}h ${rem}m`;
}

// =========================================================
// Schedule Conflict Detection & 1-Hour Break Rule
// =========================================================

/**
 * Checks whether a candidate task overlaps any existing task or its mandatory
 * 1-hour post-task break on the same date.
 */
function findScheduleConflict(date, startMin, duration, ignoreTaskId = null) {
  const endMin = startMin + duration;
  const endWithBreak = endMin + BREAK_DURATION_MINUTES;

  const sameDayTasks = state.tasks
    .filter((task) => task.date === date && task.id !== ignoreTaskId)
    .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));

  for (const existing of sameDayTasks) {
    const exStart = timeToMinutes(existing.startTime);
    const exEnd = exStart + existing.duration;
    const exEndWithBreak = exEnd + BREAK_DURATION_MINUTES;

    // 1. Direct overlap between two tasks
    if (startMin < exEnd && endMin > exStart) {
      return {
        message: `Schedule conflict: "${existing.title}" is already booked from ${formatMinutes12h(exStart)} to ${formatMinutes12h(exEnd)}.`,
        suggestedStartMin: findNextAvailableStart(date, duration, startMin, ignoreTaskId)
      };
    }

    // 2. Overlap with an existing task's 1-hour break, or new task's 1-hour break overlapping an existing task
    if (startMin < exEndWithBreak && endWithBreak > exStart) {
      const reason =
        startMin >= exEnd
          ? `Break conflict: "${existing.title}" (${formatMinutes12h(exStart)}–${formatMinutes12h(exEnd)}) includes a 1-hour break until ${formatMinutes12h(exEndWithBreak)}.`
          : `Break conflict: The 1-hour break after your task (until ${formatMinutes12h(endWithBreak)}) overlaps "${existing.title}" at ${formatMinutes12h(exStart)}.`;

      return {
        message: reason,
        suggestedStartMin: findNextAvailableStart(date, duration, startMin, ignoreTaskId)
      };
    }
  }

  return null;
}

/**
 * Finds the earliest valid start minute on a date that respects existing tasks
 * and 1-hour breaks. Prefers a slot at or after `preferredStartMin`.
 */
function findNextAvailableStart(date, duration, preferredStartMin = 540, ignoreTaskId = null) {
  const sameDayTasks = state.tasks
    .filter((task) => task.date === date && task.id !== ignoreTaskId)
    .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));

  const candidates = [preferredStartMin, 540];
  for (const task of sameDayTasks) {
    const afterBreak = timeToMinutes(task.startTime) + task.duration + BREAK_DURATION_MINUTES;
    candidates.push(afterBreak);
  }

  // Sort unique valid candidates within the day
  const uniqueCandidates = Array.from(new Set(candidates))
    .filter((min) => min >= 0 && min + duration <= 1440)
    .sort((a, b) => a - b);

  // First try slots at or after preferredStartMin
  for (const cand of uniqueCandidates) {
    if (cand >= preferredStartMin && !hasRawConflict(sameDayTasks, cand, duration)) {
      return cand;
    }
  }

  // Fallback: earliest free slot anytime that day
  for (const cand of uniqueCandidates) {
    if (!hasRawConflict(sameDayTasks, cand, duration)) {
      return cand;
    }
  }

  return null;
}

function hasRawConflict(sameDayTasks, startMin, duration) {
  const endWithBreak = startMin + duration + BREAK_DURATION_MINUTES;
  for (const existing of sameDayTasks) {
    const exStart = timeToMinutes(existing.startTime);
    const exEndWithBreak = exStart + existing.duration + BREAK_DURATION_MINUTES;
    if (startMin < exEndWithBreak && endWithBreak > exStart) {
      return true;
    }
  }
  return false;
}

// =========================================================
// Task CRUD Operations
// =========================================================

function openTaskModal(taskToEdit = null) {
  hideFormError();
  state.suggestedSlotTime = null;

  if (taskToEdit) {
    dom.modalTitle.textContent = "Edit Task";
    dom.taskIdInput.value = taskToEdit.id;
    dom.taskTitleInput.value = taskToEdit.title;
    dom.taskDescInput.value = taskToEdit.description || "";
    dom.taskPriorityInput.value = taskToEdit.priority;
    dom.taskDateInput.value = taskToEdit.date;
    dom.taskStartInput.value = taskToEdit.startTime;
    dom.taskDurationInput.value = taskToEdit.duration;
  } else {
    dom.modalTitle.textContent = "Add New Task";
    dom.taskIdInput.value = "";
    dom.taskTitleInput.value = "";
    dom.taskDescInput.value = "";
    dom.taskPriorityInput.value = "medium";
    dom.taskDateInput.value = state.activeDate;
    dom.taskDurationInput.value = 45;

    // Suggest the next free slot for the selected date starting around 9:00 AM
    const suggested = findNextAvailableStart(state.activeDate, 45, 540);
    dom.taskStartInput.value =
      suggested !== null ? minutesToTimeInput(suggested) : "09:00";
  }

  updateModalTimePreview();
  dom.taskModal.hidden = false;
  dom.taskTitleInput.focus();
}

function closeTaskModal() {
  dom.taskModal.hidden = true;
  hideFormError();
}

function updateModalTimePreview() {
  const date = dom.taskDateInput.value;
  const startStr = dom.taskStartInput.value;
  const duration = parseInt(dom.taskDurationInput.value, 10);
  const editingId = dom.taskIdInput.value || null;

  const startMin = timeToMinutes(startStr);
  if (!date || Number.isNaN(startMin) || Number.isNaN(duration) || duration < 5 || duration > 480) {
    dom.taskTimePreview.textContent =
      "Enter a valid date, start time, and duration (5–480 minutes) to preview your schedule slot and 1-hour break.";
    return;
  }

  const endMin = startMin + duration;
  if (endMin > 1440) {
    dom.taskTimePreview.textContent =
      "Task ends past midnight. Please choose an earlier start time or shorter duration.";
    return;
  }

  const breakEndMin = Math.min(endMin + BREAK_DURATION_MINUTES, 1440);
  dom.taskTimePreview.textContent =
    `Slot: ${formatMinutes12h(startMin)} – ${formatMinutes12h(endMin)} (${formatDuration(duration)}) · 1h break until ${formatMinutes12h(breakEndMin)}`;

  // Show helpful live warning if this time conflicts
  const conflict = findScheduleConflict(date, startMin, duration, editingId);
  if (conflict) {
    showFormError(conflict.message, conflict.suggestedStartMin);
  } else {
    hideFormError();
  }
}

function showFormError(message, suggestedStartMin = null) {
  dom.formErrorText.textContent = message;
  dom.formErrorBox.hidden = false;

  if (suggestedStartMin !== null && suggestedStartMin !== undefined) {
    const suggestedStr = minutesToTimeInput(suggestedStartMin);
    state.suggestedSlotTime = suggestedStr;
    dom.useSuggestedTimeBtn.textContent = `Use next free slot (${formatMinutes12h(suggestedStartMin)})`;
    dom.useSuggestedTimeBtn.hidden = false;
  } else {
    state.suggestedSlotTime = null;
    dom.useSuggestedTimeBtn.hidden = true;
  }
}

function hideFormError() {
  dom.formErrorBox.hidden = true;
  dom.formErrorText.textContent = "";
  dom.useSuggestedTimeBtn.hidden = true;
  state.suggestedSlotTime = null;
}

function handleTaskFormSubmit(event) {
  event.preventDefault();

  const id = dom.taskIdInput.value.trim();
  const title = dom.taskTitleInput.value.trim();
  const description = dom.taskDescInput.value.trim();
  const priority = dom.taskPriorityInput.value;
  const date = dom.taskDateInput.value;
  const startTime = dom.taskStartInput.value;
  const duration = parseInt(dom.taskDurationInput.value, 10);

  // Basic validation
  if (!title) {
    showFormError("Please enter a task title.");
    dom.taskTitleInput.focus();
    return;
  }

  if (!date) {
    showFormError("Please select a date for this task.");
    dom.taskDateInput.focus();
    return;
  }

  const startMin = timeToMinutes(startTime);
  if (Number.isNaN(startMin)) {
    showFormError("Please select a valid start time.");
    dom.taskStartInput.focus();
    return;
  }

  if (Number.isNaN(duration) || duration < 5 || duration > 480) {
    showFormError("Duration must be between 5 and 480 minutes.");
    dom.taskDurationInput.focus();
    return;
  }

  if (startMin + duration > 1440) {
    showFormError("A task cannot extend past 12:00 AM midnight. Please adjust the start time or duration.");
    return;
  }

  // Check overlapping slots & 1-hour break rule
  const conflict = findScheduleConflict(date, startMin, duration, id || null);
  if (conflict) {
    showFormError(conflict.message, conflict.suggestedStartMin);
    return;
  }

  if (id) {
    // Update existing task
    const existingIndex = state.tasks.findIndex((t) => t.id === id);
    if (existingIndex !== -1) {
      state.tasks[existingIndex] = {
        ...state.tasks[existingIndex],
        title,
        description,
        priority,
        date,
        startTime,
        duration
      };
      showToast("Task updated!");
    }
  } else {
    // Create new task
    const newTask = {
      id: generateId(),
      title,
      description,
      priority,
      date,
      startTime,
      duration,
      completed: false,
      createdAt: new Date().toISOString()
    };
    state.tasks.push(newTask);
    showToast("New quest added!");
  }

  // Switch active view date to the saved task's date if helpful
  state.activeDate = date;
  dom.activeDateInput.value = date;

  recalculateGamification({ touchedDate: date, notify: true });
  saveToStorage();
  closeTaskModal();
  renderAll();
}

function toggleTaskCompletion(taskId) {
  const task = state.tasks.find((t) => t.id === taskId);
  if (!task) return;

  task.completed = !task.completed;

  if (task.completed) {
    showToast(`+${XP_PER_TASK} XP! Completed "${task.title}"`, "xp");
  } else {
    showToast(`Reopened "${task.title}" (-${XP_PER_TASK} XP)`, "warn");
  }

  recalculateGamification({ touchedDate: task.date, notify: true });
  saveToStorage();
  renderAll();
}

function requestDeleteTask(taskId) {
  const task = state.tasks.find((t) => t.id === taskId);
  if (!task) return;

  state.pendingDeleteId = taskId;
  dom.deleteModalMessage.textContent = `Delete "${task.title}"? This action cannot be undone.`;
  dom.deleteModal.hidden = false;
}

function closeDeleteModal() {
  state.pendingDeleteId = null;
  dom.deleteModal.hidden = true;
}

function confirmDeleteTask() {
  if (!state.pendingDeleteId) return;

  const target = state.tasks.find((t) => t.id === state.pendingDeleteId);
  state.tasks = state.tasks.filter((t) => t.id !== state.pendingDeleteId);

  recalculateGamification({ notify: false });
  saveToStorage();
  closeDeleteModal();
  renderAll();

  if (target) {
    showToast(`Deleted "${target.title}".`);
  }
}

function generateId() {
  if (window.crypto && typeof window.crypto.randomUUID === "function") {
    return window.crypto.randomUUID();
  }
  return `task-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

// =========================================================
// Gamification: XP, Levels, Daily Bonus & Achievements
// =========================================================

/**
 * Deterministically recalculates total XP, level, daily bonus eligibility,
 * and achievement badge status from current tasks so toggling or reopening
 * tasks can never award duplicate XP.
 */
function recalculateGamification({ touchedDate = null, notify = false } = {}) {
  const previousLevel = state.gamification.level;
  const previousBadges = new Set(state.gamification.unlockedBadges);

  // Remove daily bonus records for dates that no longer have any tasks
  state.gamification.dailyBonusDates = state.gamification.dailyBonusDates.filter((date) =>
    state.tasks.some((t) => t.date === date)
  );

  // Check if all tasks on touchedDate are now completed to award the 50 XP daily bonus once
  if (touchedDate) {
    const dayTasks = state.tasks.filter((t) => t.date === touchedDate);
    const allDayDone = dayTasks.length > 0 && dayTasks.every((t) => t.completed);
    const alreadyAwarded = state.gamification.dailyBonusDates.includes(touchedDate);

    if (allDayDone && !alreadyAwarded) {
      state.gamification.dailyBonusDates.push(touchedDate);
      if (notify) {
        showToast(
          `Daily Bonus! +${DAILY_BONUS_XP} XP for completing all quests for ${formatReadableDate(touchedDate)}!`,
          "bonus"
        );
      }
    }
  }

  const completedTasksCount = state.tasks.filter((t) => t.completed).length;
  const dailyBonusesCount = state.gamification.dailyBonusDates.length;

  const totalXP =
    completedTasksCount * XP_PER_TASK + dailyBonusesCount * DAILY_BONUS_XP;
  const newLevel = Math.floor(totalXP / XP_PER_LEVEL) + 1;

  state.gamification.xp = totalXP;
  state.gamification.level = newLevel;

  if (notify && newLevel > previousLevel) {
    showToast(`Level Up! You reached Level ${newLevel} (${getLevelTitle(newLevel)})!`, "bonus");
  }

  // Evaluate achievement badges
  const unlockedIds = [];
  for (const badge of ACHIEVEMENTS) {
    const progress = getBadgeProgressValue(badge, completedTasksCount, dailyBonusesCount, newLevel);
    if (progress >= badge.target) {
      unlockedIds.push(badge.id);
      if (notify && !previousBadges.has(badge.id)) {
        showToast(`Achievement Unlocked: ${badge.name}!`, "bonus");
      }
    }
  }

  state.gamification.unlockedBadges = unlockedIds;
}

function getBadgeProgressValue(badge, completedCount, bonusCount, level) {
  if (badge.type === "completedTasks") return completedCount;
  if (badge.type === "dailyBonuses") return bonusCount;
  if (badge.type === "level") return level;
  return 0;
}

function getLevelTitle(level) {
  const index = Math.min(level - 1, LEVEL_TITLES.length - 1);
  return LEVEL_TITLES[Math.max(0, index)];
}

// =========================================================
// Rendering Functions
// =========================================================

function renderAll() {
  renderGamificationUI();
  renderDashboardStatsAndProgress();
  renderDashboardTasks();
  renderScheduleForDate(state.activeDate, dom.dashboardScheduleList, false);
  renderAllTasksView();
  renderPlannerView();
  renderAchievementsView();
}

function renderGamificationUI() {
  const { xp, level } = state.gamification;
  const xpInCurrentLevel = xp % XP_PER_LEVEL;
  const xpToNextLevel = XP_PER_LEVEL - xpInCurrentLevel;
  const progressPercent = Math.round((xpInCurrentLevel / XP_PER_LEVEL) * 100);
  const rankTitle = getLevelTitle(level);

  dom.mobileXpPill.textContent = `${xp} XP`;
  dom.sidebarLevelBadge.textContent = `Level ${level}`;
  dom.sidebarXpText.textContent = `${xp} XP`;
  dom.sidebarRankName.textContent = rankTitle;
  dom.sidebarLevelFill.style.width = `${progressPercent}%`;
  dom.sidebarNextLevel.textContent = `${xpToNextLevel} XP to Level ${level + 1}`;
}

function renderDashboardStatsAndProgress() {
  const dayTasks = state.tasks.filter((t) => t.date === state.activeDate);
  const completedCount = dayTasks.filter((t) => t.completed).length;
  const pendingCount = dayTasks.length - completedCount;
  const percent =
    dayTasks.length === 0 ? 0 : Math.round((completedCount / dayTasks.length) * 100);

  const dateLabel = formatReadableDate(state.activeDate);
  const bonusClaimedForDay = state.gamification.dailyBonusDates.includes(state.activeDate);

  // Stat cards
  dom.statPendingCount.textContent = String(pendingCount);
  dom.statPendingHint.textContent =
    pendingCount === 1 ? `1 quest left (${dateLabel})` : `${pendingCount} quests left (${dateLabel})`;

  dom.statCompletedCount.textContent = String(completedCount);
  dom.statCompletedHint.textContent = `${completedCount * XP_PER_TASK} XP earned this day`;

  dom.statTotalXp.textContent = `${state.gamification.xp} XP`;
  const bonusCount = state.gamification.dailyBonusDates.length;
  dom.statXpHint.textContent =
    bonusCount === 1 ? "1 daily bonus earned" : `${bonusCount} daily bonuses earned`;

  dom.statLevel.textContent = `Level ${state.gamification.level}`;
  dom.statLevelTitle.textContent = getLevelTitle(state.gamification.level);

  // Daily progress bar
  dom.progressCardTitle.textContent =
    dateLabel === "Today" ? "Today's Quest Progress" : `Quest Progress — ${dateLabel}`;
  dom.dailyProgressFraction.textContent = `${completedCount} of ${dayTasks.length} tasks completed`;
  dom.dailyProgressPercent.textContent = `${percent}%`;
  dom.dailyProgressBar.setAttribute("aria-valuenow", String(percent));
  dom.dailyProgressFill.style.width = `${percent}%`;
  dom.dailyProgressFill.classList.toggle("complete", percent === 100 && dayTasks.length > 0);

  if (bonusClaimedForDay) {
    dom.dailyBonusBadge.textContent = "+50 XP Daily Bonus Claimed!";
    dom.dailyBonusBadge.classList.add("claimed");
  } else {
    dom.dailyBonusBadge.textContent = "Complete all tasks for +50 XP bonus";
    dom.dailyBonusBadge.classList.remove("claimed");
  }

  dom.dashboardTasksSubtitle.textContent = `Showing quests for ${dateLabel}`;
}

function renderDashboardTasks() {
  const dayTasks = state.tasks
    .filter((t) => t.date === state.activeDate)
    .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));

  const filtered = dayTasks.filter((task) => {
    if (state.dashboardFilter === "pending") return !task.completed;
    if (state.dashboardFilter === "completed") return task.completed;
    return true;
  });

  if (filtered.length === 0) {
    const emptyMessage =
      dayTasks.length === 0
        ? `No quests scheduled for ${formatReadableDate(state.activeDate)} yet. Add your first task to start earning XP!`
        : `No ${state.dashboardFilter} tasks for ${formatReadableDate(state.activeDate)}.`;

    dom.dashboardTaskList.innerHTML = createEmptyStateHtml(
      "No tasks here yet",
      emptyMessage,
      dayTasks.length === 0
    );
    attachEmptyAddButton(dom.dashboardTaskList);
    return;
  }

  dom.dashboardTaskList.innerHTML = filtered
    .map((task) => createTaskItemHtml(task, false))
    .join("");
  attachTaskCardListeners(dom.dashboardTaskList);
}

function renderAllTasksView() {
  const searchQuery = dom.taskSearchInput.value.trim().toLowerCase();
  const statusFilter = dom.filterStatusSelect.value;
  const priorityFilter = dom.filterPrioritySelect.value;
  const dateScope = dom.filterDateSelect.value;
  const todayStr = getTodayDateString();

  const filtered = state.tasks
    .filter((task) => {
      if (searchQuery) {
        const hay = `${task.title} ${task.description || ""}`.toLowerCase();
        if (!hay.includes(searchQuery)) return false;
      }
      if (statusFilter === "pending" && task.completed) return false;
      if (statusFilter === "completed" && !task.completed) return false;
      if (priorityFilter !== "all" && task.priority !== priorityFilter) return false;
      if (dateScope === "selected" && task.date !== state.activeDate) return false;
      if (dateScope === "today" && task.date !== todayStr) return false;
      return true;
    })
    .sort((a, b) => {
      if (a.date !== b.date) return a.date.localeCompare(b.date);
      return timeToMinutes(a.startTime) - timeToMinutes(b.startTime);
    });

  const totalPending = state.tasks.filter((t) => !t.completed).length;
  const totalCompleted = state.tasks.filter((t) => t.completed).length;
  dom.tasksViewSummary.textContent = `${totalPending} pending · ${totalCompleted} completed across all dates`;

  if (filtered.length === 0) {
    dom.allTasksList.innerHTML = createEmptyStateHtml(
      "No matching tasks",
      state.tasks.length === 0
        ? "Your quest log is empty. Create a task to plan your day and level up!"
        : "Try adjusting your search or filter selections.",
      state.tasks.length === 0
    );
    attachEmptyAddButton(dom.allTasksList);
    return;
  }

  dom.allTasksList.innerHTML = filtered
    .map((task) => createTaskItemHtml(task, true))
    .join("");
  attachTaskCardListeners(dom.allTasksList);
}

function renderPlannerView() {
  const dayTasks = state.tasks
    .filter((t) => t.date === state.activeDate)
    .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));

  const totalFocusMinutes = dayTasks.reduce((sum, t) => sum + t.duration, 0);
  const totalBreakMinutes = dayTasks.length * BREAK_DURATION_MINUTES;

  dom.plannerSubtitle.textContent = `Schedule for ${formatReadableDate(state.activeDate)} — includes an automatic 1-hour break after every task`;
  dom.plannerTaskCount.textContent =
    dayTasks.length === 1 ? "1 Task" : `${dayTasks.length} Tasks`;
  dom.plannerFocusTime.textContent = `${formatDuration(totalFocusMinutes)} Focus Time`;
  dom.plannerBreakTime.textContent = `${formatDuration(totalBreakMinutes)} Break Time`;

  renderScheduleForDate(state.activeDate, dom.plannerScheduleList, true);
}

/**
 * Renders the chronological daily schedule for a given date, inserting a
 * 1-hour break block after every task.
 */
function renderScheduleForDate(date, container, showDescription) {
  const dayTasks = state.tasks
    .filter((t) => t.date === date)
    .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));

  if (dayTasks.length === 0) {
    container.innerHTML = createEmptyStateHtml(
      "Schedule is wide open",
      `No time blocks for ${formatReadableDate(date)} yet. Add a task with a start time and duration to generate your schedule with 1-hour breaks.`,
      true
    );
    attachEmptyAddButton(container);
    return;
  }

  const blocksHtml = [];
  for (const task of dayTasks) {
    const startMin = timeToMinutes(task.startTime);
    const endMin = startMin + task.duration;
    const breakEndMin = Math.min(endMin + BREAK_DURATION_MINUTES, 1440);
    const breakLength = breakEndMin - endMin;

    // Task Time Block
    blocksHtml.push(`
      <div class="schedule-block ${task.completed ? "is-completed" : ""}">
        <div class="schedule-time-col">
          <span>${formatMinutes12h(startMin)}</span>
          <span>${formatMinutes12h(endMin)}</span>
          <span class="schedule-duration">${formatDuration(task.duration)}</span>
        </div>
        <div class="schedule-info">
          <div>
            <p class="schedule-title">${escapeHtml(task.title)}</p>
            ${
              showDescription && task.description
                ? `<p class="schedule-note">${escapeHtml(task.description)}</p>`
                : `<p class="schedule-note">${task.completed ? "Completed (+20 XP)" : "Scheduled quest"}</p>`
            }
          </div>
          <span class="priority-badge priority-${escapeHtml(task.priority)}">${escapeHtml(task.priority)}</span>
        </div>
      </div>
    `);

    // Automatic 1-Hour Break Block after each task
    if (breakLength > 0) {
      blocksHtml.push(`
        <div class="schedule-block is-break">
          <div class="schedule-time-col">
            <span>${formatMinutes12h(endMin)}</span>
            <span>${formatMinutes12h(breakEndMin)}</span>
            <span class="schedule-duration">${formatDuration(breakLength)}</span>
          </div>
          <div class="schedule-info">
            <div>
              <p class="schedule-title">1-Hour Recharge Break</p>
              <p class="schedule-note">Rest, hydrate, or stretch before your next task</p>
            </div>
            <span class="pill-tag pill-mint">Break</span>
          </div>
        </div>
      `);
    }
  }

  container.innerHTML = blocksHtml.join("");
}

function renderAchievementsView() {
  const completedCount = state.tasks.filter((t) => t.completed).length;
  const bonusCount = state.gamification.dailyBonusDates.length;
  const level = state.gamification.level;
  const unlockedSet = new Set(state.gamification.unlockedBadges);

  dom.achievementsUnlockedPill.textContent = `${unlockedSet.size} / ${ACHIEVEMENTS.length} Unlocked`;
  dom.achievementsCompletedPill.textContent = `${completedCount} Tasks Done`;

  dom.achievementsGrid.innerHTML = ACHIEVEMENTS.map((badge) => {
    const isUnlocked = unlockedSet.has(badge.id);
    const currentVal = Math.min(
      getBadgeProgressValue(badge, completedCount, bonusCount, level),
      badge.target
    );

    return `
      <article class="badge-card ${isUnlocked ? "unlocked" : "locked"}">
        <div class="badge-top">
          <div class="badge-icon" aria-hidden="true">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="12" cy="8" r="6"></circle>
              <path d="M15.477 12.89L17 22l-5-3-5 3 1.523-9.11"></path>
            </svg>
          </div>
          <span class="badge-status">${isUnlocked ? "Unlocked" : "Locked"}</span>
        </div>
        <h4 class="badge-name">${escapeHtml(badge.name)}</h4>
        <p class="badge-desc">${escapeHtml(badge.description)}</p>
        <p class="badge-progress">Progress: ${currentVal} / ${badge.target}</p>
      </article>
    `;
  }).join("");
}

// =========================================================
// HTML Builders & Delegated Card Listeners
// =========================================================

function createTaskItemHtml(task, showDateBadge) {
  const startMin = timeToMinutes(task.startTime);
  const endMin = startMin + task.duration;

  return `
    <div class="task-item ${task.completed ? "completed" : ""}" data-task-id="${escapeHtml(task.id)}">
      <div class="task-left">
        <button type="button" class="task-check-btn" data-action="toggle" aria-label="${task.completed ? "Mark task incomplete" : "Mark task complete"}">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <polyline points="20 6 9 17 4 12"></polyline>
          </svg>
        </button>

        <div class="task-body">
          <div class="task-title-row">
            <span class="task-title">${escapeHtml(task.title)}</span>
            <span class="priority-badge priority-${escapeHtml(task.priority)}">${escapeHtml(task.priority)}</span>
          </div>
          ${task.description ? `<p class="task-desc">${escapeHtml(task.description)}</p>` : ""}
          <div class="task-meta">
            ${showDateBadge ? `<span class="meta-chip">${escapeHtml(formatReadableDate(task.date))}</span>` : ""}
            <span class="meta-chip">${formatMinutes12h(startMin)} – ${formatMinutes12h(endMin)}</span>
            <span class="meta-chip">${formatDuration(task.duration)}</span>
            <span class="task-xp-tag">${task.completed ? "+20 XP Earned" : "+20 XP"}</span>
          </div>
        </div>
      </div>

      <div class="task-actions">
        <button type="button" class="action-icon-btn" data-action="edit" aria-label="Edit task" title="Edit task">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
            <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
          </svg>
        </button>
        <button type="button" class="action-icon-btn delete-btn" data-action="delete" aria-label="Delete task" title="Delete task">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <polyline points="3 6 5 6 21 6"></polyline>
            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
          </svg>
        </button>
      </div>
    </div>
  `;
}

function attachTaskCardListeners(container) {
  container.querySelectorAll("[data-action]").forEach((button) => {
    button.addEventListener("click", () => {
      const card = button.closest("[data-task-id]");
      if (!card) return;
      const taskId = card.dataset.taskId;
      const action = button.dataset.action;

      if (action === "toggle") {
        toggleTaskCompletion(taskId);
      } else if (action === "edit") {
        const task = state.tasks.find((t) => t.id === taskId);
        if (task) openTaskModal(task);
      } else if (action === "delete") {
        requestDeleteTask(taskId);
      }
    });
  });
}

function createEmptyStateHtml(title, message, includeAddBtn) {
  return `
    <div class="empty-state">
      <div class="empty-icon" aria-hidden="true">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M12 2l2.9 5.88 6.5.94-4.7 4.58 1.11 6.48L12 16.8l-5.81 3.08 1.11-6.48-4.7-4.58 6.5-.94L12 2z"></path>
        </svg>
      </div>
      <p class="empty-title">${escapeHtml(title)}</p>
      <p class="empty-text">${escapeHtml(message)}</p>
      ${includeAddBtn ? `<button type="button" class="btn btn-primary btn-sm empty-add-btn">+ Add a Task</button>` : ""}
    </div>
  `;
}

function attachEmptyAddButton(container) {
  const btn = container.querySelector(".empty-add-btn");
  if (btn) {
    btn.addEventListener("click", () => openTaskModal());
  }
}

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = String(text);
  return div.innerHTML;
}

// =========================================================
// Toast Feedback
// =========================================================

function showToast(message, variant = "default") {
  const toast = document.createElement("div");
  toast.className = `toast ${variant !== "default" ? `toast-${variant}` : ""}`;
  toast.textContent = message;
  dom.toastContainer.appendChild(toast);

  setTimeout(() => {
    toast.remove();
  }, 3200);
}
