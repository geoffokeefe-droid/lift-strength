// Workout generation and progression. Pure functions over (data, options).
const DAY = 864e5;
const SLOTS = {
  full:  ['squat','hpush','hpull','core','hinge','vpull','lunge','vpush','biceps'],
  fullB: ['hamiso','vpull','hpush','lunge','core','vpush','hpull','squat','triceps'],
  fullC: ['squat','hpush','vpull','hinge','core','hpull','lunge','sidedelt','calf'],
  elbow: ['squat','hamiso','hinge','core','lunge','calf','quadiso','core'],
  recovery: ['squat','hinge','core'],
  upper: ['hpush','hpull','vpush','vpull','sidedelt','triceps','biceps','reardelt','chestiso'],
  lower: ['squat','hinge','lunge','hamiso','quadiso','calf','core','core'],
  push:  ['hpush','vpush','hpush','sidedelt','triceps','chestiso','triceps','core'],
  pull:  ['vpull','hpull','hinge','reardelt','biceps','hpull','biceps','core'],
  legs:  ['squat','hinge','lunge','quadiso','hamiso','calf','core','carry'],
};
const FOCUS_NAMES = { full:'Full body', upper:'Upper body', lower:'Lower body', push:'Push', pull:'Pull', legs:'Legs', recovery:'Easy movement' };
const LOWER = ['quads','hamstrings','glutes','calves'];

function exById(data, id) { return [...EXERCISES, ...(data.custom || [])].find(e => e.id === id); }
function lastSessionWith(data, id) {
  for (let i = data.history.length - 1; i >= 0; i--) {
    const x = data.history[i].items.find(it => it.id === id && it.sets.some(s => s.done));
    if (x) return { item: x, date: data.history[i].date };
  }
  return null;
}
function muscleStats(data, now) {
  const last = {}, week = {};
  for (const w of data.history) for (const it of w.items) {
    const e = exById(data, it.id); const n = it.sets.filter(s => s.done).length;
    if (!e || !n) continue;
    last[e.muscle] = Math.max(last[e.muscle] || 0, w.date);
    if (now - w.date < 7 * DAY) week[e.muscle] = (week[e.muscle] || 0) + n;
  }
  return { last, week };
}
function rotationFor(days) { return days <= 3 ? ['full'] : days === 4 ? ['upper','lower'] : ['push','pull','legs']; }
const isStrength = w => w.focus !== 'recovery';
// Advice only: the lifter can always pick another focus.
function restAdvice(data, now) {
  const done = data.history.filter(isStrength), last = done.at(-1);
  if (last && now - last.date < 1.5 * DAY) return 'You lifted within the last 36 hours, so an easy session suits today.';
  if (done.filter(w => now - w.date < 7 * DAY).length >= data.profile.days) return `You've done your ${data.profile.days} sessions this week, so keep this one easy.`;
  return '';
}
function pickFocus(data, now) {
  const options = rotationFor(data.profile.days);
  if (options.length === 1) return options[0];
  const lastDone = f => { for (let i = data.history.length - 1; i >= 0; i--) if (data.history[i].focus === f) return data.history[i].date; return 0; };
  return options.slice().sort((a, b) => lastDone(a) - lastDone(b))[0];
}
function scheme(goal, isMain, ex) {
  if (ex.mode === 's') return { sets: 3, lo: 20, hi: 60, rest: 60 };
  if (ex.mode === 'm') return { sets: 3, lo: 20, hi: 40, rest: 75 };
  const t = {
    strength: [{ sets:4, lo:3, hi:6, rest:180 }, { sets:3, lo:6, hi:10, rest:90 }],
    muscle:   [{ sets:4, lo:6, hi:10, rest:150 }, { sets:3, lo:10, hi:15, rest:75 }],
    fitness:  [{ sets:3, lo:8, hi:12, rest:90 }, { sets:2, lo:12, hi:15, rest:60 }],
  }[goal];
  const s = { ...t[isMain ? 0 : 1] };
  if (ex.mode === 'a') { s.lo = 5; s.hi = 8; }
  if (ex.mode === 'b') { s.lo = Math.min(s.lo, 8); s.hi = Math.max(s.hi, 15); }
  return s;
}
function step(data, ex) {
  const lb = data.profile.unit === 'lb';
  if (ex.equip.includes('dumbbell') || ex.equip.includes('kettlebell')) return lb ? 5 : 2;
  if (LOWER.includes(ex.muscle) && ex.type === 'c') return lb ? 10 : 5;
  return lb ? 5 : 2.5;
}
const roundTo = (x, s) => Math.round(x / s) * s;
// Suggest weight and reps from what actually happened in the last two sessions of this exercise.
function sessionsWith(data, id) {
  const out = [];
  for (let i = data.history.length - 1; i >= 0 && out.length < 2; i--) {
    const x = data.history[i].items.find(it => it.id === id && (it.effort === 'pain' || it.sets.some(s => s.done)));
    if (x) out.push({ item: x, date: data.history[i].date });
  }
  return out;
}
const topWeight = item => Math.max(0, ...item.sets.filter(s => s.done).map(s => +s.weight || 0));
function prescribe(data, ex, sch, now) {
  const [prev, before] = sessionsWith(data, ex.id);
  const unit = data.profile.unit;
  if (!prev) return { weight: '', reps: sch.lo, note: ex.mode === 'w' || ex.mode === 'a' ? 'First time: after warm-up sets, choose a load that leaves 2–3 good reps in reserve.' : 'Start near the bottom of the range.' };
  if (prev.item.effort === 'pain') return { weight: '', reps: sch.lo, note: 'Discomfort last time. Swap or skip it, and see a physio if it persists. No increase.' };
  const done = prev.item.sets.filter(s => s.done);
  // For assistance, the hardest set is the one with the least help.
  const top = ex.mode === 'a' ? Math.min(...done.map(s => +s.weight || 0)) : topWeight(prev.item);
  const work = done.filter(s => (+s.weight || 0) === top);
  const min = Math.min(...work.map(s => +s.reps || 0));
  const inc = step(data, ex), effort = prev.item.effort;
  const gap = (now - prev.date) / DAY;
  if (ex.mode !== 'w' && ex.mode !== 'a') {
    const next = Math.min(sch.hi, min + (effort === 'hard' ? 0 : ex.mode === 's' ? 5 : 1));
    return { weight: '', reps: Math.max(1, next), note: `Last time: ${min}${ex.mode === 'b' ? ' reps' : ex.mode}.` };
  }
  if (!top) return { weight: '', reps: sch.lo, note: 'Enter a weight so progression can start.' };
  if (gap > 14) return { weight: '', reps: sch.lo, note: `${Math.round(gap)} days since last time (${top} ${unit}). Work back up with lighter warm-up sets.` };
  if (effort === 'hard') return { weight: top, reps: sch.lo, note: 'Last time was hard. Repeat or go lighter.' };
  const success = p => p && ['easy', 'ok'].includes(p.item.effort) && p.item.sets.filter(s => s.done).length >= 2
    && p.item.sets.filter(s => s.done).every(s => +s.reps >= sch.hi && +s.weight === top);
  const needed = data.profile.pace === 'quick' ? 1 : 2;
  if (success(prev) && (needed === 1 || success(before))) {
    if (ex.mode === 'a') return { weight: Math.max(0, top - inc), reps: sch.lo, note: 'Top of the range and comfortable: a little less help.' };
    // Never jump more than 10%; round down to a loadable amount.
    const delta = Math.max(inc / 4, Math.min(inc, Math.floor(top * 0.1 * 4) / 4));
    return { weight: +(top + delta).toFixed(2), reps: sch.lo, note: `Up ${+delta.toFixed(2)} ${unit} from ${top}. Round down to what's available.` };
  }
  const why = success(prev) ? 'One more comfortable top-range session, then it goes up.' : `Build to ${sch.hi} comfortable reps before adding load.`;
  return { weight: top, reps: Math.max(sch.lo, Math.min(sch.hi, min + 1)), note: why };
}
function available(data, ex) {
  const p = data.profile;
  if (!ex.equip.every(q => p.equip.includes(q)) || data.excluded.includes(ex.id)) return false;
  return ex.level <= p.level + (p.level === 1 ? 0 : 1);
}
// Elbow rules: flaring = elbow-free moves only; "keep in mind" = skip hard elbow loading unless favourited.
function elbowOk(data, ex, readiness, now) {
  const [prev] = sessionsWith(data, ex.id);
  if (prev && prev.item.effort === 'pain' && now - prev.date < 21 * DAY) return false;
  const level = ex.elbow ?? 1;
  if (readiness === 'elbow') return level === 0;
  return !(data.profile.elbow && level === 2 && !data.favourites.includes(ex.id));
}
function candidates(data, pattern, readiness, now) {
  return [...EXERCISES, ...(data.custom || [])].filter(e => e.pattern === pattern && available(data, e) && elbowOk(data, e, readiness, now));
}
function score(data, ex, isMain, stats, now, rand) {
  const prev = lastSessionWith(data, ex.id);
  let s = rand() * 2;
  if (data.favourites.includes(ex.id)) s += 3;
  if (ex.equip.length) s += 1.5;                       // prefer loadable over bodyweight
  if (ex.level === data.profile.level) s += 0.5;
  if (isMain) {                                        // keep main lifts steady so they can progress
    if (ex.type === 'c') s += 2;
    if (ex.equip.includes('barbell') && data.profile.level > 1) s += 1.5;
    if (prev && now - prev.date < 21 * DAY) s += 3;
  } else if (prev) s -= Math.max(0, 3 - (now - prev.date) / (4 * DAY)); // rotate accessories
  return s;
}
function buildItem(data, ex, isMain, readiness, now) {
  const sch = scheme(data.profile.goal, isMain, ex);
  // Ease in: two sets until three strength sessions are logged.
  if (data.history.filter(isStrength).length < 3 || readiness === 'recovery') sch.sets = 2;
  if (readiness === 'low') sch.sets = Math.max(2, sch.sets - 1);
  if (readiness === 'great' && isMain) sch.sets += 1;
  const rx = prescribe(data, ex, sch, now);
  if (readiness === 'low' && rx.weight) rx.weight = roundTo(rx.weight * 0.92, step(data, ex));
  return { id: ex.id, main: isMain, lo: sch.lo, hi: sch.hi, rest: sch.rest, note: rx.note, effort: '',
    sets: Array.from({ length: sch.sets }, () => ({ weight: rx.weight, reps: rx.reps, done: false })) };
}
function generate(data, opts, now = Date.now(), rand = Math.random) {
  const rest = opts.focus === 'auto' ? restAdvice(data, now) : '';
  let focus = opts.focus === 'auto' ? (rest ? 'recovery' : pickFocus(data, now)) : opts.focus;
  if (opts.readiness === 'elbow' && focus !== 'recovery') focus = 'legs';
  const readiness = focus === 'recovery' && opts.readiness !== 'elbow' ? 'recovery' : opts.readiness;
  // 10 minutes of the session is the bike warm-up.
  let count = Math.max(3, Math.min(8, Math.round((opts.minutes - 10) / 9)));
  if (focus === 'recovery') count = 3;
  const variant = ['full','fullB','fullC'][data.history.filter(isStrength).length % 3];
  const slots = opts.readiness === 'elbow' ? SLOTS.elbow : SLOTS[focus === 'full' ? variant : focus];
  if (opts.readiness === 'low') count = Math.max(3, count - 1);
  const stats = muscleStats(data, now), used = new Set(), items = [], skipped = [];
  for (const pattern of slots) {
    if (items.length >= count) break;
    let pool = candidates(data, pattern, opts.readiness, now).filter(e => !used.has(e.id));
    if (focus === 'recovery') pool = pool.filter(e => !e.equip.length);
    if (!pool.length) continue;
    const muscle = pool[0].muscle;
    // Recovery and weekly volume: drop extra isolation work for muscles that have had plenty.
    const isolation = pool.every(e => e.type === 'i') && muscle !== 'core';
    if (isolation && ((stats.week[muscle] || 0) >= 18 || (stats.last[muscle] && now - stats.last[muscle] < 1.5 * DAY))) {
      skipped.push(muscle); continue;
    }
    const isMain = items.length < 2 && focus !== 'recovery';
    const best = pool.map(e => [score(data, e, isMain, stats, now, rand), e]).sort((a, b) => b[0] - a[0])[0][1];
    used.add(best.id);
    items.push(buildItem(data, best, isMain, readiness, now));
  }
  const why = [`${FOCUS_NAMES[focus]} · ${items.length} exercises`];
  if (opts.readiness === 'elbow') why.push('no gripping or elbow loading today');
  if (rest) why.push(rest);
  else if (opts.focus === 'auto') why.push(rotationFor(data.profile.days).length > 1 ? 'picked because it has waited longest' : 'full body suits your training days');
  if (skipped.length) why.push(`rested: ${[...new Set(skipped)].join(', ')}`);
  if (opts.readiness === 'low') why.push('lighter and shorter today');
  return { focus, items, readiness, why: why.join(' · ') };
}
const e1rm = (w, r) => w * (1 + r / 30);
if (typeof module !== 'undefined') {
  Object.assign(globalThis, require('./exercises.js'));
  module.exports = { generate, restAdvice, prescribe, scheme, pickFocus, available, e1rm, EXERCISES: globalThis.EXERCISES };
}
// Convert a backup from the original Lift web app (history newest first, ISO dates).
const OLD_IDS = { bench:'bench', dbpress:'db-neutral', chestpress:'machine-press', pushup:'pushup', incline:'incline-pushup', row:'cable-row', supportedrow:'cs-row', pulldown:'pulldown-neutral', assist:'assisted-pullup', legpress:'leg-press', goblet:'goblet', squat:'bw-squat', rdl:'db-rdl', curl:'seated-curl', split:'split-squat', bridge:'glute-bridge', deadbug:'dead-bug', heel:'heel-taps' };
function fromOldBackup(d) {
  if (!d || d.version !== 1 || !d.profile || !Array.isArray(d.history) || !d.history.every(h => h && Array.isArray(h.items) && !isNaN(Date.parse(h.date)))) return null;
  const focus = k => ['A','B','C'].includes(k) ? 'full' : k === 'core' ? 'lower' : FOCUS_NAMES[k] ? k : 'full';
  const history = d.history.map(h => ({
    date: Date.parse(h.date), focus: focus(h.key), notes: String(h.notes || ''),
    items: h.items.filter(i => OLD_IDS[i.id] && Array.isArray(i.sets)).map(i => ({ id: OLD_IDS[i.id], effort: i.effort === 'good' ? 'ok' : i.effort || '',
      sets: i.sets.filter(s => s.done).map(s => ({ weight: Number(s.weight) || '', reps: Number(s.reps) || 0, done: true })) })).filter(i => i.sets.length || i.effort === 'pain'),
  })).filter(h => h.items.length).sort((a, b) => a.date - b.date);
  const p = d.profile;
  return { history, profile: { name: String(p.name || ''), age: Number(p.age) || '', bodyweight: Number(p.weight) || '', minutes: [30,45,60,75,90].includes(p.minutes) ? p.minutes : 45, days: p.target === 4 ? 4 : 3, elbow: !!p.elbow } };
}
if (typeof module !== 'undefined') module.exports.fromOldBackup = fromOldBackup;
