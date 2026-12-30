const NAV = [["today", "🏠", "Today"], ["habits", "✅", "Habits"], ["calendar", "📅", "Calendar"], ["goals", "🎯", "Goals"], ["journal", "📝", "Journal"], ["sleep", "🌙", "Sleep"], ["balance", "⚖️", "Life balance"], ["library", "📚", "Library"], ["money", "👛", "Money"], ["vision", "🖼️", "Vision board"], ["notes", "🗒️", "Notes"], ["reset", "🔄", "Sunday reset"], ["progress", "📈", "Progress"], ["settings", "⚙️", "Settings"]];
const page = () => PAGES[location.hash.slice(1)] ? location.hash.slice(1) : "today";
let lastPage = null;

function render() {
  const p = page(), c = cfg(), changed = p !== lastPage, y = scrollY;
  const active = document.activeElement, focusKey = active?.dataset?.input || (active?.dataset?.act ? `[data-act="${active.dataset.act}"]` + ["id", "d", "v", "ml"].filter(k => active.dataset[k]).map(k => `[data-${k}="${active.dataset[k]}"]`).join("") : null);
  if (p !== "today") stopBreath();
  document.body.dataset.theme = c.theme;
  document.body.classList.toggle("still", reduced());
  document.body.classList.toggle("narrow", !c.nav);
  if (changed) Object.keys(lastValue).forEach(k => delete lastValue[k]);
  $("#nav").innerHTML = `<div class="brand"><span>🌷</span><b>${APP_NAME.split(":")[0]}</b><button data-act="collapse" aria-label="Collapse menu">${c.nav ? "«" : "»"}</button></div>
  <button class="quick" data-act="quick" title="Quick add (Ctrl+K)"><span>＋</span><b>Quick add</b></button>
  ${NAV.map(([id, icon, label]) => `<a href="#${id}" class="${id === p ? "on" : ""}" title="${label}" ${id === p ? 'aria-current="page"' : ""}><span>${icon}</span><b>${label}</b></a>`).join("")}`;
  const main = $("#main");
  main.innerHTML = `<div class="page ${changed ? "enter" : ""}">${PAGES[p]()}</div>`;
  requestAnimationFrame(() => requestAnimationFrame(() => $$("[data-to]", main).forEach(el => el.style.setProperty(el.dataset.prop, el.dataset.to))));
  if (p === "settings") showBackups();
  if (changed) { scrollTo(0, 0); document.title = `${NAV.find(n => n[0] === p)[2]} · ${APP_NAME}`; }
  else {
    scrollTo(0, y);
    if (focusKey) { const el = focusKey.startsWith("[") ? $(focusKey) : $(`[data-input="${focusKey}"]`); el?.focus({preventScroll: true}); if (el?.type === "search") el.setSelectionRange(99, 99); }
  }
  lastPage = p;
}

/* ---------- editors ---------- */
const nextOrder = c => Math.max(0, ...all(c).map(x => x.order || 0)) + 1;
function editHabit(id) {
  const h = id ? get("habits", id) : {icon: "✨", color: "blue", type: "check", target: 1, unit: ""};
  openForm(id ? "Edit habit" : "Plant a new habit", [
    {name: "name", label: "Name", value: h.name, required: true},
    {name: "icon", label: "Icon", type: "select", options: [...new Set([h.icon, ...ICONS])], value: h.icon},
    {name: "color", label: "Colour", type: "select", options: Object.keys(COLORS), value: h.color},
    {name: "type", label: "Type", type: "select", options: [["check", "Done or not done"], ["count", "Count towards a target"], ["timer", "Timed (minutes)"]], value: h.type},
    {name: "target", label: "Daily target (for counts and minutes)", type: "number", value: h.target},
    {name: "unit", label: "Unit (pages, steps, min…)", value: h.unit},
    {name: "note", label: "Short description", value: h.note},
    {name: "reminder", label: "Reminder time (optional)", type: "time", value: h.reminder}],
    v => { if (!v.name.trim()) { toast("Give the habit a name.", true); return false; }
      if (v.type === "check" && !h.link) v.target = 1; else if (v.target <= 0) { toast("Target must be above 0.", true); return false; }
      put("habits", id || uid(), {...h, ...v, order: h.order ?? nextOrder("habits")}); },
    id && (() => commit([{op: "del", c: "habits", id}, ...all("logs").filter(l => l.habit === id).map(l => ({op: "del", c: "logs", id: l.id}))])));
}
function setHabit(h, d, v) { put("logs", h.id + "|" + d, {habit: h.id, date: d, value: v, at: d === today() ? new Date().toISOString() : ""}); }
function simple(c, title, fields, defaults, id, extra = {}) {
  const cur = id ? get(c, id) : defaults;
  openForm(title, fields.map(f => ({...f, value: cur[f.name] ?? f.value})),
    v => { put(c, id || uid(), {...cur, ...v, ...extra, order: cur.order ?? nextOrder(c)}); toast("Saved"); }, id && (() => del(c, id)));
}
const editBook = id => simple("books", "Book", [{name: "title", label: "Title", required: true}, {name: "author", label: "Author"}, {name: "status", label: "Status", type: "select", options: [["reading", "Reading"], ["want", "Want to read"], ["done", "Finished"]]}, {name: "finished", label: "Finished on", type: "date"}], {status: "reading"}, id);
const editNote = id => simple("notes", "Note", [{name: "title", label: "Title"}, {name: "body", label: "Note", type: "textarea", rows: 8}], {}, id, {updated: new Date().toISOString()});
const editMoney = id => simple("money", "Money entry", [{name: "amount", label: "Amount", type: "number", required: true}, {name: "kind", label: "Type", type: "select", options: [["out", "Spent"], ["in", "Received"]]}, {name: "cat", label: "Category", type: "select", options: ["Food", "Travel", "Study", "Bills", "Shopping", "Salary", "Other"]}, {name: "note", label: "Note"}, {name: "date", label: "Date", type: "date", required: true}], {kind: "out", date: today()}, id);
const editEvent = (id, d) => simple("events", "Calendar event", [{name: "title", label: "What is it?", required: true}, {name: "date", label: "Date", type: "date", required: true}], {date: d || today()}, id);
function editGoal(id) {
  const g = id ? get("goals", id) : {cat: "Growth", status: "active", year: cfg().year || new Date(Date.now() + 100 * 86400000).getFullYear(), milestones: []};
  openForm(id ? "Edit goal" : "New goal", [
    {name: "title", label: "Title", value: g.title, required: true},
    {name: "desc", label: "Description", type: "textarea", rows: 2, value: g.desc},
    {name: "cat", label: "Category", type: "select", options: ["Health & Body", "Mind", "Work & Study", "Money", "Growth", "Home"], value: g.cat},
    {name: "year", label: "Year", type: "number", value: g.year},
    {name: "date", label: "Target date", type: "date", value: g.date},
    {name: "current", label: "Progress so far (if it is a number)", type: "number", value: g.current},
    {name: "target", label: "Target number", type: "number", value: g.target},
    {name: "unit", label: "Unit (books, hours…)", value: g.unit},
    {name: "steps", label: "Milestones, one per line (these set the progress)", type: "textarea", value: (g.milestones || []).map(m => m.t).join("\n")}],
    v => { const milestones = v.steps.split("\n").map(t => t.trim()).filter(Boolean).map(t => ({t, done: g.milestones?.find(m => m.t === t)?.done || ""})); delete v.steps;
      put("goals", id || uid(), {...g, ...v, milestones, example: false, order: g.order ?? nextOrder("goals")}); },
    id && (() => del("goals", id)));
}
function editVision(id, kind) {
  const v = id ? get("vision", id) : {kind, size: "medium"};
  const isImage = v.kind === "image";
  openForm(isImage ? "Picture card" : "Words card", [
    ...(isImage ? [{name: "file", label: "Picture from your computer", type: "file", accept: "image/png,image/jpeg,image/gif,image/webp"}, {name: "url", label: "…or an image web address (needs internet to show)", type: "url", value: v.src?.startsWith("http") ? v.src : ""}] : []),
    {name: "caption", label: isImage ? "Caption" : "Affirmation or quote", value: v.caption, required: !isImage},
    {name: "theme", label: "Theme (e.g. Travel, Career)", value: v.theme},
    {name: "size", label: "Size", type: "select", options: ["small", "medium", "wide", "tall"], value: v.size}],
    async f => {
      let src = v.src || "";
      if (isImage) {
        if (f.file?.size) src = await uploadImage(f.file);
        else if (f.url) { if (!/^https?:\/\//i.test(f.url)) throw new Error("Use a web address starting with http."); src = f.url; }
        if (!src) throw new Error("Choose a picture or paste an address.");
      }
      put("vision", id || uid(), {kind: v.kind, src, caption: f.caption, theme: f.theme, size: f.size, order: v.order ?? nextOrder("vision")});
    }, id && (() => del("vision", id)));
}
function sleepForm(d) {
  const r = get("sleep", d) || {};
  openForm("Sleep for the night ending " + fmt(d), [
    {name: "bed", label: "Bedtime", type: "time", value: r.bed || "23:00", required: true},
    {name: "wake", label: "Wake-up time", type: "time", value: r.wake || "07:00", required: true},
    {name: "quality", label: "Quality", type: "select", options: [["0", "Not rated"], ["1", "★"], ["2", "★★"], ["3", "★★★"], ["4", "★★★★"], ["5", "★★★★★"]], value: r.quality || 0}],
    v => {
      const mins = t => +t.slice(0, 2) * 60 + +t.slice(3, 5);
      const hours = +(((mins(v.wake) - mins(v.bed) + 1440) % 1440) / 60).toFixed(2);
      if (!hours) { toast("Bedtime and wake-up time cannot be the same.", true); return false; }
      if (hours > 16 && !confirm(`That is ${hours} hours. Save it anyway?`)) return false;
      put("sleep", d, {bed: v.bed, wake: v.wake, hours, quality: +v.quality}); toast(`Saved ${hours} hours`);
    }, S.sleep?.[d] && (() => del("sleep", d)));
}
const checkin = patch => put("checkins", today(), {...(get("checkins", today()) || {}), ...patch});
function move(c, id, to) {
  const ids = sorted(c).map(x => x.id), from = ids.indexOf(id);
  to = clamp(to, 0, ids.length - 1);
  ids.splice(to, 0, ids.splice(from, 1)[0]);
  commit(ids.map((k, i) => ({op: "put", c, id: k, data: {...get(c, k), order: i + 1}})));
}
function celebrate(message) { toast(message); sparkle(innerWidth / 2, innerHeight / 2); }

/* ---------- actions ---------- */
const ACTIONS = {
  habit(el, e) {
    const h = {id: el.dataset.id, ...get("habits", el.dataset.id)}, d = el.dataset.d;
    if (h.link === "water") return d === today() ? ACTIONS.pour({dataset: {ml: cfg().glass}}) : toast("Water can only be logged for today.");
    if (h.link === "sleep") return sleepForm(d);
    if (h.link === "journal") { view.journalDate = d; location.hash = "journal"; return; }
    const was = done(h, d), step = h.type === "count" ? Math.max(1, Math.round(h.target / 8)) : h.target;
    const v = was ? 0 : Math.min(h.target, value(h, d) + step);
    setHabit(h, d, v);
    if (v >= h.target) { sparkle(e.clientX, e.clientY); toast(`+20 XP · ${h.name}`); }
  },
  timer(el) {
    const id = el.dataset.id;
    if (timer.id) {
      const h = {id: timer.id, ...get("habits", timer.id)}, mins = (Date.now() - timer.start) / 60000;
      const stopping = timer.id; timer = {id: null, start: 0}; saveTimer();
      if (h.name && mins >= .1) { setHabit(h, today(), +(value(h, today()) + mins).toFixed(1)); toast(`Added ${mins.toFixed(1)} min to ${h.name}`); } else render();
      if (stopping === id) return;
    }
    timer = {id, start: Date.now()}; saveTimer(); toast("Timer started. Press ■ to stop and save."); render();
  },
  addHabit: () => editHabit(), editHabit: el => editHabit(el.dataset.id),
  pour(el) { poured = Date.now(); put("water", uid(), {date: today(), ml: +el.dataset.ml, at: new Date().toISOString()}); setTimeout(render, 1450); },
  undoWater() { const last = waterEntries(today()).at(-1); if (last) del("water", last.id); },
  resetWater() {
    const entries = waterEntries(today());
    if (!entries.length) return;
    if (!confirm("Reset today's water total? This removes only today's water entries.")) return;
    commit(entries.map(w => ({op: "del", c: "water", id: w.id})));
    toast("Today's water total reset");
  },
  customWater: () => openForm("Add water", [{name: "ml", label: "Amount in ml", type: "number", value: 300, required: true}],
    v => { if (v.ml <= 0 || v.ml > 3000) { toast("Enter between 1 and 3000 ml.", true); return false; } ACTIONS.pour({dataset: {ml: v.ml}}); }),
  waterLog() {
    const list = waterEntries(today());
    openForm(`Today's water: ${waterTotal(today())} ml`, [{name: "remove", label: "Remove an entry", type: "select", options: [["", "Keep all"], ...list.map(w => [w.id, `${new Date(w.at).toLocaleTimeString([], {hour: "2-digit", minute: "2-digit"})} · ${w.ml} ml`]), ...(list.length ? [["all", "Reset today (remove all)"]] : [])]}],
      v => { if (v.remove === "all") commit(list.map(w => ({op: "del", c: "water", id: w.id}))); else if (v.remove) del("water", v.remove); });
  },
  mood(el) { checkin({mood: +el.dataset.v}); toast("Check-in saved"); },
  scene: el => setCfg({scene: el.dataset.v}),
  intention: () => openForm("Today's intention", [{name: "text", label: "What matters today?", value: get("checkins", today())?.intention || get("intentions", today())?.text}],
    v => { if (get("checkins", today())) checkin({intention: v.text}); put("intentions", today(), {text: v.text}); }),
  sleepForm: el => sleepForm(el.dataset.d),
  balanceForm() {
    const k = get("balance", today()) || {body: 50, mind: 50, life: 50};
    openForm("How balanced is today? (0–100)", ["body", "mind", "life"].flatMap(a => [{name: a, label: a[0].toUpperCase() + a.slice(1), type: "range", value: k[a]}, {name: a + "Note", label: "Note", value: k[a + "Note"]}]),
      v => { for (const a of ["body", "mind", "life"]) v[a] = +v[a]; put("balance", today(), v); toast("Saved"); });
    $$('#modal input[type="range"]').forEach(r => { const out = document.createElement("output"); out.value = r.value + "%"; r.before(out); r.oninput = () => { out.value = r.value + "%"; }; });
  },
  breathe() {
    if (breath.on) { breath.paused = !breath.paused; return; }
    Object.assign(breath, {on: true, paused: false, elapsed: 0, last: performance.now(), stage: ""});
    requestAnimationFrame(breatheFrame);
  },
  stopBreath, minutes(el) { stopBreath(); setCfg({minutes: +el.dataset.v}); },
  sound: () => setCfg({sound: !cfg().sound}),
  pattern: () => openForm("Breathing pattern (seconds)", ["Breathe in", "Hold", "Breathe out", "Hold after"].map((l, i) => ({name: "p" + i, label: l, type: "number", value: cfg().pattern[i], step: 1})),
    v => { const p = [v.p0, v.p1, v.p2, v.p3]; if (p[0] < 1 || p[2] < 1 || p.some(x => x < 0 || x > 20)) { toast("In and out need 1–20 seconds.", true); return false; } stopBreath(); setCfg({pattern: p}); }),
  day(el) {
    const d = el.dataset.d; if (d > today()) return;
    const list = doneList(d).filter(h => !el.dataset.f || h.id === el.dataset.f);
    openForm(fmt(d, {weekday: "long", day: "numeric", month: "long", year: "numeric"}), [{name: "x", label: list.length ? "Done that day" : "No habits recorded", type: "textarea", value: list.map(h => "✓ " + h.name).join("\n")}], () => {});
    $("#modal textarea").readOnly = true;
  },
  addBook: () => editBook(), editBook: el => editBook(el.dataset.id), editNote: el => editNote(el.dataset.id), editMoney: el => editMoney(el.dataset.id),
  editEvent: el => editEvent(el.dataset.id, el.dataset.d), editGoal: el => editGoal(el.dataset.id), editVision: el => editVision(el.dataset.id, el.dataset.v),
  goalStatus(el) { const g = get("goals", el.dataset.id), s = el.dataset.v; put("goals", el.dataset.id, {...g, status: s, completedOn: s === "done" ? today() : s === "active" ? "" : g.completedOn}); if (s === "done") celebrate("Goal achieved! +100 XP"); },
  goalsTab(el) { view.goalsTab = el.dataset.v; render(); },
  year: el => setCfg({year: +el.dataset.v}), theme(el) { view.theme = el.dataset.v; render(); },
  month(el) { view.month = el.dataset.v; render(); }, jdate(el) { view.journalDate = el.dataset.d; render(); },
  move(el) { const ids = sorted(el.dataset.c).map(x => x.id); move(el.dataset.c, el.dataset.id, ids.indexOf(el.dataset.id) + +el.dataset.v); },
  remove(el) { if (confirm("Delete this entry?")) del(el.dataset.c, el.dataset.id); },
  collapse: () => setCfg({nav: !cfg().nav}),
  quick() {
    openForm("Quick add", [{name: "what", label: "What would you like to add?", type: "select", options: ["Glass of water", "Habit", "Goal", "Note", "Event", "Book", "Money entry", "Journal entry"]}],
      v => { setTimeout(() => ({"Glass of water": () => ACTIONS.pour({dataset: {ml: cfg().glass}}), Habit: () => editHabit(), Goal: () => editGoal(), Note: () => editNote(), Event: () => editEvent(), Book: () => editBook(), "Money entry": () => editMoney(), "Journal entry": () => { view.journalDate = today(); location.hash = "journal"; }})[v.what]()); });
  },
  async notify() { if (!("Notification" in window)) return toast("This browser has no notifications.", true); toast("Notifications: " + await Notification.requestPermission()); },
  async backupNow() {
    try {
      await queue;
      const json = JSON.stringify(S, null, 2);
      if (NATIVE_APP) {
        const native = window.FitNativeData;
        if (!native?.exportBackup) throw new Error("Backup service is not available. Please update the app and try again.");
        await native.exportBackup(json);
        toast("Backup ready. Choose where to save or share it.");
      } else {
        const blob = new Blob([json], {type: "application/json"});
        const url = URL.createObjectURL(blob), a = document.createElement("a");
        a.href = url; a.download = "fit1-backup.json"; a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1500);
        toast("Backup exported");
      }
    } catch (e) { toast(e.message || "Could not export backup.", true); }
  },
  async restore(el) {
    if (NATIVE_APP) { toast("Use Settings → Import to restore a Fit.1 backup."); return; }
    if (!confirm(`Restore "${el.dataset.v}"? Your current data is copied first.`)) return;
    try { await queue; await api("/api/restore", {method: "POST", body: JSON.stringify({name: el.dataset.v})}); await load(); render(); toast("Restored"); } catch (e) { toast(e.message, true); }
  },
  clear: () => openForm("Erase everything", [{name: "confirm", label: "Type DELETE to erase all your data. A safety copy is kept in backups.", required: true}],
    async v => {
      await queue;
      if (NATIVE_APP) { if (v.confirm !== "DELETE") { toast("Type DELETE to confirm.", true); return false; } S = {}; localStorage.removeItem(LOCAL_KEY); }
      else { await api("/api/clear", {method: "POST", body: JSON.stringify(v)}); await load(); }
      render(); toast("Erased"); setTimeout(onboard, 100);
    }),
};
const CHANGES = {
  energy: el => { checkin({energy: +el.value}); toast("Energy saved"); },
  logDate: el => { logDate = el.value || null; render(); }, sleepDate: el => { view.sleepDate = el.value || null; render(); },
  heat: el => { view.heat = el.value; render(); },
  milestone(el) {
    const g = get("goals", el.dataset.id), m = g.milestones.map((x, i) => i === +el.dataset.i ? {...x, done: el.checked ? today() : ""} : x);
    put("goals", el.dataset.id, {...g, milestones: m});
    if (el.checked) celebrate("Milestone reached! +50 XP");
  },
  async import(el) {
    const file = el.files[0];
    if (!file || !confirm("Importing replaces your current data (a safety copy is made first). Continue?")) return;
    try {
      await queue;
      if (NATIVE_APP) {
        const imported = JSON.parse(await file.text());
        if (!imported || typeof imported !== "object" || Array.isArray(imported)) throw new Error("Invalid Fit.1 backup file.");
        S = imported; localStorage.setItem(LOCAL_KEY, JSON.stringify(S));
      } else { await api("/api/import", {method: "POST", body: await file.text()}); await load(); }
      render(); toast("Imported");
    } catch (e) { toast(e.message, true); }
  },
};
const FORMS = {
  journal(form) {
    const d = view.journalDate, f = new FormData(form), k = {...(get("checkins", d) || {})};
    if (f.get("mood")) k.mood = +f.get("mood");
    for (const n of ["energy", "stress", "focus"]) if (form.elements[n].dataset.touch) k[n] = +f.get(n);
    k.gratitude = [0, 1, 2].map(i => f.get("g" + i).trim());
    k.intention = f.get("intention").trim(); k.mind = f.get("mind").trim();
    if (!k.mood && !k.mind && !k.intention && !k.gratitude.some(Boolean) && k.energy == null && k.stress == null && k.focus == null) return toast("Fill in anything you like, then save.", true);
    put("checkins", d, k); celebrate("Entry saved");
  },
  reset(form) { const f = new FormData(form); put("reviews", form.dataset.week, {checks: [0, 1, 2, 3, 4, 5].map(i => !!f.get("c" + i)), wins: f.get("wins"), letgo: f.get("letgo"), next: f.get("next")}); toast("Reset saved"); },
  settings(form) {
    const v = Object.fromEntries(new FormData(form));
    for (const k of ["waterTarget", "glass", "sleepGoal", "dayStart", "bookGoal"]) v[k] = +v[k];
    v.motion = !!v.motion; v.dayStart = clamp(v.dayStart, 0, 6);
    setCfg(v); toast("Settings saved");
  },
};

document.addEventListener("click", e => {
  const el = e.target.closest("[data-act]");
  if (el && !el.disabled && !el.closest("#modal")) ACTIONS[el.dataset.act]?.(el, e);
  if (e.target.closest("#menu")) document.body.classList.toggle("open");
  else if (e.target.closest("#nav a") || !e.target.closest("#nav")) document.body.classList.remove("open");
});
document.addEventListener("change", e => { const k = e.target.dataset.change; if (k) CHANGES[k](e.target); });
document.addEventListener("input", e => {
  const el = e.target;
  if (el.dataset.input) { view[el.dataset.input] = el.value; render(); }
  if (el.type === "range" && el.closest("label")) { el.dataset.touch = "1"; const out = el.closest("label").querySelector("output"); if (out) out.value = el.value; }
});
document.addEventListener("submit", e => { const k = e.target.dataset.form; if (k) { e.preventDefault(); FORMS[k](e.target); } });
document.addEventListener("keydown", e => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); if (!$("#modal").open) ACTIONS.quick(); }
  const arc = e.target.closest?.("[data-sleep]");
  if (arc && e.key.startsWith("Arrow")) {
    e.preventDefault();
    const d = arc.dataset.sleep, h = clamp((get("sleep", d)?.hours ?? cfg().sleepGoal) + (/Right|Up/.test(e.key) ? .5 : -.5), 0, 12);
    put("sleep", d, {...(get("sleep", d) || {}), hours: h, bed: "", wake: ""});
    $("[data-sleep]").focus({preventScroll: true});
  }
});
/* Drag the moon */
document.addEventListener("pointerdown", e => {
  const arc = e.target.closest?.("[data-sleep]");
  if (!arc) return;
  e.preventDefault();
  let hours = null;
  const at = ev => {
    const r = arc.getBoundingClientRect(), x = (ev.clientX - r.left) / r.width * 300 - 150, y = 150 - (ev.clientY - r.top) / r.height * 170;
    const angle = Math.atan2(Math.max(y, 0), x);
    hours = Math.round((1 - angle / Math.PI) * 24) / 2;
    const [a, b] = moonPos(hours);
    $(".moon", arc).style.cssText = `transition:none;transform:translate(${a}px,${b}px)`;
    $(".arcfill", arc).style.cssText = `transition:none;stroke-dashoffset:${Math.PI * 115 * (1 - hours / 12)}px`;
    $(".big", arc).firstChild.textContent = hours;
  };
  const up = () => {
    removeEventListener("pointermove", at); removeEventListener("pointerup", up);
    const d = arc.dataset.sleep;
    put("sleep", d, {...(get("sleep", d) || {}), hours, bed: "", wake: ""});
  };
  at(e);
  addEventListener("pointermove", at); addEventListener("pointerup", up);
});
/* Drag to reorder */
let dragged = null;
document.addEventListener("dragstart", e => { dragged = e.target.closest("[data-drag]"); });
document.addEventListener("dragover", e => { if (e.target.closest("[data-drag]")) e.preventDefault(); });
document.addEventListener("drop", e => {
  const t = e.target.closest("[data-drag]");
  if (t && dragged && t !== dragged && t.dataset.drag === dragged.dataset.drag) { e.preventDefault(); move(t.dataset.drag, dragged.dataset.id, sorted(t.dataset.drag).findIndex(x => x.id === t.dataset.id)); }
  dragged = null;
});
/* Gentle parallax in the garden */
document.addEventListener("pointermove", e => {
  if (reduced() || !e.target.closest?.(".hero")) return;
  const x = e.clientX / innerWidth - .5;
  $$(".par").forEach(g => { g.style.transform = `translateX(${-x * g.dataset.depth}px)`; });
});
document.addEventListener("visibilitychange", () => { if (document.hidden && breath.on) breath.paused = true; });
addEventListener("hashchange", render);

let shownDay, reminded = new Set();
setInterval(() => {
  const now = new Date(), hm = now.toTimeString().slice(0, 5), d = today();
  for (const h of habits()) if (h.reminder === hm && !done(h, d) && !reminded.has(h.id + d + hm)) {
    reminded.add(h.id + d + hm); toast("⏰ " + h.name);
    if (window.Notification?.permission === "granted") new Notification(APP_NAME, {body: "Time for: " + h.name});
  }
  if (shownDay !== d && !$("#modal").open) { shownDay = d; logDate = null; view.journalDate = null; render(); }
}, 20000);

/* ---------- first run ---------- */
const STARTERS = [["Drink water", "💧", "blue", "count", 8, "glasses", "water"], ["Gym / workout", "🏋️", "coral", "timer", 45, "min"], ["Sleep on time", "🌙", "violet", "count", 8, "hours", "sleep"], ["Meditate", "🧘", "sage", "timer", 10, "min"], ["Read", "📖", "amber", "count", 20, "pages"], ["Study / learn", "💻", "slate", "timer", 60, "min"], ["Wake up early", "⏰", "tan", "check", 1, ""], ["Journal", "📝", "rose", "check", 1, "", "journal"], ["Take a walk", "🚶", "sage", "check", 1, ""], ["Less screen time", "📵", "slate", "check", 1, ""]];
function onboard() {
  if (S.settings?.main) return;
  openForm("Welcome to your life garden 🌷", [
    {name: "name", label: "What should I call you?", value: "Kunal", required: true},
    {name: "starters", label: "Starter habits", type: "select", options: [["yes", "Plant 10 starter habits (edit or delete any)"], ["no", "Start with an empty garden"]]},
    {name: "examples", label: "Example goals", type: "select", options: [["yes", "Add 3 goals marked 'Example'"], ["no", "No examples"]]}],
    v => {
      const ops = [{op: "put", c: "settings", id: "main", data: {...DEFAULTS, name: v.name}}];
      if (v.starters === "yes") STARTERS.forEach(([name, icon, color, type, target, unit, link], i) => ops.push({op: "put", c: "habits", id: "h" + i + uid(), data: {name, icon, color, type, target, unit, link: link || "", order: i + 1}}));
      if (v.examples === "yes") [["Run a 5K", "Health & Body", ["Walk 20 minutes", "Jog 2 km", "Run 5 km"]], ["Finish a data analytics course", "Work & Study", ["Python basics", "Pandas", "A small project"]], ["Read 12 books", "Growth", []]].forEach(([title, cat, steps], i) =>
        ops.push({op: "put", c: "goals", id: uid() + i, data: {title, cat, status: "active", year: new Date(Date.now() + 100 * 86400000).getFullYear(), example: true, milestones: steps.map(t => ({t, done: ""})), target: steps.length ? 0 : 12, current: 0, unit: steps.length ? "" : "books", order: i + 1}}));
      commit(ops);
    });
}

(async () => {
  try { await load(); shownDay = today(); render(); onboard(); }
  catch { $("#main").innerHTML = '<div class="card"><h2>Cannot reach your garden</h2><p>Start it with <code>python server.py</code> and open <code>http://localhost:8600</code>. Opening index.html directly will not work.</p></div>'; }
})();
