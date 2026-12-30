// FitHub: private training + food companion with an AI coach.
// Runs on Cloudflare Workers with D1 (personal-db) and Workers AI.
// Users: each person has a secret named PASSWORD_<NAME> in Cloudflare (e.g. PASSWORD_AJAY).
// The name after PASSWORD_ is their login name; all their data is kept separate.

import { WorkerEntrypoint } from "cloudflare:workers";
import { planForUser, dayForDate, AISHU_DIET } from "./plan.js";
import { coachReply, estimateMeal, workoutTips } from "./ai.js";

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS profile (user TEXT PRIMARY KEY, data TEXT NOT NULL, updated TEXT)`,
  `CREATE TABLE IF NOT EXISTS body_log (user TEXT NOT NULL, date TEXT NOT NULL, weight_kg REAL, waist_cm REAL, note TEXT, PRIMARY KEY (user, date))`,
  `CREATE TABLE IF NOT EXISTS foods (id INTEGER PRIMARY KEY AUTOINCREMENT, user TEXT NOT NULL, name TEXT NOT NULL, serving TEXT,
     kcal REAL, protein REAL, carbs REAL, fat REAL)`,
  `CREATE TABLE IF NOT EXISTS meals (id INTEGER PRIMARY KEY AUTOINCREMENT, user TEXT NOT NULL, date TEXT NOT NULL, time TEXT,
     meal TEXT, name TEXT NOT NULL, kcal REAL, protein REAL, carbs REAL, fat REAL, source TEXT)`,
  `CREATE INDEX IF NOT EXISTS meals_user_date ON meals(user, date)`,
  `CREATE TABLE IF NOT EXISTS workouts (id INTEGER PRIMARY KEY AUTOINCREMENT, user TEXT NOT NULL, date TEXT NOT NULL, day TEXT, plan TEXT, note TEXT)`,
  `CREATE TABLE IF NOT EXISTS sets (id INTEGER PRIMARY KEY AUTOINCREMENT, workout_id INTEGER NOT NULL,
     exercise TEXT NOT NULL, set_no INTEGER, reps INTEGER, weight_kg REAL)`,
  `CREATE INDEX IF NOT EXISTS workouts_user ON workouts(user, date)`,
  `CREATE TABLE IF NOT EXISTS checkins (user TEXT NOT NULL, date TEXT NOT NULL, sleep_h REAL, energy INTEGER, mood INTEGER,
     stress INTEGER, note TEXT, PRIMARY KEY (user, date))`,
  `CREATE TABLE IF NOT EXISTS coach (id INTEGER PRIMARY KEY AUTOINCREMENT, user TEXT NOT NULL, ts TEXT NOT NULL, role TEXT NOT NULL, content TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS login_fail (ts INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS site_visits (id INTEGER PRIMARY KEY AUTOINCREMENT, ts TEXT NOT NULL, day TEXT NOT NULL, site TEXT, kind TEXT, path TEXT,
     tag TEXT, ref TEXT, country TEXT, region TEXT, city TEXT, org TEXT, device TEXT, os TEXT, browser TEXT, visitor TEXT, bot INTEGER DEFAULT 0)`,
  `CREATE INDEX IF NOT EXISTS site_visits_day ON site_visits (day)`,
  `CREATE TABLE IF NOT EXISTS stats_login_fail (ts INTEGER NOT NULL)`,
  // Money Ledger (served at /money/): one row per entry, plus one settings document per person
  `CREATE TABLE IF NOT EXISTS money_entries (user TEXT NOT NULL, id TEXT NOT NULL, type TEXT NOT NULL, amount REAL NOT NULL, date TEXT NOT NULL,
     cat_id TEXT, category TEXT, note TEXT, tags TEXT, ts INTEGER, updated INTEGER, PRIMARY KEY (user, id))`,
  `CREATE INDEX IF NOT EXISTS money_entries_date ON money_entries (user, date)`,
  `CREATE TABLE IF NOT EXISTS money_settings (user TEXT PRIMARY KEY, data TEXT NOT NULL, updated INTEGER)`,
];
let schemaReady = null;
// weight2_kg = the right-hand dumbbell (weight_kg is the left); added to older databases here.
const ensureSchema = (env) => (schemaReady ||= env.DB.batch(SCHEMA.map((s) => env.DB.prepare(s)))
  .then(() => env.DB.prepare("ALTER TABLE sets ADD COLUMN weight2_kg REAL").run().catch(() => null))
  // Money Ledger: which account an entry belongs to, and the target account of a transfer
  .then(() => env.DB.prepare("ALTER TABLE money_entries ADD COLUMN acc TEXT").run().catch(() => null))
  .then(() => env.DB.prepare("ALTER TABLE money_entries ADD COLUMN acc_to TEXT").run().catch(() => null))
  .catch((e) => { schemaReady = null; throw e; }));

// ---------- helpers ----------
const istNow = () => new Date(Date.now() + 330 * 60000);
export const istToday = () => istNow().toISOString().slice(0, 10);
// The app sends the phone's own date, so "today" matches where you are (not only India). Ignored if it is more than a day from IST.
const clientDate = (request) => {
  const h = request.headers.get("x-client-date"), ist = istToday();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(h || "")) return ist;
  return Math.abs(new Date(h + "T00:00:00Z") - new Date(ist + "T00:00:00Z")) <= 86400000 ? h : ist;
};
const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...headers } });
const bad = (msg, status = 400) => json({ error: msg }, status);
const num = (v, min, max) => { const n = Number(v); return v === "" || v == null || !isFinite(n) || n < min || n > max ? null : n; };
const str = (v, max = 200) => (v == null ? null : String(v).slice(0, max));
const isDate = (d) => typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d);
const all = (env, sql, ...b) => env.DB.prepare(sql).bind(...b).all().then((r) => r.results);
const first = (env, sql, ...b) => env.DB.prepare(sql).bind(...b).first();
const run = (env, sql, ...b) => env.DB.prepare(sql).bind(...b).run();

// ---------- login (signed cookie) ----------
const enc = new TextEncoder();
async function hmac(secret, msg) {
  const key = await crypto.subtle.importKey("raw", enc.encode("fithub-session:" + secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(msg));
  return btoa(String.fromCharCode(...new Uint8Array(sig))).replace(/[+/=]/g, (c) => ({ "+": "-", "/": "_", "=": "" }[c]));
}
async function sameText(a, b) { // constant-time compare via hashes
  const [x, y] = await Promise.all([a, b].map((s) => crypto.subtle.digest("SHA-256", enc.encode(s))));
  const u = new Uint8Array(x), v = new Uint8Array(y); let d = 0; for (let i = 0; i < u.length; i++) d |= u[i] ^ v[i]; return d === 0;
}
// users come from secrets named PASSWORD_<NAME>
export function users(env) {
  const out = {};
  for (const k of Object.keys(env)) if (/^PASSWORD_[A-Z0-9_]{1,30}$/.test(k) && typeof env[k] === "string" && env[k]) out[k.slice(9).toLowerCase()] = env[k];
  return out;
}
async function makeSession(user, pw) {
  const exp = Date.now() + 30 * 86400000;
  return `${user}.${exp}.${await hmac(pw, user + "." + exp)}`;
}
async function sessionUser(request, env) {
  const m = (request.headers.get("cookie") || "").match(/(?:^|;\s*)fh_session=([^;]+)/);
  if (!m) return null;
  const [user, exp, sig] = m[1].split(".");
  const pw = users(env)[user];
  if (!pw || !exp || !sig || Number(exp) < Date.now()) return null;
  return (await sameText(sig, await hmac(pw, user + "." + exp))) ? user : null;
}
const cookie = (value, maxAge) => `fh_session=${value}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${maxAge}`;

async function login(request, env) {
  const all_ = users(env);
  if (!Object.keys(all_).length) return bad("Add a PASSWORD_<NAME> secret in Cloudflare first.", 503);
  const hourAgo = Date.now() - 3600000;
  await run(env, "DELETE FROM login_fail WHERE ts < ?", hourAgo);
  const { n } = await first(env, "SELECT COUNT(*) AS n FROM login_fail");
  if (n >= 10) return bad("Too many wrong attempts. Try again in an hour.", 429);
  const body = await request.json().catch(() => ({}));
  const user = String(body.user || "").trim().toLowerCase();
  const pw = all_[user];
  const ok = await sameText(String(body.password || ""), pw || "\u0000no-user");
  if (!pw || !ok) {
    await run(env, "INSERT INTO login_fail (ts) VALUES (?)", Date.now());
    return bad("Wrong name or password.", 401);
  }
  return json({ ok: true, user }, 200, { "set-cookie": cookie(await makeSession(user, pw), 30 * 86400) });
}

// ---------- targets (estimates) ----------
export function targets(p) {
  if (!p || !p.weight_kg || !p.height_cm || !p.age) return null;
  const bmr = 10 * p.weight_kg + 6.25 * p.height_cm - 5 * p.age + (p.sex === "female" ? -161 : 5);
  const activity = { low: 1.375, moderate: 1.55, high: 1.725 }[p.activity || "moderate"] || 1.55;
  const maintain = bmr * activity;
  const goalAdj = { bulk: 300, recomp: 0, cut: -350, fitness: -150 }[p.goal || "bulk"] ?? 0; // gentle deficit for "lose a little fat"
  const floor = p.sex === "female" ? 1300 : 1600; // never suggest less than this
  const kcal = Math.max(floor, Math.round((maintain + goalAdj) / 10) * 10);
  const protein = Math.round(p.weight_kg * (p.goal === "cut" ? 1.8 : p.goal === "fitness" ? 1.6 : 1.8));
  const fat = Math.round((kcal * 0.25) / 9);
  const carbs = Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4));
  return { bmr: Math.round(bmr), maintain: Math.round(maintain), kcal, protein, carbs, fat, water_l: Math.round(p.weight_kg * 0.035 * 10) / 10 };
}
async function getProfile(env, user) {
  const r = await first(env, "SELECT data FROM profile WHERE user = ?", user);
  return r ? JSON.parse(r.data) : null;
}
const effTargets = (p) => { const t = targets(p); return t && p.kcal_override ? { ...t, kcal: p.kcal_override } : t; };

// ---------- summaries used by Today and the coach ----------
async function daySummary(env, user, date) {
  const t = await first(env, "SELECT COALESCE(SUM(kcal),0) kcal, COALESCE(SUM(protein),0) protein, COALESCE(SUM(carbs),0) carbs, COALESCE(SUM(fat),0) fat FROM meals WHERE user = ? AND date = ?", user, date);
  const w = await first(env, "SELECT id, day FROM workouts WHERE user = ? AND date = ? ORDER BY id DESC LIMIT 1", user, date);
  return { date, ...t, workout: w || null };
}
export async function weekContext(env, user, today = istToday()) {
  const since = new Date(new Date(today + "T00:00:00Z").getTime() - 6 * 86400000).toISOString().slice(0, 10);
  const [profile, food, workouts, weights, checkin, lastDay] = await Promise.all([
    getProfile(env, user),
    all(env, "SELECT date, ROUND(SUM(kcal)) kcal, ROUND(SUM(protein)) protein FROM meals WHERE user = ? AND date >= ? GROUP BY date ORDER BY date", user, since),
    all(env, `SELECT w.date, w.day, COUNT(s.id) sets FROM workouts w LEFT JOIN sets s ON s.workout_id = w.id
              WHERE w.user = ? AND w.date >= ? GROUP BY w.id ORDER BY w.date`, user, since),
    all(env, "SELECT date, weight_kg FROM body_log WHERE user = ? AND weight_kg IS NOT NULL ORDER BY date DESC LIMIT 8", user),
    first(env, "SELECT * FROM checkins WHERE user = ? ORDER BY date DESC LIMIT 1", user),
    first(env, "SELECT day FROM workouts WHERE user = ? ORDER BY date DESC, id DESC LIMIT 1", user),
  ]);
  const plan = planForUser(user, profile);
  // The calendar decides the workout: Monday to Saturday, Sunday is rest (then "next" is Monday's workout).
  const todayKey = dayForDate(today, plan);
  const tomorrow = new Date(new Date(today + "T00:00:00Z").getTime() + 86400000).toISOString().slice(0, 10);
  return { user, today, profile, targets: profile ? effTargets(profile) : null, food, todayFood: await daySummary(env, user, today),
           workouts, weights, checkin, plan, next: todayKey || dayForDate(tomorrow, plan), restToday: !todayKey };
}

// best set per exercise on its latest date (for progression hints)
async function lastPerformance(env, user) {
  const rows = await all(env, `SELECT s.exercise, w.date, MAX(s.weight_kg) weight, MAX(s.reps) reps FROM sets s
     JOIN workouts w ON w.id = s.workout_id WHERE w.user = ? GROUP BY s.exercise, w.date ORDER BY w.date DESC`, user);
  const out = {};
  for (const r of rows) if (!out[r.exercise]) out[r.exercise] = r;
  return out;
}
const idOf = (path) => num(path.split("/").pop(), 1, 1e12);

// ---------- API ----------

// ---------- Money Ledger ----------
const MONEY_ID = /^[A-Za-z0-9_-]{1,40}$/;
function cleanMoney(b, id) {
  if (!b || typeof b !== "object" || !MONEY_ID.test(id)) return null;
  const type = ["income", "expense", "transfer"].includes(b.type) ? b.type : null;
  const amount = num(b.amount, 0.01, 1e9);
  if (!type || amount == null || !isDate(b.date)) return null;
  const acc = str(b.acc, 40) || "", accTo = type === "transfer" ? str(b.accTo, 40) || "" : "";
  if (type === "transfer" && (!acc || !accTo || acc === accTo)) return null;
  const tags = (Array.isArray(b.tags) ? b.tags : []).map((t) => String(t).trim().slice(0, 24)).filter(Boolean).slice(0, 12);
  const ts = Number.isFinite(Number(b.ts)) && Number(b.ts) > 0 ? Math.round(Number(b.ts)) : Date.now();
  return { id, type, amount: Math.round(amount * 100) / 100, date: b.date, catId: str(b.catId, 40) || "", category: str(b.category, 60) || "", note: str(b.note, 80) || "", tags, ts, acc, accTo };
}
const moneyRow = (r) => ({ id: r.id, type: r.type, amount: r.amount, date: r.date, catId: r.cat_id || "", category: r.category || "", note: r.note || "", tags: (() => { try { return JSON.parse(r.tags || "[]"); } catch { return []; } })(), ts: r.ts || 0, acc: r.acc || "", accTo: r.acc_to || "" });
const moneyUpsert = (env, user, e, verb = "INSERT OR REPLACE") => env.DB.prepare(
  `${verb} INTO money_entries (user, id, type, amount, date, cat_id, category, note, tags, ts, updated, acc, acc_to) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
  .bind(user, e.id, e.type, e.amount, e.date, e.catId, e.category, e.note, JSON.stringify(e.tags), e.ts, Date.now(), e.acc, e.accTo);

async function moneyApi(request, env, user, path, body) {
  const method = request.method;
  if (path === "/api/money" && method === "GET") {
    const rows = await all(env, "SELECT * FROM money_entries WHERE user = ? ORDER BY date DESC, ts DESC LIMIT 50000", user);
    const st = await first(env, "SELECT data, updated FROM money_settings WHERE user = ?", user);
    let settings = null; try { settings = st ? JSON.parse(st.data) : null; } catch {}
    return json({ user, entries: rows.map(moneyRow), settings });
  }
  const m = path.match(/^\/api\/money\/entries\/([^/]+)$/);
  if (m && method === "PUT") {
    const e = cleanMoney(body, decodeURIComponent(m[1]));
    if (!e) return bad("That entry is not valid (needs a type, an amount above zero and a date; a transfer needs two different accounts).");
    await moneyUpsert(env, user, e).run();
    return json({ ok: true });
  }
  if (m && method === "DELETE") {
    await run(env, "DELETE FROM money_entries WHERE user = ? AND id = ?", user, decodeURIComponent(m[1]));
    return json({ ok: true });
  }
  if (path === "/api/money/settings" && method === "PUT") {
    const st = body && body.settings;
    if (!st || typeof st !== "object" || !Array.isArray(st.cats) || !Array.isArray(st.groups)) return bad("Settings are not valid.");
    const text = JSON.stringify(st);
    if (text.length > 200000) return bad("Settings are too large.");
    await run(env, "INSERT INTO money_settings (user, data, updated) VALUES (?, ?, ?) ON CONFLICT(user) DO UPDATE SET data = excluded.data, updated = excluded.updated", user, text, Date.now());
    return json({ ok: true });
  }
  // bring in entries from the old app or a CSV; existing ids are left as they are, so importing twice is safe
  if (path === "/api/money/import" && method === "POST") {
    const list = Array.isArray(body && body.entries) ? body.entries.slice(0, 2000) : [];
    const clean = [];
    for (const raw of list) { const e = cleanMoney(raw, String(raw && raw.id || "")); if (e) clean.push(e); }
    let added = 0;
    for (let i = 0; i < clean.length; i += 80) {
      const res = await env.DB.batch(clean.slice(i, i + 80).map((e) => moneyUpsert(env, user, e, "INSERT OR IGNORE")));
      added += res.reduce((n, r) => n + ((r.meta && r.meta.changes) || 0), 0);
    }
    return json({ ok: true, received: list.length, valid: clean.length, accepted: added });
  }
  return null;
}

async function api(request, env, path) {
  const method = request.method;
  if (path === "/api/login" && method === "POST") return login(request, env);
  if (path === "/api/logout" && method === "POST") return json({ ok: true }, 200, { "set-cookie": cookie("", 0) });
  if (path === "/api/session") {
    const user = await sessionUser(request, env);
    return json({ user, configured: Object.keys(users(env)).length > 0 });
  }
  const user = await sessionUser(request, env);
  if (!user) return bad("Please log in.", 401);
  if (method !== "GET" && request.headers.get("sec-fetch-site") && request.headers.get("sec-fetch-site") !== "same-origin") return bad("Blocked.", 403);
  const body = method === "GET" ? null : await request.json().catch(() => ({}));
  const q = new URL(request.url).searchParams;
  const today = clientDate(request);

  if (path === "/api/money" || path.startsWith("/api/money/")) return (await moneyApi(request, env, user, path, body)) || bad("Not found.", 404);

  // profile
  if (path === "/api/profile") {
    if (method === "GET") { const p = await getProfile(env, user); return json({ user, profile: p, targets: p ? effTargets(p) : null, plan: planForUser(user, p).name }); }
    const p = {
      name: str(body.name, 40), sex: body.sex === "female" ? "female" : "male", age: num(body.age, 14, 90),
      height_cm: num(body.height_cm, 120, 230), weight_kg: num(body.weight_kg, 30, 250),
      activity: ["low", "moderate", "high"].includes(body.activity) ? body.activity : "moderate",
      goal: ["bulk", "recomp", "cut", "fitness"].includes(body.goal) ? body.goal : "bulk",
      diet: str(body.diet, 60), days_per_week: num(body.days_per_week, 2, 6) || 3,
      notes: str(body.notes, 500), kcal_override: num(body.kcal_override, 1200, 5000),
    };
    await run(env, "INSERT INTO profile (user, data, updated) VALUES (?, ?, ?) ON CONFLICT(user) DO UPDATE SET data = excluded.data, updated = excluded.updated", user, JSON.stringify(p), new Date().toISOString());
    return json({ user, profile: p, targets: effTargets(p), plan: planForUser(user, p).name });
  }

  // Aishu's tap-to-log diet plan (other logins get nothing)
  if (path === "/api/diet") return json({ diet: user === "aishu" ? AISHU_DIET : null });

  if (path === "/api/today") {
    const ctx = await weekContext(env, user, today);
    const meals = await all(env, "SELECT * FROM meals WHERE user = ? AND date = ? ORDER BY id", user, ctx.today);
    return json({ ...ctx, meals });
  }

  // workouts
  if (path === "/api/plan") {
    const ctx = await weekContext(env, user, today);
    return json({ plan: ctx.plan, last: await lastPerformance(env, user), next: ctx.next, restToday: ctx.restToday });
  }
  if (path === "/api/workouts" && method === "GET") {
    const rows = await all(env, `SELECT w.id, w.date, w.day, w.note, s.exercise, s.set_no, s.reps, s.weight_kg, s.weight2_kg FROM workouts w
      LEFT JOIN sets s ON s.workout_id = w.id WHERE w.user = ? ORDER BY w.date DESC, w.id DESC, s.id LIMIT 400`, user);
    const map = new Map();
    for (const r of rows) {
      if (!map.has(r.id)) map.set(r.id, { id: r.id, date: r.date, day: r.day, note: r.note, sets: [] });
      if (r.exercise) map.get(r.id).sets.push({ exercise: r.exercise, set_no: r.set_no, reps: r.reps, weight_kg: r.weight_kg, weight2_kg: r.weight2_kg });
    }
    return json({ workouts: [...map.values()].slice(0, 30) });
  }
  if (path === "/api/workouts" && method === "POST") {
    const date = isDate(body.date) ? body.date : today;
    const sets = (Array.isArray(body.sets) ? body.sets : []).slice(0, 80)
      .map((s, i) => ({ exercise: str(s.exercise, 60), set_no: num(s.set_no, 1, 20) || i + 1, reps: num(s.reps, 0, 300), weight_kg: num(s.weight_kg, 0, 500), weight2_kg: num(s.weight2_kg, 0, 500) }))
      .filter((s) => s.exercise && s.reps != null);
    if (!sets.length) return bad("Add at least one set with reps.");
    const plan = planForUser(user, await getProfile(env, user)).key;
    // One workout per person, date and day: saving an exercise again replaces its earlier sets, so you can save after each exercise.
    const dayKey = str(body.day, 20), note = str(body.note, 300);
    let w = await first(env, "SELECT id FROM workouts WHERE user = ? AND date = ? AND day IS ? ORDER BY id LIMIT 1", user, date, dayKey || null);
    if (w) { if (note) await env.DB.prepare("UPDATE workouts SET note = ? WHERE id = ?").bind(note, w.id).run(); }
    else w = await first(env, "INSERT INTO workouts (user, date, day, plan, note) VALUES (?, ?, ?, ?, ?) RETURNING id", user, date, dayKey, plan, note);
    const names = [...new Set(sets.map((s) => s.exercise))];
    await env.DB.batch([
      ...names.map((n) => env.DB.prepare("DELETE FROM sets WHERE workout_id = ? AND exercise = ?").bind(w.id, n)),
      ...sets.map((s) => env.DB.prepare("INSERT INTO sets (workout_id, exercise, set_no, reps, weight_kg, weight2_kg) VALUES (?,?,?,?,?,?)").bind(w.id, s.exercise, s.set_no, s.reps, s.weight_kg, s.weight2_kg)),
    ]);
    return json({ ok: true, id: w.id });
  }
  if (path.startsWith("/api/workouts/") && method === "PATCH") {
    // move a workout to another date (for entries saved under the wrong day)
    const id = idOf(path); if (!id) return bad("Bad id.");
    if (!isDate(body.date)) return bad("Pick a valid date.");
    const own = await first(env, "SELECT id, day FROM workouts WHERE id = ? AND user = ?", id, user); if (!own) return bad("Not found.", 404);
    const same = await first(env, "SELECT id FROM workouts WHERE user = ? AND date = ? AND day IS ? AND id <> ? ORDER BY id LIMIT 1", user, body.date, own.day, id);
    if (same) await env.DB.batch([
      env.DB.prepare("DELETE FROM sets WHERE workout_id = ? AND exercise IN (SELECT exercise FROM sets WHERE workout_id = ?)").bind(same.id, id),
      env.DB.prepare("UPDATE sets SET workout_id = ? WHERE workout_id = ?").bind(same.id, id),
      env.DB.prepare("DELETE FROM workouts WHERE id = ? AND user = ?").bind(id, user),
    ]);
    else await env.DB.prepare("UPDATE workouts SET date = ? WHERE id = ? AND user = ?").bind(body.date, id, user).run();
    return json({ ok: true });
  }
  if (path.startsWith("/api/workouts/") && method === "DELETE") {
    const id = idOf(path); if (!id) return bad("Bad id.");
    const own = await first(env, "SELECT id FROM workouts WHERE id = ? AND user = ?", id, user); if (!own) return bad("Not found.", 404);
    await env.DB.batch([env.DB.prepare("DELETE FROM sets WHERE workout_id = ?").bind(id), env.DB.prepare("DELETE FROM workouts WHERE id = ? AND user = ?").bind(id, user)]);
    return json({ ok: true });
  }

  // food
  if (path === "/api/food/estimate" && method === "POST") {
    const text = str(body.text, 400); if (!text) return bad("Describe what you ate.");
    try { return json(await estimateMeal(env, text)); }
    catch (e) { return bad("Couldn't estimate right now: " + String(e.message || e).slice(0, 120), 502); }
  }
  if (path === "/api/meals" && method === "GET") {
    const date = isDate(q.get("date")) ? q.get("date") : today;
    return json({ date, meals: await all(env, "SELECT * FROM meals WHERE user = ? AND date = ? ORDER BY id", user, date), total: await daySummary(env, user, date) });
  }
  if (path === "/api/meals" && method === "POST") {
    const date = isDate(body.date) ? body.date : today;
    const items = (Array.isArray(body.items) ? body.items : []).slice(0, 20)
      .map((it) => ({ name: str(it.name, 80), kcal: num(it.kcal, 0, 5000), protein: num(it.protein, 0, 400), carbs: num(it.carbs, 0, 800), fat: num(it.fat, 0, 400) }))
      .filter((it) => it.name && it.kcal != null);
    if (!items.length) return bad("Nothing to save.");
    const time = istNow().toISOString().slice(11, 16), meal = str(body.meal, 20), source = str(body.source, 10) || "manual";
    await env.DB.batch(items.map((it) => env.DB.prepare("INSERT INTO meals (user,date,time,meal,name,kcal,protein,carbs,fat,source) VALUES (?,?,?,?,?,?,?,?,?,?)")
      .bind(user, date, time, meal, it.name, it.kcal, it.protein, it.carbs, it.fat, source)));
    if (body.saveAsFood) {
      const s = items.reduce((a, b) => ({ kcal: a.kcal + b.kcal, protein: a.protein + (b.protein || 0), carbs: a.carbs + (b.carbs || 0), fat: a.fat + (b.fat || 0) }), { kcal: 0, protein: 0, carbs: 0, fat: 0 });
      await run(env, "INSERT INTO foods (user, name, serving, kcal, protein, carbs, fat) VALUES (?,?,?,?,?,?,?)", user, str(body.saveAsFood, 60), "1 serving", s.kcal, s.protein, s.carbs, s.fat);
    }
    return json({ ok: true });
  }
  if (path.startsWith("/api/meals/") && method === "DELETE") {
    const id = idOf(path); if (!id) return bad("Bad id.");
    await run(env, "DELETE FROM meals WHERE id = ? AND user = ?", id, user); return json({ ok: true });
  }
  if (path === "/api/foods" && method === "GET") return json({ foods: await all(env, "SELECT * FROM foods WHERE user = ? ORDER BY name", user) });
  if (path.startsWith("/api/foods/") && method === "DELETE") {
    const id = idOf(path); if (!id) return bad("Bad id.");
    await run(env, "DELETE FROM foods WHERE id = ? AND user = ?", id, user); return json({ ok: true });
  }

  // body
  if (path === "/api/body" && method === "GET") {
    const p = await getProfile(env, user);
    return json({
      goal: p && p.goal, targets: p ? effTargets(p) : null,
      body: await all(env, "SELECT * FROM body_log WHERE user = ? ORDER BY date DESC LIMIT 120", user),
      calories: await all(env, "SELECT date, ROUND(SUM(kcal)) kcal, ROUND(SUM(protein)) protein FROM meals WHERE user = ? GROUP BY date ORDER BY date DESC LIMIT 30", user),
    });
  }
  if (path === "/api/body" && method === "POST") {
    const date = isDate(body.date) ? body.date : today;
    await run(env, `INSERT INTO body_log (user, date, weight_kg, waist_cm, note) VALUES (?,?,?,?,?) ON CONFLICT(user, date) DO UPDATE SET
      weight_kg = COALESCE(excluded.weight_kg, body_log.weight_kg), waist_cm = COALESCE(excluded.waist_cm, body_log.waist_cm), note = COALESCE(excluded.note, body_log.note)`,
      user, date, num(body.weight_kg, 30, 250), num(body.waist_cm, 40, 200), str(body.note, 200));
    return json({ ok: true });
  }

  // mind check-in
  if (path === "/api/checkin" && method === "POST") {
    const date = isDate(body.date) ? body.date : today;
    await run(env, `INSERT INTO checkins (user, date, sleep_h, energy, mood, stress, note) VALUES (?,?,?,?,?,?,?) ON CONFLICT(user, date) DO UPDATE SET
      sleep_h=excluded.sleep_h, energy=excluded.energy, mood=excluded.mood, stress=excluded.stress, note=excluded.note`,
      user, date, num(body.sleep_h, 0, 16), num(body.energy, 1, 5), num(body.mood, 1, 5), num(body.stress, 1, 5), str(body.note, 300));
    return json({ ok: true });
  }

  // AI trainer briefing for one workout day
  if (path === "/api/workout-tips" && method === "POST") {
    const ctx = await weekContext(env, user, today);
    const day = String(body.day || ctx.next);
    if (!ctx.plan.days[day]) return bad("Unknown workout day.");
    ctx.last = await lastPerformance(env, user);
    try { return json({ tips: await workoutTips(env, ctx, day) }); }
    catch (e) { return bad("The trainer couldn't answer right now: " + String(e.message || e).slice(0, 120), 502); }
  }

  // coach
  if (path === "/api/coach" && method === "GET") return json({ messages: (await all(env, "SELECT role, content, ts FROM coach WHERE user = ? ORDER BY id DESC LIMIT 40", user)).reverse() });
  if (path === "/api/coach" && method === "POST") {
    const text = str(body.message, 1500); if (!text) return bad("Type a message.");
    const history = (await all(env, "SELECT role, content FROM coach WHERE user = ? ORDER BY id DESC LIMIT 10", user)).reverse();
    const ctx = await weekContext(env, user, today);
    ctx.last = await lastPerformance(env, user);
    let reply;
    try { reply = await coachReply(env, ctx, history, text, body.mode); }
    catch (e) { return bad("The coach couldn't answer right now: " + String(e.message || e).slice(0, 120), 502); }
    const ts = new Date().toISOString();
    await env.DB.batch([
      env.DB.prepare("INSERT INTO coach (user, ts, role, content) VALUES (?, ?, 'user', ?)").bind(user, ts, text),
      env.DB.prepare("INSERT INTO coach (user, ts, role, content) VALUES (?, ?, 'assistant', ?)").bind(user, ts, reply),
    ]);
    return json({ reply });
  }
  if (path === "/api/coach" && method === "DELETE") { await run(env, "DELETE FROM coach WHERE user = ?", user); return json({ ok: true }); }

  // backup of this person's data
  if (path === "/api/export") {
    const out = { user, exported: new Date().toISOString() };
    for (const tbl of ["profile", "body_log", "foods", "meals", "workouts", "checkins", "coach"]) out[tbl] = await all(env, `SELECT * FROM ${tbl} WHERE user = ?`, user);
    out.sets = await all(env, "SELECT s.* FROM sets s JOIN workouts w ON w.id = s.workout_id WHERE w.user = ?", user);
    return json(out, 200, { "content-disposition": `attachment; filename="fithub-${user}-${istToday()}.json"` });
  }
  return bad("Not found.", 404);
}

// ---------- portfolio visit log ----------
const clip = (v, n) => (v == null || v === "" ? null : String(v).replace(/[\u0000-\u001f]/g, "").slice(0, n));

async function saveVisit(env, v) {
  await ensureSchema(env);
  const ts = new Date().toISOString();
  const day = new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10);
  const tag = clip(v.tag, 40); const safeTag = tag && /^[a-z0-9_-]+$/i.test(tag) ? tag.toLowerCase() : null;
  await run(env, `INSERT INTO site_visits (ts, day, site, kind, path, tag, ref, country, region, city, org, device, os, browser, visitor, bot)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ts, day, clip(v.site, 60), v.kind === "resume" ? "resume" : "view", clip(v.path, 120), safeTag, clip(v.ref, 80), clip(v.country, 4), clip(v.region, 60),
    clip(v.city, 60), clip(v.org, 80), clip(v.device, 12), clip(v.os, 20), clip(v.browser, 24), clip(v.visitor, 16), v.bot ? 1 : 0);
  if (Math.random() < 0.02) await run(env, "DELETE FROM site_visits WHERE day < date('now', '-400 days')");
}

async function visitStats(env, bots, tag) {
  const w = "WHERE day >= date('now', '+330 minutes', '-29 days')" + (bots ? "" : " AND bot = 0") + (tag ? " AND tag = ?" : "");
  const b = tag ? [tag] : [];
  const today = new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10);
  const top = (col, n = 8) => all(env, `SELECT COALESCE(${col}, '') AS k, COUNT(*) AS n, COUNT(DISTINCT visitor) AS u FROM site_visits ${w} AND kind = 'view' GROUP BY 1 ORDER BY n DESC LIMIT ${n}`, ...b);
  const [days, totals, tags, refs, cities, countries, orgs, devices, browsers, recent, allTags] = await Promise.all([
    all(env, `SELECT day, SUM(kind = 'view') AS views, COUNT(DISTINCT CASE WHEN kind = 'view' THEN visitor END) AS visitors, SUM(kind = 'resume') AS resume FROM site_visits ${w} GROUP BY day ORDER BY day`, ...b),
    first(env, `SELECT SUM(kind = 'view') AS views, SUM(kind = 'resume') AS resume,
       SUM(kind = 'view' AND day = ?) AS today, COUNT(DISTINCT CASE WHEN kind = 'view' AND day = ? THEN visitor END) AS today_u,
       SUM(kind = 'view' AND day >= date(?, '-6 days')) AS week, COUNT(DISTINCT CASE WHEN kind = 'view' AND day >= date(?, '-6 days') THEN visitor END) AS week_u
       FROM site_visits ${w}`, today, today, today, today, ...b),
    top("tag"), top("ref"), top("city || ', ' || country"), top("country"), top("org"), top("device || ' · ' || os"), top("browser"),
    all(env, `SELECT ts, kind, path, tag, ref, city, region, country, org, device, os, browser, bot FROM site_visits ${w} ORDER BY id DESC LIMIT 100`, ...b),
    all(env, "SELECT tag, COUNT(*) AS n, MAX(ts) AS last FROM site_visits WHERE tag IS NOT NULL AND bot = 0 GROUP BY tag ORDER BY last DESC LIMIT 50"),
  ]);
  return { today, days, totals, tags, refs, cities, countries, orgs, devices, browsers, recent, allTags };
}

// The default export is an RPC entrypoint. The portfolio (ajaykumar.is-a.dev) calls these methods over
// its FITHUB service binding: track() logs a visit, visitStats() feeds the private /stats page, and
// statsLogin()/statsSession() check the FitHub login for it. None of them can be reached from the web.
export default class FitHub extends WorkerEntrypoint {
  async track(v) {
    try { await saveVisit(this.env, v || {}); return true; } catch (e) { console.log("track error", String(e)); return false; }
  }
  async visitStats(opts) {
    await ensureSchema(this.env);
    const tag = opts && typeof opts.tag === "string" && /^[a-z0-9_-]{1,40}$/.test(opts.tag) ? opts.tag : null;
    return visitStats(this.env, !!(opts && opts.bots), tag);
  }
  // /stats login uses the FitHub login; only the site owner (STATS_USER, default "ajay") is allowed.
  async statsLogin(name, password) {
    const env = this.env; await ensureSchema(env);
    const r = await first(env, "SELECT COUNT(*) AS n FROM stats_login_fail WHERE ts > ?", Date.now() - 3600000);
    if (r && r.n >= 10) return { error: "Too many wrong tries. Wait an hour and try again." };
    const user = String(name || "").trim().toLowerCase();
    const pw = users(env)[user];
    const ok = !!pw && user === String(env.STATS_USER || "ajay").toLowerCase() && (await sameText(String(password || ""), pw));
    if (!ok) {
      await run(env, "INSERT INTO stats_login_fail (ts) VALUES (?)", Date.now());
      await run(env, "DELETE FROM stats_login_fail WHERE ts < ?", Date.now() - 86400000);
      return { error: "Wrong name or password (only the site owner can open this page)." };
    }
    const exp = Date.now() + 30 * 86400000;
    return { token: `${user}.${exp}.${await hmac(pw, "stats." + user + "." + exp)}` };
  }
  async statsSession(token) {
    const [user, exp, sig] = String(token || "").split(".");
    const pw = users(this.env)[user];
    if (!pw || !exp || !sig || Number(exp) < Date.now() || user !== String(this.env.STATS_USER || "ajay").toLowerCase()) return false;
    return sameText(sig, await hmac(pw, "stats." + user + "." + exp));
  }
  async fetch(request) {
    const env = this.env;
    const url = new URL(request.url);
    if (url.pathname.startsWith("/_worker.js") || url.pathname.startsWith("/_routes.json") || url.pathname.startsWith("/.assetsignore")) return new Response("Not found", { status: 404 });
    // The Money Ledger app (/money/) talks to /money/api/*: login, logout and session are FitHub's own; the rest is its data.
    if (url.pathname.startsWith("/money/api/")) {
      const rest = url.pathname.slice("/money/api".length);
      const path = ["/login", "/logout", "/session"].includes(rest) ? "/api" + rest : rest === "/data" ? "/api/money" : "/api/money" + rest;
      try { await ensureSchema(env); return await api(request, env, path); }
      catch (e) { console.log("money api error", String((e && e.stack) || e)); return bad("Server error: " + String((e && e.message) || e).replace(/\s+/g, " ").slice(0, 140), 500); }
    }
    if (url.pathname.startsWith("/api/")) {
      try { await ensureSchema(env); return await api(request, env, url.pathname); }
      catch (e) { console.log("api error", String((e && e.stack) || e)); return bad("Server error: " + String((e && e.message) || e).replace(/\s+/g, " ").slice(0, 140), 500); }
    }
    return env.ASSETS.fetch(request);
  }
}
