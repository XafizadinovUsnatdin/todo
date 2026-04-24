(() => {
  const elements = {
    grid: document.getElementById("calendar-grid"),
    monthLabel: document.getElementById("month-label"),
    yearLabel: document.getElementById("year-label"),
    prevMonth: document.getElementById("prev-month"),
    nextMonth: document.getElementById("next-month"),
    today: document.getElementById("today"),

    selectedDate: document.getElementById("selected-date"),
    selectedSubtitle: document.getElementById("selected-subtitle"),
    status: document.getElementById("status"),
    taskList: document.getElementById("task-list"),

    openAdd: document.getElementById("open-add"),
    createForm: document.getElementById("create-form"),
    cancelAdd: document.getElementById("cancel-add"),
    submitBtn: document.getElementById("submit-btn"),
    title: document.getElementById("title"),
    description: document.getElementById("description"),

    notifyBtn: document.getElementById("notify-btn"),
    notifyCount: document.getElementById("notify-count"),
    notifyPopover: document.getElementById("notify-popover"),
    notifyList: document.getElementById("notify-list"),
  };

  const MONTH_NAMES_UZ = [
    "Yanvar",
    "Fevral",
    "Mart",
    "Aprel",
    "May",
    "Iyun",
    "Iyul",
    "Avgust",
    "Sentabr",
    "Oktabr",
    "Noyabr",
    "Dekabr",
  ];

  const DateUtils = {
    stripTime(date) {
      return new Date(date.getFullYear(), date.getMonth(), date.getDate());
    },

    startOfMonth(date) {
      return new Date(date.getFullYear(), date.getMonth(), 1);
    },

    endOfMonth(date) {
      return new Date(date.getFullYear(), date.getMonth() + 1, 0);
    },

    addDays(date, days) {
      const d = new Date(date);
      d.setDate(d.getDate() + days);
      return DateUtils.stripTime(d);
    },

    isoDate(date) {
      const y = String(date.getFullYear());
      const m = String(date.getMonth() + 1).padStart(2, "0");
      const d = String(date.getDate()).padStart(2, "0");
      return `${y}-${m}-${d}`;
    },

    parseIsoDate(iso) {
      const [y, m, d] = String(iso).split("-").map((v) => Number(v));
      return DateUtils.stripTime(new Date(y, m - 1, d));
    },

    sameDay(a, b) {
      return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
    },

    startOfWeekMonday(date) {
      const d = DateUtils.stripTime(date);
      const day = d.getDay(); // 0 Sun .. 6 Sat
      const diff = day === 0 ? -6 : 1 - day;
      return DateUtils.addDays(d, diff);
    },

    endOfWeekSunday(date) {
      return DateUtils.addDays(DateUtils.startOfWeekMonday(date), 6);
    },

    calendarRangeForMonth(viewMonthDate) {
      const monthStart = DateUtils.startOfMonth(viewMonthDate);
      const monthEnd = DateUtils.endOfMonth(viewMonthDate);
      return {
        start: DateUtils.startOfWeekMonday(monthStart),
        end: DateUtils.endOfWeekSunday(monthEnd),
      };
    },

    upcomingRange(today, daysAhead) {
      const start = DateUtils.addDays(today, 1);
      const end = DateUtils.addDays(today, daysAhead);
      return { start, end };
    },

    getISOWeekNumber(date) {
      const d = DateUtils.stripTime(date);
      const day = d.getDay() || 7;
      d.setDate(d.getDate() + 4 - day);
      const yearStart = new Date(d.getFullYear(), 0, 1);
      const diffDays = Math.floor((d - yearStart) / 86400000) + 1;
      return Math.ceil(diffDays / 7);
    },

    formatMonthLabel(date) {
      return MONTH_NAMES_UZ[date.getMonth()] ?? String(date.getMonth() + 1);
    },

    formatLongDate(date) {
      try {
        return new Intl.DateTimeFormat("uz-UZ", {
          weekday: "long",
          year: "numeric",
          month: "long",
          day: "numeric",
        }).format(date);
      } catch {
        return date.toDateString();
      }
    },

    formatShortDate(date) {
      const name = MONTH_NAMES_UZ[date.getMonth()] ?? String(date.getMonth() + 1);
      return `${date.getDate()} ${name}`;
    },
  };

  const HtmlUtils = {
    escape(text) {
      return (text ?? "")
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#039;");
    },
  };

  class ApiClient {
    async request(path, options = {}) {
      const response = await fetch(path, {
        headers: {
          "Content-Type": "application/json",
          ...(options.headers || {}),
        },
        ...options,
      });

      const contentType = response.headers.get("content-type") || "";
      const data = contentType.includes("application/json") ? await response.json() : await response.text();

      if (!response.ok) {
        const detail = typeof data === "object" && data && "detail" in data ? data.detail : data;
        throw new Error(detail || `Request failed (${response.status})`);
      }

      return data;
    }

    getTasks(startDate, endDate) {
      const start = DateUtils.isoDate(startDate);
      const end = DateUtils.isoDate(endDate);
      return this.request(`/tasks/?start_date=${encodeURIComponent(start)}&end_date=${encodeURIComponent(end)}`);
    }

    createTask(payload) {
      return this.request("/tasks/", { method: "POST", body: JSON.stringify(payload) });
    }

    updateTask(taskId, patch) {
      return this.request(`/tasks/${taskId}`, { method: "PUT", body: JSON.stringify(patch) });
    }

    deleteTask(taskId) {
      return this.request(`/tasks/${taskId}`, { method: "DELETE" });
    }
  }

  class TaskStore {
    constructor() {
      this.byDate = new Map();
    }

    setTasks(tasks) {
      this.byDate = new Map();
      for (const task of tasks) {
        if (!task || !task.due_date) continue;
        const key = task.due_date;
        const list = this.byDate.get(key) || [];
        list.push(task);
        this.byDate.set(key, list);
      }
      for (const [, list] of this.byDate) {
        list.sort((a, b) => {
          if (a.completed !== b.completed) return a.completed ? 1 : -1;
          return a.id - b.id;
        });
      }
    }

    getForIsoDate(iso) {
      return this.byDate.get(iso) || [];
    }
  }

  class StatusBar {
    constructor(element) {
      this.element = element;
    }

    set(message) {
      this.element.textContent = message ?? "";
    }

    clear() {
      this.set("");
    }
  }

  class CalendarView {
    constructor({ gridEl, monthLabelEl, yearLabelEl, onSelectDate, onAddTask }) {
      this.gridEl = gridEl;
      this.monthLabelEl = monthLabelEl;
      this.yearLabelEl = yearLabelEl;
      this.onSelectDate = onSelectDate;
      this.onAddTask = onAddTask;
      this.gridEl.addEventListener("click", (e) => this.handleClick(e));
    }

    handleClick(event) {
      const dayEl = event.target.closest(".day");
      if (!dayEl) return;
      const iso = dayEl.dataset.date;
      if (!iso) return;

      const addPressed = Boolean(event.target.closest("button.day-add"));
      this.onSelectDate(iso);
      if (addPressed) this.onAddTask(iso);
    }

    render({ viewDate, selectedDate, range, taskStore }) {
      this.yearLabelEl.textContent = String(viewDate.getFullYear());
      this.monthLabelEl.textContent = DateUtils.formatMonthLabel(viewDate);

      const today = DateUtils.stripTime(new Date());
      const rows = [];

      for (let weekStart = range.start; weekStart <= range.end; weekStart = DateUtils.addDays(weekStart, 7)) {
        const weekNum = DateUtils.getISOWeekNumber(weekStart);
        const cells = [];
        cells.push(`<div class="week-num" aria-hidden="true">${weekNum}</div>`);

        for (let i = 0; i < 7; i += 1) {
          const d = DateUtils.addDays(weekStart, i);
          const key = DateUtils.isoDate(d);
          const isOtherMonth = d.getMonth() !== viewDate.getMonth();
          const isSelected = DateUtils.sameDay(d, selectedDate);
          const isToday = DateUtils.sameDay(d, today);
          const isWeekend = d.getDay() === 0;

          const tasks = taskStore.getForIsoDate(key);
          const preview = tasks.slice(0, 3);
          const pills = preview
            .map((t) => {
              const cls = t.completed ? "task-pill done" : "task-pill";
              const safe = HtmlUtils.escape(t.title || "");
              return `<div class="${cls}" title="${safe}">${safe}</div>`;
            })
            .join("");
          const more = tasks.length > 3 ? `<div class="more">+${tasks.length - 3} more</div>` : "";

          const dayNumberClass = isWeekend ? "day-number weekend" : "day-number";
          const classes = [
            "day",
            isOtherMonth ? "other-month" : "",
            isSelected ? "selected" : "",
            isToday ? "today" : "",
          ]
            .filter(Boolean)
            .join(" ");

          cells.push(`
            <div class="${classes}" data-date="${key}" role="gridcell" aria-selected="${isSelected ? "true" : "false"}">
              <div class="${dayNumberClass}">${d.getDate()}</div>
              <div class="day-tasks">${pills}${more}</div>
              <button class="day-add" type="button" title="Add task" aria-label="Add task">+</button>
            </div>
          `);
        }

        rows.push(`<div class="week-row" role="row">${cells.join("")}</div>`);
      }

      this.gridEl.innerHTML = rows.join("");
    }
  }

  class DayPanelView {
    constructor({
      selectedDateEl,
      selectedSubtitleEl,
      taskListEl,
      openAddEl,
      createFormEl,
      cancelAddEl,
      submitBtnEl,
      titleEl,
      descriptionEl,
      onCreate,
      onUpdate,
      onToggle,
      onDelete,
      onEdit,
    }) {
      this.selectedDateEl = selectedDateEl;
      this.selectedSubtitleEl = selectedSubtitleEl;
      this.taskListEl = taskListEl;
      this.openAddEl = openAddEl;
      this.createFormEl = createFormEl;
      this.cancelAddEl = cancelAddEl;
      this.submitBtnEl = submitBtnEl;
      this.titleEl = titleEl;
      this.descriptionEl = descriptionEl;

      this.onCreate = onCreate;
      this.onUpdate = onUpdate;
      this.onToggle = onToggle;
      this.onDelete = onDelete;
      this.onEdit = onEdit;

      this.mode = "create"; // create | edit
      this.editTaskId = null;

      this.openAddEl.addEventListener("click", () => this.openCreate());
      this.cancelAddEl.addEventListener("click", () => this.hideForm());
      this.createFormEl.addEventListener("submit", (e) => this.handleSubmit(e));
      this.taskListEl.addEventListener("click", (e) => this.handleListClick(e));
    }

    openCreate() {
      this.mode = "create";
      this.editTaskId = null;
      this.submitBtnEl.textContent = "Saqlash";
      this.titleEl.value = "";
      this.descriptionEl.value = "";
      this.createFormEl.classList.remove("hidden");
      this.titleEl.focus();
    }

    openEdit(task) {
      this.mode = "edit";
      this.editTaskId = task.id;
      this.titleEl.value = task.title ?? "";
      this.descriptionEl.value = task.description ?? "";
      this.submitBtnEl.textContent = "Yangilash";
      this.createFormEl.classList.remove("hidden");
      this.titleEl.focus();
    }

    hideForm() {
      this.createFormEl.classList.add("hidden");
      this.mode = "create";
      this.editTaskId = null;
      this.submitBtnEl.textContent = "Saqlash";
      this.titleEl.value = "";
      this.descriptionEl.value = "";
    }

    async handleSubmit(event) {
      event.preventDefault();
      const title = this.titleEl.value.trim();
      const description = this.descriptionEl.value.trim();
      if (!title) return;
      const payload = { title, description: description ? description : null };
      if (this.mode === "edit" && this.editTaskId) {
        await this.onUpdate(this.editTaskId, payload);
      } else {
        await this.onCreate(payload);
      }
    }

    async handleListClick(event) {
      const itemEl = event.target.closest(".task-item");
      if (!itemEl) return;
      const taskId = Number(itemEl.dataset.id);
      if (!taskId) return;

      if (event.target.matches("input.toggle")) {
        const completed = event.target.checked;
        await this.onToggle(taskId, completed);
        return;
      }

      if (event.target.matches("button.edit")) {
        await this.onEdit(taskId);
        return;
      }

      if (event.target.matches("button.delete")) {
        if (!confirm("Task o‘chirilsinmi?")) return;
        await this.onDelete(taskId);
      }
    }

    render({ selectedDate, tasks }) {
      this.selectedDateEl.textContent = DateUtils.formatLongDate(selectedDate);
      this.selectedSubtitleEl.textContent = tasks.length ? `${tasks.length} ta task` : "Task yo‘q";

      if (!tasks.length) {
        this.taskListEl.innerHTML = `<li class="status">Hozircha task yo‘q.</li>`;
        return;
      }

      this.taskListEl.innerHTML = tasks
        .map((t) => {
          const titleClass = t.completed ? "task-title done" : "task-title";
          const desc = t.description ? `<p class="task-desc">${HtmlUtils.escape(t.description)}</p>` : "";
          return `
            <li class="task-item" data-id="${t.id}">
              <input class="toggle" type="checkbox" ${t.completed ? "checked" : ""} aria-label="Completed" />
              <div>
                <p class="${titleClass}">${HtmlUtils.escape(t.title)}</p>
                ${desc}
              </div>
              <div class="task-actions">
                <button class="icon-btn edit" type="button" title="Edit">Edit</button>
                <button class="icon-btn danger delete" type="button" title="Delete">Delete</button>
              </div>
            </li>
          `;
        })
        .join("");
    }
  }

  class NotificationsView {
    constructor({ btnEl, countEl, popoverEl, listEl, onSelectDate }) {
      this.btnEl = btnEl;
      this.countEl = countEl;
      this.popoverEl = popoverEl;
      this.listEl = listEl;
      this.onSelectDate = onSelectDate;
      this.isOpen = false;

      this.btnEl.addEventListener("click", (e) => {
        e.stopPropagation();
        this.toggle();
      });
      this.popoverEl.addEventListener("click", (e) => e.stopPropagation());
      document.addEventListener("click", () => this.close());
      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") this.close();
      });
      this.listEl.addEventListener("click", (e) => this.handleListClick(e));
    }

    open() {
      this.isOpen = true;
      this.popoverEl.classList.remove("hidden");
      this.btnEl.setAttribute("aria-expanded", "true");
    }

    close() {
      this.isOpen = false;
      this.popoverEl.classList.add("hidden");
      this.btnEl.setAttribute("aria-expanded", "false");
    }

    toggle() {
      if (this.isOpen) this.close();
      else this.open();
    }

    handleListClick(event) {
      const item = event.target.closest(".notify-item");
      if (!item) return;
      const iso = item.dataset.date;
      if (!iso) return;
      this.close();
      this.onSelectDate(iso);
    }

    render({ tasks }) {
      const count = tasks.length;
      this.countEl.hidden = count === 0;
      this.countEl.textContent = String(count);

      if (!tasks.length) {
        this.listEl.innerHTML = `<li class="notify-empty">Keyingi 5 kunda task yo‘q.</li>`;
        return;
      }

      this.listEl.innerHTML = tasks
        .map((t) => {
          const due = DateUtils.parseIsoDate(t.due_date);
          const titleClass = t.completed ? "notify-task done" : "notify-task";
          return `
            <li class="notify-item" data-date="${t.due_date}">
              <div class="notify-date">${HtmlUtils.escape(DateUtils.formatShortDate(due))}</div>
              <p class="${titleClass}">${HtmlUtils.escape(t.title)}</p>
            </li>
          `;
        })
        .join("");
    }
  }

  class TaskCalendarApp {
    constructor({ api, taskStore, statusBar, calendarView, dayPanelView, notificationsView }) {
      this.api = api;
      this.taskStore = taskStore;
      this.statusBar = statusBar;
      this.calendarView = calendarView;
      this.dayPanelView = dayPanelView;
      this.notificationsView = notificationsView;

      const now = DateUtils.stripTime(new Date());
      this.viewDate = DateUtils.startOfMonth(now);
      this.selectedDate = now;
      this.upcomingTasks = [];
    }

    bindTopNav({ prevMonthEl, nextMonthEl, todayEl }) {
      prevMonthEl.addEventListener("click", () => this.goMonth(-1));
      nextMonthEl.addEventListener("click", () => this.goMonth(1));
      todayEl.addEventListener("click", () => this.goToday());
    }

    goMonth(delta) {
      this.viewDate = DateUtils.startOfMonth(new Date(this.viewDate.getFullYear(), this.viewDate.getMonth() + delta, 1));
      this.selectedDate = DateUtils.startOfMonth(this.viewDate);
      this.dayPanelView.hideForm();
      this.refresh();
    }

    goToday() {
      const now = DateUtils.stripTime(new Date());
      this.viewDate = DateUtils.startOfMonth(now);
      this.selectedDate = now;
      this.dayPanelView.hideForm();
      this.refresh();
    }

    setSelectedDate(iso) {
      const date = DateUtils.parseIsoDate(iso);
      this.selectedDate = date;

      const viewMonth = this.viewDate.getMonth();
      const viewYear = this.viewDate.getFullYear();
      if (date.getMonth() !== viewMonth || date.getFullYear() !== viewYear) {
        this.viewDate = DateUtils.startOfMonth(date);
        this.dayPanelView.hideForm();
        this.refresh();
        return;
      }

      this.renderAll();
    }

    openAddForSelectedDate() {
      this.dayPanelView.openCreate();
    }

    openAddForIso(iso) {
      this.setSelectedDate(iso);
      this.openAddForSelectedDate();
    }

    editTask(taskId) {
      const tasks = this.getSelectedDayTasks();
      const task = tasks.find((t) => t.id === taskId);
      if (!task) return;
      this.dayPanelView.openEdit(task);
    }

    async createTask({ title, description }) {
      try {
        this.statusBar.set("Saqlanyapti…");
        await this.api.createTask({
          title,
          description,
          due_date: DateUtils.isoDate(this.selectedDate),
        });
        this.dayPanelView.hideForm();
        await this.refresh();
      } catch (err) {
        this.statusBar.set(`Xatolik: ${err.message}`);
      }
    }

    async updateTask(taskId, { title, description }) {
      try {
        this.statusBar.set("Yangilanmoqda…");
        await this.api.updateTask(taskId, { title, description });
        this.dayPanelView.hideForm();
        await this.refresh();
      } catch (err) {
        this.statusBar.set(`Xatolik: ${err.message}`);
      }
    }

    async toggleTask(taskId, completed) {
      try {
        this.statusBar.set("Yangilanmoqda…");
        await this.api.updateTask(taskId, { completed });
        await this.refresh();
      } catch (err) {
        this.statusBar.set(`Xatolik: ${err.message}`);
        await this.refresh();
      }
    }

    async deleteTask(taskId) {
      try {
        this.statusBar.set("O‘chirilmoqda…");
        await this.api.deleteTask(taskId);
        await this.refresh();
      } catch (err) {
        this.statusBar.set(`Xatolik: ${err.message}`);
      }
    }

    getSelectedDayTasks() {
      return this.taskStore.getForIsoDate(DateUtils.isoDate(this.selectedDate));
    }

    renderAll() {
      const range = DateUtils.calendarRangeForMonth(this.viewDate);
      this.calendarView.render({
        viewDate: this.viewDate,
        selectedDate: this.selectedDate,
        range,
        taskStore: this.taskStore,
      });
      this.dayPanelView.render({ selectedDate: this.selectedDate, tasks: this.getSelectedDayTasks() });
      this.notificationsView.render({ tasks: this.upcomingTasks });
    }

    async refresh() {
      const range = DateUtils.calendarRangeForMonth(this.viewDate);
      const today = DateUtils.stripTime(new Date());
      const upcoming = DateUtils.upcomingRange(today, 5);

      try {
        this.statusBar.set("Yuklanyapti…");
        const [calendarTasksRaw, upcomingTasksRaw] = await Promise.all([
          this.api.getTasks(range.start, range.end),
          this.api.getTasks(upcoming.start, upcoming.end),
        ]);

        const calendarTasks = Array.isArray(calendarTasksRaw) ? calendarTasksRaw : [];
        const upcomingTasks = Array.isArray(upcomingTasksRaw) ? upcomingTasksRaw : [];

        this.taskStore.setTasks(calendarTasks);
        this.upcomingTasks = upcomingTasks
          .filter((t) => t && t.due_date)
          .sort((a, b) => {
            if (a.due_date !== b.due_date) return a.due_date < b.due_date ? -1 : 1;
            if (a.completed !== b.completed) return a.completed ? 1 : -1;
            return a.id - b.id;
          });

        this.renderAll();
        this.statusBar.clear();
      } catch (err) {
        this.statusBar.set(`Xatolik: ${err.message}`);
      }
    }
  }

  const api = new ApiClient();
  const store = new TaskStore();
  const statusBar = new StatusBar(elements.status);

  let app;

  const calendarView = new CalendarView({
    gridEl: elements.grid,
    monthLabelEl: elements.monthLabel,
    yearLabelEl: elements.yearLabel,
    onSelectDate: (iso) => app.setSelectedDate(iso),
    onAddTask: (iso) => app.openAddForIso(iso),
  });

  const dayPanelView = new DayPanelView({
    selectedDateEl: elements.selectedDate,
    selectedSubtitleEl: elements.selectedSubtitle,
    taskListEl: elements.taskList,
    openAddEl: elements.openAdd,
    createFormEl: elements.createForm,
    cancelAddEl: elements.cancelAdd,
    submitBtnEl: elements.submitBtn,
    titleEl: elements.title,
    descriptionEl: elements.description,
    onCreate: (payload) => app.createTask(payload),
    onUpdate: (taskId, payload) => app.updateTask(taskId, payload),
    onToggle: (id, completed) => app.toggleTask(id, completed),
    onDelete: (id) => app.deleteTask(id),
    onEdit: (taskId) => app.editTask(taskId),
  });

  const notificationsView = new NotificationsView({
    btnEl: elements.notifyBtn,
    countEl: elements.notifyCount,
    popoverEl: elements.notifyPopover,
    listEl: elements.notifyList,
    onSelectDate: (iso) => app.setSelectedDate(iso),
  });

  app = new TaskCalendarApp({ api, taskStore: store, statusBar, calendarView, dayPanelView, notificationsView });

  app.bindTopNav({ prevMonthEl: elements.prevMonth, nextMonthEl: elements.nextMonth, todayEl: elements.today });
  app.renderAll();
  app.refresh();
})();
