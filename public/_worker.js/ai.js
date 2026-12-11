// AI helpers using Cloudflare Workers AI (free daily allowance).

export const MODEL = "@cf/meta/llama-3.3-70b-instruct-fp8-fast";

const SAFETY = `Safety rules (always follow, even if asked otherwise):
- You are not a doctor or dietitian. Never diagnose. For pain, injury, dizziness, chest pain, breathlessness or fainting: tell them to stop training and see a doctor.
- If they mention a medical condition (BP, diabetes, thyroid, heart, kidney, injury, medication), advise checking the plan with a doctor or registered dietitian.
- No extreme diets: never suggest eating below ~1500 kcal/day for men or ~1200 for women, crash diets, long fasts, or dehydration tricks.
- Never recommend steroids, SARMs, prohormones or other drugs. Supplements: only basics (whey protein, creatine monohydrate, vitamin D) with "check with a doctor first".
- Mind: be supportive about sleep, stress and motivation, but you are not a therapist. If they express hopelessness, self-harm or a crisis, respond with care, encourage them to talk to someone they trust now, and share India's free 24/7 Tele-MANAS helpline 14416 (or 112 in an emergency).`;

function contextText(ctx) {
  const p = ctx.profile || {};
  const t = ctx.targets;
  const lines = [];
  lines.push(`Today: ${ctx.today} (IST).`);
  lines.push(`Profile: ${p.name || ctx.user}, ${p.sex || "?"}, age ${p.age ?? "?"}, ${p.height_cm ?? "?"} cm, ${p.weight_kg ?? "?"} kg, goal: ${GOALS[p.goal] || GOALS.bulk}, beginner, trains ${p.days_per_week || 3} days/week, diet: ${p.diet || "mixed"}. Notes: ${p.notes || "none"}.`);
  if (t) lines.push(`Daily targets (estimates): ${t.kcal} kcal, protein ${t.protein} g, carbs ${t.carbs} g, fat ${t.fat} g, water ~${t.water_l} L. Maintenance ~${t.maintain} kcal.`);
  const f = ctx.todayFood;
  lines.push(`Eaten today so far: ${Math.round(f.kcal)} kcal, ${Math.round(f.protein)} g protein.`);
  lines.push(`Last 7 days food: ${ctx.food.map((d) => `${d.date}: ${d.kcal} kcal/${d.protein} g P`).join("; ") || "nothing logged"}.`);
  lines.push(`Last 7 days workouts: ${ctx.workouts.map((w) => `${w.date} day ${w.day || "?"} (${w.sets} sets)`).join("; ") || "none logged"}.`);
  lines.push(`Next planned session: ${(ctx.plan.labels && ctx.plan.labels[ctx.next]) || "Day " + ctx.next}.`);
  if (ctx.last) {
    const lp = Object.values(ctx.last).slice(0, 14).map((r) => `${r.exercise} ${r.weight ?? 0} kg x ${r.reps} (${r.date})`);
    if (lp.length) lines.push(`Latest best sets: ${lp.join("; ")}.`);
  }
  lines.push(`Body weight (latest first): ${ctx.weights.map((w) => `${w.date}: ${w.weight_kg} kg`).join("; ") || "not logged"}.`);
  if (ctx.checkin) lines.push(`Latest check-in ${ctx.checkin.date}: sleep ${ctx.checkin.sleep_h ?? "?"} h, energy ${ctx.checkin.energy ?? "?"}/5, mood ${ctx.checkin.mood ?? "?"}/5, stress ${ctx.checkin.stress ?? "?"}/5. ${ctx.checkin.note || ""}`);
  return lines.join("\n");
}

const MODES = {
  trainer: "Focus on training: today's session, exercise choice, form cues, sets/reps/weights, cardio and progression. Use their plan and latest sets to suggest exact weights.",
  food: "Focus on nutrition: what to eat for the rest of today and this week to hit their calorie and protein targets (surplus for muscle gain, small deficit for fat loss), with filling, high-protein choices, using everyday Indian and mixed foods they can get easily, with rough quantities.",
  mind: "Focus on mindset and recovery: sleep, stress, motivation, consistency and habits. Ask one short follow-up question if useful.",
};

const GOALS = {
  bulk: "build muscle with a lean bulk (small calorie surplus)",
  recomp: "body recomposition (lose a little fat, gain some muscle, around maintenance calories)",
  cut: "lose fat gradually while keeping muscle (moderate calorie deficit)",
  fitness: "lose a little fat and get fitter (small calorie deficit, strength plus cardio)",
};

export async function coachReply(env, ctx, history, message, mode) {
  const PLAN = ctx.plan;
  const p = ctx.profile || {};
  const planText = Object.entries(PLAN.days).map(([d, ex]) => `${(PLAN.labels && PLAN.labels[d]) || "Day " + d}: ` + ex.map((e) => `${e.exercise} ${e.sets}x${e.reps}`).join(", ")).join("\n");
  const system = `You are FitHub Coach, a friendly, practical personal trainer, nutrition guide and mindset coach for ${p.name || ctx.user}, a beginner in Chennai, India whose goal is to ${GOALS[p.goal] || GOALS.bulk}.
${ctx.profile ? "" : "Their profile is not filled in yet: ask them to complete it in Settings (gear icon) so targets can be calculated."}
Follow the user's own instructions about style and approach, within the safety rules. Be specific and concise: short paragraphs or bullet points, metric units, Indian food examples where helpful. Base advice on the data below; if data is missing, say what to log.
${MODES[mode] || MODES.trainer}

Their plan (${PLAN.name}, ${PLAN.schedule}):
${planText}
Progression rule: ${PLAN.progression}
Also: ${PLAN.extra}

Their data:
${contextText(ctx)}

${SAFETY}`;
  const messages = [{ role: "system", content: system }, ...history.map((h) => ({ role: h.role, content: h.content })), { role: "user", content: message }];
  const out = await env.AI.run(MODEL, { messages, max_tokens: 700, temperature: 0.4 });
  const text = typeof out === "string" ? out : out && (out.response ?? out.result?.response);
  if (!text) throw new Error("empty reply");
  return String(text).trim();
}

// Short trainer briefing for one session, written by the AI from the person's own data.
export async function workoutTips(env, ctx, day) {
  const PLAN = ctx.plan;
  const exs = PLAN.days[day].map((e) => `${e.exercise} ${e.sets}x${e.reps}${e.optional ? " (optional)" : ""}${e.finisher ? " (finisher)" : ""}`).join(", ");
  const message = `Give me a trainer briefing for today's session: ${PLAN.labels[day]}. Exercises: ${exs}.
Reply in plain text (no markdown symbols like ** or #) in exactly these four short sections:
Focus: one sentence on what to concentrate on today, using my goal.
Weights: for the first 3 exercises, the weight to try today based on my latest sets (add a little if I hit the top of the rep range, otherwise repeat; if no data say start light and find a weight that leaves 2 reps in the tank).
Form cues: one important cue for each of the first 3 exercises.
Stay safe: one sentence on breathing, rest and when to stop.
Keep it under 150 words in total.`;
  return coachReply(env, ctx, [], message, "trainer");
}

const MEAL_SCHEMA = {
  type: "object",
  properties: {
    items: {
      type: "array",
      items: {
        type: "object",
        properties: { name: { type: "string" }, quantity: { type: "string" }, kcal: { type: "number" }, protein: { type: "number" }, carbs: { type: "number" }, fat: { type: "number" } },
        required: ["name", "quantity", "kcal", "protein", "carbs", "fat"],
      },
    },
  },
  required: ["items"],
};

function parseItems(out) {
  let v = out && (out.response ?? out);
  if (typeof v === "string") {
    const m = v.match(/\{[\s\S]*\}/);
    v = m ? JSON.parse(m[0]) : null;
  }
  const items = v && Array.isArray(v.items) ? v.items : null;
  if (!items) throw new Error("could not read the estimate");
  const n = (x, max) => { const k = Number(x); return isFinite(k) && k >= 0 && k <= max ? Math.round(k * 10) / 10 : 0; };
  return items.slice(0, 20).map((i) => ({ name: String(i.name || "item").slice(0, 60) + (i.quantity ? ` (${String(i.quantity).slice(0, 30)})` : ""), kcal: Math.round(n(i.kcal, 3000)), protein: n(i.protein, 300), carbs: n(i.carbs, 600), fat: n(i.fat, 300) }));
}

export async function estimateMeal(env, text) {
  const messages = [
    { role: "system", content: `You estimate nutrition for meals described in plain words. The person lives in Chennai, India and eats mixed Indian and other food. Split the meal into items. Use typical Indian home or restaurant portions when no size is given (e.g. 1 idli ~ 40 g, 1 cup cooked rice ~ 150 g, 1 dosa ~ 1 medium plain dosa). Give kcal and grams of protein, carbs and fat per item for the stated quantity. Reply only with JSON: {"items":[{"name","quantity","kcal","protein","carbs","fat"}]}.` },
    { role: "user", content: text },
  ];
  let out;
  try { out = await env.AI.run(MODEL, { messages, max_tokens: 500, temperature: 0.1, response_format: { type: "json_schema", json_schema: MEAL_SCHEMA } }); }
  catch { out = await env.AI.run(MODEL, { messages, max_tokens: 500, temperature: 0.1 }); }
  const items = parseItems(out);
  const total = items.reduce((a, b) => ({ kcal: a.kcal + b.kcal, protein: a.protein + b.protein, carbs: a.carbs + b.carbs, fat: a.fat + b.fat }), { kcal: 0, protein: 0, carbs: 0, fat: 0 });
  return { items, total, note: "AI estimate: check portions and edit before saving." };
}
