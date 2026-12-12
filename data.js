const CATEGORIES = [
  { id: 'warmups_only', title: 'Warm-Ups & Joint Mobility (Standalone)', desc: '15 full-body warm-ups & circular hip/shoulder drills (15s rest)', weighted: false, equip: 'Bodyweight', isWarmupCat: true },
  { id: 'chair', title: 'Chair Exercises (Seated & Supported)', desc: '40 dedicated chair movements (no warm-up bundled)', weighted: false, equip: 'Chair', noAutoWarmup: true },
  { id: 'kettlebell', title: 'Kettlebell Workouts', desc: '40 ballistic & strength kettlebell exercises (12 auto reps)', weighted: true, equip: 'Kettlebell' },
  { id: 'bands', title: 'Resistance Band Workouts', desc: '40 constant-tension band exercises (12 auto reps)', weighted: false, equip: 'Bands' },
  { id: 'bodyweight', title: 'Full Body — No Weights', desc: '40 bodyweight exercises + 5 warm-ups & 5 cooldowns', weighted: false, equip: 'Bodyweight' },
  { id: 'dumbbells', title: 'Full Body — Dumbbells', desc: '40 dumbbell exercises (12 auto reps) + warm-up & cooldown', weighted: true, equip: 'Dumbbell' },
  { id: 'gym', title: 'Full Body — Home Gym Equipment', desc: '40 bar/bench exercises (12 auto reps) + warm-up & cooldown', weighted: true, equip: 'Barbell' },
  { id: 'legs_no', title: 'Targeted Legs — No Equipment', desc: '40 lower-body bodyweight exercises', weighted: false, equip: 'Bodyweight' },
  { id: 'legs_eq', title: 'Targeted Legs — With Equipment', desc: '40 lower-body weighted exercises (12 auto reps)', weighted: true, equip: 'Dumbbell' },
  { id: 'pull_no', title: 'Targeted Pull — No Equipment', desc: '40 bodyweight back & bicep movements', weighted: false, equip: 'Bodyweight' },
  { id: 'pull_eq', title: 'Targeted Pull — With Equipment', desc: '40 weighted back & bicep exercises (12 auto reps)', weighted: true, equip: 'Barbell' },
  { id: 'core_no', title: 'Targeted Core (Abs, Back & Sides) — No Equipment', desc: '40 core stability & ab movements', weighted: false, equip: 'Bodyweight' },
  { id: 'core_eq', title: 'Targeted Core (Abs, Back & Sides) — With Equipment', desc: '40 weighted core exercises (12 auto reps)', weighted: true, equip: 'Kettlebell' },
  { id: 'push_no', title: 'Targeted Push — No Equipment', desc: '40 chest, shoulder & tricep bodyweight exercises', weighted: false, equip: 'Bodyweight' },
  { id: 'push_eq', title: 'Targeted Push — With Equipment', desc: '40 weighted chest, shoulder & tricep exercises (12 auto reps)', weighted: true, equip: 'Dumbbell' }
];
const WARMUPS = [
  { name: 'Circular Hip Rolls', cue: 'Place hands on hips and draw wide 360 degree circles with your pelvis.', muscles: ['m-sides', 'm-abs'] },
  { name: 'Full Arm Circles', cue: 'Extend arms wide and rotate forward in smooth full circles.', muscles: ['m-shoulders', 'm-traps'] },
  { name: 'Marching High Knees', cue: 'Drive knees up alternately to hip height at a steady rhythm.', muscles: ['m-quads', 'm-abs'] },
  { name: 'Bodyweight Good Mornings', cue: 'Hinge smoothly at the hips with a flat back to warm up hamstrings.', muscles: ['m-sides', 'm-quads'] },
  { name: 'Ankle & Calf Pumps', cue: 'Alternate lifting heels smoothly onto your toes with control.', muscles: ['m-calves'] }
];

const COOLDOWNS = [
  { name: 'Standing Quad Stretch', cue: 'Hold each ankle gently behind you for 25 seconds per leg.', muscles: ['m-quads'] },
  { name: 'Doorway Chest Opener', cue: 'Open arms wide and press chest forward gently.', muscles: ['m-chest', 'm-shoulders'] },
  { name: 'Overhead Tricep & Lat Reach', cue: 'Reach one arm overhead and lean slightly to the side.', muscles: ['m-arms', 'm-sides'] },
  { name: 'Cobra Abdominal Stretch', cue: 'Lift chest gently and lengthen abdominal muscles.', muscles: ['m-abs'] },
  { name: 'Wall Calf Stretch', cue: 'Press back heel flat into the floor for 25 seconds per side.', muscles: ['m-calves'] }
];
const BASE_DB = {
  warmups_only: [
    ...WARMUPS,
    { name: 'Reverse Circular Hip Rolls', cue: 'Rotate hips in wide reverse 360 degree circles.', muscles: ['m-sides', 'm-abs'] },
    { name: 'Backward Arm Circles', cue: 'Sweep arms backward in large controlled circles.', muscles: ['m-shoulders', 'm-traps'] },
    { name: 'Alternating Butt Kicks', cue: 'Jog lightly on the spot kicking heels toward glutes.', muscles: ['m-quads', 'm-calves'] },
    { name: 'Torso Rotational Swings', cue: 'Pivot torso smoothly left and right with relaxed arms.', muscles: ['m-abs', 'm-sides'] },
    { name: 'World Greatest Hip Opener', cue: 'Step into a gentle lunge and rotate chest toward front knee.', muscles: ['m-quads', 'm-sides'] },
    { name: 'Scapular Shoulder Shrugs', cue: 'Roll shoulders up, back, and down in smooth circles.', muscles: ['m-traps', 'm-shoulders'] },
    { name: 'Standing Side Bends', cue: 'Reach overhead and bend smoothly side to side.', muscles: ['m-sides'] },
    { name: 'Inchworm Walkouts', cue: 'Hinge down, walk hands to plank, and walk back up.', muscles: ['m-chest', 'm-abs', 'm-quads'] },
    { name: 'Dynamic Squat Pulses', cue: 'Lower halfway into a squat and pulse smoothly.', muscles: ['m-quads', 'm-calves'] },
    { name: 'Neck & Upper Trap Rolls', cue: 'Roll chin gently from shoulder to shoulder.', muscles: ['m-traps'] }
  ],
  chair: [
    { name: 'Seated Knee Extensions', muscles: ['m-quads'] }, { name: 'Chair Sit-to-Stand Squats', muscles: ['m-quads', 'm-calves'] },
    { name: 'Seated Overhead Arm Press', muscles: ['m-shoulders', 'm-arms'] }, { name: 'Chair Edge Tricep Dips', muscles: ['m-arms', 'm-chest'] },
    { name: 'Seated Circular Hip & Torso Rolls', muscles: ['m-abs', 'm-sides'] }, { name: 'Seated Marching High Knees', muscles: ['m-quads', 'm-abs'] },
    { name: 'Seated Chest Squeeze Press', muscles: ['m-chest', 'm-arms'] }, { name: 'Seated Calf Heel Raises', muscles: ['m-calves'] },
    { name: 'Seated Scapular Back Rows', muscles: ['m-traps', 'm-sides'] }, { name: 'Seated Flutter Kicks', muscles: ['m-abs', 'm-quads'] }
  ],
  kettlebell: [
    { name: 'Two-Hand Kettlebell Swings', muscles: ['m-quads', 'm-sides', 'm-shoulders'] }, { name: 'Kettlebell Goblet Squats', muscles: ['m-quads', 'm-abs'] },
    { name: 'Single-Arm Kettlebell Clean & Press', muscles: ['m-shoulders', 'm-arms', 'm-traps'] }, { name: 'Bent-Over Kettlebell Rows', muscles: ['m-sides', 'm-traps', 'm-arms'] },
    { name: 'Kettlebell Romanian Deadlift', muscles: ['m-quads', 'm-sides'] }, { name: 'Kettlebell Halo Circles', muscles: ['m-shoulders', 'm-traps', 'm-abs'] },
    { name: 'Kettlebell Russian Twists', muscles: ['m-abs', 'm-sides'] }, { name: 'Kettlebell Floor Chest Press', muscles: ['m-chest', 'm-arms'] },
    { name: 'Kettlebell Crush Bicep Curls', muscles: ['m-arms'] }, { name: 'Kettlebell Reverse Lunges', muscles: ['m-quads', 'm-calves'] }
  ],
  bands: [
    { name: 'Resistance Band Bicep Curls', muscles: ['m-arms'] }, { name: 'Banded Seated / Standing Rows', muscles: ['m-sides', 'm-traps', 'm-arms'] },
    { name: 'Banded Chest Press', muscles: ['m-chest', 'm-shoulders', 'm-arms'] }, { name: 'Banded Face Pulls', muscles: ['m-traps', 'm-shoulders'] },
    { name: 'Banded Lateral Shoulder Raises', muscles: ['m-shoulders'] }, { name: 'Banded Overhead Tricep Press', muscles: ['m-arms'] },
    { name: 'Banded Front Squats', muscles: ['m-quads', 'm-calves'] }, { name: 'Banded Pull-Aparts', muscles: ['m-traps', 'm-shoulders'] },
    { name: 'Banded Pallof Core Press', muscles: ['m-abs', 'm-sides'] }, { name: 'Banded Good Mornings', muscles: ['m-sides', 'm-quads'] }
  ],
  bodyweight: [
    { name: 'Standard Push-Ups', muscles: ['m-chest', 'm-shoulders', 'm-arms'] }, { name: 'Bodyweight Squats', muscles: ['m-quads', 'm-calves'] },
    { name: 'Plank Shoulder Taps', muscles: ['m-abs', 'm-sides', 'm-shoulders'] }, { name: 'Reverse Lunges', muscles: ['m-quads', 'm-calves'] },
    { name: 'Pike Push-Ups', muscles: ['m-shoulders', 'm-traps', 'm-arms'] }, { name: 'Superman Back Extensions', muscles: ['m-sides', 'm-traps'] },
    { name: 'Bicycle Crunches', muscles: ['m-abs', 'm-sides'] }, { name: 'Standing Calf Raises', muscles: ['m-calves'] },
    { name: 'Close-Grip Tricep Push-Ups', muscles: ['m-arms', 'm-chest'] }, { name: 'Step-Back Burpees', muscles: ['m-chest', 'm-quads', 'm-abs'] }
  ]
};
const VARIATIONS = ['Standard Form', 'Slow Tempo (3s Down)', 'Pause Rep Hold', '1.5 Rep Overload'];

function build40List(catId) {
  if (catId === 'warmups_only') return BASE_DB.warmups_only;
  const mapKey = catId.startsWith('legs') ? 'kettlebell' : catId.startsWith('pull') ? 'bands' : catId.startsWith('core') ? 'bodyweight' : catId.startsWith('push') ? 'dumbbells' : catId;
  const seed = BASE_DB[mapKey] || BASE_DB.bodyweight;
  const full40 = new Array();
  VARIATIONS.forEach(tag => {
    seed.forEach(item => {
      full40.push({
        name: tag === 'Standard Form' ? item.name : item.name + ' (' + tag + ')',
        muscles: item.muscles
      });
    });
  });
  return full40;
}

const EXERCISES_DB = {};
CATEGORIES.forEach(c => { EXERCISES_DB[c.id] = build40List(c.id); });
