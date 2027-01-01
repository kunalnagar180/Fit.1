/* Fit.1 desktop enhancements: daily checklist and browser reminders. */
(function () {
  "use strict";

  if (!NAV.some(item => item[0] === "todo")) { const at = NAV.findIndex(item => item[0] === "habits"); NAV.splice(at < 0 ? NAV.length : at + 1, 0, ["todo", "☑️", "Daily To-Do"]); }

  PAGES.todo = function () {
    const d = today();
    const tasks = all("todos").filter(t => t.date === d).sort((a,b) => (a.order || 0) - (b.order || 0));
    const doneCount = tasks.filter(t => t.done).length;
    const pct = tasks.length ? Math.round(doneCount / tasks.length * 100) : 0;
    return head("Daily focus", "My To-Do List", "Choose a few meaningful things and make steady progress.",
      '<button class="btn" data-act="addTodo">＋ Add target</button>') +
      `<section class="card todo-summary"><header><h2>Today's targets</h2><b>${doneCount}/${tasks.length} complete</b></header>
      <div class="bar"><i style="width:${pct}%"></i></div>
      <p class="muted">${tasks.length ? (pct === 100 ? "Everything is done. Take a moment to enjoy it. ✨" : "Small steps count. Keep going.") : "Add your first daily target."}</p></section>
      <section class="card"><header><h2>Daily checklist</h2><small class="muted">${fmt(d)}</small></header>
      ${tasks.map(t => `<div class="todo-item ${t.done ? "completed" : ""}"><label class="check"><input type="checkbox" data-act="toggleTodo" data-id="${t.id}" ${t.done ? "checked" : ""}><span>${esc(t.title)}</span></label><button class="mini" data-act="deleteTodo" data-id="${t.id}" aria-label="Delete target">✕</button></div>`).join("") || empty("No targets yet. Add the things you want to finish today.")}</section>`;
  };

  ACTIONS.addTodo = () => openForm("Add a daily target", [
    {name:"title",label:"What do you want to do?",required:true}
  ], v => {
    if (!v.title.trim()) return false;
    put("todos", uid(), {title:v.title.trim(),date:today(),done:false,order:all("todos").filter(t=>t.date===today()).length+1});
  });
  ACTIONS.toggleTodo = el => {
    const t = get("todos", el.dataset.id);
    if (t) put("todos", el.dataset.id, {...t,done:!t.done});
  };
  ACTIONS.deleteTodo = el => {
    if (confirm("Delete this daily target?")) del("todos",el.dataset.id);
  };

  function reminderPanel() {
    const c = cfg();
    return `<section class="card reminder-card"><h2>Daily check-in reminder</h2>
      <p class="muted">Choose a time for a gentle browser notification. Fit.1 must be open on your laptop for the reminder to appear.</p>
      <label class="check"><input id="fitReminderEnabled" type="checkbox" ${c.dailyReminderEnabled ? "checked" : ""}> Enable daily reminder</label>
      <label>Reminder time<input id="fitReminderTime" type="time" value="${esc(c.dailyReminderTime || "20:00")}"></label>
      <button class="btn" data-act="saveDailyReminder">Save reminder</button></section>`;
  }
  const originalSettings = PAGES.settings;
  PAGES.settings = function () {
    return originalSettings().replace('<section class="card"><h2>Reminders</h2>', reminderPanel() + '<section class="card"><h2>Habit reminders</h2>');
  };

  let lastReminderMinute = "";
  function checkReminder() {
    const c = cfg();
    if (!c.dailyReminderEnabled || !c.dailyReminderTime || !("Notification" in window) || Notification.permission !== "granted") return;
    const now = new Date();
    const key = `${today()} ${String(now.getHours()).padStart(2,"0")}:${String(now.getMinutes()).padStart(2,"0")}`;
    if (key.slice(11) !== c.dailyReminderTime || key === lastReminderMinute) return;
    lastReminderMinute = key;
    if (c.lastReminderDate === today()) return;
    setCfg({lastReminderDate:today()});
    new Notification("Fit.1 · Daily check-in", {
      body:"Take a moment to update your habits, water, mood and journal.",
      icon:"data:image/svg+xml," + encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='90'>🌷</text></svg>")
    });
  }
  ACTIONS.saveDailyReminder = async () => {
    const enabled = !!document.querySelector("#fitReminderEnabled")?.checked;
    const time = document.querySelector("#fitReminderTime")?.value || "20:00";
    if (enabled) {
      if (!("Notification" in window)) return toast("This browser does not support notifications.", true);
      const permission = await Notification.requestPermission();
      if (permission !== "granted") return toast("Allow notifications in your browser settings to use reminders.", true);
    }
    setCfg({dailyReminderEnabled:enabled,dailyReminderTime:time,lastReminderDate:""});
    toast(enabled ? "Daily reminder saved for " + time : "Daily reminder turned off");
    checkReminder();
  };
  setInterval(checkReminder, 15000);
  setTimeout(checkReminder, 1200);

  // Desktop image uploads are stored by the local Python server; exported JSON includes them.
  render();
})();
