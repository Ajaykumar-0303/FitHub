// FitHub body map: simple front + back figures with muscle groups highlighted.
// BodyMap.render({ p: ["chest"], s: ["triceps"] }, color, size) -> <div> with two SVGs.
(function () {
  "use strict";
  const NS = "http://www.w3.org/2000/svg";

  // Base silhouette shared by both views.
  const BASE = [
    ["circle", { cx: 50, cy: 15, r: 10 }],
    ["rect", { x: 45, y: 23, width: 10, height: 9, rx: 3 }],
    ["path", { d: "M31 33 Q50 27 69 33 L71 62 Q69 88 63 100 L37 100 Q31 88 29 62 Z" }],
    ["ellipse", { cx: 25, cy: 50, rx: 6.5, ry: 15, transform: "rotate(10 25 50)" }],
    ["ellipse", { cx: 75, cy: 50, rx: 6.5, ry: 15, transform: "rotate(-10 75 50)" }],
    ["ellipse", { cx: 19, cy: 78, rx: 5, ry: 14, transform: "rotate(12 19 78)" }],
    ["ellipse", { cx: 81, cy: 78, rx: 5, ry: 14, transform: "rotate(-12 81 78)" }],
    ["circle", { cx: 15, cy: 95, r: 4 }], ["circle", { cx: 85, cy: 95, r: 4 }],
    ["ellipse", { cx: 42, cy: 126, rx: 9.5, ry: 25 }], ["ellipse", { cx: 58, cy: 126, rx: 9.5, ry: 25 }],
    ["ellipse", { cx: 41, cy: 167, rx: 6.5, ry: 20 }], ["ellipse", { cx: 59, cy: 167, rx: 6.5, ry: 20 }],
    ["ellipse", { cx: 40, cy: 190, rx: 7, ry: 4 }], ["ellipse", { cx: 60, cy: 190, rx: 7, ry: 4 }],
  ];

  const FRONT = {
    shoulders: [["circle", { cx: 31, cy: 37, r: 7 }], ["circle", { cx: 69, cy: 37, r: 7 }]],
    chest: [["path", { d: "M50 37 L50 54 Q42 57 35 51 Q33 42 37 37 Q44 35 50 37 Z" }], ["path", { d: "M50 37 L50 54 Q58 57 65 51 Q67 42 63 37 Q56 35 50 37 Z" }]],
    biceps: [["ellipse", { cx: 25.5, cy: 52, rx: 4.5, ry: 9, transform: "rotate(10 25.5 52)" }], ["ellipse", { cx: 74.5, cy: 52, rx: 4.5, ry: 9, transform: "rotate(-10 74.5 52)" }]],
    forearms: [["ellipse", { cx: 19, cy: 77, rx: 3.8, ry: 10, transform: "rotate(12 19 77)" }], ["ellipse", { cx: 81, cy: 77, rx: 3.8, ry: 10, transform: "rotate(-12 81 77)" }]],
    abs: [["rect", { x: 43.5, y: 58, width: 13, height: 30, rx: 4 }], ["path", { d: "M36 60 L42 62 L42 86 L37 82 Z" }], ["path", { d: "M64 60 L58 62 L58 86 L63 82 Z" }]],
    quads: [["ellipse", { cx: 42, cy: 124, rx: 7.5, ry: 20 }], ["ellipse", { cx: 58, cy: 124, rx: 7.5, ry: 20 }]],
    calves: [["ellipse", { cx: 40, cy: 163, rx: 3.5, ry: 12 }], ["ellipse", { cx: 60, cy: 163, rx: 3.5, ry: 12 }]],
    traps: [["path", { d: "M44 30 L38 34 L45 35 Z" }], ["path", { d: "M56 30 L62 34 L55 35 Z" }]],
  };
  const BACK = {
    traps: [["path", { d: "M50 27 L38 34 L46 46 L50 48 L54 46 L62 34 Z" }]],
    reardelts: [["circle", { cx: 31, cy: 37, r: 6.5 }], ["circle", { cx: 69, cy: 37, r: 6.5 }]],
    shoulders: [["circle", { cx: 31, cy: 37, r: 6.5 }], ["circle", { cx: 69, cy: 37, r: 6.5 }]],
    triceps: [["ellipse", { cx: 25.5, cy: 51, rx: 4.5, ry: 10, transform: "rotate(10 25.5 51)" }], ["ellipse", { cx: 74.5, cy: 51, rx: 4.5, ry: 10, transform: "rotate(-10 74.5 51)" }]],
    forearms: [["ellipse", { cx: 19, cy: 77, rx: 3.8, ry: 10, transform: "rotate(12 19 77)" }], ["ellipse", { cx: 81, cy: 77, rx: 3.8, ry: 10, transform: "rotate(-12 81 77)" }]],
    midback: [["path", { d: "M44 46 L50 49 L56 46 L56 62 L44 62 Z" }]],
    lats: [["path", { d: "M34 44 Q40 46 44 50 L45 72 Q38 70 34 62 Z" }], ["path", { d: "M66 44 Q60 46 56 50 L55 72 Q62 70 66 62 Z" }]],
    lowerback: [["rect", { x: 44, y: 66, width: 12, height: 22, rx: 4 }]],
    glutes: [["ellipse", { cx: 43, cy: 103, rx: 8.5, ry: 9 }], ["ellipse", { cx: 57, cy: 103, rx: 8.5, ry: 9 }]],
    hamstrings: [["ellipse", { cx: 42, cy: 131, rx: 7, ry: 16 }], ["ellipse", { cx: 58, cy: 131, rx: 7, ry: 16 }]],
    calves: [["ellipse", { cx: 41, cy: 162, rx: 5.5, ry: 12 }], ["ellipse", { cx: 59, cy: 162, rx: 5.5, ry: 12 }]],
  };

  const NAMES = { chest: "Chest", shoulders: "Shoulders", reardelts: "Rear delts", biceps: "Biceps", triceps: "Triceps", forearms: "Forearms", abs: "Abs & core", traps: "Traps", lats: "Lats", midback: "Mid back", lowerback: "Lower back", glutes: "Glutes", quads: "Quads", hamstrings: "Hamstrings", calves: "Calves", cardio: "Cardio" };

  function figure(map, t, color, label) {
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", "0 0 100 198"); svg.setAttribute("class", "fig"); svg.setAttribute("aria-hidden", "true");
    const add = (tag, attrs, fill, op) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); e.setAttribute("fill", fill); if (op) e.setAttribute("fill-opacity", op); svg.appendChild(e); };
    BASE.forEach(([tag, a]) => add(tag, a, "var(--body-base)"));
    for (const key in map) {
      const lvl = t.p.includes(key) ? 1 : t.s.includes(key) ? 0.42 : 0;
      map[key].forEach(([tag, a]) => add(tag, a, lvl ? color : "var(--body-muscle)", lvl || null));
    }
    const cap = document.createElementNS(NS, "text"); cap.setAttribute("x", 50); cap.setAttribute("y", 197); cap.setAttribute("text-anchor", "middle"); cap.setAttribute("font-size", "0"); cap.textContent = label; svg.appendChild(cap);
    return svg;
  }

  function merge(list) {
    const p = new Set(), s = new Set();
    list.forEach((t) => { t.p.forEach((m) => p.add(m)); t.s.forEach((m) => s.add(m)); });
    p.forEach((m) => s.delete(m));
    return { p: [...p], s: [...s] };
  }

  function render(t, color, size) {
    const wrap = document.createElement("div"); wrap.className = "bodymap " + (size || "");
    wrap.appendChild(figure(FRONT, t, color, "Front")); wrap.appendChild(figure(BACK, t, color, "Back"));
    const names = t.p.filter((m) => m !== "cardio").map((m) => NAMES[m]);
    wrap.setAttribute("role", "img"); wrap.setAttribute("aria-label", "Muscles worked: " + (names.join(", ") || "cardio"));
    if (t.p.includes("cardio")) { const h = document.createElement("span"); h.className = "cardio-badge"; h.textContent = "❤ Cardio"; wrap.appendChild(h); }
    return wrap;
  }

  window.BodyMap = { render, merge, NAMES };
})();
