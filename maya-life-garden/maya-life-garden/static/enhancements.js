/* Fit.1 feedback update: daily tasks, native reminders and reliable vision-board images. */
(function () {
  "use strict";
  NAV.push(["todo", "☑️", "Daily To-Do"]);

  PAGES.todo = function () {
    const d = today(), tasks = all("todos").filter(t => t.date === d).sort((a,b) => (a.order || 0) - (b.order || 0));
    const doneCount = tasks.filter(t => t.done).length;
    return head("Daily focus", "My To-Do List", "Set your daily targets and tick them off as you complete them.",
      '<button class="btn" data-act="addTodo">＋ Add target</button>') +
      `<section class="card todo-summary"><header><h2>Today's targets</h2><b>${doneCount}/${tasks.length} complete</b></header><div class="bar"><i style="width:${tasks.length ? doneCount/tasks.length*100 : 0}%"></i></div>
      <p class="muted">${tasks.length ? (doneCount === tasks.length ? "All done — well done! ✨" : "One step at a time. Keep going.") : "Add the things you want to achieve today."}</p></section>
      <section class="card"><header><h2>Daily checklist</h2><small class="muted">${fmt(d)}</small></header>
      ${tasks.map(t => `<div class="todo-item ${t.done ? "completed" : ""}"><label class="check"><input type="checkbox" data-act="toggleTodo" data-id="${t.id}" ${t.done ? "checked" : ""}><span>${esc(t.title)}</span></label><button class="mini" data-act="deleteTodo" data-id="${t.id}" aria-label="Delete target">✕</button></div>`).join("") || empty("No targets yet. Add your first daily target above.")}</section>
      <section class="card"><h2>Tip</h2><p class="muted">Keep targets small and clear. Your checklist is saved on this device and starts fresh for each date.</p></section>`;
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

  const oldSettings = PAGES.settings;
  PAGES.settings = function () {
    return oldSettings().replace('</div></div>`;','</div></div>`;');
  };

  async function saveDailyReminder() {
    const time = document.querySelector("#fitReminderTime")?.value || "20:00";
    const enabled = !!document.querySelector("#fitReminderEnabled")?.checked;
    const c = cfg();
    if (!enabled) {
      try {
        const plugin = (window.FitLocalNotifications || window.Capacitor?.Plugins?.LocalNotifications);
        if (plugin) await plugin.cancel({notifications:[{id:7101}]});
      } catch (_) {}
      setCfg({dailyReminderEnabled:false,dailyReminderTime:time});
      toast("Daily reminder turned off");
      return;
    }
    const plugin = (window.FitLocalNotifications || window.Capacitor?.Plugins?.LocalNotifications);
    if (!plugin) {
      toast("Native notification service is unavailable. Please install the updated Fit.1 APK.", true);
      return;
    }
    const permission = await plugin.requestPermissions();
    if (permission.display !== "granted") {
      toast("Notification permission was not allowed. Enable it in Android Settings.", true);
      return;
    }
    const [hour, minute] = time.split(":").map(Number);
    await plugin.cancel({notifications:[{id:7101}]});
    await plugin.schedule({notifications:[{
      id:7101,title:"Fit.1 · Daily check-in",
      body:"Take a moment to update today's habits, water, mood and journal.",
      schedule:{on:{hour,minute},allowWhileIdle:true},
      extra:{type:"daily-entry-reminder"}
    }]});
    setCfg({dailyReminderEnabled:true,dailyReminderTime:time});
    toast("Daily reminder scheduled for " + time);
  }
  ACTIONS.saveDailyReminder = () => saveDailyReminder();

  const originalSettingsPage = PAGES.settings;
  PAGES.settings = function () {
    let html = originalSettingsPage();
    const c = cfg();
    const reminder = `<section class="card reminder-card"><h2>Daily app reminder</h2><p class="muted">Choose a time to get a notification to update your daily entries. Android will ask for notification permission.</p>
      <label class="check"><input id="fitReminderEnabled" type="checkbox" ${c.dailyReminderEnabled ? "checked" : ""}> Enable daily reminder</label>
      <label>Reminder time<input id="fitReminderTime" type="time" value="${esc(c.dailyReminderTime || "20:00")}"></label>
      <button class="btn" data-act="saveDailyReminder">Save reminder</button></section>`;
    return html.replace('<section class="card"><h2>Reminders</h2>', reminder + '<section class="card"><h2>Habit reminders</h2>');
  };

  const nativeUploadImage = async function (file) {
    if (file.size > 8 * 1024 * 1024) throw new Error("Choose an image under 8 MB.");
    if (!NATIVE_APP) return "/img/" + (await api("/api/image", {method:"POST",body:file})).id;
    const dataUrl = await new Promise((resolve,reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error("Could not read this picture."));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error("This image format is not supported."));
        img.onload = () => {
          const scale = Math.min(1, 1400 / Math.max(img.width,img.height));
          const canvas = document.createElement("canvas");
          canvas.width = Math.round(img.width * scale); canvas.height = Math.round(img.height * scale);
          canvas.getContext("2d").drawImage(img,0,0,canvas.width,canvas.height);
          resolve(canvas.toDataURL("image/jpeg",0.78));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
    return dataUrl;
  };
  window.uploadImage = nativeUploadImage;

  // Rehydrate the native reminder on app launch, so edits/restarts do not lose the schedule.
  document.addEventListener("DOMContentLoaded", () => {});
  const restoreReminder = async () => {
    const c = cfg(), plugin = (window.FitLocalNotifications || window.Capacitor?.Plugins?.LocalNotifications);
    if (!NATIVE_APP || !c.dailyReminderEnabled || !plugin) return;
    try {
      const [hour,minute] = (c.dailyReminderTime || "20:00").split(":").map(Number);
      await plugin.schedule({notifications:[{id:7101,title:"Fit.1 · Daily check-in",body:"Take a moment to update today's habits, water, mood and journal.",schedule:{on:{hour,minute},allowWhileIdle:true},extra:{type:"daily-entry-reminder"}}]});
    } catch (e) { console.warn("Could not restore daily reminder",e); }
  };
  setTimeout(restoreReminder, 1200);
  render();
})();