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


/* Reference-matched dashboard: preserves the existing data and feature routes. */
PAGES.today = function () {
  const d = today(), c = cfg(), hour = new Date().getHours();
  const greeting = hour < 5 ? "Good Night" : hour < 12 ? "Good Morning" : hour < 17 ? "Good Afternoon" : "Good Evening";
  const name = esc(c.name || "there");
  const hs = habits(), hdone = doneList(d).length;
  const goals = all("goals").filter(g => g.status !== "archived");
  const activeGoals = goals.filter(g => g.status === "active");
  const goalAverage = activeGoals.length ? Math.round(activeGoals.reduce((n,g)=>n+goalPct(g),0)/activeGoals.length) : 0;
  const water = waterTotal(d), target = c.waterTarget || 2000;
  const sleep = get("sleep", d), mood = get("checkins", d)?.mood;
  const tasks = all("todos").filter(t=>t.date===d).sort((a,b)=>(a.order||0)-(b.order||0));
  const pending = tasks.filter(t=>!t.done).length;
  const events = all("events").filter(e=>e.date>=d).sort((a,b)=>a.date.localeCompare(b.date));
  const moodName = mood ? MOODS[mood-1][1] : "Not logged";
  const moodEmoji = mood ? MOODS[mood-1][0] : "🙂";
  const pct = Math.round((Math.min(hdone,hs.length) + (water>=target?1:0) + (sleep?.hours>= (c.sleepGoal||8)?1:0) + (mood?1:0) + (tasks.length && pending===0?1:0)) / Math.max(hs.length?5:4,1) * 100);
  const dateText = fmt(d,{weekday:"short",month:"short",day:"numeric",year:"numeric"});
  const card = (href, icon, title, detail, value, color) => `<a class="ref-tile" href="#${href}"><span class="ref-tile-icon">${icon}</span><div><b>${title}</b><small>${detail}</small></div><strong style="--tile:${color}">${value}</strong><i>→</i></a>`;
  const miniProgress = (label, done, total) => `<div class="ref-check"><span class="ref-checkmark">${done?"✓":""}</span><span>${label}</span></div>`;
  const weekly = lastDays(7).map(k=>get("checkins",k)?.mood||0);
  const bars = weekly.map((v,i)=>`<i style="height:${Math.max(8,v*12)}px" title="${fmt(lastDays(7)[i])}: ${v?MOODS[v-1][1]:"No mood"}"></i>`).join("");
  const feature = (href, icon, title, subtitle, art) => `<a class="ref-feature ${art}" href="#${href}"><div class="ref-feature-copy"><b>${icon} ${title}</b><small>${subtitle}</small><span>Open ${title} →</span></div></a>`;
  return `<div class="ref-dashboard">
    <div class="ref-backdrop" aria-hidden="true">${scene()}</div>
    <header class="ref-welcome"><div><h1>${greeting}, ${name}!</h1><p>Keep going. You're doing amazing! 💜</p></div><div class="ref-date"><b>▦ &nbsp;${dateText}</b><small>Day ${Math.floor((parseDay(d)-new Date(d.slice(0,4)+"-01-01"))/86400000)+1} · ${pct}% daily progress ✨</small></div></header>
    <section class="ref-stats">
      <a href="#habits" class="ref-stat"><span>🌸</span><div><small>Habit Streak</small><b>${streakOf(anyDone)} Days</b><em>▲ ${hdone} completed today</em></div></a>
      <a href="#goals" class="ref-stat"><span>🎯</span><div><small>Goals Progress</small><b>${goalAverage}%</b><i><u style="width:${goalAverage}%"></u></i></div></a>
      <a href="#today" class="ref-stat"><span>💧</span><div><small>Water Intake</small><b>${(water/1000).toFixed(1)} L / ${(target/1000).toFixed(1)} L</b><i><u style="width:${Math.min(100,water/target*100)}%"></u></i></div></a>
      <a href="#sleep" class="ref-stat"><span>🛏️</span><div><small>Sleep</small><b>${sleep ? sleep.hours+" hrs" : "Not logged"}</b><em>☾ ${sleep ? (sleep.hours >= (c.sleepGoal||8) ? "Well rested" : "Rest a little more") : "Log your sleep"}</em></div></a>
      <a href="#journal" class="ref-stat"><span>🌞</span><div><small>Mood</small><b>${moodName}</b><em>${moodEmoji} Today's check-in</em></div></a>
    </section>
    <section class="ref-middle">
      <div class="ref-quote"><span>A better you...<br/>A brighter tomorrow...</span><i>♡</i></div>
      <section class="ref-progress"><h2>Today's Progress</h2><div class="ref-progress-body"><div class="ref-donut" style="--progress:${pct*3.6}deg"><div><span>🌺</span><b>${pct}%</b></div></div><div class="ref-checklist">
        ${miniProgress("Complete "+hs.length+" Habits",hdone>=hs.length)}
        ${miniProgress("Drink "+(target/1000).toFixed(0)+"L Water",water>=target)}
        ${miniProgress("Write in Journal",!!get("checkins",d)?.mind)}
        ${miniProgress("Record Mood",!!mood)}
        ${miniProgress("Get 7+ hrs Sleep",!!sleep && sleep.hours>=7)}
      </div></div></section>
    </section>
    <section class="ref-tiles">
      ${card("habits","🌱","Habits",hdone+" / "+hs.length+" done",Math.round(hdone/Math.max(hs.length,1)*100)+"%","#63dca2")}
      ${card("goals","🏆","Goals",activeGoals.length+" active",goals.filter(g=>g.status==="done").length+" reached","#c06cff")}
      ${card("todo","☑️","To-Do List",pending+" tasks pending",tasks.length?Math.round((tasks.length-pending)/tasks.length*100)+"%":"Start","#ffca55")}
      ${card("calendar","🗓️","Calendar",events.length?fmt(events[0].date,{month:"short",day:"numeric"})+" · "+events.length+" upcoming":"No events yet",events.length+" events","#65caff")}
      <section class="ref-mood"><div><b>Mood Overview</b><strong>${moodEmoji} ${moodName}</strong></div><div class="ref-bars">${bars}</div><small>Mon &nbsp; Tue &nbsp; Wed &nbsp; Thu &nbsp; Fri &nbsp; Sat &nbsp; Sun</small></section>
    </section>
    <section class="ref-features">
      ${feature("habits","🌿","Your Garden","Let your habits bloom...","garden")}
      ${feature("journal","📖","Journal","Reflect. Be grateful.","journal")}
      ${feature("vision","🖼️","Vision Board","Your dreams, your vision.","vision")}
      ${feature("library","📚","Reading Room","Read. Learn. Grow.","reading")}
    </section>
    <footer class="ref-player"><span class="ref-note">♫</span><div><b>Dreams · Ambient Mix</b><small>Make space for calm</small></div><span class="ref-controls">◀　<span>Ⅱ</span>　▶</span><div class="ref-track"><i></i></div><em>✧ &nbsp; Small steps every day lead to big changes. ♡</em></footer>
  </div>`;
};
render();
