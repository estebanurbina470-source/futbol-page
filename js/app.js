/* Fantasy stats chat prototype. Sections: numbers, drawing, chat, team, live, start. */
{
const $ = s => document.querySelector(s);
const esc = v => String(v).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const sum = a => a.reduce((t, v) => t + v, 0);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const store = { get: k => { try { return JSON.parse(localStorage.getItem(k)) } catch { return null } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch {} } };
const last = p => p.name.split(' ').pop();

/* ---------- Numbers ---------- */
// Below SIT the call is sit, from START up it is start. 50 is midfield.
const SIT = 40, START = 60;
const nth = n => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
const yards = n => `${n} yard${n === 1 ? '' : 's'}`;

const avg = a => sum(a) / a.length;

function readStat(p, d) {
  const raw = p[d.id === 'eff' ? 'eff' : d.id];
  let v = raw;
  if (d.chart === 'ticks') v = 100 * raw[0] / raw[1];
  if (d.chart === 'shares') v = 100 * raw[0] / (raw[0] + sum(raw.slice(1).map(x => x[1])));
  if (d.chart === 'zone') v = raw.length;
  if (d.chart === 'cols') v = avg(raw);
  // The rest of the group: the file holds everyone, so take this one out.
  const pool = [...POOLS[p.pos][d.id]], me = pool.reduce((b, x, i) => Math.abs(x - v) < Math.abs(pool[b] - v) ? i : b, 0);
  pool.splice(me, 1);
  const n = pool.length + 1, rank = 1 + pool.filter(x => x > v + .006).length;
  const pct = 1 - (rank - 1) / (n - 1);
  return { d, raw, v, n, span: d.span?.replace('last 6', 'last ' + p.form.length), pool, rank, pct, yds: Math.round(d.weight * (2 * pct - 1)), tier: pct >= .66 ? 0 : pct >= .34 ? 1 : 2, text: v.toFixed(d.dp || 0) + d.unit };
}

const POOL = { WR: 'receivers', RB: 'running backs', TE: 'tight ends', QB: 'quarterbacks' };
for (const [id, p] of Object.entries(PLAYERS)) {
  p.id = id;
  p.stats = STATS[p.pos].map(d => readStat(p, d));
  p.path = [50];
  for (const s of p.stats) p.path.push(clamp(p.path.at(-1) + s.yds, 4, 96));
  p.end = p.path.at(-1);
  const f = p.form, m = avg(f), dev = Math.sqrt(avg(f.map(x => (x - m) ** 2)));
  // Expected points: recent average, nudged up to 15% either way by the matchup.
  p.proj = m * (1 + .15 * (2 * p.stats[4].pct - 1));
  p.low = Math.max(0, p.proj - 1.1 * dev); p.high = p.proj + 1.3 * dev;
}
const call = y => y >= START ? 'Start' : y < SIT ? 'Sit' : 'Toss-up';
const where = y => y === 50 ? 'At midfield' : `${yards(Math.abs(y - 50))} ${y > 50 ? 'past' : 'short of'} midfield`;
const gain = n => n ? `${n > 0 ? 'Gains' : 'Loses'} ${yards(Math.abs(n))}` : 'No gain';
const signed = n => n > 0 ? '+' + n : n < 0 ? '−' + -n : '0';
const gameOf = p => GAMES[p.game];
const foe = p => { const g = gameOf(p); return g.away === p.team ? g.home : g.away };
const fixture = p => `${gameOf(p).away === p.team ? 'at' : 'vs'} ${TEAMS[foe(p)][0]}`;
const when = p => gameOf(p).live ? 'Playing now' : gameOf(p).time;
const rankText = s => s.d.pool === 'defenses' ? `${nth(s.rank)} easiest of ${s.n} defenses` : `${nth(s.rank)} of ${s.n} ${POOL[Object.keys(STATS).find(k => STATS[k].includes(s.d))]}`;

/* ---------- Drawing ---------- */
const BALL = BALL_ART;
const ballSvg = '<svg viewBox="0 0 28 20" aria-hidden="true">' + BALL + '</svg>';
const jersey = (p, size = 44) => { const [c, t] = KIT[p.pos];
  return `<svg class="jersey" width="${size}" height="${size}" viewBox="0 0 64 64" aria-hidden="true"><path d="M20 6 4 15l5 17 8-3v29q15 4 30 0V29l8 3 5-17L44 6q-12 9-24 0Z" fill="${c}"/><path d="M47 29v29q-6 2-12 2V11q5-1 9-5l16 9-5 17Z" fill="#000" opacity=".16"/><path d="M20 6q12 9 24 0l3 2q-15 12-30 0Z" fill="${t}"/><text x="32" y="47" text-anchor="middle" font-size="27" style="font-family:var(--head);font-weight:800" fill="#fff" stroke="#0006" stroke-width="2.500" paint-order="stroke">${p.num}</text></svg>` };

const st = { pid: 'jeanty', log: [], step: {}, lineup: { ...LINEUP } };
const player = () => PLAYERS[st.pid];
const seen = pid => st.step[pid] || 0;
let ballAt = 50, anim = 0;

function drawField() {
  const el = $('#field'), W = el.clientWidth, H = el.clientHeight; if (!W) return;
  const p = player(), n = seen(p.id), top = 27, bot = H + 2;
  // yard: 0 to 100, with 10-yard end zones outside. depth: 0 near, 1 far.
  const X = (yard, depth) => W / 2 + (yard - 50) / 120 * W * (1.06 - .2 * depth);
  const Y = depth => bot - (bot - top) * depth;
  const quad = (a, b, fill) => `<path d="M${X(a, 0)} ${bot}L${X(a, 1)} ${top}H${X(b, 1)}L${X(b, 0)} ${bot}Z" fill="${fill}"/>`;
  const line = (y, c, w) => `<path d="M${X(y, 0)} ${bot}L${X(y, 1)} ${top}" stroke="${c}" stroke-width="${w}"/>`;
  let s = `<defs><linearGradient id="lit" x2="0" y2="1"><stop stop-color="#fff" stop-opacity=".13"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>`;
  s += `<path d="M0 ${top - 9}H${W}V${bot}H0Z" fill="#0a2e1d"/><path d="M0 ${top - 9}H${W}v5H0Z" fill="#1d5438"/>`;
  for (let y = 0; y < 100; y += 10) s += quad(y, y + 10, y / 10 % 2 ? '#14573a' : '#104a31');
  s += quad(-10, 0, '#a8401b') + quad(100, 110, '#e9b913');
  for (let y = 0; y <= 100; y += 5) s += line(y, '#fff', y % 50 ? y % 10 ? .5 : 1.2 : 2.5);
  if (W > 500) for (let y = 1; y < 100; y++) if (y % 5) for (const d of [.36, .66]) s += `<path d="M${X(y, d)} ${Y(d)}L${X(y, d + .05)} ${Y(d + .05)}" stroke="#fff" opacity=".55"/>`;
  for (let y = 10; y < 100; y += W > 500 ? 10 : 20) s += `<text x="${X(y, .1)}" y="${Y(.08)}" text-anchor="middle" fill="#fff" opacity=".8" font-size="${W > 500 ? 26 : 16}" style="font-family:var(--head);font-weight:800">${y > 50 ? 100 - y : y}</text>`;
  s += quad(-10, 110, 'url(#lit)') + line(START, '#ffd12b', 4);
  const fs = clamp(W / 32, 15, 36), zone = (y, t, a, c) => `<text transform="translate(${X(y, .47)} ${Y(.47)}) rotate(${a})" text-anchor="middle" dominant-baseline="central" font-size="${fs}" fill="${c}" style="font-family:var(--head);font-weight:800">${t}</text>`;
  s += zone(-5, 'SIT', -90, '#fff') + zone(105, 'START', 90, '#2b2200');
  const base = Y(.5);
  for (let i = 1; i <= n; i++) {
    const a = p.path[i - 1], b = p.path[i], x1 = X(a, .5), x2 = X(b, .5), h = clamp(Math.abs(x2 - x1) * .7, 12, H * .3), up = b >= a ? -1 : 1, now = i === n;
    s += `<path ${now ? 'id="arc" pathLength="1"' : ''} d="M${x1} ${base}Q${(x1 + x2) / 2} ${base + up * h * (up > 0 ? .8 : 1.5)} ${x2} ${base}" fill="none" stroke="${up < 0 ? '#fff' : '#ff9d6b'}" stroke-width="${now ? 4 : 2.5}" stroke-linecap="round" opacity="${now ? 1 : .65}"/><circle cx="${x1}" cy="${base}" r="4" fill="#fff"/>`;
  }
  s += `<path id="trail" fill="none" stroke-width="7" stroke-linecap="round" opacity=".55"/><g id="man"></g><text x="${X(START, 1)}" y="13" text-anchor="middle" font-size="14" font-weight="700" fill="#ffd12b" stroke="#06170f" stroke-width="4" paint-order="stroke">Start line</text>`;
  el.setAttribute('viewBox', `0 0 ${W} ${H}`); el.innerHTML = s;
  el.setAttribute('aria-label', `${p.name} on a football field, ${where(p.path[n]).toLowerCase()}. Past the yellow line, 10 yards beyond midfield, means start.`);
  const man = $('#man'), arc = $('#arc'), k = clamp(W / 1150, .62, 1.06), goal = p.path[n], done = n === 6;
  const put = (yard, pose, o = {}) => man.innerHTML = `<g transform="translate(${X(yard, .5)} ${base + 5}) scale(${k})"><ellipse rx="24" ry="5" fill="#000" opacity=".4"/>${figure(p.pos, p.num, pose, { ball: true, ...o })}</g>`;
  const rest = () => { const c = call(p.end); put(goal, done ? { Start: 'cheer', Sit: 'wait', 'Toss-up': 'wait' }[c] : 'ready', { ball: !done, air: 0 }); ballAt = goal; $('#trail').removeAttribute('d'); arc?.removeAttribute('stroke-dasharray') };
  cancelAnimationFrame(anim);
  if (!arc || ballAt === goal || calm || document.hidden) return rest();
  const from = ballAt, t0 = performance.now(), time = 700 + Math.abs(goal - from) * 45, strides = 1 + Math.abs(goal - from) / 6;
  arc.setAttribute('stroke-dasharray', '1 1');
  $('#trail').setAttribute('stroke', goal > from ? '#fff' : '#ff9d6b');
  const tick = t => {
    const u = clamp((t - t0) / time, 0, 1), e = u < .5 ? 2 * u * u : 1 - 2 * (1 - u) ** 2, y = from + (goal - from) * e;
    arc.setAttribute('stroke-dashoffset', 1 - e);
    $('#trail').setAttribute('d', `M${X(from + (y - from) * .35, .5)} ${base + 3}H${X(y, .5)}`);
    put(y, stride(goal > from ? e * strides : -e * strides, true));
    if (u < 1) anim = requestAnimationFrame(tick); else { rest(); if (done && call(p.end) === 'Start') confetti($('#stage'), X(goal, .5) / W * 100) }
  };
  tick(t0);
}
const confetti = (box, x = 50) => { if (calm) return;
  const c = ['#ffd12b', '#ffffff', '#ff9d6b', '#5fd0a0', '#8fb8ff'];
  for (let i = 0; i < 60; i++) { const d = document.createElement('i'); d.className = 'bit'; d.style.cssText = `left:${x}%;background:${c[i % 5]}`; box.append(d);
    const a = (Math.random() - .5) * 2.6, v = 70 + Math.random() * 190; 
    d.animate([{ transform: 'translate(0,0) rotate(0)', opacity: 1 }, { transform: `translate(${Math.sin(a) * v}px,${-Math.cos(a) * v}px) rotate(${v * 3}deg)`, opacity: 1, offset: .35, easing: 'ease-in' }, { transform: `translate(${Math.sin(a) * v * 1.5}px,${90 + v * .3}px) rotate(${v * 7}deg)`, opacity: 0 }], { duration: 1500 + Math.random() * 900, easing: 'ease-out' }).onfinish = () => d.remove() } };
function drawBowl() { const b = $('#bowl'), w = b.clientWidth, h = b.clientHeight; if (w && b.dataset.s !== w + 'x' + h) { b.dataset.s = w + 'x' + h; b.innerHTML = stadium(w, h, 'st', w > 600 ? [.475, .72] : [.63]) } }

function drawStage() {
  const p = player(), n = seen(p.id), y = p.path[n], done = n === p.stats.length;
  $('#who').innerHTML = `${jersey(p, 78)}<div><h1>${p.name}</h1><p><span class="long">${{ WR: 'Receiver', RB: 'Running back', TE: 'Tight end', QB: 'Quarterback' }[p.pos]}, ${TEAMS[p.team][0]} </span>${fixture(p)}. ${when(p).replaceAll(' ', '\u00a0')}. <button class="swapp" data-do="pick">Change player</button></p></div>
    <div class="call"><div class="num">${done ? call(y) : n ? y >= START ? 'Leaning start' : y < SIT ? 'Leaning sit' : 'Too early' : 'Kickoff'}</div><p>${where(y)}</p></div>`;
  $('#steps').innerHTML = p.stats.map((s, i) => `<button data-do="step" data-i="${i}" class="${i === n - 1 ? 'now' : ''}" ${i === n - 1 ? 'aria-current="step"' : ''}><b>${i < n ? signed(s.yds) : '–'}</b>${s.d.name}</button>`).join('');
  const now = $('#steps .now'); if (now) $('#steps').scrollLeft = now.offsetLeft - 90;
  drawField(); drawBowl();
}

/* One picture per kind of stat. */
function picture(p, s) {
  const { d, raw, v } = s;
  if (d.chart === 'ticks') return `<div class="tick" role="img" aria-label="On the field for ${s.text} of plays">${Array.from({ length: 100 }, (_, i) => `<i style="--i:${i}" class="${i < Math.round(v) ? 'on' : ''}"></i>`).join('')}</div><p class="cap">Each mark is 1 of every 100 plays. He was on for ${raw[0]} of ${raw[1]}, ${s.span}.</p>`;
  if (d.chart === 'shares') { const rows = [[last(p), raw[0]], ...raw.slice(1)], big = Math.max(...rows.map(r => r[1]));
    return `<div class="bars">${rows.map(([a, c], i) => `<div class="${i ? '' : 'hit'}"><span>${a}</span><i style="width:${100 * c / big}%"></i><span>${c}</span></div>`).join('')}</div><p class="cap">Team ${d.count}, ${s.span}.</p>` }
  if (d.chart === 'strip') { const all = [...s.pool, v], lo = Math.min(...all), hi = Math.max(...all), m = avg(all), x = q => 3 + 94 * (q - lo) / (hi - lo), bins = {};
    const dots = s.pool.map(q => { const b = Math.round(x(q) / 2.7), k = bins[b] = (bins[b] || 0) + 1; return `<circle cx="${b * 2.7}%" cy="${112 - k * 10}" r="4" fill="var(--rest)"/>` }).join('');
    return `<svg height="150" role="img" aria-label="${last(p)} at ${s.text}, group average ${m.toFixed(d.dp)}">${dots}<path d="M0 113H2000" stroke="var(--line)" style="clip-path:inset(0)"/>
      <line x1="${x(m)}%" x2="${x(m)}%" y1="22" y2="118" stroke="var(--dim)" stroke-width="1.5" stroke-dasharray="6 4"/><text x="${x(m)}%" y="135" text-anchor="middle" font-size="14" fill="var(--dim)">Average ${m.toFixed(d.dp)}</text>
      <line x1="${x(v)}%" x2="${x(v)}%" y1="24" y2="113" stroke="var(--mark)" stroke-width="2"/><circle cx="${x(v)}%" cy="102" r="7" fill="var(--mark)" stroke="var(--bg)" stroke-width="2"/><text x="${x(v)}%" y="14" text-anchor="${x(v) > 75 ? 'end' : x(v) < 25 ? 'start' : 'middle'}" font-size="15" font-weight="700" fill="var(--ink)">${last(p)} ${s.text}</text></svg><p class="cap">Each dot is one of ${s.n} ${POOL[p.pos]}, ${s.span}. Further right is better.</p>` }
  if (d.chart === 'zone') { const tot = raw.length, hit = raw.filter(r => r[2]).length, deep = d.near || 20;
    let t = ''; for (let y = 0; y <= deep; y += 5) t += `<line x1="${15 + 82 * y / deep}%" x2="${15 + 82 * y / deep}%" y1="0" y2="132" stroke="#fff" stroke-width="${y ? 1 : 3}" opacity="${y ? .5 : 1}"/><text x="${15 + 82 * y / deep}%" y="150" text-anchor="middle" font-size="14" fill="var(--dim)">${y || 'Goal'}</text>`;
    // The offense moves left here, so its left side is at the bottom. Within a side, dots are only spread apart.
    const used = {}; for (const [y, sd, ok] of [...raw].sort((a, b) => a[2] - b[2])) { const k = sd + '-' + Math.round(y / 2), c = used[k] = (used[k] || 0) + 1, cy = [109, 65, 21][sd] + [0, 13, -13, 6, -7][(c - 1) % 5]; t += `<circle cx="${15 + 82 * y / deep}%" cy="${cy}" r="6" fill="${ok ? '#ffd12b' : '#11492f'}" stroke="${ok ? '#0d3b26' : '#fff'}" stroke-width="2"/>` }
    return `<svg height="154" role="img" aria-label="${tot} ${d.count}, ${hit} ${d.hit}"><rect width="100%" height="132" fill="#11492f"/><rect width="15%" height="132" fill="${TEAMS[p.team][1]}"/>${t}</svg><p class="cap">${tot} ${d.count} inside the ${deep}, ${s.span}, placed by yard line and side of the field. Filled ones ${{ caught: 'were caught', scored: 'scored', touchdowns: 'were touchdowns' }[d.hit]} (${hit}).</p>` }
  // Columns: one game each, against the group average.
  const m = avg(s.pool), max = Math.max(...raw, m) * 1.12, h = q => 118 * q / max, best = raw.indexOf(Math.max(...raw));
  return `<svg height="150" role="img" aria-label="Game by game: ${raw.join(', ')}. Group average ${m.toFixed(1)}">${raw.map((q, i) => { const c = (i + .5) * 13.2, yy = 124 - h(q);
    return `<g><title>${raw.length - i === 1 ? 'Last game' : raw.length - i + ' games ago'}: ${q.toFixed(1)}</title><rect x="${c - 3.6}%" y="0" width="7.2%" height="124" fill="transparent"/><svg x="${c - 3.6}%" y="${yy}" width="7.2%" height="${h(q)}"><rect width="100%" height="300" rx="4" fill="var(--mark)"/></svg>${i === best || i === raw.length - 1 ? `<text x="${c}%" y="${yy - 6}" text-anchor="middle" font-size="14" font-weight="700" fill="var(--ink)">${q.toFixed(1)}</text>` : ''}</g>` }).join('')}
    <line x1="0" x2="80%" y1="${124 - h(m)}" y2="${124 - h(m)}" stroke="var(--dim)" stroke-width="1.5" stroke-dasharray="6 4"/><text x="81.500%" y="${124 - h(m) - 3}" font-size="14" fill="var(--dim)">Average</text><text x="81.500%" y="${124 - h(m) + 13}" font-size="14" fill="var(--dim)">${m.toFixed(1)}</text>
    <line x1="0" x2="80%" y1="124" y2="124" stroke="var(--line)"/><text x="1.500%" y="144" font-size="14" fill="var(--dim)">${raw.length} games ago</text><text x="78%" y="144" text-anchor="end" font-size="14" fill="var(--dim)">Last game</text></svg>${d.id === 'matchup' ? `<p class="cap">What ${TEAMS[foe(p)][0]} gave up to all ${POOL[p.pos]} in each of its last 6 games.</p>` : ''}`;
}

/* ---------- Chat ---------- */
const good = s => s.pct >= .85 ? 'Excellent' : s.tier === 0 ? 'Good' : s.tier === 1 ? 'About average' : 'Below average';
const locked = p => !!gameOf(p).live;
const slotOf = pid => SLOTS.find(s => st.lineup[s.id] === pid);
// The bench player and starter who could trade places with this one before kickoff.
function rivalFor(p) {
  const s = slotOf(p.id);
  const ok = Object.values(PLAYERS).filter(q => q !== p && q.pos === p.pos && !!slotOf(q.id) !== !!s && !locked(q));
  return locked(p) ? null : ok[0] || null;
}
const statCard = (p, i) => { const s = p.stats[i];
  return `<article class="stat" data-card="${p.id}-${i}"><header><h2>${s.d.name}</h2><span class="num">${s.text}</span><span class="yds ${s.yds < 0 ? 'neg' : ''}">${gain(s.yds)}</span></header>
    <dl><div><dt>What it is</dt><dd>${s.d.what}</dd></div><div><dt>Is it good?</dt><dd>${good(s)}. ${last(p)}${s.d.pool === 'defenses' ? '’s opponent is the' : ' ranks'} ${rankText(s)}.</dd></div><div><dt>For your lineup</dt><dd>${s.d.means[s.tier]}</dd></div></dl>
    <div class="pic">${picture(p, s)}</div></article>` };

function verdict(p) {
  const by = [...p.stats].sort((a, b) => b.yds - a.yds), up = by[0], dn = by.at(-1), c = call(p.end), r = rivalFor(p), s = slotOf(p.id), at = v => 100 * (v - p.low) / (p.high - p.low);
  const lead = { Start: `Start ${p.name}`, Sit: `Sit ${p.name}`, 'Toss-up': `${p.name} is a toss-up` }[c];
  const why = `${up.d.name} helped most (${signed(up.yds)})${dn.yds < 0 ? `, and ${dn.d.name.toLowerCase()} cost the most (${signed(dn.yds)})` : `. No stat cost him yards`}. The drive ended ${where(p.end).toLowerCase()}.`;
  const move = r && (s ? r.proj > p.proj && p.end < r.end : p.proj > r.proj && p.end > r.end);
  const pose = { Start: 'cheer', Sit: 'bench', 'Toss-up': 'wait' }[c];
  return `<article class="verdict onturf"><div class="hero">${portrait(p, pose, 190)}</div><h2>${lead}</h2><p>${why}</p>
    <div class="range"><i style="left:${at(p.proj)}%"></i><span style="left:0"><b>${p.low.toFixed(1)}</b>Bad day</span><span style="left:${at(p.proj)}%"><b>${p.proj.toFixed(1)} pts</b>Expected</span><span style="left:100%"><b>${p.high.toFixed(1)}</b>Big day</span></div>
    <div class="row">${locked(p) ? `<button class="btn go" data-do="live">See ${last(p)} live</button>` : r ? `<button class="btn go" data-do="cmp" data-a="${p.id}" data-b="${r.id}">Compare with ${last(r)}</button>` : ''}${move ? `<button class="btn" data-do="swap" data-in="${s ? r.id : p.id}">Start ${last(s ? r : p)} instead</button>` : ''}<button class="btn" data-do="actual" data-a="${p.id}">What really happened?</button></div></article>`;
}
function duel(a, b) {
  const w = a.proj === b.proj ? null : a.proj > b.proj ? a : b, l = w === a ? b : a, same = a.pos === b.pos;
  const side = (s, o, c) => `<div class="side ${c} ${s.pct > o.pct ? 'win' : ''}"><i style="width:calc((100% - 62px) * ${Math.max(.03, s.pct).toFixed(3)})"></i><span>${s.text}</span></div>`;
  const inn = w && !slotOf(w.id) && rivalFor(w) === l ? `<div class="row" style="padding-top:14px"><button class="btn go" data-do="swap" data-in="${w.id}">Start ${last(w)} over ${last(l)}</button></div>` : '';
  return `<article class="duel"><div class="hd"><div>${portrait(a, BY_POS[a.pos], 96, { ball: true, air: a.pos === 'WR' ? 10 : 0 })}<h3>${a.name}</h3></div><span></span><div>${portrait(b, BY_POS[b.pos], 96, { ball: true, air: b.pos === 'WR' ? 10 : 0 })}<h3>${b.name}</h3></div></div>
    ${same ? a.stats.map((s, i) => `<div>${side(s, b.stats[i], 'l')}<span class="mid">${s.d.name}</span>${side(b.stats[i], s, '')}</div>`).join('') : ''}
    <div><div class="side l ${w === a ? 'win' : ''}"><span class="num" style="font-size:30px">${a.proj.toFixed(1)}</span></div><span class="mid">Expected points</span><div class="side ${w === b ? 'win' : ''}"><span class="num" style="font-size:30px">${b.proj.toFixed(1)}</span></div></div>
    <p style="padding-top:8px">${w ? `${w.name} projects ${(w.proj - l.proj).toFixed(1)} points higher.` : 'They project the same.'} ${same ? `${last(w || a)} is ahead on ${(w || a).stats.filter((s, i) => s.pct > l.stats[i].pct).length} of 6 stats. Longer bars mean a better rank, not a bigger number.` : 'They play different positions, so only points compare fairly.'}</p>${inn}</article>`;
}
const RENDER = {
  me: m => `<div class="me">${esc(m.text)}</div>`, say: m => `<div class="say">${esc(m.text)}</div>`,
  stat: m => statCard(PLAYERS[m.pid], m.i), end: m => verdict(PLAYERS[m.pid]), cmp: m => duel(PLAYERS[m.a], PLAYERS[m.b]),
};
function add(m, scroll = true) {
  st.log.push(m); const box = $('#log');
  box.insertAdjacentHTML('beforeend', RENDER[m.t](m));
  const el = box.lastElementChild; if (scroll) reveal(el, m.t === 'me');
  return el;
}
const reveal = (el, end) => { const box = $('#log'), y = el.offsetTop - box.offsetTop; box.scrollTo({ top: end ? box.scrollHeight : y - 14, behavior: calm ? 'auto' : 'smooth' }) };

function chips() {
  const p = player(), n = seen(p.id), nx = p.stats[n], r = rivalFor(p), c = [];
  if (nx) c.push(['next', n ? `Next: ${nx.d.name.toLowerCase()}` : `Start with ${nx.d.name.toLowerCase()}`, 1], ['rest', 'Skip to the call']);
  else { const q = undecided().find(q => q !== p && seen(q.id) < 6); if (q) c.push(['go', `Next player: ${q.name}`, 1, q.id]) }
  if (r) c.push(['cmp', `Compare with ${last(r)}`, 0, r.id]);
  if (ai !== null && n) c.push(['q', `What could go wrong with ${last(p)}?`]);
  c.push(['q', 'How do the yards work?']);
  $('#chips').innerHTML = c.map(([d, t, g, x]) => `<button class="btn ${g ? 'go' : ''}" data-do="${d}" data-a="${p.id}" data-b="${x || ''}">${t}</button>`).join('');
  $('#chips').scrollLeft = 0;
}
const undecided = () => Object.values(PLAYERS).filter(p => !locked(p));
function next(all) {
  const p = player(); let el;
  do { const i = seen(p.id); if (i >= 6) break; const e = add({ t: 'stat', pid: p.id, i }, false); el ??= e; st.step[p.id] = i + 1; } while (all);
  if (seen(p.id) === 6) { const e = add({ t: 'end', pid: p.id }, false); if (all) el = e }
  if (el) reveal(el); refresh();
}
function breakdown(pid) {
  st.pid = pid; ballAt = 50; go('breakdown');
  const p = player();
  if (seen(pid) >= 6) { add({ t: 'say', text: `We’ve been through ${p.name}. Here is where it ended.` }); add({ t: 'end', pid }); return refresh() }
  if (!seen(pid)) add({ t: 'say', text: `${p.name}, ${TEAMS[p.team][0]} ${fixture(p)}. ${locked(p) ? 'His game is under way, so this is how he looked before kickoff.' : 'Six stats, one at a time. Good ones move the ball toward Start.'}` }, false);
  next();
}
function refresh() { drawStage(); chips(); rail() }

/* Typed questions. Clear commands are handled here; the rest go to Claude with the page's numbers. */
const named = t => Object.values(PLAYERS).filter(p => t.includes(last(p).toLowerCase()) || t.includes(p.name.split(' ')[0].toLowerCase()));
const RULES = `Each player’s drive starts at midfield. A stat gains yards when the player ranks in the better half of their group, and loses yards in the worse half. Role stats like target share can move the ball up to 14 yards, and recent scoring only 6, because role says more about next week. Past the yellow line, 10 yards beyond midfield, the call is Start. More than 10 yards short of midfield is Sit. Anything between is a toss-up.\n\nI tested it on Weeks 7 to 18 of the 2025 season. Receivers it called Start averaged 14.4 points, and Sit averaged 7.6. Running backs: 16.1 and 8.8. Tight ends: 12.8 and 7.6. Quarterbacks: 17.9 and 12.9.\n\nThat is only about as good as going by recent scoring alone, so the yards each stat is worth still need work.`;
let ai, busy = false; // ai: undefined while loading, null if this view can't ask Claude
const aiReady = (window.claude?.use ? window.claude.use('sample').catch(() => null) : Promise.resolve(null)).then(s => { ai = s; if (st.log.length) chips(); return s });

async function ask(text) {
  text = text.trim(); if (!text || busy) return;
  const t = text.toLowerCase(), who = named(t), p = player();
  add({ t: 'me', text });
  if (/how do(es)? (the )?yards|yards work/.test(t)) return void add({ t: 'say', text: RULES });
  if (/^(next|continue|go on|ok|yes)\W*$/.test(t)) return seen(p.id) < 6 ? next() : void add({ t: 'end', pid: p.id });
  if (/compare|\bvs\b|versus|\bor\b|over/.test(t) && who.length && who.length < 3) { const b = who[1] || (who[0] !== p ? p : rivalFor(p)); if (b) return void add({ t: 'cmp', a: who[0].id, b: b.id }) }
  if (who.length === 1 && (/break ?down|start|sit|walk|tell me about|show/.test(t) || t.split(/\s+/).length < 4)) return breakdown(who[0].id);
  const i = p.stats.findIndex(s => t.includes(s.d.name.toLowerCase()));
  if (i >= 0 && t.split(/\s+/).length < 7 && !who.length) return void add({ t: 'stat', pid: p.id, i });
  const el = add({ t: 'say', text: 'Thinking…' }), msg = st.log.at(-1); msg.skip = true;
  const set = v => { el.textContent = msg.text = v; const b = $('#log'); b.scrollTop = b.scrollHeight };
  busy = true;
  try {
    const sample = await Promise.race([aiReady, new Promise(r => setTimeout(r, 6000, null))]);
    if (!sample) return set(`Open questions need Claude, which isn’t available in this view. You can still name a player to break down, ask me to compare two, or name a stat.`);
    const turns = st.log.slice(0, -1).filter(m => !m.skip && (m.t === 'me' || m.t === 'say')).slice(-7, -1).map(m => ({ role: m.t === 'me' ? 'user' : 'assistant', content: m.text }));
    // Roles must alternate, so neighbours from the same side are joined.
    const chat = [];
    for (const m of [{ role: 'user', content: brief() }, ...turns, { role: 'user', content: text }]) chat.at(-1)?.role === m.role ? chat.at(-1).content += '\n\n' + m.content : chat.push(m);
    const r = await sample(chat, { cache: false, onText: v => set(v.text) });
    msg.skip = false; set(r.text.trim() || 'I don’t have an answer for that one.');
  } catch (e) {
    set(e?.code === 'rate_limited' ? 'Too many questions at once. Give it a minute and ask again.' : 'I couldn’t answer that. The stat breakdowns still work, so try naming a player.');
  } finally { busy = false }
}
const brief = () => `You are the analyst in a fantasy football app. It replays ${BRAND.day} (${BRAND.week}) with real stats as they stood that morning. Rules: use only the numbers below. Never add others from memory, including injuries, news, weather or how the games turned out. If asked about anyone or anything not listed, say this prototype only has these ten players. Explain in plain words for someone who may not know the stat. Lead with the answer. At most 80 words, plain text, no markdown or lists. Scoring is one point per catch.
The user is looking at ${player().name}. Their lineup: ${Object.values(st.lineup).map(i => PLAYERS[i].name).join(', ')}. Players in live games are locked.
${Object.values(PLAYERS).map(p => `${p.name} (${p.pos}, ${TEAMS[p.team][0]} ${fixture(p)}, ${locked(p) ? `live, ${pts(LINES[p.id]).toFixed(1)} points so far` : when(p)}, ${slotOf(p.id) ? 'starting' : 'bench'}): ${p.stats.map(s => `${s.d.name} ${s.text} (${rankText(s)})`).join('; ')}. Expected ${p.proj.toFixed(1)}, range ${p.low.toFixed(1)} to ${p.high.toFixed(1)}. Call: ${call(p.end)}.`).join('\n')}`;

/* ---------- Lists and team ---------- */
const row = (p, end, act = 'go') => `<button class="pl" data-do="${act}" data-b="${p.id}" ${p.id === st.pid ? 'aria-current="true"' : ''}>${jersey(p, 42)}<span><b>${p.name}</b><span class="dim small">${p.pos}, ${fixture(p)}</span></span><span class="end">${end}</span></button>`;
const CREDIT = `Real stats before ${BRAND.week}. Data: nflverse (CC BY 4.0). Snap counts: FTN Data via nflverse (CC BY-SA 4.0).`;
const calls = p => seen(p.id) === 6 ? call(p.end) : `<span class="dim small">${seen(p.id) ? `${seen(p.id)} of 6` : 'Not yet'}</span>`;
function rail() {
  $('#rail').innerHTML = `<h2>Still to decide</h2>${undecided().map(p => row(p, calls(p))).join('')}<h2>Your players live</h2>${Object.values(st.lineup).map(i => PLAYERS[i]).filter(locked).map(p => row(p, `<span class="num">${pts(LINES[p.id]).toFixed(1)}</span>`, 'live')).join('')}<p class="note">${CREDIT}</p>`;
}
const POSE_LINEUP = { QB: 'throw', RB: 'ready', WR: 'ready', TE: 'block' };
function team() {
  const p = SLOTS.map(s => [s, PLAYERS[st.lineup[s.id]]]), tot = sum(p.map(([, q]) => locked(q) ? Math.max(q.proj, pts(LINES[q.id])) : q.proj));
  $('#team').innerHTML = `<div class="teamgrid"><div class="onturf"><div class="back">${stadium(800, 150, 'tm', innerWidth > 700 ? [.4, .66] : [.62])}</div><h1>Your lineup</h1><p>Expected total ${tot.toFixed(1)} points. Tap a player to break him down.</p>
    <div id="form">${p.map(([s, q]) => `<button data-do="go" data-b="${q.id}" style="left:${s.x}%;top:${s.y}%">${portrait(q, POSE_LINEUP[q.pos], 104, { ball: q.pos === 'QB' })}<span><b>${last(q)}</b>${s.label}, ${locked(q) ? `${pts(LINES[q.id]).toFixed(1)} live` : q.proj.toFixed(1)}</span></button>`).join('')}</div></div>
    <div class="bench"><h2>On your bench</h2>${Object.values(PLAYERS).filter(q => !slotOf(q.id)).map(q => { const r = rivalFor(q), d = r && q.proj - r.proj;
      return row(q, `<span class="num">${q.proj.toFixed(1)}</span>`) + (r ? `<button class="btn" data-do="swap" data-in="${q.id}">Start over ${last(r)} (${d < 0 ? '−' : '+'}${Math.abs(d).toFixed(1)})</button>` : `<p class="dim small" style="margin-bottom:14px">No open ${q.pos} slot. Your starter’s game has begun.</p>`) }).join('')}
    <p class="note">Numbers are expected points. Players in live games are locked. Kicker and defense are left out of this prototype. ${CREDIT}</p></div></div>`;
}
function swap(inn) {
  const q = PLAYERS[inn], r = rivalFor(q); if (!r || slotOf(inn)) return;
  st.lineup[slotOf(r.id).id] = inn; store.set('lineup-2025', st.lineup); strip();
  if (view === 'team') { team(); rail(); chips() } else { add({ t: 'say', text: `Done. ${q.name} starts and ${r.name} goes to your bench. That changes your expected total by ${signed(+(q.proj - r.proj).toFixed(1))} points.` }); refresh() }
}

/* ---------- Live ---------- */
const pts = l => sum(Object.entries(l || {}).map(([k, v]) => v * SCORING[k]));
const UNIT = { passYd: 'passing yards', passTd: 'passing touchdown', int: 'interception', rushYd: 'rushing yards', rec: 'catch', recYd: 'receiving yards', td: 'touchdown', fum: 'lost fumble' };
const maths = l => Object.entries(l).map(([k, v]) => `${v} ${v === 1 ? UNIT[k].replace('yards', 'yard') : UNIT[k]} = ${(v * SCORING[k]).toFixed(1)}`).join(', ');
let at = 0, playing = true, feed = [];
const starters = () => Object.values(st.lineup);
const myTotal = () => sum(starters().map(i => pts(LINES[i])));
const foeTotal = () => sum(Object.keys(RIVALS).map(i => pts(LINES[i])));
function playOne() {
  const e = PLAYS[at++]; if (!e) return;
  const g = GAMES[e.g]; Object.assign(g, { clock: e.clock, ball: e.ball, spot: e.spot });
  g.score = e.score;
  for (const [id, a, h, clock] of e.also) Object.assign(GAMES[id], { score: [a, h], clock });
  for (const [id, l] of Object.entries(e.add)) for (const [k, v] of Object.entries(l)) (LINES[id] ??= {})[k] = (LINES[id][k] || 0) + v;
  feed.unshift(e); scores();
}
function scores() { strip(); $('#navpts').textContent = myTotal().toFixed(1); rail(); if (view === 'live') live(); if (view === 'team') { const y = $('#team').scrollTop, f = document.activeElement?.dataset?.b; team(); $('#team').scrollTop = y; if (f) $(`#team [data-b="${f}"]`)?.focus() } }
/* The score strip on every screen. Only cells that changed are redrawn, so scroll and focus stay put. */
const inPlay = g => g.live || g.early;
const cellOf = {};
function cell(id, g) {
  const mine = g.live ? starters().filter(i => PLAYERS[i].game === id) : [], got = sum(mine.map(i => pts(LINES[i])));
  const side = (t, i) => `<span class="${g.final && g.score[i] < g.score[1 - i] ? 'lost' : ''}"><b>${t}</b>${g.score ? `<b>${g.score[i]}</b>` : ''}</span>`;
  const st = g.time ? (g.day ? g.day + ' ' : '') + g.time.replace(' ET', '') : (g.day ? g.day + ' ' : '') + g.clock;
  return `<button data-do="game" data-b="${id}" class="${inPlay(g) ? 'on' : ''}" aria-label="${TEAMS[g.away][0]} ${g.score?.[0] ?? ''} at ${TEAMS[g.home][0]} ${g.score?.[1] ?? ''}, ${st}"><em>${st}${mine.length ? `<i>You ${got.toFixed(1)}</i>` : ''}</em>${side(g.away, 0)}${side(g.home, 1)}</button>`;
}
function strip() {
  const box = $('#strip');
  for (const [id, g] of Object.entries(GAMES).sort(([, a], [, b]) => rankGame(a) - rankGame(b))) {
    const html = cell(id, g), was = cellOf[id], sc = String(g.score);
    if (was?.html === html) continue;
    const old = box.querySelector(`[data-b="${id}"]`), focus = old && old === document.activeElement;
    if (old) old.outerHTML = html; else box.insertAdjacentHTML('beforeend', html);
    const el = box.querySelector(`[data-b="${id}"]`); if (focus) el.focus({ preventScroll: true });
    if (was && was.sc !== sc && !calm) el.animate([{ background: '#ffd12b', color: '#06170f' }, { background: '#ffd12b', color: '#06170f', offset: .35 }, {}], 1800);
    cellOf[id] = { html, sc };
  }
}
const rankGame = g => g.live ? 0 : g.early ? 1 : g.final ? 4 : g.day ? 3 : 2;
function openGame(id) {
  go('live'); if (view !== 'live') show();
  const el = document.getElementById('g-' + id); if (!el) return;
  el.scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' });
  if (!calm) el.animate([{ background: '#ffd12b66' }, { background: 'transparent' }], 1600);
}
const gameRow = (id, g) => `<div class="game" id="g-${id}"><div class="sc" style="font-size:24px"><span>${TEAMS[g.away][0]}</span>${g.score ? `<span>${g.score[0]}</span>` : ''}<span class="clk">${g.day ? g.day + ', ' : ''}${g.time || g.clock}</span>${g.score ? `<span>${g.score[1]}</span>` : ''}<span>${TEAMS[g.home][0]}</span></div>${(m => m ? `<div class="mine" style="margin-top:8px">${m}</div>` : '')(Object.values(PLAYERS).filter(p => gameOf(p) === g).map(p => `<span>${last(p)} <b>${slotOf(p.id) ? 'starting' : 'on your bench'}</b></span>`).join(''))}</div>`;
const gameList = (title, test) => `<h2>${title}</h2>${Object.entries(GAMES).filter(([, g]) => test(g)).map(([id, g]) => gameRow(id, g)).join('')}`;
function live() {
  const a = +myTotal().toFixed(1), b = +foeTotal().toFixed(1), was = seenLive, now = feed[0], fresh = now && was.play !== at,
    hero = now && Object.keys(now.add).find(i => starters().includes(i)), score = now && Object.entries(now.add).find(([, l]) => l.td || l.passTd),
    star = PLAYERS[hero] || PLAYERS[starters().find(i => locked(PLAYERS[i]))], foe = RIVALS[now && Object.keys(now.add).find(i => RIVALS[i])] || Object.values(RIVALS)[0], mineTd = score && starters().includes(score[0]);
  const over = at >= PLAYS.length, box = $('#live'), keep = document.activeElement?.id;
  box.innerHTML = `<div class="onturf arena"><div class="back">${stadium(1280, 300, 'lv', innerWidth > 700 ? [.35, .65] : [])}</div><div class="wrap"><div class="versus"><div><h2>Your team</h2><div id="mine" class="num ${a >= b ? 'lead' : ''}">${a.toFixed(1)}</div></div><div class="duo"><div>${portrait(star, mineTd ? 'cheer' : BY_POS[star.pos], 150, { ball: !mineTd, air: star.pos === 'WR' && !mineTd ? 10 : 0 })}${portrait({ pos: foe[1], num: foe[4] }, score && !mineTd ? 'cheer' : BY_POS[foe[1]], 150, { ball: true, air: 0 })}</div><p>${score ? `<b>Touchdown, ${mineTd ? last(PLAYERS[score[0]]) : RIVALS[score[0]]?.[0]}</b>` : ''}${a === b ? 'Tied' : `${a > b ? 'Ahead' : 'Behind'} by ${Math.abs(a - b).toFixed(1)}`}</p></div><div><h2>${RIVAL}</h2><div id="theirs" class="num ${b > a ? 'lead' : ''}">${b.toFixed(1)}</div></div></div><div class="swing"><i id="swing" style="width:${100 * a / (a + b)}%"></i><i></i></div></div></div>
  <div class="wrap livegrid"><section><h2>Your games</h2>${Object.entries(GAMES).filter(([, g]) => g.live).map(([gid, g]) => { const mine = starters().map(i => PLAYERS[i]).filter(p => gameOf(p) === g);
    return `<div class="game" id="g-${gid}"><div class="sc"><span>${TEAMS[g.away][0]}</span><span>${g.score[0]}</span><span class="clk">${g.clock}</span><span>${g.score[1]}</span><span>${TEAMS[g.home][0]}</span></div>
      <div class="strip" style="--a:${TEAMS[g.away][1]};--h:${TEAMS[g.home][1]}" role="img" aria-label="${TEAMS[g.ball][0]} has the ball"><svg data-g="${gid}" style="left:${8.333 + g.spot * .83333}%" viewBox="0 0 28 20">${BALL}</svg></div>
      <div class="mine"><span class="dim">${g.clock === 'Halftime' ? 'Second half next' : TEAMS[g.ball][0] + ' ball'}</span>${mine.map(p => `<span>${last(p)} <b>${pts(LINES[p.id]).toFixed(1)}</b></span>`).join('')}</div></div>` }).join('')}</section>
  <section><div class="bar"><h2>What each play did for you</h2><button class="btn" id="pause" data-do="${over ? 'again' : 'pause'}">${over ? 'Replay' : playing ? 'Pause' : 'Resume'}</button></div>
    ${feed.map(e => { const ids = Object.keys(e.add), m = ids.filter(i => starters().includes(i)), o = ids.filter(i => RIVALS[i]), g = GAMES[e.g], tot = sum(m.map(i => pts(e.add[i]))) - sum(o.map(i => pts(e.add[i])));
      return `<div class="play"><p><b>${esc(e.text)}</b></p><span class="num ${tot < 0 ? 'them' : ''}">${tot ? (tot > 0 ? '+' : '−') + Math.abs(tot).toFixed(1) : '0'}</span><p class="dim small">${[...m, ...o].map(i => `${PLAYERS[i] ? last(PLAYERS[i]) : `${RIVALS[i][0]} (${RIVAL})`}: ${maths(e.add[i])}`).join('. ') || 'No one in your matchup scored on this play'}. ${TEAMS[g.away][0]} at ${TEAMS[g.home][0]}, ${e.clock}</p>${m[0] ? `<button class="ask" data-do="go" data-b="${m[0]}">Break down ${last(PLAYERS[m[0]])}</button>` : ''}</div>` }).join('')}
    <p class="note">Real third-quarter plays from ${BRAND.day}, one every 7 seconds. The right-hand number is the change in your lead. ${CREDIT}</p></section>
  <section>${gameList('Other games on now', g => g.early)}${gameList('Coming up', g => g.time)}${gameList('Final', g => g.final)}</section></div>`;
  if (keep) document.getElementById(keep)?.focus();
  // Move from the last state shown to this one, only when a new play has come in.
  if (fresh && was.play && !calm) {
    const run = (el, from, to) => { const t0 = performance.now(), f = t => { if (!el.isConnected) return; const u = clamp((t - t0) / 700, 0, 1); el.textContent = (from + (to - from) * (1 - (1 - u) ** 3)).toFixed(1); if (u < 1) requestAnimationFrame(f) }; f(t0) };
    run($('#mine'), was.a, a); run($('#theirs'), was.b, b);
    $('#swing').animate([{ width: 100 * was.a / (was.a + was.b) + '%' }, { width: 100 * a / (a + b) + '%' }], { duration: 700, easing: 'ease-out' });
    const dot = $(`#live [data-g="${now.g}"]`); dot.animate([{ left: 8.333 + was.spots[now.g] * .83333 + '%' }, { left: dot.style.left }], { duration: 900, easing: 'ease-in-out' });
    $('#live .play').animate([{ opacity: 0, transform: 'translateY(-14px)' }, { opacity: 1, transform: 'none' }], { duration: 450, easing: 'ease-out' });
    if (mineTd) confetti($('#live .arena'));
  }
  seenLive = { play: at, a, b, spots: Object.fromEntries(Object.entries(GAMES).map(([k, g]) => [k, g.spot])) };
}
let seenLive = {};
const start0 = JSON.stringify([LINES, GAMES]);
function again() { const [l, g] = JSON.parse(start0); for (const k in LINES) LINES[k] = l[k]; for (const k in GAMES) Object.assign(GAMES[k], g[k]); at = 0; feed = []; playing = true; playOne(); }
setInterval(() => { if (playing && !document.hidden) playOne() }, 7000);

/* ---------- Views, picker, start ---------- */
let view = 'breakdown';
function show() {
  const h = location.hash.slice(1); view = ['team', 'live'].includes(h) ? h : 'breakdown';
  for (const m of document.querySelectorAll('main')) m.hidden = m.id !== view;
  for (const a of document.querySelectorAll('nav a')) a.hash.slice(1) === view ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
  if (view === 'team') team(); if (view === 'live') live(); if (view === 'breakdown' && st.log.length) drawField();
}
const go = v => { if (location.hash.slice(1) !== v) location.hash = v; if (view !== v) { history.replaceState(null, '', '#' + v); show() } };
function find() {
  const t = $('#find').value.toLowerCase(), r = Object.values(PLAYERS).filter(p => `${p.name} ${p.pos} ${POOL[p.pos]} ${TEAMS[p.team][0]}`.toLowerCase().includes(t));
  $('#found').innerHTML = r.map(p => row(p, locked(p) ? '<span class="dim small">Live</span>' : calls(p))).join('') || '<p class="dim">No player matches. This prototype has ten.</p>';
}
const ACT = {
  next: () => next(), rest: () => next(true), q: b => ask(b.textContent), team: () => go('team'), live: () => go('live'),
  go: b => { $('#pick').close(); breakdown(b.dataset.b) }, swap: b => swap(b.dataset.in),
  cmp: b => add({ t: 'cmp', a: b.dataset.a, b: b.dataset.b }), pick: () => { $('#find').value = ''; find(); $('#pick').showModal() },
  actual: b => { const p = PLAYERS[b.dataset.a], hit = p.actual >= p.proj; add({ t: 'say', text: `${p.name} scored ${p.actual.toFixed(1)} points that day. We expected ${p.proj.toFixed(1)} and the call was ${call(p.end)}. ${hit ? 'He beat the number.' : 'He came in under it.'}` }) },
  game: b => openGame(b.dataset.b),
  step: b => { const i = +b.dataset.i, p = player(); while (seen(p.id) <= i) next(); const c = document.querySelectorAll(`[data-card="${p.id}-${i}"]`); reveal(c[c.length - 1]) },
  pause: () => { playing = !playing; live() }, again,
};
document.addEventListener('click', e => { const b = e.target.closest('[data-do]'); if (b) ACT[b.dataset.do](b) });
$('#ask').addEventListener('submit', e => { e.preventDefault(); const v = $('#q').value; if (busy) return; $('#q').value = ''; ask(v) });
$('#find').addEventListener('input', find);
$('#prev').addEventListener('click', () => $('#strip').scrollBy({ left: -480, behavior: calm ? 'auto' : 'smooth' }));
$('#more').addEventListener('click', () => $('#strip').scrollBy({ left: 480, behavior: calm ? 'auto' : 'smooth' }));
$('#shut').addEventListener('click', () => $('#pick').close());
addEventListener('hashchange', show);
const fieldSize = new ResizeObserver(() => { if (st.log.length) { drawField(); drawBowl() } }); fieldSize.observe($('#field'));

const state = () => ({ st, typed: $('#q').value });
function boot(d) {
  $('#brand').innerHTML = ballSvg + BRAND.name;
  $('#when').innerHTML = `<b>${ballSvg}${BRAND.name}</b><strong>Replay</strong><span>${BRAND.short}</span>`;
  const saved = store.get('lineup-2025');
  if (saved && SLOTS.every(s => PLAYERS[saved[s.id]]?.pos === s.pos) && new Set(Object.values(saved)).size === SLOTS.length) st.lineup = saved;
  strip();
  $('#navpts').textContent = myTotal().toFixed(1);
  show();
  if (d?.st?.log?.length) { Object.assign(st, d.st); $('#q').value = d.typed || ''; const l = st.log; st.log = []; for (const m of l) add(m, false); ballAt = player().path[seen(st.pid)]; refresh(); $('#log').scrollTop = 1e6 }
  else { add({ t: 'say', text: `Should you start ${player().name}? It’s the morning of ${BRAND.day}, and these are real stats as they stood then.` }, false); next(); $('#log').scrollTop = 0 }
  playOne();
}
const hot = window.claude?.hot; hot?.snapshot?.(state);
hot?.ready ? hot.ready(boot) : boot(hot?.data);
}
