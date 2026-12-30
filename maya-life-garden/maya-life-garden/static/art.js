/* All artwork is drawn here as SVG */
const rand = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const SKIES = {
  dawn: ["#8d8fd0", "#f2b9b0", "#ffe2bd", "#c9a0b8", "#8fa08f", "#4f6b62"],
  day: ["#6fa8d8", "#a9d2ea", "#e8f0dc", "#9fbfc4", "#86ad84", "#4d7a62"],
  dusk: ["#4f4a8c", "#b9749c", "#f4ad86", "#8a5f8f", "#4f5a72", "#2f4050"],
  night: ["#1c1a4a", "#3b2f70", "#7c5a92", "#3a3670", "#2b3160", "#1c2244"],
};
function sceneName() {
  if (cfg().scene !== "auto") return cfg().scene;
  const h = new Date().getHours();
  return h < 5 ? "night" : h < 10 ? "dawn" : h < 17 ? "day" : h < 20 ? "dusk" : "night";
}
function flower(x, y, color, open, kind, h) {
  const stem = `<path d="M${x} ${y}q-3 ${-h / 2} 0 ${-h}" stroke="#7fae92" stroke-width="3" fill="none"/><path d="M${x} ${y - h * .35}q-13 -2 -15 -11q11 -1 15 11q4 -13 16 -12q-3 11 -16 12" fill="#7fae92"/>`;
  if (!open) return `<g>${stem}<ellipse cx="${x}" cy="${y - h}" rx="4" ry="7" fill="#9cc4a6"/></g>`;
  const top = y - h;
  const head = kind === 1
    ? `<path d="M${x - 11} ${top - 12}q2 22 11 14q9 8 11-14l-6 7-5-11-5 11z" fill="${color}"/>`
    : Array.from({length: 8}, (_, i) => `<ellipse cx="${x}" cy="${top - 9}" rx="4.500" ry="9" fill="${color}" transform="rotate(${i * 45} ${x} ${top})"/>`).join("") + `<circle cx="${x}" cy="${top}" r="5" fill="#ffd27d"/>`;
  return `<g class="bloom">${stem}${head}</g>`;
}
function scene() {
  const name = sceneName(), [a, b, c, far, mid, near] = SKIES[name], night = name === "night", r = rand(7);
  const dots = (n, color, size, cls) => Array.from({length: n}, () => `<circle class="${cls}" style="animation-delay:${(r() * -6).toFixed(1)}s" cx="${r() * 1000}" cy="${r() * 190}" r="${size * (r() + .4)}" fill="${color}"/>`).join("");
  const tree = (x, s) => `<path d="M${x} ${205 - s}l${s * .38} ${s}h${-s * .76}z" fill="${mid}"/>`;
  const cloud = (x, y, k) => `<g class="cloud" style="animation-duration:${60 + k * 20}s"><g transform="translate(${x} ${y})" fill="#fff" opacity="${night ? .1 : .55}"><rect width="90" height="20" rx="10"/><circle cx="32" cy="2" r="17"/><circle cx="56" cy="5" r="12"/></g></g>`;
  const list = habits(), colors = ["#ff9eb5", "#ffd1a1", "#c7b4ff", "#9fdcff", "#ffe08a"];
  const flowers = list.slice(0, 16).map((h, i) => flower(45 + i * (900 / Math.max(list.slice(0, 16).length - 1, 8)), 275 + (i % 3) * 8, colors[i % 5], done(h, today()), i % 3, 30 + (i % 4) * 9)).join("");
  return `<svg class="scene" viewBox="0 0 1000 300" preserveAspectRatio="xMidYMax slice" aria-label="Garden at ${name}. ${doneList(today()).length} flowers in bloom" role="img">
  <defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${a}"/><stop offset=".5" stop-color="${b}"/><stop offset=".72" stop-color="${c}"/></linearGradient></defs>
  <rect width="1000" height="300" fill="url(#sky)"/>
  <g class="par" data-depth="4">${night || name === "dusk" ? dots(50, "#fff", 1, "twinkle") : ""}
  ${night ? `<circle cx="690" cy="72" r="46" fill="#fff" opacity=".12"/><circle cx="690" cy="72" r="24" fill="#fdf6e3"/>` : `<g class="sun"><circle cx="820" cy="${name === "day" ? 70 : 150}" r="26" fill="#ffe9ad"/><circle cx="820" cy="${name === "day" ? 70 : 150}" r="48" fill="#ffe9ad" opacity=".25"/></g>`}
  ${cloud(120, 80, 1)}${cloud(520, 108, 2)}${cloud(790, 45, 3)}
  ${`<g class="hot-air-balloon ${night ? "balloon-night" : ""}" transform="translate(610 62)"><path d="M-4 22L-7 48M4 22L7 48" stroke="#6b493d" stroke-width="1.5"/><path d="M-9 47h18l-2 10H-7z" fill="#8a5a3b"/><path d="M0-28C-20-28-29-10-27 7c2 17 14 26 27 26S25 24 27 7C29-10 20-28 0-28Z" fill="#f3e1d3" stroke="#fff" stroke-width="1"/><path d="M-15-22Q-4 0-8 27M15-22Q4 0 8 27" stroke="#d9788a" stroke-width="7" fill="none"/><path d="M-22 3Q0 12 22 3" stroke="#f7c36a" stroke-width="6" fill="none"/></g>`}</g>
  <g class="par" data-depth="8"><path d="M0 205q150-55 330-12t330-8t340 0V300H0z" fill="${far}"/>
  <path d="M0 200q500-16 1000 0v26q-500 14-1000 0z" fill="${c}" opacity=".55"/>
  <g class="boat"><path d="M430 208h30l-6 8h-19z" fill="#fbf3e8"/><path d="M446 206v-20l12 18z" fill="#fbf3e8"/></g></g>
  <g class="par" data-depth="12"><path d="M-20 232q200-42 400-8t380-22t260 14V320H-20z" fill="${mid}"/>
  ${[30, 55, 82, 118, 690, 722, 905, 935, 968].map((x, i) => tree(x, 34 + (i % 3) * 12)).join("")}
  <g transform="translate(790 176)"><rect y="16" width="44" height="28" fill="#2b2238"/><path d="M-7 18L22-4L51 18z" fill="#4a2f45"/><rect x="33" y="-2" width="6" height="12" fill="#4a2f45"/><rect class="twinkle" x="8" y="24" width="10" height="10" fill="#ffd27d"/><rect x="27" y="26" width="9" height="18" fill="#ffb466"/></g></g>
  <path d="M-20 260q260-34 520-6t520-10V320H-20z" fill="${near}"/>
  <path d="M790 222q-60 26-10 44t-60 40" stroke="#e8c9a8" stroke-width="7" opacity=".28" fill="none"/>
  ${flowers}${night || name === "dusk" ? dots(18, "#ffe39a", 2.200, "firefly") : ""}</svg>`;
}
function tree(st) {
  const r = rand(11), i = st.i;
  if (i < 2) return `<svg viewBox="0 0 240 220" role="img" aria-label="${st.name}"><ellipse cx="120" cy="196" rx="80" ry="16" fill="#8fc08a"/>${i === 0 ? '<ellipse cx="120" cy="188" rx="9" ry="7" fill="#8a5a3b"/><path d="M120 182q0-12 9-15" stroke="#9fd39a" stroke-width="3" fill="none"/>' : '<g class="sway"><path d="M120 192V152" stroke="#7fae6a" stroke-width="5"/><path d="M120 165q-30 0-34-24q30-2 34 24q3-32 36-30q-3 30-36 30" fill="#a5d69a"/></g>'}</svg>`;
  const size = [0, 0, .55, .75, .92, 1][i], leaves = [0, 0, 45, 110, 190, 250][i];
  const colors = i >= 4 ? ["#f6a9c1", "#fbd3df", "#8fcf94", "#ffffff", "#6fae7c"] : ["#8fcf94", "#6fae7c", "#b4dfa8"];
  const crown = Array.from({length: leaves}, () => { const t = r() * 6.283, d = Math.sqrt(r()); return `<circle cx="${120 + Math.cos(t) * d * 92 * size}" cy="${190 - 110 * size + Math.sin(t) * d * 58 * size}" r="${5 + r() * 6}" fill="${colors[Math.floor(r() * colors.length)]}"/>`; }).join("");
  const top = 192 - 100 * size;
  return `<svg viewBox="0 0 240 220" role="img" aria-label="${st.name}"><ellipse cx="120" cy="198" rx="95" ry="17" fill="#8fc08a"/>
  <g class="sway"><path d="M113 196q8-40 2-${100 * size}h10q-6 ${60 * size} 4 ${100 * size}z" fill="#8a5a3b"/>
  <path d="M119 ${top + 30 * size}q-30-8-${52 * size}-${36 * size}M121 ${top + 24 * size}q30-6 ${54 * size}-${34 * size}M119 ${top + 12}q-4-24-${18 * size}-${40 * size}M121 ${top + 8}q8-22 ${22 * size}-${42 * size}" stroke="#8a5a3b" stroke-width="${5 * size}" fill="none" stroke-linecap="round"/>${crown}
  ${i === 5 ? [[80, 80], [150, 70], [170, 112], [100, 120]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="6" fill="#ff7d6b"/>`).join("") : ""}</g></svg>`;
}
const SAMPLE_ART = ["linear-gradient(#f7c6a0 0 55%,#e98a7a 55% 62%,#6c5b8c 62%)", "linear-gradient(160deg,#cfe4f2 45%,#8aa3bf 46% 65%,#4f6b7a 66%)", "linear-gradient(#bfe0d0 0 40%,#e9b98f 40% 70%,#b5705f 70%)"];
