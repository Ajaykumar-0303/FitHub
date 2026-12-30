(function () {
  "use strict";
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const clear = (n) => { while (n.firstChild) n.removeChild(n.firstChild); };
  const r0 = (n) => Math.round(Number(n) || 0);
  const fmt = (n, d) => (n == null || n === "" || isNaN(n) ? "–" : Number(n).toLocaleString("en-IN", { maximumFractionDigits: d || 0 }));
  const istToday = () => { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }; // the phone's own date
  const dayOfWeek = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d).getDay(); };
  const niceDate = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d).toLocaleDateString("en-IN", { day: "numeric", month: "short" }); };
  function msg(id, text, ok) { const m = $(id); m.textContent = text || ""; m.className = "msg " + (text ? (ok ? "ok" : "err") : ""); }

  async function api(path, opts) {
    const o = Object.assign({ headers: {} }, opts || {}); o.headers["x-client-date"] = istToday();
    if (o.body && typeof o.body !== "string") { o.body = JSON.stringify(o.body); o.headers["content-type"] = "application/json"; }
    const res = await fetch(path.replace(/^\//, ""), o); // relative, so the app also works under /fithub/
    const data = await res.json().catch(() => ({}));
    if (res.status === 401 && path !== "/api/login") { showLogin(); throw new Error(data.error || "Please log in."); }
    if (!res.ok) throw new Error(data.error || "Something went wrong.");
    return data;
  }

  const cache = { plan: null, day: null, user: null };

  // ---------- navigation ----------
  const TITLES = { today: "Today", workout: "Workout", food: "Food", body: "Body", coach: "Coach", profile: "Profile" };
  const loaders = {};
  function go(name) {
    $$("[data-screen]").forEach((s) => (s.hidden = s.dataset.screen !== name));
    $$(".tabs button").forEach((b) => b.classList.toggle("on", b.dataset.go === name));
    $("#title").textContent = TITLES[name];
    window.scrollTo(0, 0);
    if (loaders[name]) loaders[name]().catch((e) => console.warn(e));
    try { history.replaceState(null, "", "#" + name); } catch (e) {}
  }
  document.addEventListener("click", (e) => { const b = e.target.closest("[data-go]"); if (b) go(b.dataset.go); });
  $("#profileBtn").addEventListener("click", () => go("profile"));

  // ---------- login ----------
  function setUser(u) { cache.user = u; cache.diet = undefined; $("#whoami").textContent = u ? "Hi, " + u.charAt(0).toUpperCase() + u.slice(1) : ""; $("#avatar").textContent = u ? u.charAt(0).toUpperCase() : "A"; renderStrip(); }
  function showLogin() { $("#login").hidden = false; $("#main").hidden = true; }
  function showMain() { $("#login").hidden = true; $("#main").hidden = false; const h = (location.hash || "").slice(1); go(TITLES[h] ? h : "today"); }
  $("#loginForm").addEventListener("submit", async (e) => {
    e.preventDefault(); msg("#loginMsg", "");
    try { const d = await api("/api/login", { method: "POST", body: { user: $("#who").value, password: $("#pw").value } }); $("#pw").value = ""; setUser(d.user); showMain(); }
    catch (err) { msg("#loginMsg", err.message); }
  });
  $("#logoutBtn").addEventListener("click", async () => { await api("/api/logout", { method: "POST" }).catch(() => {}); setUser(null); showLogin(); });

  // ---------- TODAY ----------
  ["#ciEnergy", "#ciMood", "#ciStress"].forEach((id) => { const s = $(id); s.appendChild(el("option", null, "–")).value = ""; for (let i = 1; i <= 5; i++) { const o = el("option", null, String(i)); o.value = i; s.appendChild(o); } });
  function setBar(bar, txt, val, target, unit) {
    const pct = target ? Math.min(100, (val / target) * 100) : 0;
    bar.style.width = pct + "%"; bar.classList.toggle("over", !!target && val > target * 1.1);
    txt.textContent = target ? `${fmt(val)} / ${fmt(target)} ${unit}` : `${fmt(val)} ${unit}`;
  }

  // ---------- calories burned (estimate: MET x body weight x time) ----------
  const CARDIO_MET = { "Incline treadmill walk": 6.5, "Cycling": 7, "Cross-trainer": 5.5, "Flat easy walk": 3.5, "Backward treadmill walk": 4, "Farmer's carry": 5 };
  const bodyKg = () => cache.bw || 70;
  const restMin = (r) => { const m = String(r || "").match(/([\d.]+)(?:-([\d.]+))?\s*(min|s)\b/); if (!m) return 1; const v = (+m[1] + (m[2] ? +m[2] : +m[1])) / 2; return m[3] === "s" ? v / 60 : v; };
  const firstNum = (t) => { const m = String(t || "").match(/([\d.]+)(?:-([\d.]+))?/); return m ? (+m[1] + (m[2] ? +m[2] : +m[1])) / 2 : 0; };
  // kcal for `n` sets of a strength exercise, or `n` minutes of cardio
  function burnOf(ex, n) {
    if (!ex || !n) return 0;
    if (CARDIO_MET[ex.exercise]) return CARDIO_MET[ex.exercise] * bodyKg() * (n / 60);
    return 5 * bodyKg() * (n * (0.75 + restMin(ex.rest))) / 60;
  }
  const findEx = (name) => { const P = cache.plan && cache.plan.plan; if (!P) return null; for (const k of P.order || []) { const x = P.days[k].find((y) => y.exercise === name); if (x) return x; } return null; };
  const r5 = (v) => Math.round(v / 5) * 5;
  function plannedBurn(day) { const P = cache.plan && cache.plan.plan; if (!P || !P.days[day]) return 0; return P.days[day].filter((x) => !x.optional && !x.finisher && !x.alt).reduce((a, x) => a + burnOf(x, x.sets), 0); }
  // burn of the sets saved in workouts on a date
  function savedBurn(date) {
    let tot = 0;
    (cache.hist || []).filter((w) => w.date === date).forEach((w) => {
      const by = {}; w.sets.forEach((x) => { (by[x.exercise] = by[x.exercise] || []).push(x); });
      Object.entries(by).forEach(([name, ss]) => { const ex = findEx(name); if (!ex) return; tot += burnOf(ex, CARDIO_MET[name] ? ss.reduce((a, x) => a + (+x.reps || 0), 0) : ss.length); });
    });
    return tot;
  }
  // live estimate from the boxes on the Workout screen (includes what is already saved)
  function updateBurn() {
    const box = $("#burnCard"); if (!box || !cache.day || !cache.plan) return;
    let tot = 0, done = 0, all = 0;
    $$("#exList .ex").forEach((d) => {
      if (d.hidden) return;
      const ex = findEx(d.dataset.ex); const rs = $$(".r", d);
      const n = CARDIO_MET[d.dataset.ex] ? rs.reduce((a, r) => a + (+r.value || 0), 0) : rs.filter((r) => r.value !== "").length;
      const k = burnOf(ex, n); tot += k;
      const chip = $(".exburn", d); if (chip) chip.textContent = k ? "🔥 ~" + r5(k) + " kcal" : "";
      if (ex && !ex.optional) { all++; if (n) done++; }
    });
    const plan = plannedBurn(cache.day);
    box.hidden = false;
    $("#burnNow").textContent = r5(tot); $("#burnPlan").textContent = r5(plan) || "–";
    $("#burnBar").style.width = plan ? Math.min(100, (tot / plan) * 100) + "%" : "0%";
    $("#burnSaved").textContent = all ? `${done} of ${all} exercises logged` : "";
    $("#burnNote").textContent = `Estimate for ${fmt(bodyKg())} kg body weight. It updates as you fill in sets and keeps your saved sets. Add the optional exercises and treadmill to burn more.`;
  }
  function toast(t) {
    let b = $("#toast"); if (!b) { b = el("div"); b.id = "toast"; document.body.appendChild(b); }
    b.textContent = t; b.className = "show"; clearTimeout(b._t); b._t = setTimeout(() => (b.className = ""), 3500);
  }
  // ---------- date strip in the header (tap a day to open that day's workout) ----------
  const weekStart = () => { const t = istToday(), [y, m, d] = t.split("-").map(Number), base = Date.UTC(y, m - 1, d); return base - ((new Date(base).getUTCDay() + 6) % 7) * 86400000 + (cache.weekOffset || 0) * 7 * 86400000; };
  const weekLabel = () => { const mon = weekStart(), sun = mon + 6 * 86400000, f = (t) => niceDate(new Date(t).toISOString().slice(0, 10)); return (cache.weekOffset || 0) === 0 ? "This week" : (cache.weekOffset === -1 ? "Last week" : f(mon) + " – " + f(sun)); };
  function renderStrip() {
    const box = $("#dateStrip"); if (!box) return; clear(box);
    const today = istToday(), monday = weekStart(), done = new Set([...(cache.done || []), ...(cache.hist || []).map((w) => w.date)]);
    const nav = el("div", "weeknav");
    const prev = el("button", "wnb", "‹"); prev.type = "button"; prev.setAttribute("aria-label", "Previous week"); prev.onclick = () => { cache.weekOffset = (cache.weekOffset || 0) - 1; renderStrip(); if (cache.plan && cache.today) renderActive(cache.today); };
    const next = el("button", "wnb", "›"); next.type = "button"; next.setAttribute("aria-label", "Next week"); next.disabled = (cache.weekOffset || 0) >= 0; next.onclick = () => { cache.weekOffset = Math.min(0, (cache.weekOffset || 0) + 1); renderStrip(); if (cache.plan && cache.today) renderActive(cache.today); };
    nav.appendChild(prev); nav.appendChild(el("span", "wlabel", weekLabel() + (cache.weekOffset ? " · tap a day to log it" : ""))); nav.appendChild(next); box.appendChild(nav);
    const grid = el("div", "dsgrid");
    ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].forEach((lab, i) => {
      const dt = new Date(monday + i * 86400000), ds = dt.toISOString().slice(0, 10);
      const b = el("button", "ds" + (ds === today ? " on" : "") + (done.has(ds) ? " done" : "") + (ds > today ? " future" : "")); b.type = "button";
      b.appendChild(el("span", null, lab)); b.appendChild(el("b", null, String(dt.getUTCDate()))); b.setAttribute("aria-label", lab + " " + dt.getUTCDate());
      b.onclick = () => { if (ds > today) return; cache.pendingDate = ds; go("workout"); };
      grid.appendChild(b);
    });
    box.appendChild(grid);
  }
  // ---------- week strip ----------
  function renderWeek(d) {
    const box = $("#weekDots"); clear(box);
    const today = d.today || istToday();
    const [y, m, dd] = today.split("-").map(Number);
    const base = Date.UTC(y, m - 1, dd);
    const wd = new Date(base).getUTCDay(); // 0 = Sunday
    const monday = base - ((wd + 6) % 7) * 86400000;
    const done = new Set((d.workouts || []).map((w) => w.date)); cache.done = done; renderStrip();
    let n = 0;
    ["M", "T", "W", "T", "F", "S", "S"].forEach((lab, i) => {
      const ds = new Date(monday + i * 86400000).toISOString().slice(0, 10);
      const isDone = done.has(ds); if (isDone) n++;
      const cell = el("div", "wd" + (isDone ? " done" : "") + (ds === today ? " today" : "") + (i === 6 ? " rest" : ""));
      cell.appendChild(el("i", null, isDone ? "✓" : i === 6 ? "😴" : ""));
      cell.appendChild(el("span", null, lab)); box.appendChild(cell);
    });
    $("#weekTxt").textContent = `${n} of 6 workouts`;
  }

  // ---------- water schedule (saved on this device) ----------
  const water = { slots: [], litres: 0 };
  const waterKey = () => `fh_water_${cache.user || ""}_${istToday()}`;
  const fmtTime = (mins) => { const h = Math.floor(mins / 60), m = mins % 60; return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`; };
  const nowMins = () => { const t = new Date(Date.now() + (330 + new Date().getTimezoneOffset()) * 60000); return t.getHours() * 60 + t.getMinutes(); };
  function renderWater(t) {
    water.litres = (t && t.water_l) || 2.5;
    const glasses = Math.max(6, Math.min(14, Math.round(water.litres / 0.25)));
    const start = 7 * 60, end = 21 * 60;
    water.slots = Array.from({ length: glasses }, (_, i) => Math.round((start + ((end - start) * i) / (glasses - 1)) / 5) * 5);
    paintWater();
  }
  function paintWater() {
    const done = new Set(JSON.parse(localStorage.getItem(waterKey()) || "[]"));
    const box = $("#waterSlots"); clear(box);
    const now = nowMins();
    const dueIdx = water.slots.findIndex((s, i) => s <= now && !done.has(i));
    water.slots.forEach((s, i) => {
      const b = el("button", "slot" + (done.has(i) ? " done" : i === dueIdx ? " due" : ""), fmtTime(s)); b.type = "button";
      b.setAttribute("aria-pressed", done.has(i));
      b.onclick = () => { done.has(i) ? done.delete(i) : done.add(i); localStorage.setItem(waterKey(), JSON.stringify([...done])); paintWater(); };
      box.appendChild(b);
    });
    const drunk = done.size * 0.25;
    $("#waterBar").style.width = Math.min(100, (drunk / water.litres) * 100) + "%";
    $("#waterTxt").textContent = `${fmt(drunk, 2)} / ${fmt(water.litres, 1)} L · ${done.size}/${water.slots.length} glasses`;
    const next = water.slots.findIndex((s, i) => !done.has(i) && s >= now);
    $("#waterNext").textContent = done.size >= water.slots.length ? "🎉 Goal reached. Well done!" : dueIdx >= 0 ? `Time for a glass (${fmtTime(water.slots[dueIdx])}). Tap it when done.` : next >= 0 ? `Next glass at ${fmtTime(water.slots[next])}.` : "Day's slots are over. Tap any you've had.";
    $("#waterNote").textContent = "Each glass is about 250 ml. Ticks are saved on this phone only.";
    $("#waterRemind").checked = localStorage.getItem("fh_water_remind") === "1" && "Notification" in window && Notification.permission === "granted";
  }
  $("#waterRemind").addEventListener("change", async (e) => {
    if (!e.target.checked) { localStorage.setItem("fh_water_remind", "0"); return; }
    if (!("Notification" in window)) { e.target.checked = false; $("#waterNote").textContent = "This browser can't show reminders. Use the schedule above."; return; }
    const p = Notification.permission === "granted" ? "granted" : await Notification.requestPermission();
    if (p !== "granted") { e.target.checked = false; $("#waterNote").textContent = "Notifications are blocked for this site, so reminders can't show."; return; }
    localStorage.setItem("fh_water_remind", "1"); $("#waterNote").textContent = "Reminders show only while FitHub is open in the browser or app.";
  });
  setInterval(() => {
    if (!water.slots.length) return paintWater();
    paintWater();
    if (localStorage.getItem("fh_water_remind") !== "1" || !("Notification" in window) || Notification.permission !== "granted") return;
    const done = new Set(JSON.parse(localStorage.getItem(waterKey()) || "[]")); const now = nowMins();
    const sent = new Set(JSON.parse(sessionStorage.getItem("fh_water_sent") || "[]"));
    water.slots.forEach((s, i) => { if (s <= now && now - s < 20 && !done.has(i) && !sent.has(i)) { sent.add(i); try { new Notification("💧 Time for water", { body: `Have a glass of water (${fmtTime(s)}).` }); } catch (_) {} } });
    sessionStorage.setItem("fh_water_sent", JSON.stringify([...sent]));
  }, 60000);

  function renderSummary(d, t) {
    const today = d.today || istToday(), P = cache.plan.plan, key = P.oneoff && P.oneoff.date === today ? "oneoff" : P.week[dayOfWeek(today)];
    const burned = savedBurn(today), planned = key ? plannedBurn(key) : 0;
    $("#sumDate").textContent = niceDate(today);
    $("#sumEaten").textContent = fmt(d.todayFood.kcal); $("#sumEatenT").textContent = t.kcal ? fmt(t.kcal) : "–";
    $("#sumBurn").textContent = r5(burned); $("#sumBurnT").textContent = key ? r5(planned) : "rest day";
    const [ty, tm, td] = today.split("-").map(Number), tb = Date.UTC(ty, tm - 1, td), mon = new Date(tb - ((new Date(tb).getUTCDay() + 6) % 7) * 86400000).toISOString().slice(0, 10);
    $("#sumWk").textContent = new Set((d.workouts || []).filter((w) => w.date >= mon && w.date <= today).map((w) => w.date)).size;
    const r = $("#burnReminder");
    if (!key) r.textContent = "Rest day: a light walk is enough. Recovery builds muscle.";
    else if (!burned) r.textContent = `Reminder: today's ${P.labels[key].split(" · ")[1]} workout burns about ${r5(planned)} kcal. Log your sets as you go.`;
    else if (burned < planned * 0.9) r.textContent = `You have burned about ${r5(burned)} of ${r5(planned)} kcal. Keep going!`;
    else r.textContent = `Workout done: about ${r5(burned)} kcal burned. Great work! Eat protein to recover.`;
    $("#kcalLeft").textContent = t.kcal ? (d.todayFood.kcal > t.kcal ? fmt(d.todayFood.kcal - t.kcal) + " kcal over" : fmt(t.kcal - d.todayFood.kcal) + " kcal left") + (burned ? ` · burned ~${r5(burned)}` : "") : "Set up your profile for a target";
  }
  // this week's workouts with how much of each day you have logged
  function renderActive(d) {
    cache.today = d; const box = $("#activeList"); clear(box); const P = cache.plan.plan, today = istToday(), monday = weekStart();
    $("#activeTitle").textContent = weekLabel() + "'s workouts";
    for (let i = 0; i < 6; i++) {
      const ds = new Date(monday + i * 86400000).toISOString().slice(0, 10), key = P.week[i + 1]; let mains = P.days[key].filter((x) => !x.optional && !x.finisher && !x.alt); if (!mains.length) mains = P.days[key].filter((x) => !x.alt);
      const w = (cache.hist || []).find((x) => x.date === ds && x.day === key);
      const logged = w ? mains.filter((x) => { const names = P.days[key].filter((y) => y.slot === x.slot).map((y) => y.exercise); return w.sets.some((s) => names.includes(s.exercise)); }).length : 0, pct = Math.round((logged / mains.length) * 100);
      const row = el("button", "arow k-" + P.kind[key]); row.type = "button";
      const l = el("div", "atext"); l.appendChild(el("b", null, `${P.weekdays[i + 1]} · ${P.labels[key].split(" · ")[1]}`));
      l.appendChild(el("span", "muted small", pct >= 100 ? "Completed ✓" : pct ? `${pct}% completed` : ds > today ? "Upcoming" : "Not logged · tap to log it"));
      const tr = el("div", "track"); const f = el("div", "fill"); f.style.width = pct + "%"; tr.appendChild(f); l.appendChild(tr);
      row.appendChild(l); row.onclick = () => { if (ds > today) return; cache.pendingDate = ds; go("workout"); }; box.appendChild(row);
    }
  }
  // Aishu: today's whole workout on the Today screen (other logins keep the short card)
  function renderTodayPlan(d, P) {
    const host = $("#todayPlan"); if (!host) return; clear(host);
    if (P.key !== "aishu") { host.hidden = true; return; }
    host.hidden = false;
    const k = d.next, c = el("div", "card");
    const hd = el("div", "row between"); hd.appendChild(el("h2", null, d.restToday ? "😴 Rest day" : "💪 Today's workout")); hd.appendChild(el("span", "muted small", P.labels[k].split(" · ")[1])); c.appendChild(hd);
    if (d.restToday) { c.appendChild(el("p", "small", P.rest.text)); c.appendChild(el("p", "muted small", "Optional: " + P.rest.walk + ". Next up: " + P.labels[k].split(" · ")[1] + ".")); host.appendChild(c); return; }
    c.appendChild(el("p", "muted small", P.focus[k]));
    c.appendChild(stretchCard(P.warmups[k].title, P.warmups[k].items, P.warmups[k].note, false));
    const ol = el("ol", "tplist"); const seen = {};
    P.days[k].forEach((x) => {
      if (seen[x.slot]) return; seen[x.slot] = 1;
      const opts = P.days[k].filter((y) => y.slot === x.slot);
      const li = el("li"); li.appendChild(el("b", null, opts.map((y) => y.exercise).join(" / ")));
      li.appendChild(el("span", "muted small", " " + x.sets + " × " + x.reps + (x.rest && x.rest !== "–" ? " · rest " + x.rest : "")));
      ol.appendChild(li);
    });
    c.appendChild(ol);
    c.appendChild(stretchCard(P.cooldowns[k].title, P.cooldowns[k].items, "", false));
    const b = el("button", null, "Open workout and log sets →"); b.dataset.go = "workout"; c.appendChild(b);
    host.appendChild(c);
  }
  loaders.today = async function () {
    const d = await api("/api/today");
    $("#setupHint").hidden = !!d.targets;
    const t = d.targets || {};
    setBar($("#kcalBar"), $("#kcalTxt"), d.todayFood.kcal, t.kcal, "kcal");
    $("#kcalRing").style.setProperty("--p", t.kcal ? Math.min(100, (d.todayFood.kcal / t.kcal) * 100) : 0);
    $("#kcalBig").textContent = fmt(d.todayFood.kcal); $("#kcalTarget").textContent = t.kcal ? fmt(t.kcal) + " kcal" : "–";
    $("#kcalLeft").textContent = t.kcal ? (d.todayFood.kcal > t.kcal ? fmt(d.todayFood.kcal - t.kcal) + " kcal over" : fmt(t.kcal - d.todayFood.kcal) + " kcal left") : "Set up your profile for a target";
    setBar($("#protBar"), $("#protTxt"), d.todayFood.protein, t.protein, "g");
    setBar($("#carbBar"), $("#carbTxt"), d.todayFood.carbs, t.carbs, "g"); setBar($("#fatBar"), $("#fatTxt"), d.todayFood.fat, t.fat, "g");
    if (d.weights && d.weights[0]) cache.bw = d.weights[0].weight_kg;
    $("#macroTxt").textContent = t.kcal ? `Water goal about ${t.water_l} L today.` : "";
    renderWeek(d); renderWater(t);
    const plan = await api("/api/plan"); cache.plan = plan;
    const P = plan.plan, kind = P.kind[d.next];
    const wdName = wdOf(P, d.next);
    $("#nextCard").className = "card nextcard k-" + kind;
    $("#nextDay").textContent = d.restToday ? `Rest day today · ${wdName}: ${P.labels[d.next].split(" · ")[1]}` : `${wdName} · ${P.labels[d.next]}`;
    $("#nextList").textContent = (d.todayFood.workout ? "✓ Done today – great job! " : "") + (d.restToday ? "Next up: " : "") + P.days[d.next].filter((x) => !x.finisher).map((x) => x.exercise).join(" · ");
    const nm = $("#nextMap"); clear(nm); nm.appendChild(BodyMap.render(BodyMap.merge(P.days[d.next].map((x) => x.targets)), KCOL[kind], "md"));
    renderTodayPlan(d, P);
    renderDiet(d.today || istToday(), d.meals || [], "#todayDiet", loaders.today);
    const hh = await api("/api/workouts").catch(() => null); if (hh) cache.hist = hh.workouts;
    renderSummary(d, t); renderActive(d);
    const w = d.weights[0];
    $("#weightTxt").textContent = w ? `Last: ${w.weight_kg} kg (${niceDate(w.date)})` + (d.weights[1] ? `, ${(w.weight_kg - d.weights[d.weights.length - 1].weight_kg >= 0 ? "+" : "")}${fmt(w.weight_kg - d.weights[d.weights.length - 1].weight_kg, 1)} kg over ${d.weights.length} logs` : "") : "Weigh yourself in the morning, before food.";
    if (d.checkin && d.checkin.date === d.today) { $("#ciSleep").value = d.checkin.sleep_h ?? ""; $("#ciEnergy").value = d.checkin.energy ?? ""; $("#ciMood").value = d.checkin.mood ?? ""; $("#ciStress").value = d.checkin.stress ?? ""; $("#ciNote").value = d.checkin.note || ""; }
  };
  $("#quickWeightBtn").addEventListener("click", async () => {
    const v = $("#quickWeight").value; if (!v) return;
    await api("/api/body", { method: "POST", body: { weight_kg: v } }); $("#quickWeight").value = ""; loaders.today();
  });
  $("#ciBtn").addEventListener("click", async () => {
    try { await api("/api/checkin", { method: "POST", body: { sleep_h: $("#ciSleep").value, energy: $("#ciEnergy").value, mood: $("#ciMood").value, stress: $("#ciStress").value, note: $("#ciNote").value } }); msg("#ciMsg", "Saved.", true); }
    catch (e) { msg("#ciMsg", e.message); }
  });

  // ---------- meal estimate (shared by Today and Food) ----------
  function estimateBox(box, data, onSaved, mealTypeFn) {
    clear(box);
    const wrap = el("div", "est");
    const tbl = el("table"); const hr = el("tr"); ["Item", "kcal", "P", "C", "F"].forEach((h) => hr.appendChild(el("th", null, h))); tbl.appendChild(hr);
    const rows = data.items.map((it) => {
      const tr = el("tr");
      const cells = [["name", "text"], ["kcal", "number"], ["protein", "number"], ["carbs", "number"], ["fat", "number"]].map(([k, type]) => {
        const td = el("td"); const inp = el("input"); inp.type = type; inp.value = it[k]; if (type === "number") inp.inputMode = "decimal"; inp.dataset.k = k; td.appendChild(inp); tr.appendChild(td); return inp;
      });
      tbl.appendChild(tr); return cells;
    });
    wrap.appendChild(tbl);
    wrap.appendChild(el("p", "muted small", data.note || "Check and edit before saving."));
    const fav = el("input"); fav.placeholder = "Save as favourite (optional name)"; wrap.appendChild(fav);
    const save = el("button", null, "Save to log"); wrap.appendChild(save);
    const cancel = el("button", "secondary", "Discard"); cancel.style.marginLeft = "8px"; wrap.appendChild(cancel);
    cancel.onclick = () => clear(box);
    save.onclick = async () => {
      const items = rows.map((cells) => { const o = {}; cells.forEach((i) => (o[i.dataset.k] = i.type === "number" ? Number(i.value) : i.value)); return o; });
      save.disabled = true;
      try { await api("/api/meals", { method: "POST", body: { items, meal: mealTypeFn ? mealTypeFn() : guessMeal(), source: "ai", date: $("#foodDate").value || undefined, saveAsFood: fav.value.trim() || undefined } }); clear(box); onSaved(); }
      catch (e) { save.disabled = false; alert(e.message); }
    };
    box.appendChild(wrap);
  }
  function guessMeal() { const h = new Date(Date.now() + (330 + new Date().getTimezoneOffset()) * 60000).getHours(); return h < 11 ? "Breakfast" : h < 16 ? "Lunch" : h < 19 ? "Snack" : "Dinner"; }
  async function runEstimate(input, btn, box, onSaved, mealTypeFn) {
    const text = input.value.trim(); if (!text) return;
    btn.disabled = true; btn.textContent = "…"; clear(box); box.appendChild(el("p", "muted small", "Estimating…"));
    try { const d = await api("/api/food/estimate", { method: "POST", body: { text } }); input.value = ""; estimateBox(box, d, onSaved, mealTypeFn); }
    catch (e) { clear(box); box.appendChild(el("p", "msg err", e.message)); }
    finally { btn.disabled = false; btn.textContent = btn.dataset.label; }
  }
  $("#quickMealBtn").dataset.label = "Add"; $("#estimateBtn").dataset.label = "Estimate";
  $("#quickMealBtn").addEventListener("click", () => runEstimate($("#quickMeal"), $("#quickMealBtn"), $("#quickEstimate"), loaders.today));
  $("#quickMeal").addEventListener("keydown", (e) => { if (e.key === "Enter") $("#quickMealBtn").click(); });

  // ---------- WORKOUT ----------
  const KCOL = { push: "#e11d48", pull: "#2563eb", legs: "#d97706", lower: "#d97706", upper: "#e11d48", cardio: "#0d9488" };
  const KNAME = { push: "Push", pull: "Pull", legs: "Legs", lower: "Lower", upper: "Upper", cardio: "Cardio" };
  const yt = (q) => "https://www.youtube.com/results?search_query=" + encodeURIComponent(q);
  const wdOf = (P, k) => (k === "oneoff" && P.oneoff ? P.oneoff.weekday : P.weekdays[P.week.indexOf(k)]);
  const todayKey = () => (cache.plan.restToday ? null : cache.plan.next);
  function renderPicker() {
    const P = cache.plan.plan, box = $("#dayPicker"); clear(box);
    P.order.forEach((k) => {
      const b = el("button", "dchip k-" + P.kind[k]); b.setAttribute("role", "tab"); b.dataset.day = k;
      b.appendChild(el("span", "dnum", P.weekdays[P.week.indexOf(k)].slice(0, 3)));
      b.appendChild(el("b", null, KNAME[P.kind[k]]));
      if (k === todayKey()) b.appendChild(el("span", "dnext", "Today"));
      b.onclick = () => renderDay(k);
      box.appendChild(b);
    });
    if (P.oneoff) {
      const o = el("button", "dchip k-pull"); o.setAttribute("role", "tab"); o.dataset.day = "oneoff";
      o.appendChild(el("span", "dnum", P.oneoff.weekday.slice(0, 3) + " " + niceDate(P.oneoff.date)));
      o.appendChild(el("b", null, "Pull+Legs"));
      o.appendChild(el("span", "dnext", todayKey() === "oneoff" ? "Today" : "One-off"));
      o.onclick = () => renderDay("oneoff");
      box.appendChild(o);
    }
    const r = el("button", "dchip rest"); r.setAttribute("role", "tab"); r.dataset.rest = "1";
    r.appendChild(el("span", "dnum", "Sun")); r.appendChild(el("b", null, "Rest")); r.appendChild(el("span", "dnext", cache.plan.restToday ? "Today" : "😴 recover"));
    r.onclick = renderRest;
    box.appendChild(r);
  }
  // list of warm-up or cool-down moves, with a small start/end photo where one exists
  function stretchCard(title, items, note, open) {
    const st = el("details", "card stretch"); st.appendChild(el("summary", null, "🧘 " + title));
    const ul = el("ol", "mvlist");
    items.forEach((m) => {
      const li = el("li", "mv");
      if (m.demo) { const dm = el("span", "mvpic"); [0, 1].forEach((n) => { const im = el("img"); im.src = "https://cdn.jsdelivr.net/gh/yuhonas/free-exercise-db@main/exercises/" + m.demo + "/" + n + ".jpg"; im.alt = m.name; im.loading = "lazy"; im.onerror = () => { if (!n) dm.remove(); else im.remove(); }; dm.appendChild(im); }); li.appendChild(dm); }
      const tx = el("span", "mvtx"); tx.appendChild(el("b", null, m.name)); tx.appendChild(el("span", "muted small", m.how)); li.appendChild(tx);
      ul.appendChild(li);
    });
    st.appendChild(ul); if (note) st.appendChild(el("p", "muted small", note));
    return st;
  }
  const tipsKey = (day) => `fh_tips_${cache.user || ""}_${istToday()}_${day}`;
  function showTips(day) {
    cache.tipsDay = day; $("#tipsCard").hidden = !day;
    const saved = day && localStorage.getItem(tipsKey(day));
    $("#tipsText").textContent = saved || "Personal advice for this workout, based on your goal and last sets.";
    $("#tipsBtn").textContent = saved ? "Refresh" : "Get tips";
  }
  $("#tipsBtn").addEventListener("click", async () => {
    const day = cache.tipsDay; if (!day) return;
    const b = $("#tipsBtn"); b.disabled = true; b.textContent = "Thinking…"; $("#tipsText").textContent = "Your trainer is reading your last sets…";
    try { const r = await api("/api/workout-tips", { method: "POST", body: { day } }); localStorage.setItem(tipsKey(day), r.tips); $("#tipsText").textContent = r.tips; b.textContent = "Refresh"; }
    catch (e) { $("#tipsText").textContent = e.message; b.textContent = "Try again"; }
    finally { b.disabled = false; }
  });
  function renderRest() {
    cache.day = null;
    const P = cache.plan.plan;
    $$("#dayPicker .dchip").forEach((b) => { const on = b.classList.contains("rest"); b.classList.toggle("on", on); b.setAttribute("aria-selected", on); if (on) b.scrollIntoView({ block: "nearest", inline: "center" }); });
    $("#dayHero").className = "hero k-rest";
    $("#heroDay").textContent = "Sunday";
    $("#heroTitle").textContent = "Rest day";
    $("#heroFocus").textContent = "Recovery is when your muscles grow. Sleep well, eat enough protein and take a light walk. Monday is " + P.labels[P.week[1]].split(" · ")[1] + " day.";
    clear($("#heroChips")); clear($("#heroMap"));
    clear($("#exList"));
    if (P.rest) { $("#heroFocus").textContent = P.rest.text + " Monday is " + P.labels[P.week[1]].split(" · ")[1] + "."; const b = $("#exList"); const c = el("div", "card"); c.appendChild(el("h3", null, "🚶 Optional walk")); c.appendChild(el("p", "muted small", P.rest.walk)); b.appendChild(c); b.appendChild(stretchCard("Gentle mobility", P.rest.mobility, "Mild pull, never pain. Breathe slowly and do not bounce.", true)); }
    $("#saveCard").hidden = true; showTips(null); $("#loggedCard").hidden = true;
  }
  // What to type in the kg box for each kind of exercise.
  function weightHint(ex) {
    const n = ex.exercise;
    if (ex.finisher) return "";
    if (/^(Plank|Dead bug|Hanging knee raise|Incline push-up|Glute bridge|Side plank|Reverse crunch|Standing side leg raise|Decline bench crunch)$/.test(n)) return "Bodyweight exercise: leave kg empty (add a number only if you hold extra weight).";
    if (n === "Assisted pull-up") return "kg = the assistance on the stack. Less assistance = harder.";
    if (n === "One-arm dumbbell row") return "kg = the dumbbell in your working hand.";
    if (/^(Goblet squat|Overhead dumbbell triceps extension)$/.test(n)) return "kg = the one dumbbell you hold with both hands.";
    if (isPair(n)) return "Left and right = the weight of each dumbbell. Same weight in both hands? Fill only the left box.";
    if (/^(Barbell|Incline barbell|Smith machine|Romanian deadlift)/.test(n)) return "kg = total on the bar: plates plus the bar.";
    if (/^(Leg press|Hack squat|T-bar row|Plate-loaded)/.test(n)) return "kg = the plates you load (not the machine's own weight).";
    return "kg = the weight on the pin (stack) or the cable setting.";
  }
  // Exercises done with one dumbbell in each hand get a left and a right weight box.
  const isPair = (n) => (/dumbbell/i.test(n) && !/^(One-arm|Overhead)/i.test(n)) || /^(Hammer curl|Reverse lunge|Bulgarian split squat)$/.test(n);
  const choiceKey = (day, slot) => `fh_choice_${cache.user || ""}_${$("#woDate").value || istToday()}_${day}_${slot}`; // your tap is remembered per date
  function selectChoice(wrap, idx, persist) {
    const cards = $$(".ex", wrap); cards.forEach((c, i) => (c.hidden = i !== idx));
    $$(".copt", wrap).forEach((b, i) => b.classList.toggle("on", i === idx));
    if (persist) { try { localStorage.setItem(choiceKey(cache.day, wrap.dataset.slot), String(idx)); } catch (_) {} updateBurn(); }
  }
  function renderDay(day) {
    cache.day = day;
    const P = cache.plan.plan, kind = P.kind[day], col = KCOL[kind], exs = P.days[day];
    $("#saveCard").hidden = false;
    $$("#dayPicker .dchip").forEach((b) => { const on = b.dataset.day === day; b.classList.toggle("on", on); b.setAttribute("aria-selected", on); if (on) b.scrollIntoView({ block: "nearest", inline: "center" }); });
    $("#dayHero").className = "hero k-" + kind;
    { const dd = $("#woDate").value || istToday(); $("#heroDay").textContent = wdOf(P, day) + " " + niceDate(dd) + " · " + P.labels[day].split(" · ")[0] + (dd === istToday() ? " · today" : ""); }
    $("#heroTitle").textContent = KNAME[kind] + " day";
    $("#heroFocus").textContent = P.focus[day] + (P.key === "aishu" ? "" : ` · ${exs.filter((x) => !x.finisher && !x.optional && !x.alt).length} exercises + optional + walk`);
    const all = BodyMap.merge(exs.map((x) => x.targets));
    const hc = $("#heroChips"); clear(hc); all.p.forEach((m) => hc.appendChild(el("span", "mchip", BodyMap.NAMES[m])));
    const hm = $("#heroMap"); clear(hm); hm.appendChild(BodyMap.render(all, col, "lg"));
    showTips(day);
    const box = $("#exList"); clear(box);
    if (P.warmups && P.warmups[day]) {
      const wu = P.warmups[day];
      box.appendChild(stretchCard(wu.title, wu.items, wu.note, true));
    } else {
      const st = el("details", "card stretch"); st.appendChild(el("summary", null, "🧘 Warm-up stretches · head to toe (about 5 min)"));
      const stl = el("ol"); P.stretches.forEach((s) => { const li = el("li", null, s.name + " – "); li.appendChild(el("span", null, s.how)); stl.appendChild(li); });
      st.appendChild(stl); st.appendChild(el("p", "muted small", "Easy and controlled, no pain. Then 2 light sets of your first exercise."));
      const sv = el("a", "video", "▶ Watch a head-to-toe stretch routine"); sv.href = yt("head to toe dynamic warm up stretches before gym"); sv.target = "_blank"; sv.rel = "noopener noreferrer"; st.appendChild(sv);
      box.appendChild(st);
    }
    let num = 0, wrap = null;
    exs.forEach((ex, idx) => {
      const last = cache.plan.last[ex.exercise];
      const d = el("div", "card ex k-" + kind + (ex.optional ? " optional" : "")); d.dataset.ex = ex.exercise;
      const top = el("div", "ex-top");
      const info = el("div", "ex-info");
      info.appendChild(el("span", "num", ex.finisher ? "🏃" : ex.optional ? "+" : String(ex.alt ? num : ++num))); d.dataset.alt = ex.alt ? "1" : "";
      const h3 = el("h3", null, ex.exercise);
      if (ex.optional) h3.appendChild(el("span", "badge", "Optional"));
      if (ex.finisher) h3.appendChild(el("span", "badge fin", "Finish"));
      info.appendChild(h3);
      const pills = el("div", "pills");
      pills.appendChild(el("span", "pill strong", `${ex.sets} × ${ex.reps}`));
      pills.appendChild(el("span", "pill exburn", ""));
      if (ex.rest && ex.rest !== "–") pills.appendChild(el("span", "pill", "⏱ " + ex.rest));
      info.appendChild(pills);
      const names = ex.targets.p.map((m) => BodyMap.NAMES[m]).join(" · ");
      info.appendChild(el("div", "mlist", names + (ex.targets.s.length ? " (+ " + ex.targets.s.map((m) => BodyMap.NAMES[m].toLowerCase()).join(", ") + ")" : "")));
      top.appendChild(info);
      top.appendChild(BodyMap.render(ex.targets, col, "sm"));
      d.appendChild(top);
      const vis = el("div", "visual");
      if (ex.demo) {
        const dm = el("div", "demo");
        [0, 1].forEach((n) => { const im = el("img"); im.src = "https://cdn.jsdelivr.net/gh/yuhonas/free-exercise-db@main/exercises/" + ex.demo + "/" + n + ".jpg"; im.alt = n ? ex.exercise + " end position" : ex.exercise + " start position"; im.loading = "lazy"; im.decoding = "async"; im.onerror = () => { if (!n) dm.remove(); else im.remove(); }; dm.appendChild(im); });
        dm.appendChild(el("span", "cap", "Demo"));
        vis.appendChild(dm);
      }
      const eq = (EX_PICS[ex.exercise] || []).slice(0, 2);
      if (eq.length) {
        const mc = el("div", "mcol"); mc.style.gridTemplateRows = "repeat(" + eq.length + ", 1fr)";
        eq.forEach((q) => { const a = el("a", "mtile"); a.href = "equipment/" + q.pic + ".jpg"; a.target = "_blank"; a.rel = "noopener"; const im = el("img"); im.src = "equipment/" + q.pic + ".jpg"; im.alt = q.name; im.loading = "lazy"; a.appendChild(im); a.appendChild(el("span", "cap", q.name)); mc.appendChild(a); });
        vis.appendChild(mc);
      }
      if (vis.children.length) d.appendChild(vis);
      const how = el("details", "how"); how.appendChild(el("summary", null, "How to do it"));
      if (ex.how) {
        const ol = el("ol"); ex.how.steps.forEach((s) => ol.appendChild(el("li", null, s))); how.appendChild(ol);
        how.appendChild(el("p", "avoid", "⚠ Avoid: " + ex.how.avoid));
      }
      d.appendChild(how);
      const v = el("a", "video", "▶ Watch demo video"); v.href = yt(ex.video); v.target = "_blank"; v.rel = "noopener noreferrer"; d.appendChild(v);
      if (last) d.appendChild(el("div", "lastp", ex.finisher ? `Last time: ${last.reps} min (${niceDate(last.date)})` : `Last time: ${last.weight ?? 0} kg × ${last.reps} (${niceDate(last.date)})`));
      const pair = isPair(ex.exercise); const g = el("div", "sets" + (ex.finisher ? " cardio" : "") + (pair ? " pair" : "")); g.appendChild(el("span", null, "")); if (!ex.finisher) g.appendChild(el("span", null, pair ? "Left kg" : "kg")); if (pair) g.appendChild(el("span", null, "Right kg")); g.appendChild(el("span", null, /min/.test(ex.reps) ? "min" : / s\b/.test(ex.reps) ? "sec" : "reps"));
      const rows = ex.sets + (ex.optSet ? 1 : 0);
      for (let i = 1; i <= rows; i++) {
        const isOpt = ex.optSet && i === rows;
        g.appendChild(el("span", "setno" + (isOpt ? " opt" : ""), isOpt ? "Set " + i + " (optional)" : "Set " + i));
        const w = el("input"); w.type = "number"; w.step = "0.5"; w.inputMode = "decimal"; w.placeholder = last && last.weight ? String(last.weight) : "kg"; w.className = "w" + (isOpt ? " optin" : ""); w.setAttribute("aria-label", `${ex.exercise} set ${i} weight`);
        const r = el("input"); r.type = "number"; r.inputMode = "numeric"; r.placeholder = /min/.test(ex.reps) ? "min" : / s\b/.test(ex.reps) ? "sec" : ex.reps.split(/[- ]/)[0]; r.className = "r" + (isOpt ? " optin" : ""); r.setAttribute("aria-label", `${ex.exercise} set ${i} reps`);
        if (ex.finisher) w.hidden = true;
        g.appendChild(w);
        if (pair) { const w2 = el("input"); w2.type = "number"; w2.step = "0.5"; w2.inputMode = "decimal"; w2.placeholder = "same"; w2.className = "w2" + (isOpt ? " optin" : ""); w2.setAttribute("aria-label", `${ex.exercise} set ${i} right dumbbell weight`); g.appendChild(w2); }
        g.appendChild(r);
      }
      d.appendChild(g);
      const wh = weightHint(ex); if (wh) d.appendChild(el("p", "whint", "ℹ️ " + wh));
      const sb = el("button", "secondary exsave", "Save this exercise"); const sm = el("span", "exmsg");
      sb.onclick = () => saveSets([d], sb, sm);
      const sr = el("div", "exsaverow"); sr.appendChild(sb); sr.appendChild(sm); d.appendChild(sr);
      if (ex.choice === 0) {
        // this-or-that: two ways to train the same muscles, pick whichever machine is free
        const opts = exs.filter((y) => y.slot === ex.slot && y.choice != null).sort((a, b) => a.choice - b.choice);
        const w = el("div", "choicewrap"); w.dataset.slot = ex.slot; wrap = w;
        const row = el("div", "choice"); row.appendChild(el("span", "clabel", "Choose one:"));
        opts.map((y) => y.exercise).forEach((nm, ci) => { const b = el("button", "copt", nm); b.type = "button"; b.onclick = () => selectChoice(w, ci, true); row.appendChild(b); });
        w.appendChild(row); w.appendChild(d); box.appendChild(w);
      } else if (ex.choice >= 1) { d.hidden = true; wrap.appendChild(d); selectChoice(wrap, +(localStorage.getItem(choiceKey(day, ex.slot)) || 0), false); }
      else box.appendChild(d);
    });
    if (P.cooldowns && P.cooldowns[day]) box.appendChild(stretchCard(P.cooldowns[day].title, P.cooldowns[day].items, "Mild pull, never pain. Breathe slowly and do not bounce.", false));
    prefillSaved(); updateBurn();
  }
  $("#exList").addEventListener("input", updateBurn);
  // Fill in sets that were already saved for this date and day, and mark those exercises as saved.
  // Which workout to show for a date: the one you logged that day, otherwise the calendar's.
  function dayForDateKey(date) {
    const PP = cache.plan.plan, saved = (cache.hist || []).find((w) => w.date === date && PP.days[w.day] && w.sets.length);
    if (saved) return saved.day;
    return PP.oneoff && PP.oneoff.date === date ? "oneoff" : PP.week[dayOfWeek(date)];
  }
  // Everything logged on the chosen date, for each workout
  function renderLogged(date) {
    const box = $("#loggedCard"); if (!box) return; clear(box);
    const ws = (cache.hist || []).filter((w) => w.date === date && w.sets.length), P = cache.plan && cache.plan.plan;
    box.hidden = !ws.length; if (!ws.length) return;
    box.appendChild(el("h2", null, "✅ Logged on " + niceDate(date)));
    ws.forEach((w) => {
      const tr = el("div", "lg-head"); tr.appendChild(el("div", "lg-title", (P.labels && P.labels[w.day] ? P.labels[w.day].split(" · ")[1] + " workout" : "Workout")));
      const del = el("button", "secondary lg-del", "🗑 Delete this day's log"); del.type = "button";
      del.onclick = async () => { if (!window.confirm("Delete everything logged on " + niceDate(date) + " for this workout?")) return; del.disabled = true; try { await api("/api/workouts/" + w.id, { method: "DELETE" }); await refreshHistory(); $$("#exList .r, #exList .w, #exList .w2").forEach((i) => (i.value = "")); $$("#exList .exmsg").forEach((m) => { m.textContent = ""; }); updateBurn(); try { const pk = "fh_plan_" + (cache.user || ""); localStorage.removeItem(pk); } catch (_) {} toast("Deleted the log for " + niceDate(date)); } catch (e) { del.disabled = false; alert(e.message); } };
      tr.appendChild(del); box.appendChild(tr);
      const by = new Map(); w.sets.forEach((x) => { if (!by.has(x.exercise)) by.set(x.exercise, []); by.get(x.exercise).push(x); });
      by.forEach((ss, name) => {
        const cardio = CARDIO_MET[name], row = el("div", "lg-row"); row.appendChild(el("b", null, name));
        const lbl = ss.map((x) => cardio ? x.reps + " min" : (x.weight2_kg != null && x.weight2_kg !== x.weight_kg ? `L${x.weight_kg ?? 0}/R${x.weight2_kg}` : `${x.weight_kg ?? 0} kg`) + " × " + x.reps).join("  ·  ");
        row.appendChild(el("span", null, lbl)); box.appendChild(row);
      });
    });
    box.appendChild(el("p", "muted small", "About " + r5(savedBurn(date)) + " kcal burned. Change a set below and tap Save to update it."));
  }
  function prefillSaved() {
    const date = $("#woDate").value || istToday();
    const ws = (cache.hist || []).filter((x) => x.date === date);
    $$("#exList .ex").forEach((d) => {
      const mine = ws.flatMap((w) => w.sets).filter((x) => x.exercise === d.dataset.ex); if (!mine.length) return;
      const wi = $$(".w", d), w2s = $$(".w2", d), rs = $$(".r", d);
      mine.forEach((x) => { const i = x.set_no - 1; if (rs[i] && rs[i].value === "") { rs[i].value = x.reps; wi[i].value = x.weight_kg || ""; if (w2s[i]) w2s[i].value = x.weight2_kg != null && x.weight2_kg !== x.weight_kg ? x.weight2_kg : ""; } });
      const m = $(".exmsg", d); if (m) { m.textContent = "✓ Saved"; m.className = "exmsg ok"; }
    });
    $$("#exList .choicewrap").forEach((w) => { const sv = $$(".ex", w).map((c) => /Saved/.test(($(".exmsg", c) || {}).textContent || "")); if (localStorage.getItem(choiceKey(cache.day, w.dataset.slot)) !== null) return; /* you picked it yourself: keep it */ if (sv[1] && !sv[0]) selectChoice(w, 1, false); else if (sv[0] && !sv[1]) selectChoice(w, 0, false); });
    updateBurn(); offerMove(date); renderLogged(date);
  }
  // A workout of this day saved under a neighbouring date (an old date bug)? Offer to move it here.
  function offerMove(date) {
    const old = $("#moveBanner"); if (old) old.remove();
    if (!cache.day || !cache.hist || cache.hist.some((w) => w.date === date)) return;
    const next = new Date(new Date(date + "T00:00:00Z").getTime() + 86400000).toISOString().slice(0, 10);
    const w = cache.hist.find((x) => x.date === next && x.day === cache.day && x.sets.length); if (!w) return;
    const card = el("div", "card movecard"); card.id = "moveBanner";
    card.appendChild(el("b", null, `A ${cache.plan.plan.labels[cache.day].split(" · ")[1]} workout is saved under ${niceDate(w.date)}.`));
    card.appendChild(el("p", "small muted", `Your phone says today is ${niceDate(date)}. Move it here so your sets show up?`));
    const b = el("button", null, `Move to ${niceDate(date)}`);
    b.onclick = async () => { b.disabled = true; try { await api("/api/workouts/" + w.id, { method: "PATCH", body: { date } }); await refreshHistory(); prefillSaved(); toast("Moved to " + niceDate(date)); } catch (e) { b.disabled = false; alert(e.message); } };
    card.appendChild(b); $("#exList").parentNode.insertBefore(card, $("#exList"));
  }
  async function saveSets(cards, btn, out) {
    const sets = [];
    cards.forEach((d) => {
      const ws = $$(".w", d), w2s = $$(".w2", d), rs = $$(".r", d);
      rs.forEach((r, i) => {
        if (r.value === "") return;
        const left = ws[i].hidden ? 0 : (ws[i].value || ws[i].placeholder.replace("kg", "") || 0);
        sets.push({ exercise: d.dataset.ex, set_no: i + 1, reps: r.value, weight_kg: left, weight2_kg: w2s[i] ? (w2s[i].value || left) : null });
      });
    });
    if (!sets.length) { out.textContent = "Enter reps for at least one set."; out.className = "exmsg err"; return false; }
    btn.disabled = true; out.textContent = "Saving…"; out.className = "exmsg";
    try {
      await api("/api/workouts", { method: "POST", body: { day: cache.day, sets, note: $("#woNote").value, date: $("#woDate").value || undefined } });
      out.textContent = "✓ Saved " + sets.length + " set" + (sets.length > 1 ? "s" : ""); out.className = "exmsg ok"; btn.disabled = false;
      updateBurn(); toast("🔥 Saved. About " + $("#burnNow").textContent + " kcal burned in this workout so far.");
      refreshHistory(); return true;
    } catch (e) { out.textContent = e.message; out.className = "exmsg err"; btn.disabled = false; return false; }
  }
  async function refreshHistory() {
    const h = await api("/api/workouts").catch(() => null); if (h) { cache.hist = h.workouts; renderHistory(h); renderLogged($("#woDate").value || istToday()); }
  }
  function renderEquip() {
    const box = $("#equipList"); if (!box || box.children.length) return;
    EQUIP.forEach((g) => {
      box.appendChild(el("h3", "eqgroup", g.group));
      g.items.forEach((it) => {
        const c = el("div", "eqitem"); const pics = el("div", "eqpics");
        it.pics.forEach((n) => { const a = el("a"); a.href = "equipment/" + n + ".jpg"; a.target = "_blank"; a.rel = "noopener"; const im = el("img"); im.src = "equipment/" + n + ".jpg"; im.alt = it.name; im.loading = "lazy"; a.appendChild(im); pics.appendChild(a); });
        c.appendChild(pics); const t = el("div", "eqtext"); t.appendChild(el("b", null, it.name)); t.appendChild(el("div", "muted small", it.note));
        if (it.use.length) t.appendChild(el("div", "small", "Used for: " + it.use.join(", ")));
        c.appendChild(t); box.appendChild(c);
      });
    });
  }
  renderEquip();
  $("#woDate").value = istToday(); $("#woDate").max = istToday();
  loaders.workout = async function () {
    $("#woHistory").textContent = "Loading…";
    $("#saveCard").hidden = true; $("#tipsCard").hidden = true; $("#dayHero").className = "hero skeleton";
    ["#heroDay", "#heroTitle", "#heroFocus"].forEach((s) => ($(s).textContent = ""));
    clear($("#heroChips")); clear($("#heroMap")); $("#planName").textContent = "Your plan";
    const ex0 = $("#exList"); clear(ex0); ex0.appendChild(el("div", "card sk-card")); ex0.appendChild(el("div", "card sk-card"));
    // Show the saved copy of the plan instantly (it rarely changes), then refresh it quietly.
    const pkey = "fh_plan_" + (cache.user || "");
    let hist = null, shown = false;
    const draw = () => {
      const P = cache.plan.plan;
      $("#planName").textContent = P.name;
      $("#planInfo").textContent = `${P.schedule} ${P.warmup} ${P.progression} ${P.extra}`;
      $("#woDate").value = istToday();
      renderPicker(); cache.plan.restToday ? renderRest() : renderDay(cache.plan.next); shown = true;
      if (cache.pendingDate) { $("#woDate").value = cache.pendingDate; $("#woDate").dispatchEvent(new Event("change")); }
    };
    try {
      const saved = JSON.parse(localStorage.getItem(pkey) || "null");
      if (saved && saved.plan && saved.plan.days) {
        const PP = saved.plan, t = istToday(), k = PP.oneoff && PP.oneoff.date === t ? "oneoff" : PP.week[dayOfWeek(t)];
        saved.restToday = !k; saved.next = k || PP.week[1]; cache.plan = saved; draw();
      }
    } catch (_) {}
    const histP = api("/api/workouts").catch(() => null);
    api("/api/today").then((t) => { if (t.weights && t.weights[0]) { cache.bw = t.weights[0].weight_kg; updateBurn(); } }).catch(() => {});
    const before = shown ? JSON.stringify([cache.plan.plan, cache.plan.last]) : null;
    try { const fresh = await api("/api/plan"); localStorage.setItem(pkey, JSON.stringify(fresh)); if (before !== null && JSON.stringify([fresh.plan, fresh.last]) === before) { cache.plan.next = fresh.next; cache.plan.restToday = fresh.restToday; } else cache.plan = fresh; }
    catch (e) {
      if (!shown) { clear(ex0); const er = el("div", "card"); er.appendChild(el("p", "msg err", "Couldn't load your plan. " + e.message)); const rt = el("button", null, "Try again"); rt.onclick = () => loaders.workout(); er.appendChild(rt); ex0.appendChild(er); }
      $("#woHistory").textContent = ""; return;
    }
    const keep = cache.day; // don't jump away if you already picked a day while it refreshed
    if (!shown || before !== JSON.stringify([cache.plan.plan, cache.plan.last])) { draw(); if (keep && cache.plan.plan.days[keep] && keep !== cache.day) renderDay(keep); }
    hist = await histP; if (!hist) { $("#woHistory").textContent = "Couldn't load history."; return; }
    cache.hist = hist.workouts; renderHistory(hist);
    { const k = cache.plan.plan.days && dayForDateKey($("#woDate").value || istToday()); if (k && k !== cache.day && cache.plan.plan.days[k] && (cache.hist || []).some((w) => w.date === ($("#woDate").value || istToday()) && w.day === k)) renderDay(k); }
    prefillSaved(); cache.pendingDate = null;
  };
  function renderHistory(h) {
    const box = $("#woHistory"); clear(box);
    const P = cache.plan.plan;
    if (!h.workouts.length) { box.textContent = "No workouts yet."; return; }
    h.workouts.forEach((w) => {
      const it = el("div", "item"); const left = el("div");
      left.appendChild(el("b", null, `${niceDate(w.date)} · ${(P.labels && P.labels[w.day]) || "Day " + (w.day || "?")}`));
      const by = {}; w.sets.forEach((s) => { (by[s.exercise] = by[s.exercise] || []).push((s.weight2_kg != null && s.weight2_kg !== s.weight_kg ? `L${s.weight_kg ?? 0}/R${s.weight2_kg}` : `${s.weight_kg ?? 0}`) + `×${s.reps}`); });
      left.appendChild(el("div", null, Object.entries(by).map(([k, v]) => `${k}: ${v.join(", ")}`).join(" · ")));
      if (w.note) left.appendChild(el("div", null, "Note: " + w.note));
      const del = el("button", null, "✕"); del.setAttribute("aria-label", "Delete workout");
      del.onclick = async () => { if (confirmDel()) { await api("/api/workouts/" + w.id, { method: "DELETE" }); loaders.workout(); } };
      it.appendChild(left); it.appendChild(del); box.appendChild(it);
    });
    box.classList.add("list");
  }
  $("#woDate").addEventListener("change", () => {
    if (!cache.plan || !$("#woDate").value) return;
    let key;
    key = dayForDateKey($("#woDate").value);
    key ? renderDay(key) : renderRest();
  });
  function confirmDel() { return window.confirm("Delete this entry?"); }
  $("#saveWorkout").addEventListener("click", async () => {
    const ok = await saveSets($$("#exList .ex"), $("#saveWorkout"), $("#woMsg"));
    if (ok) { $("#woMsg").className = "msg ok"; $("#woMsg").textContent = "Saved. Great work!"; $("#woNote").value = ""; $$("#exList .ex").forEach((d) => { const m = $(".exmsg", d); if ($$(".r", d).some((r) => r.value !== "")) { m.textContent = "✓ Saved"; m.className = "exmsg ok"; } }); }
  });

  // ---------- FOOD ----------
  $("#foodDate").value = istToday();
  $("#foodDate").addEventListener("change", () => loaders.food());
  // Aishu's meal plan: every item is one tap to log (tap again to remove). Other logins have no plan.
  async function renderDiet(date, meals, hostSel, reload) {
    hostSel = hostSel || "#dietPlan"; reload = reload || loaders.food;
    const host = $(hostSel); if (!host) return;
    let diet = cache.diet;
    if (diet === undefined) { try { diet = (await api("/api/diet")).diet; } catch (_) { diet = null; } cache.diet = diet; }
    clear(host); if (!diet) { host.hidden = true; return; }
    host.hidden = false;
    const [y, m, dd] = date.split("-").map(Number), wd = new Date(y, m - 1, dd).getDay();
    const kind = diet.chicken.weekdays.includes(wd) ? diet.chicken : diet.veg;
    const card = el("div", "card dietcard");
    const head = el("div", "row between"); head.appendChild(el("h2", null, "🍽 My meal plan")); head.appendChild(el("span", "muted small", kind.label + " · " + kind.names)); card.appendChild(head);
    card.appendChild(el("p", "muted small", diet.targets + ". " + kind.label + ": about " + kind.total + ". " + diet.note));
    const find = (mt, it) => meals.find((x) => x.name === it.name && (x.meal || "") === mt.type && x.source === "plan");
    const addMeal = (mt) => {
      const blk = el("div", "dmeal"); const hh = el("div", "dmh");
      const k = mt.items.reduce((a, i) => a + i.kcal, 0), p = mt.items.reduce((a, i) => a + i.protein, 0);
      const lab = el("div"); lab.appendChild(el("b", null, mt.time + " · " + mt.label)); lab.appendChild(el("span", "muted small", " · " + Math.round(k) + " kcal · " + Math.round(p) + " g protein")); hh.appendChild(lab);
      const unlogged = mt.items.filter((i) => !find(mt, i));
      if (mt.items.length > 1 && unlogged.length) { const all = el("button", "secondary dmall", "Log all"); all.onclick = async () => { all.disabled = true; await api("/api/meals", { method: "POST", body: { date, meal: mt.type, source: "plan", items: unlogged } }); reload(); }; hh.appendChild(all); }
      blk.appendChild(hh);
      mt.items.forEach((it) => {
        const done = find(mt, it); const b = el("button", "ditem" + (done ? " done" : "")); b.type = "button";
        const l = el("span"); l.appendChild(document.createTextNode(it.name)); l.appendChild(el("small", null, Math.round(it.kcal) + " kcal · P " + fmt(it.protein, 1) + " g"));
        b.appendChild(l); if (done) b.appendChild(el("span", "tick", "✓ saved"));
        b.onclick = async () => {
          b.disabled = true;
          try {
            if (done) await api("/api/meals/" + done.id, { method: "DELETE" });
            else await api("/api/meals", { method: "POST", body: { date, meal: mt.type, source: "plan", items: [it] } });
          } catch (e) { alert(e.message); }
          reload();
        };
        blk.appendChild(b);
      });
      card.appendChild(blk);
    };
    const sec = (t) => card.appendChild(el("h3", null, t));
    sec("Every day"); diet.every.forEach(addMeal);
    sec(kind.label + " (" + kind.names + ")"); kind.meals.forEach(addMeal);
    const other = kind === diet.chicken ? diet.veg : diet.chicken;
    const od = el("details"); od.appendChild(el("summary", null, "Swaps, raw weights and water")); 
    const tbl = (title, rows) => { od.appendChild(el("h3", null, title)); rows.forEach((r) => od.appendChild(el("p", "small", r.join("  →  ")))); };
    tbl("Swaps (replace the item on the left with one option)", diet.swaps); tbl("Raw to cooked", diet.rawToCooked); tbl("Water", diet.water);
    od.appendChild(el("p", "muted small", "The other day type is " + other.label + " (" + other.names + "): " + other.total + "."));
    card.appendChild(od); card.appendChild(el("p", "muted small", diet.footer));
    host.appendChild(card);
  }
  loaders.food = async function () {
    const date = $("#foodDate").value || istToday();
    const [d, f, t] = await Promise.all([api("/api/meals?date=" + date), api("/api/foods"), api("/api/profile")]);
    renderDiet(date, d.meals);
    const box = $("#mealList"); clear(box);
    if (!d.meals.length) box.appendChild(el("p", "muted small", "Nothing logged for this day."));
    d.meals.forEach((m) => {
      const it = el("div", "item"); const left = el("div");
      left.appendChild(el("div", null, `${m.meal ? m.meal + ": " : ""}${m.name}`));
      left.appendChild(el("div", "muted small", `${r0(m.kcal)} kcal · P ${fmt(m.protein, 1)} · C ${fmt(m.carbs, 1)} · F ${fmt(m.fat, 1)}`));
      const del = el("button", null, "✕"); del.setAttribute("aria-label", "Delete"); del.onclick = async () => { await api("/api/meals/" + m.id, { method: "DELETE" }); loaders.food(); };
      it.appendChild(left); it.appendChild(del); box.appendChild(it);
    });
    const tg = t.targets && t.targets.kcal;
    $("#foodTotal").textContent = `Total: ${r0(d.total.kcal)}${tg ? " / " + tg : ""} kcal · Protein ${r0(d.total.protein)}${t.targets ? " / " + t.targets.protein : ""} g`;
    const sf = $("#savedFoods"); clear(sf);
    if (!f.foods.length) sf.textContent = "Save a meal as a favourite to add it with one tap.";
    f.foods.forEach((x) => {
      const b = el("button", null, `${x.name} · ${r0(x.kcal)} kcal`);
      b.onclick = async () => { await api("/api/meals", { method: "POST", body: { date, meal: $("#mealType").value, source: "saved", items: [{ name: x.name, kcal: x.kcal, protein: x.protein, carbs: x.carbs, fat: x.fat }] } }); loaders.food(); };
      sf.appendChild(b);
    });
  };
  $("#estimateBtn").addEventListener("click", () => runEstimate($("#mealText"), $("#estimateBtn"), $("#estimate"), loaders.food, () => $("#mealType").value));
  $("#mealText").addEventListener("keydown", (e) => { if (e.key === "Enter") $("#estimateBtn").click(); });
  $("#manualAdd").addEventListener("click", async () => {
    const item = { name: $("#mName").value, kcal: $("#mKcal").value, protein: $("#mP").value, carbs: $("#mC").value, fat: $("#mF").value };
    if (!item.name || item.kcal === "") return alert("Enter at least a name and kcal.");
    await api("/api/meals", { method: "POST", body: { date: $("#foodDate").value, meal: $("#mealType").value, source: "manual", items: [item] } });
    ["#mName", "#mKcal", "#mP", "#mC", "#mF"].forEach((i) => ($(i).value = "")); loaders.food();
  });

  // ---------- BODY ----------
  function lineChart(box, pts, opts) {
    clear(box);
    if (pts.length < 2) { box.appendChild(el("p", "muted small", "Log at least two days to see a chart.")); return; }
    const W = 340, H = 150, P = 26, ns = "http://www.w3.org/2000/svg";
    const ys = pts.map((p) => p.y).concat(opts.target ? [opts.target] : []);
    let mn = Math.min(...ys), mx = Math.max(...ys); if (mx === mn) { mx += 1; mn -= 1; } const pad = (mx - mn) * 0.1; mn -= pad; mx += pad;
    const X = (i) => P + (W - P - 6) * (i / (pts.length - 1)), Y = (v) => 8 + (H - 30) * (1 - (v - mn) / (mx - mn));
    const svg = document.createElementNS(ns, "svg"); svg.setAttribute("viewBox", `0 0 ${W} ${H}`); svg.setAttribute("role", "img"); svg.setAttribute("aria-label", opts.label);
    const mk = (tag, attrs) => { const e = document.createElementNS(ns, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); svg.appendChild(e); return e; };
    if (opts.target) mk("line", { x1: P, x2: W - 6, y1: Y(opts.target), y2: Y(opts.target), stroke: "currentColor", "stroke-dasharray": "4 4", opacity: ".5" });
    mk("path", { d: pts.map((p, i) => (i ? "L" : "M") + X(i).toFixed(1) + " " + Y(p.y).toFixed(1)).join(" "), fill: "none", stroke: "var(--brand)", "stroke-width": 2 });
    pts.forEach((p, i) => { const c = mk("circle", { cx: X(i), cy: Y(p.y), r: 3, fill: "var(--brand)" }); const t = document.createElementNS(ns, "title"); t.textContent = `${niceDate(p.x)}: ${fmt(p.y, 1)} ${opts.unit}`; c.appendChild(t); });
    const txt = (x, y, s, a) => { const t = mk("text", { x, y, "font-size": 10, fill: "currentColor", "text-anchor": a || "start" }); t.textContent = s; };
    txt(2, Y(mx - pad) + 4, fmt(mx - pad, 1)); txt(2, Y(mn + pad) + 4, fmt(mn + pad, 1));
    txt(P, H - 4, niceDate(pts[0].x)); txt(W - 6, H - 4, niceDate(pts[pts.length - 1].x), "end");
    // touch and mouse: tap or drag along the chart to read any day (a hover tooltip does not work on phones)
    const mark = mk("line", { y1: 4, y2: H - 18, stroke: "var(--brand)", "stroke-width": 1, visibility: "hidden" });
    const dot = mk("circle", { r: 5, cx: 0, cy: 0, fill: "var(--brand)", visibility: "hidden" });
    mark.setAttribute("x1", 0); mark.setAttribute("x2", 0); mark.style.transition = dot.style.transition = "transform .14s ease-out";
    svg.style.touchAction = "pan-y"; svg.style.cursor = "crosshair";
    box.appendChild(svg);
    const ro = el("p", "small readout", ""); ro.setAttribute("aria-live", "polite"); ro.style.minHeight = "2.4em"; box.appendChild(ro);
    let timer = null;
    const show = (k, hint) => {
      const p = pts[k], prev = k > 0 ? pts[k - 1] : null, d = prev ? p.y - prev.y : null;
      mark.style.transform = `translate(${X(k)}px,0)`; mark.setAttribute("visibility", "visible");
      dot.style.transform = `translate(${X(k)}px,${Y(p.y)}px)`; dot.setAttribute("visibility", "visible");
      ro.textContent = `${niceDate(p.x)}: ${fmt(p.y, 1)} ${opts.unit}` + (d === null ? "" : `, ${d >= 0 ? "+" : "−"}${fmt(Math.abs(d), 1)} vs the previous entry`) + (hint ? " · tap or drag the chart to see other days" : "");
    };
    const pick = (ev) => { const rc = svg.getBoundingClientRect(); if (!rc.width) return; clearTimeout(timer); const x = ((ev.clientX - rc.left) / rc.width) * W; show(Math.max(0, Math.min(pts.length - 1, Math.round(((x - P) / (W - P - 6)) * (pts.length - 1)))), false); };
    const back = () => { clearTimeout(timer); show(pts.length - 1, true); };
    show(pts.length - 1, true);
    svg.addEventListener("pointerdown", (ev) => { try { svg.setPointerCapture(ev.pointerId); } catch (_) {} pick(ev); });
    svg.addEventListener("pointermove", (ev) => { if (ev.pointerType === "mouse" || ev.buttons) pick(ev); });
    svg.addEventListener("pointerleave", (ev) => { if (ev.pointerType === "mouse") back(); }); svg.addEventListener("pointercancel", back);
    document.addEventListener("pointerdown", (ev) => { if (!svg.contains(ev.target)) back(); });
  }
  loaders.body = async function () {
    const d = await api("/api/body");
    const wpts = d.body.filter((b) => b.weight_kg != null).map((b) => ({ x: b.date, y: b.weight_kg })).reverse();
    lineChart($("#weightChart"), wpts, { label: "Body weight trend", unit: "kg" });
    if (wpts.length >= 2) {
      const days = (new Date(wpts[wpts.length - 1].x) - new Date(wpts[0].x)) / 86400000 || 1;
      const perWeek = ((wpts[wpts.length - 1].y - wpts[0].y) / days) * 7;
      const gain = d.goal === "bulk";
      $("#weightNote").textContent = `Change: ${perWeek >= 0 ? "+" : ""}${fmt(perWeek, 2)} kg/week. ` + (gain ? "For a lean bulk, about +0.25 to +0.5 kg/week is a good pace." : d.goal === "recomp" ? "For recomposition, weight stays roughly steady while strength goes up." : "For steady fat loss, about −0.25 to −0.5 kg/week is a healthy pace. Waist size dropping is a great sign too.");
    } else $("#weightNote").textContent = "";
    const tg = d.targets && d.targets.kcal;
    lineChart($("#calChart"), d.calories.map((c) => ({ x: c.date, y: c.kcal })).reverse(), { label: "Daily calories", unit: "kcal", target: tg });
  };
  $("#bDate").value = istToday(); $("#bDate").max = istToday();
  $("#bSave").addEventListener("click", async () => {
    if (!$("#bWeight").value && !$("#bWaist").value) return msg("#bMsg", "Enter weight or waist.");
    try { await api("/api/body", { method: "POST", body: { weight_kg: $("#bWeight").value, waist_cm: $("#bWaist").value, date: $("#bDate").value || undefined } }); $("#bWeight").value = $("#bWaist").value = ""; $("#bDate").value = istToday(); msg("#bMsg", "Saved.", true); loaders.body(); }
    catch (e) { msg("#bMsg", e.message); }
  });

  // ---------- COACH ----------
  let mode = "trainer";
  const SUGGEST = {
    trainer: ["What should I lift today?", "Check my form cues for squats", "Should I increase weight next session?"],
    food: ["What should I eat for the rest of today?", "Give me a high-protein Indian dinner", "Am I eating enough to gain muscle?"],
    mind: ["I don't feel motivated today", "How can I sleep better?", "Help me stay consistent this week"],
  };
  function bubble(role, text) {
    const b = el("div", "bubble " + role, String(text).replace(/\*\*(.+?)\*\*/g, "$1").replace(/^#+\s*/gm, ""));
    $("#chat").appendChild(b); $("#chat").scrollTop = $("#chat").scrollHeight;
  }
  function renderSuggest() { const s = $("#suggest"); clear(s); SUGGEST[mode].forEach((q) => { const b = el("button", null, q); b.onclick = () => { $("#chatIn").value = q; $("#chatForm").requestSubmit(); }; s.appendChild(b); }); }
  $$(".modes [data-mode]").forEach((b) => b.addEventListener("click", () => { mode = b.dataset.mode; $$(".modes [data-mode]").forEach((x) => x.classList.toggle("on", x === b)); renderSuggest(); }));
  loaders.coach = async function () {
    const d = await api("/api/coach"); clear($("#chat"));
    if (!d.messages.length) bubble("assistant", "Hi" + (cache.user ? " " + cache.user.charAt(0).toUpperCase() + cache.user.slice(1) : "") + "! I'm your FitHub coach. I can see your plan, workouts, food and check-ins. Pick a mode above and ask me anything, or tell me how you'd like me to coach you.");
    d.messages.forEach((m) => bubble(m.role, m.content)); renderSuggest();
  };
  $("#chatForm").addEventListener("submit", async (e) => {
    e.preventDefault(); const text = $("#chatIn").value.trim(); if (!text) return;
    $("#chatIn").value = ""; bubble("user", text);
    const wait = el("div", "bubble assistant", "Thinking…"); $("#chat").appendChild(wait);
    try { const d = await api("/api/coach", { method: "POST", body: { message: text, mode } }); wait.remove(); bubble("assistant", d.reply); }
    catch (err) { wait.textContent = err.message; }
  });
  $("#chatIn").addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); $("#chatForm").requestSubmit(); } });
  $("#clearChat").addEventListener("click", async () => { if (window.confirm("Clear the whole chat history?")) { await api("/api/coach", { method: "DELETE" }); loaders.coach(); } });

  // ---------- PROFILE ----------
  function showTargets(t, p) {
    const box = $("#targetsBox"); clear(box);
    if (!t) { box.appendChild(el("p", "muted small", "Fill in age, height and weight to see your targets.")); return; }
    const kcal = t.kcal;
    [["Daily calories", `${kcal} kcal`], ["Protein", `${t.protein} g`], ["Carbs", `${t.carbs} g`], ["Fat", `${t.fat} g`], ["Water", `~${t.water_l} L`], ["Maintenance (estimate)", `${t.maintain} kcal`]].forEach(([k, v]) => {
      const row = el("div"); row.appendChild(el("span", null, k + ": ")); row.appendChild(el("b", null, v)); box.appendChild(row);
    });
    const how = { bulk: "plus about 300 kcal for a lean bulk", recomp: "at maintenance", cut: "minus about 350 kcal for gradual fat loss", fitness: "minus about 150 kcal to lose a little fat gently" }[p && p.goal] || "";
    box.appendChild(el("p", "muted small", `Estimates from the Mifflin-St Jeor formula, ${how}. Adjust after 2-3 weeks based on your weight and waist trend.`));
  }
  loaders.profile = async function () {
    const d = await api("/api/profile"); const f = $("#profileForm");
    if (d.profile) Object.entries(d.profile).forEach(([k, v]) => { if (f.elements[k] && v != null) f.elements[k].value = v; });
    showTargets(d.targets, d.profile); $("#planNameP").textContent = "Your plan: " + d.plan;
  };
  $("#profileForm").addEventListener("submit", async (e) => {
    e.preventDefault(); const f = e.target; const body = {};
    Array.from(f.elements).forEach((i) => { if (i.name) body[i.name] = i.value; });
    try { const d = await api("/api/profile", { method: "POST", body }); showTargets(d.targets, d.profile); $("#planNameP").textContent = "Your plan: " + d.plan; msg("#profileMsg", "Saved. Your plan and targets are updated.", true); }
    catch (err) { msg("#profileMsg", err.message); }
  });

  // ---------- start ----------
  const warm = () => api("/api/plan").then((p) => localStorage.setItem("fh_plan_" + (cache.user || ""), JSON.stringify(p))).catch(() => {});
  api("/api/session").then((s) => {
    if (!s.configured) { showLogin(); msg("#loginMsg", "Almost ready: add a PASSWORD_<NAME> secret in Cloudflare, then reload."); return; }
    if (s.user) { setUser(s.user); showMain(); warm(); } else showLogin();
  }).catch(() => showLogin());
})();

// exercise demos: flip start/end photos (JS-driven so it plays even with reduced-motion/battery-saver)
setInterval(() => document.body.classList.toggle('demo-b'), 900);

// Open machine photos inside the app, with a close button (top right), Esc or a tap outside the photo.
(function () {
  const box = document.createElement("div"); box.className = "lightbox"; box.hidden = true;
  box.innerHTML = '<button type="button" class="lb-close" aria-label="Close photo">✕</button><img alt=""><div class="lb-cap"></div>';
  document.body.appendChild(box);
  const img = box.querySelector("img"), cap = box.querySelector(".lb-cap");
  const close = () => { box.hidden = true; img.removeAttribute("src"); document.body.classList.remove("lb-open"); };
  box.querySelector(".lb-close").addEventListener("click", (e) => { e.stopPropagation(); close(); });
  box.addEventListener("click", (e) => { if (e.target !== img) close(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !box.hidden) close(); });
  document.addEventListener("click", (e) => {
    const a = e.target.closest && e.target.closest("a.mtile, .eqpics a"); if (!a) return;
    e.preventDefault(); const t = a.querySelector("img");
    img.src = a.getAttribute("href"); img.alt = t ? t.alt : ""; cap.textContent = t ? t.alt : "";
    box.hidden = false; document.body.classList.add("lb-open");
  });
})();
