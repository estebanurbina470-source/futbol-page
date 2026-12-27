{
const { leagues: LG, teams: T, matches: M, friends: FR, TODAY, rnd, shots, assist } = DATA;
const $ = s => document.querySelector(s), all = s => [...document.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const get = id => M.find(m => m.id === id), nm = t => T[t].name, r1 = x => Math.round(x * 10) / 10;
const sum = (a, f) => a.reduce((n, x) => n + f(x), 0);
const isNow = m => m.r === LG[m.league].round;
const START = M.filter(m => m.st === 'live').map(m => [m.id, m.min]);
const plus = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;

/* ---------- What this visitor saved (this browser only) ---------- */
const DEF = { fav: ['ars', 'bar', 'uni'], bell: true, hide: false, leagues: [], pred: { 'pl27-0': [1, 1], 'pl27-1': [2, 0], 'pl27-2': [1, 2], 'll25-0': [2, 1], 'll25-1': [2, 1], 'pe5-0': [1, 1], 'pl27-4': [2, 1] } };
let S = { ...DEF };
try { S = { ...S, ...JSON.parse(localStorage.getItem('franja1') || '{}') } } catch {}
const save = () => { try { localStorage.setItem('franja1', JSON.stringify(S)) } catch {} };
const isF = t => S.fav.includes(t), follows = m => isF(m.h) || isF(m.a);
let filter = 'all', day = 0, tab = 'overview', q = '', homeLg = 'pl', lgRound = {}, shotI = null, allStats = false, shown = new Set();

/* ---------- Reading a match ---------- */
const score = m => m.st === 'pre' ? null : [0, 1].map(s => m.goals.filter(g => g[1] === s && g[0] <= m.min).length);
const hidden = m => S.hide && m.st !== 'pre' && m.day >= -1 && !shown.has(m.id);
const see = m => hidden(m) ? null : score(m);
const seen = m => shots(m).filter(x => m.st !== 'pre' && x.min <= m.min);
const date = d => new Date(TODAY.getFullYear(), TODAY.getMonth(), TODAY.getDate() + d);
const fmt = (d, o) => date(d).toLocaleDateString('en-GB', o);
const dayName = d => d === 0 ? 'Today' : d === 1 ? 'Tomorrow' : d === -1 ? 'Yesterday' : fmt(d, { weekday: 'short', day: 'numeric', month: 'short' });
const stats = m => {
  const k = m.min / 90, sh = seen(m), two = f => [0, 1].map(f), d = T[m.h].str - T[m.a].str;
  const pos = Math.max(28, Math.min(72, Math.round(50 + d * 2.2 + (rnd(m.id + 'pos') - .5) * 16)));
  const by = (s, f = () => 1) => sum(sh.filter(x => x.s === s), f), pass = two(s => Math.round(k * (s ? 100 - pos : pos) * (8 + rnd(m.id + 'pa' + s) * 1.5)));
  const out = [
    ['Possession', pos, 100 - pos, '%'], ['Shots', ...two(s => by(s))], ['Shots on target', ...two(s => by(s, x => x.res === 'goal' || x.res === 'saved'))],
    ['Expected goals (xG)', ...two(s => by(s, x => x.xg).toFixed(2))], ['Big chances', ...two(s => by(s, x => x.xg >= .3))], ['Shots inside the box', ...two(s => by(s, x => x.x <= 16.5))],
    ['Corners', ...two(s => Math.round(k * (2 + rnd(m.id + 'c' + s) * 7)))], ['Passes', ...pass], ['Pass accuracy', ...two(s => Math.round(74 + T[s ? m.a : m.h].str + rnd(m.id + 'ac' + s) * 6)), '%'],
    ['Tackles won', ...two(s => Math.round(k * (8 + rnd(m.id + 'tk' + s) * 10)))], ['Fouls', ...two(s => Math.round(k * (7 + rnd(m.id + 'f' + s) * 8)))], ['Offsides', ...two(s => Math.round(k * rnd(m.id + 'of' + s) * 4))]];
  return LG[m.league].detail ? out : out.filter(x => !['Expected goals (xG)', 'Big chances', 'Shots inside the box', 'Pass accuracy'].includes(x[0]));
};
/* Plain-language reading, written from the numbers on the page */
const explain = m => {
  if (m.st === 'pre') { const c = chance(m), i = c[0] >= c[2] ? 0 : 1, n = [nm(m.h), nm(m.a)]; return Math.abs(c[0] - c[2]) < 8 ? `There's little between ${n[0]} and ${n[1]} on this season's strength. A draw is a real possibility.` : `${n[i]} start as favourites with a ${c[i * 2]}% chance of winning. ${n[1 - i]} have ${c[2 - i * 2]}%.` }
  const s = score(m), x = stats(m), n = [nm(m.h), nm(m.a)], live = m.st === 'live', w = s[0] === s[1] ? -1 : s[0] > s[1] ? 0 : 1, b = x[0][1] >= 50 ? 0 : 1, on = x[2], o = on[1] === on[2] ? -1 : on[1] > on[2] ? 0 : 1;
  let r = w < 0 ? `It ${live ? 'is' : 'finished'} ${s.join('-')}. ` : `${n[w]} ${live ? 'lead' : 'won'} ${s[w]}-${s[1 - w]}. `;
  r += x[0][1] === 50 ? 'Possession is even' : `${n[b]} ${live ? 'have' : 'had'} more of the ball (${x[0][1 + b]}%)`;
  r += o < 0 ? `, and both sides ${live ? 'have' : 'had'} ${on[1]} on target.` : (o === b ? ' and also' : `, but ${n[o]}`) + ` ${live ? 'have' : 'had'} more shots on target, ${on[1 + o]} to ${on[2 - o]}.`;
  if (LG[m.league].detail && w >= 0 && +x[3][1 + w] + .4 < +x[3][2 - w]) r += ` ${n[1 - w]} created the better chances, so the score flatters ${n[w]}.`;
  return r };
/* Chance of winning: strength of both sides, score and minutes left */
const chance = m => {
  if (m.st === 'fin') { const s = score(m); return s[0] > s[1] ? [100, 0, 0] : s[0] < s[1] ? [0, 0, 100] : [0, 100, 0] }
  const s = score(m) || [0, 0], left = (94 - m.min) / 94, d = (T[m.h].str - T[m.a].str) * .13, P = l => { let p = Math.exp(-l), o = [p]; for (let i = 1; i < 9; i++) o.push(p *= l / i); return o };
  const a = P(1.45 * Math.exp(d) * left), b = P(1.1 * Math.exp(-d) * left), r = [0, 0, 0];
  a.forEach((x, i) => b.forEach((y, j) => { const e = s[0] + i - s[1] - j; r[e > 0 ? 0 : e ? 2 : 1] += x * y }));
  const h = Math.round(r[0] * 100), z = Math.round(r[2] * 100); return [h, 100 - h - z, z] };
/* A player's rating is 6.5 plus the listed parts, so it can always be explained */
const POS = n => n === 1 ? 'Goalkeeper' : n < 6 ? 'Defender' : [6, 8, 10].includes(n) ? 'Midfielder' : 'Forward';
const rate = (m, s, n) => {
  const key = m.id + s + '-' + n, k = m.min / 90, mine = seen(m).filter(x => x.s === s && x.n === n), p = [], add = (l, c, v) => { v = r1(v); if (c && v) p.push([l, c, v]) };
  const g = m.goals.filter(x => x[0] <= m.min), gl = g.filter(x => x[1] === s && x[2] === n).length, as = g.filter(x => x[1] === s && assist(m, x) === n).length;
  add(plus(gl, 'goal'), gl, gl); add(plus(as, 'assist'), as, as * .7);
  const sv = mine.filter(x => x.res === 'saved').length, ms = mine.filter(x => x.res === 'missed').length; add(plus(sv, 'shot') + ' on target, saved', sv, sv * .2); add(plus(ms, 'shot') + ' off target', ms, ms * -.1);
  const acc = Math.round(70 + T[s ? m.a : m.h].str + rnd(key + 'a') * 16); add(`${acc}% of passes completed`, 1, (acc - 80) / 22);
  const tk = Math.round(k * rnd(key + 't') * (n < 7 ? 6 : 2.5)); if (n > 1) add(plus(tk, 'tackle') + ' won', tk, tk * .15);
  const ls = Math.round(k * rnd(key + 'l') * (n < 6 ? 5 : 11)); if (n > 1) add(`Lost the ball ${plus(ls, 'time')}`, ls, ls * -.07);
  const con = g.filter(x => x[1] !== s).length; if (n === 1) { const v = seen(m).filter(x => x.s !== s && x.res === 'saved').length; add(plus(v, 'save'), v, v * .25) }
  if (n < 6) { add(plus(con, 'goal') + ' conceded', con, con * -.3); if (!con && m.min >= 60) add('Clean sheet', 1, .5) }
  if (m.cards.some(c => c[0] <= m.min && c[1] === s && c[2] === n)) add('Yellow card', 1, -.3);
  return { r: Math.max(3, Math.min(10, r1(6.5 + sum(p, x => x[2])))), parts: p } };
const ratings = m => [m.h, m.a].flatMap((t, s) => Object.keys(T[t].squad).map(n => ({ t, s, n: +n, m, ...rate(m, s, +n) }))).sort((a, b) => b.r - a.r);

/* ---------- Season totals ---------- */
const counted = m => m.st !== 'pre' && !hidden(m);
const table = l => { const t = {}; LG[l].ids.forEach(i => t[i] = { t: i, p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0, f: [], live: false });
  M.forEach(m => { if (m.league !== l || !counted(m)) return; const s = score(m); [m.h, m.a].forEach((k, i) => { const x = t[k], d = s[i] - s[1 - i], c = d > 0 ? 'W' : d < 0 ? 'L' : 'D'; x.p++; x.gf += s[i]; x.ga += s[1 - i]; x[c.toLowerCase()]++; x.pts += d > 0 ? 3 : d ? 0 : 1; x.f.push(c); if (m.st === 'live') x.live = true }) });
  return Object.values(t).sort((a, b) => b.pts - a.pts || (b.gf - b.ga) - (a.gf - a.ga) || b.gf - a.gf || nm(a.t).localeCompare(nm(b.t))) };
const leaders = l => { const o = {}, add = (t, n, k) => { const e = o[t + n] ??= { t, n, g: 0, a: 0 }; e[k]++ };
  M.forEach(m => { if (m.league === l && counted(m)) m.goals.forEach(g => { if (g[0] > m.min) return; const t = g[1] ? m.a : m.h, a = assist(m, g); add(t, g[2], 'g'); if (a) add(t, a, 'a') }) }); return Object.values(o) };
const top = (l, k, n) => leaders(l).sort((a, b) => b[k] - a[k] || b.g + b.a - a.g - a.a).slice(0, n);
const points = (p, s) => !p || !s ? 0 : p[0] === s[0] && p[1] === s[1] ? 5 : Math.sign(p[0] - p[1]) === Math.sign(s[0] - s[1]) ? 3 : 0;
const pick = (f, m) => [0, 1].map(i => Math.floor(rnd(f + m.id + i) * (i ? 2.3 : 2.9)));
const ranking = () => { const w = M.filter(m => isNow(m) && DEF.pred[m.id] && counted(m)); return [...FR.map(([n, b]) => ({ n, p: b + sum(w, m => points(pick(n, m), score(m))) })), { n: 'You', me: 1, p: 27 + sum(M.filter(m => isNow(m) && S.pred[m.id] && counted(m)), m => points(S.pred[m.id], score(m))) }].sort((a, b) => b.p - a.p) };

/* ---------- Drawing ---------- */
const lum = h => { h = h.replace('#', ''); if (h.length === 3) h = [...h].map(c => c + c).join(''); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)) };
const L = c => { const [r, g, b] = c.map(v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b };
const ground = t => { let c = lum(T[t].a), o = lum(T[t].b); if (L(c) > .4 && L(o) < .4) c = o; while (1.05 / (L(c) + .05) < 5.2) c = c.map(v => v * .94); return `rgb(${c.map(Math.round)})` };
const G = Object.fromEntries(Object.keys(T).map(t => [t, ground(t)]));
const shirt = (t, num) => { const { pattern: k, a, b } = T[t], p = { solid: `<path d="M34 10Q50 21 66 10L69 11Q50 28 31 11ZM3 36L17 49L20 46L6 33ZM97 36L83 49L80 46L94 33Z" fill="${b}"/>`, sleeves: `<path d="M0 0H24V100H0ZM76 0H100V100H76Z" fill="${b}"/>`, stripes: [24, 42, 60, 78].map(x => `<rect x="${x - 3}" width="9" height="100" fill="${b}"/>`).join(''), halves: `<rect x="50" width="50" height="100" fill="${b}"/>`, sash: `<path d="M14 8L34 4L88 84L74 100Z" fill="${b}"/>`, hoop: `<rect y="44" width="100" height="18" fill="${b}"/>` }[k];
  return `<svg viewBox="0 0 100 100" aria-hidden="true"><g clip-path="url(#jc)"><rect width="100" height="100" fill="${a}"/>${p}<path d="M66 0H100V100H60Q74 60 66 0Z" fill="#20000a" opacity=".14"/></g><path d="M34 10Q50 21 66 10L78 14L97 36L83 49L76 42V92H24V42L17 49L3 36L22 14Z" fill="none" stroke="var(--edge)" stroke-width="2"/>${num ? `<circle cx="50" cy="56" r="21" fill="#fff"/><text x="50" y="67" text-anchor="middle" font-size="31" font-weight="700" fill="#1b1214" stroke="none">${num}</text>` : ''}</svg>` };
const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l2.800 5.800 6.200.9-4.500 4.400 1.100 6.300L12 17.400 6.400 20.400l1.100-6.300L3 9.700l6.200-.9z"/></svg>';
const starBtn = t => `<button class="star" data-act="fav" data-v="${t}" aria-pressed="${isF(t)}" aria-label="Follow ${nm(t)}">${STAR}</button>`;
const team = t => `<a class="tm" href="#team-${t}">${shirt(t)}<span>${nm(t)}</span></a>`;
const press = (act, v, l, on) => `<button data-act="${act}" data-v="${v}" aria-pressed="${on}">${l}</button>`;

const hint = m => { if (m.st !== 'live' || hidden(m)) return ''; const s = score(m), d = Math.abs(s[0] - s[1]); if (m.min >= 70 && d <= 1) return 'Close finish'; const g = m.goals.filter(g => g[0] <= m.min && m.min - g[0] <= 5)[0]; return g ? `Just scored: ${nm(g[1] ? m.a : m.h)}` : '' };
const row = (m, dated) => { const s = see(m), h = hint(m); return `<a class="row" href="#match-${m.id}"><div class="when">${m.st === 'live' ? `<span class="live" data-min="${m.id}">${m.min}'</span><small>live</small>` : (m.st === 'fin' ? 'FT' : m.t) + (dated ? `<small>${fmt(m.day, { day: 'numeric', month: 'short' })}</small>` : '')}</div><div>${[m.h, m.a].map(t => `<div class="tm">${shirt(t)}<span>${nm(t)}</span>${isF(t) ? '<span class="st" role="img" aria-label="following">★</span>' : ''}</div>`).join('')}${h ? `<div class="hint">${h}</div>` : ''}</div><div class="sc ${m.st === 'live' ? 'live' : ''}">${s ? s.map((v, i) => `<span class="${m.st === 'fin' && v < s[1 - i] ? 'lose' : ''}">${v}</span>`).join('') : hidden(m) ? '<span aria-label="score hidden">?</span><span>?</span>' : ''}</div></a>` };
const hero = (m, link) => { const s = see(m), g = i => m.goals.filter(x => x[1] === i && x[0] <= m.min).map(x => `${T[i ? m.a : m.h].squad[x[2]]} ${x[0]}'`).join('<br>'), st = `style="--h:${G[m.h]};--a:${G[m.a]}"`;
  const mid = s ? `<b>${s.join(' - ')}</b>` : hidden(m) ? (link ? '<b class="hr">? - ?</b>' : `<b class="hr">? - ?</b><button data-act="reveal" data-v="${m.id}">Show score</button>`) : `<b class="hr">${m.t}</b>`;
  const inner = `<div class="wrap"><div class="duel"><div class="side">${shirt(m.h)}<span>${nm(m.h)}</span></div><div class="mid"><em>${m.st === 'live' ? `<span data-min="${m.id}">${m.min}'</span>` : m.st === 'fin' ? 'Full time' : dayName(m.day)}</em>${mid}</div><div class="side">${shirt(m.a)}<span>${nm(m.a)}</span></div></div>${link || !s || !(s[0] + s[1]) ? '' : `<div class="goals"><div>${g(0)}</div><div>${g(1)}</div></div>`}</div><div class="foot wrap"><span>${LG[m.league].name}, round ${m.r}</span>${link ? '<b>Open match</b>' : ''}</div>`;
  return link ? `<a class="hero" ${st} href="#match-${m.id}">${inner}</a>` : `<section class="hero" ${st}>${inner}</section>` };
const rank = () => `<ol class="rank">${ranking().map((x, i) => `<li class="${x.me ? 'me' : ''}"><b>${i + 1}</b><span>${x.n}</span><b>${x.p}</b></li>`).join('')}</ol>`;
const mini = (l, n) => `<table><thead><tr><th>#</th><th>Team</th><th>P</th><th>GD</th><th>Pts</th></tr></thead><tbody>${table(l).slice(0, n).map((x, i) => `<tr class="${isF(x.t) ? 'fav' : ''}"><td>${i + 1}</td><td>${team(x.t)}</td><td>${x.p}</td><td>${x.gf - x.ga > 0 ? '+' : ''}${x.gf - x.ga}</td><td class="p">${x.pts}</td></tr>`).join('')}</tbody></table>`;
const pbtn = (t, n, sub, val, mid = '') => `<li><button data-act="player" data-v="${t}" data-i="${n}" data-m="${mid}">${shirt(t)}<span><strong>${T[t].squad[n]}</strong><small>${sub}</small></span><b>${val}</b></button></li>`;
const pills = (act, v) => `<div class="chips" style="margin:10px 0">${Object.values(LG).map(l => press(act, l.id, l.name, v === l.id)).join('')}</div>`;
const AD = '<div class="ad">Sponsor space. One fixed slot per page, never a pop-up and never over a score.</div>';

const days = [...new Set(M.filter(m => Math.abs(m.day) < 10).map(m => m.day))].sort((a, b) => a - b);
const V = {
matches() {
  const live = M.filter(m => m.st === 'live'), today = M.filter(m => m.day === 0);
  const f = live.find(follows) || today.find(m => follows(m) && m.st === 'pre') || live[0] || today.find(m => m.st === 'pre');
  let list = M.filter(m => m.day === day); if (filter === 'live') list = list.filter(m => m.st === 'live'); if (filter === 'fav') list = list.filter(follows);
  const ord = { live: 0, pre: 1, fin: 2 }, groups = Object.values(LG).map(l => [l, list.filter(m => m.league === l.id).sort((a, b) => ord[a.st] - ord[b.st] || a.t.localeCompare(b.t))]).filter(g => g[1].length);
  const feed = today.filter(m => m.st !== 'pre' && !hidden(m)).flatMap(m => m.goals.filter(g => g[0] <= m.min).map(g => ({ m, g, ago: m.st === 'live' ? m.min - g[0] : 200 - g[0] }))).sort((a, b) => a.ago - b.ago).slice(0, 5);
  const best = today.filter(m => m.st !== 'pre' && m.min > 25 && !hidden(m)).flatMap(m => ratings(m).slice(0, 2)).sort((a, b) => b.r - a.r).slice(0, 5);
  const big = M.filter(m => m.st === 'pre' && m.day < 9).sort((a, b) => T[b.h].str + T[b.a].str - T[a.h].str - T[a.a].str).slice(0, 4).sort((a, b) => a.day - b.day);
  const ask = M.filter(m => m.st === 'pre' && isNow(m) && !S.pred[m.id]).length;
  return `<h1 class="vh">Football live scores</h1>${hero(f, 1)}<div class="wrap cols three">
  <aside class="left"><h2>Leagues</h2>${Object.values(LG).map(l => `<a href="#league-${l.id}">${l.name}</a>`).join('')}<h2 class="gap">Your teams</h2>${S.fav.map(t => `<a href="#team-${t}">${shirt(t)}${nm(t)}</a>`).join('') || '<p class="soft sm">Follow a team to pin it here.</p>'}</aside>
  <section><div class="bar"><h2>${day ? dayName(day) : "Today's matches"}</h2><div class="chips">${press('filter', 'all', 'All', filter === 'all')}${press('filter', 'live', `Live ${live.length}`, filter === 'live')}${press('filter', 'fav', 'Your teams', filter === 'fav')}</div></div>
  <div class="days" id="days">${days.map(d => `<button data-act="day" data-v="${d}" aria-pressed="${d === day}"><small>${d ? fmt(d, { weekday: 'short' }) : 'Today'}</small>${fmt(d, { day: 'numeric' })}</button>`).join('')}</div>
  ${groups.map(([l, ms]) => `<h3 class="lg"><a href="#league-${l.id}">${l.name}</a><small>${l.country}, round ${ms[0].r}</small></h3>${ms.map(m => row(m)).join('')}`).join('') || `<p class="empty">${filter === 'live' ? 'Nothing is live on this day.' : filter === 'fav' ? 'None of your teams play on this day. Add more under Following.' : 'No matches on this day.'}</p>`}
  <h2 class="gap" style="margin-bottom:6px">Big matches coming up</h2>${big.map(m => row(m, 1)).join('')}</section>
  <aside>${feed.length ? `<h2>Latest goals</h2><ul class="plist">${feed.map(({ m, g }) => { const t = g[1] ? m.a : m.h; return `<li><a class="row" style="border:0;grid-template-columns:28px minmax(0,1fr) auto" href="#match-${m.id}">${shirt(t)}<span style="line-height:1.25"><strong>${T[t].squad[g[2]]}</strong><small>${nm(m.h)} v ${nm(m.a)}</small></span><b>${g[0]}'</b></a></li>` }).join('')}</ul>` : ''}
  ${best.length ? `<h2 class="gap">Best players today</h2><ul class="plist">${best.map(p => pbtn(p.t, p.n, p.parts.filter(x => x[2] > 0).sort((a, b) => b[2] - a[2]).slice(0, 2).map((x, i) => i ? x[0].toLowerCase() : x[0]).join(', '), p.r.toFixed(1), p.m.id)).join('')}</ul>` : ''}
  <h2 class="gap">Standings</h2>${pills('home', homeLg)}${mini(homeLg, 6)}<div class="acts"><a class="btn alt" href="#league-${homeLg}">Full table</a></div>
  <h2 class="gap">Top scorers</h2><ul class="plist">${top(homeLg, 'g', 4).map(p => pbtn(p.t, p.n, nm(p.t), p.g)).join('')}</ul>
  <h2 class="gap">Predictions with friends</h2>${rank()}<div class="acts"><a class="btn" href="#predictions">${ask ? `Predict ${plus(ask, 'match', 'matches')}` : 'See your predictions'}</a></div>${AD}</aside></div>` },

leagues() { return `<div class="wrap head"><h1>Leagues</h1></div><div class="wrap cols" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr))">${Object.values(LG).map(l => `<section><h2><a href="#league-${l.id}">${l.name}</a></h2><p class="soft">${l.country}, round ${l.round}</p>${mini(l.id, 5)}<div class="acts"><a class="btn alt" href="#league-${l.id}">Open ${l.name}</a></div></section>`).join('')}</div>` },
league(id) {
  const l = LG[id], t = ['table', 'fixtures', 'players'].includes(tab) ? tab : 'table', r = lgRound[id] ?? l.round, n = l.ids.length;
  const body = {
  table: () => `<table><thead><tr><th>#</th><th>Team</th><th>P</th><th class="wide">W</th><th class="wide">D</th><th class="wide">L</th><th class="wide">GF</th><th class="wide">GA</th><th>GD</th><th class="wide">Last 5</th><th>Pts</th></tr></thead><tbody>${table(id).map((x, i) => `<tr class="${isF(x.t) ? 'fav' : ''}"><td><span class="pos ${i < l.top ? 'cl' : i >= n - l.down ? 'rel' : ''}">${i + 1}</span></td><td><a class="tm" href="#team-${x.t}">${shirt(x.t)}<span>${nm(x.t)}</span>${x.live ? '<span class="tag">live</span>' : ''}</a></td><td>${x.p}</td><td class="wide">${x.w}</td><td class="wide">${x.d}</td><td class="wide">${x.l}</td><td class="wide">${x.gf}</td><td class="wide">${x.ga}</td><td>${x.gf - x.ga > 0 ? '+' : ''}${x.gf - x.ga}</td><td class="wide"><span class="form">${x.f.slice(-5).map(c => `<i class="${c}">${c}</i>`).join('')}</span></td><td class="p">${x.pts}</td></tr>`).join('')}</tbody></table><div class="key soft sm">${l.top ? '<span><i class="pos cl" style="font-style:normal">1</i>Champions League places</span><span><i class="pos rel" style="font-style:normal">18</i>Relegation places</span>' : 'Cup and relegation places will appear once the 2027 format is confirmed.'}</div>`,
  fixtures: () => `<div class="bar" style="justify-content:flex-start"><div class="chips"><button data-act="round" data-v="-1" data-m="${id}" aria-label="Previous round" ${r < 2 ? 'disabled' : ''}>‹</button></div><h2>Round ${r}</h2><div class="chips"><button data-act="round" data-v="1" data-m="${id}" aria-label="Next round" ${r >= l.round + 2 ? 'disabled' : ''}>›</button></div></div>${M.filter(m => m.league === id && m.r === r).sort((a, b) => a.day - b.day || a.t.localeCompare(b.t)).map(m => row(m, 1)).join('')}`,
  players: () => `<div class="pair"><section><h2>Goals</h2><ul class="plist">${top(id, 'g', 10).map(p => pbtn(p.t, p.n, nm(p.t), p.g)).join('')}</ul></section><section><h2>Assists</h2><ul class="plist">${top(id, 'a', 10).map(p => pbtn(p.t, p.n, nm(p.t), p.a)).join('')}</ul></section></div>` };
  return `<div class="wrap head"><h1>${l.name}</h1><p class="soft">${l.country}, round ${l.round}</p>${tabs([['table', 'Table'], ['fixtures', 'Matches'], ['players', 'Players']], t)}${body[t]()}<div style="height:48px"></div></div>` },
team(t) {
  const x = table(T[t].league), i = x.findIndex(y => y.t === t), y = x[i], ms = M.filter(m => m.h === t || m.a === t), ld = Object.fromEntries(leaders(T[t].league).filter(p => p.t === t).map(p => [p.n, p]));
  return `<section class="club" style="--h:${G[t]}"><div class="wrap">${shirt(t)}<div><h1>${nm(t)}</h1><p>${plus(y.pts, 'point')} from ${plus(y.p, 'match', 'matches')}, position ${i + 1} in <a href="#league-${T[t].league}">${LG[T[t].league].name}</a></p><button class="follow" data-act="fav" data-v="${t}" aria-pressed="${isF(t)}">${STAR}${isF(t) ? 'Following' : 'Follow'}</button></div></div></section><div class="wrap cols" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr))"><section><h2>Next</h2>${ms.filter(m => m.st === 'pre').map(m => row(m, 1)).join('')}<h2 class="gap">Results</h2>${ms.filter(m => m.st !== 'pre').reverse().slice(0, 6).map(m => row(m, 1)).join('')}</section><section><h2>First eleven</h2><ul class="plist">${Object.keys(T[t].squad).map(n => pbtn(t, n, `${n}, ${POS(+n).toLowerCase()}`, ld[n]?.g ? plus(ld[n].g, 'goal') : '')).join('')}</ul></section></div>` },
match(id) {
  const m = get(id), pre = m.st === 'pre', L = LG[m.league], tb = [['overview', 'Overview'], ['stats', 'Stats'], ['lineups', 'Ratings'], ['shots', 'Shots'], ['predict', 'Predict']], t = tb.some(x => x[0] === tab) ? tab : 'overview';
  if (hidden(m)) return `<h1 class="vh">${nm(m.h)} v ${nm(m.a)}</h1>${hero(m)}<div class="wrap"><p class="empty">Scores are hidden, so the timeline, stats and ratings for this match are too. Show the score to see everything.</p></div>`;
  const wait = x => `<p class="empty">${x} appear once the match starts.</p>`, nms = `<div class="names"><span>${nm(m.h)}</span><span>${nm(m.a)}</span></div>`;
  const body = {
  overview() { const ev = [...m.goals.map(g => [...g, 'g']), ...m.cards.map(c => [...c, 'c'])].filter(e => !pre && e[0] <= m.min).sort((a, b) => b[0] - a[0]), last = t => { const y = table(m.league).find(x => x.t === t); return `<div class="bar" style="margin:0;padding:8px 0;border-bottom:1px solid var(--line)">${team(t)}<span class="form">${y.f.slice(-5).map(c => `<i class="${c}">${c}</i>`).join('')}</span></div>` }, met = M.filter(x => x.id !== id && x.st === 'fin' && [m.h, m.a].includes(x.h) && [m.h, m.a].includes(x.a));
    return `<div class="pair"><section><h2>${pre ? 'What to expect' : m.st === 'live' ? "What's happening" : 'How it went'}</h2><p class="why" data-why>${explain(m)}</p>${m.st === 'fin' ? '' : `<h2 class="gap">Chance of winning</h2><div data-chance>${chanceHtml(m)}</div>`}${pre ? '' : `<h2 class="gap">Who's on top</h2><p class="soft sm">Taller bars mean more pressure. Circles are goals.</p><svg class="chart" data-mom role="img" aria-label="Pressure by each side through the match"></svg>`}</section><section>${pre ? '' : `<h2>Key moments</h2>${ev.length ? `<ul class="ev">${ev.map(e => { const P = T[e[1] ? m.a : m.h].squad, as = e[3] === 'g' && assist(m, e), h = e[3] === 'g' ? `<strong>${P[e[2]]} scores</strong>${as ? `<small>Assist: ${P[as]}</small>` : ''}` : `<span class="card" role="img" aria-label="Yellow card"></span>${P[e[2]]}`; return `<li><div>${e[1] ? '' : h}</div><b>${e[0]}'</b><div>${e[1] ? h : ''}</div></li>` }).join('')}</ul>` : '<p class="empty">No goals or cards yet.</p>'}`}<h2 class="${pre ? '' : 'gap'}">Last five matches</h2>${last(m.h)}${last(m.a)}${met.length ? `<h2 class="gap">Earlier this season</h2>${met.map(x => row(x, 1)).join('')}` : ''}</section></div>` },
  stats: () => pre ? wait('Stats') : `<div style="max-width:760px" data-stats>${statHtml(m)}</div><div class="acts" style="margin-bottom:48px"><button class="btn alt" data-act="more">${allStats ? 'Show the three that matter' : 'Show all stats'}</button></div>`,
  lineups() { if (pre) return wait('Lineups and ratings'); const R = ratings(m), by = Object.fromEntries(R.map(p => [p.s + '-' + p.n, p])), F = [[1, 50, 6.5], [2, 85, 18], [4, 63, 17], [5, 37, 17], [3, 15, 18], [8, 50, 28], [6, 25, 29], [10, 75, 29], [7, 84, 40], [9, 50, 42], [11, 16, 40]];
    return `<div class="pair"><section><div class="pitch"><svg viewBox="0 0 100 150" aria-hidden="true"><path d="M3 3H97V147H3ZM3 75H97M25 3V21H75V3M25 147V129H75V147"/><circle cx="50" cy="75" r="13"/></svg>${[m.h, m.a].map((t, s) => F.map(([n, x, y]) => `<button class="pl" data-act="player" data-v="${t}" data-i="${n}" data-m="${id}" style="left:${s ? 100 - x : x}%;top:${s ? 100 - y : y}%">${shirt(t, n)}<b class="rt ${R[0].s === s && R[0].n === n ? 'best' : ''}">${by[s + '-' + n].r.toFixed(1)}</b>${T[t].squad[n]}</button>`).join('')).join('')}</div><p class="soft sm" style="text-align:center;margin-top:10px">${nm(m.h)} at the top, ${nm(m.a)} below. Both 4-3-3.</p></section><section><h2>Best in this match</h2><p class="soft sm">Tap any player to see exactly how the rating adds up.</p><ul class="plist">${R.slice(0, 5).map(p => pbtn(p.t, p.n, nm(p.t), p.r.toFixed(1), id)).join('')}</ul></section></div>` },
  shots() { if (pre) return wait('Shots'); if (!L.detail) return `<div class="note" style="margin-bottom:48px"><h3>Shot positions aren't available for ${L.name}</h3><p>This league's data doesn't include shot positions or expected goals, so we leave them out instead of showing zeros. Shot counts are under Stats.</p></div>`;
    const X = seen(m), i = shotI != null && X[shotI] ? shotI : X.reduce((b, x, j) => x.xg > (X[b]?.xg ?? -1) ? j : b, 0), x = X[i], st = stats(m)[3], word = { goal: 'Goal', saved: 'Saved', missed: 'Off target', blocked: 'Blocked' };
    return `<div class="pair"><section>${nms}<svg class="shotmap" viewBox="0 0 105 68" style="margin-top:8px"><path class="ln" d="M1 1H104V67H1ZM52.500 1V67M1 14H17.500V54H1M104 14H87.500V54H104M1 25H6.500V43H1M104 25H98.500V43H104"/><circle class="ln" cx="52.500" cy="34" r="9"/><text x="52.500" y="6" text-anchor="middle">${nm(m.h)} shoot right</text>${X.map((s, j) => { const cx = s.s ? 1 + s.x : 104 - s.x, cy = s.s ? 34 + s.y : 34 - s.y, r = 1 + Math.sqrt(s.xg) * 3; return `<circle role="button" tabindex="0" data-act="shot" data-v="${j}" aria-label="${T[s.s ? m.a : m.h].squad[s.n]}, ${s.min} minutes, ${word[s.res]}" cx="${cx}" cy="${cy}" r="${r}" fill="${s.res === 'goal' ? '#fff' : j === i ? '#f2b800' : '#ffffff30'}" stroke="${j === i ? '#f2b800' : '#fff'}" stroke-width="${j === i ? .9 : .4}"/>` }).join('')}</svg><p class="soft sm" style="margin-top:8px">Bigger circles are better chances. Solid white is a goal. Tap one for details.</p></section><section>${x ? `<div class="who">${shirt(x.s ? m.a : m.h)}<div><h2>${T[x.s ? m.a : m.h].squad[x.n]}</h2><p>${word[x.res]}, ${x.min}'</p></div></div><p class="why">From ${Math.round(Math.hypot(x.x, x.y))} metres. A chance like this goes in about ${Math.max(1, Math.round(x.xg * 100))} times in 100.</p>` : '<p class="empty">No shots yet.</p>'}<h2 class="gap">Goals each side's chances were worth</h2><div class="names" style="margin-top:12px"><span class="big">${st[1]}</span><span class="big">${st[2]}</span></div>${nms}<p class="soft sm">Known as expected goals, or xG. Actual score: ${score(m).join('-')}.</p></section></div>` },
  predict() { const p = S.pred[id]; if (pre) return isNow(m) || m.day < 9 ? `<ul style="max-width:560px;padding-bottom:48px">${predCard(m)}</ul>` : '<p class="empty">Predictions for this match open later.</p>'; if (!isNow(m)) return '<p class="empty">There are no saved predictions for this match.</p>';
    return `<div style="max-width:560px;padding-bottom:48px"><h2>The office league</h2><ol class="rank">${[...(p ? [['You', p, 1]] : []), ...FR.map(([n]) => [n, pick(n, m)])].map(([n, k, me]) => `<li class="${me ? 'me' : ''}" style="grid-template-columns:minmax(0,1fr) auto 60px"><span>${n}</span><b>${k.join(' - ')}</b><b style="text-align:right">+${points(k, score(m))}</b></li>`).join('')}</ol></div>` } };
  return `<h1 class="vh">${nm(m.h)} v ${nm(m.a)}</h1>${hero(m)}<div class="wrap">${tabs(tb, t)}${body[t]()}</div>` },
following() { const l = Object.values(LG); return `<div class="wrap head"><h1>Following</h1><p class="soft">Your teams lead the home page and send goal alerts.</p><button class="switch" style="margin-top:10px" data-act="bell" role="switch" aria-checked="${S.bell}"><span>Goal alerts</span><i></i></button></div><div class="wrap" style="padding-bottom:48px"><h2 class="gap">Your teams</h2>${S.fav.length ? `<ul class="grid">${S.fav.map(tile).join('')}</ul>` : '<p class="empty">You are not following anyone yet. Pick a team below.</p>'}${l.map(x => `<h2 class="gap">${x.name}</h2><ul class="grid">${x.ids.filter(t => !isF(t)).map(tile).join('')}</ul>`).join('')}</div>` },
predictions() { const open = M.filter(m => m.st === 'pre' && isNow(m)).sort((a, b) => a.day - b.day || a.t.localeCompare(b.t)), done = M.filter(m => m.st !== 'pre' && isNow(m) && S.pred[m.id]);
  return `<div class="wrap head"><h1>Your predictions</h1><p class="soft">Exact score: 5 points. Right result: 3 points. Each one locks at kick-off.</p></div><div class="wrap cols"><section><h2>To play</h2><ul>${open.map(predCard).join('')}</ul></section><aside><h2>The office league</h2>${rank()}<div class="acts"><button class="btn" data-act="league">Create a league</button><button class="btn alt" data-act="copy" data-v="OFF-2027">Copy code OFF-2027</button></div>${S.leagues.length ? `<h2 class="gap">Your other leagues</h2>${S.leagues.map(l => `<div class="bar" style="margin:10px 0 0"><span><b>${esc(l.n)}</b><br><span class="soft sm">Just you so far</span></span><button class="btn alt" data-act="copy" data-v="${esc(l.c)}">Copy ${esc(l.c)}</button></div>`).join('')}` : ''}<h2 class="gap">How you're doing</h2><ul>${done.map(m => { const s = see(m), p = S.pred[m.id]; return `<li class="bar" style="margin:0;padding:10px 0;border-bottom:1px solid var(--line);flex-wrap:nowrap"><a href="#match-${m.id}"><b>${nm(m.h)} ${s ? s.join('-') : '?-?'} ${nm(m.a)}</b><br><span class="soft sm">You said ${p.join('-')}${m.st === 'live' ? ', still playing' : ''}</span></a><span class="pts">${s ? '+' + points(p, s) : ''}</span></li>` }).join('')}</ul></aside></div>` },
search() { return `<div class="wrap head" style="padding-bottom:48px"><h1 style="margin-bottom:14px">Search</h1><label for="q" class="vh">Team, player or league</label><input class="find" id="q" type="search" autocomplete="off" placeholder="Team, player or league" value="${esc(q)}"><div id="res">${results()}</div></div>` }
};
const tabs = (l, on) => `<div class="tabs" role="tablist">${l.map(([k, n]) => `<button role="tab" data-act="tab" data-v="${k}" aria-selected="${on === k}">${n}</button>`).join('')}</div>`;
const tile = t => `<li><a href="#team-${t}">${shirt(t)}<b>${nm(t)}</b></a>${starBtn(t)}</li>`;
const norm = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const results = () => { const k = norm(q.trim()); if (!k) return `<h2 class="gap">Popular teams</h2><ul class="grid">${Object.keys(T).sort((a, b) => T[b].str - T[a].str).slice(0, 8).map(tile).join('')}</ul>`;
  const ts = Object.keys(T).filter(t => norm(nm(t)).includes(k)), ls = Object.values(LG).filter(l => norm(l.name + l.country).includes(k)), ps = Object.keys(T).flatMap(t => Object.entries(T[t].squad).filter(([, n]) => norm(n).includes(k)).map(([n]) => [t, n])).slice(0, 12);
  return (ls.length ? `<h2 class="gap">Leagues</h2><div class="acts">${ls.map(l => `<a class="btn alt" href="#league-${l.id}">${l.name}</a>`).join('')}</div>` : '') + (ts.length ? `<h2 class="gap">Teams</h2><ul class="grid">${ts.map(tile).join('')}</ul>` : '') + (ps.length ? `<h2 class="gap">Players</h2><ul class="plist">${ps.map(([t, n]) => pbtn(t, n, nm(t), '')).join('')}</ul>` : '') || '<p class="empty">Nothing matches that. Check the spelling, or try a shorter name.</p>' };
const predCard = m => { const p = S.pred[m.id], st = i => `<div class="step"><button data-act="pred" data-m="${m.id}" data-i="${i}" data-v="1" aria-label="More goals for ${nm(i ? m.a : m.h)}">+</button><output>${p ? p[i] : '–'}</output><button data-act="pred" data-m="${m.id}" data-i="${i}" data-v="-1" aria-label="Fewer goals for ${nm(i ? m.a : m.h)}">−</button></div>`;
  return `<li class="pred"><div class="meta"><span>${LG[m.league].name}, ${dayName(m.day).toLowerCase() === 'today' ? 'today' : dayName(m.day)} ${m.t}</span><span>${p ? 'Saved' : 'Not predicted'}</span></div><div class="t">${shirt(m.h)}${nm(m.h)}</div><div class="steps">${st(0)}${st(1)}</div><div class="t">${shirt(m.a)}${nm(m.a)}</div></li>` };
const chanceHtml = m => { const c = chance(m); return `<div class="chance">${[nm(m.h), 'Draw', nm(m.a)].map((n, i) => `<div style="--v:${Math.max(c[i], 1)}"><i></i><b>${c[i]}%</b><span>${n}</span></div>`).join('')}</div>` };
const statHtml = m => { const all = stats(m), gap = x => Math.abs(x[1] - x[2]) / (+x[1] + +x[2] || 1), pickd = allStats ? all : [...all.slice(0, 1), ...all.slice(1, 7).filter(x => x[0] !== 'Offsides').sort((a, b) => gap(b) - gap(a)).slice(0, 2)];
  return `<h2>${allStats ? 'All stats' : 'The three that matter'}</h2>${allStats ? '' : '<p class="soft sm" style="margin-bottom:8px">Possession, plus the two biggest gaps between the sides.</p>'}<div class="names" style="margin-top:8px"><span>${nm(m.h)}</span><span>${nm(m.a)}</span></div>` + pickd.map(([l, a, b, u = '']) => { const t = +a + +b || 1; return `<div class="stat"><p><b>${a}${u}</b><span>${l}</span><b>${b}${u}</b></p><div><i><u style="width:${a / t * 100}%"></u></i><i><u style="width:${b / t * 100}%"></u></i></div></div>` }).join('') };
/* Pressure chart: one bar per 3 minutes */
const momentum = (m, svg) => { const W = svg.clientWidth, H = 170, c = 80, n = 30, w = W / n, X = seen(m), d = (T[m.h].str - T[m.a].str) * .04; let o = '';
  for (let i = 0; i < n && i * 3 < m.min; i++) { const wave = Math.sin(i * .55 + rnd(m.id) * 6) * .4 + (rnd(m.id + 'w' + i) - .5) * .5 + d + sum(X.filter(x => Math.abs(x.min - i * 3 - 1.5) <= 3), x => (x.s ? -1 : 1) * (.22 + x.xg * .6)), v = Math.max(-1, Math.min(1, wave)), h = Math.max(2, Math.abs(v) * 56); o += `<rect x="${i * w + 1}" y="${v > 0 ? c - h : c}" width="${w - 2}" height="${h}" fill="var(--${v > 0 ? 'red' : 'ink'})"/>` }
  m.goals.filter(g => g[0] <= m.min).forEach(g => { o += `<circle cx="${Math.min(W - 8, g[0] / 90 * W)}" cy="${g[1] ? c + 66 : c - 66}" r="6" fill="var(--${g[1] ? 'ink' : 'red'})"/>` });
  svg.innerHTML = o + `<path d="M0 ${c}H${W}M${W / 2} 22V138" stroke="var(--soft)" stroke-width="1"/><text x="0" y="12" fill="var(--red)">${nm(m.h)}</text><text x="0" y="${H - 4}" fill="var(--ink)">${nm(m.a)}</text><text x="${W}" y="${H - 4}" text-anchor="end" fill="var(--soft)">Full time</text><text x="${W / 2}" y="${H - 4}" text-anchor="middle" fill="var(--soft)">Half time</text>` };
const openPlayer = (t, n, mid) => { const m = mid && get(mid), P = T[t], ld = leaders(P.league).find(p => p.t === t && p.n === +n) || { g: 0, a: 0 }, ms = M.filter(x => (x.h === t || x.a === t) && counted(x) && x.min > 25).slice(-5), rs = ms.map(x => rate(x, x.a === t ? 1 : 0, +n).r), R = m && rate(m, m.a === t ? 1 : 0, +n);
  $('#dlg').innerHTML = `<div class="who">${shirt(t, n)}<div><h2>${P.squad[n]}</h2><p class="soft"><a href="#team-${t}">${P.name}</a>, ${POS(+n).toLowerCase()}</p></div>${R ? `<span class="big">${R.r.toFixed(1)}</span>` : ''}</div>${R ? `<h3>How this rating adds up</h3><ul class="parts"><li><span>Every player starts at</span><b>6.5</b></li>${R.parts.map(x => `<li><span>${x[0]}</span><b class="${x[2] < 0 ? 'neg' : ''}">${x[2] > 0 ? '+' : '−'}${Math.abs(x[2]).toFixed(1)}</b></li>`).join('')}</ul>` : ''}<h3 style="margin-top:20px">Last five ratings</h3><div class="last">${rs.map(v => `<div>${v.toFixed(1)}<i style="height:${Math.max(4, (v - 4) * 14)}px"></i></div>`).join('')}</div><p style="margin-top:14px">${plus(ld.g, 'goal')} and ${plus(ld.a, 'assist')} this season.</p><div class="acts"><button class="btn alt" data-act="close">Close</button></div>`; $('#dlg').showModal() };

/* ---------- Pages ---------- */
const NAV = [['matches', 'Matches', 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4'], ['leagues', 'Leagues', 'M7 4h10v6a5 5 0 0 1-10 0zM7 6H4q0 5 4 5M17 6h3q0 5-4 5M12 15v5M8 20h8'], ['following', 'Following', 'M12 3l2.800 5.800 6.200.9-4.500 4.400 1.100 6.300L12 17.400 6.400 20.400l1.100-6.300L3 9.700l6.200-.9z'], ['predictions', 'Predictions', 'M4 20h16M7 20V11M12 20V5M17 20v-6']];
const route = () => { const h = location.hash.slice(1), x = h.match(/^(match|team|league)-(.+)/); if (x && { match: get, team: k => T[k], league: k => LG[k] }[x[1]](x[2])) return [x[1], x[2]]; return [V[h] && h.length > 6 || h === 'search' ? h : 'matches'] };
const key = e => e?.dataset?.act ? `[data-act="${e.dataset.act}"]` + ['v', 'm', 'i'].filter(k => e.dataset[k] != null).map(k => `[data-${k}="${e.dataset[k]}"]`).join('') : e?.getAttribute?.('href') ? `a[href="${e.getAttribute('href')}"]` : null;
const paint = () => { const [v, a] = route(), s = $('[data-mom]'); if (v === 'match' && s) momentum(get(a), s) };
const draw = () => { const [v, a] = route(), act = document.activeElement, k = $('#main').contains(act) ? key(act) : null, sx = $('#days')?.scrollLeft;
  if (v === 'search' && act?.id === 'q') $('#res').innerHTML = results(); else $('#main').innerHTML = V[v](a);
  if (k) $('#main ' + k)?.focus({ preventScroll: true });
  const dd = $('#days'); if (dd) { const b = dd.querySelector('[aria-pressed=true]'); dd.scrollLeft = sx ?? b.offsetLeft - dd.offsetLeft - dd.clientWidth / 2 + 29 }
  const on = { match: 'matches', team: 'leagues', league: 'leagues' }[v] || v;
  $('#nav').innerHTML = NAV.map(([h, l, d]) => `<a href="#${h}" ${h === on ? 'aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>${l}</a>`).join('');
  $('#hide').setAttribute('aria-checked', S.hide); paint() };
let tt; const toast = h => { const e = $('#toast'); e.innerHTML = h; e.hidden = false; clearTimeout(tt); tt = setTimeout(() => e.hidden = true, 6000) };

/* ---------- Simulated live clock: one match minute every 3 seconds ---------- */
const tick = () => { let redraw = false; const [v, a] = route();
  M.filter(m => m.st === 'live').forEach(m => { m.min++;
    m.goals.filter(g => g[0] === m.min).forEach(g => { redraw = true; const t = g[1] ? m.a : m.h; if (S.bell && follows(m) && !hidden(m)) toast(`${shirt(t)}<div><b>${nm(t)} score</b>${T[t].squad[g[2]]}, ${m.min}'. ${nm(m.h)} ${score(m).join('-')} ${nm(m.a)}</div>`) });
    if (m.cards.some(c => c[0] === m.min)) redraw = true; if (m.min >= 90) { m.min = 90; m.st = 'fin'; redraw = true }
    all(`[data-min="${m.id}"]`).forEach(e => e.textContent = m.min + "'");
    if (v === 'match' && a === m.id && !hidden(m)) { const w = $('[data-why]'), c = $('[data-chance]'), s = $('[data-stats]'); if (w) w.textContent = explain(m); if (c) c.innerHTML = chanceHtml(m); if (s) s.innerHTML = statHtml(m); if (['lineups', 'shots'].includes(tab)) redraw = true } });
  if (redraw) draw(); else paint() };

const act = b => { const { act: k, v, m, i } = b.dataset;
  if (k === 'filter') filter = v; if (k === 'day') day = +v; if (k === 'tab') tab = v; if (k === 'home') homeLg = v; if (k === 'more') allStats = !allStats; if (k === 'shot') shotI = +v; if (k === 'reveal') shown.add(v);
  if (k === 'round') lgRound[m] = Math.min(LG[m].round + 2, Math.max(1, (lgRound[m] ?? LG[m].round) + +v));
  if (k === 'fav') { S.fav = isF(v) ? S.fav.filter(x => x !== v) : [...S.fav, v]; save() } if (k === 'bell') { S.bell = !S.bell; save() }
  if (k === 'pred') { if (get(m).st !== 'pre') return; const p = S.pred[m]; S.pred = { ...S.pred, [m]: p ? p.map((x, j) => j === +i ? Math.min(9, Math.max(0, x + +v)) : x) : [0, 0].map((x, j) => j === +i && v === '1' ? 1 : 0) }; save() }
  if (k === 'player') return openPlayer(v, i, m); if (k === 'close') return $('#dlg').close();
  if (k === 'league') { $('#dlg').innerHTML = '<form id="lf"><h2>Create a league</h2><label for="ln">League name</label><input class="find" id="ln" maxlength="30" required autocomplete="off" placeholder="Sunday five-a-side"><div class="acts"><button class="btn">Create league</button><button type="button" class="btn alt" data-act="close">Cancel</button></div></form>'; return $('#dlg').showModal() }
  if (k === 'copy') return void Promise.resolve().then(() => navigator.clipboard.writeText(v)).then(() => toast(`<div><b>Code copied</b>Send ${esc(v)} to your friends.</div>`), () => toast(`<div><b>${esc(v)}</b>Copying didn't work. Write this code down.</div>`));
  draw() };
document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b) act(b); else if (e.target.closest('#dlg a')) $('#dlg').close() });
document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.('[role=button][data-act]')) { e.preventDefault(); act(e.target) } });
document.addEventListener('input', e => { if (e.target.id === 'q') { q = e.target.value; $('#res').innerHTML = results() } });
document.addEventListener('submit', e => { e.preventDefault(); if (e.target.id !== 'lf') return; const n = $('#ln').value.trim(); if (!n) return; S.leagues = [...S.leagues, { n, c: norm(n).replace(/[^a-z]/g, '').slice(0, 3).toUpperCase().padEnd(3, 'X') + '-' + (1000 + Math.floor(Math.random() * 9000)) }]; save(); $('#dlg').close(); draw() });
$('#hide').onclick = () => { S.hide = !S.hide; shown.clear(); save(); draw() };
$('#reset').onclick = () => { START.forEach(([id, min]) => Object.assign(get(id), { min, st: 'live' })); S = { ...DEF }; save(); filter = 'all'; day = 0; tab = 'overview'; q = ''; lgRound = {}; shotI = null; shown.clear(); draw(); scrollTo(0, 0) };
addEventListener('hashchange', () => { tab = 'overview'; shotI = null; draw(); scrollTo(0, 0); if (location.hash === '#search') $('#q').focus() });
addEventListener('resize', paint);
const hot = window.claude?.hot;
hot?.snapshot?.(() => ({ filter, day, tab, q, homeLg, lgRound, allStats, ln: $('#ln')?.value, min: START.map(([id]) => [id, get(id).min]) }));
const boot = d => { if (d?.min) { ({ filter, day, tab, q, homeLg, lgRound, allStats } = d); d.min.forEach(([id, n]) => { const m = get(id); if (m) { m.min = n; if (n >= 90) m.st = 'fin' } }) } draw(); if (d?.ln) { act({ dataset: { act: 'league' } }); $('#ln').value = d.ln } setInterval(tick, 3000) };
hot?.ready ? hot.ready(boot) : boot(hot?.data);
}
