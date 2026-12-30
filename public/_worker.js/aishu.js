// Aishu's own training plan and diet plan (nothing here is used for any other login).
// Training: Lower A / Upper A / Easy cycling + abs / Lower B / Upper B / Mixed cardio, Sunday rest.
// Photos come from the same public-domain Free Exercise DB as the other plan's demos.

const e = (exercise, sets, reps, rest) => ({ exercise, sets, reps, rest });
const t = (p, s) => ({ p, s: s || [] });
// New exercises: demo photo id, how-to text and muscles worked.
const X = (demo, muscles, tg, steps, avoid) => ({ demo, how: { muscles, steps: steps.split("|"), avoid }, targets: tg });

const NEW = {
  "Smith or barbell hip thrust": X("Barbell_Hip_Thrust", "Glutes, hamstrings", t(["glutes"], ["hamstrings"]), "Upper back on the bench, pad on the bar, chin tucked.|Drive your hips up until your body is flat from shoulders to knees.|Squeeze your glutes at the top, then lower under control.", "Arching your lower back at the top."),
  "Weighted glute bridge": X("Barbell_Glute_Bridge", "Glutes, hamstrings", t(["glutes"], ["hamstrings"]), "Lie on your back with one dumbbell or kettlebell across your hips.|Push through your heels and lift your hips.|Pause at the top, then lower slowly.", "Pushing through your toes."),
  "Cable pull-through": X("Pull_Through", "Glutes, hamstrings", t(["glutes", "hamstrings"], ["lowerback"]), "Face away from a low cable, rope between your legs.|Push your hips back with a flat back.|Stand up tall and squeeze your glutes.", "Rounding your back or squatting the weight."),
  "Smith machine Romanian deadlift": X("Smith_Machine_Stiff-Legged_Deadlift", "Hamstrings, glutes", t(["hamstrings", "glutes"], ["lowerback"]), "Soft knees. Push your hips back, bar close to your legs, back flat.|Stop when you feel your hamstrings stretch.|Stand up by squeezing your glutes.", "Rounding your back."),
  "Single-leg Romanian deadlift": X("Kettlebell_One-Legged_Deadlift", "Hamstrings, glutes", t(["hamstrings", "glutes"], ["lowerback", "abs"]), "Hold one dumbbell or kettlebell and stand on one leg.|Hinge forward, the other leg reaching back, hips level and back flat.|Stand up tall. Hold a support if you wobble.", "Twisting your hips open."),
  "Prone leg curl": X("Lying_Leg_Curls", "Hamstrings", t(["hamstrings"], ["calves"]), "Lie face down with your hips pressed into the pad.|Curl your heels towards your glutes.|Lower slowly for 2-3 seconds.", "Lifting your hips off the pad."),
  "Hip abduction machine": X("Thigh_Abductor", "Outer glutes", t(["glutes"]), "Sit tall with the pads outside your knees.|Push your knees out, pause.|Return slowly.", "Swinging the weight."),
  "Standing side leg raise": X("Side_Leg_Raises", "Outer glutes", t(["glutes"]), "Hold a support and stand tall.|Lift one leg out to the side, toes forward.|Lower slowly. Hold a light dumbbell on that thigh to make it harder.", "Leaning your body to the side."),
  "Decline bench crunch": X("Decline_Crunch", "Abs", t(["abs"]), "Lie on a decline bench with your feet hooked.|Curl up slowly, breathing out.|Lower under control.", "Pulling on your neck."),
  "Ab coaster crunch": X("Ab_Crunch_Machine", "Abs", t(["abs"]), "Kneel or sit as the machine is set.|Curl your ribs towards your hips.|Return slowly.", "Using your arms to pull."),
  "Bent-arm pullover": X("Bent-Arm_Dumbbell_Pullover", "Lats, chest", t(["lats"], ["chest", "triceps"]), "Lie across a bench with one dumbbell over your chest, held in both hands.|Lower it behind your head only as far as is comfortable.|Pull it back over your chest.", "Arching your back or going too deep."),
  "Iso-lateral incline chest press": X("Leverage_Incline_Chest_Press", "Upper chest, shoulders, triceps", t(["chest", "shoulders"], ["triceps"]), "Handles level with your upper chest.|Press both sides evenly.|Return slowly.", "Shrugging your shoulders."),
  "Smith machine bench press": X("Smith_Machine_Bench_Press", "Chest, shoulders, triceps", t(["chest"], ["shoulders", "triceps"]), "Set the safety stops first.|Lower the bar to mid-chest.|Press up until your arms are straight.", "Bouncing the bar off your chest."),
  "Chest-supported T-bar row": X("Lying_T-Bar_Row", "Mid back, lats", t(["midback", "lats"], ["reardelts", "biceps"]), "Chest stays on the pad.|Pull your elbows back and squeeze.|Lower under control.", "Lifting your chest off the pad."),
  "Dumbbell triceps kickback": X("Tricep_Dumbbell_Kickback", "Triceps", t(["triceps"]), "Hinge forward, upper arm still.|Straighten your elbow back.|Return slowly.", "Swinging the dumbbell."),
  "Assisted dips": X("Dips_-_Triceps_Version", "Triceps, chest", t(["triceps"], ["chest", "shoulders"]), "Use the assist setting so you can control the movement.|Lower until your elbows are about 90 degrees.|Press up without locking out hard.", "Letting your shoulders drop forward."),
  "Cable Pallof press": X("Pallof_Press", "Core", t(["abs"]), "Stand side-on to a cable, handle at your chest.|Press forward and resist the cable turning you.|Bring it back, then switch sides.", "Twisting towards the cable."),
  "Reverse crunch": X("Reverse_Crunch", "Lower abs", t(["abs"]), "Lie on your back, knees bent over your hips.|Lift your hips off the floor by curling, not swinging.|Lower slowly.", "Swinging your legs."),
  "Smith split squat": X("Smith_Single-Leg_Split_Squat", "Quads, glutes", t(["quads", "glutes"], ["hamstrings"]), "Back foot on the bench behind you.|Drop straight down.|Push up through your front heel.", "Letting your front knee collapse in."),
  "Cable glute kickback": X("One-Legged_Cable_Kickback", "Glutes", t(["glutes"], ["hamstrings"]), "Hold the frame, ankle strap on.|Press one leg back without arching your lower back.|Return slowly, finish all reps then switch.", "Arching your lower back."),
  "Dumbbell step-up": X("Dumbbell_Step_Ups", "Quads, glutes", t(["quads", "glutes"]), "Use a bench, stepper or low box, knee-height or lower.|Push through the top foot to stand.|Step down slowly.", "Pushing off the back foot."),
  "Squat to bench (goblet)": X("Dumbbell_Squat_To_A_Bench", "Quads, glutes", t(["quads", "glutes"]), "Hold one dumbbell at your chest.|Sit back until you touch the bench lightly.|Stand up.", "Dropping onto the bench."),
  "Calf press on the leg press": X("Calf_Press_On_The_Leg_Press_Machine", "Calves", t(["calves"]), "Balls of your feet on the lower edge of the platform.|Keep the safety catches on and knees soft.|Push up high, lower slowly.", "Locking your knees."),
  "Standing dumbbell calf raise": X("Standing_Dumbbell_Calf_Raise", "Calves", t(["calves"]), "Hold a dumbbell in each hand, stand tall.|Rise high on your toes, pause.|Lower slowly. A step gives more range.", "Bouncing."),
  "Smith machine calf raise": X("Smith_Machine_Calf_Raise", "Calves", t(["calves"]), "Stand on a stable step or plate under the bar.|Rise high, pause.|Lower slowly.", "Bouncing."),
  "Chest-supported dumbbell row": X("Dumbbell_Incline_Row", "Mid back, lats", t(["midback", "lats"], ["reardelts", "biceps"]), "Chest on an incline bench.|Pull your elbows back.|Lower slowly.", "Lifting your chest off the bench."),
  "Iso-lateral shoulder press": X("Leverage_Shoulder_Press", "Shoulders, triceps", t(["shoulders"], ["triceps"]), "Start at ear level.|Press up without arching your back.|Lower slowly.", "Arching your lower back."),
  "Underhand pulldown": X("Underhand_Cable_Pulldowns", "Lats, biceps", t(["lats"], ["biceps", "midback"]), "Palms towards you, shoulder-width grip.|Pull to your upper chest.|Return slowly.", "Leaning back too far."),
  "Straight-arm pullover": X("Straight-Arm_Dumbbell_Pullover", "Lats", t(["lats"], ["chest"]), "Lie on a bench with one dumbbell over your chest, arms nearly straight.|Lower it behind your head with a lighter weight than the bent-arm version.|Keep your ribs down and pull back over your chest.", "Flaring your ribs."),
  "Assisted chin-up": X("Band_Assisted_Pull-Up", "Lats, biceps", t(["lats"], ["biceps", "forearms"]), "Use the assist setting, palms towards you.|Pull your chin over the bar.|Lower all the way down.", "Swinging."),
  "Dumbbell rear delt raise": X("Seated_Bent-Over_Rear_Delt_Raise", "Rear shoulders", t(["reardelts"], ["midback"]), "Fold forward with a flat back.|Lift the dumbbells out to the sides, very light.|Lower slowly.", "Swinging your body."),
  "Cable biceps curl": X("Standing_Biceps_Cable_Curl", "Biceps", t(["biceps"], ["forearms"]), "Elbows by your sides.|Curl up.|Lower slowly.", "Moving your elbows forward."),
  "Curl bar biceps curl": X("EZ-Bar_Curl", "Biceps", t(["biceps"], ["forearms"]), "Elbows still.|Curl the bar up.|Lower slowly.", "Swinging your hips."),
  "Kneeling cable crunch": X("Cable_Crunch", "Abs", t(["abs"]), "Kneel facing a high cable, rope at your head.|Curl your ribs towards your hips, hips still.|Return slowly.", "Pulling with your arms."),
  "Side plank": X("Side_Bridge", "Obliques, core", t(["abs"], ["shoulders"]), "Elbow under your shoulder, hips high.|Bend your knees to make it easier.|Hold and breathe.", "Letting your hips sag."),
  "Farmer's carry": X("Farmers_Walk", "Grip, core, upper back", t(["cardio"], ["forearms", "traps", "abs"]), "Stand tall with a heavy dumbbell in each hand.|Take short, steady steps.|Rest between carries.", "Leaning or rushing."),
  "Flat easy walk": X("Walking_Treadmill", "Cardio", t(["cardio"]), "3-4 km/h, no incline.|Continue until your breathing settles.", "Holding the rails hard."),
  "Backward treadmill walk": X("Walking_Treadmill", "Cardio, quads", t(["cardio"], ["quads"]), "Clip on the safety key and hold the rails.|Start at 1 km/h, go up to 2 km/h.|Stop the belt before you turn round. The photo shows forward walking.", "Going fast or letting go of the rails."),
};

const slot = (...opts) => opts;
const CARDIO_NAMES = ["Incline treadmill walk", "Cycling", "Cross-trainer", "Flat easy walk", "Backward treadmill walk", "Farmer's carry"];

const DAYS = {
  lowA: [
    slot(e("Smith or barbell hip thrust", 3, "8-12", "2 min"), e("Weighted glute bridge", 3, "8-12", "2 min"), e("Cable pull-through", 3, "8-12", "2 min")),
    slot(e("Smith machine Romanian deadlift", 3, "8-10", "2 min"), e("Dumbbell Romanian deadlift", 3, "8-10", "2 min"), e("Romanian deadlift", 3, "8-10", "2 min")),
    slot(e("Seated leg curl", 3, "10-15", "90 s"), e("Single-leg Romanian deadlift", 3, "8-10 per leg", "90 s"), e("Prone leg curl", 3, "10-15", "90 s")),
    slot(e("Hip abduction machine", 2, "12-20", "60 s"), e("Standing side leg raise", 2, "12-20", "60 s")),
    slot(e("Decline bench crunch", 3, "10-15", "60 s"), e("Ab coaster crunch", 3, "10-12", "60 s")),
    slot(e("Plank", 3, "30-45 s", "45 s")),
    slot(e("Incline treadmill walk", 1, "15 min", "–")),
    slot(e("Flat easy walk", 1, "3 min", "–")),
  ],
  upA: [
    slot(e("Lat pulldown", 3, "8-12", "90 s"), e("Bent-arm pullover", 3, "8-12", "90 s")),
    slot(e("Iso-lateral incline chest press", 3, "8-10", "2 min"), e("Dumbbell bench press", 3, "8-10", "2 min"), e("Smith machine bench press", 3, "8-10", "2 min")),
    slot(e("Chest-supported T-bar row", 3, "8-12", "90 s"), e("One-arm dumbbell row", 3, "8-12 per arm", "90 s")),
    slot(e("Cable lateral raise", 3, "12-15", "60 s"), e("Dumbbell lateral raise", 3, "12-15", "60 s")),
    slot(e("Triceps rope pushdown", 2, "10-15", "60 s"), e("Dumbbell triceps kickback", 2, "10-15", "60 s"), e("Assisted dips", 2, "8-10", "60 s")),
    slot(e("Farmer's carry", 1, "10 min", "–")),
    slot(e("Incline treadmill walk", 1, "10 min", "–")),
    slot(e("Flat easy walk", 1, "3 min", "–")),
  ],
  easy: [
    slot(e("Dead bug", 3, "8 per side", "45 s")),
    slot(e("Reverse crunch", 3, "10-12", "60 s")),
    slot(e("Cable Pallof press", 2, "10 per side", "45 s")),
    slot(e("Cycling", 1, "25 min", "–"), e("Cross-trainer", 1, "25 min", "–")),
    slot(e("Flat easy walk", 1, "5 min", "–")),
  ],
  lowB: [
    slot(e("Leg press", 3, "8-10", "2 min"), e("Goblet squat", 3, "8-10", "2 min"), e("Hack squat", 3, "8-10", "2 min")),
    slot(e("Smith split squat", 3, "8-10 per leg", "90 s"), e("Bulgarian split squat", 3, "8-10 per leg", "90 s")),
    slot(e("Cable glute kickback", 2, "10-15 per leg", "60 s"), e("Dumbbell step-up", 2, "10-15 per leg", "60 s")),
    slot(e("Leg extension", 2, "12-15", "60 s"), e("Squat to bench (goblet)", 2, "12-15", "60 s")),
    slot(e("Calf press on the leg press", 3, "10-15", "60 s"), e("Standing dumbbell calf raise", 3, "10-15", "60 s"), e("Smith machine calf raise", 3, "10-15", "60 s")),
    slot(e("Cycling", 1, "15 min", "–")),
    slot(e("Flat easy walk", 1, "3 min", "–")),
  ],
  upB: [
    slot(e("Seated cable row", 3, "8-12", "90 s"), e("Chest-supported dumbbell row", 3, "8-12", "90 s")),
    slot(e("Iso-lateral shoulder press", 3, "8-10", "2 min"), e("Seated dumbbell shoulder press", 3, "8-10", "2 min")),
    slot(e("Underhand pulldown", 2, "8-12", "90 s"), e("Straight-arm pullover", 2, "8-12", "90 s"), e("Assisted chin-up", 2, "6-10", "90 s")),
    slot(e("Pec deck fly", 2, "10-12", "90 s"), e("Incline dumbbell press", 2, "10-12", "90 s"), e("Cable crossover", 2, "10-12", "90 s")),
    slot(e("Reverse pec deck", 2, "12-15", "60 s"), e("Dumbbell rear delt raise", 2, "12-15", "60 s"), e("Face pull", 2, "12-15", "60 s")),
    slot(e("Cable biceps curl", 2, "10-15", "60 s"), e("Dumbbell bicep curl", 2, "10-15", "60 s"), e("Curl bar biceps curl", 2, "10-15", "60 s")),
    slot(e("Kneeling cable crunch", 3, "10-15", "60 s"), e("Ab coaster crunch", 3, "10-12", "60 s")),
    slot(e("Side plank", 2, "20-30 s per side", "45 s")),
    slot(e("Farmer's carry", 1, "8 min", "–")),
    slot(e("Incline treadmill walk", 1, "10 min", "–")),
    slot(e("Backward treadmill walk", 1, "3 min", "–")),
    slot(e("Flat easy walk", 1, "3 min", "–")),
  ],
  mix: [
    slot(e("Cycling", 1, "15 min", "–")),
    slot(e("Incline treadmill walk", 1, "12 min", "–")),
    slot(e("Backward treadmill walk", 1, "3 min", "–")),
    slot(e("Flat easy walk", 1, "5 min", "–")),
  ],
};

const ORDER = ["lowA", "upA", "easy", "lowB", "upB", "mix"];
const LABELS = { lowA: "Day 1 · Lower A", upA: "Day 2 · Upper A", easy: "Day 3 · Easy cardio", lowB: "Day 4 · Lower B", upB: "Day 5 · Upper B", mix: "Day 6 · Mixed cardio" };
const KIND = { lowA: "lower", upA: "upper", easy: "cardio", lowB: "lower", upB: "upper", mix: "cardio" };
const FOCUS = {
  lowA: "Glutes and hamstrings · about 86 min with warm-up, abs, cardio and cool-down",
  upA: "Back width, chest and shoulders · about 84 min",
  easy: "Easy cycling, abs and mobility · about 49 min. Keep it easy so your legs recover for Thursday",
  lowB: "Quads, glutes and calves · about 85 min",
  upB: "Back thickness, shoulders and arms · about 98 min",
  mix: "Mixed cardio · about 46 min",
};
const WEEK = [null, "lowA", "upA", "easy", "lowB", "upB", "mix"];
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

const w = (name, how, demo) => ({ name, how, demo: demo || null });
const WU_LOWER = [w("Treadmill walk", "4 min, brisk", "Walking_Treadmill"), w("Standing hip circles", "8 per side", "Standing_Hip_Circles"), w("Leg swings", "10 per side"), w("Ankle circles", "8 per side", "Ankle_Circles"), w("Lunge with rotation", "4 per side", "Worlds_Greatest_Stretch"), w("Glute bridge", "12 reps", "Barbell_Glute_Bridge"), w("Bodyweight squat", "10 reps", "Bodyweight_Squat")];
const WU_UPPER = [w("Rowing machine", "4 min, light (or treadmill)", "Rowing_Stationary"), w("Shoulder rolls", "10 reps"), w("Arm circles", "10 each way", "Arm_Circles"), w("Open and close arms", "10 reps", "Dynamic_Chest_Stretch"), w("Cat stretch", "8 slow reps", "Cat_Stretch"), w("Cable face pull", "12 reps, very light", "Face_Pull"), w("Incline push-up", "8 reps", "Incline_Push-Up")];
const WU = {
  lowA: WU_LOWER, lowB: WU_LOWER, upA: WU_UPPER, upB: WU_UPPER,
  easy: [w("Cat stretch", "8 slow reps", "Cat_Stretch"), w("Standing hip circles", "8 per side", "Standing_Hip_Circles"), w("Lunge with rotation", "4 per side", "Worlds_Greatest_Stretch")],
  mix: [w("Leg swings", "10 per side"), w("Ankle circles", "8 per side", "Ankle_Circles"), w("Bodyweight squat", "10 reps", "Bodyweight_Squat")],
};
const CD_LOWER = [w("Kneeling hip flexor stretch", "30 sec per side", "Kneeling_Hip_Flexor"), w("Lying hamstring stretch", "30 sec per side", "Lying_Hamstring"), w("Side-lying quad stretch", "30 sec per side", "On_Your_Side_Quad_Stretch"), w("Figure-four glute stretch", "30 sec per side", "IT_Band_and_Glute_Stretch"), w("Wall calf stretch", "30 sec per side", "Calf_Stretch_Hands_Against_Wall"), w("Child's pose", "45 sec", "Childs_Pose")];
const CD_UPPER = [w("Chest and shoulder stretch", "30 sec", "Chest_And_Front_Of_Shoulder_Stretch"), w("Cross-body shoulder stretch", "30 sec per side", "Shoulder_Stretch"), w("Overhead triceps stretch", "30 sec per side", "Triceps_Stretch"), w("Standing side stretch", "30 sec per side", "Standing_Lateral_Stretch"), w("Upper back stretch", "30 sec", "Upper_Back_Stretch"), w("Kneeling forearm stretch", "30 sec", "Kneeling_Forearm_Stretch"), w("Child's pose", "45 sec", "Childs_Pose")];
const CD = {
  lowA: CD_LOWER, lowB: CD_LOWER, mix: CD_LOWER, upA: CD_UPPER, upB: CD_UPPER,
  easy: [w("Kneeling hip flexor stretch", "30 sec per side", "Kneeling_Hip_Flexor"), w("Figure-four glute stretch", "30 sec per side", "IT_Band_and_Glute_Stretch"), w("Child's pose", "45 sec", "Childs_Pose")],
};
const WARM_NOTE = {
  lowA: "Before your first two lifts: 10 easy reps with half your working weight, then 5 reps with about three-quarters. Rest 1 minute, then start.",
  lowB: "Before your first two lifts: 10 easy reps with half your working weight, then 5 reps with about three-quarters. Rest 1 minute, then start.",
  upA: "Before your first two lifts: 10 easy reps with half your working weight, then 5 reps with about three-quarters. Rest 1 minute, then start.",
  upB: "Before your first two lifts: 10 easy reps with half your working weight, then 5 reps with about three-quarters. Rest 1 minute, then start.",
};
const WU_TITLE = { lowA: "Warm-up · about 10 min", lowB: "Warm-up · about 10 min", upA: "Warm-up · about 10 min", upB: "Warm-up · about 10 min", easy: "Mobility · about 5 min", mix: "Warm-up · about 4 min" };
const CD_TITLE = { lowA: "Cool-down · about 7 min", lowB: "Cool-down · about 7 min", mix: "Cool-down · about 7 min", upA: "Cool-down · about 6 min", upB: "Cool-down · about 6 min", easy: "Cool-down · about 4 min" };
const NOTE = {
  lowA: "Hip abduction: your machine is the best choice. Abs: the ab coaster can replace the decline crunch, 3 × 10–12. No farmer's carry today, because your grip and lower back have already worked in the deadlift.",
  upA: "Vertical pull: the iso-lateral lat pulldown works too. Triceps: assisted dips, 2 × 8–10.",
  easy: "Keep this easy so your legs recover for Thursday.",
  lowB: "Skip the sissy squat for now. It loads the knees heavily, and the leg extension trains the same muscle. Cycling is gentler than incline walking after split squats.",
  upB: "Vertical pull: assisted chin-ups, 2 × 6–10, build towards your first chin-up. Abs: the ab coaster is a good swap for the cable crunch, 3 × 10–12.",
  mix: "Mixed cardio day. Short on time? Shorten the cardio, not the warm-up or lifts.",
};

export function makeAishuPlan(base) {
  const { GUIDE, DEMO, TARGETS } = base;
  const dress = (x) => {
    const n = NEW[x.exercise];
    return Object.assign({}, x, {
      demo: n ? n.demo : DEMO[x.exercise] || null,
      how: n ? n.how : GUIDE[x.exercise] || null,
      targets: n ? n.targets : TARGETS[x.exercise] || { p: [], s: [] },
      video: x.exercise + " proper form",
    });
  };
  const days = {};
  for (const k of ORDER) {
    const out = [];
    DAYS[k].forEach((opts, i) => {
      opts.forEach((o, j) => {
        const cardio = CARDIO_NAMES.includes(o.exercise);
        out.push(Object.assign({}, o, { slot: i }, opts.length > 1 ? { choice: j, alt: j > 0 } : {}, cardio ? { finisher: true, optional: true } : {}));
      });
    });
    days[k] = out.map(dress);
  }
  const dressList = (list) => list.map((s) => ({ name: s.name, how: s.how, demo: s.demo }));
  const warmups = {}, cooldowns = {};
  for (const k of ORDER) { warmups[k] = { title: WU_TITLE[k], items: dressList(WU[k]), note: WARM_NOTE[k] || "" }; cooldowns[k] = { title: CD_TITLE[k], items: dressList(CD[k]) }; }
  const focus = {}; for (const k of ORDER) focus[k] = FOCUS[k] + ". " + NOTE[k];
  return {
    key: "aishu",
    name: "Aishu's 7-day plan – lower / upper / cardio",
    schedule: "Monday Lower A, Tuesday Upper A, Wednesday easy cardio and abs, Thursday Lower B, Friday Upper B, Saturday mixed cardio, Sunday rest. Do each lift once: pick one version. Stop with 1-3 good reps left.",
    progression: "Add weight when you reach the top of the rep range on every set. Keep the same version of each day's first two lifts for 4 weeks. Swap the others freely, and log machine and dumbbell weights separately.",
    warmup: "Warm up and cool down every day (see the lists in each workout).",
    extra: "Weeks 1-2: 2 sets of each lift and ab exercise. From week 3 do the full sets. Week 7: an easier week with half the sets. Belly fat comes down with your whole-body fat loss: meal plan, steps, lifting and sleep. Measure your waist every 2 weeks. Stop for sharp pain, joint pain, numbness or dizziness.",
    days, order: ORDER, labels: LABELS, focus, kind: KIND, week: WEEK, weekdays: WEEKDAYS, stretches: [], warmups, cooldowns,
    rest: {
      title: "Rest day",
      text: "Muscle is repaired on rest days. Walk if you want to, sleep well and eat your usual protein.",
      walk: "Flat easy walk · 20-30 min outdoors or on the treadmill, if you feel like it",
      mobility: dressList([w("Cat stretch", "8 slow reps", "Cat_Stretch"), w("Kneeling hip flexor stretch", "30 sec per side", "Kneeling_Hip_Flexor"), w("Cross-body shoulder stretch", "30 sec per side", "Shoulder_Stretch"), w("Child's pose", "60 sec", "Childs_Pose")]),
    },
  };
}

// ---------------- diet ----------------
const f = (name, qty, kcal, protein, carbs, fat) => ({ name: name + (qty ? " " + qty : ""), kcal, protein, carbs, fat });
const meal = (time, label, type, items) => ({ time, label, type, items });

export const AISHU_DIET = {
  name: "Daily meal plan",
  targets: "1,750–1,900 kcal · 110–130 g protein",
  note: "Weights are cooked unless marked dry. Values are approximate. Tap an item to log it. Tap again to remove it.",
  every: [
    meal("6:00 am", "On waking", "Pre/post workout", [f("Warm water", "400 ml", 0, 0, 0, 0)]),
    meal("6:30 am", "Pre-workout", "Pre/post workout", [f("Chicken feet broth", "250 ml", 41, 3.6, 0.5, 2.5), f("Banana, peeled", "100 g", 89, 1.1, 23, 0.3), f("Almonds", "6 g", 35, 1.3, 1.3, 3)]),
    meal("7:15 am", "Gym", "Pre/post workout", [f("Lemon water, no sugar", "500 ml", 5, 0, 1, 0)]),
    meal("9:00 am", "Breakfast", "Breakfast", [f("Boiled eggs, shelled", "100 g (2)", 155, 12.6, 1.1, 10.6), f("Egg whites", "100 g (about 3)", 52, 10.9, 0.7, 0.2), f("Boiled sweet potato", "150 g", 117, 1.8, 27, 0.1), f("Cucumber", "100 g", 15, 0.7, 3.6, 0.1), f("Carrot", "80 g", 33, 0.7, 7.7, 0.2), f("Guava", "100 g", 68, 2.6, 14.3, 1)]),
    meal("4:30 pm", "Snack", "Snack", [f("Buttermilk", "200 ml", 50, 3.2, 4.4, 1.8), f("Roasted chana", "30 g", 110, 5.8, 17, 2)]),
  ],
  chicken: {
    label: "Chicken days", weekdays: [1, 3, 5, 0], names: "Mon, Wed, Fri, Sun", total: "1,800 kcal · 127 g protein",
    meals: [
      meal("1:00 pm", "Lunch", "Lunch", [f("Chicken breast", "120 g", 198, 37, 0, 4.3), f("Rice", "150 g", 195, 4, 42, 0.4), f("Vegetables", "150 g", 55, 3, 11, 0.5), f("Curd", "100 g", 62, 3.5, 4.7, 3.3), f("Flax powder", "7 g", 37, 1.3, 2, 3), f("Ghee or oil", "5 g", 45, 0, 0, 5)]),
      meal("6:30 pm", "Dinner", "Dinner", [f("Millet dosa", "120 g (2)", 203, 6.3, 36, 3), f("Chicken breast", "80 g", 132, 24.7, 0, 2.9), f("Vegetables", "150 g", 55, 3, 11, 0.5), f("Ghee or oil", "5 g", 45, 0, 0, 5)]),
    ],
  },
  veg: {
    label: "Vegetarian days", weekdays: [2, 4, 6], names: "Tue, Thu, Sat", total: "1,890 kcal · 111 g protein",
    meals: [
      meal("1:00 pm", "Lunch", "Lunch", [f("Thick dal or channa gravy", "150 g", 155, 9.8, 22, 4), f("Soya chunks, dry", "35 g", 121, 18.2, 11, 0.4), f("Rice", "120 g", 156, 3.2, 33.6, 0.4), f("Vegetables", "150 g", 55, 3, 11, 0.5), f("Curd", "100 g", 62, 3.5, 4.7, 3.3), f("Flax powder", "7 g", 37, 1.3, 2, 3), f("Ghee or oil", "5 g", 45, 0, 0, 5)]),
      meal("6:30 pm", "Dinner", "Dinner", [f("Millet dosa", "120 g (2)", 203, 6.3, 36, 3), f("Low-fat paneer", "100 g", 192, 18.8, 3, 11), f("Vegetables", "150 g", 55, 3, 11, 0.5), f("Ghee or oil", "5 g", 45, 0, 0, 5)]),
    ],
  },
  swaps: [
    ["Almonds 6 g", "Cashews 6 g"],
    ["Banana 100 g", "Dates 30 g or dried figs 35 g or raisins 30 g"],
    ["Sweet potato 150 g", "Boiled corn kernels 125 g"],
    ["Guava 100 g", "Orange 140 g or papaya 160 g or apple 130 g"],
    ["Lunch rice 150 g", "Millet dosa 110 g or boiled sweet potato 230 g (on vegetarian days the rice is 120 g, so use about 80% of these amounts)"],
    ["Dinner dosa 120 g", "Kanji: ragi flour 60 g dry or black urad flour 60 g dry, in water 350–400 ml"],
    ["Dinner protein", "Chicken breast 80 g or low-fat paneer 100 g or soya chunks 40 g dry or egg 50 g + egg whites 100 g"],
    ["Buttermilk 200 ml", "Beetroot, carrot or amla drink 150 ml or turmeric-saffron toned milk 150 ml"],
    ["Roasted chana 30 g", "Makhana 30 g or mixed seeds 20 g"],
  ],
  rawToCooked: [["Chicken, lunch", "160 g raw", "120 g cooked"], ["Chicken, dinner", "105 g raw", "80 g cooked"], ["Rice", "50–55 g raw", "150 g cooked"], ["Dal", "40–45 g raw", "150 g cooked"], ["Soya chunks", "35 g dry", "~100 g soaked, squeezed"]],
  water: [["On waking", "400 ml"], ["Gym", "500 ml"], ["9:30 am–1:00 pm", "500 ml"], ["2:00–6:00 pm", "500 ml"], ["7:00–8:30 pm", "200 ml"], ["Total", "~2,100 ml"]],
  footer: "The 5 g of ghee or oil includes what you cook with. Still hungry? Add 100–150 g cucumber or leafy greens.",
};
