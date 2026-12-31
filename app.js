const KEY = 'liftStrength.v1';
const EQUIP = { barbell:'Barbell & rack', bench:'Bench', dumbbell:'Dumbbells', cable:'Cables', machine:'Machines', pullupbar:'Pull-up bar', dipbars:'Dip bars', kettlebell:'Kettlebell' };
const fresh = () => ({
  version: 2,
  profile: { name:'', age:'', goal:'muscle', level:2, days:3, minutes:45, unit:'kg', equip:Object.keys(EQUIP), bodyweight:'', elbow:false, pace:'careful' },
  history: [], current: null, favourites: [], excluded: [], videos: {}, custom: [], bodyLog: [],
});
let data = load();
let tab = 'today', opts = { focus:'auto', minutes:data.profile.minutes, readiness:'normal' }, filter = { muscle:'all', q:'', mine:true }, chartId = '';
let saveFailed = false;

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) {
      // Hosted at the same address as the old Lift page? Bring its log across (the old copy is left alone).
      const f = fresh();
      try {
        const old = fromOldBackup(JSON.parse(localStorage.getItem('lift-geoff-v1')));
        if (old) return { ...f, history: old.history, profile: { ...f.profile, ...old.profile } };
      } catch {}
      return f;
    }
    const d = JSON.parse(raw), f = fresh();
    return { ...f, ...d, profile: { ...f.profile, ...d.profile } };
  } catch (e) {
    // Keep the unreadable copy so nothing is silently lost.
    try { localStorage.setItem(KEY + '.broken', localStorage.getItem(KEY)); } catch {}
    return fresh();
  }
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(data)); saveFailed = false; }
  catch { if (!saveFailed) { saveFailed = true; flash('Could not save on this phone. Private browsing or full storage?'); } }
}
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const all = () => [...EXERCISES, ...data.custom];
const ex = id => exById(data, id) || { id, name: id, muscle:'core', mode:'w', equip:[], cue:'' };
const UNIT = e => `${data.profile.unit} ${e.unit || 'total'}`;
const EFFORT = { easy:'Easy · 4+ left', ok:'Comfortable · 2–3', hard:'Hard · 0–1', pain:'Discomfort' };
const date = t => new Date(t).toLocaleDateString('en-AU', { weekday:'short', day:'numeric', month:'short' });
const chip = (act, val, label, on) => `<button class="chip ${on ? 'on' : ''}" data-act="${act}" data-v="${esc(val)}">${esc(label)}</button>`;

function render() {
  document.querySelectorAll('nav button').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
  $('#title').textContent = { today: data.current ? FOCUS_NAMES[data.current.focus] : 'Today', library:'Exercises', progress:'Progress', profile:'Profile' }[tab];
  $('#view').innerHTML = { today, library, progress, profile }[tab]();
}

function today() {
  if (data.current) return workout();
  const n = data.history.length, rest = opts.focus === 'auto' && restAdvice(data, Date.now());
  const week = data.history.filter(h => h.focus !== 'recovery' && Date.now() - h.date < 7 * DAY).length;
  return `<div class="hero"><h2>Build strength.<br>Keep showing up.</h2><p>${data.profile.name ? esc(data.profile.name) + ', ' : ''}${week} of ${data.profile.days} sessions in the last 7 days.</p></div>
    <div class="card">
    <label class="field">Focus</label><div class="row">${['auto','full','upper','lower','push','pull','legs','recovery'].map(f => chip('focus', f, f === 'auto' ? 'Auto' : FOCUS_NAMES[f], opts.focus === f)).join('')}</div>
    <label class="field">Time, including 10 min bike</label><div class="row">${[30,45,60,75,90].map(m => chip('minutes', m, m + ' min', opts.minutes === m)).join('')}</div>
    <label class="field">How are you feeling?</label><div class="row">${[['normal','Ready'],['great','Great'],['low','Tired / sore'],['elbow','Elbow flaring']].map(([v,l]) => chip('ready', v, l, opts.readiness === v)).join('')}</div>
    ${rest ? `<p class="notice">${esc(rest)}</p>` : ''}
    <button class="primary" data-act="generate">Build my session</button></div>
    ${n ? `<p class="dim">Last session: ${FOCUS_NAMES[data.history[n-1].focus]}, ${date(data.history[n-1].date)}.</p>` : `<div class="card"><h3>Coming from your old Lift page?</h3><p class="dim">On the old page open Settings, tap Export backup, then choose that file here. Your sessions and profile come across.</p><input class="wide" type="file" id="import" accept="application/json,.json"></div>`}`;
}

function workout() {
  const w = data.current;
  return `<p class="dim">${esc(w.why)}</p>
    <div class="card warm"><div class="row spread"><div><h3>10-minute bike warm-up</h3><div class="dim">Easy pace. Then 2–3 lighter warm-up sets for your first lift.</div></div></div>
    <div class="row" style="margin-top:10px"><button class="chip" data-act="bikeTimer">Start timer</button>${chip('bike', '', w.bike ? '✓ Done' : 'Mark done', w.bike)}</div></div>` + w.items.map((it, i) => {
    const e = ex(it.id);
    const col = e.mode === 's' ? 'Seconds' : e.mode === 'm' ? 'Metres' : 'Reps';
    const load = e.mode === 'a' ? `Help (${data.profile.unit})` : e.mode === 'b' || e.mode === 's' ? `Added ${data.profile.unit}` : UNIT(e);
    return `<div class="card">
      <div class="row spread"><div><h3>${esc(e.name)}</h3><div class="dim">${it.sets.length} × ${it.lo}–${it.hi} ${col.toLowerCase()}${e.side ? ' per side' : ''} · rest ${it.rest}s</div></div>
      <div class="row spread"><button class="chip" data-act="demo" data-v="${e.id}">▶ Demo</button><button class="chip" data-act="swap" data-v="${i}" aria-label="Swap exercise">⇄</button></div></div>
      ${it.note ? `<p class="notice">${esc(it.note)}</p>` : ''}
      <div class="set head"><span>#</span><span>${load}</span><span>${col}</span><span>Log</span></div>
      ${it.sets.map((s, j) => `<div class="set"><span class="dim">${j+1}</span>
        <input inputmode="decimal" aria-label="${esc(e.name)} set ${j+1} weight" data-i="${i}" data-j="${j}" data-f="weight" value="${esc(s.weight)}">
        <input inputmode="numeric" aria-label="${esc(e.name)} set ${j+1} ${col}" data-i="${i}" data-j="${j}" data-f="reps" value="${esc(s.reps)}">
        <button class="${s.done ? 'on' : ''}" data-act="done" data-v="${i},${j}" aria-label="set ${j+1} done">✓</button></div>`).join('')}
      <div class="row" style="margin-top:10px">${chip('addset', i, '+ set', false)}${it.sets.length > 1 ? chip('delset', i, '− set', false) : ''}</div>
      <label class="field">How did it feel?</label><div class="row">${Object.entries(EFFORT).map(([f,l]) => chip('effort', `${i},${f}`, l, it.effort === f)).join('')}</div>
      ${it.effort === 'pain' ? '<p class="notice warn">Stop this movement. No increase will be suggested.</p>' : ''}
    </div>`;
  }).join('') + `<label class="field">Session notes</label><textarea class="wide" id="notes" placeholder="Machine settings, how the elbow felt…">${esc(w.notes || '')}</textarea>
    <p><button class="primary" data-act="finish">Finish and save</button></p>
    <p class="row"><button data-act="add">+ Add exercise</button><button data-act="discard">Discard workout</button></p>`;
}

function library() {
  const muscles = ['all','chest','back','shoulders','biceps','triceps','quads','hamstrings','glutes','calves','core'];
  return `<input class="wide" id="search" type="search" placeholder="Search exercises" value="${esc(filter.q)}">
    <div class="row" style="margin-top:8px">${muscles.map(m => chip('muscle', m, m, filter.muscle === m)).join('')}</div>
    <div class="row" style="margin-top:8px">${chip('mine', '', 'Only my equipment', filter.mine)}<button class="chip" data-act="new">+ Custom exercise</button></div>
    <div id="list">${list()}</div>`;
}
function list() {
  const q = filter.q.toLowerCase();
  const rows = all().filter(e => (filter.muscle === 'all' || e.muscle === filter.muscle) && e.name.toLowerCase().includes(q) && (!filter.mine || e.equip.every(x => data.profile.equip.includes(x))));
  return `<p class="dim">${rows.length} exercises</p>` + rows.map(e => `<div class="card row spread">
    <div><h3>${data.favourites.includes(e.id) ? '★ ' : ''}${esc(e.name)}</h3><div class="dim">${e.muscle}${e.elbow === 0 ? ' · elbow-friendly' : ''} · ${e.equip.map(x => EQUIP[x]).join(', ') || 'No equipment'}${data.excluded.includes(e.id) ? ' · excluded' : ''}</div></div>
    <button class="chip" data-act="demo" data-v="${e.id}">▶ Demo</button></div>`).join('');
}

function progress() {
  const h = data.history, u = data.profile.unit, now = Date.now();
  const pathway = `<div class="card"><h3>Your pull-up pathway</h3><p class="dim">Pulldowns → assisted pull-ups → less assistance → an unassisted rep when ready. Skip painful pulling while the elbow is irritated.</p></div>`;
  if (!h.length) return pathway + '<p class="dim">Finish a workout and your history, records and charts appear here.</p>';
  const stats = muscleStats(data, now);
  const lifted = [...new Set(h.flatMap(w => w.items.map(i => i.id)))].filter(id => ex(id).mode === 'w');
  if (!lifted.includes(chartId)) chartId = lifted[0] || '';
  const points = h.map(w => {
    const it = w.items.find(i => i.id === chartId); if (!it) return null;
    const best = Math.max(0, ...it.sets.filter(s => s.done).map(s => e1rm(+s.weight || 0, +s.reps || 0)));
    return best ? { x: w.date, y: best } : null;
  }).filter(Boolean);
  return pathway + `<div class="stats"><div><b>${h.length}</b>workouts</div><div><b>${h.filter(w => now - w.date < 7*DAY).length}</b>this week</div><div><b>${Object.values(stats.week).reduce((a,b) => a+b, 0)}</b>sets, 7 days</div></div>
    <h2>Sets per muscle, last 7 days</h2><div class="card">${Object.entries(stats.week).sort((a,b) => b[1]-a[1]).map(([m,n]) => `<div class="row spread"><span>${m}</span><b>${n}</b></div>`).join('') || '<span class="dim">Nothing this week yet.</span>'}</div>
    ${chartId ? `<h2>Estimated 1-rep max</h2><div class="card"><select class="wide" id="chart-pick">${lifted.map(id => `<option value="${id}" ${id === chartId ? 'selected' : ''}>${esc(ex(id).name)}</option>`).join('')}</select>${chart(points, u)}</div>` : ''}
    <h2>History</h2>${h.map((w, i) => [w, i]).reverse().map(([w, i]) => `<div class="card"><div class="row spread"><h3>${FOCUS_NAMES[w.focus]} · ${date(w.date)}</h3><button class="chip" data-act="delete" data-v="${i}">Delete</button></div>
      ${w.items.map(it => `<div class="dim">${esc(ex(it.id).name)}: ${it.sets.filter(s => s.done).map(s => (s.weight !== '' ? s.weight + '×' : '') + s.reps).join(', ') || 'skipped'}${it.effort ? ' · ' + EFFORT[it.effort] : ''}</div>`).join('')}
      ${w.notes ? `<p class="dim" style="white-space:pre-wrap">${esc(w.notes)}</p>` : ''}<p><button class="chip" data-act="repeat" data-v="${i}">Repeat this session</button></p></div>`).join('')}`;
}
function chart(p, u) {
  if (!p.length) return '<p class="dim">Log a weight to see the trend.</p>';
  const ys = p.map(a => a.y), min = Math.min(...ys), max = Math.max(...ys), span = max - min || 1;
  const xy = p.map((a, i) => [p.length === 1 ? 150 : 8 + i * 284 / (p.length - 1), 100 - (a.y - min) / span * 80]);
  return `<svg class="chart" viewBox="0 0 300 120" preserveAspectRatio="none" role="img" aria-label="Trend"><polyline fill="none" stroke="var(--accent)" stroke-width="2" points="${xy.map(a => a.join(',')).join(' ')}"/>${xy.map(a => `<circle cx="${a[0]}" cy="${a[1]}" r="3" fill="var(--accent)"/>`).join('')}</svg>
    <div class="row spread dim"><span>Best ${max.toFixed(1)} ${u}</span><span>Latest ${ys.at(-1).toFixed(1)} ${u}</span></div>`;
}

function profile() {
  const p = data.profile;
  const sel = (f, opts) => `<select class="wide" data-p="${f}">${opts.map(([v,l]) => `<option value="${v}" ${String(p[f]) === String(v) ? 'selected' : ''}>${l}</option>`).join('')}</select>`;
  const log = data.bodyLog.slice(-20).map(b => ({ x: b.date, y: +b.weight }));
  return `<div class="card">
    <label class="field">Name</label><input class="wide" data-p="name" value="${esc(p.name)}">
    <label class="field">Age</label><input class="wide" data-p="age" inputmode="numeric" value="${esc(p.age)}">
    <label class="field">Elbow care</label>${chip('elbow', '', p.elbow ? '✓ Keep tennis elbow in mind' : 'Keep tennis elbow in mind', p.elbow)}
    <label class="field">Usual session length</label>${sel('minutes', [30,45,60,75,90].map(m => [m, m + ' minutes']))}
    <label class="field">Adding weight</label>${sel('pace', [['careful','After two comfortable top-range sessions'],['quick','After one']])}
    <label class="field">Goal</label>${sel('goal', [['strength','Get stronger'],['muscle','Build muscle'],['fitness','General fitness']])}
    <label class="field">Experience</label>${sel('level', [[1,'Beginner'],[2,'Intermediate'],[3,'Advanced']])}
    <label class="field">Training days per week</label>${sel('days', [2,3,4,5,6].map(d => [d, d]))}
    <label class="field">Units (does not convert past entries)</label>${sel('unit', [['kg','Kilograms'],['lb','Pounds']])}
    <label class="field">Equipment you have</label><div class="row">${Object.entries(EQUIP).map(([k,l]) => chip('equip', k, l, p.equip.includes(k))).join('')}</div></div>
    <h2>Body weight</h2><div class="card"><div class="row spread"><input class="wide" id="bw" inputmode="decimal" placeholder="Today's weight (${p.unit})"><button data-act="bw">Log</button></div>${log.length ? chart(log, p.unit) : ''}</div>
    <h2>Backup</h2><div class="card"><p class="dim">Everything is stored only on this phone. Save a backup now and then, especially before changing phones or clearing browser data.</p>
    <button data-act="export">Save backup file</button> <label class="field">Restore a backup (this app or your old Lift page)</label><input class="wide" type="file" id="import" accept="application/json,.json"></div>`;
}

function videoId(s) {
  const m = String(s).trim().match(/(?:v=|youtu\.be\/|shorts\/|embed\/)([\w-]{11})/);
  return m ? m[1] : /^[\w-]{11}$/.test(s.trim()) ? s.trim() : '';
}
function sheet(html) { const d = $('#sheet'); d.innerHTML = html + '<p><button class="primary" data-act="close">Close</button></p>'; if (!d.open) d.showModal(); }
function flash(msg) { sheet(`<p>${esc(msg)}</p>`); }
function ask(msg, act, v = '') { sheet(`<p>${esc(msg)}</p><button data-act="${act}" data-v="${v}">Yes, do it</button>`); }

function demo(id) {
  const e = ex(id), v = data.videos[id] || e.video;
  const search = 'https://www.youtube.com/results?search_query=' + encodeURIComponent('how to ' + e.name);
  sheet(`<h2 style="margin-top:0">${esc(e.name)}</h2>
    ${v ? `<iframe class="video" src="https://www.youtube-nocookie.com/embed/${esc(v)}?playsinline=1&rel=0" title="${esc(e.name)} demonstration" allow="encrypted-media; picture-in-picture; fullscreen" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>
      <div class="dim">Videos need an internet connection. <a href="https://www.youtube.com/watch?v=${esc(v)}" target="_blank" rel="noopener">Open in YouTube</a></div>` : ''}
    <p>${esc(e.cue)}</p><p><a href="${search}" target="_blank" rel="noopener">Find other demonstrations</a></p>
    <div class="row"><input class="wide" id="vurl" placeholder="Paste a YouTube link to use instead"><button data-act="setvideo" data-v="${id}">Use this video</button>
    ${chip('fav', id, data.favourites.includes(id) ? '★ Favourite' : '☆ Favourite', data.favourites.includes(id))}
    ${chip('exclude', id, data.excluded.includes(id) ? 'Excluded from auto' : 'Never suggest this', data.excluded.includes(id))}</div>`);
}
function picker(title, rows, act) {
  sheet(`<h2 style="margin-top:0">${title}</h2>${rows.map(e => `<p><button class="wide" style="width:100%" data-act="${act}" data-v="${e.id}">${esc(e.name)}</button></p>`).join('') || '<p class="dim">Nothing else matches your equipment.</p>'}`);
}

let swapIndex = 0, restEnd = 0, tick, audio, timerLabel = 'Rest';
function startTimer(sec, label = 'Rest') {
  timerLabel = label; restEnd = Date.now() + sec * 1000; clearInterval(tick);
  try { audio ||= new AudioContext(); audio.resume(); } catch {}
  const run = () => {
    const left = Math.ceil((restEnd - Date.now()) / 1000);
    $('#timer').hidden = false;
    $('#timer-text').textContent = left > 0 ? `${timerLabel} ${Math.floor(left/60)}:${String(left%60).padStart(2,'0')}` : 'Go!';
    if (left <= 0) {
      clearInterval(tick); navigator.vibrate?.(300);
      try { const o = audio.createOscillator(); o.connect(audio.destination); o.start(); o.stop(audio.currentTime + .25); } catch {}
    }
  };
  tick = setInterval(run, 500); run();
}
const stopTimer = () => { clearInterval(tick); $('#timer').hidden = true; };

const actions = {
  focus: v => opts.focus = v, minutes: v => { opts.minutes = data.profile.minutes = +v; }, ready: v => opts.readiness = v,
  generate() {
    const w = generate(data, opts);
    if (!w.items.length) return flash('No exercises match. Check your equipment in Profile.');
    data.current = { ...w, date: Date.now() };
    navigator.storage?.persist?.();
  },
  done(v) {
    const [i, j] = v.split(',').map(Number), it = data.current.items[i], s = it.sets[j];
    s.done = !s.done; if (s.done) startTimer(it.rest); else stopTimer();
  },
  effort(v) { const [i, f] = v.split(','); data.current.items[i].effort = f; },
  addset(v) { const s = data.current.items[v].sets; s.push({ ...s.at(-1), done:false }); },
  swap(v) {
    swapIndex = +v; const it = data.current.items[swapIndex], e = ex(it.id), used = data.current.items.map(x => x.id);
    picker('Swap for', all().filter(x => (x.pattern === e.pattern || x.muscle === e.muscle) && !used.includes(x.id) && x.equip.every(q => data.profile.equip.includes(q)) && (data.current.readiness !== 'elbow' || x.elbow === 0)), 'swapto');
    return false;
  },
  swapto(id) { data.current.items[swapIndex] = buildItem(data, ex(id), data.current.items[swapIndex].main, data.current.readiness, Date.now()); $('#sheet').close(); },
  add() { const used = data.current.items.map(x => x.id); picker('Add exercise', all().filter(x => !used.includes(x.id) && x.equip.every(q => data.profile.equip.includes(q))), 'addit'); return false; },
  addit(id) { data.current.items.push(buildItem(data, ex(id), false, data.current.readiness, Date.now())); $('#sheet').close(); },
  finish() {
    const items = data.current.items.map(it => ({ ...it, sets: it.sets.filter(s => s.done) })).filter(it => it.sets.length || it.effort === 'pain');
    if (items.some(it => it.sets.length && !it.effort)) { flash('Say how each exercise you logged felt, then finish. It drives next time\'s weights.'); return false; }
    if (!items.length) { flash('Tick at least one set first, or discard the workout.'); return false; }
    data.history.push({ date: data.current.date, focus: data.current.focus, items, notes: data.current.notes || '' });
    data.current = null; stopTimer(); tab = 'progress'; scrollTo(0, 0);
  },
  discard() { ask('Discard this workout without saving it?', 'discard2'); return false; },
  discard2() { data.current = null; stopTimer(); $('#sheet').close(); },
  delset(v) { const s = data.current.items[v].sets; if (s.length > 1) s.pop(); },
  bike() { data.current.bike = !data.current.bike; },
  bikeTimer() { startTimer(600, 'Bike'); return false; },
  elbow() { data.profile.elbow = !data.profile.elbow; },
  repeat(v) {
    if (data.current) { flash('Finish or discard your current session first.'); return false; }
    const old = data.history[v], now = Date.now();
    data.current = { focus: old.focus, why: `Repeat of ${date(old.date)}`, readiness: 'normal', date: now, items: old.items.map(i => buildItem(data, ex(i.id), !!i.main, 'normal', now)) };
    tab = 'today'; scrollTo(0, 0);
  },
  delete(v) { ask('Delete this workout from your history?', 'delete2', v); return false; },
  delete2(v) { data.history.splice(+v, 1); $('#sheet').close(); },
  demo(v) { demo(v); return false; },
  fav(v) { toggle(data.favourites, v); demo(v); },
  exclude(v) { toggle(data.excluded, v); demo(v); },
  setvideo(v) {
    const id = videoId($('#vurl').value);
    if (!id) return false;
    data.videos[v] = id; demo(v);
  },
  muscle: v => filter.muscle = v, mine: () => filter.mine = !filter.mine,
  new() {
    sheet(`<h2 style="margin-top:0">Custom exercise</h2><input class="wide" id="cname" placeholder="Name">
      <label class="field">Muscle</label><select class="wide" id="cpattern">${[['hpush','Chest'],['hpull','Back'],['vpush','Shoulders'],['biceps','Biceps'],['triceps','Triceps'],['squat','Quads'],['hinge','Hamstrings / glutes'],['calf','Calves'],['core','Core']].map(([v,l]) => `<option value="${v}">${l}</option>`).join('')}</select>
      <label class="field">YouTube link (optional)</label><input class="wide" id="cvideo"><p><button data-act="savecustom">Add exercise</button></p>`);
    return false;
  },
  savecustom() {
    const name = $('#cname').value.trim(); if (!name) return false;
    const pattern = $('#cpattern').value;
    const muscle = { hpush:'chest', hpull:'back', vpush:'shoulders', biceps:'biceps', triceps:'triceps', squat:'quads', hinge:'hamstrings', calf:'calves', core:'core' }[pattern];
    data.custom.push({ id:'c-' + Date.now(), name, muscle, pattern, equip:[], level:1, type:'i', mode:'w', video: videoId($('#cvideo').value), cue:'' });
    $('#sheet').close();
  },
  equip: v => toggle(data.profile.equip, v),
  bw() { const v = parseFloat($('#bw').value); if (!(v > 0)) return false; data.bodyLog.push({ date: Date.now(), weight: v }); data.profile.bodyweight = v; },
  export() {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(data)], { type:'application/json' }));
    a.download = 'lift-strength-backup.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    return false;
  },
  restore() { data = pending; opts.minutes = data.profile.minutes; $('#sheet').close(); },
  close() { $('#sheet').close(); return false; },
  'timer-add'() { startTimer(Math.max(0, (restEnd - Date.now()) / 1000) + 30, timerLabel); return false; },
  'timer-stop'() { stopTimer(); return false; },
};
function toggle(arr, v) { const i = arr.indexOf(v); i < 0 ? arr.push(v) : arr.splice(i, 1); }

let pending;
document.addEventListener('click', ev => {
  const b = ev.target.closest('button'); if (!b) return;
  if (b.dataset.tab) { tab = b.dataset.tab; render(); scrollTo(0, 0); return; }
  const f = actions[b.dataset.act];
  if (f && f(b.dataset.v) !== false) { save(); render(); }
});
document.addEventListener('input', ev => {
  const t = ev.target;
  if (t.dataset.f) {
    const sets = data.current.items[t.dataset.i].sets, j = +t.dataset.j, f = t.dataset.f, old = sets[j][f];
    sets[j][f] = t.value;
    // Carry the change down to later unticked sets that still matched.
    sets.forEach((s, k) => { if (k > j && !s.done && s[f] == old) { s[f] = t.value; const el = document.querySelector(`[data-i="${t.dataset.i}"][data-j="${k}"][data-f="${f}"]`); if (el) el.value = t.value; } });
    save();
  } else if (t.id === 'notes') { data.current.notes = t.value; save(); }
  else if (t.id === 'search') { filter.q = t.value; $('#list').innerHTML = list(); }
});
document.addEventListener('change', async ev => {
  const t = ev.target;
  if (t.dataset.p) {
    const k = t.dataset.p; data.profile[k] = ['level','days','minutes'].includes(k) ? +t.value : t.value; if (k === 'minutes') opts.minutes = +t.value; save(); render();
  } else if (t.id === 'chart-pick') { chartId = t.value; render(); }
  else if (t.id === 'import' && t.files[0]) {
    try {
      const d = JSON.parse(await t.files[0].text());
      const f = fresh(), old = fromOldBackup(d);
      if (old) {
        // Old-page backups are merged, so nothing logged here is lost.
        const seen = new Set(data.history.map(h => h.date));
        pending = { ...data, profile: { ...data.profile, ...old.profile }, history: [...data.history, ...old.history.filter(h => !seen.has(h.date))].sort((a, b) => a.date - b.date) };
        ask(`Bring in ${old.history.length} saved sessions and your profile from the old page?`, 'restore');
      } else {
        if (d.version !== 2 || !Array.isArray(d.history) || !d.profile) throw 0;
        pending = { ...f, ...d, profile: { ...f.profile, ...d.profile } };
        ask(`Replace what is on this phone with the backup (${d.history.length} workouts)?`, 'restore');
      }
    } catch { flash('That file is not a Lift Strength backup.'); }
  }
});
$('#sheet').addEventListener('close', () => { $('#sheet').innerHTML = ''; render(); }); // stops video playback
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
render();
