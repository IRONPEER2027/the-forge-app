const FULL_GYM_POOL = new Array(
  { name: 'Flat Barbell Bench Press', muscles: new Array('m-chest', 'm-shoulders', 'm-arms'), cue: 'Lie flat on the bench, lower the barbell smoothly to mid-chest, and press up strongly.' },
  { name: 'Pec Deck Chest Fly', muscles: new Array('m-chest', 'm-shoulders'), cue: 'Keep slight elbow bend, sweep arms wide for a deep chest stretch, and squeeze pecs together.' },
  { name: 'Incline Barbell Bench Press', muscles: new Array('m-chest', 'm-shoulders'), cue: 'Lie on the bench, lower the barbell smoothly to your upper chest, and press up strongly.' },
  { name: 'Decline Barbell Bench Press', muscles: new Array('m-chest', 'm-arms'), cue: 'Lower the barbell to your lower chest with elbows tucked and press back up strongly.' },
  { name: 'Close-Grip Barbell Bench Press', muscles: new Array('m-arms', 'm-chest'), cue: 'Grip barbell shoulder-width apart, lower to lower chest, and drive up locking out triceps.' },
  { name: 'Barbell Floor Press', muscles: new Array('m-chest', 'm-arms'), cue: 'Pause upper arms lightly on the pad/floor and press the barbell straight overhead.' },
  { name: 'Barbell Bent-Over Row', muscles: new Array('m-sides', 'm-traps', 'm-arms'), cue: 'Hinge forward with a flat back and pull the barbell straight into your lower ribs.' },
  { name: 'Underhand Yates Barbell Row', muscles: new Array('m-sides', 'm-arms'), cue: 'Use a supinated underhand grip and pull the barbell into your lower abdomen.' },
  { name: 'Pendlay Strict Barbell Row', muscles: new Array('m-sides', 'm-traps'), cue: 'Keep torso parallel to floor and row the barbell explosively into your mid-torso.' },
  { name: 'Dumbbell Tripod Row', muscles: new Array('m-sides', 'm-traps', 'm-arms'), cue: 'Brace one hand firmly on the bench in a tripod stance and row the dumbbell into your hip pocket.' },
  { name: 'Chest-Supported Seal Row', muscles: new Array('m-sides', 'm-traps', 'm-arms'), cue: 'Keep chest braced and pull elbows high squeezing shoulder blades together cleanly.' },
  { name: 'Seated Overhead Barbell Press', muscles: new Array('m-shoulders', 'm-traps', 'm-arms'), cue: 'Sit upright on the bench with core braced and press the barbell directly overhead.' },
  { name: 'Standing Military Barbell Press', muscles: new Array('m-shoulders', 'm-traps', 'm-arms'), cue: 'Brace glutes and abs tightly and press the barbell straight overhead without leaning back.' },
  { name: 'Barbell Push Press', muscles: new Array('m-shoulders', 'm-quads', 'm-arms'), cue: 'Dip knees slightly and drive through heels to press the barbell powerfully overhead.' },
  { name: 'Barbell Front Raise', muscles: new Array('m-shoulders'), cue: 'Stand tall with overhand grip and raise the barbell smoothly to shoulder height.' },
  { name: 'Barbell Upright Row', muscles: new Array('m-traps', 'm-shoulders'), cue: 'Pull the barbell straight up along torso leading with elbows to upper chest height.' },
  { name: 'Heavy Barbell Trap Shrug', muscles: new Array('m-traps'), cue: 'Elevate shoulders straight toward your ears, squeeze traps hard, and lower slowly.' },
  { name: 'Barbell High Back Squat', muscles: new Array('m-quads', 'm-calves'), cue: 'Rest the barbell across upper traps, sit back until thighs are parallel, and drive up.' },
  { name: 'Barbell Front Squat', muscles: new Array('m-quads', 'm-abs'), cue: 'Rack barbell across front deltoids with high elbows and squat deep with upright torso.' },
  { name: 'Barbell Sumo Squat', muscles: new Array('m-quads', 'm-calves'), cue: 'Take a wide stance with toes angled out, sink deep, and drive knees outward.' }
);
const FULL_GYM_POOL_2 = new Array(
  { name: 'Barbell Pause Squat', muscles: new Array('m-quads', 'm-calves'), cue: 'Pause for 2 full seconds at the bottom of the squat before driving up strongly.' },
  { name: 'Barbell Box Squat', muscles: new Array('m-quads', 'm-calves'), cue: 'Sit hips back onto the bench under control and drive explosively back to standing.' },
  { name: 'Barbell Reverse Lunge', muscles: new Array('m-quads', 'm-calves'), cue: 'Step backward into a deep 90-degree lunge with barbell across traps and drive up.' },
  { name: 'Barbell Forward Lunge', muscles: new Array('m-quads', 'm-calves'), cue: 'Step forward with control, lower back knee near floor, and push back to start.' },
  { name: 'Barbell Split Squat', muscles: new Array('m-quads', 'm-calves'), cue: 'Maintain a split stance and drop hips straight down before pressing through front heel.' },
  { name: 'Barbell Romanian Deadlift', muscles: new Array('m-quads', 'm-sides'), cue: 'Keep knees softly bent, hinge at hips lowering bar down shins, and drive hips forward.' },
  { name: 'Barbell Conventional Deadlift', muscles: new Array('m-quads', 'm-sides', 'm-traps'), cue: 'Keep spine flat, push floor away with legs, and lock hips out smoothly at the top.' },
  { name: 'Barbell Stiff-Leg Deadlift', muscles: new Array('m-quads', 'm-sides'), cue: 'Keep legs nearly straight and hinge deeply at the hips for maximum hamstring tension.' },
  { name: 'Barbell Good Morning', muscles: new Array('m-quads', 'm-sides'), cue: 'With barbell across upper traps, hinge hips straight back keeping spine neutral.' },
  { name: 'Barbell Bicep Curl', muscles: new Array('m-arms'), cue: 'Pin elbows tightly to your sides and curl the barbell smoothly up to shoulder height.' },
  { name: 'Wide-Grip Barbell Curl', muscles: new Array('m-arms'), cue: 'Grip barbell wider than shoulders to target the inner short head of the biceps.' },
  { name: 'Close-Grip Barbell Curl', muscles: new Array('m-arms'), cue: 'Grip barbell inside shoulder width to emphasize the outer long head of the biceps.' },
  { name: 'Reverse-Grip Barbell Curl', muscles: new Array('m-arms'), cue: 'Use an overhand pronated grip to target brachialis and upper forearms.' },
  { name: 'Barbell Drag Curl', muscles: new Array('m-arms'), cue: 'Drive elbows straight backward dragging the barbell up along your torso.' },
  { name: 'Barbell Skullcrushers', muscles: new Array('m-arms'), cue: 'Lie flat on the bench, keep upper arms vertical, lower bar toward forehead, and extend.' },
  { name: 'Seated Overhead Barbell Extension', muscles: new Array('m-arms'), cue: 'Sit upright on the bench and lower the barbell behind head before extending elbows.' },
  { name: 'Barbell Standing Calf Raise', muscles: new Array('m-calves'), cue: 'Press high onto the balls of your feet with barbell on traps and pause at the top.' },
  { name: 'Seated Barbell Calf Raise', muscles: new Array('m-calves'), cue: 'Rest barbell across lower thighs while seated and press onto toes for peak squeeze.' },
  { name: 'Barbell Wrist Curl', muscles: new Array('m-arms'), cue: 'Rest forearms on bench/thighs and curl wrists upward for dense forearm strength.' },
  { name: 'Barbell Zottman Curl', muscles: new Array('m-arms'), cue: 'Curl palms up, rotate palms downward at the top, and lower slowly for full arm growth.' }
);
const PUSH_ONLY_POOL = new Array(
  { name: 'Pec Deck Chest Fly', muscles: new Array('m-chest', 'm-shoulders'), cue: 'Keep slight elbow bend, sweep arms wide for a deep chest stretch, and squeeze pecs together.' },
  { name: 'Wide-Grip Push-Up', muscles: new Array('m-chest', 'm-shoulders', 'm-arms'), cue: 'Place hands wider than shoulders, lower chest to floor with tight core, and press up.' },
  { name: 'Diamond Tricep Push-Up', muscles: new Array('m-arms', 'm-chest'), cue: 'Form a diamond under chest, lower smoothly, and press up locking out triceps.' },
  { name: 'Pike Shoulder Press', muscles: new Array('m-shoulders', 'm-traps', 'm-arms'), cue: 'Hike hips high into an inverted V, lower head toward floor, and press back up.' },
  { name: 'Incline Bench Push-Up', muscles: new Array('m-chest', 'm-shoulders'), cue: 'Place hands on an elevated bench, lower chest to edge, and drive back to lockout.' },
  { name: 'Decline Feet-Elevated Push-Up', muscles: new Array('m-chest', 'm-shoulders', 'm-arms'), cue: 'Elevate feet on a bench, lower upper chest toward floor, and press up explosively.' },
  { name: 'Bench Tricep Dips', muscles: new Array('m-arms', 'm-shoulders'), cue: 'Grip bench edge behind hips, lower elbows to 90 degrees, and press back up strongly.' },
  { name: 'Close-Grip Chest Press', muscles: new Array('m-chest', 'm-arms'), cue: 'Keep elbows tucked close to ribs and press straight up focusing on inner chest.' },
  { name: 'Lateral Shoulder Raise', muscles: new Array('m-shoulders'), cue: 'Keep slight elbow bend and raise arms out to sides until level with shoulders.' },
  { name: 'Front Deltoid Raise', muscles: new Array('m-shoulders'), cue: 'Raise arms straight forward to shoulder height with steady control.' },
  { name: 'Overhead Tricep Extension', muscles: new Array('m-arms'), cue: 'Keep elbows pointed forward near ears and extend forearms fully overhead.' },
  { name: 'Tempo Slow Push-Up', muscles: new Array('m-chest', 'm-shoulders', 'm-arms'), cue: 'Lower chest for a full 3-second count and drive explosively back to the top.' }
);

const PULL_ONLY_POOL = new Array(
  { name: 'Dumbbell Tripod Row', muscles: new Array('m-sides', 'm-traps', 'm-arms'), cue: 'Brace one hand firmly on a bench in a tripod stance, keep spine flat, and pull dumbbell into your hip pocket.' },
  { name: 'Bent-Over Back Row', muscles: new Array('m-sides', 'm-traps', 'm-arms'), cue: 'Hinge forward with flat spine and pull elbows back toward ribs squeezing shoulder blades.' },
  { name: 'Wide-Grip Rear Delt Row', muscles: new Array('m-shoulders', 'm-traps', 'm-sides'), cue: 'Pull elbows wide at shoulder height to target upper back and rear deltoids.' },
  { name: 'Underhand Supinated Row', muscles: new Array('m-sides', 'm-arms'), cue: 'Use an underhand grip and drive elbows past your torso to engage lats and biceps.' },
  { name: 'Standing Bicep Curl', muscles: new Array('m-arms'), cue: 'Pin elbows to sides and curl smoothly up, squeezing biceps hard at the top.' },
  { name: 'Hammer Neutral Curl', muscles: new Array('m-arms'), cue: 'Keep palms facing inward and curl up with control to target brachialis and forearms.' },
  { name: 'High Trap Upright Row', muscles: new Array('m-traps', 'm-shoulders'), cue: 'Lead with your elbows and pull straight up along torso to upper chest height.' },
  { name: 'Heavy Trap Shrug Hold', muscles: new Array('m-traps'), cue: 'Elevate shoulders straight toward ears, hold for a 2-second squeeze, and lower slowly.' },
  { name: 'Reverse Rear-Delt Fly', muscles: new Array('m-shoulders', 'm-traps'), cue: 'Hinge at hips with soft knees and sweep arms wide apart squeezing upper back.' },
  { name: 'Face Pull External Rotation', muscles: new Array('m-shoulders', 'm-traps'), cue: 'Pull toward forehead while driving thumbs backward to strengthen rear delts and traps.' },
  { name: 'Single-Arm Lat Row', muscles: new Array('m-sides', 'm-arms'), cue: 'Brace core and pull elbow tight along your side into your hip pocket.' },
  { name: 'Chest-Supported Seal Row', muscles: new Array('m-sides', 'm-traps'), cue: 'Keep torso supported and row elbows high squeezing mid-back muscles.' }
);

const LEGS_ONLY_POOL = new Array(
  { name: 'Deep Bodyweight Squat', muscles: new Array('m-quads', 'm-calves'), cue: 'Sit hips back and down until thighs are parallel, keep chest proud, and drive through heels.' },
  { name: 'Sumo Wide-Stance Squat', muscles: new Array('m-quads', 'm-calves'), cue: 'Take a wide stance with toes angled out, sink deep, and drive knees outward as you stand.' },
  { name: 'Alternating Forward Lunge', muscles: new Array('m-quads', 'm-calves'), cue: 'Step forward, lower back knee toward floor with upright torso, and push back to start.' },
  { name: 'Reverse Step-Back Lunge', muscles: new Array('m-quads', 'm-calves'), cue: 'Step backward into a deep 90-degree lunge and drive through your front heel to stand.' },
  { name: 'Bulgarian Split Squat', muscles: new Array('m-quads', 'm-calves'), cue: 'Rest rear foot on bench behind you, drop hips straight down, and press through front leg.' },
  { name: 'Romanian Hip-Hinge Deadlift', muscles: new Array('m-quads', 'm-sides'), cue: 'Keep knees softly bent, push hips straight back feeling hamstring stretch, and stand tall.' },
  { name: 'Narrow-Stance Quad Squat', muscles: new Array('m-quads'), cue: 'Keep feet hip-width apart and sit straight down to isolate the front quadriceps.' },
  { name: 'Pulse Squat Hold', muscles: new Array('m-quads', 'm-calves'), cue: 'Lower into bottom squat position, pulse smoothly for 2 seconds, and drive up.' },
  { name: 'Standing Calf Raise', muscles: new Array('m-calves'), cue: 'Press high onto the balls of your feet, pause at peak contraction, and lower heels slowly.' },
  { name: 'Single-Leg Balance Calf Raise', muscles: new Array('m-calves'), cue: 'Press onto the toes of one foot for maximum calf isolation with full range of motion.' },
  { name: 'Tempo 3-Second Squat', muscles: new Array('m-quads', 'm-calves'), cue: 'Lower into a deep squat for 3 full seconds and drive powerfully back to standing.' },
  { name: 'Side Lateral Lunge', muscles: new Array('m-quads', 'm-calves'), cue: 'Step wide to the side, sit back into hip keeping trailing leg straight, and push back.' }
);
