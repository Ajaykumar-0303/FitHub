// Training plans. Each person gets the plan that matches their profile goal.
// Both are beginner-friendly full-body A/B plans, 3 days a week, alternating A and B.

const MUSCLE = {
  key: "muscle",
  name: "Beginner muscle builder (full body A/B)",
  schedule: "3 days a week with a rest day between sessions (e.g. Mon, Wed, Fri)",
  progression: "When you hit the top of the rep range on every set with good form, add the smallest weight step next time (2.5 kg barbell, 1-2 kg dumbbell/machine).",
  warmup: "5 min easy cardio, then 2 light warm-up sets of the first exercise.",
  extra: "Eat in a small surplus and get 7-9 h sleep; muscle is built while recovering.",
  days: {
    A: [
      { exercise: "Barbell back squat", sets: 3, reps: "6-8", rest: "2-3 min", tip: "Hips back and down, chest up, knees track over toes." },
      { exercise: "Barbell bench press", sets: 3, reps: "6-8", rest: "2-3 min", tip: "Shoulder blades squeezed, bar to lower chest. Use a spotter." },
      { exercise: "Barbell row", sets: 3, reps: "8-10", rest: "2 min", tip: "Flat back, pull to belly button." },
      { exercise: "Dumbbell shoulder press", sets: 2, reps: "8-12", rest: "90 s", tip: "Don't arch the lower back." },
      { exercise: "Dumbbell bicep curl", sets: 2, reps: "10-12", rest: "60 s", tip: "Elbows still, no swinging." },
      { exercise: "Plank", sets: 3, reps: "30-45 s", rest: "60 s", tip: "Straight line from head to heels." },
    ],
    B: [
      { exercise: "Romanian deadlift", sets: 3, reps: "8-10", rest: "2-3 min", tip: "Push hips back, slight knee bend, bar close to legs." },
      { exercise: "Incline dumbbell press", sets: 3, reps: "8-12", rest: "2 min", tip: "Bench at about 30 degrees." },
      { exercise: "Lat pulldown", sets: 3, reps: "8-12", rest: "2 min", tip: "Pull to upper chest, don't lean far back." },
      { exercise: "Leg press", sets: 3, reps: "10-12", rest: "2 min", tip: "Don't lock the knees at the top." },
      { exercise: "Cable triceps pushdown", sets: 2, reps: "10-12", rest: "60 s", tip: "Elbows pinned to your sides." },
      { exercise: "Hanging knee raise", sets: 2, reps: "10-15", rest: "60 s", tip: "Slow and controlled." },
    ],
  },
};

const FIT = {
  key: "fit",
  name: "Beginner fat loss & fitness (full body A/B + cardio)",
  schedule: "3 strength days a week (e.g. Mon, Wed, Fri) plus a 20-30 min brisk walk on most days",
  progression: "When all sets feel easy at the top of the rep range, add a little weight (1-2 kg) or a few reps. Keep 1-2 reps in reserve; it should feel challenging, not exhausting.",
  warmup: "5 min brisk walk or cycle, then a few bodyweight squats and arm circles.",
  extra: "Aim for 7,000-9,000 steps a day. Strength training keeps muscle while losing fat; cardio helps fitness and the calorie deficit.",
  days: {
    A: [
      { exercise: "Goblet squat", sets: 3, reps: "10-12", rest: "60-90 s", tip: "Hold a dumbbell at your chest, sit back and down, knees out." },
      { exercise: "Incline push-up", sets: 3, reps: "8-12", rest: "60 s", tip: "Hands on a bench or bar; lower the height as you get stronger." },
      { exercise: "Seated cable row", sets: 3, reps: "10-12", rest: "60 s", tip: "Chest up, squeeze shoulder blades together." },
      { exercise: "Glute bridge / hip thrust", sets: 3, reps: "12-15", rest: "60 s", tip: "Push through heels, squeeze glutes at the top." },
      { exercise: "Dead bug", sets: 2, reps: "8-10 / side", rest: "45 s", tip: "Lower back pressed to the floor." },
      { exercise: "Incline treadmill walk", sets: 1, reps: "15-20 min", rest: "-", tip: "Brisk pace where talking is possible but not easy." },
    ],
    B: [
      { exercise: "Dumbbell Romanian deadlift", sets: 3, reps: "10-12", rest: "60-90 s", tip: "Hips back, soft knees, dumbbells close to legs." },
      { exercise: "Dumbbell shoulder press (seated)", sets: 3, reps: "10-12", rest: "60 s", tip: "Back supported, don't arch." },
      { exercise: "Lat pulldown", sets: 3, reps: "10-12", rest: "60 s", tip: "Pull to upper chest, slow on the way up." },
      { exercise: "Reverse lunge", sets: 2, reps: "8-10 / leg", rest: "60 s", tip: "Step back, front knee over ankle; hold dumbbells when ready." },
      { exercise: "Plank", sets: 3, reps: "20-40 s", rest: "45 s", tip: "Straight line head to heels; knees down is fine to start." },
      { exercise: "Cycling or cross-trainer", sets: 1, reps: "15-20 min", rest: "-", tip: "Steady, moderate effort." },
    ],
  },
};

export function planFor(profile) {
  const g = profile && profile.goal;
  return g === "cut" || g === "fitness" ? FIT : MUSCLE;
}
export const PLANS = { muscle: MUSCLE, fit: FIT };
export function nextWorkout(lastDay) {
  return lastDay === "A" ? "B" : "A";
}
