import { makeAishuPlan, AISHU_DIET } from "./aishu.js";
export { AISHU_DIET };

// Training plans: Legs / Push / Pull / Push / Pull / Legs, Monday to Saturday, Sunday rest.
// Days 4-6 train the same muscles as days 2-3 and 1 but with DIFFERENT exercises.
// Ajay uses the muscle-building plan, Aishu the fat-loss and fitness plan.

const ORDER = ["legs1", "push1", "pull1", "push2", "pull2", "legs2"];
const LABELS = {
  legs1: "Day 1 · Legs", push1: "Day 2 · Push", pull1: "Day 3 · Pull",
  push2: "Day 4 · Push", pull2: "Day 5 · Pull", legs2: "Day 6 · Legs",
};
// Calendar: index = JavaScript weekday (0 = Sunday). Sunday is a rest day.
const WEEK = [null, "legs1", "push1", "pull1", "push2", "pull2", "legs2"];
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

// Head-to-toe warm-up stretches, done before lifting.
const STRETCHES = [
  { name: "Neck tilts and slow rolls", how: "5 each way" },
  { name: "Shoulder rolls", how: "10 forward, 10 back" },
  { name: "Arm circles", how: "10 each direction" },
  { name: "Chest opener (hands behind back)", how: "20 s" },
  { name: "Torso twists", how: "10 each side" },
  { name: "Cat-cow", how: "8 slow reps" },
  { name: "Hip circles", how: "10 each direction" },
  { name: "Standing quad stretch", how: "20 s each leg" },
  { name: "Hamstring reach", how: "20 s each leg" },
  { name: "Calf stretch against a wall", how: "20 s each leg" },
  { name: "Ankle circles", how: "10 each foot" },
];

// One optional extra exercise at the end of each day (before the walk).
const OPTIONAL = {
  muscle: {
    legs1: [["Glute kickback machine", 2, "12-15 per leg", "60 s"], ["Back extension", 2, "12-15", "60 s"]],
    push1: [["Pec deck fly", 2, "12-15", "60 s"], ["Cable crossover", 2, "12-15", "60 s"]],
    pull1: [["Reverse pec deck", 2, "12-15", "60 s"], ["Low cable row", 2, "10-12", "60 s"]],
    push2: [["Pec deck fly", 2, "12-15", "60 s"], ["Triceps rope pushdown", 2, "12-15", "60 s"]],
    pull2: [["Hammer curl", 2, "10-12", "60 s"], ["Face pull", 2, "12-15", "60 s"]],
    legs2: [["Glute kickback machine", 2, "12-15 per leg", "60 s"], ["Back extension", 2, "12-15", "60 s"]],
  },
  fit: {
    legs1: [["Hip thrust", 2, "10-12", "90 s"], ["Glute kickback machine", 2, "12-15 per leg", "60 s"]],
    push1: [["Pec deck fly", 2, "12-15", "60 s"], ["Cable lateral raise", 2, "12-15", "60 s"]],
    pull1: [["Hammer curl", 2, "12-15", "60 s"], ["Reverse pec deck", 2, "12-15", "60 s"]],
    push2: [["Triceps rope pushdown", 2, "12-15", "60 s"], ["Incline push-up", 2, "8-12", "60 s"]],
    pull2: [["Face pull", 2, "12-15", "60 s"], ["Dumbbell bicep curl", 2, "12-15", "60 s"]],
    legs2: [["Standing calf raise", 2, "12-15", "60 s"], ["Glute bridge", 2, "12-15", "60 s"]],
  },
};
// Demo pictures (start and end position) from the public-domain Free Exercise DB.
export const DEMO_BASE = "https://cdn.jsdelivr.net/gh/yuhonas/free-exercise-db@main/exercises/";
const DEMO = {
  "Barbell bench press": "Barbell_Bench_Press_-_Medium_Grip", "Dumbbell bench press": "Dumbbell_Bench_Press", "Incline dumbbell press": "Incline_Dumbbell_Press",
  "Machine chest press": "Leverage_Chest_Press", "Incline push-up": "Incline_Push-Up", "Pec deck fly": "Butterfly",
  "Seated dumbbell shoulder press": "Dumbbell_Shoulder_Press", "Machine shoulder press": "Leverage_Shoulder_Press", "Dumbbell lateral raise": "Side_Lateral_Raise",
  "Cable lateral raise": "Cable_Seated_Lateral_Raise", "Triceps rope pushdown": "Triceps_Pushdown_-_Rope_Attachment",
  "Overhead cable triceps extension": "Cable_Rope_Overhead_Triceps_Extension", "Overhead dumbbell triceps extension": "Dumbbell_One-Arm_Triceps_Extension",
  "Lat pulldown": "Wide-Grip_Lat_Pulldown", "Assisted pull-up": "Band_Assisted_Pull-Up", "Barbell row": "Bent_Over_Barbell_Row", "One-arm dumbbell row": "One-Arm_Dumbbell_Row",
  "Seated cable row": "Seated_Cable_Rows", "Face pull": "Face_Pull", "Reverse pec deck": "Reverse_Machine_Flyes", "Barbell curl": "Barbell_Curl",
  "Dumbbell bicep curl": "Dumbbell_Bicep_Curl", "Hammer curl": "Hammer_Curls", "Incline dumbbell curl": "Incline_Dumbbell_Curl",
  "Barbell back squat": "Barbell_Full_Squat", "Goblet squat": "Goblet_Squat", "Leg press": "Leg_Press", "Bulgarian split squat": "Split_Squat_with_Dumbbells",
  "Reverse lunge": "Dumbbell_Rear_Lunge", "Leg extension": "Leg_Extensions", "Romanian deadlift": "Romanian_Deadlift", "Dumbbell Romanian deadlift": "Stiff-Legged_Dumbbell_Deadlift",
  "Lying leg curl": "Lying_Leg_Curls", "Seated leg curl": "Seated_Leg_Curl", "Hip thrust": "Barbell_Hip_Thrust", "Glute bridge": "Barbell_Glute_Bridge",
  "Standing calf raise": "Standing_Calf_Raises", "Seated calf raise": "Seated_Calf_Raise", "Hanging knee raise": "Hanging_Leg_Raise", "Plank": "Plank", "Dead bug": "Dead_Bug",
  "Smith machine squat": "Smith_Machine_Squat", "T-bar row": "T-Bar_Row_with_Handle", "Hack squat": "Hack_Squat", "Plate-loaded chest press": "Leverage_Chest_Press",
  "Incline barbell press": "Barbell_Incline_Bench_Press_-_Medium_Grip", "Smith machine shoulder press": "Smith_Machine_Overhead_Shoulder_Press", "Low cable row": "Seated_Cable_Rows",
  "Preacher curl": "Preacher_Curl", "Back extension": "Hyperextensions_Back_Extensions", "Glute kickback machine": "Glute_Kickback", "Cable crossover": "Cable_Crossover",
  "Smith machine incline press": "Smith_Machine_Incline_Bench_Press",
  "Incline treadmill walk": "Walking_Treadmill", "Cycling": "Bicycling_Stationary", "Cross-trainer": "Elliptical_Trainer",
};

// One-off changes to the calendar, for a single date and person.
const ONE_OFF = {
  date: "2026-12-12", users: ["ajay"], key: "oneoff", weekday: "Saturday",
  label: "One-off · Pull + Legs", focus: "Pull day plus two leg exercises (this Saturday only)",
};
const CARDIO = ["Incline treadmill walk", "Cycling", "Cross-trainer"];
const KIND = { push1: "push", pull1: "pull", legs1: "legs", push2: "push", pull2: "pull", legs2: "legs" };
const FOCUS = {
  push1: "Chest, shoulders, triceps", pull1: "Back, rear delts, biceps", legs1: "Quads, hamstrings, glutes, calves",
  push2: "Chest, shoulders, triceps (new exercises)", pull2: "Back, rear delts, biceps (new exercises)", legs2: "Quads, hamstrings, glutes, calves (new exercises)",
};

// How to do each exercise. "video" is what we search for on YouTube.
export const GUIDE = {
  "Barbell bench press": { muscles: "Chest, front shoulders, triceps", steps: ["Lie with eyes under the bar, feet flat, shoulder blades squeezed together.", "Grip a little wider than shoulders. Lower the bar slowly to your lower chest.", "Press up and slightly back until arms are straight."], avoid: "Bouncing the bar off your chest or lifting your hips. Use a spotter or safety pins." },
  "Dumbbell bench press": { muscles: "Chest, front shoulders, triceps", steps: ["Sit with dumbbells on your thighs, lie back and bring them to chest level.", "Press up until arms are straight, dumbbells close but not banging.", "Lower slowly until elbows are a little below the bench."], avoid: "Flaring elbows straight out to the sides (keep about 45°)." },
  "Incline dumbbell press": { muscles: "Upper chest, front shoulders, triceps", steps: ["Set the bench to 30°. Start with dumbbells at upper chest.", "Press up and slightly together.", "Lower slowly for 2-3 seconds."], avoid: "A bench that's too steep, which turns it into a shoulder press." },
  "Machine chest press": { muscles: "Chest, front shoulders, triceps", steps: ["Set the seat so handles are at mid-chest height.", "Push forward until arms are almost straight.", "Return slowly until you feel a light chest stretch."], avoid: "Shoulders rolling forward off the pad." },
  "Incline push-up": { muscles: "Chest, shoulders, triceps, core", steps: ["Hands on a bench or bar, a bit wider than shoulders.", "Body in a straight line from head to heels.", "Lower your chest to the edge, then push away."], avoid: "Sagging hips. Use a higher surface to make it easier." },
  "Pec deck fly": { muscles: "Chest", steps: ["Seat so handles are at chest height, slight bend in the elbows.", "Bring the handles together in a wide hug, squeeze 1 second.", "Open slowly until you feel a stretch."], avoid: "Going too heavy and pushing with your arms instead of hugging." },
  "Seated dumbbell shoulder press": { muscles: "Shoulders, triceps", steps: ["Sit on an upright bench, dumbbells at ear level, palms forward.", "Press up until arms are straight above your head.", "Lower back to ear level."], avoid: "Arching your lower back. Keep your back against the pad." },
  "Machine shoulder press": { muscles: "Shoulders, triceps", steps: ["Set the seat so handles start at shoulder height.", "Press up without locking the elbows hard.", "Lower slowly back to shoulder height."], avoid: "Shrugging your shoulders up to your ears." },
  "Dumbbell lateral raise": { muscles: "Side shoulders", steps: ["Stand tall, light dumbbells at your sides, slight bend in elbows.", "Raise out to the side to shoulder height, leading with the elbows.", "Lower slowly for 2-3 seconds."], avoid: "Swinging the body. Use light weights; this is a small muscle." },
  "Cable lateral raise": { muscles: "Side shoulders", steps: ["Stand side-on to a low cable, handle in the far hand.", "Raise out to the side to shoulder height.", "Lower slowly and keep tension at the bottom."], avoid: "Leaning away a lot or shrugging." },
  "Triceps rope pushdown": { muscles: "Triceps", steps: ["High cable with a rope, elbows tucked at your sides.", "Push down and spread the rope at the bottom.", "Let the hands come back up to chest height, elbows still."], avoid: "Elbows drifting forward or leaning your bodyweight on it." },
  "Overhead cable triceps extension": { muscles: "Triceps (long head)", steps: ["Face away from a cable, rope behind your head, elbows by your ears.", "Straighten your arms forward and up.", "Bend back slowly for a deep stretch."], avoid: "Elbows flaring wide." },
  "Overhead dumbbell triceps extension": { muscles: "Triceps (long head)", steps: ["Sit tall, hold one dumbbell with both hands above your head.", "Lower it behind your head by bending your elbows.", "Straighten your arms back up."], avoid: "Arching the lower back. Keep your ribs down." },
  "Lat pulldown": { muscles: "Lats (back), biceps", steps: ["Grip a little wider than shoulders, thighs under the pad.", "Lean back slightly and pull the bar to your upper chest.", "Let it rise slowly until arms are straight."], avoid: "Pulling behind the neck or swinging your body." },
  "Assisted pull-up": { muscles: "Lats (back), biceps", steps: ["On the assisted machine (or with a band), grip a little wider than shoulders.", "Pull your chest towards the bar, elbows down to your sides.", "Lower all the way down slowly."], avoid: "Half reps. More assistance is fine; full range matters most." },
  "Barbell row": { muscles: "Mid back, lats, rear shoulders", steps: ["Hinge forward to about 45°, back flat, knees soft.", "Pull the bar to your belly button, squeezing shoulder blades.", "Lower under control."], avoid: "Rounding your back or standing up as you pull." },
  "One-arm dumbbell row": { muscles: "Lats, mid back", steps: ["One hand and knee on a bench, back flat.", "Pull the dumbbell towards your hip.", "Lower until your arm is straight."], avoid: "Twisting your body to lift the weight." },
  "Seated cable row": { muscles: "Mid back, lats, biceps", steps: ["Sit tall, slight bend in knees, chest up.", "Pull the handle to your stomach, squeeze shoulder blades.", "Let your arms go forward slowly without rounding your back."], avoid: "Rocking back and forth to move the weight." },
  "Face pull": { muscles: "Rear shoulders, upper back", steps: ["Rope at face height, thumbs pointing back.", "Pull towards your forehead, elbows high and wide.", "Pause, then return slowly."], avoid: "Going heavy and leaning back. Keep it light." },
  "Reverse pec deck": { muscles: "Rear shoulders, upper back", steps: ["Face the pec deck pad, handles at shoulder height.", "Open your arms out wide in an arc.", "Return slowly."], avoid: "Shrugging or using your back to swing the weight." },
  "Barbell curl": { muscles: "Biceps", steps: ["Stand tall, shoulder-width grip, elbows at your sides.", "Curl the bar up to your chest.", "Lower slowly until arms are straight."], avoid: "Swinging your hips or moving your elbows forward." },
  "Dumbbell bicep curl": { muscles: "Biceps", steps: ["Stand tall, palms facing forward.", "Curl both dumbbells up, elbows still.", "Lower slowly."], avoid: "Swinging. Lower the weight if you need momentum." },
  "Hammer curl": { muscles: "Biceps, forearms", steps: ["Hold dumbbells with palms facing each other.", "Curl up keeping that grip.", "Lower slowly."], avoid: "Elbows moving forward." },
  "Incline dumbbell curl": { muscles: "Biceps (long head)", steps: ["Sit back on a 45-60° bench, arms hanging straight down.", "Curl up without moving your upper arms.", "Lower all the way for a full stretch."], avoid: "Lifting your shoulders off the bench." },
  "Barbell back squat": { muscles: "Quads, glutes, core", steps: ["Bar on your upper back, feet shoulder width, toes slightly out.", "Sit hips back and down, knees following your toes, chest up.", "Go to at least thighs parallel, then drive up through the whole foot."], avoid: "Knees caving in or heels lifting. Use safety bars." },
  "Goblet squat": { muscles: "Quads, glutes, core", steps: ["Hold a dumbbell at your chest, feet shoulder width.", "Squat down between your knees, chest up.", "Stand up by pushing through your whole foot."], avoid: "Rounding your back at the bottom." },
  "Leg press": { muscles: "Quads, glutes", steps: ["Feet shoulder width in the middle of the platform.", "Lower until knees are about 90°, lower back stays on the pad.", "Push back up without locking your knees."], avoid: "Lowering so deep that your hips lift off the seat." },
  "Bulgarian split squat": { muscles: "Quads, glutes", steps: ["Back foot on a bench, front foot a big step forward.", "Lower straight down until your back knee nearly touches the floor.", "Push up through your front heel. Finish all reps, then switch legs."], avoid: "Front knee caving in. Hold a bench for balance at first." },
  "Reverse lunge": { muscles: "Quads, glutes", steps: ["Stand tall, step one foot back.", "Lower until both knees are about 90°.", "Push through the front foot to stand. Alternate legs."], avoid: "Leaning far forward or the front knee caving in." },
  "Leg extension": { muscles: "Quads", steps: ["Pad on your lower shins, knees in line with the machine pivot.", "Straighten your legs, squeeze 1 second.", "Lower slowly."], avoid: "Kicking the weight up fast." },
  "Romanian deadlift": { muscles: "Hamstrings, glutes, lower back", steps: ["Hold the bar at your hips, knees slightly bent.", "Push hips back and slide the bar down your legs with a flat back.", "Stop when you feel a strong hamstring stretch, then squeeze glutes to stand."], avoid: "Rounding your back. It's a hip hinge, not a squat." },
  "Dumbbell Romanian deadlift": { muscles: "Hamstrings, glutes", steps: ["Dumbbells in front of your thighs, knees soft.", "Push hips back, dumbbells slide down your legs, back flat.", "Stand up by squeezing your glutes."], avoid: "Rounding your back or bending your knees too much." },
  "Lying leg curl": { muscles: "Hamstrings", steps: ["Lie face down, pad just above your heels.", "Curl your heels towards your bum.", "Lower slowly."], avoid: "Lifting your hips off the pad." },
  "Seated leg curl": { muscles: "Hamstrings", steps: ["Sit with the pad above your heels, thigh pad snug.", "Curl your heels down and back.", "Return slowly."], avoid: "Letting the weight snap back up." },
  "Hip thrust": { muscles: "Glutes, hamstrings", steps: ["Upper back on a bench, bar or dumbbell over your hips (use a pad).", "Drive your hips up until your body is flat from shoulders to knees.", "Squeeze your glutes for 1 second, lower slowly."], avoid: "Arching your lower back at the top. Keep your chin tucked." },
  "Glute bridge": { muscles: "Glutes, hamstrings", steps: ["Lie on your back, knees bent, feet flat.", "Push through your heels and lift your hips.", "Squeeze at the top, then lower."], avoid: "Pushing through your toes or arching your back." },
  "Standing calf raise": { muscles: "Calves", steps: ["Balls of your feet on a step or machine plate.", "Rise up as high as you can, pause 1 second.", "Lower until heels go below the step."], avoid: "Bouncing. Use a slow, full range." },
  "Seated calf raise": { muscles: "Calves (soleus)", steps: ["Sit with the pad on your lower thighs, balls of feet on the plate.", "Push up as high as you can, pause.", "Lower for a full stretch."], avoid: "Short, bouncy reps." },
  "Hanging knee raise": { muscles: "Abs", steps: ["Hang from a bar (or use a captain's chair).", "Bring your knees up towards your chest, curling your hips.", "Lower slowly without swinging."], avoid: "Swinging your legs for momentum." },
  "Plank": { muscles: "Core", steps: ["Forearms on the floor, elbows under shoulders.", "Body straight from head to heels, squeeze glutes and stomach.", "Hold and breathe normally."], avoid: "Hips sagging or piking up." },
  "Dead bug": { muscles: "Core", steps: ["Lie on your back, arms up, knees bent at 90° in the air.", "Lower the opposite arm and leg slowly, lower back pressed into the floor.", "Return and switch sides."], avoid: "Lower back lifting off the floor." },
  "Smith machine squat": { muscles: "Quads, glutes", steps: ["Set the bar at shoulder height. Stand with feet a little in front of the bar, bar on your upper back.", "Unhook, sit down and back until thighs are about parallel.", "Push through your whole foot to stand, then re-hook the bar."], avoid: "Feet directly under the bar (strains the knees) and rounding your back." },
  "T-bar row": { muscles: "Mid back, lats, rear shoulders", steps: ["Stand on the foot platform, chest on the pad, hold the handles.", "Pull the handles towards your lower ribs, squeezing your shoulder blades.", "Lower slowly until arms are straight."], avoid: "Jerking the weight with your hips or shrugging your shoulders." },
  "Hack squat": { muscles: "Quads, glutes", steps: ["Back and shoulders flat on the pad, feet shoulder width on the platform.", "Release the safety, lower until knees are about 90° or a bit deeper.", "Push through your whole foot without locking your knees."], avoid: "Heels lifting or knees caving in. Keep your hips on the seat." },
  "Plate-loaded chest press": { muscles: "Chest, front shoulders, triceps", steps: ["Adjust the seat so the handles are at mid-chest.", "Push forward until arms are almost straight.", "Return slowly until you feel a light chest stretch."], avoid: "Shoulders rolling forward and loading too many plates too soon." },
  "Incline barbell press": { muscles: "Upper chest, front shoulders, triceps", steps: ["Lie on the incline bench with eyes under the bar, feet flat.", "Lower the bar slowly to your upper chest.", "Press up until arms are straight."], avoid: "Bouncing the bar. Use the safety pins or a spotter." },
  "Smith machine shoulder press": { muscles: "Shoulders, triceps", steps: ["Sit on an upright bench so the bar is at chin height.", "Press straight up until arms are almost straight.", "Lower slowly to chin height."], avoid: "Arching your back or locking your elbows hard." },
  "Low cable row": { muscles: "Mid back, lats, biceps", steps: ["Low pulley with a handle, sit or kneel tall, slight bend in knees.", "Pull the handle to your stomach, squeezing shoulder blades.", "Let your arms go forward slowly without rounding."], avoid: "Rocking your body back and forth." },
  "Preacher curl": { muscles: "Biceps", steps: ["Sit with your upper arms flat on the pad, armpits at the top.", "Curl up without lifting your elbows.", "Lower slowly until arms are almost straight."], avoid: "Dropping the weight at the bottom, which strains the elbow." },
  "Back extension": { muscles: "Lower back, glutes, hamstrings", steps: ["Hips on the pad, feet hooked, arms crossed on your chest.", "Lower your upper body with a straight back.", "Raise until your body is in a straight line."], avoid: "Over-arching at the top. Stop when your body is straight." },
  "Glute kickback machine": { muscles: "Glutes", steps: ["Stand or lean on the machine with one foot on the pad.", "Push your leg back and up, squeezing your glute.", "Return slowly. Finish all reps, then switch legs."], avoid: "Arching your lower back to get the leg higher." },
  "Cable crossover": { muscles: "Chest", steps: ["Handles at shoulder height or higher, one step forward, slight bend in elbows.", "Bring your hands together in front of your chest in a hugging arc.", "Open slowly until you feel a stretch."], avoid: "Pulling down with your arms. It is a hug, not a press." },
  "Smith machine incline press": { muscles: "Upper chest, front shoulders, triceps", steps: ["Set an incline bench (about 30°) inside the Smith machine so the bar lands on your upper chest.", "Unhook, lower the bar slowly to your upper chest.", "Press up until arms are straight, then re-hook."], avoid: "Bench too far forward or back, so the bar path does not match your chest." },
  "Incline treadmill walk": { muscles: "Cardio, legs", steps: ["Set incline 6-10%, speed 4.5-5.5 km/h.", "Walk without holding the rails.", "You should be able to talk, but not sing."], avoid: "Holding the handrails, which cuts the work." },
  "Cycling": { muscles: "Cardio, legs", steps: ["Set the seat so your knee is slightly bent at the bottom.", "Steady moderate pace for the whole time.", "Breathing harder, but you can still talk."], avoid: "Seat too low, which strains the knees." },
  "Cross-trainer": { muscles: "Cardio, full body", steps: ["Stand tall, hold the moving handles.", "Push and pull with arms while legs stride.", "Moderate steady pace."], avoid: "Leaning on the handles." },
};


// Muscles each exercise works, for the body map. p = main muscles, s = helpers.
export const TARGETS = {
  "Barbell bench press": { p: ["chest"], s: ["shoulders", "triceps"] },
  "Dumbbell bench press": { p: ["chest"], s: ["shoulders", "triceps"] },
  "Incline dumbbell press": { p: ["chest", "shoulders"], s: ["triceps"] },
  "Machine chest press": { p: ["chest"], s: ["shoulders", "triceps"] },
  "Incline push-up": { p: ["chest"], s: ["shoulders", "triceps", "abs"] },
  "Pec deck fly": { p: ["chest"], s: ["shoulders"] },
  "Seated dumbbell shoulder press": { p: ["shoulders"], s: ["triceps", "traps"] },
  "Machine shoulder press": { p: ["shoulders"], s: ["triceps"] },
  "Dumbbell lateral raise": { p: ["shoulders"], s: ["traps"] },
  "Cable lateral raise": { p: ["shoulders"], s: ["traps"] },
  "Triceps rope pushdown": { p: ["triceps"], s: [] },
  "Overhead cable triceps extension": { p: ["triceps"], s: [] },
  "Overhead dumbbell triceps extension": { p: ["triceps"], s: [] },
  "Lat pulldown": { p: ["lats"], s: ["biceps", "midback", "reardelts"] },
  "Assisted pull-up": { p: ["lats"], s: ["biceps", "midback", "forearms"] },
  "Barbell row": { p: ["midback", "lats"], s: ["reardelts", "biceps", "lowerback"] },
  "One-arm dumbbell row": { p: ["lats", "midback"], s: ["biceps", "reardelts"] },
  "Seated cable row": { p: ["midback", "lats"], s: ["biceps", "reardelts"] },
  "Face pull": { p: ["reardelts", "traps"], s: ["midback"] },
  "Reverse pec deck": { p: ["reardelts"], s: ["midback", "traps"] },
  "Barbell curl": { p: ["biceps"], s: ["forearms"] },
  "Dumbbell bicep curl": { p: ["biceps"], s: ["forearms"] },
  "Hammer curl": { p: ["biceps", "forearms"], s: [] },
  "Incline dumbbell curl": { p: ["biceps"], s: ["forearms"] },
  "Barbell back squat": { p: ["quads", "glutes"], s: ["hamstrings", "lowerback", "abs"] },
  "Goblet squat": { p: ["quads", "glutes"], s: ["abs"] },
  "Leg press": { p: ["quads", "glutes"], s: ["hamstrings"] },
  "Bulgarian split squat": { p: ["quads", "glutes"], s: ["hamstrings"] },
  "Reverse lunge": { p: ["quads", "glutes"], s: ["hamstrings", "calves"] },
  "Leg extension": { p: ["quads"], s: [] },
  "Romanian deadlift": { p: ["hamstrings", "glutes"], s: ["lowerback", "forearms"] },
  "Dumbbell Romanian deadlift": { p: ["hamstrings", "glutes"], s: ["lowerback"] },
  "Lying leg curl": { p: ["hamstrings"], s: ["calves"] },
  "Seated leg curl": { p: ["hamstrings"], s: [] },
  "Hip thrust": { p: ["glutes"], s: ["hamstrings"] },
  "Glute bridge": { p: ["glutes"], s: ["hamstrings"] },
  "Standing calf raise": { p: ["calves"], s: [] },
  "Seated calf raise": { p: ["calves"], s: [] },
  "Hanging knee raise": { p: ["abs"], s: ["forearms"] },
  "Plank": { p: ["abs"], s: ["shoulders", "glutes"] },
  "Dead bug": { p: ["abs"], s: [] },
  "Smith machine squat": { p: ["quads", "glutes"], s: ["hamstrings", "abs"] },
  "T-bar row": { p: ["midback", "lats"], s: ["reardelts", "biceps", "lowerback"] },
  "Hack squat": { p: ["quads", "glutes"], s: ["hamstrings"] },
  "Plate-loaded chest press": { p: ["chest"], s: ["shoulders", "triceps"] },
  "Incline barbell press": { p: ["chest", "shoulders"], s: ["triceps"] },
  "Smith machine shoulder press": { p: ["shoulders"], s: ["triceps", "traps"] },
  "Low cable row": { p: ["midback", "lats"], s: ["biceps", "reardelts"] },
  "Preacher curl": { p: ["biceps"], s: ["forearms"] },
  "Back extension": { p: ["lowerback", "glutes"], s: ["hamstrings"] },
  "Glute kickback machine": { p: ["glutes"], s: ["hamstrings"] },
  "Cable crossover": { p: ["chest"], s: ["shoulders"] },
  "Smith machine incline press": { p: ["chest", "shoulders"], s: ["triceps"] },
  "Incline treadmill walk": { p: ["cardio"], s: ["glutes", "calves", "hamstrings"] },
  "Cycling": { p: ["cardio"], s: ["quads", "glutes", "calves"] },
  "Cross-trainer": { p: ["cardio"], s: ["quads", "glutes", "shoulders"] },
};

const e = (exercise, sets, reps, rest) => ({ exercise, sets, reps, rest });

const MUSCLE = {
  key: "muscle",
  name: "Push / Pull / Legs ×2 – muscle building",
  schedule: "Monday to Saturday: Legs, Push, Pull, Push, Pull, Legs. Sunday is rest. Days 4-6 use different exercises for the same muscles. Missed a day? Log it with the date picker, or just carry on with the day the calendar shows. Start with the head-to-toe stretches, finish with the optional exercise and the incline treadmill walk.",
  progression: "When you hit the top of the rep range on all sets with good form, add the smallest weight step next time (2.5 kg barbell, 1-2 kg dumbbells/machines).",
  warmup: "Warm up: 5 min easy cardio, then 2 light sets of the first exercise.",
  extra: "Eat in a small surplus, hit your protein, sleep 7-9 h. Leave 1-2 reps in the tank on every set.",
  days: {
    push1: [[e("Barbell bench press", 3, "6-8", "2-3 min"), e("Plate-loaded chest press", 3, "8-10", "2 min")], [e("Seated dumbbell shoulder press", 3, "8-10", "2 min"), e("Smith machine shoulder press", 3, "8-10", "2 min")], [e("Incline dumbbell press", 3, "8-12", "90 s"), e("Incline barbell press", 3, "8-10", "2 min")], [e("Cable lateral raise", 3, "12-15", "60 s"), e("Dumbbell lateral raise", 3, "12-15", "60 s")], [e("Triceps rope pushdown", 3, "10-12", "60 s"), e("Overhead cable triceps extension", 3, "10-12", "60 s")]],
    pull1: [[e("Lat pulldown", 3, "8-10", "2 min"), e("Assisted pull-up", 3, "6-10", "2 min")], [e("T-bar row", 3, "8-10", "2 min"), e("Low cable row", 3, "10-12", "90 s")], [e("Face pull", 3, "12-15", "60 s"), e("Reverse pec deck", 3, "12-15", "60 s")], [e("Barbell curl", 3, "8-10", "90 s"), e("Preacher curl", 3, "10-12", "60 s")], [e("Hammer curl", 2, "10-12", "60 s"), e("Dumbbell bicep curl", 2, "10-12", "60 s")]],
    legs1: [[e("Smith machine squat", 3, "6-8", "2-3 min"), e("Hack squat", 3, "8-10", "2 min")], [e("Romanian deadlift", 3, "8-10", "2 min"), e("Hip thrust", 3, "8-12", "90 s")], [e("Leg extension", 2, "12-15", "60 s"), e("Leg press", 3, "10-12", "2 min")], [e("Lying leg curl", 2, "10-12", "60 s"), e("Seated leg curl", 2, "10-12", "60 s")], [e("Standing calf raise", 3, "10-15", "60 s"), e("Seated calf raise", 3, "12-15", "60 s")], [e("Hanging knee raise", 3, "10-15", "60 s"), e("Plank", 3, "30-45 s", "60 s")]],
    push2: [[e("Plate-loaded chest press", 3, "8-10", "2 min"), e("Machine chest press", 3, "10-12", "90 s")], [e("Incline barbell press", 3, "8-10", "2 min"), e("Smith machine incline press", 3, "8-10", "2 min")], [e("Smith machine shoulder press", 3, "8-10", "90 s"), e("Seated dumbbell shoulder press", 3, "8-10", "2 min")], [e("Dumbbell lateral raise", 3, "12-15", "60 s"), e("Cable lateral raise", 3, "12-15", "60 s")], [e("Overhead cable triceps extension", 3, "10-12", "60 s"), e("Triceps rope pushdown", 3, "10-12", "60 s")]],
    pull2: [[e("Assisted pull-up", 3, "6-10", "2 min"), e("Lat pulldown", 3, "8-10", "2 min")], [e("One-arm dumbbell row", 3, "8-12 per arm", "90 s"), e("T-bar row", 3, "8-10", "2 min")], [e("Low cable row", 3, "10-12", "90 s"), e("Barbell row", 3, "6-8", "2 min")], [e("Reverse pec deck", 3, "12-15", "60 s"), e("Face pull", 3, "12-15", "60 s")], [e("Preacher curl", 3, "10-12", "60 s"), e("Incline dumbbell curl", 3, "10-12", "60 s")]],
    legs2: [[e("Leg press", 3, "10-12", "2 min"), e("Hack squat", 3, "8-10", "2 min")], [e("Bulgarian split squat", 3, "8-10 per leg", "90 s"), e("Reverse lunge", 3, "8-10 per leg", "90 s")], [e("Hip thrust", 3, "8-12", "90 s"), e("Glute bridge", 3, "12-15", "60 s")], [e("Seated leg curl", 3, "10-12", "60 s"), e("Lying leg curl", 3, "10-12", "60 s")], [e("Seated calf raise", 3, "12-15", "60 s"), e("Standing calf raise", 3, "10-15", "60 s")], [e("Plank", 3, "30-45 s", "60 s"), e("Hanging knee raise", 3, "10-15", "60 s")]],
  },
};

const FIT = {
  key: "fit",
  name: "Push / Pull / Legs ×2 – fat loss & fitness",
  schedule: "Monday to Saturday: Legs, Push, Pull, Push, Pull, Legs. Sunday is rest. Days 4-6 use different exercises. Every day ends with 15 min of cardio. Missed a day? Log it with the date picker, or just carry on with the day the calendar shows. Start with the head-to-toe stretches.",
  progression: "When all sets reach the top of the rep range with good form, go up one small weight step next time.",
  warmup: "Warm up: 5 min easy walk or cycle, then 1-2 light sets of the first exercise.",
  extra: "Aim for 7,000-9,000 steps a day, hit your protein, sleep 7-9 h. Rest 1 minute between most sets to keep the heart rate up.",
  days: {
    push1: [e("Dumbbell bench press", 3, "10-12", "90 s"), e("Seated dumbbell shoulder press", 3, "10-12", "90 s"), e("Incline push-up", 2, "8-12", "60 s"), e("Dumbbell lateral raise", 2, "12-15", "60 s"), e("Triceps rope pushdown", 2, "12-15", "60 s"), e("Incline treadmill walk", 1, "15 min", "–")],
    pull1: [e("Lat pulldown", 3, "10-12", "90 s"), e("Low cable row", 3, "10-12", "90 s"), e("Face pull", 2, "12-15", "60 s"), e("Dumbbell bicep curl", 2, "12-15", "60 s"), e("Cycling", 1, "15 min", "–")],
    legs1: [e("Goblet squat", 3, "10-12", "90 s"), e("Dumbbell Romanian deadlift", 3, "10-12", "90 s"), e("Glute bridge", 3, "12-15", "60 s"), e("Standing calf raise", 2, "12-15", "60 s"), e("Dead bug", 2, "8-10 per side", "45 s"), e("Incline treadmill walk", 1, "15 min", "–")],
    push2: [e("Machine chest press", 3, "10-12", "90 s"), e("Smith machine shoulder press", 3, "10-12", "90 s"), e("Pec deck fly", 2, "12-15", "60 s"), e("Cable lateral raise", 2, "12-15", "60 s"), e("Overhead dumbbell triceps extension", 2, "12-15", "60 s"), e("Cross-trainer", 1, "15 min", "–")],
    pull2: [e("Assisted pull-up", 3, "6-10", "90 s"), e("One-arm dumbbell row", 3, "10-12 per arm", "60 s"), e("Reverse pec deck", 2, "12-15", "60 s"), e("Hammer curl", 2, "12-15", "60 s"), e("Incline treadmill walk", 1, "15 min", "–")],
    legs2: [e("Leg press", 3, "12-15", "90 s"), e("Reverse lunge", 2, "8-10 per leg", "60 s"), e("Hip thrust", 3, "10-12", "90 s"), e("Seated leg curl", 2, "12-15", "60 s"), e("Plank", 3, "20-40 s", "45 s"), e("Incline treadmill walk", 1, "15 min", "–")],
  },
};

function withGuide(plan) {
  const days = {};
  const dress = (x) => Object.assign({}, x, { demo: DEMO[x.exercise] || null, how: GUIDE[x.exercise] || null, targets: TARGETS[x.exercise] || { p: [], s: [] }, video: x.exercise + " proper form" });
  for (const k of ORDER) {
    // a slot is one exercise, or [this, that]: two choices for the same slot (pick whichever machine is free)
    const own = []; plan.days[k].forEach((slot, i) => { const opts = Array.isArray(slot) ? slot : [slot]; opts.forEach((o, j) => own.push(Object.assign({}, o, { slot: i }, opts.length > 1 ? { choice: j, alt: j > 0 } : {}))); });
    // main lifts: the first two are the "recommended" ones that get an optional 4th set
    const main = own.filter((x) => !CARDIO.includes(x.exercise)).map((x) => (x.slot < 2 ? Object.assign({}, x, { optSet: true }) : x));
    const optional = OPTIONAL[plan.key][k].map((o) => Object.assign(e(...o), { optional: true }));
    let cardio = own.filter((x) => CARDIO.includes(x.exercise));
    if (!cardio.length) cardio = [e("Incline treadmill walk", 1, plan.key === "fit" ? "15 min" : "10-15 min", "–")];
    cardio = cardio.map((x) => Object.assign({}, x, { finisher: true, optional: true }));
    days[k] = [...main, ...optional, ...cardio].map(dress);
  }
  return Object.assign({}, plan, { days, order: ORDER, labels: LABELS, focus: FOCUS, kind: KIND, week: WEEK, weekdays: WEEKDAYS, stretches: STRETCHES });
}

export const PLANS = { muscle: withGuide(MUSCLE), fit: withGuide(FIT) };

// Saturday 12 Dec for Ajay only: the Day 5 pull exercises plus two leg exercises.
function withOneOff(plan) {
  const base = plan.days.pull2;
  const find = (name) => { for (const k of plan.order) { const x = plan.days[k].find((y) => y.exercise === name); if (x) return x; } };
  const legs = ["Leg press", "Lying leg curl"].map((n) => Object.assign({}, find(n), { optional: false, finisher: false, optSet: false }));
  const main = base.filter((x) => !x.finisher && !x.optional && !x.alt);
  const days = Object.assign({}, plan.days, { [ONE_OFF.key]: [...main, ...legs, ...base.filter((x) => x.finisher)] });
  return Object.assign({}, plan, {
    days, labels: Object.assign({}, plan.labels, { [ONE_OFF.key]: ONE_OFF.label }), kind: Object.assign({}, plan.kind, { [ONE_OFF.key]: "pull" }),
    focus: Object.assign({}, plan.focus, { [ONE_OFF.key]: ONE_OFF.focus }), oneoff: { date: ONE_OFF.date, key: ONE_OFF.key, weekday: ONE_OFF.weekday },
  });
}
const MUSCLE_ONEOFF = withOneOff(PLANS.muscle);
// Aishu has her own plan (see aishu.js).
const AISHU_PLAN = makeAishuPlan({ GUIDE, DEMO, TARGETS });

export function planFor(profile) {
  const g = profile && profile.goal;
  return g === "cut" || g === "fitness" ? PLANS.fit : PLANS.muscle;
}

// Ajay trains for muscle gain, Aishu for fat loss and fitness. Anyone else follows their profile goal.
const FIXED_PLAN = { ajay: "muscle", aishu: "fit" };
export function planForUser(user, profile) {
  const u = String(user || "").toLowerCase();
  if (u === "aishu") return AISHU_PLAN;
  const key = FIXED_PLAN[u];
  const plan = key ? PLANS[key] : planFor(profile);
  return plan === PLANS.muscle && ONE_OFF.users.includes(u) ? MUSCLE_ONEOFF : plan;
}

// Which workout the calendar schedules for a date ("YYYY-MM-DD"); null on Sunday.
export function dayForDate(dateStr, plan) {
  if (plan && plan.oneoff && plan.oneoff.date === dateStr) return plan.oneoff.key;
  const [y, m, d] = String(dateStr).split("-").map(Number);
  const wd = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return ((plan && plan.week) || WEEK)[wd];
}

// Next day in the rotation. Old "A"/"B" entries (or nothing) start at Day 1.
export function nextWorkout(lastDay) {
  const i = ORDER.indexOf(lastDay);
  return i === -1 ? ORDER[0] : ORDER[(i + 1) % ORDER.length];
}

export const dayLabel = (d) => LABELS[d] || (d ? "Day " + d : "Workout");
