// Portfolio visitors page (owner only).
(function () {
  "use strict";
  const SITE = "https://ajaykumar.is-a.dev/";
  const $ = (s) => document.querySelector(s);
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const clear = (n) => { while (n.firstChild) n.removeChild(n.firstChild); };
  const fmt = (n) => (n || 0).toLocaleString("en-IN");
  const COUNTRY = (c) => { try { return c ? new Intl.DisplayNames(["en"], { type: "region" }).of(c) : ""; } catch { return c || ""; } };
  const when = (iso) => {
    const d = new Date(iso), now = new Date();
    const t = d.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });
    const day = d.toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" });
    return d.toDateString() === now.toDateString() ? ["Today", t] : [day, t];
  };

  async function load() {
    const q = new URLSearchParams();
    if ($("#bots").checked) q.set("bots", "1");
    if ($("#tagFilter").value) q.set("tag", $("#tagFilter").value);
    const res = await fetch("api/visits?" + q, { headers: { accept: "application/json" } });
    if (res.status === 401) { location.href = "./"; return; }
    const d = await res.json().catch(() => ({}));
    if (!res.ok) { $("#err").textContent = d.error || "Could not load visits."; return; }
    $("#err").textContent = "";
    render(d);
  }

  function top(box, rows, label) {
    clear(box);
    const list = rows.filter((r) => r.k);
    if (!list.length) { box.appendChild(el("div", "empty", "No data yet.")); return; }
    const max = Math.max(...list.map((r) => r.n));
    list.forEach((r) => {
      const row = el("div", "trow");
      row.appendChild(el("span", "name", label ? label(r.k) : r.k));
      row.appendChild(el("b", null, fmt(r.n)));
      const bar = el("div", "tbar"), i = el("i"); i.style.width = Math.max(4, (r.n / max) * 100) + "%"; bar.appendChild(i); row.appendChild(bar);
      box.appendChild(row);
    });
  }

  function chart(days, today) {
    const box = $("#chart"); clear(box);
    const map = {}; days.forEach((r) => (map[r.day] = r));
    const list = [];
    for (let i = 29; i >= 0; i--) { const d = new Date(today + "T00:00:00Z"); d.setUTCDate(d.getUTCDate() - i); const k = d.toISOString().slice(0, 10); list.push({ k, v: map[k] || { views: 0, visitors: 0 } }); }
    const W = 600, H = 170, pad = 22, bw = (W - pad) / list.length;
    const max = Math.max(4, ...list.map((x) => x.v.views || 0));
    const NS = "http://www.w3.org/2000/svg", svg = document.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`); svg.setAttribute("role", "img"); svg.setAttribute("aria-label", "Visits per day, last 30 days");
    const mk = (tag, a) => { const e = document.createElementNS(NS, tag); for (const k in a) e.setAttribute(k, a[k]); svg.appendChild(e); return e; };
    [0, 0.5, 1].forEach((f) => { const y = H - 20 - f * (H - 34); mk("line", { x1: pad, x2: W, y1: y, y2: y, stroke: "#eceef6" }); const t = mk("text", { x: 0, y: y + 4, "font-size": 11, fill: "#8a8fae" }); t.textContent = Math.round(f * max); });
    const defs = mk("defs", {}); const g = document.createElementNS(NS, "linearGradient"); g.id = "vg"; g.setAttribute("x1", 0); g.setAttribute("y1", 0); g.setAttribute("x2", 0); g.setAttribute("y2", 1);
    [["0%", "#7c3aed"], ["100%", "#ec4899"]].forEach(([o, c]) => { const s = document.createElementNS(NS, "stop"); s.setAttribute("offset", o); s.setAttribute("stop-color", c); g.appendChild(s); }); defs.appendChild(g);
    list.forEach((x, i) => {
      const hv = ((x.v.views || 0) / max) * (H - 34), hu = ((x.v.visitors || 0) / max) * (H - 34), xx = pad + i * bw + 2;
      const r = mk("rect", { x: xx, y: H - 20 - hv, width: bw - 4, height: Math.max(hv, 0.5), rx: 3, fill: "url(#vg)", opacity: 0.9 });
      const tt = document.createElementNS(NS, "title"); tt.textContent = `${x.k}: ${x.v.views || 0} views, ${x.v.visitors || 0} visitors`; r.appendChild(tt);
      if (hu) mk("rect", { x: xx + (bw - 4) / 2 - 1.5, y: H - 20 - hu, width: 3, height: hu, rx: 1.5, fill: "#1e1b4b", opacity: 0.55 });
      if ((i % 7 === 0 && i < list.length - 4) || i === list.length - 1) { const t = mk("text", { x: xx, y: H - 4, "font-size": 11, fill: "#8a8fae" }); t.textContent = new Date(x.k).toLocaleDateString("en-IN", { day: "numeric", month: "short" }); }
    });
    box.appendChild(svg);
    const lg = el("div", "legend");
    const a = el("span"); const ai = el("i"); ai.style.background = "linear-gradient(#7c3aed,#ec4899)"; a.appendChild(ai); a.appendChild(document.createTextNode("Page views"));
    const b = el("span"); const bi = el("i"); bi.style.background = "#1e1b4b"; bi.style.opacity = ".55"; b.appendChild(bi); b.appendChild(document.createTextNode("Different visitors"));
    lg.appendChild(a); lg.appendChild(b); box.appendChild(lg);
  }

  function render(d) {
    const t = d.totals || {};
    $("#kToday").textContent = fmt(t.today); $("#kTodayU").textContent = fmt(t.today_u) + " visitors";
    $("#kWeek").textContent = fmt(t.week); $("#kWeekU").textContent = fmt(t.week_u) + " visitors";
    $("#kMonth").textContent = fmt(t.views); $("#kResume").textContent = fmt(t.resume);
    chart(d.days || [], d.today);
    top($("#tRefs"), d.refs, (k) => k || "Direct / unknown");
    top($("#tCities"), d.cities, (k) => { const [c, cc] = k.split(", "); return (c || "Unknown") + (cc ? ", " + COUNTRY(cc) : ""); });
    top($("#tOrgs"), d.orgs);
    top($("#tDevices"), d.devices);
    top($("#tBrowsers"), d.browsers);

    const sel = $("#tagFilter"), cur = sel.value;
    while (sel.options.length > 1) sel.remove(1);
    (d.allTags || []).forEach((r) => { const o = el("option", null, `Tag: ${r.tag} (${r.n})`); o.value = r.tag; sel.appendChild(o); });
    sel.value = cur;

    const tl = $("#tagList"); clear(tl);
    (d.allTags || []).slice(0, 12).forEach((r) => {
      const it = el("div", "item");
      const l = el("div"); l.appendChild(el("b", null, r.tag)); l.appendChild(el("div", "small muted", `${r.n} visit${r.n === 1 ? "" : "s"} · last ${when(r.last).join(", ")}`));
      it.appendChild(l); tl.appendChild(it);
    });

    const rb = $("#recent"); clear(rb);
    if (!(d.recent || []).length) rb.appendChild(el("div", "empty", "No visits yet. Open your portfolio from another phone to test."));
    (d.recent || []).forEach((v) => {
      const row = el("div", "visit");
      const w = el("div", "when"); const [a, b] = when(v.ts); w.appendChild(el("div", null, a)); w.appendChild(el("div", null, b)); row.appendChild(w);
      const what = el("div", "what", [v.city, v.region && v.region !== v.city ? v.region : null, COUNTRY(v.country)].filter(Boolean).join(", ") || "Unknown place");
      if (v.kind === "resume") what.appendChild(el("span", "badge resume", "Resume PDF"));
      if (v.tag) what.appendChild(el("span", "badge tag", "#" + v.tag));
      if (v.bot) what.appendChild(el("span", "badge bot", "bot / preview"));
      row.appendChild(what);
      row.appendChild(el("div", "meta", [v.device && v.os ? `${v.device} · ${v.os}` : v.device, v.browser, v.ref ? "from " + v.ref : "direct", v.org].filter(Boolean).join(" · ")));
      rb.appendChild(row);
    });
  }

  // tracking link builder
  const slug = (s) => s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40);
  $("#makeLink").addEventListener("click", () => {
    const s = slug($("#tagName").value); if (!s) return;
    $("#tagName").value = s; $("#linkText").textContent = SITE + "?r=" + s; $("#linkOut").hidden = false;
  });
  $("#tagName").addEventListener("keydown", (e) => { if (e.key === "Enter") $("#makeLink").click(); });
  $("#copyLink").addEventListener("click", async () => {
    try { await navigator.clipboard.writeText($("#linkText").textContent); $("#copyLink").textContent = "Copied ✓"; setTimeout(() => ($("#copyLink").textContent = "Copy"), 1500); } catch { /* select manually */ }
  });

  // don't count my own visits (cookie read by the portfolio)
  const ignored = () => /(?:^|;\s*)pf_ignore=1/.test(document.cookie);
  const showIgnore = () => { $("#ignoreMe").textContent = ignored() ? "Count this device again" : "Don't count this device"; $("#ignoreMsg").textContent = ignored() ? "This device is not counted." : ""; };
  $("#ignoreMe").addEventListener("click", () => {
    document.cookie = ignored() ? "pf_ignore=; Path=/; Max-Age=0; SameSite=Lax; Secure" : "pf_ignore=1; Path=/; Max-Age=157680000; SameSite=Lax; Secure";
    showIgnore();
  });
  showIgnore();

  $("#bots").addEventListener("change", load);
  $("#tagFilter").addEventListener("change", load);
  load();
})();
