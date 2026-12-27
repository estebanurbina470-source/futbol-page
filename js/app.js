/* The site. Sections: numbers, shared parts, charts, analyst, pages, live scores, start. */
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
  p.id = id;
  p.stats = STATS[p.pos].map((d, i) => readStat(p, d, WEIGHTS[p.pos][i]));
  p.path = [50];
  for (const s of p.stats) p.path.push(clamp(p.path.at(-1) + s.add, 4, 96));
  p.score = p.path.at(-1);
  const f = p.form, m = avg(f), dev = Math.sqrt(avg(f.map(x => (x - m) ** 2)));
  const [start, form, score] = EXPECT[p.pos];
  p.proj = start + form * p.stats[5].v + score * p.score;
  p.low = Math.max(0, p.proj - 1.1 * dev); p.high = p.proj + 1.3 * dev;
  p.ppg = avg(p.log.map(g => g.at(-1)));
  p.out = p.actual == null;
}
const ALL = Object.values(PLAYERS), READY = ALL.filter(p => !p.out);
for (const pos in GROUP) READY.filter(p => p.pos === pos).sort((a, b) => b.proj - a.proj).forEach((p, i) => p.rank = i + 1);
const POINTS = Object.fromEntries(Object.keys(GROUP).map(k => [k, ALL.filter(p => p.pos === k).flatMap(p => p.log.map(g => g.at(-1))).sort((a, b) => a - b)]));
const callOf = v => v >= START ? 'Start' : v < SIT ? 'Sit' : 'Toss-up';
const scoreG = v => v >= 75 ? 1 : v >= START ? 2 : v >= SIT ? 3 : v >= 25 ? 4 : 5;

const gameOf = p => GAMES[p.game], foe = p => { const g = gameOf(p); return g.away === p.team ? g.home : g.away };
const versus = p => `${gameOf(p).away === p.team ? 'at' : 'vs'} ${foe(p)}`, fixture = p => `${gameOf(p).away === p.team ? 'at' : 'vs'} ${TEAMS[foe(p)][0]}`;
const inPlay = g => !!(g.live || g.early), locked = p => !gameOf(p).time;
const clockOf = g => (g.day ? g.day + ' ' : g.time ? 'Sun ' : '') + (g.time || g.clock);
const rankText = s => `${nth(s.rank)} of ${s.n}`;
const pts = l => sum(Object.entries(l || {}).map(([k, v]) => v * SCORING[k]));

const st = { logs: {}, step: {}, lineup: { ...LINEUP }, sort: { rankings: ['proj', -1], matchups: ['WR', -1] }, versus: {} };
const slotOf = id => SLOTS.find(s => st.lineup[s.id] === id), mine = id => MINE.includes(id);
const starters = () => SLOTS.map(s => st.lineup[s.id]);
// The player on your team who could trade places with this one before kickoff.
const rivalFor = p => !mine(p.id) || locked(p) ? null : MINE.map(i => PLAYERS[i]).find(q => q !== p && q.pos === p.pos && !!slotOf(q.id) !== !!slotOf(p.id) && !locked(q)) || null;

/* ---------- Shared parts ---------- */
const link = (p, text = p.name) => `<a href="#player-${p.id}">${text}</a>`;
// Where a licensed photo goes. Until then: the number as artwork, in team colours.
// Near-black clubs light the stage with their second colour instead.
const dull = h => Math.max(...[1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))) < 60;
const team2 = p => { const [, c, t] = TEAMS[p.team]; return `--c:${c};--t:${t};--glow:${dull(c) ? `color-mix(in oklab, ${t}, #0d1013 42%)` : c}` };
const credit = p => { const f = PHOTOS[p.id]; return f ? `<p class="by"><a href="${f.page}">Photo: ${f.by}, ${f.license}, cropped</a></p>` : '' };
const photo = (p, big) => PHOTOS[p.id] ? `<span class="photo ${big ? 'big' : ''}"><img src="${PHOTOS[p.id].src}" alt="${big ? p.name : ''}" style="--at:${PHOTOS[p.id].at || '50% 8%'}"></span>`
  : `<span class="photo ${big ? 'big art' : ''}" style="${team2(p)}" aria-hidden="true">${big ? `<svg viewBox="0 0 200 200" preserveAspectRatio="xMidYMid slice"><path d="M150-20h22L92 220H70zM184-20h9L113 220h-9z" fill="var(--t)" opacity=".55"/><text x="104" y="152" class="ghost">${p.num}</text><text x="94" y="146">${p.num}</text></svg>` : p.num}</span>`;
// The score drawn as a route: from the player, along the field, to where he ends up.
const route = p => `<div class="route g-${scoreG(p.score)}" role="img" aria-label="${BRAND.score} ${p.score} of 100. ${callOf(p.score)}. Under ${SIT} is sit, ${START} and up is start." style="--s:${p.score}"><b class="big">${p.score}</b><div class="lane"><i></i><svg viewBox="0 0 26 34"><path d="M0 29H6L17 10" fill="none" stroke="currentColor" stroke-width="6"/><path d="M23 0 25 18 9 10Z" fill="currentColor"/></svg><span style="left:20%">Sit</span><span style="left:50%">Toss-up</span><span style="left:80%">Start</span></div></div>`;
const who = (p, sub = `${p.pos}, ${p.team}`) => `<span class="who">${photo(p)}<span>${link(p)}<small>${sub}</small></span></span>`;
const chip = (g, text, title = '') => `<span class="g g${g}" ${title ? `title="${esc(title)}"` : ''}>${text}</span>`;
const scoreChip = p => chip(scoreG(p.score), p.score, `${BRAND.score} ${p.score}: ${callOf(p.score)}`);
const status = p => p.out ? 'Out' : gameOf(p).final ? 'Final' : clockOf(gameOf(p));
const KEY = `<p class="key">${[1, 2, 3, 4, 5].map(g => chip(g, WORD[g])).join('')}<span>compared with other players at the position</span></p>`;
const SOURCE = `Stats before ${BRAND.week}. Data: nflverse (CC BY 4.0) and FTN Data via nflverse (CC BY-SA 4.0).`;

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
    <line x1="0" x2="80%" y1="112" y2="112" stroke="var(--line2)"/><text x="2%" y="131" fill="var(--dim)">${raw.length} games ago</text><text x="${raw.length * w - 1}%" y="131" text-anchor="end" fill="var(--dim)">Last game</text></svg><p class="cap">Oldest game first.${d.id === 'form' ? ` The bars are his last ${raw.length} games. The ${s.text.replace(' pts', '')} counts all ${p.log.length} he has played.` : ''}</p>`;
}
const range = p => { const top = Math.max(p.high, 1) * 1.05, x = v => 100 * v / top;
  return `<div class="range"><div class="rail"><i style="left:${x(p.low)}%;right:${100 - x(p.high)}%"></i><b style="left:${x(p.proj)}%"></b></div><p><span><b>${p.low.toFixed(1)}</b> bad day</span><span><b>${p.high.toFixed(1)}</b> big day</span></p></div>` };

/* ---------- Analyst ---------- */
let pid = LINEUP.rb1;
const player = () => PLAYERS[pid], logOf = id => st.logs[id] ??= [], seen = id => st.step[id] || 0;
const statEntry = (p, i) => { const s = p.stats[i], e = s.d.pool && easy(foe(p), p.pos);
  return `<article class="stat" data-card="${i}"><header><h3>${s.d.name}</h3><b class="num">${s.text}</b>${chip(s.g, WORD[s.g])}<span class="of">${i + 1} of 6</span></header>
    ${picture(p, s)}
    <dl><dt>What it is</dt><dd>${s.d.what}</dd><dt>Is it good?</dt><dd>${e ? `${TEAMS[p.team][0]} ranks ${rankText(s)} teams.` : `${last(p)} ranks ${rankText(s)} ${GROUP[p.pos]}.`} That moves his score by ${signed(s.add)}, to ${p.path[i + 1]}.</dd><dt>For your lineup</dt><dd>${s.d.means[s.tier]}${e ? ` ${TEAMS[foe(p)][0]} has been the ${nth(e.r)} easiest of 32 defenses for ${GROUP[p.pos]}.` : ''}</dd></dl></article>` };
function verdict(p) {
  const by = [...p.stats].sort((a, b) => b.add - a.add), up = by[0], dn = by.at(-1), r = rivalFor(p), s = slotOf(p.id), c = callOf(p.score);
  const better = r && (s ? r.proj > p.proj && p.score < r.score : p.proj > r.proj && p.score > r.score);
  return `<article class="end"><header><h3>${{ Start: `Start ${p.name}`, Sit: `Sit ${p.name}`, 'Toss-up': `${p.name} is a toss-up` }[c]}</h3></header>${route(p)}
    <p>${up.d.name} helps most (${signed(up.add)})${dn.add < 0 ? ` and ${dn.d.name.toLowerCase()} hurts most (${signed(dn.add)})` : ', and nothing drags him down'}. Expect about ${p.proj.toFixed(1)} points, with ${p.low.toFixed(1)} to ${p.high.toFixed(1)} as the normal range.</p>
    <div class="row">${better ? `<button class="btn dark" data-do="swap" data-in="${s ? r.id : p.id}">Start ${last(s ? r : p)} instead</button>` : ''}${r ? `<button class="btn" data-do="cmp" data-b="${r.id}">Compare with ${last(r)}</button>` : ''}${p.out ? '' : `<button class="btn" data-do="actual">What happened that day?</button>`}</div></article>`;
}
function duel(a, b) {
  const same = a.pos === b.pos, w = Math.abs(a.proj - b.proj) < .05 ? null : a.proj > b.proj ? a : b, l = w === a ? b : a;
  const line = (name, x, y, xs, ys) => `<tr><td class="l">${xs}</td><th scope="row">${name}</th><td>${ys}</td></tr>`;
  return `<table class="duel"><thead><tr><th scope="col" class="l">${link(a)}</th><td></td><th scope="col">${link(b)}</th></tr></thead><tbody>
    ${same ? a.stats.map((s, i) => { const t = b.stats[i]; return line(s.d.name, s, t, `<span class="v">${s.text}</span>${chip(s.g, s.rank)}`, `${chip(t.g, t.rank)}<span class="v">${t.text}</span>`) }).join('') : ''}
    ${line(BRAND.score, 0, 0, scoreChip(a), scoreChip(b))}${line('Expected points', 0, 0, `<b>${a.proj.toFixed(1)}</b>`, `<b>${b.proj.toFixed(1)}</b>`)}</tbody></table>
    <p>${w ? `${w.name} projects ${(w.proj - l.proj).toFixed(1)} points higher.` : 'They project the same.'} ${same ? 'Coloured numbers are ranks at the position, so lower is better.' : 'They play different positions, so only expected points compare fairly.'}</p>`;
}
const ENTRY = {
  me: m => `<div class="me">${esc(m.text)}</div>`, say: m => `<div class="say">${esc(m.text)}</div>`,
  stat: (m, p) => statEntry(p, m.i), end: (m, p) => verdict(p), cmp: (m, p) => `<article class="vs">${duel(p, PLAYERS[m.b])}</article>`,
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
  else { const q = MINE.map(i => PLAYERS[i]).find(q => q !== p && !locked(q) && seen(q.id) < 6); if (q) c.push(['open', `Next: ${q.name}`, 1, q.id]) }
  if (r) c.push(['cmp', `Compare with ${last(r)}`, 0, r.id]);
  if (ai !== null) c.push(['q', `What could go wrong with ${last(p)}?`]);
  c.push(['q', 'How is the score worked out?']);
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
const RULES = `Every player starts at 50, an average player at the position. Each stat adds points when he ranks in the better half of the group and takes points away in the worse half. How much each stat counts depends on the position, and those weights come from three past seasons, 2022 to 2024. From 60 up the call is Start, under 40 it is Sit, and anything between is a toss-up.

We tested it on Weeks 7 to 18 of the 2025 season. Those games were not used to set the weights. Receivers it called Start averaged 13.9 points and Sit averaged 7.7. Running backs: 16.2 and 8.6. Tight ends: 12.5 and 7.1. Quarterbacks: 18.1 and 12.8. Take any two players at a position: the one with the higher score had the better day 62% of the time. Going by each player’s average over his last six games got 61% right. So the score helps, but only a little, and any single week can surprise you.`;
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
  const i = p.stats.findIndex(s => t.includes(plain(s.d.name)));
  if (i >= 0 && few < 7 && !names.some(q => q !== p)) { add({ t: 'stat', i }); return sync() }
  const id = pid, el = add({ t: 'say', text: 'Thinking…' }), msg = logOf(id).at(-1); msg.skip = true;
  const set = v => { el.textContent = msg.text = v };
  busy = true;
  try {
    const sample = await Promise.race([aiReady, new Promise(r => setTimeout(r, 6000, null))]);
    if (!sample) return set('Open questions need Claude, which isn’t available in this view. You can still go stat by stat, compare two players, or type a player’s name.');
    const turns = logOf(id).slice(0, -1).filter(m => !m.skip && (m.t === 'me' || m.t === 'say')).slice(-7, -1).map(m => ({ role: m.t === 'me' ? 'user' : 'assistant', content: m.text }));
    // Roles must alternate, so neighbours from the same side are joined.
    const chat = [];
    for (const m of [{ role: 'user', content: brief([...names, ...named(turns.map(x => x.content).join(' '))]) }, ...turns, { role: 'user', content: text }]) chat.at(-1)?.role === m.role ? chat.at(-1).content += '\n\n' + m.content : chat.push(m);
    const r = await sample(chat, { cache: false, onText: v => set(v.text) });
    msg.skip = false; set(r.text.trim() || 'I don’t have an answer for that one.');
  } catch (e) {
    set(e?.code === 'rate_limited' ? 'Too many questions at once. Give it a minute and ask again.' : 'I couldn’t answer that. The stat breakdowns still work.');
  } finally { busy = false }
}
const factsOf = p => `${p.name} (${p.pos}, ${TEAMS[p.team][0]}, ${fixture(p)}, ${p.out ? 'out this week' : LINES[p.id] && inPlay(gameOf(p)) ? `playing now, ${pts(LINES[p.id]).toFixed(1)} points so far` : status(p)}${slotOf(p.id) ? ', in the user’s starting lineup' : mine(p.id) ? ', on the user’s bench' : ''}): ${p.stats.map(s => `${s.d.name} ${s.text} (${rankText(s)})`).join('; ')}. Expected ${p.proj.toFixed(1)}, range ${p.low.toFixed(1)} to ${p.high.toFixed(1)}. Score ${p.score}, call: ${callOf(p.score)}.`;
const brief = extra => `You are the analyst on a fantasy football site. It replays ${BRAND.day} (${BRAND.week}) with real stats as they stood that morning. Rules: use only the numbers below. Never add others from memory, including injuries, news, weather or how the games turned out. If asked about a player who isn't below, say to open that player's page with the search at the top. Explain in plain words for someone who may not know the stat. Lead with the answer. At most 80 words, plain text, no markdown or lists. Scoring is one point per catch. The site's score runs from 0 to 100 with 50 as average; 60 and up means start, under 40 means sit.
The user is on the page of ${player().name}.
${[...new Set([player(), ...extra, ...MINE.map(i => PLAYERS[i])])].map(factsOf).join('\n')}
Top expected scorers by position: ${Object.keys(GROUP).map(k => `${k}: ${READY.filter(p => p.pos === k && p.rank < 9).sort((a, b) => a.rank - b.rank).map(p => `${p.name} ${p.proj.toFixed(1)}`).join(', ')}`).join('. ')}.`;

/* ---------- Pages ---------- */
const crumbs = (a, b) => `<div class="head stage"><div class="w"><h1>${a}</h1><p>${b}</p></div></div>`;
const LOG = { QB: ['Wk', 'Opp', 'Cmp', 'Att', 'Yds', 'TD', 'Int', 'Rush yds', 'Rush TD', 'Points'], x: ['Wk', 'Opp', 'Snap %', 'Carries', 'Rush yds', 'Targets', 'Catches', 'Rec yds', 'TD', 'Points'] };
function gameLog(p) {
  const all = POINTS[p.pos], pct = v => all.filter(x => x < v).length / all.length;
  return `<div class="scroll"><table class="t log"><thead><tr>${(LOG[p.pos] || LOG.x).map((h, i) => `<th scope="col" class="${i === 1 ? 'l' : ''}">${h}</th>`).join('')}</tr></thead><tbody>${[...p.log].reverse().map(g => `<tr>${g.map((v, i) => i === g.length - 1 ? `<td>${chip(grade(pct(v)), v.toFixed(1))}</td>` : `<td class="${i === 1 ? 'l' : ''}">${v ?? '–'}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}
// Points in every game, drawn as a route that ends at the latest one.
function season(p) {
  const v = p.log.map(g => g.at(-1)), top = Math.max(...v, 10) * 1.12, m = p.ppg, x = i => v.length < 2 ? 50 : 2 + 94 * i / (v.length - 1), y = q => 100 - 100 * Math.max(0, q) / top, best = v.indexOf(Math.max(...v));
  return `<div class="season" role="img" aria-label="Points by week: ${p.log.map(g => `week ${g[0]}, ${g.at(-1).toFixed(1)}`).join('; ')}"><svg viewBox="0 0 100 100" preserveAspectRatio="none"><line x1="0" x2="100" y1="${y(m)}" y2="${y(m)}" class="avg"/><polyline points="${v.map((q, i) => `${x(i)},${y(q)}`).join(' ')}"/></svg>${v.map((q, i) => `<i class="${i === v.length - 1 ? 'end' : ''}" style="left:${x(i)}%;top:${y(q)}%" title="Week ${p.log[i][0]} ${p.log[i][1]}: ${q.toFixed(1)}">${i === best || i === v.length - 1 ? `<b>${q.toFixed(1)}</b>` : ''}</i>`).join('')}</div><p class="weeks"><span>Week ${p.log[0][0]}</span><span>Dashed line: average, ${m.toFixed(1)}</span><span>Week ${p.log.at(-1)[0]}</span></p>`;
}
const PAGES = {};
PAGES.player = () => {
  const p = player(), s = slotOf(p.id), r = rivalFor(p), c = callOf(p.score);
  const rival = PLAYERS[st.versus[pid]] || r || READY.filter(q => q.pos === p.pos && q !== p).sort((a, b) => Math.abs(a.proj - p.proj) - Math.abs(b.proj - p.proj))[0];
  return `<div class="hero stage" style="${team2(p)}"><div class="w"><div class="pic">${photo(p, 1)}</div>
    <div class="name"><p>${ONE[p.pos]}, ${TEAMS[p.team][0]}${mine(p.id) ? s ? ' <b>In your lineup</b>' : ' <b>On your bench</b>' : ''}</p><h1>${p.name}</h1>
      <p>${cap(fixture(p))}, ${p.out ? 'out this week' : status(p)}</p><dl><div><dt>Points per game</dt><dd>${p.ppg.toFixed(1)}</dd></div><div><dt>Last ${p.form.length} games</dt><dd>${avg(p.form).toFixed(1)}</dd></div>${p.out ? '' : `<div><dt>Week 16 rank</dt><dd>${p.pos}${p.rank}</dd></div>`}</dl></div>
    <div class="call"><h2>${c} <a href="#about">${BRAND.score}</a></h2>${route(p)}
      <div class="exp"><p><b>${p.proj.toFixed(1)}</b> expected points</p>${range(p)}</div></div>${credit(p)}</div></div>
  <div class="w duo"><section aria-labelledby="h-six"><h2 id="h-six">The six stats</h2>
      <table class="t six" id="six"><thead><tr><th scope="col" class="l">Stat</th><th scope="col">Value</th><th scope="col">Rank</th><th scope="col" class="l build">Score, from 50</th></tr></thead><tbody>
      ${p.stats.map((x, i) => { const a = p.path[i], b = p.path[i + 1]; return `<tr data-i="${i}"><th scope="row" class="l"><button data-do="step" data-i="${i}">${x.d.name}</button><small>${x.span}</small></th><td class="v">${x.text}</td><td>${chip(x.g, x.rank, `${WORD[x.g]}: ${rankText(x)}`)}</td><td class="build"><div><i class="mid"></i><i class="${b < a ? 'dn' : 'up'}" style="left:${Math.min(a, b)}%;width:${Math.abs(b - a)}%"></i><span style="left:${Math.max(a, b)}%">${signed(x.add)}</span></div></td></tr>` }).join('')}</tbody></table>
      ${KEY}
      <div class="glog"><h2>The season so far</h2>${season(p)}<h2>Game log</h2>${gameLog(p)}</div></section>
    <section id="analyst" aria-label="Analyst chat"><header><h2>Ask the analyst</h2><p>One stat at a time, or ask anything about ${last(p)}.</p></header>
      <div id="log" role="log">${logOf(pid).map(m => ENTRY[m.t](m, p)).join('')}</div>
      <div id="dock"><div id="chips"></div><form id="ask"><label class="vh" for="q">Ask about ${p.name}</label><input id="q" autocomplete="off" maxlength="300" placeholder="Ask about ${last(p)} or any player"><button class="btn dark">Ask</button></form></div></section></div>
  <div class="w"><section class="cmp"><h2><label for="other">Compare with</label></h2><select id="other">${READY.filter(q => q !== p && q.pos === p.pos).sort((a, b) => a.rank - b.rank).map(q => `<option value="${q.id}" ${q === rival ? 'selected' : ''}>${q.name}, ${q.team}</option>`).join('')}</select><div id="duel">${duel(p, rival)}</div></section></div>`;
};

// Tables sort by the clicked heading. Each column: key, label, value for sorting, cell, and optional class.
const sorted = (rows, cols, [k, dir]) => { const c = cols.find(c => c[0] === k) || cols[2]; return [...rows].sort((a, b) => { const x = c[2](a), y = c[2](b); return dir * (typeof x === 'string' ? x.localeCompare(y) : x - y) }) };
const grid = (name, rows, cols, attrs = () => '') => { const [k, dir] = st.sort[name];
  return `<div class="scroll"><table class="t big" data-t="${name}"><thead><tr><th scope="col" class="no">#</th>${cols.map(c => `<th scope="col" class="${c[4] || ''}" ${k === c[0] ? `aria-sort="${dir < 0 ? 'descending' : 'ascending'}"` : ''}><button data-do="sort" data-t="${name}" data-k="${c[0]}">${c[1]}</button></th>`).join('')}</tr></thead><tbody>${sorted(rows, cols, st.sort[name]).map((r, i) => `<tr ${attrs(r)}><td class="no">${i + 1}</td>${cols.map(c => `<td class="${c[4] || ''}">${c[3](r)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` };
const SHORT = { snaps: 'Snaps', share: 'Share', eff: 'Eff.', red: 'Red zone', outlook: 'Team pts', form: 'Form' };
PAGES.rankings = pos => {
  const flex = !GROUP[pos], rows = READY.filter(p => flex ? p.pos !== 'QB' : p.pos === pos);
  const cols = [['name', 'Player', p => p.name, p => who(p, `${p.pos}, ${p.team}${mine(p.id) ? ', your team' : ''}`), 'l stick'], ['opp', 'Opponent', p => foe(p), p => `${versus(p)}<small>${status(p).replace(' ET', '<span class="et"> ET</span>')}</small>`, 'l'],
    ['proj', 'Exp<span class="et">ected</span>', p => p.proj, p => `<b class="fig">${p.proj.toFixed(1)}</b>`], ['score', 'Score', p => p.score, scoreChip],
    ...[0, 1, 2, 3, 4, 5].map(i => { const d = STATS[flex ? 'WR' : pos][i]; return ['s' + i, flex ? SHORT[d.id] : d.name, p => flex ? p.stats[i].pct : p.stats[i].v, p => chip(p.stats[i].g, p.stats[i].text, `${p.stats[i].d.name}: ${rankText(p.stats[i])}`)] })];
  return crumbs('Week 16 rankings', `${rows.length} players in PPR scoring. ${ALL.length - READY.length} ranked players who did not play in Week 16 are left out.`) +
    `<div class="w"><div class="tabs" role="group" aria-label="Position">${['flex', 'QB', 'RB', 'WR', 'TE'].map(k => `<a href="#rankings-${k.toLowerCase()}" ${k === (flex ? 'flex' : pos) ? 'aria-current="true"' : ''}>${k === 'flex' ? 'Flex' : k}</a>`).join('')}</div>
    ${grid('rankings', rows, cols, p => mine(p.id) ? 'class="mine"' : '')}${KEY}<p class="note">Expected points come from recent scoring and the score, using weights fitted on the 2022 to 2024 seasons. The score is our own calculation. ${flex ? 'Efficiency is yards per pass play for receivers and tight ends, and success rate for backs. ' : ''}${SOURCE}</p></div>`;
};
const OPP = {}; for (const g of Object.values(GAMES)) { OPP[g.away] = 'at ' + g.home; OPP[g.home] = 'vs ' + g.away }
const foeOf = t => OPP[t].slice(3), easy = (t, pos) => { const v = Object.values(ALLOWED[pos]), r = 1 + v.filter(x => x > ALLOWED[pos][t]).length; return { r, pct: 1 - (r - 1) / (v.length - 1), v: ALLOWED[pos][t] } };
const soft = p => easy(foe(p), p.pos);
const best = pos => READY.filter(p => p.pos === pos && !locked(p) && p.rank < 40).sort((a, b) => soft(a).r - soft(b).r || b.proj - a.proj);
PAGES.matchups = () => {
  const cols = [['team', 'Defense', t => TEAMS[t][0] + t, t => `<b>${TEAMS[t][0]}</b><small>${t}</small>`, 'l stick'], ['faces', 'Faces', t => foeOf(t), t => `${foeOf(t)}<small>${clockOf(Object.values(GAMES).find(g => g.away === t || g.home === t))}</small>`, 'l'],
    ...['QB', 'RB', 'WR', 'TE'].map(k => [k, `vs ${k}`, t => ALLOWED[k][t], t => { const e = easy(t, k); return chip(grade(e.pct), e.v.toFixed(1), `${nth(e.r)} easiest of 32`) }])];
  return crumbs('Matchups', 'Fantasy points each defense has allowed per game to a position, over its last six games.') +
    `<div class="w side"><div>${grid('matchups', Object.keys(ALLOWED.QB), cols)}<p class="key">${chip(1, 'Easiest')}${chip(3, 'Middle')}${chip(5, 'Hardest')}<span>for the offense</span></p><p class="note">Our tests found that these numbers say very little about how a player will do, so they are not part of the score. Use them to break ties. ${SOURCE}</p></div>
    <aside><h2>Good matchups still to play</h2>${['QB', 'RB', 'WR', 'TE'].map(k => `<h3>${GROUP[k]}</h3><table class="t">${best(k).slice(0, 3).map(p => `<tr><td class="l">${who(p, `${versus(p)}, ${status(p)}`)}</td><td>${chip(grade(soft(p).pct), nth(soft(p).r))}</td></tr>`).join('')}</table>`).join('')}</aside></div>`;
};
const livePts = p => LINES[p.id] ? pts(LINES[p.id]).toFixed(1) : '–';
const myTotal = () => sum(starters().map(i => pts(LINES[i]))), foeTotal = () => sum(RIVALS.map(i => pts(LINES[i])));
const headToHead = () => { const a = +myTotal().toFixed(1), b = +foeTotal().toFixed(1);
  return `<div class="h2h"><div class="${a >= b ? 'lead' : ''}"><span>Your team</span><b>${a.toFixed(1)}</b></div><div class="${b > a ? 'lead' : ''}"><span>${RIVAL}</span><b>${b.toFixed(1)}</b></div><i style="width:${a + b ? 100 * a / (a + b) : 50}%"></i></div>` };
PAGES.team = () => {
  const line = (label, p) => { const r = !slotOf(p.id) && rivalFor(p), d = r && p.proj - r.proj;
    return `<tr><td class="no">${label}</td><td class="l">${who(p)}</td><td class="l">${versus(p)}<small>${status(p)}</small></td><td>${scoreChip(p)}</td><td>${p.proj.toFixed(1)}</td><td><b class="fig">${livePts(p)}</b></td><td>${r ? `<button class="btn" data-do="swap" data-in="${p.id}" aria-label="Start ${p.name} over ${r.name}">Start over ${last(r)} <small>${signed(d, 1)}</small></button>` : `<small>${locked(p) ? 'Locked' : ''}</small>`}</td></tr>` };
  const head = `<thead><tr><th class="no"></th><th scope="col" class="l">Player</th><th scope="col" class="l">Game</th><th scope="col">Score</th><th scope="col">Expected</th><th scope="col">Points</th><th></th></tr></thead>`;
  const tot = sum(starters().map(i => PLAYERS[i]).map(p => LINES[p.id] ? Math.max(p.proj, pts(LINES[p.id])) : p.proj));
  return crumbs('My team', `Expected to finish with ${tot.toFixed(1)} points. Both teams are made up; the players and stats are real.`) +
    `<div class="w side"><div><h2>Starters</h2><div class="scroll"><table class="t roster">${head}<tbody>${SLOTS.map(s => line(s.label, PLAYERS[st.lineup[s.id]])).join('')}</tbody></table></div>
    <h2>Bench</h2><div class="scroll"><table class="t roster bench">${head}<tbody>${MINE.filter(i => !slotOf(i)).map(i => line('', PLAYERS[i])).join('')}</tbody></table></div><p class="note">Players are locked once their game starts. Kicker and defense are not included yet.</p></div>
    <aside><h2>This week</h2>${headToHead()}<h3>${RIVAL}</h3><table class="t">${RIVALS.map(i => PLAYERS[i]).map(p => `<tr><td class="l">${who(p)}</td><td><b class="fig">${livePts(p)}</b></td></tr>`).join('')}</table><a class="more" href="#scores-all">See every play</a></aside></div>`;
};
const UNIT = { passYd: 'passing yards', passTd: 'passing TD', int: 'interception', rushYd: 'rushing yards', rec: 'catch', recYd: 'receiving yards', td: 'TD', fum: 'lost fumble' };
const maths = l => Object.entries(l).map(([k, v]) => `${v} ${v === 1 ? UNIT[k].replace('yards', 'yard') : UNIT[k]} = ${(v * SCORING[k]).toFixed(1)}`).join(', ');
const box = (id, g) => { const on = MINE.concat(RIVALS).map(i => PLAYERS[i]).filter(p => p.game === id), row = (t, i) => `<tr class="${g.final && g.score[i] < g.score[1 - i] ? 'lost' : ''}"><td class="l"><i style="background:${TEAMS[t][1]}"></i>${TEAMS[t][0]}${g.live && g.ball === t && g.clock !== 'Halftime' ? ' <small>has the ball</small>' : ''}</td><td>${g.score ? `<b class="fig">${g.score[i]}</b>` : ''}</td></tr>`;
  return `<article class="game" id="g-${id}"><p class="${inPlay(g) ? 'on' : ''}">${clockOf(g)}</p><table>${row(g.away, 0)}${row(g.home, 1)}</table>
    ${g.live ? `<div class="pitch" role="img" aria-label="Ball position"><i style="background:${TEAMS[g.away][1]}"></i><span><b style="left:${g.spot}%"></b></span><i style="background:${TEAMS[g.home][1]}"></i></div>` : ''}
    ${on.length ? `<ul>${on.map(p => `<li>${link(p)}<span>${RIVALS.includes(p.id) ? RIVAL : slotOf(p.id) ? 'Your team' : 'Your bench'}</span><b>${LINES[p.id] ? livePts(p) : ''}</b></li>`).join('')}</ul>` : ''}</article>` };
PAGES.scores = () => {
  const over = at >= PLAYS.length, list = (t, f) => `<h2>${t}</h2><div class="games">${Object.entries(GAMES).filter(([, g]) => f(g)).map(([id, g]) => box(id, g)).join('')}</div>`;
  return crumbs('Week 16 scores', `A replay of ${BRAND.day}, one real play every seven seconds.`) + `<div class="w side"><div>${list('On now', inPlay)}${list('Coming up', g => g.time)}${list('Final', g => g.final)}</div>
    <aside><h2>Your matchup</h2>${headToHead()}<div class="bar"><h2>Play by play</h2><button class="btn" id="pause" data-do="${over ? 'again' : 'pause'}">${over ? 'Replay' : playing ? 'Pause' : 'Resume'}</button></div>
    ${feed.map(e => { const ids = Object.keys(e.add), m = ids.filter(i => starters().includes(i)), o = ids.filter(i => RIVALS.includes(i)), d = sum(m.map(i => pts(e.add[i]))) - sum(o.map(i => pts(e.add[i])));
      return `<div class="play"><p><b>${esc(e.text)}</b></p><b class="fig ${d < 0 ? 'neg' : d > 0 ? 'pos' : ''}">${signed(d, 1)}</b><p>${[...m, ...o].map(i => `${last(PLAYERS[i])}${RIVALS.includes(i) ? ` (${RIVAL})` : ''}: ${maths(e.add[i])}`).join('. ') || 'No change in your matchup'}. ${GAMES[e.g].away} at ${GAMES[e.g].home}, ${e.clock}</p></div>` }).join('')}<p class="note">The number is the change in your lead. ${SOURCE}</p></aside></div>`;
};

/* Home. Headlines are written from the numbers, so each one can be checked on the player's page. */
function stories() {
  const up = READY.filter(p => !locked(p)), used = new Set(), out = [];
  const take = (list, i, head, text) => { const p = list.find(p => !used.has(p.id)); if (p) { used.add(p.id); out.push([p, i, head(p), text(p)]) } };
  const by = (pos, i) => up.filter(p => p.pos === pos).sort((a, b) => a.stats[i].rank - b.stats[i].rank || b.proj - a.proj);
  const recent = p => avg(p.form.slice(-3)), swing = p => recent(p) - p.ppg;
  used.add(LINEUP.rb1);
  take(by('TE', 1), 1, p => `${last(p)} gets ${p.stats[1].text} of ${TEAMS[p.team][0]}’s throws`, p => `That ranks ${rankText(p.stats[1])} tight ends in target share. It is the best single sign of a steady week.`);
  take(up.filter(p => p.log.length > 8).sort((a, b) => swing(b) - swing(a)), 5, p => `${last(p)} is heating up at the right time`, p => `He has averaged ${recent(p).toFixed(1)} points over his last three games, up from ${p.ppg.toFixed(1)} for the season.`);
  take(up.filter(p => p.ppg > 11 && p.log.length > 8).sort((a, b) => swing(a) - swing(b)), 5, p => `Is it time to sit ${p.name}?`, p => `His last three games average ${recent(p).toFixed(1)} points against ${p.ppg.toFixed(1)} for the season. The score calls him a ${callOf(p.score).toLowerCase()}.`);
  take(by('WR', 3), 3, p => `${last(p)} is the one they look for near the goal`, p => `${p.stats[3].text} red zone targets in his last ${p.form.length} games, ${rankText(p.stats[3])} receivers.`);
  take(best('RB'), 4, p => `A soft run defense awaits ${last(p)}`, p => `${TEAMS[foe(p)][0]} has allowed ${soft(p).v.toFixed(1)} points per game to running backs, ${nth(soft(p).r)} easiest of 32 defenses.`);
  take(by('RB', 1), 1, p => `${TEAMS[p.team][0]} leans on ${last(p)}`, p => `${p.stats[1].text} of the backfield’s chances over his last ${p.form.length} games, ${rankText(p.stats[1])} backs.`);
  take(by('QB', 1), 1, p => `${last(p)} scores before he throws`, p => `${p.stats[1].text} rushing yards per game, ${rankText(p.stats[1])} quarterbacks. Ten of those are worth as much as 25 passing yards.`);
  return out;
}
PAGES.home = () => {
  const p = PLAYERS[LINEUP.rb1], news = stories(), top = pos => READY.filter(q => q.pos === pos).sort((a, b) => a.rank - b.rank).slice(0, 8), todo = MINE.map(i => PLAYERS[i]).filter(q => !locked(q));
  const [hi, lo] = (s => [s[0], s.at(-1)])([...p.stats].sort((a, b) => b.pct - a.pct));
  const piece = ([q, i, h, t]) => `<article class="piece">${photo(q, 1)}<div><h3><a href="#player-${q.id}">${h}</a></h3><p>${t}</p><small>${q.name}, ${q.pos}, ${q.team} ${chip(q.stats[i].g, q.stats[i].text)}</small></div></article>`;
  return `<section class="lead stage" style="${team2(p)}"><div class="shot">${photo(p, 1)}</div><div class="w"><div class="say1"><h1><a href="#player-${p.id}">${{ Start: `Six reasons to start ${p.name}`, Sit: `The case for sitting ${p.name}`, 'Toss-up': `Can you trust ${p.name}?` }[callOf(p.score)]}</a></h1>
      <p>${last(p)}’s best number is ${hi.d.name.toLowerCase()}, ${rankText(hi)}. His worst is ${lo.d.name.toLowerCase()}, ${rankText(lo)}. Go through all six stats with the analyst before he plays ${fixture(p)}.</p>
      ${route(p)}<a class="btn lit" href="#player-${p.id}">Open the breakdown</a></div></div>
      <div class="cells"><div class="w">${p.stats.map(s => `<div><span>${s.d.name}</span><b>${s.text}</b><i class="g${s.g}">${WORD[s.g]}</i></div>`).join('')}${credit(p)}</div></div></section>
    <div class="w front"><div class="pieces"><div class="bar"><h2>Today in the numbers</h2></div>${news.slice(0, 6).map(piece).join('')}</div>
    <aside><form id="askhome"><h2><label for="qh">Ask the analyst</label></h2><p>Name a player and get his numbers explained one at a time.</p><div><input id="qh" autocomplete="off" maxlength="300" placeholder="Should I start Sutton?"><button class="btn dark">Ask</button></div></form>
      <h2>Your open decisions</h2><table class="t">${todo.map(q => `<tr><td class="l">${who(q, `${versus(q)}, ${status(q)}`)}</td><td>${q.proj.toFixed(1)}</td><td>${scoreChip(q)}</td></tr>`).join('')}</table>
      <h2>This week</h2>${headToHead()}<a class="more" href="#team">Go to my team</a></aside></div>
  <div class="band"><div class="w"><div class="bar"><h2>Top of the rankings</h2><a class="more" href="#rankings">Full rankings</a></div><div class="four">${Object.keys(GROUP).sort((a, b) => 'QRWT'.indexOf(a[0]) - 'QRWT'.indexOf(b[0])).map(k => `<section><h3><a href="#rankings-${k.toLowerCase()}">${cap(GROUP[k])}</a></h3><table class="t"><thead><tr><th class="no">#</th><th class="l">Player</th><th>Exp.</th><th>Score</th></tr></thead>${top(k).map((q, i) => `<tr><td class="no">${i + 1}</td><td class="l">${link(q)}<small>${q.team} ${versus(q)}</small></td><td>${q.proj.toFixed(1)}</td><td>${scoreChip(q)}</td></tr>`).join('')}</table></section>`).join('')}</div></div></div>
  <div class="w two"><div class="bar"><h2>Good matchups still to play</h2><a class="more" href="#matchups">All matchups</a></div><div class="soft">${['QB', 'RB', 'WR', 'TE'].map(k => best(k)[0]).map(q => `<a href="#player-${q.id}" class="stage" style="${team2(q)}">${photo(q, 1)}<span><b>${q.name}</b>${versus(q)}, ${status(q)}<small>${TEAMS[foe(q)][0]} allows ${soft(q).v.toFixed(1)} a game to ${GROUP[q.pos]}, ${nth(soft(q).r)} easiest of 32</small></span></a>`).join('')}</div></div>`;
};
PAGES.about = () => crumbs('How the score works', `The ${BRAND.score} is our own calculation, from 0 to 100.`) + `<div class="w prose"><p>${RULES.replace('\n\n', '</p><p>')}</p><h2>The six stats and what they can add or take away</h2><div class="scroll"><table class="t"><thead><tr><th class="l">Position</th><th class="l">Stats, with the most points each can move the score</th></tr></thead>${Object.keys(GROUP).map(k => `<tr><td class="l">${ONE[k]}</td><td class="l wrap">${STATS[k].map((d, i) => `${d.name} ${WEIGHTS[k][i]}`).join(', ')}</td></tr>`).join('')}</table></div>
  <h2>Where the data comes from</h2><p>Stats and plays come from <a href="https://github.com/nflverse/nflverse-data">nflverse</a> under CC BY 4.0. Snap counts and pass plays on the field come from FTN Data via nflverse under CC BY-SA 4.0. We combined and summarised them. Everything stops at the morning of ${BRAND.day}.</p><h2>Photos and logos</h2><p>Player photos and club logos need licenses, so most players show a team colour and number where a photo will go. ${Object.entries(PHOTOS).map(([i, f]) => `The photo of ${PLAYERS[i].name} is by ${f.by}, <a href="${f.page}">from Wikimedia Commons</a> under ${f.license}, cropped.`).join(' ')} This site is not connected with the NFL or its clubs.</p></div>`;

function swap(inn) {
  const q = PLAYERS[inn], r = rivalFor(q); if (!r || slotOf(inn)) return;
  st.lineup[slotOf(r.id).id] = inn; store.set('lineup-2025b', st.lineup); strip();
  if (view === 'player') { logOf(pid).push({ t: 'say', text: `Done. ${q.name} starts and ${r.name} goes to your bench. That changes your expected total by ${signed(q.proj - r.proj, 1)} points.` }); draw(); reveal($('#log').lastElementChild) }
  else { draw(); $(`#page a[href="#player-${inn}"]`)?.focus() }
}

/* ---------- Live scores ---------- */
let at = 0, playing = true, feed = [];
function playOne() {
  const e = PLAYS[at++]; if (!e) return;
  Object.assign(GAMES[e.g], { clock: e.clock, ball: e.ball, spot: e.spot, score: e.score });
  for (const [id, a, h, clock] of e.also) Object.assign(GAMES[id], { score: [a, h], clock });
  for (const [id, l] of Object.entries(e.add)) for (const [k, v] of Object.entries(l)) (LINES[id] ??= {})[k] = (LINES[id][k] || 0) + v;
  feed.unshift(e); tick();
}
function tick() {
  strip(); $('#navpts').textContent = myTotal().toFixed(1);
  for (const el of document.querySelectorAll('aside .h2h')) el.outerHTML = headToHead();
  // These two pages are all live numbers, so redraw them and put focus and table scroll back.
  if (view === 'scores' || view === 'team') { const f = document.activeElement, key = f?.id ? '#' + f.id : f?.dataset?.in ? `[data-in="${f.dataset.in}"]` : f?.getAttribute?.('href') ? `#page a[href="${f.getAttribute('href')}"]` : '', x = [...document.querySelectorAll('.scroll')].map(s => s.scrollLeft);
    draw(); document.querySelectorAll('.scroll').forEach((s, i) => s.scrollLeft = x[i]); if (key && f !== document.body) $(key)?.focus({ preventScroll: true }) }
}
const cellOf = {}, order = g => g.live ? 0 : g.early ? 1 : g.final ? 4 : g.day ? 3 : 2;
function cell(id, g) {
  const m = g.live ? starters().filter(i => PLAYERS[i].game === id) : [], got = sum(m.map(i => pts(LINES[i])));
  const side = (t, i) => `<span class="${g.final && g.score[i] < g.score[1 - i] ? 'lost' : ''}"><b>${t}</b>${g.score ? `<b>${g.score[i]}</b>` : ''}</span>`, c = clockOf(g).replace(' ET', '');
  return `<button data-do="game" data-b="${id}" class="${inPlay(g) ? 'on' : ''}" aria-label="${TEAMS[g.away][0]} ${g.score?.[0] ?? ''} at ${TEAMS[g.home][0]} ${g.score?.[1] ?? ''}, ${c}"><em>${c}${m.length ? `<i>You ${got.toFixed(1)}</i>` : ''}</em>${side(g.away, 0)}${side(g.home, 1)}</button>`;
}
// Only cells that changed are redrawn, so scroll and focus stay put.
function strip() {
  const box = $('#strip');
  for (const [id, g] of Object.entries(GAMES).sort(([, a], [, b]) => order(a) - order(b))) {
    const html = cell(id, g), was = cellOf[id], sc = String(g.score); if (was?.html === html) continue;
    const old = box.querySelector(`[data-b="${id}"]`), focus = old && old === document.activeElement;
    if (old) old.outerHTML = html; else box.insertAdjacentHTML('beforeend', html);
    const el = box.querySelector(`[data-b="${id}"]`); if (focus) el.focus({ preventScroll: true });
    if (was && was.sc !== sc && !calm) el.animate([{ background: 'var(--flash)' }, { background: 'var(--flash)', offset: .5 }, {}], 2000);
    cellOf[id] = { html, sc };
  }
}
const start0 = JSON.stringify([LINES, GAMES]);
function again() { const [l, g] = JSON.parse(start0); for (const k in LINES) LINES[k] = l[k]; for (const k in GAMES) Object.assign(GAMES[k], g[k]); at = 0; feed = []; playing = true; playOne() }
setInterval(() => { if (playing && !document.hidden) playOne() }, 7000);

/* ---------- Routing, search, start ---------- */
let view = 'home', arg = '';
function draw() {
  const typed = $('#q')?.value;
  $('#page').innerHTML = PAGES[view](arg); $('#page').className = view;
  if (view === 'player') { sync(); if (typed) $('#q').value = typed; $('#log').scrollTop = 1e6 }
}
function show() {
  const h = location.hash.slice(1), slug = h.startsWith('player-') && h.slice(7);
  if (slug && PLAYERS[slug]) { view = 'player'; pid = slug } else if (h.startsWith('rankings')) { view = 'rankings'; arg = h.slice(9).toUpperCase() } else view = { matchups: 'matchups', team: 'team', 'scores-all': 'scores', about: 'about' }[h] || 'home';
  if (view === 'player' && !logOf(pid).length) {
    const p = player();
    logOf(pid).push({ t: 'say', text: `${{ Start: 'I lean toward starting', Sit: 'I lean toward sitting', 'Toss-up': 'It’s close on' }[callOf(p.score)]} ${last(p)} ${fixture(p)}. Here is why, one stat at a time.` }, { t: 'stat', i: 0 }); st.step[pid] = 1;
  }
  if ($('#q')) $('#q').value = '';
  draw(); if (view === 'player' && logOf(pid).length < 3) $('#log').scrollTop = 0;
  for (const a of document.querySelectorAll('nav a')) a.hash.slice(1).split('-')[0] === view ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
  scrollTo(0, 0); hush();
}
const go = h => { if (location.hash.slice(1) === h) show(); else location.hash = h }, open = id => go('player-' + id);
const hush = () => { $('#found').hidden = true; $('#find').setAttribute('aria-expanded', false) };
function find() {
  const t = plain($('#find').value.trim()); if (!t) return hush();
  const r = ALL.filter(p => plain(`${p.name} ${p.team} ${TEAMS[p.team][0]} ${p.pos}`).includes(t)).sort((a, b) => plain(b.name).includes(t) - plain(a.name).includes(t) || b.proj - a.proj).slice(0, 8);
  $('#found').innerHTML = r.map(p => `<a role="option" href="#player-${p.id}">${photo(p)}<span>${p.name}<small>${p.pos}, ${TEAMS[p.team][0]}</small></span>${scoreChip(p)}</a>`).join('') || '<p>No ranked player matches.</p>';
  $('#found').hidden = false; $('#find').setAttribute('aria-expanded', true);
}
const ACT = {
  next: () => next(), rest: () => next(true), q: b => ask(b.textContent), open: b => open(b.dataset.b), swap: b => swap(b.dataset.in),
  cmp: b => add({ t: 'cmp', b: b.dataset.b }),
  actual: () => { const p = player(); add({ t: 'say', text: `${p.name} scored ${p.actual.toFixed(1)} points that day. We expected ${p.proj.toFixed(1)} and the call was ${callOf(p.score)}.` }) },
  step: b => { const i = +b.dataset.i, e = [...document.querySelectorAll(`[data-card="${i}"]`)].at(-1); if (e) { const l = logOf(pid), k = l.findLastIndex(m => m.t === 'stat' && m.i === i); l.push(...l.splice(k, 1)); $('#log').append(e); reveal(e); sync() } else if (i === seen(pid)) next(); else { add({ t: 'stat', i }); sync() } },
  sort: b => { const { t, k } = b.dataset, s = st.sort[t], x = $('.scroll').scrollLeft; st.sort[t] = [k, s[0] === k ? -s[1] : ['name', 'opp', 'team', 'faces'].includes(k) ? 1 : -1]; draw(); $('.scroll').scrollLeft = x; $(`[data-t="${t}"][data-k="${k}"]`).focus({ preventScroll: true }) },
  game: b => { go('scores-all'); if (view !== 'scores') show(); const el = document.getElementById('g-' + b.dataset.b); el?.scrollIntoView({ block: 'center' }); if (!calm) el?.animate([{ background: 'var(--flash)' }, {}], 1600) },
  pause: () => { playing = !playing; draw(); $('#pause').focus() }, again,
};
document.addEventListener('click', e => { const b = e.target.closest('[data-do]'); if (b) ACT[b.dataset.do](b); if (!e.target.closest('#search')) hush(); if (e.target.closest('#found a')) { $('#find').value = ''; hush() } });
document.addEventListener('submit', e => { e.preventDefault();
  if (e.target.id === 'ask') { const q = $('#q'), v = q.value; if (!busy) { q.value = ''; ask(v) } }
  if (e.target.id === 'askhome') { const v = $('#qh').value.trim(), p = named(v)[0]; if (!v) return $('#qh').focus(); open(p ? p.id : pid); if (view !== 'player') show(); if (!p || v.split(/\s+/).length > 5) ask(v) }
  if (e.target.id === 'search') { const a = $('#found a'); if (a) { open(a.hash.slice(8)); $('#find').value = ''; hush() } } });
document.addEventListener('change', e => { if (e.target.id === 'other') { st.versus[pid] = e.target.value; $('#duel').innerHTML = duel(player(), PLAYERS[e.target.value]) } });
$('#find').addEventListener('input', find);
$('#search').addEventListener('keydown', e => { const o = [...document.querySelectorAll('#found a')], i = o.indexOf(document.activeElement); if (e.key === 'Escape') { hush(); $('#find').focus() } if (e.key === 'ArrowDown' && o.length) { e.preventDefault(); o[Math.min(i + 1, o.length - 1)].focus() } if (e.key === 'ArrowUp' && i >= 0) { e.preventDefault(); (o[i - 1] || $('#find')).focus() } });
const slide = d => () => $('#strip').scrollBy({ left: d, behavior: calm ? 'auto' : 'smooth' });
$('#prev').addEventListener('click', slide(-480)); $('#more').addEventListener('click', slide(480));
addEventListener('hashchange', show);

function boot(d) {
  $('#brand').innerHTML = `<img src="img/logo.svg" alt="${BRAND.name}">`;
  $('#when').innerHTML = `<b>${BRAND.week.split(',')[0]}</b><span>Replay, </span><span>${BRAND.short}</span>`;
  $('#foot').innerHTML = `<div class="w"><div><img class="mark" src="img/logo.svg" alt="${BRAND.name}"><p>Fantasy football numbers, explained. A prototype, not connected with the NFL or its clubs.</p></div>
    <div><h2>Players</h2>${['QB', 'RB', 'WR', 'TE'].map(k => `<a href="#rankings-${k.toLowerCase()}">${cap(GROUP[k])}</a>`).join('')}</div><div><h2>This week</h2><a href="#matchups">Matchups</a><a href="#scores-all">Scores</a><a href="#team">My team</a></div><div><h2>About</h2><a href="#about">How the score works</a><a href="https://github.com/nflverse/nflverse-data">nflverse data</a></div><p>${SOURCE}</p></div>`;
  if (d?.st) Object.assign(st, d.st);
  const saved = store.get('lineup-2025b');
  if (saved && SLOTS.every(s => mine(saved[s.id]) && PLAYERS[saved[s.id]].pos === s.pos) && new Set(Object.values(saved)).size === SLOTS.length) st.lineup = saved;
  show(); if (d?.typed && $('#q')) $('#q').value = d.typed;
  if (d && $('#log')) $('#log').scrollTop = 1e6;
  playOne();
}
const hot = window.claude?.hot; hot?.snapshot?.(() => ({ st, typed: $('#q')?.value }));
hot?.ready ? hot.ready(boot) : boot(hot?.data);
}
