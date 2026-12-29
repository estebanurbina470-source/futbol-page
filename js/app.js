/* The site: players, the analyst and the Fantasy section. The league pages are in nfl.js, private leagues in leagues.js. */
{
const $ = (s, el = document) => el.querySelector(s);
const esc = v => String(v).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const sum = a => a.reduce((t, v) => t + v, 0);
const avg = a => sum(a) / a.length;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const store = { get: k => { try { return JSON.parse(localStorage.getItem(k)) } catch { return null } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch {} } };
const last = p => p.name.replace(/ (Jr\.?|Sr\.?|I{2,3}|IV)$/, '').split(' ').slice(1).join(' ');
const nth = n => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
const signed = (n, dp = 0) => { const t = Math.abs(n).toFixed(dp); return +t === 0 ? '0' : (n > 0 ? '+' : '−') + t };
const cap = s => s[0].toUpperCase() + s.slice(1);

/* ---------- Numbers ---------- */
// Under SIT the call is sit, from START up it is start. 50 is an average player at the position.
const SIT = 40, START = 60;
const GROUP = { WR: 'receivers', RB: 'running backs', TE: 'tight ends', QB: 'quarterbacks' };
const ONE = { WR: 'Wide receiver', RB: 'Running back', TE: 'Tight end', QB: 'Quarterback' };
const grade = pct => pct >= .85 ? 1 : pct >= .6 ? 2 : pct >= .4 ? 3 : pct >= .15 ? 4 : 5;
const WORD = ['', 'Excellent', 'Good', 'Average', 'Below average', 'Poor'];

function readStat(p, d, weight) {
  const raw = p[d.id];
  let v = raw;
  if (d.chart === 'ticks') v = 100 * raw[0] / raw[1];
  if (d.chart === 'shares') v = 100 * raw[0] / (raw[0] + sum(raw.slice(1).map(x => x[1])));
  if (d.chart === 'zone') v = raw.length;
  if (d.chart === 'cols') v = avg(raw);
  // Every game this season, a game six back counting half as much as the last one.
  if (d.id === 'form') { const k = p.log.map((_, i) => .5 ** ((p.log.length - 1 - i) / 6)); v = sum(p.log.map((g, i) => g.at(-1) * k[i])) / sum(k) }
  // The group file holds everyone, so take this player out before ranking.
  const pool = [...POOLS[p.pos][d.id]], me = pool.reduce((b, x, i) => Math.abs(x - v) < Math.abs(pool[b] - v) ? i : b, 0);
  pool.splice(me, 1);
  const n = pool.length + 1, rank = 1 + pool.filter(x => x > v + .006).length, pct = 1 - (rank - 1) / (n - 1), g = grade(pct);
  return { d, raw, v, n, weight, pool, rank, pct, g, span: d.span.replace('last 6', 'last ' + p.form.length), add: Math.round(weight * (2 * pct - 1)), tier: g < 3 ? 0 : g === 3 ? 1 : 2, text: v.toFixed(d.dp || 0) + d.unit };
}
for (const [id, p] of Object.entries(PLAYERS)) {
  p.id = id; p.name = p.name.replace(/'/g, '’');
  p.stats = STATS[p.pos].map((d, i) => readStat(p, d, WEIGHTS[p.pos][i]));
  p.path = [50];
  for (const s of p.stats) p.path.push(clamp(p.path.at(-1) + s.add, 4, 96));
  p.score = p.path.at(-1);
  const f = p.form, m = avg(f), dev = Math.sqrt(avg(f.map(x => (x - m) ** 2)));
  const [start, form, score] = EXPECT[p.pos];
  p.proj = start + form * p.stats[5].v + score * p.score;
  p.low = Math.max(0, p.proj - 1.1 * dev); p.high = p.proj + 1.3 * dev;
  p.ppg = avg(p.log.map(g => g.at(-1)));
}
const ALL = Object.values(PLAYERS), READY = ALL.filter(p => !p.out);
for (const pos in GROUP) READY.filter(p => p.pos === pos).sort((a, b) => b.proj - a.proj).forEach((p, i) => p.rank = i + 1);
const POINTS = Object.fromEntries(Object.keys(GROUP).map(k => [k, ALL.filter(p => p.pos === k).flatMap(p => p.log.map(g => g.at(-1))).sort((a, b) => a - b)]));
const playing = p => p.out ? 'Out' : callOf(p.score);
const callOf = v => v >= START ? 'Start' : v < SIT ? 'Sit' : 'Toss-up';
const scoreG = v => v >= 75 ? 1 : v >= START ? 2 : v >= SIT ? 3 : v >= 25 ? 4 : 5;

const gameOf = p => GAMES[p.game], foe = p => { const g = gameOf(p); return g.away === p.team ? g.home : g.away };
const versus = p => `${gameOf(p).away === p.team ? 'at' : 'vs'} ${foe(p)}`, fixture = p => `${gameOf(p).away === p.team ? 'at' : 'vs'} ${TEAMS[foe(p)][0]}`;
// The site has final scores only. A game that has kicked off but has no score here yet is waiting.
const waiting = g => !g.final && Date.now() >= Date.parse(g.kick), locked = p => gameOf(p).final || waiting(gameOf(p));
const WEEK = `Week ${INFO.week}`, UPTO = `Week ${INFO.week - 1}`;
const clockOf = g => g.final ? `${g.final}, ${g.day}` : waiting(g) ? 'Score not in yet' : `${g.day} ${g.time}`;
const rankText = s => `${nth(s.rank)} of ${s.n}`;
const madeOf = p => p.actual ?? 0;

// A player can fall out of the ranked group when the numbers are refreshed. Then the best free player at his position steps in.
{ const taken = new Set([...MINE, ...RIVALS]), sub = (i, pos = SLOTS.find(s => LINEUP[s.id] === i)?.pos || 'WR') => { if (PLAYERS[i]) return i; const q = READY.filter(p => p.pos === pos && !taken.has(p.id)).sort((a, b) => b.proj - a.proj)[0]; taken.add(q.id); return q.id };
  for (const k in LINEUP) { const q = sub(LINEUP[k]), i = MINE.indexOf(LINEUP[k]); LINEUP[k] = q; MINE[i] = q }
  MINE.forEach((i, n) => MINE[n] = sub(i)); RIVALS.forEach((i, n) => RIVALS[n] = sub(i, SLOTS[n].pos)); }

const st = { logs: {}, step: {}, lineup: { ...LINEUP }, sort: { rankings: ['proj', -1], matchups: ['WR', -1], adv: ['epa', -1], clubs: ['t0', -1], coaches: ['c0', -1] }, versus: {} };
const slotOf = id => SLOTS.find(s => st.lineup[s.id] === id), mine = id => MINE.includes(id);
const starters = () => SLOTS.map(s => st.lineup[s.id]);
// The player on your team who could trade places with this one before kickoff.
const rivalFor = p => !mine(p.id) || locked(p) ? null : MINE.map(i => PLAYERS[i]).find(q => q !== p && q.pos === p.pos && !!slotOf(q.id) !== !!slotOf(p.id) && !locked(q)) || null;

/* ---------- Shared parts ---------- */
const link = (p, text = p.name) => `<a href="#player-${p.id}">${text}</a>`;
// A licensed photo where we have one. Everyone else gets the back of a plain jersey, in team colours with his name and number.
// Near-black clubs light the stage with their second colour instead.
const dull = h => Math.max(...[1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))) < 60;
const team2 = p => { const [, c, t] = TEAMS[p.team]; return `--c:${c};--t:${t};--glow:${dull(c) ? `color-mix(in oklab, ${t}, #0d1013 42%)` : c}` };
const credit = p => { if (mug(p)) return ''; const f = PHOTOS[p.id]; return f ? `<p class="by"><a href="${f.page}">Photo: ${f.by}, ${f.license}${f.whole ? '' : ', background removed'}</a></p>` : '' };
const long = n => n.length > 9 ? 'textLength="62" lengthAdjust="spacingAndGlyphs"' : '';
const bust = (p, big) => `<span class="photo bust ${big ? 'big' : ''}" style="${team2(p)}" aria-hidden="true"><svg viewBox="0 0 120 140" preserveAspectRatio="xMidYMin slice"><path class="cloth" d="M42 20c9 7 27 7 36 0l22 9c11 5 16 19 18 45l-20 6v60H22V80L2 74c2-26 7-40 18-45z"/><path class="trim" d="M42 20c9 7 27 7 36 0M3.500 66l19 6M116.500 66l-19 6"/>${big ? `<text class="jname" x="60" y="50" ${long(last(p))}>${last(p)}</text>` : ''}<text class="jno" x="59" y="${big ? 108 : 104}">${p.num || p.team}</text></svg></span>`;
// Fit to show very large: a sharp photo with the face open.
const face = p => mug(p) || PHOTOS[p.id] && !PHOTOS[p.id].soft && !PHOTOS[p.id].helmet;
const SPOT = Object.fromEntries(Object.keys(PHOTOS).map((id, i) => [id, i]));
const photo = (p, big) => { if (p.pos === 'HC') return `<span class="photo badge2 ${big ? 'big' : ''}" style="${team2(p)}" aria-hidden="true">${OFFICIAL ? crestOf(p.team, 1) : `<svg viewBox="0 0 120 140"><text x="60" y="88">${p.team}</text></svg>`}</span>`; // a coach has no shirt number, so his club stands in
  const own = mug(p);
  if (own) return `<span class="photo mug ${big ? 'big' : ''}" style="${team2(p)}" ${big ? `role="img" aria-label="${p.name}"` : 'aria-hidden="true"'}>${OFFICIAL.shot(own, big)}</span>`;
  const n = SPOT[p.id]; if (n == null) return bust(p, big);
  // Sheets are cut with an SVG window 48 by 56 units, so one download serves many players.
  const per = big ? 12 : 12 * Math.ceil(Object.keys(SPOT).length / 12), across = big ? 4 : 12, k = n % per, rows = big ? Math.ceil(Math.min(12, Object.keys(SPOT).length - n + k) / 4) : per / 12;
  return `<span class="photo ${big ? 'big' : ''} ${PHOTOS[p.id].whole ? 'whole' : ''}" style="${team2(p)}" ${big ? `role="img" aria-label="${p.name}"` : 'aria-hidden="true"'}><svg viewBox="0 0 48 56" preserveAspectRatio="xMidYMin slice"><image href="img/players/${big ? Math.floor(n / 12) + 1 : 'small'}.webp" x="${-48 * (k % across)}" y="${-56 * Math.floor(k / across)}" width="${48 * across}" height="${56 * rows}" preserveAspectRatio="none"/></svg></span>` };
// The score drawn as a route: from the player, along the field, to where he ends up.
const route = p => `<div class="route g-${scoreG(p.score)}" role="img" aria-label="${BRAND.score} ${p.score} of 100. ${callOf(p.score)}. Under ${SIT} is sit, ${START} and up is start." style="--s:${p.score}"><b class="big">${p.score}</b><div class="lane"><i></i><svg viewBox="0 0 26 34"><path d="M0 29H6L17 10" fill="none" stroke="currentColor" stroke-width="6"/><path d="M23 0 25 18 9 10Z" fill="currentColor"/></svg><span style="left:20%">Sit</span><span style="left:50%">Toss-up</span><span style="left:80%">Start</span></div></div>`;
// Lists and tables carry the team mark. Photos are for stories and for a player's own page.
const tag = p => `<span class="club" style="${team2(p)}" aria-hidden="true">${crestOf(p.team)}</span>`;
const who = (p, sub = `${p.pos}, ${p.team}`) => `<span class="who">${tag(p)}<span>${link(p)}<small>${sub}</small></span></span>`;
const chip = (g, text, title = '') => `<span class="g g${g}" ${title ? `title="${esc(title)}"` : ''}>${text}</span>`;
const scoreChip = p => chip(scoreG(p.score), p.score, `${BRAND.score} ${p.score}: ${callOf(p.score)}`);
const status = p => p.out || clockOf(gameOf(p)) + (p.injury ? `, ${p.injury.toLowerCase()}` : '');
const DEEP = makeDeep({ esc, nth, grade, chip, GROUP, UPTO });
const KEY = `<p class="key">${[1, 2, 3, 4, 5].map(g => chip(g, WORD[g])).join('')}</p>`;
const SOURCE = `Stats from Weeks 1 to ${INFO.week - 1} of ${INFO.season}. Data: nflverse (CC BY 4.0), with snap counts from Pro Football Reference and charting from FTN Data via nflverse.`;

/* ---------- Charts: one kind per stat ---------- */
function picture(p, s) {
  const { d, raw, v } = s, me = last(p);
  if (d.chart === 'ticks') return `<div class="tick" role="img" aria-label="On the field for ${s.text} of plays"><i style="width:${v}%"></i></div><p class="cap">On the field for ${raw[0]} of ${raw[1]} plays, ${s.span}. The mark shows the group average, ${avg(s.pool).toFixed(0)}%.</p>`.replace('</div>', `<b style="left:${avg(s.pool)}%"></b></div>`);
  if (d.chart === 'shares') { const rows = [[me, raw[0]], ...raw.slice(1)], big = Math.max(...rows.map(r => r[1]));
    return `<div class="bars">${rows.map(([a, c], i) => `<div class="${i ? '' : 'hit'}"><span>${a}</span><i style="width:${100 * c / big}%"></i><span>${c}</span></div>`).join('')}</div><p class="cap">Team ${d.count}, ${s.span}.</p>` }
  if (d.chart === 'strip') { const all = [...s.pool, v], lo = Math.min(...all), hi = Math.max(...all), m = avg(all), x = q => 3 + 94 * (q - lo) / (hi - lo), bins = {}, near = Math.abs(x(m) - x(v)) < 1;
    const dots = s.pool.map(q => { const b = Math.round(x(q) / 2.7), k = bins[b] = (bins[b] || 0) + 1; return `<circle cx="${b * 2.7}%" cy="${112 - k * 10}" r="4" fill="var(--rest)"/>` }).join('');
    return `<svg height="142" role="img" aria-label="${d.pool ? TEAMS[p.team][0] : me} at ${s.text}, group average ${m.toFixed(d.dp)}">${dots}<line x1="0" x2="100%" y1="113" y2="113" stroke="var(--line2)"/>
      ${near ? '' : `<line x1="${x(m)}%" x2="${x(m)}%" y1="26" y2="118" stroke="var(--dim)" stroke-dasharray="4 3"/>`}<text x="${clamp(x(m), 12, 88)}%" y="134" text-anchor="middle" fill="var(--dim)">Average ${m.toFixed(d.dp)}</text>
      <line x1="${x(v)}%" x2="${x(v)}%" y1="24" y2="113" stroke="var(--mark)" stroke-width="2"/><circle cx="${x(v)}%" cy="102" r="7" fill="var(--mark)" stroke="var(--bg)" stroke-width="2"/><text x="${x(v)}%" y="14" text-anchor="${x(v) > 75 ? 'end' : x(v) < 25 ? 'start' : 'middle'}" font-weight="700" fill="var(--ink)">${d.pool ? TEAMS[p.team][0] : me} ${s.text}</text></svg><p class="cap">Each dot is one of ${s.n} ${d.pool || GROUP[p.pos]}, ${s.span}. Further right is better.</p>` }
  if (d.chart === 'zone') { const tot = raw.length, hit = raw.filter(r => r[2]).length, deep = d.near || 20, X = y => 13 + 84 * y / deep;
    let t = ''; for (let y = 0; y <= deep; y += 5) t += `<line x1="${X(y)}%" x2="${X(y)}%" y1="0" y2="120" stroke="var(--line2)" stroke-width="${y ? 1 : 3}"/><text x="${X(y)}%" y="138" text-anchor="middle" fill="var(--dim)">${y || 'Goal'}</text>`;
    // The offense moves left here, so its left side is at the bottom. Within a side, dots are only spread apart.
    const used = {}; for (const [y, sd, ok] of [...raw].sort((a, b) => a[2] - b[2])) { const k = sd + '-' + Math.round(y / 2), c = used[k] = (used[k] || 0) + 1, cy = [100, 60, 20][sd] + [0, 12, -12, 6, -6][(c - 1) % 5]; t += `<circle cx="${X(y)}%" cy="${cy}" r="5.500" fill="${ok ? 'var(--mark)' : 'var(--bg)'}" stroke="${ok ? 'var(--bg)' : 'var(--dim)'}" stroke-width="2"/>` }
    return `<svg height="142" role="img" aria-label="${tot} ${d.count}, ${hit} ${d.hit}"><rect width="100%" height="120" fill="var(--band)"/><rect width="13%" height="120" fill="${TEAMS[p.team][1]}"/>${t}</svg><p class="cap">${tot} ${d.count} inside the ${deep}, ${s.span}, by yard line and side of the field. ${hit} filled in ${{ caught: 'were caught', scored: 'scored', touchdowns: 'were touchdowns' }[d.hit]}.</p>` }
  // Columns: one game each, against the group average.
  const m = avg(s.pool), max = Math.max(...raw, m) * 1.12, h = q => 104 * Math.max(0, q) / max, w = 80 / 6;
  return `<svg height="136" role="img" aria-label="Game by game: ${raw.join(', ')}. Group average ${m.toFixed(1)}">${raw.map((q, i) => { const c = (i + .5) * w, y = 112 - h(q);
    return `<g><title>${raw.length - i === 1 ? 'Last game' : raw.length - i + ' games ago'}: ${q.toFixed(1)}</title><rect x="${c - w / 2}%" y="0" width="${w}%" height="112" fill="transparent"/><rect x="${c - 4}%" y="${y}" width="8%" height="${h(q)}" fill="var(--mark)"/><text x="${c}%" y="${y - 6}" text-anchor="middle" font-weight="600" fill="var(--ink)">${d.id === 'snaps' ? q : q.toFixed(1)}</text></g>` }).join('')}
    <line x1="0" x2="80%" y1="${112 - h(m)}" y2="${112 - h(m)}" stroke="var(--dim)" stroke-dasharray="4 3"/><text x="81.500%" y="${112 - h(m) - 2}" fill="var(--dim)">Average</text><text x="81.500%" y="${112 - h(m) + 14}" fill="var(--dim)">${m.toFixed(1)}</text>
    <line x1="0" x2="80%" y1="112" y2="112" stroke="var(--line2)"/><text x="2%" y="131" fill="var(--dim)">${raw.length} games ago</text><text x="${raw.length * w - 1}%" y="131" text-anchor="end" fill="var(--dim)">Last game</text></svg>${d.id === 'form' ? `<p class="cap">Bars show his last ${raw.length}. The ${s.text.replace(' pts', '')} counts all ${p.log.length} games.</p>` : ''}`;
}
const range = p => { const top = Math.max(p.high, 1) * 1.05, x = v => 100 * v / top;
  return `<div class="range"><div class="rail"><i style="left:${x(p.low)}%;right:${100 - x(p.high)}%"></i><b style="left:${x(p.proj)}%"></b></div><p><span><b>${p.low.toFixed(1)}</b> floor</span><span><b>${p.high.toFixed(1)}</b> ceiling</span></p></div>` };

/* ---------- Analyst ---------- */
let pid = LINEUP.flex;
const player = () => PLAYERS[pid], logOf = id => st.logs[id] ??= [], seen = id => st.step[id] || 0;
const statEntry = (p, i) => { const s = p.stats[i], e = s.d.pool && easy(foe(p), p.pos);
  return `<article class="stat" data-card="${i}"><header><h3>${s.d.name}</h3><b class="num">${s.text}</b>${chip(s.g, WORD[s.g])}<span class="of">${i + 1} of 6</span></header>
    ${picture(p, s)}
    <p><b>${s.d.means[s.tier]}</b> ${e ? `The ${NFL.name(p.team)} rank ${rankText(s)}. The ${NFL.name(foe(p))} have been the ${nth(e.r)} easiest defense for ${GROUP[p.pos]}.` : `${last(p)} ranks ${rankText(s)} ${GROUP[p.pos]}.`} Score: ${signed(s.add)}, now ${p.path[i + 1]}.</p>${s.d.what ? `<p class="cap">${s.d.what}</p>` : ''}</article>` };
function verdict(p) {
  const by = [...p.stats].sort((a, b) => b.add - a.add), up = by[0], dn = by.at(-1), r = rivalFor(p), s = slotOf(p.id), c = playing(p);
  const better = r && !(p.out && !s) && (s ? p.out || r.proj > p.proj && p.score < r.score : p.proj > r.proj && p.score > r.score);
  return `<article class="end"><header><h3>${{ Start: `Start ${p.name}`, Sit: `Sit ${p.name}`, 'Toss-up': `${p.name} is a toss-up`, Out: `${p.name} is out this week` }[c]}</h3></header>${route(p)}
    <p>Best argument for him: ${up.d.name.toLowerCase()} (${signed(up.add)}). ${dn.add < 0 ? `Biggest worry: ${dn.d.name.toLowerCase()} (${signed(dn.add)}).` : 'No stat counts against him.'} ${p.out ? 'He would have projected' : 'He projects'} for ${p.proj.toFixed(1)} points, with a floor of ${p.low.toFixed(1)} and a ceiling of ${p.high.toFixed(1)}.</p>
    <div class="row">${better ? `<button class="btn dark" data-do="swap" data-in="${s ? r.id : p.id}">Start ${last(s ? r : p)} instead</button>` : ''}${r ? `<button class="btn" data-do="cmp" data-b="${r.id}">Compare with ${last(r)}</button>` : ''}${p.actual == null ? '' : `<button class="btn" data-do="actual">What did he score?</button>`}</div></article>`;
}
function duel(a, b) {
  const same = a.pos === b.pos, w = Math.abs(a.proj - b.proj) < .05 ? null : a.proj > b.proj ? a : b, l = w === a ? b : a;
  const line = (name, x, y, xs, ys) => `<tr><td class="l">${xs}</td><th scope="row">${name}</th><td>${ys}</td></tr>`;
  return `<table class="duel"><thead><tr><th scope="col" class="l">${link(a)}</th><td></td><th scope="col">${link(b)}</th></tr></thead><tbody>
    ${same ? a.stats.map((s, i) => { const t = b.stats[i]; return line(s.d.name, s, t, `<span class="v">${s.text}</span>${chip(s.g, s.rank)}`, `${chip(t.g, t.rank)}<span class="v">${t.text}</span>`) }).join('') : ''}
    ${line(BRAND.score, 0, 0, scoreChip(a), scoreChip(b))}${line('Projected points', 0, 0, `<b>${a.proj.toFixed(1)}</b>`, `<b>${b.proj.toFixed(1)}</b>`)}</tbody></table>
    <p>${w ? `${w.name} projects ${(w.proj - l.proj).toFixed(1)} points higher.` : 'They project the same.'} ${same ? 'Colored numbers are position ranks.' : 'Different positions, so go by projected points.'}</p>`;
}
const ENTRY = {
  me: m => `<div class="me">${esc(m.text)}</div>`, say: m => `<div class="say">${esc(m.text)}</div>`,
  stat: (m, p) => statEntry(p, m.i), end: (m, p) => verdict(p), deep: (m, p) => DEEP.card(p), cmp: (m, p) => `<article class="vs">${duel(p, PLAYERS[m.b])}</article>`,
};
function add(m, scroll = true) {
  logOf(pid).push(m); const box = $('#log');
  box.insertAdjacentHTML('beforeend', ENTRY[m.t](m, player()));
  const el = box.lastElementChild; if (scroll) reveal(el); return el;
}
// The log scrolls inside its panel on wide screens and with the page on phones.
function reveal(el) {
  const box = $('#log'), how = calm ? 'auto' : 'smooth';
  if (box.scrollHeight > box.clientHeight + 2) box.scrollTo({ top: el.offsetTop - box.offsetTop, behavior: how });
  else if (innerWidth < 900) el.scrollIntoView({ block: 'start', behavior: how });
}
function next(all) {
  const p = player(); let first;
  do { const i = seen(pid); if (i >= 6) break; const e = add({ t: 'stat', i }, false); first ??= e; st.step[pid] = i + 1 } while (all);
  if (seen(pid) === 6) { const e = add({ t: 'end' }, false); if (all) first = e }
  if (first) reveal(first); sync();
}
function sync() {
  const p = player(), n = seen(pid), nx = p.stats[n], r = rivalFor(p), c = [], cur = logOf(pid).findLast(m => m.t === 'stat')?.i;
  document.querySelectorAll('#six tr[data-i]').forEach((tr, i) => { tr.classList.toggle('now', i === cur); tr.querySelector('button').setAttribute('aria-pressed', i === cur) });
  if (nx) c.push(['next', `Next: ${nx.d.name.toLowerCase()}`, 1], ['rest', 'Skip to the call']);
  else { if (!logOf(pid).some(m => m.t === 'deep')) c.push(['deep', 'Advanced stats', 1]); const q = MINE.map(i => PLAYERS[i]).find(q => q !== p && !locked(q) && seen(q.id) < 6); if (q) c.push(['open', `Next: ${q.name}`, !c.length, q.id]) }
  if (r) c.push(['cmp', `Compare with ${last(r)}`, 0, r.id]);
  if (ai !== null) c.push(['q', `What could go wrong with ${last(p)}?`]);
  c.push(['q', 'How does the score work?']);
  $('#chips').innerHTML = c.map(([d, t, g, x]) => `<button class="btn ${g ? 'dark' : ''}" data-do="${d}" data-b="${x || ''}">${t}</button>`).join('');
  $('#chips').scrollLeft = 0;
}

/* Typed questions. Clear commands are handled here; the rest go to Claude with the page's numbers. */
const plain = t => t.toLowerCase().replace(/[’‘]/g, "'").replace(/[.]/g, '');
const WORDS = ['love', 'young', 'likely', 'price', 'hall', 'hunter', 'waters', 'rice', 'white', 'brown', 'smith', 'freeman', 'moss'];
function named(text) {
  const t = plain(text), hit = ALL.filter(p => t.includes(plain(p.name).replace(/ (jr|sr|i{2,3}|iv)$/, '')));
  const rest = hit.reduce((s, p) => s.replace(plain(last(p)), ''), t), by = {};
  for (const p of ALL) { const l = plain(last(p)); if (hit.includes(p) || !new RegExp(`(^|[^a-z])${l}($|[^a-z])`).test(rest)) continue;
    if (WORDS.includes(l) && !mine(p.id) && !text.includes(last(p))) continue; (by[l] ??= []).push(p) }
  // Two players can share a last name: take the open page first, then your team, then the better projection.
  for (const g of Object.values(by)) hit.push(g.sort((a, b) => (b.id === pid) - (a.id === pid) || mine(b.id) - mine(a.id) || b.proj - a.proj)[0]);
  return hit;
}
// Open questions on the public site go to the server function in supabase/functions/ask. Off until it is set up there.
const ASK = { on: false, url: 'https://atmwcbvoqjhatieclzow.supabase.co/functions/v1/ask' };
const STOP = { minute: 'That was a lot of questions at once. Give it a minute and ask again.', day: 'You have used today’s questions. They start again tomorrow.', long: 'That question is too long. Try a shorter one.' };
const PAGES_WORK = 'The analyst can’t take open questions right now. Type a player or a team in the search at the top to get the numbers one stat at a time.';
async function askServer(question, players, teams, past) {
  try {
    const r = await fetch(ASK.url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ question, players: [...new Set(players.map(p => p.id))], teams: [...new Set(teams)], past }), signal: AbortSignal.timeout(50000) }), a = await r.json();
    return a.text || STOP[a.stop] || PAGES_WORK;
  } catch { return PAGES_WORK }
}
const RULES = `Every player starts at 50, an average player at the position. Each stat adds points when he ranks in the better half of the group and takes points away in the worse half. How much each stat counts depends on the position, and those weights come from three past seasons, 2022 to 2024. From 60 up the call is Start, under 40 it is Sit, and anything between is a toss-up. Projected points come from recent scoring and the score, fitted on the same three seasons.

This season we checked it on every week from Week 7 to ${UPTO}. ${Object.keys(GROUP).map(k => `${cap(GROUP[k])} it called Start averaged ${INFO.calls[k][0].toFixed(1)} points and Sit averaged ${INFO.calls[k][1].toFixed(1)}`).join('. ')}. Take any two players at a position: the one with the higher score had the better day ${INFO.right}% of the time. Going by each player’s average over his last six games got ${INFO.plain}% right. So the score helps, but only a little, and any single week can surprise you.`;
let ai, busy = false; // ai: undefined while loading, null if this view can't ask Claude
const aiReady = (window.claude?.use ? window.claude.use('sample').catch(() => null) : Promise.resolve(null)).then(s => { ai = s; if ($('#chips')) sync(); return s });

async function ask(text) {
  text = text.trim(); if (!text || busy) return;
  const t = plain(text), names = named(text), p = player(), few = t.split(/\s+/).length;
  if (names.length === 1 && names[0] !== p && (/break ?down|start|sit|tell me about|show/.test(t) || few < 4) && !/compare|\bvs\b|versus|\bor\b|\bover\b/.test(t)) return open(names[0].id);
  add({ t: 'me', text });
  if (/how (is|does|do) .*(score|grade|points?) .*(work|made)|worked out/.test(t)) return void add({ t: 'say', text: RULES });
  if (/^(next|continue|go on|ok|yes)\W*$/.test(t)) return seen(pid) < 6 ? next() : void add({ t: 'end' });
  if (/compare|\bvs\b|versus|\bor\b|\bover\b/.test(t) && names.length) { const b = names.find(q => q !== p); if (b && (names.length === 1 || names.includes(p))) return void add({ t: 'cmp', b: b.id }) }
  if (/\b(start|sit|bench)\b/.test(t) && few < 9 && !names.some(q => q !== p)) { add({ t: 'end' }); return sync() }
  const i = p.stats.findIndex(s => t.includes(plain(s.d.name)));
  if (i >= 0 && few < 7 && !names.some(q => q !== p)) { add({ t: 'stat', i }); return sync() }
  const id = pid, el = add({ t: 'say', text: 'Thinking…' }), msg = logOf(id).at(-1); msg.skip = true;
  const set = v => { el.textContent = msg.text = v };
  busy = true;
  try {
    const sample = await Promise.race([aiReady, new Promise(r => setTimeout(r, 6000, null))]);
    if (!sample) return set(ASK.on ? await askServer(text, [p, ...names], NFL.named(text), logOf(id).slice(0, -2).filter(m => !m.skip && (m.t === 'me' || m.t === 'say')).slice(-4).map(m => ({ me: m.t === 'me', text: m.text }))) : 'Open questions aren’t switched on yet. You can still go stat by stat, compare two players, or type a player’s name.');
    const turns = logOf(id).slice(0, -1).filter(m => !m.skip && (m.t === 'me' || m.t === 'say')).slice(-7, -1).map(m => ({ role: m.t === 'me' ? 'user' : 'assistant', content: m.text }));
    // Roles must alternate, so neighbours from the same side are joined.
    const chat = [];
    for (const m of [{ role: 'user', content: brief([...names, ...named(turns.map(x => x.content).join(' '))], NFL.named(text)) }, ...turns, { role: 'user', content: text }]) chat.at(-1)?.role === m.role ? chat.at(-1).content += '\n\n' + m.content : chat.push(m);
    const r = await sample(chat, { cache: false, onText: v => set(v.text) });
    msg.skip = false; set(r.text.trim() || 'I don’t have an answer for that one.');
  } catch (e) {
    set(e?.code === 'rate_limited' ? 'Too many questions at once. Give it a minute and ask again.' : 'I couldn’t answer that. The stat breakdowns still work.');
  } finally { busy = false }
}
// The chat on team pages and season pages, and on the front page when t is empty. Same analyst, with the team numbers and results in front of it.
async function askTeam(t, text) {
  const log = NFL.logs[t] ??= [], coach = t.startsWith('coach-') ? t.slice(6) : '', box = () => (!t ? view === 'home' : coach ? view === 'headcoach' && arg === coach : PLAYERS[t] ? view === 'player' && mode === 'season' && pid === t : TEAMS[t] ? view === 'oneteam' && arg === t : view === 'person' && arg === t) ? $('#tlog') : null, put = m => { log.push(m); box()?.insertAdjacentHTML('beforeend', NFL.bubble(m)); return m };
  put(['me', text]); const past = log.slice(0, -1).filter(m => m[0] !== 'fact').slice(-6), man = NFL.people.get(t), club = TEAMS[t] ? t : coach || PLAYERS[t]?.team || man?.team, msg = put(['say', 'Thinking…']), set = v => { msg[1] = v; const el = box()?.lastElementChild; if (el) el.textContent = v };
  busy = true;
  try {
    const sample = await Promise.race([aiReady, new Promise(r => setTimeout(r, 6000, null))]);
    if (!sample) return set(ASK.on ? await askServer(text, [...(PLAYERS[t] ? [PLAYERS[t]] : []), ...named(text)], [club, ...NFL.named(text)].filter(Boolean), past.map(([w, c]) => ({ me: w === 'me', text: c }))) : 'Open questions aren’t switched on yet. Type a player or a team to see the numbers one stat at a time.');
    const others = [...new Set([...(man && !PLAYERS[t] ? [man] : []), ...await NFL.people.named(text)])].map(NFL.people.facts).join('\n');
    const talk = [...past, ['me', text]].map(([w, c]) => `${w === 'me' ? 'User' : 'You'}: ${c}`).join('\n');
    const r = await sample([{ role: 'user', content: `${brief(named(text), [...new Set([club, ...NFL.named(text)])].filter(Boolean))}\n${others}\n${TEAMS[t] ? `The user is on the page of the ${NFL.full(t)}.` : coach ? `The user is on the page of ${NFL.people.coachName(coach)}, head coach of the ${NFL.full(coach)}.` : man && !PLAYERS[t] ? `The user is on the page of ${man.name}.` : t ? `The user is on the season page of ${PLAYERS[t].name}.` : 'The user is on the front page.'}\n\nThe conversation so far:\n${talk}\n\nAnswer the last message.` }], { cache: false, onText: v => set(v.text) });
    set(r.text.trim() || 'I don’t have an answer for that one.');
  } catch (e) { set(e?.code === 'rate_limited' ? 'Too many questions at once. Give it a minute and ask again.' : 'I couldn’t answer that. The player and team pages still work.') } finally { busy = false }
}
const factsOf = (p, me = true) => `${p.name} (${p.pos}, ${TEAMS[p.team][0]}, ${fixture(p)}, ${status(p)}${p.actual == null ? '' : `, scored ${p.actual.toFixed(1)}`}${!me ? '' : slotOf(p.id) ? ', in the user’s starting lineup' : mine(p.id) ? ', on the user’s bench' : ''}): ${p.stats.map(s => `${s.d.name} ${s.text} (${rankText(s)})`).join('; ')}. Season through ${NFL.over ? 'Week 18' : NFL.through}: ${NFL.season1(p)}. Advanced: ${DEEP.facts(p)}. Projected ${p.proj.toFixed(1)}, range ${p.low.toFixed(1)} to ${p.high.toFixed(1)}. Score ${p.score}, call: ${callOf(p.score)}.`;
const MANUAL = `You are the analyst on an NFL stats site with a fantasy football section. It covers ${WEEK} of the ${INFO.season} season, with player stats through ${UPTO} and final scores through ${LEAGUE.through}. Answer football questions as football questions, and bring up fantasy only when the user does. Rules: use only what is below. Never add anything from memory, including other injuries, news, weather or results. If asked about a player or team that isn't below, say to open that page with the search at the top. Explain in plain words for someone who may not know the stat. Lead with the answer. At most 80 words, plain text, no markdown or lists. Scoring is one point per catch. The site's score runs from 0 to 100 with 50 as average; 60 and up means start, under 40 means sit.`;
const brief = (extra, clubs = []) => `${MANUAL}
${NFL.order()}
${NFL.tops()}
${clubs.map(NFL.facts).join('\n')}
${view === 'player' ? `The user is on the page of ${player().name}.` : ''}
${[...new Set([...(view === 'player' ? [player()] : []), ...extra, ...MINE.map(i => PLAYERS[i])])].map(p => factsOf(p)).join('\n')}
Top projected scorers by position: ${Object.keys(GROUP).map(k => `${k}: ${READY.filter(p => p.pos === k && p.rank < 9).sort((a, b) => a.rank - b.rank).map(p => `${p.name} ${p.proj.toFixed(1)}`).join(', ')}`).join('. ')}.`;

/* ---------- Pages ---------- */
const crumbs = (a, b) => `<div class="head"><div class="w"><h1>${a}</h1><p>${b}</p></div></div>`;
const LOG = { QB: ['Wk', 'Opp', 'Cmp', 'Att', 'Yds', 'TD', 'Int', 'Rush yds', 'Rush TD', 'Points'], x: ['Wk', 'Opp', 'Snap %', 'Carries', 'Rush yds', 'Targets', 'Catches', 'Rec yds', 'TD', 'Points'] };
function gameLog(p) {
  const all = POINTS[p.pos], pct = v => all.filter(x => x < v).length / all.length;
  return `<div class="scroll"><table class="t log"><thead><tr>${(LOG[p.pos] || LOG.x).map((h, i) => `<th scope="col" class="${i === 1 ? 'l' : ''}">${h}</th>`).join('')}</tr></thead><tbody>${[...p.log].reverse().map(g => `<tr>${g.map((v, i) => i === g.length - 1 ? `<td>${chip(grade(pct(v)), v.toFixed(1))}</td>` : `<td class="${i === 1 ? 'l' : ''}">${v ?? '–'}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}
// Points in every game, drawn as a route that ends at the latest one.
// Season points by default, or any other number per game.
function season(p, log = p.log, dp = 1) {
  const v = log.map(g => g.at(-1)), top = Math.max(...v, 10) * 1.12, m = avg(v), x = i => v.length < 2 ? 50 : 2 + 94 * i / (v.length - 1), y = q => 100 - 100 * Math.max(0, q) / top, best = v.indexOf(Math.max(...v));
  return `<div class="season" role="img" aria-label="By week: ${log.map(g => `week ${g[0]}, ${g.at(-1).toFixed(dp)}`).join('; ')}"><svg viewBox="0 0 100 100" preserveAspectRatio="none"><line x1="0" x2="100" y1="${y(m)}" y2="${y(m)}" class="avg"/><polyline points="${v.map((q, i) => `${x(i)},${y(q)}`).join(' ')}"/></svg>${v.map((q, i) => `<i class="${i === v.length - 1 ? 'end' : ''}" style="left:${x(i)}%;top:${y(q)}%" title="Week ${log[i][0]} ${log[i][1]}: ${q.toFixed(dp)}">${i === best || i === v.length - 1 ? `<b>${q.toFixed(dp)}</b>` : ''}</i>`).join('')}</div><p class="weeks"><span>Week ${log[0][0]}</span><span>Dashed line: average, ${m.toFixed(dp)}</span><span>Week ${log.at(-1)[0]}</span></p>`;
}
const PAGES = {};
/* Two players side by side, shared by the home page and the player pages: a split screen, then a bar for each stat. */
const half = p => `<a class="half" href="#player-${p.id}" style="${team2(p)}"><em aria-hidden="true">${p.score}</em>${photo(p, 1)}<span><b>${last(p)}</b>${p.team} ${versus(p)}<br>${status(p).replace(' ET', '')}</span></a>`;
const arena = (a, b) => `<div class="arena">${half(a)}${half(b)}</div>`;
const tale = (a, b) => {
  const val = (win, t) => `<b class="${win ? 'win' : ''}">${t}</b>`, bar = (win, w) => `<i class="${win ? 'win' : ''}" style="--w:${6 + 94 * w}%"></i>`, top = Math.max(a.proj, b.proj, 1);
  const row = (name, x, y, xs, ys) => `<div class="versus">${val(x >= y, xs)}<span>${name}<u>${bar(x >= y, x)}${bar(y >= x, y)}</u></span>${val(y >= x, ys)}</div>`, same = a.pos === b.pos, text = q => q.text.replace(' pts', '');
  return `<div class="marks"><b>${a.score}</b><span>${BRAND.score}</span><b>${b.score}</b></div>${row('Projected points', a.proj / top, b.proj / top, a.proj.toFixed(1), b.proj.toFixed(1))}
    ${same ? a.stats.map((q, i) => row(q.d.name, q.pct, b.stats[i].pct, text(q), text(b.stats[i]))).join('') : ''}<p class="cap">${same ? '' : 'Different positions, so go by projected points.'}</p>`;
};
const faceoff = (a, b) => { const far = Math.abs(a.proj - b.proj), w = a.proj > b.proj ? a : b;
  return `${arena(a, b)}<div class="tale"><h2>${last(a)} or ${last(b)}?</h2><p>${far < .05 ? 'They project the same.' : `${last(w)} projects ${far.toFixed(1)} points higher.`}</p>${tale(a, b)}</div><div class="by2">${credit(b)}</div>` };
PAGES.player = () => {
  if (mode === 'season') return NFL.profile(player()) + DEEP.section(player(), true);
  const p = player(), s = slotOf(p.id), r = rivalFor(p), c = playing(p);
  const rival = PLAYERS[st.versus[pid]] || r || READY.filter(q => q.pos === p.pos && q !== p).sort((a, b) => Math.abs(a.proj - p.proj) - Math.abs(b.proj - p.proj))[0];
  const facts = [[p.ppg.toFixed(1), 'Points per game'], [avg(p.form).toFixed(1), `Last ${p.form.length} games`], !p.out && [p.pos + p.rank, `${WEEK} rank`], p.actual != null && [p.actual.toFixed(1), `${WEEK} points`]].filter(Boolean);
  return `<div class="hero" style="${team2(p)}"><div class="w"><em aria-hidden="true">${OFFICIAL ? crestOf(p.team, 1) : p.score}</em><div class="pic">${photo(p, 1)}</div>
    <div class="name"><p>${ONE[p.pos]}, ${TEAMS[p.team][0]}${mine(p.id) ? s ? ' <b>In your lineup</b>' : ' <b>On your bench</b>' : ''}</p><h1>${p.name}</h1><p>${cap(fixture(p))}, ${status(p)}</p></div>
    <div class="call"><h2>${c} <a href="#about">${BRAND.score}</a></h2>${route(p)}
      <div class="exp"><p><b>${p.proj.toFixed(1)}</b> projected points${p.out ? ' if he played' : ''}</p>${range(p)}</div></div></div>
    <div class="facts"><dl class="w">${facts.map(([v, k]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl></div></div>${NFL.tabs(p, 'fantasy')}
  <div class="w duo"><section aria-labelledby="h-six"><div class="bar"><h2 id="h-six">The six stats</h2></div>
      <table class="t six" id="six"><thead><tr><th scope="col" class="l">Stat</th><th scope="col">Value</th><th scope="col">Rank</th><th scope="col" class="l build">Score, from 50</th></tr></thead><tbody>
      ${p.stats.map((x, i) => { const a = p.path[i], b = p.path[i + 1]; return `<tr data-i="${i}"><th scope="row" class="l"><button data-do="step" data-i="${i}">${x.d.name}</button><small>${x.span}</small></th><td class="v">${x.text}</td><td>${chip(x.g, x.rank, `${WORD[x.g]}: ${rankText(x)}`)}</td><td class="build"><div><i class="mid"></i><i class="${b < a ? 'dn' : 'up'}" style="left:${Math.min(a, b)}%;width:${Math.abs(b - a)}%"></i><span style="left:${Math.max(a, b)}%">${signed(x.add)}</span></div></td></tr>` }).join('')}</tbody></table>
      ${KEY}
      <div class="glog"><div class="bar"><h2>Points by week</h2></div>${season(p)}<div class="bar"><h2>Game log</h2></div>${gameLog(p)}${credit(p)}</div></section>
    <section id="analyst" aria-label="Analyst chat"><header><h2>${last(p)}, stat by stat</h2></header>
      <div id="log" role="log">${logOf(pid).map(m => ENTRY[m.t](m, p)).join('')}</div>
      <div id="dock"><div id="chips"></div><form id="ask"><label class="vh" for="q">Ask about ${p.name}</label><input id="q" autocomplete="off" maxlength="300" placeholder="Ask about ${last(p)} or any player"><button class="btn dark">Ask</button></form></div></section></div>
  ${DEEP.section(p)}
  <section class="cmp"><div class="w"><h2><label for="other">Compare with</label></h2><select id="other">${READY.filter(q => q !== p && q.pos === p.pos).sort((a, b) => a.rank - b.rank).map(q => `<option value="${q.id}" ${q === rival ? 'selected' : ''}>${q.name}, ${q.team}</option>`).join('')}</select></div><div class="face" id="duel">${faceoff(p, rival)}</div></section>`;
};

// Tables sort by the clicked heading. Each column: key, label, value for sorting, cell, and optional class.
const sorted = (rows, cols, [k, dir]) => { const c = cols.find(c => c[0] === k) || cols[2]; return [...rows].sort((a, b) => { const x = c[2](a), y = c[2](b); return dir * (typeof x === 'string' ? x.localeCompare(y) : x - y) }) };
const grid = (name, rows, cols, attrs = () => '', most = 1e4) => { const [k, dir] = st.sort[name] ??= ['c0', -1], cut = st.full ? rows.length : most;
  return `<div class="scroll"><table class="t big" data-t="${name}"><thead><tr><th scope="col" class="no">#</th>${cols.map(c => `<th scope="col" class="${c[4] || ''}" ${k === c[0] ? `aria-sort="${dir < 0 ? 'descending' : 'ascending'}"` : ''}><button data-do="sort" data-t="${name}" data-k="${c[0]}">${c[1]}</button></th>`).join('')}</tr></thead><tbody>${sorted(rows, cols, st.sort[name]).slice(0, cut).map((r, i) => `<tr ${attrs(r)}><td class="no">${i + 1}</td>${cols.map(c => `<td class="${c[4] || ''}">${c[3](r)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>${rows.length > cut ? `<button class="btn full" data-do="full">Show all ${rows.length}</button>` : ''}` };
const SHORT = { snaps: 'Snaps', share: 'Share', eff: 'Eff.', red: 'Red zone', outlook: 'Team pts', form: 'Form' };
// Tiers put the breaks where they leave the players inside each tier closest together on expected points.
function tiers(v, k) {
  const n = v.length, sum = [0], sq = [0]; v.forEach((x, i) => { sum.push(sum[i] + x); sq.push(sq[i] + x * x) });
  const cost = (i, j) => sq[j] - sq[i] - (sum[j] - sum[i]) ** 2 / (j - i);
  let best = v.map((_, j) => [cost(0, j + 1), [0]]);
  for (let t = 1; t < Math.min(k, n); t++) best = best.map((b, j) => { let m = b; for (let i = t; i <= j; i++) { const c = best[i - 1][0] + cost(i, j + 1); if (c < m[0] - 1e-9) m = [c, [...best[i - 1][1], i]] } return m });
  return best[n - 1][1];
}
const when = p => status(p).replace(' ET', '');
const rung = (p, i, act = '') => `<li class="${mine(p.id) && i != null ? 'mine' : ''}"><b class="n">${i == null ? p.pos : i + 1}</b>${tag(p)}<div class="id">${link(p)}<small>${p.pos}, ${p.team} ${versus(p)}${mine(p.id) && i != null ? ', your team' : ''}</small><small>${when(p)}</small></div>
  <div class="bits" role="img" aria-label="${p.stats.map(s => `${s.d.name} ${s.text}, ${WORD[s.g].toLowerCase()}`).join('; ')}">${p.stats.map(s => `<span class="b${s.g}"><i></i>${s.text.replace(' pts', '')}<small>${SHORT[s.d.id] || s.d.name}</small></span>`).join('')}</div><p class="pts"><b>${p.proj.toFixed(1)}</b><small>projected</small></p>${scoreChip(p)}${act}</li>`;
function ladder(rows) {
  const l = [...rows].sort((a, b) => b.proj - a.proj), at = tiers(l.map(p => p.proj), clamp(Math.round(l.length / 7), 3, 9)), cut = st.full ? l.length : Math.min(l.length, 30);
  return `${at.map((a, t) => { const z = at[t + 1] ?? l.length, from = a, to = Math.min(z, cut); return from >= to ? '' : `<section class="tier"><h2>Tier ${t + 1}<small>${l[z - 1].proj.toFixed(1)} to ${l[a].proj.toFixed(1)} projected points</small></h2><ol>${l.slice(from, to).map((p, i) => rung(p, from + i)).join('')}</ol></section>` }).join('')}${cut < l.length ? `<button class="btn full" data-do="full">Show all ${l.length} players</button>` : ''}`;
}
PAGES.rankings = pos => {
  const flex = !GROUP[pos], rows = READY.filter(p => flex ? p.pos !== 'QB' : p.pos === pos);
  const cols = [['name', 'Player', p => p.name, p => who(p, `${p.pos}, ${p.team}${mine(p.id) ? ', your team' : ''}`), 'l stick'], ['opp', 'Opponent', p => foe(p), p => `${versus(p)}<small>${status(p).replace(' ET', '<span class="et"> ET</span>').replace(', ' + p.injury?.toLowerCase(), `<br>${p.injury}`)}</small>`, 'l'],
    ['proj', 'Proj<span class="et">ected</span>', p => p.proj, p => `<b class="fig">${p.proj.toFixed(1)}</b>`], ['score', 'Score', p => p.score, scoreChip],
    ...[0, 1, 2, 3, 4, 5].map(i => { const d = STATS[flex ? 'WR' : pos][i]; return ['s' + i, flex ? SHORT[d.id] : d.name, p => flex ? p.stats[i].pct : p.stats[i].v, p => chip(p.stats[i].g, p.stats[i].text, `${p.stats[i].d.name}: ${rankText(p.stats[i])}`)] })];
  return `<div class="rhead"><div class="w"><h1>${WEEK} rankings</h1><div class="tabs" role="group" aria-label="Position">${['flex', 'QB', 'RB', 'WR', 'TE'].map(k => `<a href="#rankings-${k.toLowerCase()}" ${k === (flex ? 'flex' : pos) ? 'aria-current="true"' : ''}><span>${k === 'flex' ? 'Flex' : k}</span></a>`).join('')}</div></div></div>
    <div class="w"><div class="views" role="group" aria-label="View">${[['', 'Tiers'], ['1', 'Six stats'], ['adv', 'Advanced']].map(([k, t]) => `<button data-do="view" data-b="${k}" aria-pressed="${(st.table || '') === k}">${t}</button>`).join('')}<p>${rows.length} players<span class="et">, PPR scoring</span></p></div>
    ${st.table === 'adv' ? `<p class="how">${UPTO.replace('Week ', 'Weeks 1 to ')}. Colors show rank at the position. Grey numbers aren’t ranked.</p>${grid('adv', rows, [cols[0], ['proj', 'Proj<span class="et">ected</span>', p => p.proj, p => `<b class="fig">${p.proj.toFixed(1)}</b>`], ...DEEP.columns(flex ? 'flex' : pos)], p => mine(p.id) ? 'class="mine"' : '')}${KEY}` : st.table ? grid('rankings', rows, cols, p => mine(p.id) ? 'class="mine"' : '') + KEY : ladder(rows)}<p class="note">Stats through ${UPTO}. Players ruled out are not listed. ${flex && st.table === '1' ? 'Eff. is yards per pass play for receivers and tight ends, success rate for backs. ' : ''}<a href="#about">How the score and projections work</a></p></div>`;
};
const OPP = {}; for (const g of Object.values(GAMES)) { OPP[g.away] = 'at ' + g.home; OPP[g.home] = 'vs ' + g.away }
const foeOf = t => OPP[t].slice(3), easy = (t, pos) => { const v = Object.values(ALLOWED[pos]), r = 1 + v.filter(x => x > ALLOWED[pos][t]).length; return { r, pct: 1 - (r - 1) / (v.length - 1), v: ALLOWED[pos][t] } };
const soft = p => easy(foe(p), p.pos), most = r => r === 1 ? 'the most' : `${nth(r)} most`;
// Players whose games are still to come, or everyone once a position has nobody left.
const fresh = pos => { const all = READY.filter(p => p.pos === pos), open = all.filter(p => !locked(p)); return open.length ? open : all };
const best = pos => fresh(pos).filter(p => p.rank < 40).sort((a, b) => soft(a).r - soft(b).r || b.proj - a.proj);
const easyOnes = (k, n = 4) => { const l = best(k).filter(p => soft(p).r <= 16).slice(0, n); return l.length ? `<table class="t">${l.map(p => `<tr><td class="l">${who(p, `${versus(p)}, ${status(p)}`)}</td><td>${chip(grade(soft(p).pct), nth(soft(p).r), 'Rank among 32 defenses, easiest first')}</td></tr>`).join('')}</table>` : '<p class="how">None left this week.</p>' };
PAGES.matchups = () => {
  const gameFor = t => Object.values(GAMES).find(g => g.away === t || g.home === t), all = ['QB', 'RB', 'WR', 'TE'];
  const cols = [['team', 'Defense', t => NFL.name(t), t => `<span class="def" style="${team2({ team: t })}"><b>${NFL.name(t)}</b><small>${OPP[t]}<span class="et">, ${clockOf(gameFor(t))}</span></small></span>`, 'l'],
    ...all.map(k => [k, k, t => ALLOWED[k][t], t => { const e = easy(t, k); return chip(grade(e.pct), e.v.toFixed(1), `${nth(e.r)} easiest of 32`) }])];
  return crumbs('Matchups', `Fantasy points allowed over each defense’s last six games.`) +
    `<div class="w allw"><h2>Best matchups</h2><div class="quad4">${all.map(k => `<section><h3>${cap(GROUP[k])}</h3>${easyOnes(k)}</section>`).join('')}</div>
    <h2>Points allowed per game</h2>${grid('matchups', Object.keys(ALLOWED.QB).filter(t => OPP[t]), cols)}<p class="key">${chip(1, 'Easiest')}${chip(3, 'Middle')}${chip(5, 'Hardest')}<span>for the offense</span></p><p class="note">In our tests, matchups said very little about how a player will do, so they don’t count in the score. Use them to break ties.</p></div>`;
};
const myTotal = () => sum(starters().map(i => madeOf(PLAYERS[i]))), foeTotal = () => sum(RIVALS.map(i => madeOf(PLAYERS[i])));
const finish = ids => sum(ids.map(i => PLAYERS[i]).map(p => p.actual ?? (p.out ? 0 : p.proj)));
const headToHead = () => { const a = +myTotal().toFixed(1), b = +foeTotal().toFixed(1);
  return `<div class="h2h"><div class="${a >= b ? 'lead' : ''}"><span>Your team</span><b>${a.toFixed(1)}</b></div><div class="${b > a ? 'lead' : ''}"><span>${RIVAL}</span><b>${b.toFixed(1)}</b></div><i style="width:${a + b ? 100 * a / (a + b) : 50}%"></i></div><p class="cap">Finished games only. Projected final: ${finish(starters()).toFixed(1)} to ${finish(RIVALS).toFixed(1)}.</p>` };
PAGES.team = () => {
  const ours = starters().map(i => PLAYERS[i]), theirs = RIVALS.map(i => PLAYERS[i]), worth = p => p.actual ?? (p.out ? 0 : p.proj);
  const cell = p => `<div class="man"><div>${link(p)}<small>${p.team} ${versus(p)}<br>${when(p)}</small></div><p class="pts ${p.actual == null ? 'soon' : ''}"><b>${worth(p).toFixed(1)}</b><small>${p.actual == null ? 'projected' : 'points'}</small></p></div>`;
  const bench = p => { const r = rivalFor(p); return rung(p, null, r ? `<button class="btn" data-do="swap" data-in="${p.id}" aria-label="Start ${p.name} over ${r.name}">Start over ${last(r)} <small>${signed(p.proj - r.proj, 1)}</small></button>` : `<small class="none">${locked(p) ? 'Locked' : 'No open spot'}</small>`) };
  return crumbs('My lineup', `${WEEK} vs. ${RIVAL}. Sample teams, real players and stats.`) +
    `<div class="w lineups">${headToHead()}<h2>Starters</h2>
    <ol class="pairs">${SLOTS.map((s, i) => `<li>${cell(ours[i])}<b>${s.label}</b>${cell(theirs[i])}</li>`).join('')}</ol>
    <h2>Bench</h2><div class="tier bench"><ol>${MINE.filter(i => !slotOf(i)).map(i => bench(PLAYERS[i])).join('')}</ol></div>
    <p class="note">Players lock at kickoff. <a class="more" href="#scores-all">See all scores</a></p></div>`;
};
/* Fantasy front page. Headlines are written from the numbers, so each one can be checked on the player's page. */
function stories(lead) {
  const used = new Set(), out = [];
  const take = (list, i, head, text) => { const p = list.find(p => !used.has(p.id)); if (p) { used.add(p.id); out.push([p, i, head(p), text(p)]) } };
  const by = (pos, i) => READY.filter(p => p.pos === pos && p.stats[i].rank <= 5).sort((a, b) => locked(a) - locked(b) || a.stats[i].rank - b.stats[i].rank || b.proj - a.proj);
  const recent = p => avg(p.form.slice(-3)), swing = p => recent(p) - p.ppg;
  for (const p of lead) used.add(p.id);
  take(by('TE', 1), 1, p => `${NFL.name(p.team)} send ${p.stats[1].text} of their targets to ${last(p)}`, p => p.stats[1].rank === 1 ? 'No tight end has a bigger share.' : `He ranks ${rankText(p.stats[1])} tight ends in target share.`);
  take(READY.filter(p => p.log.length > 8).sort((a, b) => swing(b) - swing(a)), 5, p => `${last(p)} averaging ${recent(p).toFixed(1)} points over last three games`, p => `His season average is ${p.ppg.toFixed(1)}.`);
  take(READY.filter(p => p.ppg > 11 && p.log.length > 8).sort((a, b) => swing(a) - swing(b)), 5, p => `${last(p)} slumps to ${recent(p).toFixed(1)} points a game`, p => `That’s his average over the last three, down from ${p.ppg.toFixed(1)} for the season. ${{ Start: 'He still grades as a start.', Sit: 'He grades as a sit.', 'Toss-up': 'He grades as a toss-up.' }[callOf(p.score)]}`);
  take(by('WR', 3), 3, p => `${last(p)} sees ${p.stats[3].text} red zone targets in ${p.form.length} games`, p => `That ranks ${rankText(p.stats[3])} receivers.`);
  take(best('RB').filter(p => !locked(p) && soft(p).r <= 8), 4, p => `${last(p)} draws a soft ${NFL.name(foe(p))} run defense`, p => `The ${NFL.name(foe(p))} allow ${soft(p).v.toFixed(1)} fantasy points a game to backs, ${most(soft(p).r)} in the league.`);
  take(by('RB', 1), 1, p => `${last(p)} handles ${p.stats[1].text} of ${NFL.name(p.team)} backfield work`, p => `That’s carries and targets over his last ${p.form.length} games, ${rankText(p.stats[1])} backs.`);
  take(by('QB', 1), 1, p => `${last(p)} adds ${p.stats[1].text} rushing yards a game`, p => `That ranks ${rankText(p.stats[1])} quarterbacks and is worth ${(p.stats[1].v / 10).toFixed(1)} points before he throws a pass.`);
  return out;
}
/* It opens on the hardest choice of the week: two players at one position whose expected points and
   scores are closest. Once you have set a lineup it is the hardest choice in yours. */
const CUT = { QB: 12, RB: 24, WR: 24, TE: 12 }, SKIP = ['ashton-jeanty']; // SKIP: never lead with these players.
const gap = (a, b) => Math.abs(a.proj - b.proj) + Math.abs(a.score - b.score) / 10 + (a.rank + b.rank) / CUT[a.pos] / 4;
function opener() {
  const lead = p => face(p) && !SKIP.includes(p.id), close = l => l.sort((x, y) => gap(...x) - gap(...y))[0];
  const own = store.get('lineup-2026') ? close(MINE.map(i => PLAYERS[i]).filter(p => !slotOf(p.id) && !p.out && lead(p)).map(p => [rivalFor(p), p]).filter(([q]) => q && !q.out && lead(q))) : null;
  if (own) return [...own, true];
  const all = READY.filter(p => p.rank <= CUT[p.pos] && lead(p)), pairs = l => l.flatMap((a, i) => l.slice(i + 1).filter(b => b.pos === a.pos).map(b => [a, b]));
  return [...(close(pairs(all.filter(p => !locked(p)))) || close(pairs(all))), false]; // late in the week there may be no open pair left, so look back
}
PAGES.fantasy = () => {
  const [a, b, own] = opener(), news = stories([a, b]), top = pos => READY.filter(q => q.pos === pos).sort((a, b) => a.rank - b.rank).slice(0, 5), todo = MINE.map(i => PLAYERS[i]).filter(q => !locked(q) && !q.out);
  const lean = b.proj > a.proj ? b : a, far = Math.abs(a.proj - b.proj), past = locked(a) && locked(b);
  const card = (q, i) => `<li><b>${i + 1}</b>${tag(q)}<span>${link(q)}<small>${versus(q)}, ${when(q)}</small></span><strong>${q.proj.toFixed(1)}</strong></li>`;
  const piece = ([q, i, h, t]) => `<article class="piece"><div><h3><a href="#player-${q.id}">${h}</a></h3><p>${t}</p><small>${q.name}, ${q.pos}, ${q.team} ${chip(q.stats[i].g, q.stats[i].text)}</small></div></article>`;
  return `<section class="asktop"><form id="askhome" class="w"><h1><label for="qh">Who should I start?</label></h1><div><input id="qh" autocomplete="off" maxlength="300" placeholder="Name a player or two"><button class="btn go">Ask</button></div></form></section>
    <section class="face">${arena(a, b)}
      <div class="tale"><h2>${last(a)} or ${last(b)}?</h2><p>${own ? 'The hardest call in your lineup' : `One of the closest calls of ${WEEK}`}. ${far < .05 ? `Both ${past ? 'projected' : 'project'} for ${a.proj.toFixed(1)} points.` : `${last(lean)} ${past ? 'had' : 'has'} the edge by ${far.toFixed(1)} projected points.`}</p>
        ${tale(a, b)}<button class="btn go" data-do="face" data-a="${a.id}" data-b="${b.id}">Break it down</button></div>
      <div class="by2">${credit(a)}${credit(b)}</div></section>
    <div class="w tops">${Object.keys(GROUP).sort((a, b) => 'QRWT'.indexOf(a[0]) - 'QRWT'.indexOf(b[0])).map(k => `<section><div class="bar"><h2>Top ${GROUP[k]}</h2><a class="more" href="#rankings-${k.toLowerCase()}">See all</a></div><ol class="ten">${top(k).map(card).join('')}</ol></section>`).join('')}</div>
    <div class="band"><div class="w front"><div class="pieces"><div class="bar"><h2>Trends</h2><small>Through ${UPTO}</small></div>${news.slice(0, 6).map(piece).join('')}</div>
    <aside>${todo.length ? `<h2>Still to play</h2><table class="t">${todo.map(q => `<tr><td class="l">${who(q, `${versus(q)}, ${status(q)}`)}</td><td>${q.proj.toFixed(1)}</td><td>${scoreChip(q)}</td></tr>`).join('')}</table>` : ''}
      <h2>My lineup</h2>${headToHead()}<a class="more" href="#team">Full lineup</a></aside></div></div>
  <div class="w two"><div class="bar"><h2>Best matchups</h2><a class="more" href="#matchups">See all</a></div><div class="quad4">${['QB', 'RB', 'WR', 'TE'].map(k => `<section><h3>${cap(GROUP[k])}</h3>${easyOnes(k, 3)}</section>`).join('')}</div></div>`;
};
PAGES.report = id => NFL.game(id);
PAGES.about = () => crumbs('How the score works', `The ${BRAND.score} is our own calculation, from 0 to 100.`) + `<div class="w prose"><p>${RULES.replace('\n\n', '</p><p>')}</p><h2>The six stats and what they can add or take away</h2><div class="scroll"><table class="t"><thead><tr><th class="l">Position</th><th class="l">Stats, with the most points each can move the score</th></tr></thead>${Object.keys(GROUP).map(k => `<tr><td class="l">${ONE[k]}</td><td class="l wrap">${STATS[k].map((d, i) => `${d.name} ${WEIGHTS[k][i]}`).join(', ')}</td></tr>`).join('')}</table></div>
  <h2>Where the data comes from</h2><p>Stats, plays and injury reports come from <a href="https://github.com/nflverse/nflverse-data">nflverse</a> under CC BY 4.0. Snap counts come from Pro Football Reference via nflverse. Drops, blitzes, contested catches and risky throws were charted by <a href="https://ftndata.com">FTN Data</a>, via nflverse, under CC BY-SA 4.0, and our advanced stats file is shared under the same license. The six stats run through ${UPTO} of ${INFO.season}, and scores run through ${INFO.scores}. The injury report is refreshed every morning, so it can miss news from the same day. Check it again before you set a real lineup.</p><h2>Game photos</h2><p>These come from Wikimedia Commons and are free to use with credit. Each one is cropped to 16:9.</p><ul class="shots">${Object.values(SCENES).map(f => `<li>${esc(f.what)}. <a href="${f.page}">${esc(f.by)}</a>, <a href="${f.terms}">${f.license}</a></li>`).join('')}</ul>${OFFICIAL ? `<h2>Logos and headshots</h2><p>${OFFICIAL.note}</p>` : `<h2 id="credits">Photo credits</h2><p>The photos come from Wikimedia Commons and are free to use with credit. Each one is cropped to the same shape, with the background removed. Some show a player with a former team or in college. Players without a free photo get a jersey in team colors.</p><ul class="credits">${Object.entries(PHOTOS).filter(([i]) => PLAYERS[i]).map(([i, f]) => `<li>${link(PLAYERS[i])}: <a href="${f.page}">${esc(f.by)}</a>, ${f.terms ? `<a href="${f.terms}">${f.license}</a>` : f.license}</li>`).join('')}</ul>`}</div>`;

function swap(inn) {
  const q = PLAYERS[inn], r = rivalFor(q); if (!r || slotOf(inn)) return;
  st.lineup[slotOf(r.id).id] = inn; store.set('lineup-2026', st.lineup); strip();
  if (fantasyPlayer()) { logOf(pid).push({ t: 'say', text: `${q.name} is in and ${r.name} goes to the bench. Projected total: ${signed(q.proj - r.proj, 1)}.` }); draw(); reveal($('#log').lastElementChild) }
  else { draw(); $(`#page a[href="#player-${inn}"]`)?.focus() }
}

/* ---------- Score bar ---------- */
const order = g => g.final ? 2 : waiting(g) ? 1 : 0;
function cell(id, g) {
  const side = (t, i) => `<span class="${g.final && g.score[i] < g.score[1 - i] ? 'lost' : ''}"><b>${OFFICIAL ? crestOf(t) : ''}${t}</b>${g.score ? `<b>${g.score[i]}</b>` : ''}</span>`, c = clockOf(g).replace(' ET', '');
  return `<button data-do="game" data-b="${id}" aria-label="${TEAMS[g.away][0]} ${g.score?.[0] ?? ''} at ${TEAMS[g.home][0]} ${g.score?.[1] ?? ''}, ${c}"><em>${c}</em>${side(g.away, 0)}${side(g.home, 1)}</button>`;
}
const strip = () => { $('#strip').innerHTML = NFL.games(NFL.week).map(g => [g.id, { ...g, time: `${g.time} ET`, final: g.final && (g.ot ? 'Final/OT' : 'Final') }]).sort(([, a], [, b]) => order(a) - order(b) || (a.kick < b.kick ? -1 : 1)).map(([id, g]) => cell(id, g)).join('') };

/* ---------- Routing, search, start ---------- */
let view = 'home', arg = '', clubTab = '', mode = 'season'; // mode: which tab of a player page is open
// Late in a season, new leagues are for the next one.
const leagues = makeLeagues({ $, esc, photo, team2, nth, chip, last, calm, GROUP, PLAYERS, SEASON: `Weeks 1 to ${INFO.week - 1} of ${INFO.season}`, store, crumbs, go: h => go(h), draw: () => { if (view === 'leagues') draw() }, show: () => show(), season: INFO.season + (INFO.week > 12 ? 1 : 0) });
PAGES.leagues = leagues.view;
// Names and numbers of the full rosters arrive after the page. Show them where they are wanted, but never under someone's typing.
function redraw(what, t) {
  if (what === 'game' ? view !== 'report' || arg !== t : what === 'names' ? !['home', 'stats', 'scores', 'report', 'oneteam', 'person'].includes(view) : view !== 'person' || NFL.people.get(arg)?.team !== t) return;
  if (/INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName) && $('#page').contains(document.activeElement)) return;
  const y = scrollY; draw(); scrollTo(0, y);
}
const NFL = makeNFL({ $, esc, photo, team2, face, chip, grade, nth, cap, signed, crumbs, grid, st, PLAYERS, SKIP, waiting, credit, last, GROUP, ONE, season, LOG, store, redraw, closeCall: () => opener() });
Object.assign(PAGES, { person: NFL.people.person, news: NFL.news, headcoach: NFL.people.coach, home: NFL.home, scores: NFL.scores, standings: NFL.standings, playoffs: NFL.playoffs, index: () => morePage(), stats: NFL.stats, teams: NFL.teams, oneteam: t => NFL.club(t, clubTab), injuries: NFL.injuries.page });
const BIGPLAY = makeBig({ $, NFL, calm });
PAGES.play = id => BIGPLAY.own(id) ? BIGPLAY.page() : crumbs('This play has moved on', '<a href="#scores-all">All scores</a>') + '<div class="w"><p class="none">The big play changes every week. The game reports keep the plays that decided each game.</p></div>';
if (POWERS.length) PAGES.power = makePower({ esc, team2, crumbs, PLAYERS, NFL });
/* The map of the site: every section with its pages. The menus, the row of links on top of a section, the More page and the footer all read it.
   A page shows up here once it exists in PAGES. */
const SECTIONS = [
  ['news', 'News', [['news', 'Latest', 'Reports from every game'], ['power', 'Power rankings', 'All 32 teams, ranked weekly'], ['injuries', 'Injuries', 'Who is out and who is in doubt']]],
  ['scores-all', 'Scores', []],
  ['standings', 'Standings', [['standings', 'Division', 'All eight divisions'], ['standings-conference', 'Conference', 'AFC and NFC in seed order'], ['standings-league', 'League', 'All 32 teams in one table']]],
  ['stats', 'Stats', [['stats', 'Leaders', 'The top five in every category'], ['stats-passing', 'Players', 'Passing, rushing, receiving, defense, kicking'], ['stats-teams', 'Teams', 'All 32 teams ranked'], ['stats-coaches', 'Coaches', 'Records and tendencies']]],
  ['teams', 'Teams', []],
  ['fantasy', 'Fantasy', [['fantasy', 'Start or sit', 'The closest calls of the week'], ['rankings', 'Rankings', 'Projected points by position'], ['matchups', 'Matchups', 'Which defenses give up points'], ['team', 'My lineup', 'Set your starters'], ['leagues', 'Leagues', 'Draft and play with friends']]],
  ['playoffs', 'Playoffs', NFL.views.map(([h, t]) => [h, h === 'playoffs-picture' && !NFL.over ? 'Playoff picture' : t, { playoffs: 'Pick winners through to the champion', 'playoffs-season': 'Play out the rest of the season', 'playoffs-picture': NFL.over ? 'The full bracket' : 'Who is in and who is out' }[h]])],
].map(([h, t, l]) => [h, t, l.filter(([k]) => PAGES[k.split('-')[0]])]);
const FANTASY = SECTIONS.find(s => s[0] === 'fantasy')[2], KINDS5 = ['passing', 'rushing', 'receiving', 'defense', 'kicking'];
const fantasyPlayer = () => view === 'player' && mode === 'fantasy', isFantasy = () => FANTASY.some(([k]) => k === view) || fantasyPlayer();
// The section a page belongs to, and which of its pages is open.
const section = () => isFantasy() ? 'fantasy' : ['report', 'scores', 'play'].includes(view) ? 'scores-all' : ['oneteam', 'headcoach', 'person', 'player', 'teams'].includes(view) ? 'teams' : ['power', 'injuries', 'news'].includes(view) ? 'news' : view;
const pageKey = () => view === 'stats' ? KINDS5.includes(arg) ? 'stats-passing' : arg ? 'stats-' + arg : 'stats' : ['standings', 'playoffs'].includes(view) && arg ? `${view}-${arg}` : view;
const fanbar = () => { const [h, t, l] = SECTIONS.find(s => s[0] === section()) || [], on = pageKey(); if (!l || l.length < 2 || section() === 'teams') return '';
  return `<div class="sub" role="group" aria-label="${t} pages"><div class="w"><b>${t}</b>${l.map(([k, n]) => `<a href="#${k}" ${k === on ? 'aria-current="page"' : ''}>${n}</a>`).join('')}</div></div>${isFantasy() && NFL.over ? `<p class="w done">The fantasy season is over. These are the final numbers from ${WEEK}.</p>` : ''}` };
// The panels under the menu on wide screens.
const weekGrid = () => `<p class="wk18">${Array.from({ length: 18 }, (_, i) => `<a href="#scores-${i + 1}" aria-label="Week ${i + 1}" ${i + 1 === NFL.week ? 'class="now"' : ''}>${i + 1}</a>`).join('')}</p>`;
const drop = ([h, t, l]) => h === 'teams' ? `<div class="drop wide3"><div>${Object.entries(NFL.DIVS).map(([d, c]) => `<section><h3>${d}</h3>${[...c].sort((a, b) => NFL.name(a) < NFL.name(b) ? -1 : 1).map(k => `<a href="#team-${k.toLowerCase()}">${NFL.badge(k)}${NFL.name(k)}</a>`).join('')}</section>`).join('')}</div></div>`
  : h === 'scores-all' ? `<div class="drop">${[[`scores-${NFL.week}`, NFL.wkName(NFL.week), 'This week’s games'], ...(NFL.show < NFL.week ? [[`scores-${NFL.show}`, NFL.wkName(NFL.show), 'Final scores and reports']] : [])].map(dropLink).join('')}<h3>Every week</h3>${weekGrid()}</div>` : l.length > 1 ? `<div class="drop">${l.map(dropLink).join('')}</div>` : '';
const dropLink = ([h, t, d]) => `<a href="#${h}"><b>${t}</b><small>${d}</small></a>`;
const menus = () => document.querySelectorAll('nav .nv').forEach(el => { el.querySelector('.drop')?.remove(); const s = SECTIONS.find(s => '#' + s[0] === el.firstElementChild.hash); if (s) el.insertAdjacentHTML('beforeend', drop(s)) });
// On phones the menu has five places. This page is the whole map.
const morePage = () => crumbs('All sections', '') + `<div class="w allw"><div class="map">${[...SECTIONS, ['about', 'About', [['about', 'How the score works', 'And where the numbers come from']]]].map(([h, t, l]) => `<section><h2><a href="#${h}">${t}</a></h2>${h === 'scores-all' ? weekGrid() : h === 'teams' ? `<ul><li>${dropLink(['teams', 'All 32 teams', 'Schedules, rosters and stats'])}</li></ul>` : `<ul>${l.map(x => `<li>${dropLink(x)}</li>`).join('')}</ul>`}</section>`).join('')}</div></div>`;
// One step up from a page that has no menu entry of its own.
const trail = () => { const up = (h, t) => `<div class="trail"><div class="w"><a href="#${h}">${t}</a></div></div>`, team = t => up('team-' + t.toLowerCase(), NFL.name(t));
  if (view === 'report') { const w = +arg.split('_')[1]; return w ? up('scores-' + w, `${NFL.wkName(w)} scores`) : '' }
  if (view === 'play') return up('game-' + arg, 'Full game report');
  if (view === 'oneteam') return up('teams', 'All teams'); if (view === 'headcoach') return team(arg);
  if (view === 'player') return mode === 'fantasy' ? up('rankings-' + player().pos.toLowerCase(), `${player().pos} rankings`) : team(player().team);
  if (view === 'person') { const p = NFL.people.get(arg); return p ? team(p.team) : '' } return '' };
function draw() {
  const typed = $('#q')?.value; BIGPLAY.leave();
  $('#page').innerHTML = fanbar() + trail() + PAGES[view](arg); $('#page').className = view; document.querySelectorAll('.reel').forEach(paging); if (view === 'play') BIGPLAY.mount();
  if (fantasyPlayer()) { sync(); if (typed) $('#q').value = typed; $('#log').scrollTop = 1e6 }
}
function show() {
  st.full = 0;
  const h = location.hash.slice(1), [slug, tab1] = h.startsWith('player-') ? h.slice(7).split('/') : [];
  // A player opened from a Fantasy page keeps the fantasy view. Everyone else sees the season.
  if (slug && PLAYERS[slug]) { mode = tab1 === 'fantasy' || tab1 !== 'season' && isFantasy() ? 'fantasy' : 'season'; view = 'player'; pid = slug } else if (slug) { view = 'person'; arg = slug } else if (leagues.owns(h)) view = 'leagues'; else if (h.startsWith('rankings')) { view = 'rankings'; arg = h.slice(9).toUpperCase() } else {
    const [a, b] = h.split('-'); arg = '';
    if (a === 'game' || a === 'play') { view = a === 'game' ? 'report' : 'play'; arg = b } else if (a === 'scores') { view = 'scores'; arg = b } else if (a === 'playoffs') { view = a; arg = b } else if (a === 'news' || a === 'injuries' && PAGES.injuries || a === 'power' && PAGES.power) { view = a; arg = b || '' } else if (a === 'standings' && ['simulator', 'playoffs'].includes(b)) { view = 'playoffs'; arg = b === 'simulator' ? 'season' : 'picture' } else if (a === 'standings' || a === 'stats') { view = a; arg = b } else if (a === 'coach' && TEAMS[b?.toUpperCase()]) { view = 'headcoach'; arg = b.toUpperCase() } else if (a === 'team' && TEAMS[b?.split('/')[0].toUpperCase()]) { const [t, k = ''] = b.split('/'); view = 'oneteam'; arg = t.toUpperCase(); clubTab = NFL.tabs1.some(x => x[0] === k) ? k : '' }
    else view = { matchups: 'matchups', team: 'team', teams: 'teams', fantasy: 'fantasy', about: 'about', more: 'index' }[h] || 'home';
  }
  if (fantasyPlayer() && !logOf(pid).length) {
    const p = player();
    logOf(pid).push({ t: 'say', text: p.out ? `${last(p)} is out this week. This is how he had been playing.` : `${{ Start: `Start ${last(p)}`, Sit: `Sit ${last(p)}`, 'Toss-up': `${last(p)} is a toss-up` }[callOf(p.score)]} against the ${NFL.name(foe(p))}.` }, { t: 'stat', i: 0 }); st.step[pid] = 1;
  }
  if ($('#q')) $('#q').value = '';
  if (view === 'leagues') leagues.open(h); else { leagues.leave(); draw() }
  if (fantasyPlayer() && logOf(pid).length < 3) $('#log').scrollTop = 0;
  const tab = view === 'index' || view === 'about' ? 'more' : section(), top = [...document.querySelectorAll('nav .nv > a')], phone = ['home', 'scores-all', 'playoffs', 'fantasy'].includes(tab);
  for (const a of top) a.hash === '#' + tab || !phone && a.hash === '#more' ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
  BIGPLAY.alert(); scrollTo(0, 0); hush();
}
const go = h => { if (location.hash.slice(1) === h) show(); else location.hash = h }, open = id => go('player-' + id);
const hush = () => { $('#found').hidden = true; $('#find').setAttribute('aria-expanded', false) };
function find() {
  const t = plain($('#find').value.trim()); if (!t) return hush();
  const r = ALL.filter(p => plain(`${p.name} ${p.team} ${TEAMS[p.team][0]} ${p.pos}`).includes(t)).sort((a, b) => plain(b.name).includes(t) - plain(a.name).includes(t) || b.proj - a.proj).slice(0, 8);
  const clubs = Object.keys(TEAMS).filter(k => plain(`${NFL.full(k)} ${k}`).includes(t)).slice(0, 3);
  const bosses = Object.keys(TEAMS).filter(k => plain(`coach ${NFL.people.coachName(k)}`).includes(t) || clubs.length === 1 && k === clubs[0]).slice(0, 4), starts = p => plain(p.name).split(' ').some(w => w.startsWith(t.split(' ')[0]));
  // Everyone else on a roster, by name. Those whose first or last name starts with what was typed come first.
  const rest = t.length < 2 ? [] : NFL.people.find(p => plain(p.name).includes(t), 60).sort((a, b) => starts(b) - starts(a) || a.kind - b.kind).slice(0, Math.max(4, 10 - r.length));
  $('#found').innerHTML = clubs.map(k => `<a role="option" href="#team-${k.toLowerCase()}"><span class="club" style="${team2({ team: k })}">${crestOf(k)}</span><span>${NFL.full(k)}<small>Team page</small></span></a>`).join('') + bosses.map(k => `<a role="option" href="#coach-${k.toLowerCase()}">${NFL.people.coachFace(k)}<span>${NFL.people.coachName(k)}<small>Coach, ${NFL.name(k)}</small></span></a>`).join('') + r.map(p => `<a role="option" href="#player-${p.id}">${photo(p)}<span>${p.name}<small>${p.pos}, ${TEAMS[p.team][0]}</small></span>${scoreChip(p)}</a>`).join('')
    + rest.map(p => `<a role="option" href="#player-${p.id}">${photo(p)}<span>${esc(p.name)}<small>${NFL.people.SPOT[p.spot] || p.spot}, ${NFL.name(p.team)}</small></span></a>`).join('');
  if (!$('#found').innerHTML) $('#found').innerHTML = `<p>${NFL.people.ready() ? 'No team, player or coach matches.' : 'Still loading the names. Try again in a moment.'}</p>`;
  $('#found').hidden = false; $('#find').setAttribute('aria-expanded', true);
}
const ACT = { ...leagues.act, ...BIGPLAY.act,
  next: () => next(), rest: () => next(true), q: b => ask(b.textContent), open: b => open(b.dataset.b), swap: b => swap(b.dataset.in),
  cmp: b => add({ t: 'cmp', b: b.dataset.b }),
  fact: b => { const k = b.dataset.b, m = NFL.stepOn(k); if (!m) return; $('#tlog').insertAdjacentHTML('beforeend', NFL.bubble(m)); $('#steps').innerHTML = NFL.chips(k); $('#tlog').lastElementChild.scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' }); $('#steps .btn')?.focus({ preventScroll: true }) }, deep: () => { add({ t: 'deep' }); sync() }, todeep: () => $('.deep').scrollIntoView({ behavior: calm ? 'auto' : 'smooth' }),
  face: b => { const { a, b: other } = b.dataset; st.versus[a] = other; go(`player-${a}/fantasy`); if (!fantasyPlayer() || pid !== a) show(); add({ t: 'cmp', b: other }) },
  actual: () => { const p = player(); add({ t: 'say', text: `${p.name} scored ${p.actual.toFixed(1)} points in ${WEEK}. He projected for ${p.proj.toFixed(1)} and the call was ${callOf(p.score).toLowerCase()}.` }) },
  step: b => { const i = +b.dataset.i, e = [...document.querySelectorAll(`[data-card="${i}"]`)].at(-1); if (e) { const l = logOf(pid), k = l.findLastIndex(m => m.t === 'stat' && m.i === i); l.push(...l.splice(k, 1)); $('#log').append(e); reveal(e); sync() } else if (i === seen(pid)) next(); else { add({ t: 'stat', i }); sync() } },
  // The favorite team is kept on this device only.
  ...(NFL.sim?.act),
  news: b => { NFL.newsTab(b.dataset.b); draw(); $('[data-do=news][aria-pressed=true]').focus({ preventScroll: true }) },
  slide: b => { const r = b.closest('section').querySelector('.reel'); r.scrollBy({ left: b.dataset.b * r.clientWidth, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }) },
  look: () => { const d = document.documentElement.dataset; d.look = d.look === 'dark' ? 'light' : 'dark'; store.set('look', d.look); brand(); strip(); foot(); menus(); draw(); $('#look').focus({ preventScroll: true }) },
  fav: b => { NFL.pick(b.dataset.b); if (b.dataset.b && view === 'home') scrollTo({ top: 0 }); draw(); $('[data-do=fav]')?.focus({ preventScroll: true }) },
  change: () => { NFL.change(); draw(); $('.pick32 button')?.focus({ preventScroll: true }) },
  sort: b => { const { t, k } = b.dataset, s = st.sort[t], x = $('.scroll').scrollLeft; st.sort[t] = [k, s[0] === k ? -s[1] : ['name', 'opp', 'team', 'faces'].includes(k) ? 1 : -1]; draw(); $('.scroll').scrollLeft = x; $(`[data-t="${t}"][data-k="${k}"]`).focus({ preventScroll: true }) },
  view: b => { st.table = b.dataset.b; draw(); $(`[data-do=view][aria-pressed=true]`).focus({ preventScroll: true }) },
  full: () => { st.full = 1; draw(); document.querySelectorAll('.tier li a')[27]?.focus({ preventScroll: true }) },
  game: b => go('game-' + b.dataset.b),
};
document.addEventListener('click', e => { const b = e.target.closest('[data-do]'); if (b) ACT[b.dataset.do](b); if (!e.target.closest('#search')) hush(); if (e.target.closest('#found a')) { $('#find').value = ''; hush() } });
document.addEventListener('submit', e => { e.preventDefault(); leagues.submit[e.target.id]?.(e.target);
  if (e.target.id === 'ask') { const q = $('#q'), v = q.value; if (!busy) { q.value = ''; ask(v) } }
  if (e.target.id === 'askhome') { const v = $('#qh').value.trim(), [p, b] = named(v); if (!v) return $('#qh').focus(); const [club] = NFL.named(v);
    if (club && !p) { go(`team-${club.toLowerCase()}/stats`); if (view !== 'oneteam') show(); if (v.split(/\s+/).length > 4) askTeam(club, v); return }
    const pick = /\b(start|sit|bench|fantasy)\b/i.test(v) || view === 'fantasy', to = q => { go(`player-${q.id}/${pick ? 'fantasy' : 'season'}`); if (view !== 'player') show() };
    if (b) return ACT.face({ dataset: { a: p.id, b: b.id } });
    to(p || player()); if (!p || v.split(/\s+/).length > (pick ? 4 : last(p).split(' ').length + 1)) pick ? ask(v) : askTeam(pid, v) }
  if (e.target.id === 'askteam') { const q = $('#tq'), v = q.value.trim(); if (v && !busy) { q.value = ''; askTeam(e.target.dataset.t, v) } }
  if (e.target.id === 'search') { const a = $('#found a'); if (a) { go(a.hash.slice(1)); $('#find').value = ''; hush() } } });
document.addEventListener('input', leagues.input);
document.addEventListener('change', e => { leagues.change(e); if (e.target.id === 'newsof') go('news' + (e.target.value && '-' + e.target.value)); if (e.target.id === 'other') { st.versus[pid] = e.target.value; $('#duel').innerHTML = faceoff(player(), PLAYERS[e.target.value]) } });
$('#find').addEventListener('input', find);
$('#search').addEventListener('keydown', e => { const o = [...document.querySelectorAll('#found a')], i = o.indexOf(document.activeElement); if (e.key === 'Escape') { hush(); $('#find').focus() } if (e.key === 'ArrowDown' && o.length) { e.preventDefault(); o[Math.min(i + 1, o.length - 1)].focus() } if (e.key === 'ArrowUp' && i >= 0) { e.preventDefault(); (o[i - 1] || $('#find')).focus() } });
const slide = d => () => $('#strip').scrollBy({ left: d, behavior: calm ? 'auto' : 'smooth' });
$('#prev').addEventListener('click', slide(-480)); $('#more').addEventListener('click', slide(480));
addEventListener('hashchange', show);
// A menu panel opens on hover or keyboard focus. It closes once something in it is chosen, or with Escape.
{ const nav = $('nav'), shut = v => nav.classList.toggle('shut', v);
  nav.addEventListener('click', e => { if (e.target.closest('a')) shut(true) }); nav.addEventListener('keydown', e => { if (e.key === 'Escape') shut(true) });
  nav.addEventListener('mouseleave', () => shut(false)); nav.addEventListener('focusout', e => { if (!nav.contains(e.relatedTarget)) shut(false) });
  nav.addEventListener('mouseover', e => { const n = e.target.closest('.nv'); if (n && !n.contains(e.relatedTarget)) shut(false) }) }

// Rows of cards: which page of the row is showing, and which arrows still lead somewhere.
const paging = r => { const n = Math.max(1, Math.ceil(r.scrollWidth / (r.clientWidth + 24) - .05)), end = r.scrollLeft + r.clientWidth >= r.scrollWidth - 4, i = end ? n : Math.min(n, 1 + Math.round(r.scrollLeft / r.clientWidth)), [a, b] = r.parentNode.querySelectorAll('.pager button');
  r.parentNode.querySelector('.pager span').textContent = `${i} of ${n}`; a.disabled = r.scrollLeft < 4; b.disabled = end };
document.addEventListener('scroll', e => { if (e.target.matches?.('.reel')) paging(e.target) }, true);
addEventListener('resize', () => document.querySelectorAll('.reel').forEach(paging));
const brand = () => { const dark = document.documentElement.dataset.look === 'dark'; $('#brand').innerHTML = `<img src="img/logo${dark ? '' : '-on-light'}.svg" alt="${BRAND.name}">`; $('#look').setAttribute('aria-label', dark ? 'Switch to light' : 'Switch to dark') };
const foot = () => {
  $('#foot').innerHTML = `<div class="w marks32">${NFL.clubs()}</div><div class="w"><div><img class="mark" src="img/logo.svg" alt="${BRAND.name}"><p>Not affiliated with the NFL or its clubs.</p></div>
    ${SECTIONS.map(([h, t, l]) => `<div><h2><a href="#${h}">${t}</a></h2>${(l.length ? l : h === 'teams' ? [['teams', 'All teams']] : [[`scores-${NFL.week}`, 'This week'], ...(NFL.show < NFL.week ? [[`scores-${NFL.show}`, 'Last week']] : [])]).map(([k, n]) => `<a href="#${k}">${n}</a>`).join('')}</div>`).join('')}<div><h2>About</h2><a href="#about">How the score works</a><a href="#about">Photo credits</a><a href="https://github.com/nflverse/nflverse-data">nflverse data</a></div><p>${NFL.over ? `Scores run through ${NFL.through}. Standings and leaders cover the regular season.` : `Scores, standings and league leaders run through ${NFL.through}.`} Fantasy and the advanced stats use Weeks 1 to ${INFO.week - 1} of ${INFO.season}. ${SOURCE.replace(/^.*?\. /, '')}</p></div>`;
};
function boot(d) {
  brand(); menus();
  $('#when').innerHTML = `<b>${NFL.wkName(NFL.week).replace(' round', '').replace('Conference championships', 'Conference')}</b><span>Scores to ${NFL.through.split(', ')[1].replace(' ', '\u00a0')}</span>`;
  foot();
  if (d?.st) Object.assign(st, d.st);
  const saved = store.get('lineup-2026');
  if (saved && SLOTS.every(s => mine(saved[s.id]) && PLAYERS[saved[s.id]].pos === s.pos) && new Set(Object.values(saved)).size === SLOTS.length) st.lineup = saved;
  BIGPLAY.alert(true); show(); if (d?.typed && $('#q')) $('#q').value = d.typed;
  if (d && $('#log')) $('#log').scrollTop = 1e6;
  strip();
}
// What the server function may tell visitors. tools/smoke.js saves it as js/facts.json.
window.siteFacts = () => ({ rules: MANUAL, league: `${NFL.order()}\n${NFL.tops()}`, teams: Object.fromEntries(Object.keys(TEAMS).map(t => [t, NFL.facts(t)])), players: Object.fromEntries(ALL.map(p => [p.id, factsOf(p, false)])) });
const hot = window.claude?.hot; hot?.snapshot?.(() => ({ st, typed: $('#q')?.value }));
hot?.ready ? hot.ready(boot) : boot(hot?.data);
}
