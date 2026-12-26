const COLORS = {blue: "#4d7699", coral: "#a9624f", violet: "#62619c", sage: "#5d8270", amber: "#8a6a48", rose: "#8c5668", tan: "#a37e62", slate: "#4c5b74"};
const ICONS = ["💧", "🏋️", "🌙", "🧘", "📖", "💻", "🧴", "✨", "🐷", "📞", "👟", "📝", "🗣️", "🧹", "⏰", "🚶", "📵", "🥗", "🎨", "🎵"];
const MOODS = [["😞", "Rough"], ["😕", "Low"], ["😐", "Okay"], ["🙂", "Good"], ["😄", "Great"]];
let logDate = null; // day being edited on the Habits page

function habitCard(h, d) {
  const v = value(h, d), ok = done(h, d), pct = clamp(v / (h.target || 1) * 100, 0, 100);
  const streak = streakOf(x => done(h, x));
  const sub = h.type === "check" ? (ok ? "Done" : h.note || "Not yet") : `${+v.toFixed(1)} / ${h.target} ${h.unit || ""}`;
  return `<article class="habit ${ok ? "done" : ""}" style="--c:${COLORS[h.color] || COLORS.blue}">
  <div class="fill" ${anim("fill" + h.id + d, h.type === "check" ? (ok ? 100 : 0) : pct, "height", x => x + "%")}></div>
  <button class="hit" data-act="habit" data-id="${h.id}" data-d="${d}" aria-pressed="${ok}" aria-label="${esc(h.name)}: ${ok ? "done" : "not done"}"></button>
  <div class="top"><span class="badge">${ok ? "✓" : esc(h.icon)}</span><small title="Current streak">🔥 ${streak}</small>
  ${h.type === "timer" && !h.link && d === today() ? `<button class="mini" data-act="timer" data-id="${h.id}" aria-label="${timer.id === h.id ? "Stop" : "Start"} timer">${timer.id === h.id ? "■" : "▶"}</button>` : `<button class="mini" data-act="editHabit" data-id="${h.id}" aria-label="Edit ${esc(h.name)}">⋯</button>`}</div>
  <div class="label"><b>${esc(h.name)}</b><span>${esc(sub)}</span></div><span class="sprout">${ok ? "🌷" : "🌱"}</span></article>`;
}
function habitsPanel() {
  const d = today(), list = habits(), n = doneList(d).length;
  return `<section class="card habits"><header><div><h2>Habits</h2><p class="muted">${n} of ${list.length} done</p></div>
  <div class="vine" aria-hidden="true">${list.map(h => `<i>${done(h, d) ? "✿" : "·"}</i>`).join("")}</div><button class="round" data-act="addHabit" aria-label="Add habit">+</button></header>
  <div class="habit-grid">${list.map(h => habitCard(h, d)).join("")}<button class="habit plant" data-act="addHabit">🌱<br>Plant another</button></div></section>`;
}
let poured = 0;
function waterCard() {
  const d = today(), c = cfg(), ml = waterTotal(d), pct = clamp(ml / c.waterTarget * 100, 0, 100);
  return `<section class="card water"><h2>Drink water</h2><p class="muted"><b>${+(ml / c.glass).toFixed(1)}</b> of ${Math.ceil(c.waterTarget / c.glass)} glasses · ${ml} / ${c.waterTarget} ml</p>
  <svg viewBox="0 0 200 230" class="glass" role="img" aria-label="Glass ${Math.round(pct)} percent full">
  <g class="jug ${Date.now() - poured < 1400 ? "pouring" : ""}"><path d="M118 22h48l-7 36h-34z" fill="#dff1ff44" stroke="#dff1ff" stroke-width="2"/><path d="M121 38h41l-4 19h-33z" fill="#8cc8f2"/><path d="M127 22q15-24 32 0" fill="none" stroke="#dff1ff" stroke-width="3"/><path d="M118 22l-10 6 14 8" fill="none" stroke="#dff1ff" stroke-width="2"/></g>
  ${Date.now() - poured < 1400 ? '<path class="stream" d="M108 30q-10 10-9 40v130" stroke="#a9dcff" stroke-width="5" fill="none"/>' : ""}
  <defs><clipPath id="cup"><path d="M48 70h104l-13 140q-1 8-9 8H70q-8 0-9-8z"/></clipPath></defs>
  <g clip-path="url(#cup)"><g class="level" ${anim("water", pct, "transform", v => `translateY(${212 - v * 1.3}px)`)}><path class="wave" d="M-100 0q25-7 50 0t50 0t50 0t50 0t50 0t50 0t50 0V200H-100z" fill="#7dbdec" opacity=".85"/>
  ${pct > 8 ? [70, 98, 122].map((x, i) => `<rect class="ice" style="animation-delay:${-i}s" x="${x}" y="-6" width="20" height="18" rx="5" fill="#fff" opacity=".6"/>`).join("") : ""}</g></g>
  <path d="M46 68h108l-14 143q-1 10-11 10H71q-10 0-11-10z" fill="#ffffff0d" stroke="#e8f4ff99" stroke-width="3"/></svg>
  <div class="row"><button class="btn ghost" data-act="undoWater" aria-label="Remove last drink" ${ml ? "" : "disabled"}>−</button><button class="btn water-btn grow" data-act="pour" data-ml="${c.glass}">+ Pour a glass</button></div>
  <div class="row wrap chips"><button class="chip" data-act="pour" data-ml="250">+250 ml</button><button class="chip" data-act="pour" data-ml="500">+500 ml</button><button class="chip" data-act="customWater">Custom</button><button class="chip" data-act="waterLog">Log</button><button class="chip" data-act="resetWater" ${ml ? "" : "disabled"}>Reset today</button></div></section>`;
}
function feelCard() {
  const k = get("checkins", today()) || {};
  return `<section class="card feel"><h2>How do you feel?</h2><div class="moods">${MOODS.map(([e, l], i) => `<button class="${k.mood === i + 1 ? "on" : ""}" data-act="mood" data-v="${i + 1}" aria-pressed="${k.mood === i + 1}"><span>${e}</span>${l}</button>`).join("")}</div>
  <label>How's your energy? <output>${k.energy ?? "–"}</output><input type="range" min="0" max="10" value="${k.energy ?? 5}" data-change="energy"></label></section>`;
}
function dayStrip() {
  const now = new Date(), pos = clamp((now.getHours() + now.getMinutes() / 60 - 6) / 18 * 100, 0, 100);
  const marks = all("logs").filter(l => l.date === today() && l.at && l.value).map(l => { const t = new Date(l.at); return `<i style="left:${clamp((t.getHours() + t.getMinutes() / 60 - 6) / 18 * 100, 1, 99)}%">✿</i>`; }).join("");
  return `<section class="daystrip" aria-label="Your day from 6 am to midnight"><div class="hill"></div>${marks}<div class="now" style="left:${pos}%"></div><div class="hours">${["6 am", "9 am", "Noon", "3 pm", "6 pm", "9 pm", ""].map(t => `<span>${t}</span>`).join("")}</div></section>`;
}
function shelf() {
  const year = today().slice(0, 4), books = sorted("books"), finished = books.filter(b => b.status === "done" && b.finished?.startsWith(year)).length;
  const goal = cfg().bookGoal || 24, cols = ["#9c3d50", "#35528c", "#e6dccb", "#b9493b", "#3f7a55", "#c08c36", "#2c2f45", "#5f9486", "#8d7bb8"];
  const spine = (b, i) => `<button class="spine" style="background:${cols[i % 9]};height:${92 + (i * 13) % 26}px;color:${i % 9 === 2 ? "#333" : "#fff"}" data-act="editBook" data-id="${b.id}" title="${esc(b.title)}">${esc(b.title.slice(0, 18))}</button>`;
  return `<section class="card shelf"><header><h2>Bookshelf</h2><button class="round" data-act="addBook" aria-label="Add book">+</button><a class="round" href="#library" aria-label="Open library">↗</a></header>
  <div class="plank">${books.slice(-11).map(spine).join("") || '<p class="muted">Add your first book</p>'}<div class="count">${ring("books", finished / goal * 100, "#c4545c", 18, 3)}<b>${finished}</b><small>of ${goal} in ${year}</small></div></div>
  <div class="plank decor" aria-hidden="true"><span>🪴</span><span class="candle">🕯️</span><span>🐈‍⬛</span></div></section>`;
}
function moonPos(h) { const a = Math.PI * (1 - clamp(h, 0, 12) / 12); return [150 + Math.cos(a) * 115, 150 - Math.sin(a) * 115]; }
function sleepCard(d = today()) {
  const rec = get("sleep", d), h = rec?.hours ?? 0, goal = cfg().sleepGoal, [x, y] = moonPos(h), len = Math.PI * 115;
  const status = !rec ? "Not logged" : h >= goal ? "Well rested" : `${+(goal - h).toFixed(1)}h short of ${goal}h`;
  return `<section class="card sleep"><header><h2>Sleep</h2><span class="muted">${status}</span></header>
  <svg viewBox="0 0 300 170" class="arc" data-sleep="${d}" tabindex="0" role="slider" aria-label="Hours slept. Arrow keys change it" aria-valuemin="0" aria-valuemax="12" aria-valuenow="${h}">
  <path d="M35 150a115 115 0 0 1 230 0" fill="none" stroke="#ffffff22" stroke-width="11" stroke-linecap="round"/>
  <path class="arcfill" d="M35 150a115 115 0 0 1 230 0" fill="none" stroke="#e3c9ea" stroke-width="11" stroke-linecap="round" stroke-dasharray="${len}" ${anim("sleep" + d, len * (1 - clamp(h, 0, 12) / 12), "stroke-dashoffset", v => (v === 0 && !h ? len : v) + "px")}/>
  <g class="moon" ${anim("moon" + d, h, "transform", v => { const [a, b] = moonPos(v); return `translate(${a}px,${b}px)`; })}><circle r="24" fill="#fff" opacity=".18"/><circle r="15" fill="#fdf7e8"/><circle cx="-4" cy="-3" r="3" fill="#e6dcc4"/></g>
  <text x="150" y="120" class="big">${rec ? +h.toFixed(1) : "–"}<tspan font-size="20">h</tspan></text><text x="150" y="148" class="hint">Drag the moon</text></svg>
  <div class="week">${lastDays(7, d).map(k => { const v = get("sleep", k)?.hours; return `<div title="${fmt(k)}: ${v == null ? "not logged" : v + " h"}"><i style="height:${v ? 10 + v / 12 * 34 : 8}px;opacity:${v ? 1 : .25}"></i>${fmt(k, {weekday: "narrow"})}</div>`; }).join("")}</div>
  <button class="chip" data-act="sleepForm" data-d="${d}">Bedtime &amp; wake-up</button></section>`;
}
function balanceCard(full) {
  const d = today(), k = get("balance", d), areas = [["body", "Body", "#f39a9d"], ["mind", "Mind", "#a5b4f2"], ["life", "Life", "#8fdcc0"]];
  const avg = k ? Math.round((k.body + k.mind + k.life) / 3) : null;
  const rings = areas.map(([key, , col], i) => { const r = 62 - i * 14, c = 2 * Math.PI * r; return `<circle cx="75" cy="75" r="${r}" fill="none" stroke="#ffffff14" stroke-width="10"/><circle cx="75" cy="75" r="${r}" fill="none" stroke="${col}" stroke-width="10" stroke-linecap="round" stroke-dasharray="${c}" transform="rotate(-90 75 75)" opacity="${k?.[key] ? 1 : 0}" ${anim("bal" + key, c * (1 - (k?.[key] || 0) / 100), "stroke-dashoffset", v => v + "px")}/>`; }).join("");
  return `<section class="card balance"><header><h2>Life balance</h2><button class="chip" data-act="balanceForm">Rate today</button></header>
  <div class="row center"><svg width="150" height="150" viewBox="0 0 150 150" role="img" aria-label="Life balance rings">${rings}<text x="75" y="83" class="mid">${avg == null ? "–" : avg + "%"}</text></svg>
  <ul class="legend">${areas.map(([key, l, col]) => `<li><i style="background:${col}"></i>${l}<b>${k ? k[key] + "%" : "–"}</b></li>`).join("")}</ul></div>
  ${full && k ? areas.map(([key, l]) => k[key + "Note"] ? `<p><b>${l}:</b> ${esc(k[key + "Note"])}</p>` : "").join("") : ""}</section>`;
}
function forestCard() {
  const st = stage(), d = today();
  const msg = st.i === 0 ? "Tick one habit to plant your first sprout." : xpOn(d) ? "Your garden grew today." : "Your tree keeps everything you've grown. Start any time.";
  return `<section class="card forest"><header><div><h2>Forest</h2><p>Level ${st.level} · ${st.next ? `${st.next[0] - st.xp} XP until ${st.next[1]}` : "Fully grown"}</p></div><span class="pill">🔥 ${streakOf(anyDone)}</span></header>
  ${tree(st)}<div class="bar"><i ${anim("xp", st.pct, "width", v => v + "%")}></i></div><div class="row between"><small>${st.name} · ${st.xp} XP</small><small>${xpOn(d)} earned today</small></div><p class="muted">${msg}</p></section>`;
}
function heatmap(weeks, filter = "") {
  const end = today(), start = shift(end, -(weeks * 7 - 1) - ((parseDay(end).getDay() + 6) % 7) + 6), list = habits().filter(h => !filter || h.id === filter);
  let cells = "";
  for (let i = 0; i < weeks * 7; i++) {
    const d = shift(start, i), n = d > end ? 0 : list.filter(h => done(h, d)).length;
    const lvl = !n ? 0 : Math.ceil(n / Math.max(list.length, 1) * 4);
    cells += `<button class="cell l${lvl} ${d > end ? "future" : ""}" data-act="day" data-d="${d}" data-f="${filter}" title="${fmt(d, {day: "numeric", month: "short", year: "numeric"})}: ${n} done" aria-label="${fmt(d)}: ${n} habits done"></button>`;
  }
  return `<div class="heat">${cells}</div><div class="row end legend-heat"><small>Less</small>${[0, 1, 2, 3, 4].map(i => `<span class="cell l${i}"></span>`).join("")}<small>More</small></div>`;
}
const imgStyle = v => v.src ? `background-image:url('${encodeURI(v.src).replace(/'/g, "%27")}')` : "";
function visionPreview() {
  const items = sorted("vision").slice(0, 3);
  return `<section class="card vision-mini"><header><h2>Vision board</h2><a href="#vision" class="muted">See all</a></header><div class="polaroids">${
    items.length ? items.map(v => `<figure><div style="${imgStyle(v)}">${v.src ? "" : esc(v.caption)}</div><figcaption>${esc(v.src ? v.caption : v.theme)}</figcaption></figure>`).join("")
      : SAMPLE_ART.map(g => `<figure class="ghosted"><div style="background:${g}"></div><figcaption>Your dream here</figcaption></figure>`).join("")}</div></section>`;
}
function goalsPreview() {
  const list = sorted("goals").filter(g => g.status === "active").slice(0, 3);
  return `<section class="card"><header><h2>Goals</h2><a href="#goals" class="muted">See all</a></header>${list.map(g => `<a class="line" href="#goals">${ring("g" + g.id, goalPct(g), "#a5b4f2", 13, 3)}<div><b>${esc(g.title)}</b><small>${goalPct(g)}%${g.example ? " · Example" : ""}</small></div></a>`).join("") || '<p class="muted">No goals yet. <a href="#goals">Add one</a>.</p>'}</section>`;
}
function nextEvent() {
  const e = all("events").filter(x => x.date >= today()).sort((a, b) => a.date.localeCompare(b.date))[0];
  if (!e) return `<a class="card event" href="#calendar"><h2>Something to look forward to</h2><p>Add a date in your calendar</p></a>`;
  const days = Math.round((parseDay(e.date) - parseDay(today())) / 86400000);
  return `<a class="card event" href="#calendar"><h2>${esc(e.title)}</h2><p>${fmt(e.date, {weekday: "long", day: "numeric", month: "long", year: "numeric"})}</p><strong>${days}</strong><small>${days === 1 ? "day" : "days"} to go</small></a>`;
}

/* ---------- guided breathing ---------- */
const breath = {on: false, paused: false, elapsed: 0, last: 0, stage: ""};
const STAGE_NAMES = ["Breathe in", "Hold", "Breathe out", "Hold"];
let audio;
function breatheCard() {
  const c = cfg();
  return `<section class="card breathe"><header><h2>Breathe</h2><span id="btime">${c.minutes}:00</span></header>
  <button class="orb-btn" data-act="breathe" aria-label="Start, pause or resume breathing exercise"><div id="orb">${Array.from({length: 8}, (_, i) => `<i style="transform:rotate(${i * 45}deg) translateY(-26px)"></i>`).join("")}</div><span id="bstage" aria-live="polite">Begin</span></button>
  <div class="row center">${[1, 3, 5, 10].map(m => `<button class="chip ${c.minutes === m ? "on" : ""}" data-act="minutes" data-v="${m}">${m} min</button>`).join("")}</div>
  <div class="row center"><button class="chip" data-act="stopBreath">Stop</button><button class="chip" data-act="pattern">Pattern ${c.pattern.filter(Boolean).join("-")}</button><button class="chip" data-act="sound" aria-pressed="${c.sound}">Sound ${c.sound ? "on" : "off"}</button></div></section>`;
}
function chime(freq) {
  if (!cfg().sound) return;
  audio ??= new AudioContext();
  const o = audio.createOscillator(), g = audio.createGain();
  o.frequency.value = freq; g.gain.setValueAtTime(.06, audio.currentTime); g.gain.exponentialRampToValueAtTime(.001, audio.currentTime + 1.2);
  o.connect(g).connect(audio.destination); o.start(); o.stop(audio.currentTime + 1.2);
}
function breatheFrame(t) {
  if (!breath.on) return;
  if (!breath.paused) breath.elapsed += Math.min(t - breath.last, 500) / 1000;
  breath.last = t;
  const total = cfg().minutes * 60, p = cfg().pattern, cycle = p.reduce((a, b) => a + b, 0);
  if (breath.elapsed >= total) {
    stopBreath(); toast("Lovely. Session complete.");
    put("breaths", uid(), {date: today(), seconds: total});
    return;
  }
  let at = breath.elapsed % cycle, i = 0;
  while (at >= p[i]) at -= p[i++];
  const ease = x => (1 - Math.cos(Math.PI * x)) / 2;
  const size = i === 0 ? ease(at / p[0]) : i === 1 ? 1 : i === 2 ? 1 - ease(at / p[2]) : 0;
  const orb = $("#orb"), label = $("#bstage");
  if (orb) {
    orb.style.transform = `scale(${reduced() ? 1 : .7 + size * .55})`;
    label.textContent = breath.paused ? "Paused" : STAGE_NAMES[i];
    const left = Math.ceil(total - breath.elapsed);
    $("#btime").textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`;
  }
  if (!breath.paused && breath.stage !== i) { breath.stage = i; chime([392, 440, 330, 294][i]); }
  requestAnimationFrame(breatheFrame);
}
function stopBreath() {
  breath.on = false; breath.elapsed = 0; breath.stage = "";
  if ($("#orb")) { $("#orb").style.transform = ""; $("#bstage").textContent = "Begin"; $("#btime").textContent = cfg().minutes + ":00"; }
}

/* ---------- habit timer (saved in the browser so a refresh does not lose it) ---------- */
let timer = {id: null, start: 0};
try { timer = JSON.parse(localStorage.getItem("maya.timer")) || timer; } catch {}
const saveTimer = () => { try { localStorage.setItem("maya.timer", JSON.stringify(timer)); } catch {} };
