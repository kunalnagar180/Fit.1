const head = (kicker, title, sub, extra = "") => `<div class="page-head"><div><small>${kicker}</small><h1>${title}</h1><p class="muted">${sub}</p></div><div class="row">${extra}</div></div>`;
const empty = t => `<p class="muted empty">${t}</p>`;
const view = {journalDate: null, search: "", heat: "", theme: "", sleepDate: null, month: null, goalsTab: "year", noteSearch: ""};

function chart(title, points, unit, color, bars) {
  const vals = points.map(p => p[1]).filter(v => v != null);
  if (!vals.some(v => v)) return `<section class="card"><h2>${title}</h2>${empty("Nothing logged yet. This fills in as you use the app.")}</section>`;
  const max = Math.max(...vals) || 1, w = 320 / points.length;
  const body = bars ? points.map(([d, v], i) => `<rect class="grow-bar" x="${i * w + 1}" y="${100 - (v || 0) / max * 90}" width="${Math.max(w - 2, 1)}" height="${(v || 0) / max * 90}" rx="2" fill="${color}"><title>${d}: ${v ?? "none"} ${unit}</title></rect>`).join("")
    : `<polyline points="${points.map(([, v], i) => v == null ? "" : `${i * w + w / 2},${100 - v / max * 90}`).join(" ")}" fill="none" stroke="${color}" stroke-width="2.500"/>` + points.map(([d, v], i) => v == null ? "" : `<circle cx="${i * w + w / 2}" cy="${100 - v / max * 90}" r="3" fill="${color}"><title>${d}: ${v} ${unit}</title></circle>`).join("");
  return `<section class="card"><header><h2>${title}</h2><small class="muted">peak ${+max.toFixed(1)} ${unit}</small></header><svg viewBox="0 0 320 102" class="chart" role="img" aria-label="${title}. Latest ${vals.at(-1)} ${unit}">${body}</svg><div class="row between"><small>${points[0][0]}</small><small>${points.at(-1)[0]}</small></div></section>`;
}
const series = (n, f) => lastDays(n).map(d => [fmt(d, {day: "numeric", month: "short"}), f(d)]);

function moodCalendar() {
  const d = view.journalDate, first = d.slice(0, 8) + "01", pad = (parseDay(first).getDay() + 6) % 7;
  let cells = "<span></span>".repeat(pad);
  for (let k = first; k.slice(0, 7) === d.slice(0, 7); k = shift(k, 1)) {
    const m = get("checkins", k)?.mood;
    cells += `<button class="${k === d ? "on" : ""}" data-act="jdate" data-d="${k}" ${k > today() ? "disabled" : ""} aria-label="${fmt(k)}">${m ? MOODS[m - 1][0] : +k.slice(8)}</button>`;
  }
  return `<section class="card"><h2>${fmt(first, {month: "long", year: "numeric"})}</h2><div class="cal mini-cal">${["M", "T", "W", "T", "F", "S", "S"].map(x => `<small>${x}</small>`).join("")}${cells}</div></section>`;
}

const PAGES = {
today() {
  const d = today(), h = new Date().getHours(), c = cfg();
  const tasks = all("todos").filter(t => t.date === d).sort((a,b) => (a.order || 0) - (b.order || 0));
  const taskDone = tasks.filter(t => t.done).length;
  const todoPanel = `<section class="card dashboard-todo"><header><div><small>DAILY FOCUS</small><h2>Today's To-Do</h2></div><a class="mini" href="#todo">View all →</a></header>
    <div class="row between"><span class="muted">${taskDone} of ${tasks.length} completed</span><b>${tasks.length ? Math.round(taskDone/tasks.length*100) : 0}%</b></div>
    <div class="bar"><i style="width:${tasks.length ? taskDone/tasks.length*100 : 0}%"></i></div>
    ${tasks.slice(0,4).map(t => `<div class="todo-item ${t.done ? "completed" : ""}"><button class="todo-tick" data-act="toggleTodo" data-id="${t.id}" aria-pressed="${!!t.done}">${t.done ? "✓" : ""}</button><span class="grow">${esc(t.title)}</span></div>`).join("") || empty("Add a few meaningful targets for today.")}
    <button class="btn ghost" data-act="addTodo">＋ Add a daily target</button></section>`;
  const greet = h < 5 ? "Good night" : h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
  return `<section class="hero">${scene()}<div class="hero-text"><h1>${greet}, ${esc(c.name || "friend")}</h1><p>${fmt(d)}. ${doneList(d).length} of ${habits().length} in bloom.</p>
  <button class="intention" data-act="intention">${esc(get("checkins", d)?.intention || get("intentions", d)?.text || "Set today's intention ✎")}</button></div>
  <div class="hero-tools"><span class="pill">🔥 ${plural(streakOf(anyDone), "day")}</span><span class="pill">✦ ${xpOn(d)} XP today</span>
  <span class="pill modes">${[["auto", "A"], ["dawn", "🌅"], ["day", "☀️"], ["dusk", "🌇"], ["night", "🌙"]].map(([v, l]) => `<button class="${c.scene === v ? "on" : ""}" data-act="scene" data-v="${v}" aria-label="${v} scene">${l}</button>`).join("")}</span></div></section>
  <div class="dash top-row">${habitsPanel()}<div class="stack">${waterCard()}${feelCard()}</div></div>
  ${dayStrip()}
  <div class="dash two-one">${todoPanel}<div class="stack">${shelf()}${nextEvent()}</div></div>
  <div class="dash three">${sleepCard()}${balanceCard()}${goalsPreview()}</div>
  <div class="dash three">${forestCard()}${breatheCard()}<section class="card consistency"><header><h2>Consistency</h2><a class="muted" href="#progress">Last 20 weeks</a></header>${heatmap(20)}</section></div>
  <div class="dash three">${goalsPreview()}${visionPreview()}${nextEvent()}</div>`;
},
habits() {
  const d = logDate && logDate <= today() ? logDate : today(), list = habits();
  return head("Habits", "Small things, often", "Pick any past day to fill in what you missed.",
    `<input type="date" value="${d}" max="${today()}" data-change="logDate" aria-label="Day to log"><button class="btn" data-act="addHabit">+ Add habit</button>`) +
  `<section class="card"><h2>${fmt(d)}</h2><div class="habit-grid">${list.map(h => habitCard(h, d)).join("") || empty("No habits yet.")}</div></section>
  <section class="card"><h2>Manage and history</h2>${list.map((h, i) => `<div class="line manage" draggable="true" data-drag="habits" data-id="${h.id}"><span class="badge">${esc(h.icon)}</span><div class="grow"><b>${esc(h.name)}</b>
  <small>🔥 ${streakOf(x => done(h, x))} now · best ${bestOf(x => done(h, x))}${h.reminder ? " · ⏰ " + h.reminder : ""}</small></div>
  <div class="dots">${lastDays(14).map(k => `<i class="${done(h, k) ? "on" : ""}" title="${fmt(k)}"></i>`).join("")}</div>
  <button class="mini" data-act="move" data-c="habits" data-id="${h.id}" data-v="-1" aria-label="Move up" ${i ? "" : "disabled"}>↑</button><button class="mini" data-act="move" data-c="habits" data-id="${h.id}" data-v="1" aria-label="Move down" ${i < list.length - 1 ? "" : "disabled"}>↓</button><button class="mini" data-act="editHabit" data-id="${h.id}">Edit</button></div>`).join("")}</section>`;
},
journal() {
  view.journalDate ??= today();
  const d = view.journalDate, k = get("checkins", d) || {}, q = view.search.toLowerCase();
  const entries = all("checkins").sort((a, b) => b.id.localeCompare(a.id)).filter(e => !q || [e.mind, e.intention, ...(e.gratitude || [])].join(" ").toLowerCase().includes(q));
  const scale = (name, label) => `<label>${label} <output>${k[name] ?? "not set"}</output><input type="range" min="0" max="10" name="${name}" value="${k[name] ?? 5}" data-touch="${k[name] == null ? "" : "1"}"></label>`;
  return head("Journal", "How are you, really?", `${Object.keys(S.checkins || {}).length} entries so far. Two minutes a day is plenty.`) +
  `<div class="dash two-one"><form class="card" data-form="journal"><header><h2>${fmt(d)}</h2><div class="row"><button type="button" class="round" data-act="jdate" data-d="${shift(d, -1)}" aria-label="Previous day">‹</button><button type="button" class="round" data-act="jdate" data-d="${shift(d, 1)}" aria-label="Next day" ${d >= today() ? "disabled" : ""}>›</button></div></header>
  <p>How are you feeling?</p><div class="moods">${MOODS.map(([e, l], i) => `<label><input type="radio" name="mood" value="${i + 1}" ${k.mood === i + 1 ? "checked" : ""}><span>${e}</span>${l}</label>`).join("")}</div>
  ${scale("energy", "Energy")}${scale("stress", "Stress")}${scale("focus", "Focus")}
  <p>♡ Three good things</p>${["A small win…", "Someone you appreciate…", "Something you did well…"].map((p, i) => `<input name="g${i}" placeholder="${p}" value="${esc(k.gratitude?.[i] || "")}" aria-label="Good thing ${i + 1}">`).join("")}
  <label>Intention or reflection<input name="intention" value="${esc(k.intention || "")}" placeholder="What matters today?"></label>
  <label>On your mind<textarea name="mind" rows="6" placeholder="Write freely. It stays on this computer.">${esc(k.mind || "")}</textarea></label>
  <div class="row end">${S.checkins?.[d] ? `<button type="button" class="btn danger" data-act="remove" data-c="checkins" data-id="${d}">Delete entry</button>` : ""}<button class="btn">Save entry</button></div></form>
  <div class="stack">${moodCalendar()}<section class="card"><h2>Recent entries</h2><input type="search" placeholder="Search your words" value="${esc(view.search)}" data-input="search" aria-label="Search journal">
  ${entries.slice(0, 20).map(e => `<button class="line" data-act="jdate" data-d="${e.id}"><span>${e.mood ? MOODS[e.mood - 1][0] : "📝"}</span><div><b>${fmt(e.id, {weekday: "short", day: "numeric", month: "short"})}</b><small>${esc((e.mind || e.gratitude?.find(Boolean) || e.intention || "Check-in").slice(0, 60))}</small></div></button>`).join("") || empty("No entries found.")}</section></div></div>`;
},
sleep() {
  const d = view.sleepDate || today(), recs = all("sleep").sort((a, b) => b.id.localeCompare(a.id)), goal = cfg().sleepGoal;
  return head("Sleep", "Rest is part of the work", `Your goal is ${goal} hours.`, `<input type="date" max="${today()}" value="${d}" data-change="sleepDate" aria-label="Night ending on">`) +
  `<div class="dash two">${sleepCard(d)}${chart("Last 14 nights", series(14, k => get("sleep", k)?.hours ?? null), "h", "#c5b2f0", true)}</div>
  <section class="card"><h2>Records</h2>${recs.slice(0, 30).map(r => `<div class="line"><div class="grow"><b>${fmt(r.id)}</b><small>${r.bed ? `${r.bed} → ${r.wake} · ` : ""}${r.hours} h${r.quality ? " · " + "★".repeat(r.quality) : ""}</small></div><button class="mini" data-act="sleepForm" data-d="${r.id}">Edit</button><button class="mini" data-act="remove" data-c="sleep" data-id="${r.id}">Delete</button></div>`).join("") || empty("No sleep logged yet. Drag the moon to start.")}</section>`;
},
goals() {
  const year = cfg().year || new Date(Date.now() + 100 * 86400000).getFullYear();
  const goals = sorted("goals"), mine = goals.filter(g => +g.year === +year && g.status !== "archived"), tab = view.goalsTab;
  const list = tab === "year" ? mine : goals.filter(g => g.status === (tab === "archived" ? "archived" : "done"));
  const cats = [...new Set(list.map(g => g.cat))];
  const card = g => `<article class="goal">${ring("gp" + g.id, goalPct(g), "#b9a7ee", 17, 4)}<div class="grow"><b>${g.status === "done" ? "✓ " : ""}${esc(g.title)}</b>${g.example ? '<span class="tag">Example</span>' : ""}
  <small>${goalPct(g)}%${g.target ? ` · ${g.current || 0} / ${g.target} ${esc(g.unit)}` : ""}${g.date ? " · by " + fmt(g.date, {day: "numeric", month: "short"}) : ""}</small>${g.desc ? `<p>${esc(g.desc)}</p>` : ""}
  ${(g.milestones || []).map((m, i) => `<label class="check"><input type="checkbox" data-change="milestone" data-id="${g.id}" data-i="${i}" ${m.done ? "checked" : ""}>${esc(m.t)}</label>`).join("")}
  <div class="row"><button class="mini" data-act="editGoal" data-id="${g.id}">Edit</button><button class="mini" data-act="goalStatus" data-id="${g.id}" data-v="${g.status === "done" ? "active" : "done"}">${g.status === "done" ? "Reopen" : "Complete"}</button><button class="mini" data-act="goalStatus" data-id="${g.id}" data-v="${g.status === "archived" ? "active" : "archived"}">${g.status === "archived" ? "Unarchive" : "Archive"}</button></div></div></article>`;
  return head("Goals", "Where you're headed", `${goals.filter(g => g.status === "active").length} active, ${goals.filter(g => g.status === "done").length} achieved`,
    `${[["year", year + " board"], ["done", "Achieved"], ["archived", "Archive"]].map(([v, l]) => `<button class="chip ${tab === v ? "on" : ""}" data-act="goalsTab" data-v="${v}">${l}</button>`).join("")}<button class="btn" data-act="editGoal">+ Add goal</button>`) +
  `<section class="card"><small class="muted">The year board</small><div class="year"><button class="round" data-act="year" data-v="${+year - 1}" aria-label="Previous year">‹</button><strong>${year}</strong><button class="round" data-act="year" data-v="${+year + 1}" aria-label="Next year">›</button></div>
  <p class="muted">${mine.length} goals, ${mine.filter(g => g.status === "done").length} done. One small step at a time.</p>
  <div class="columns">${cats.map(c => `<div><h3>${esc(c)}</h3>${list.filter(g => g.cat === c).map(card).join("")}</div>`).join("") || empty("Nothing here yet.")}</div></section>
  <section class="card"><h2>Timeline ${year}</h2><div class="timeline">${["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"].map(m => `<span>${m}</span>`).join("")}${mine.filter(g => g.date?.startsWith(String(year))).map((g, i) => `<i style="left:${(parseDay(g.date) - new Date(year, 0, 1)) / 31536000000 * 100}%;top:${26 + (i % 4) * 22}px" title="${esc(g.title)}">${g.status === "done" ? "✿" : "○"} ${esc(g.title.slice(0, 16))}</i>`).join("")}</div></section>`;
},
balance() {
  return head("Life balance", "Body, mind and life", "Rate how each area feels today. There are no wrong answers.") +
  `<div class="dash two">${balanceCard(true)}${chart("Average, last 30 days", series(30, d => { const k = get("balance", d); return k ? Math.round((k.body + k.mind + k.life) / 3) : null; }), "%", "#8fdcc0")}</div>`;
},
vision() {
  const items = sorted("vision"), themes = [...new Set(items.map(v => v.theme).filter(Boolean))];
  const shown = items.filter(v => !view.theme || v.theme === view.theme);
  return head("Vision board", "What you're growing towards", "Drag cards to reorder. Use Edit to change size or theme.", `<button class="btn" data-act="editVision" data-v="image">+ Picture</button><button class="btn ghost" data-act="editVision" data-v="text">+ Words</button>`) +
  `<div class="row">${["", ...themes].map(t => `<button class="chip ${view.theme === t ? "on" : ""}" data-act="theme" data-v="${esc(t)}">${esc(t || "All")}</button>`).join("")}</div>
  <div class="board">${shown.map(v => `<figure class="${v.size}" draggable="true" data-drag="vision" data-id="${v.id}">${v.src ? `<div class="pic" style="${imgStyle(v)}" role="img" aria-label="${esc(v.caption)}"></div>` : `<blockquote>${esc(v.caption)}</blockquote>`}<figcaption><span>${esc(v.src ? v.caption : v.theme)}</span><span><button class="mini" data-act="move" data-c="vision" data-id="${v.id}" data-v="-1" aria-label="Move earlier">←</button><button class="mini" data-act="move" data-c="vision" data-id="${v.id}" data-v="1" aria-label="Move later">→</button><button class="mini" data-act="editVision" data-id="${v.id}">Edit</button></span></figcaption></figure>`).join("") || empty("Your board is empty. Add a picture from your computer, or a few words.")}</div>`;
},
progress() {
  const list = habits();
  const weekly = Array.from({length: 8}, (_, i) => { const days = lastDays(7, shift(today(), (i - 7) * 7)); return [fmt(days[0], {day: "numeric", month: "short"}), days.reduce((n, d) => n + doneList(d).length, 0)]; });
  const months = Array.from({length: 6}, (_, i) => { const t = parseDay(today()); t.setDate(1); t.setMonth(t.getMonth() + i - 5); const key = iso(t).slice(0, 7); return [fmt(key + "-01", {month: "short"}), all("logs").filter(l => l.date.startsWith(key)).map(l => list.find(h => h.id === l.habit && l.value >= h.target)).filter(Boolean).length]; });
  return head("Progress", "Honest numbers", "Everything here comes from what you have saved.") +
  `<div class="stats">${[["Current streak", plural(streakOf(anyDone), "day")], ["Best streak", plural(bestOf(anyDone), "day")], ["Total XP", totalXp()], ["Goals achieved", all("goals").filter(g => g.status === "done").length]].map(([l, v]) => `<div class="card"><small>${l}</small><strong>${v}</strong></div>`).join("")}</div>
  <section class="card"><header><h2>Consistency, last 12 months</h2><select data-change="heat" aria-label="Filter by habit"><option value="">All habits</option>${list.map(h => `<option value="${h.id}" ${view.heat === h.id ? "selected" : ""}>${esc(h.name)}</option>`).join("")}</select></header><div class="scroll">${heatmap(53, view.heat)}</div></section>
  <div class="dash two">${chart("Habits done per week", weekly, "done", "#93a5f0", true)}${chart("Habits ticked per month", months, "done", "#8fdcc0", true)}
  ${chart("Water, 30 days", series(30, waterTotal), "ml", "#7dbdec", true)}${chart("Sleep, 30 days", series(30, d => get("sleep", d)?.hours ?? null), "h", "#c5b2f0")}
  ${chart("Mood, 30 days", series(30, d => get("checkins", d)?.mood ?? null), "of 5", "#f4b183")}${chart("Energy, 30 days", series(30, d => get("checkins", d)?.energy ?? null), "of 10", "#f39a9d")}</div>
  <section class="card"><h2>Goal progress</h2>${sorted("goals").filter(g => g.status !== "archived").map(g => `<div class="line"><div class="grow"><b>${esc(g.title)}</b><div class="bar"><i style="width:${goalPct(g)}%"></i></div></div><small>${goalPct(g)}%</small></div>`).join("") || empty("No goals yet.")}</section>`;
},
calendar() {
  view.month ??= today().slice(0, 7);
  const first = view.month + "-01", pad = (parseDay(first).getDay() + 6) % 7, events = all("events").sort((a, b) => a.date.localeCompare(b.date));
  let cells = "<span></span>".repeat(pad);
  for (let d = first; d.slice(0, 7) === view.month; d = shift(d, 1)) {
    const ev = events.filter(e => e.date === d), n = d <= today() ? doneList(d).length : 0;
    cells += `<button class="${d === today() ? "on" : ""}" data-act="editEvent" data-d="${d}" aria-label="Add event on ${fmt(d)}"><b>${+d.slice(8)}</b>${n ? `<small>✿ ${n}</small>` : ""}${ev.map(e => `<em>${esc(e.title)}</em>`).join("")}</button>`;
  }
  const step = n => { const t = parseDay(first); t.setMonth(t.getMonth() + n); return iso(t).slice(0, 7); };
  return head("Calendar", fmt(first, {month: "long", year: "numeric"}), "Click a day to add something to look forward to.", `<button class="round" data-act="month" data-v="${step(-1)}" aria-label="Previous month">‹</button><button class="round" data-act="month" data-v="${step(1)}" aria-label="Next month">›</button>`) +
  `<section class="card"><div class="cal">${["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map(x => `<small>${x}</small>`).join("")}${cells}</div></section>
  <section class="card"><h2>Coming up</h2>${events.filter(e => e.date >= today()).map(e => `<button class="line" data-act="editEvent" data-id="${e.id}"><span>📌</span><div><b>${esc(e.title)}</b><small>${fmt(e.date)}</small></div></button>`).join("") || empty("Nothing planned yet.")}</section>`;
},
library() {
  const books = sorted("books");
  return head("Library", "Your bookshelf", `Yearly goal: ${cfg().bookGoal || 24} books.`, `<button class="btn" data-act="addBook">+ Add book</button>`) + shelf() +
  `<div class="dash three">${[["reading", "Reading now"], ["want", "Want to read"], ["done", "Finished"]].map(([s, l]) => `<section class="card"><h2>${l}</h2>${books.filter(b => b.status === s).map(b => `<button class="line" data-act="editBook" data-id="${b.id}"><span>📕</span><div><b>${esc(b.title)}</b><small>${esc(b.author)}</small></div></button>`).join("") || empty("Empty shelf.")}</section>`).join("")}</div>`;
},
money() {
  const month = today().slice(0, 7), list = all("money").sort((a, b) => b.date.localeCompare(a.date)), cur = esc(cfg().currency);
  const sum = k => list.filter(m => m.date.startsWith(month) && m.kind === k).reduce((n, m) => n + m.amount, 0);
  return head("Money", "Where it goes", "A simple log for this month.", `<button class="btn" data-act="editMoney">+ Add entry</button>`) +
  `<div class="stats">${[["In", sum("in")], ["Out", sum("out")], ["Left", sum("in") - sum("out")]].map(([l, v]) => `<div class="card"><small>${l} this month</small><strong>${cur}${v.toLocaleString("en-IN")}</strong></div>`).join("")}</div>
  <section class="card">${list.slice(0, 60).map(m => `<button class="line" data-act="editMoney" data-id="${m.id}"><span>${m.kind === "in" ? "⬆️" : "⬇️"}</span><div class="grow"><b>${esc(m.note || m.cat)}</b><small>${fmt(m.date, {day: "numeric", month: "short"})} · ${esc(m.cat)}</small></div><b>${m.kind === "in" ? "+" : "−"}${cur}${m.amount.toLocaleString("en-IN")}</b></button>`).join("") || empty("No entries yet.")}</section>`;
},
notes() {
  const q = view.noteSearch.toLowerCase(), list = all("notes").filter(n => (n.title + n.body).toLowerCase().includes(q)).sort((a, b) => b.updated.localeCompare(a.updated));
  return head("Notes", "Loose thoughts", "Quick things to keep.", `<input type="search" placeholder="Search notes" value="${esc(view.noteSearch)}" data-input="noteSearch"><button class="btn" data-act="editNote">+ New note</button>`) +
  `<div class="notes">${list.map(n => `<button class="card" data-act="editNote" data-id="${n.id}"><b>${esc(n.title || "Untitled")}</b><p>${esc(n.body.slice(0, 220))}</p></button>`).join("") || empty("No notes yet.")}</div>`;
},
reset() {
  const week = shift(today(), -((parseDay(today()).getDay() + 6) % 7)), r = get("reviews", week) || {checks: []};
  const tasks = ["Tidy your space", "Plan meals", "Check your money", "Look at next week's calendar", "Pick three priorities", "Rest, on purpose"];
  const n = lastDays(7).reduce((t, d) => t + doneList(d).length, 0);
  return head("Sunday reset", "Close one week, open the next", `Week of ${fmt(week, {day: "numeric", month: "long"})} · ${n} habits done in the last 7 days.`) +
  `<form class="card" data-form="reset" data-week="${week}">${tasks.map((t, i) => `<label class="check"><input type="checkbox" name="c${i}" ${r.checks[i] ? "checked" : ""}>${t}</label>`).join("")}
  <label>What went well<textarea name="wins">${esc(r.wins)}</textarea></label><label>What to let go of<textarea name="letgo">${esc(r.letgo)}</textarea></label><label>Three priorities for next week<textarea name="next">${esc(r.next)}</textarea></label><div class="row end"><button class="btn">Save reset</button></div></form>`;
},
settings() {
  const c = cfg();
  const num = (k, l, step = 1, min = 0) => `<label>${l}<input type="number" name="${k}" value="${c[k] ?? ""}" step="${step}" min="${min}" required></label>`;
  return head("Settings", "Make it yours", "") +
  `<div class="dash two"><form class="card" data-form="settings"><h2>Preferences</h2><label>Your name<input name="name" value="${esc(c.name)}"></label>
  <label>Theme<select name="theme">${["purple", "dusk", "forest", "rose", "ocean"].map(t => `<option ${c.theme === t ? "selected" : ""}>${t}</option>`).join("")}</select></label>
  ${num("waterTarget", "Daily water target (ml)", 50, 250)}${num("glass", "Glass size (ml)", 10, 50)}${num("sleepGoal", "Sleep goal (hours)", .5, 1)}${num("dayStart", "New day starts at (hour, 0–6)")}
  <label>Books per year<input type="number" name="bookGoal" min="1" value="${c.bookGoal || 24}"></label><label>Currency symbol<input name="currency" value="${esc(c.currency)}" maxlength="3"></label>
  <label class="check"><input type="checkbox" name="motion" ${c.motion ? "checked" : ""}>Reduce motion</label><div class="row end"><button class="btn">Save settings</button></div></form>
  <div class="stack"><section class="card"><h2>Your data and backups</h2><div id="backups"><p class="muted">Loading…</p></div></section>
  <section class="card"><h2>Export, import, erase</h2><p class="muted">An export is one file with everything, including pictures. Keep a copy on Google Drive or a pen drive.</p>
  <div class="row wrap"><button class="btn" type="button" data-act="backupNow">Export my data</button><label class="btn ghost">Import a file<input type="file" accept=".json" data-change="import" hidden></label><button class="btn danger" data-act="clear">Erase everything</button></div></section>
  <section class="card"><h2>Reminders</h2><p class="muted">Set a time on any habit. Reminders appear while the app is open in your browser.</p><button class="btn ghost" data-act="notify">Allow browser notifications</button></section></div></div>`;
},
};
async function showBackups() {
  try {
    const b = await api("/api/backups"), box = $("#backups");
    if (box) box.innerHTML = `<p>Saved in <code>${esc(b.database)}</code></p><p class="muted">Backups in <code>${esc(b.folder)}</code>. One per day, last 30 days used, plus a safety copy before any restore, import or erase.</p>
    <button class="btn" data-act="backupNow">Back up now</button><div class="scroll-y">${b.files.map(f => `<div class="line"><div class="grow"><b>${esc(f.name)}</b><small>${f.time} · ${Math.ceil(f.size / 1024)} KB</small></div><button class="mini" data-act="restore" data-v="${esc(f.name)}">Restore</button></div>`).join("") || empty("The first backup is made as soon as you save something.")}</div>`;
  } catch (e) { toast(e.message, true); }
}
