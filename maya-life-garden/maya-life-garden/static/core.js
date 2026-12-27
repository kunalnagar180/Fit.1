"use strict";
const APP_NAME = "Fit.1: My Life Dashboard"; // change the app name here
let S = {};
const $ = (q, el = document) => el.querySelector(q);
const $$ = (q, el = document) => [...el.querySelectorAll(q)];
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

const DEFAULTS = {name: "", theme: "purple", dayStart: 0, waterTarget: 2000, glass: 250, sleepGoal: 8,
  motion: false, sound: false, scene: "auto", currency: "₹", year: null, pattern: [4, 4, 6, 0], minutes: 1, nav: true};
const cfg = () => ({...DEFAULTS, ...(S.settings?.main || {})});

/* ---------- storage ---------- */
async function api(path, options = {}) {
  const res = await fetch(path, {...options, headers: {"X-Maya": "1", ...(options.headers || {})}});
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error || "Request failed");
  return body;
}
let queue = Promise.resolve();
const NATIVE_APP = location.protocol === "capacitor:" || (location.hostname === "localhost" && location.protocol === "https:") || !!window.Capacitor?.isNativePlatform?.();
const LOCAL_KEY = "fit1-local-data-v1";
async function load() {
  if (NATIVE_APP) {
    try { S = JSON.parse(localStorage.getItem(LOCAL_KEY) || "{}"); }
    catch { S = {}; }
    return;
  }
  S = await api("/api/all");
}
function commit(ops) {
  for (const o of ops) {
    S[o.c] ??= {};
    if (o.op === "del") delete S[o.c][o.id]; else S[o.c][o.id] = o.data;
  }
  if (NATIVE_APP) {
    try { localStorage.setItem(LOCAL_KEY, JSON.stringify(S)); }
    catch { toast("Device storage is full. Export your data and remove large images.", true); }
  } else {
    queue = queue.then(() => api("/api/ops", {method: "POST", body: JSON.stringify({ops})}))
      .catch(async e => { toast("Not saved: " + e.message + ". Is server.py still running?", true); try { await load(); render(); } catch {} });
  }
  render();
}
const put = (c, id, data) => commit([{op: "put", c, id, data}]);
const del = (c, id) => commit([{op: "del", c, id}]);
const setCfg = patch => put("settings", "main", {...cfg(), ...patch});
const all = c => Object.entries(S[c] || {}).map(([id, v]) => ({id, ...v}));
const get = (c, id) => S[c]?.[id];
const sorted = c => all(c).sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

/* ---------- dates ---------- */
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const parseDay = s => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d, 12); };
const today = () => iso(new Date(Date.now() - cfg().dayStart * 3600000));
const shift = (s, n) => { const d = parseDay(s); d.setDate(d.getDate() + n); return iso(d); };
const fmt = (s, o = {weekday: "long", day: "numeric", month: "long"}) => parseDay(s).toLocaleDateString("en-GB", o);
const lastDays = (n, end = today()) => Array.from({length: n}, (_, i) => shift(end, i - n + 1));

/* ---------- derived numbers (always calculated from saved records) ---------- */
const habits = () => sorted("habits");
const waterEntries = d => all("water").filter(w => w.date === d).sort((a, b) => a.at.localeCompare(b.at));
const waterTotal = d => waterEntries(d).reduce((n, w) => n + w.ml, 0);
const logOf = (h, d) => get("logs", h.id + "|" + d);
function value(h, d) {
  if (h.link === "water") return Math.floor(waterTotal(d) / cfg().glass);
  if (h.link === "sleep") return get("sleep", d)?.hours ?? 0;
  if (h.link === "journal") return get("checkins", d) ? 1 : 0;
  return logOf(h, d)?.value ?? 0;
}
const done = (h, d) => value(h, d) >= (h.target || 1);
const doneList = d => habits().filter(h => done(h, d));
function activeDates() {
  return [...new Set([...all("logs").map(x => x.date), ...all("water").map(x => x.date), ...Object.keys(S.sleep || {}), ...Object.keys(S.checkins || {})])].sort();
}
function streakOf(test, end = today()) {
  let n = 0, d = test(end) ? end : shift(end, -1);
  while (test(d)) { n++; d = shift(d, -1); }
  return n;
}
function bestOf(test) {
  const first = activeDates()[0];
  let best = 0, run = 0;
  if (first) for (let d = first; d <= today(); d = shift(d, 1)) { run = test(d) ? run + 1 : 0; best = Math.max(best, run); }
  return best;
}
const anyDone = d => habits().some(h => done(h, d));
function xpOn(d) {
  return doneList(d).length * 20 + (get("checkins", d) ? 20 : 0) + all("breaths").filter(b => b.date === d).length * 10
    + all("goals").flatMap(g => g.milestones || []).filter(m => m.done === d).length * 50
    + all("goals").filter(g => g.completedOn === d).length * 100;
}
function totalXp() {
  const dates = new Set([...activeDates(), ...all("breaths").map(b => b.date),
    ...all("goals").flatMap(g => [g.completedOn, ...(g.milestones || []).map(m => m.done)]).filter(Boolean)]);
  return [...dates].reduce((n, d) => n + xpOn(d), 0);
}
const STAGES = [[0, "Seed"], [60, "Sprout"], [250, "Sapling"], [700, "Young tree"], [1600, "Blossom tree"], [3500, "Wildwood"]];
function stage(xp = totalXp()) {
  let i = STAGES.findLastIndex(s => xp >= s[0]);
  const next = STAGES[i + 1];
  return {i, xp, name: STAGES[i][1], next, level: Math.floor(Math.sqrt(xp / 40)) + 1,
    pct: next ? (xp - STAGES[i][0]) / (next[0] - STAGES[i][0]) * 100 : 100};
}
const goalPct = g => g.status === "done" ? 100 : g.milestones?.length ? Math.round(g.milestones.filter(m => m.done).length / g.milestones.length * 100) : g.target ? clamp(Math.round((g.current || 0) / g.target * 100), 0, 100) : 0;

/* ---------- small UI helpers ---------- */
const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
function toast(message, bad) {
  const el = document.createElement("div");
  el.className = "toast" + (bad ? " bad" : "");
  el.textContent = message;
  $("#toasts").append(el);
  setTimeout(() => el.remove(), bad ? 6000 : 2600);
}
const reduced = () => cfg().motion || matchMedia("(prefers-reduced-motion: reduce)").matches;
function sparkle(x, y) {
  if (reduced()) return;
  for (let i = 0; i < 14; i++) {
    const s = document.createElement("i");
    s.className = "spark";
    s.textContent = ["✦", "✿", "•"][i % 3];
    s.style.cssText = `left:${x}px;top:${y}px;--x:${Math.cos(i / 14 * 6.28) * 70}px;--y:${Math.sin(i / 14 * 6.28) * 70}px`;
    document.body.append(s);
    setTimeout(() => s.remove(), 900);
  }
}
/* Animated values: draw at the previous value, then move to the new one */
const lastValue = {};
function anim(key, to, prop, format) {
  const from = lastValue[key] ?? format(0);
  lastValue[key] = format(to);
  return `data-prop="${prop}" data-to="${format(to)}" style="${prop}:${from}"`;
}
function ring(key, pct, color, r = 16, w = 4, inner = "") {
  const c = 2 * Math.PI * r, s = (r + w) * 2;
  return `<svg class="ring" width="${s}" height="${s}" viewBox="0 0 ${s} ${s}" role="img" aria-label="${Math.round(pct)} percent">
  <circle cx="${s / 2}" cy="${s / 2}" r="${r}" fill="none" stroke="#ffffff1c" stroke-width="${w}"/>
  <circle cx="${s / 2}" cy="${s / 2}" r="${r}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-dasharray="${c}" transform="rotate(-90 ${s / 2} ${s / 2})" ${anim(key, c * (1 - clamp(pct, 0, 100) / 100), "stroke-dashoffset", v => v ? v + "px" : c + "px")} opacity="${pct > 0 ? 1 : 0}"/>${inner}</svg>`;
}

/* ---------- forms in a dialog ---------- */
function openForm(title, fields, onSave, onDelete) {
  const m = $("#modal");
  const input = f => {
    const v = esc(f.value ?? "");
    if (f.type === "select") return `<select name="${f.name}">${f.options.map(o => { const [k, l] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(k)}" ${String(k) === String(f.value) ? "selected" : ""}>${esc(l)}</option>`; }).join("")}</select>`;
    if (f.type === "textarea") return `<textarea name="${f.name}" rows="${f.rows || 4}">${v}</textarea>`;
    return `<input name="${f.name}" type="${f.type || "text"}" value="${v}" ${f.required ? "required" : ""} ${f.type === "number" ? `min="${f.min ?? 0}" step="${f.step || "any"}"` : ""} ${f.accept ? `accept="${f.accept}"` : ""}>`;
  };
  m.innerHTML = `<form method="dialog"><h2>${esc(title)}</h2>${fields.map(f => `<label>${esc(f.label)}${input(f)}</label>`).join("")}
  <div class="row end">${onDelete ? '<button type="button" class="btn danger" data-x="del">Delete</button><span class="grow"></span>' : ""}<button type="button" class="btn ghost" data-x="no">Cancel</button><button class="btn">Save</button></div></form>`;
  const form = $("form", m);
  form.onsubmit = async e => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(form));
    for (const f of fields) if (f.type === "number") data[f.name] = data[f.name] === "" ? 0 : Number(data[f.name]);
    try { if (await onSave(data) !== false) m.close(); } catch (err) { toast(err.message, true); }
  };
  $('[data-x="no"]', m).onclick = () => m.close();
  if (onDelete) $('[data-x="del"]', m).onclick = () => { if (confirm("Delete this? This cannot be undone here.")) { m.close(); onDelete(); } };
  m.showModal();
}
async function uploadImage(file) {
  if (file.size > 8 * 1024 * 1024) throw new Error("Choose an image under 8 MB.");
  return "/img/" + (await api("/api/image", {method: "POST", body: file})).id;
}
