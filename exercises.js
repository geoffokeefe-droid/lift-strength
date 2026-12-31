// name|id|muscle|pattern|equipment(space separated, all needed)|level|type|mode|youtubeId|cue
// type: c=compound, i=isolation. mode: w=weight+reps, a=machine assistance (less is harder), b=bodyweight, s=seconds, m=metres
const EX_RAW = `
Barbell back squat|squat|quads|squat|barbell|2|c|w|-bJIpOq-LWk|Brace, knees track over toes, drive through mid-foot.
Dumbbell front squat|db-front-squat|quads|squat|dumbbell|1|c|w|6GakO2wJwX4|Elbows up, chest tall.
Goblet squat|goblet|quads|squat|dumbbell|1|c|w|zBV3ceGyAxw|Hold the weight at your chest and sit between your hips.
Bodyweight squat|bw-squat|quads|squat||1|c|b|ZLJBfYF_oO0|Feet a bit wider than hips, heels down.
Leg press|leg-press|quads|squat|machine|1|c|w|tRV9hBDT3us|Lower back stays on the pad.
Hack squat|hack-squat|quads|squat|machine|2|c|w|VY8ko6ecfso|Control the bottom, don't slam the knees straight.
Conventional deadlift|deadlift|hamstrings|hinge|barbell|2|c|w|1nvAUJVmFZY|Bar over mid-foot, push the floor away.
Sumo deadlift|sumo|glutes|hinge|barbell|2|c|w|JbY72Him34Q|Wide stance, knees out over toes.
Barbell Romanian deadlift|rdl|hamstrings|hinge|barbell|2|c|w|KTME4qWcvTM|Push hips back, bar close, flat back.
Dumbbell Romanian deadlift|db-rdl|hamstrings|hinge|dumbbell|1|c|w|hQgFixeXdZo|Stop at a strong hamstring stretch.
Barbell hip thrust|hip-thrust|glutes|hinge|barbell bench|1|c|w|aweBS7K71l8|Chin tucked, squeeze at the top.
Glute bridge|glute-bridge|glutes|hinge||1|c|b|tqp5XQPpTxY|Ribs down, drive through heels.
Kettlebell swing|kb-swing|glutes|hinge|kettlebell|2|c|w|bDCeXbMJVNs|A hip snap, not a squat.
45° back extension|back-ext|hamstrings|hinge|machine|1|i|b|a2UrKheEcIc|Pad just below the hips.
Bulgarian split squat|bss|quads|lunge|dumbbell bench|2|c|w|YFLHDXeekVc|Whole front foot planted.
Walking lunge|walk-lunge|quads|lunge|dumbbell|1|c|w|I34ysEkPK7w|Long steps, tall torso.
Reverse lunge|rev-lunge|glutes|lunge|dumbbell|1|c|w|Q2k3kYbtOcI|Step back softly, push off the front heel.
Dumbbell step-up|step-up|glutes|lunge|dumbbell bench|1|c|w|9ZknEYboBOQ|Don't kick off the back foot.
Leg extension|leg-ext|quads|quadiso|machine|1|i|w|xAUvXdHu1sI|Line knee up with the pivot.
Lying leg curl|lying-curl|hamstrings|hamiso|machine|1|i|w|SbSNUXPRkc8|Hips stay on the pad.
Seated leg curl|seated-curl|hamstrings|hamiso|machine|1|i|w|SjqyLjxSlCY|Lock the thigh pad down snugly.
Standing calf raise|calf|calves|calf|machine|1|i|w|4HQ8Am9IuME|Full stretch, pause at the top.
Dumbbell calf raise|db-calf|calves|calf|dumbbell|1|i|w|hPA98_r-6e4|Slow on the way down.
Barbell bench press|bench|chest|hpush|barbell bench|2|c|w|CjHIKDQ4RQo|Shoulder blades back, feet planted. Use a spotter or safeties.
Incline barbell press|incline-bb|chest|hpush|barbell bench|2|c|w|vwC7xt_yxOg|Lower to upper chest.
Dumbbell bench press|db-bench|chest|hpush|dumbbell bench|1|c|w|omGiL5h2R_I|Elbows about 45° from your body.
Incline dumbbell press|incline-db|chest|hpush|dumbbell bench|1|c|w|_NrQUYg7Nlc|Bench at 30–45°.
Machine chest press|machine-press|chest|hpush|machine|1|c|w|CIykDiF4sfg|Handles at mid-chest height.
Push-up|pushup|chest|hpush||1|c|b|zF0jbubK_jU|One straight line from head to heels.
Dips|dips|chest|hpush|dipbars|2|c|b|fwfZchB1mvA|Shoulders down; lean forward for chest.
Cable fly|cable-fly|chest|chestiso|cable|1|i|w|DjM_nYgRhjE|Soft elbows, hug the arc.
Low-to-high cable fly|low-fly|chest|chestiso|cable|1|i|w|eQ_NBB6OBH4|Finish at chin height.
Overhead press|ohp|shoulders|vpush|barbell|2|c|w|cGnhixvC8uA|Squeeze glutes, head through at the top.
Seated dumbbell press|db-press|shoulders|vpush|dumbbell bench|1|c|w|k7Xz1S7veU8|Wrists stacked over elbows.
Arnold press|arnold|shoulders|vpush|dumbbell bench|2|c|w|HBo3hhGD-cA|Rotate palms as you press.
Pike push-up|pike|shoulders|vpush||2|c|b|XckEEwa1BPI|Elbows back, head travels forward.
Dumbbell lateral raise|lateral|shoulders|sidedelt|dumbbell|1|i|w|XPPfnSEATJA|Raise to shoulder height, no swinging.
Dumbbell rear delt fly|rear-fly|shoulders|reardelt|dumbbell|1|i|w|-eUN58d8Vdo|Hinge forward, lead with elbows.
Cable face pull|face-pull|shoulders|reardelt|cable|1|i|w|4CXhdbWOdzQ|Pull to your face, spread the rope.
Pull-up|pullup|back|vpull|pullupbar|2|c|b|5tl1yCYXCCc|Start from a full hang, drive elbows down.
Chin-up|chinup|back|vpull|pullupbar|2|c|b|XW-37hIGMg8|Palms face you.
Lat pulldown|pulldown|back|vpull|cable|1|c|w|CAwf7n6Luuc|Bar to upper chest, no rocking.
Barbell row|bb-row|back|hpull|barbell|2|c|w|vT2GjY_Umpw|Torso still, pull to lower ribs.
One-arm dumbbell row|db-row|back|hpull|dumbbell bench|1|c|w|ZRSGpBUVcNw|Row to your hip.
Chest-supported dumbbell row|cs-row|back|hpull|dumbbell bench|1|c|w|Nx0TzjgsI-0|Chest stays on the bench.
Neutral-grip seated row|cable-row|back|hpull|cable|1|c|w|lJoozxC0Rns|Sit tall, squeeze shoulder blades.
Inverted row|inv-row|back|hpull|barbell|1|c|b|0AsxBmXeOIo|Set the bar in a rack at waist height.
Barbell curl|bb-curl|biceps|biceps|barbell|1|i|w|bqR19ZU9q9g|Upper arms stay still.
Hammer curl|hammer|biceps|biceps|dumbbell|1|i|w|CFBZ4jN1CMI|Palms face each other.
Incline dumbbell curl|incline-curl|biceps|biceps|dumbbell bench|1|i|w|R5UwHEuFoCs|Let arms hang behind you.
Cable pushdown|pushdown|triceps|triceps|cable|1|i|w|npoEt19F3Mk|Elbows pinned to your sides.
Rope pushdown|rope-push|triceps|triceps|cable|1|i|w|vPeQu_L-1n0|Spread the rope at the bottom.
EZ-bar skull crusher|skull|triceps|triceps|barbell bench|2|i|w|UCnIm8l8Bxc|Only the elbows move.
Overhead dumbbell extension|oh-ext|triceps|triceps|dumbbell|1|i|w|YM8iX9BJWjA|Keep elbows pointing up.
Close-grip bench press|cg-bench|triceps|triceps|barbell bench|2|c|w|A3xXf0uwjZY|Grip just inside shoulder width.
Plank|plank|core|core||1|i|s|mwlp75MS6Rg|Elbows under shoulders, brace hard.
Side plank|side-plank|core|core||1|i|s|44ND4bOB-T0|Hips high, do both sides.
Dead bug|dead-bug|core|core||1|i|b|BZYaCzbP09M|Lower back stays on the floor.
Hanging leg raise|leg-raise|core|core|pullupbar|2|i|b|Yrtvs-nEnk0|No swinging.
Cable crunch|cable-crunch|core|core|cable|1|i|w|kc0PRn372lo|Curl your ribs to your hips.
Pallof press|pallof|core|core|cable|1|i|w|HXrLaqNIkTs|Press straight out and resist the twist.
Farmer's carry|farmer|core|carry|dumbbell|1|c|m|8OtwXwrJizk|Tall posture, short steps.
Neutral-grip dumbbell press|db-neutral|chest|hpush|dumbbell bench|1|c|w|fZuQpjhaR_M|Palms face each other, wrists straight.
Incline push-up|incline-pushup|chest|hpush||1|c|b|yAbg3_pJKvw|Hands on a fixed bench or rail. Higher is easier.
Neutral-grip lat pulldown|pulldown-neutral|back|vpull|cable|1|c|w|IjoFCmLX7z0|Parallel handles, pull to upper chest.
Assisted pull-up|assisted-pullup|back|vpull|machine|1|c|a|KdmioYxFPtE|More assistance is easier. Progress means less help.
Bodyweight split squat|split-squat|quads|lunge||1|c|b|REflwhg0jNs|Front foot planted, hold support if needed.
Heel taps|heel-taps|core|core||1|i|b|Xxv-9mA3qLc|Trunk still as one heel taps the floor.
`;
const ELBOW_FREE = ['bw-squat','leg-press','hack-squat','hip-thrust','glute-bridge','leg-ext','lying-curl','seated-curl','calf','back-ext','dead-bug','heel-taps','split-squat'];
const ELBOW_HEAVY = ['deadlift','sumo','kb-swing','dips','pullup','chinup','bb-row','inv-row','bb-curl','hammer','incline-curl','pushdown','rope-push','skull','oh-ext','cg-bench','farmer','leg-raise','pike'];
const PER_SIDE = ['bss','walk-lunge','rev-lunge','step-up','split-squat','db-row','side-plank','dead-bug','heel-taps','pallof'];
const EXERCISES = EX_RAW.trim().split('\n').map(l => {
  const [name, id, muscle, pattern, eq, level, type, mode, video, cue] = l.split('|');
  const equip = eq ? eq.split(' ') : [];
  // elbow: 0 = no gripping or elbow load, 1 = gentle / neutral option, 2 = loads the elbow hard
  const elbow = ELBOW_FREE.includes(id) ? 0 : ELBOW_HEAVY.includes(id) ? 2 : 1;
  const unit = mode === 'a' ? 'help' : equip.includes('dumbbell') && !['goblet','oh-ext','db-front-squat'].includes(id) ? 'each'
    : equip.includes('machine') || equip.includes('cable') ? 'machine' : 'total';
  return { id, name, muscle, pattern, equip, level: +level, type, mode, video, cue, elbow, unit, side: PER_SIDE.includes(id) };
});
if (typeof module !== 'undefined') module.exports = { EXERCISES };
