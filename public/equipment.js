// Your gym's machines (photos in /equipment/N.jpg) and which exercises use them.
const EQUIP = [
  { group: "Legs", items: [
    { name: "Leg press (plate-loaded)", pics: [3, 5], use: ["Leg press"], note: "Main quad and glute builder. Lower back stays on the pad." },
    { name: "Hack squat", pics: [4, 7], use: ["Hack squat"], note: "Back flat on the pad, feet shoulder width." },
    { name: "Smith machine", pics: [6, 40], use: ["Smith machine squat", "Smith machine shoulder press", "Smith machine incline press"], note: "Fixed bar path: safer than a free barbell when training alone." },
    { name: "Glute kickback machine", pics: [18], use: ["Glute kickback machine"], note: "Light weight, slow reps." },
    { name: "Back extension / sit-up bench", pics: [17], use: ["Back extension"], note: "Lower back and glutes. Stop when your body is straight." },
    { name: "Hip abductor / adductor", pics: [31], use: [], note: "Inner and outer thigh. Optional extra, not needed for muscle building." },
  ] },
  { group: "Chest and shoulders", items: [
    { name: "Plate-loaded chest press", pics: [12], use: ["Plate-loaded chest press"], note: "Add plates in small steps." },
    { name: "Seated chest press (stack)", pics: [36], use: ["Machine chest press"], note: "Gentler on the joints. Good for higher reps." },
    { name: "Olympic flat bench", pics: [29], use: ["Barbell bench press"], note: "Use the safety pins or a spotter." },
    { name: "Olympic incline bench", pics: [28], use: ["Incline barbell press"], note: "Upper chest. Bench at about 30°." },
    { name: "Pec deck", pics: [33], use: ["Pec deck fly", "Reverse pec deck"], note: "Front-facing for chest, reverse for rear shoulders." },
    { name: "Adjustable benches", pics: [39], use: ["Incline dumbbell press", "Seated dumbbell shoulder press", "Bulgarian split squat", "Hip thrust"], note: "Set to 30° for incline, upright for shoulder press." },
  ] },
  { group: "Back and arms", items: [
    { name: "T-bar row", pics: [1, 2], use: ["T-bar row"], note: "Chest on the pad, pull to your lower ribs." },
    { name: "Assisted pull-up / dip", pics: [13], use: ["Assisted pull-up", "Hanging knee raise"], note: "More assistance is fine. Full range matters most." },
    { name: "Lat pulldown / cable machine", pics: [32], use: ["Lat pulldown"], note: "Pull to your upper chest." },
    { name: "Functional trainer (cables)", pics: [35], use: ["Triceps rope pushdown", "Face pull", "Cable lateral raise", "Overhead cable triceps extension", "Low cable row", "Cable crossover"], note: "Adjustable pulleys for most cable exercises." },
    { name: "Single cable column", pics: [34], use: ["Triceps rope pushdown", "Face pull"], note: "Same cable exercises when the trainer is busy." },
    { name: "Preacher curl bench", pics: [26], use: ["Preacher curl"], note: "Do not drop the weight at the bottom." },
    { name: "Barbell rack (straight and EZ bars)", pics: [37], use: ["Barbell curl"], note: "Fixed-weight bars." },
    { name: "Trap bar and plate tree", pics: [41], use: ["Romanian deadlift"], note: "Heavy hinge work." },
    { name: "Dumbbell racks", pics: [42], use: ["Dumbbell bench press", "Dumbbell lateral raise", "Hammer curl", "Dumbbell bicep curl", "One-arm dumbbell row", "Goblet squat", "Reverse lunge"], note: "Most of your accessory work." },
  ] },
  { group: "Cardio", items: [
    { name: "Treadmills (set the incline)", pics: [22], use: ["Incline treadmill walk"], note: "Incline 6-10%, easy walking pace, no handrails." },
    { name: "Curved treadmill (manual)", pics: [19], use: [], note: "Harder than a normal treadmill. Start with short bursts." },
    { name: "Cross trainer", pics: [20], use: ["Cross-trainer"], note: "Low impact." },
    { name: "Rowing machine", pics: [21], use: [], note: "Full-body cardio." },
    { name: "Spin bikes", pics: [23, 24], use: ["Cycling"], note: "Steady pace." },
  ] },
  { group: "Not sure yet", items: [
    { name: "Plate-loaded rows / presses", pics: [8, 9, 14, 15], use: [], note: "Tell me what these are and I will add them." },
    { name: "Other machines", pics: [10, 11, 16, 25, 27, 38], use: [], note: "Leg extension, leg curl or calf machines may be here. Tell me which." },
  ] },
];
const EX_PICS = {};
EQUIP.forEach((g) => g.items.forEach((it) => it.use.forEach((u) => { (EX_PICS[u] = EX_PICS[u] || []).push({ name: it.name, pic: it.pics[0] }); })));
