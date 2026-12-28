/* The league side of the site: front page, scores, standings, stats and teams. Data comes from league.js. */
const makeNFL = kit => {
  const { $, esc, photo, bust, team2, face, chip, grade, nth, cap, signed, crumbs, grid, st, PLAYERS, SKIP, waiting, credit } = kit;
  const L = LEAGUE, T = L.teams, ABBR = Object.keys(T), CONFS = { AFC: 'AFC', NFC: 'NFC' };
  const LONG = { Sun: 'Sunday', Mon: 'Monday', Tue: 'Tuesday', Wed: 'Wednesday', Thu: 'Thursday', Fri: 'Friday', Sat: 'Saturday' };
  const full = t => `${TEAMS[t][0]} ${T[t].name}`, rec = v => v.slice(0, v[2] ? 3 : 2).join('-'), pct = ([w, l, d]) => (w + d / 2) / (w + l + d || 1);
  const seed = t => L.seeds[T[t].div.slice(0, 3)].indexOf(t) + 1, place = t => L.divs[T[t].div].indexOf(t) + 1, conf = t => T[t].div.slice(0, 3);
  const ALLG = L.games.map(([week, date, time, kick, away, home, a, h, ot, spread]) => { const d = new Date(date + 'T12:00Z'), f = o => d.toLocaleDateString('en-US', { timeZone: 'UTC', ...o });
    return { id: `${L.season}_${String(week).padStart(2, '0')}_${away}_${home}`, week, kick, away, home, day: f({ weekday: 'short' }), date: f({ weekday: 'long', month: 'long', day: 'numeric' }), short: f({ month: 'short', day: 'numeric' }), time, ot, spread, ...(a == null ? {} : { score: [a, h], final: ot ? 'Final in overtime' : 'Final' }) } });
  const badge = (t, big = '') => `<span class="club ${big}" style="${team2({ team: t })}" aria-hidden="true">${t}</span>`;
  const teamLink = (t, sub = '') => `<a class="tl" href="#team-${t.toLowerCase()}">${badge(t)}<span><b>${T[t].name}</b>${sub ? `<small>${sub}</small>` : ''}</span></a>`;
  const nb = v => `<span class="nb">${v}</span>`;
  // How far a team is behind the last playoff spot.
  const back = t => { const a = T[L.seeds[conf(t)][6]].rec, b = T[t].rec, n = (a[0] - b[0] + b[1] - a[1]) / 2; return n <= 0 ? 'Behind on tiebreakers' : `${n % 1 ? (n > 1 ? Math.floor(n) : '') + '½' : n} game${n > 1 ? 's' : ''} back` };
  // The face of a team: its quarterback if there is any photo of him, or else the best open-faced photo.
  const star = t => { const l = Object.values(PLAYERS).filter(p => p.team === t && !SKIP.includes(p.id)), q = p => (face(p) ? 0 : PHOTOS[p.id] ? 1 : 4) + (p.pos === 'QB' ? 0 : 1.5); return l.sort((a, b) => q(a) - q(b) || !!a.out - !!b.out || b.proj - a.proj)[0] };

  /* ---------- Team stats, each ranked among the 32 clubs ---------- */
  const TS = [
    ['Points scored', 'a game', 1, 1, 'What the offense puts on the board. Kick and defensive scores count too.'],
    ['Points allowed', 'a game', 1, -1, 'What the defense gives up. Lower is better.'],
    ['Yards per play', '', 2, 1, 'How far the offense moves on an average run or pass. It is fairer than total yards, because slow and fast teams run different numbers of plays.'],
    ['Yards per play allowed', '', 2, -1, 'How far opponents move on an average play. Lower is better.'],
    ['Third downs', '%', 0, 1, 'How often a third down becomes a first down. It keeps drives alive and the defense resting.'],
    ['Red zone touchdowns', '%', 0, 1, 'How often a drive that reaches the 20 yard line ends in a touchdown instead of a kick or nothing.'],
    ['Turnover margin', '', 0, 1, 'Balls taken away minus balls given away this season.'],
    ['Sacks', '', 0, 1, 'How often the defense has brought down the quarterback this season.']];
  const teamStat = (t, i) => { const [name, unit, dp, dir, what] = TS[i], v = T[t].stats[i], better = ABBR.filter(u => dir * T[u].stats[i] > dir * v + 1e-9).length, r = better + 1;
    return { name, what, v, r, pct: 1 - better / 31, g: grade(1 - better / 31), text: (i === 6 ? signed(v) : v.toFixed(dp)) + (unit === '%' ? '%' : ''), unit: unit === '%' ? '' : unit } };

  /* ---------- Headlines written from the result ---------- */
  const run = t => { const [k, n] = [T[t].run[0], +T[t].run.slice(1)]; return { k, n } }, NUM = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'], word = n => NUM[n] || n;
  const about = g => { const hw = g.score[1] >= g.score[0], w = hw ? g.home : g.away, l = hw ? g.away : g.home, hi = Math.max(...g.score), lo = Math.min(...g.score), under = hw ? -g.spread : g.spread; return { w, l, hi, lo, m: hi - lo, under } };
  function headline(g) {
    const { w, l, hi, lo, m, under } = about(g), W = T[w].name, O = T[l].name;
    const verb = m === 0 ? 'tie' : lo === 0 ? 'shut out' : under >= 6 ? 'upset' : m >= 21 ? 'roll past' : m <= 3 ? 'edge' : 'beat';
    return `${W} ${verb} the ${O}, ${nb(`${hi}-${lo}`)}${g.ot ? ' in overtime' : ''}`;
  }
  function recap(g) {
    const { w, l, m, under } = about(g), s = L.stars[g.id]?.[0], a = run(w), b = run(l), out = [];
    if (s) out.push(`${s[0]} ${s[4]}.`);
    if (m && under >= 3) out.push(`The ${T[w].name} were ${under % 1 ? under.toFixed(1) : under}-point underdogs.`);
    else if (a.k === 'W' && a.n >= 3) out.push(`The ${T[w].name} have won ${word(a.n)} in a row.`);
    else if (b.k === 'L' && b.n >= 3) out.push(`The ${T[l].name} have lost ${word(b.n)} straight.`);
    else out.push(`The ${T[w].name} are now ${nb(rec(T[w].rec) + '.')}`);
    return out.join(' ');
  }
  const news = g => { const { w, l, lo, m, under } = about(g); return pct(T[w].rec) + pct(T[l].rec) + (lo === 0 ? .7 : 0) + (under >= 6 ? .5 : 0) + (m <= 4 ? .25 : 0) + (g.ot ? .3 : 0) };
  const piece = g => { const { w } = about(g), s = L.stars[g.id]?.[0], p = s && PLAYERS[s[3]];
    return `<article class="piece">${p && PHOTOS[p.id] ? photo(p, 1) : badge(w, 'tall')}<div><h3><a href="#scores-${g.week}" data-do="game" data-b="${g.id}">${headline(g)}</a></h3><p>${recap(g)}</p><small>${g.day}, ${g.short}</small></div></article>` };

  /* ---------- Front page ---------- */
  // The next kickoff leads. When several games start together, the one between the better teams does.
  function bigGame() {
    const next = ALLG.filter(g => !g.final && !waiting(g)).sort((a, b) => a.kick < b.kick ? -1 : 1), worth = g => pct(T[g.away].rec) + pct(T[g.home].rec);
    if (next.length) return next.filter(g => Date.parse(g.kick) - Date.parse(next[0].kick) < 36e5).sort((a, b) => worth(b) - worth(a))[0];
    return ALLG.filter(g => g.final).at(-1);
  }
  const spot = t => { const n = seed(t); return place(t) === 1 ? `${T[t].div} leader` : n < 8 ? `${conf(t)} wild card` : `${nth(n)} in the ${conf(t)}` };
  const stakes = (a, b) => { const x = seed(a) < 8, y = seed(b) < 8, i = x ? a : b, o = x ? b : a;
    return x && y ? 'Both would make the playoffs if the season ended today.' : x || y ? `The ${T[i].name} hold a playoff spot. The ${T[o].name} are ${nth(seed(o))} in the ${conf(o)} and on the outside.` : 'Neither team is in a playoff spot today.' };
  const side = t => { const p = star(t); return `<a class="half" href="#team-${t.toLowerCase()}" style="${team2({ team: t })}"><em aria-hidden="true">${t}</em>${photo(p, 1)}<span><b>${T[t].name}</b>${rec(T[t].rec)}<br>${spot(t)}</span></a>` };
  const row = (a, b, i) => { const x = teamStat(a, i), y = teamStat(b, i), bar = (win, w) => `<i class="${win ? 'win' : ''}" style="--w:${6 + 94 * w}%"></i>`, l = x.r <= y.r, r = y.r <= x.r;
    return `<div class="versus"><b class="${l ? 'win' : ''}">${x.text}</b><span>${x.name}<u>${bar(l, x.pct)}${bar(r, y.pct)}</u></span><b class="${r ? 'win' : ''}">${y.text}</b></div>` };
  const seedRow = (t, i) => `<li class="${i === 7 ? 'cut' : ''} ${i > 6 ? 'off' : ''}"><b>${i + 1}</b>${teamLink(t, i > 6 ? back(t) : i < 4 ? `${T[t].div.slice(4)} leader` : 'Wild card')}<span>${rec(T[t].rec)}</span></li>`;
  const picture = n => `<div class="seeds">${Object.keys(CONFS).map(c => `<section><h3>${c}</h3><ol>${L.seeds[c].slice(0, n).map(seedRow).join('')}</ol></section>`).join('')}</div>`;
  const lead = ([title, rows]) => { const [name, pos, t, v, id] = rows[0], p = PLAYERS[id], next = rows[1];
    return `<a class="ldr" href="${p ? '#player-' + id : '#stats'}" style="${team2({ team: t })}">${p && PHOTOS[id] ? photo(p, 1) : badge(t, 'tall')}<span><small>${title}</small><strong>${v.toLocaleString('en-US')}</strong><b>${name}</b><small>${pos}, ${T[t].name}</small><small>Next: ${next[0]}, ${next[3].toLocaleString('en-US')}</small></span></a>` };
  const swing = ([t, o, text, clock, up, , before]) => `<li>${badge(t)}<div><h3>${text}</h3><p>${T[t].name} against the ${T[o].name}, ${clock}</p><div class="chance" role="img" aria-label="Chance of winning went from ${before} to ${before + up} percent"><i style="left:${before}%;width:${up}%"></i></div><small>Their chance of winning went from ${before}% to ${before + up}%</small></div></li>`;
  const board = k => L.leaders.find(l => l[0] === k);
  const askbox = () => `<section class="askband"><form id="askhome" class="w"><div><h2><label for="qh">Ask the analyst</label></h2><p>Name a player or a team and get the numbers one at a time, or ask anything about the season.</p></div><div class="box"><input id="qh" autocomplete="off" maxlength="300" placeholder="Try Chiefs or Josh Allen"><button class="btn go">Ask</button></div></form><div class="w"><div id="tlog" role="log">${(logs[''] || []).map(bubble).join('')}</div></div></section>`;
  const home = () => {
    const g = bigGame(), { away: a, home: b } = g, done = ALLG.filter(x => x.week === L.week && x.final), top = [...done].sort((x, y) => news(y) - news(x)).slice(0, 6);
    return `<section class="face lead1">
        <div class="arena">${side(a)}${side(b)}</div>
        <div class="tale"><p class="kick">${g.final ? `Final, ${g.date}` : `${LONG[g.day]} ${g.time} ET, Week ${g.week}`}</p><h1>${g.final ? headline(g) : `${T[a].name} at ${T[b].name}`}</h1><p>${g.final ? recap(g) : stakes(a, b)}</p>
          <div class="ends"><b>${T[a].name}</b><b>${T[b].name}</b></div>${[0, 1, 2, 4, 6].map(i => row(a, b, i)).join('')}<p class="cap">Longer bars rank higher among the 32 teams.</p></div>
        <div class="by2">${credit(star(a))}${credit(star(b))}</div></section>
      ${askbox()}
      <div class="w two"><div class="bar"><h2>Week ${L.week} results</h2><a class="more" href="#scores-all">All scores</a></div><div class="pieces trio3">${top.map(piece).join('')}</div></div>
      <div class="band"><div class="w split"><section><div class="bar"><h2>Playoff picture</h2><a class="more" href="#standings">Standings</a></div><p class="how">If the season ended today. Seven teams from each conference get in.</p>${picture(9)}</section>
        <section><div class="bar"><h2>Plays that swung the week</h2></div><p class="how">The plays that raised a team’s chance of winning the most.</p><ol class="swings">${L.plays.slice(0, 5).map(swing).join('')}</ol></section></div></div>
      <div class="w two"><div class="bar"><h2>League leaders</h2><a class="more" href="#stats">All leaders</a></div><div class="ldrs">${['Passing yards', 'Rushing yards', 'Receiving yards', 'Sacks', 'Interceptions caught'].map(k => lead(board(k))).join('')}</div>
        <p class="note">Season totals through ${L.through}.</p></div>
      <a class="fan" href="#fantasy"><span class="w"><b>Playing fantasy football?</b><span>Rankings, start or sit calls, matchups and leagues have their own section.</span><u>Open Fantasy</u></span></a>`;
  };

  /* ---------- Scores: any week of the season ---------- */
  const mark = g => g.final ? g.final : waiting(g) ? 'Score not in yet' : `${LONG[g.day]}, ${g.time} ET`;
  const DATA = 'Data: nflverse (CC BY 4.0).';
  const card = g => { const line = (t, i) => `<tr class="${g.final && g.score[i] < g.score[1 - i] ? 'lost' : ''}" style="${team2({ team: t })}"><td class="l"><a href="#team-${t.toLowerCase()}"><b>${t}</b>${T[t].name}</a></td><td>${g.score ? `<b class="fig">${g.score[i]}</b>` : `<small>${rec(T[t].rec)}</small>`}</td></tr>`, s = L.stars[g.id]?.[0];
    return `<article class="game" id="g-${g.id}"><p>${mark(g)}</p><table>${line(g.away, 0)}${line(g.home, 1)}</table>${s ? `<p class="best1">${PLAYERS[s[3]] ? `<a href="#player-${s[3]}">${s[0]}</a>` : s[0]} ${s[4]}.</p>` : ''}</article>` };
  const scores = wk => {
    const w = +wk || L.week, list = ALLG.filter(g => g.week === w), open = w === L.week ? list.filter(g => !g.final) : [], rest = list.filter(g => !open.includes(g)), days = [...new Set(rest.map(g => g.date))], last = Math.max(...ALLG.map(g => g.week));
    // This week starts with what is still to come, then the newest results.
    const groups = [...(open.length ? [['Still to play', open]] : []), ...(w === L.week ? days.reverse() : days).map(d => [d, rest.filter(g => g.date === d)])];
    return crumbs(`Week ${w} ${list.some(g => g.final) ? 'scores' : 'schedule'}`, `Final scores through ${L.through}. This page does not follow games while they are played.`) +
      `<div class="w allw"><div class="weeks18" role="group" aria-label="Week">${Array.from({ length: last }, (_, i) => `<a href="#scores-${i + 1}" ${i + 1 === w ? 'aria-current="true"' : ''} aria-label="Week ${i + 1}">${i + 1}</a>`).join('')}</div>
      ${groups.map(([h, l]) => `<h2>${h}</h2><div class="games">${l.map(card).join('')}</div>`).join('')}<p class="note">${DATA}</p></div>`;
  };

  /* ---------- Standings ---------- */
  const sub = (list, on, label) => `<div class="tabs" role="group" aria-label="${label}">${list.map(([h, t]) => `<a href="#${h}" ${h === on ? 'aria-current="true"' : ''}><span>${t}</span></a>`).join('')}</div>`;
  const page = (title, tabs, body) => `<div class="rhead"><div class="w"><h1>${title}</h1>${tabs}</div></div>${body}`;
  const table = d => `<section><h2>${d}</h2><div class="scroll"><table class="t stand"><thead><tr><th scope="col" class="l">Team</th>${[['W-L', ''], ['Pct', ''], ['For', 'mid'], ['Against', 'mid'], ['Diff', ''], ['Div', 'mid'], ['Conf', 'mid'], ['Streak', '']].map(([h, c]) => `<th scope="col" class="${c}">${h}</th>`).join('')}</tr></thead><tbody>
    ${L.divs[d].map(t => { const x = T[t]; return `<tr><td class="l">${teamLink(t, seed(t) < 8 ? `${nth(seed(t))} seed` : '')}</td><td><b>${rec(x.rec)}</b></td><td>${pct(x.rec).toFixed(3).replace(/^0/, '')}</td><td class="mid">${x.pf}</td><td class="mid">${x.pa}</td><td class="${x.pf >= x.pa ? 'pos' : 'neg'}">${signed(x.pf - x.pa)}</td><td class="mid">${rec(x.indiv)}</td><td class="mid">${rec(x.inconf)}</td><td>${x.run}</td></tr>` }).join('')}</tbody></table></div></section>`;
  const standings = v => page('Standings', sub([['standings', 'Divisions'], ['standings-playoffs', 'Playoff picture']], v ? 'standings-playoffs' : 'standings', 'View'),
    `<div class="w allw">${v ? `<p class="how">If the season ended today. The four division leaders come first, then the three best of the rest. The first seed skips the opening round.</p>${picture(16)}` : `<div class="divs">${Object.keys(L.divs).map(table).join('')}</div>`}<p class="note">Through ${L.through}. This is our own count from the final scores, with ties broken by the league’s rules. We don’t mark teams that have clinched or been eliminated.</p></div>`);

  /* ---------- Stats ---------- */
  const list10 = ([title, rows]) => `<section><h2>${title}</h2><ol class="ten">${rows.map(([name, pos, t, v, id], i) => { const p = PLAYERS[id]; return `<li><b>${i && rows[i - 1][3] === v ? '' : i + 1}</b>${p ? photo(p) : badge(t)}<span>${p ? `<a href="#player-${id}">${name}</a>` : name}<small>${pos}, ${T[t].name}</small></span><strong>${v.toLocaleString('en-US')}</strong></li>` }).join('')}</ol></section>`;
  const cols = [['team', 'Team', t => T[t].name, t => teamLink(t, rec(T[t].rec)), 'l stick'], ...TS.map((s, i) => ['t' + i, s[0], t => s[3] * T[t].stats[i], t => { const x = teamStat(t, i); return chip(x.g, x.text, `${nth(x.r)} of 32`) }])];
  const stats = v => page('Stats', sub([['stats', 'Players'], ['stats-teams', 'Teams']], v ? 'stats-teams' : 'stats', 'View'),
    `<div class="w allw">${v ? `<p class="how">Tap a heading to sort, best first. Colors show the rank among the 32 teams.</p>${grid('clubs', ABBR, cols)}` : `<div class="tens">${L.leaders.map(list10).join('')}</div>`}<p class="note">Season totals through ${L.through}. ${DATA}</p></div>`);

  /* ---------- Teams ---------- */
  const teams = () => crumbs('Teams', 'Every team’s results, schedule and numbers, one stat at a time.') + `<div class="w allw"><div class="clubs">${Object.entries(L.divs).map(([d, l]) => `<section><h2>${d}</h2>${l.map(t => `<a class="tile" href="#team-${t.toLowerCase()}" style="${team2({ team: t })}"><b>${t}</b><span>${full(t)}<small>${rec(T[t].rec)}</small></span></a>`).join('')}</section>`).join('')}</div></div>`;
  const logs = {};
  const club = t => {
    const p = star(t), x = T[t], mine = ALLG.filter(g => g.away === t || g.home === t), squad = Object.values(PLAYERS).filter(q => q.team === t).sort((a, b) => 'QRWT'.indexOf(a.pos[0]) - 'QRWT'.indexOf(b.pos[0]) || b.proj - a.proj);
    const line = g => { const h = g.home === t, o = h ? g.away : g.home, us = g.score?.[h ? 1 : 0], them = g.score?.[h ? 0 : 1];
      return `<li><b>${g.week}</b>${badge(o)}<span><a href="#scores-${g.week}" data-do="game" data-b="${g.id}">${h ? 'vs' : 'at'} ${T[o].name}</a><small>${g.day}, ${g.short}${g.final ? '' : waiting(g) ? '' : `, ${g.time} ET`}</small></span>${g.score ? `<strong class="${us > them ? 'pos' : us < them ? 'neg' : ''}">${us > them ? 'W' : us < them ? 'L' : 'T'} ${us}-${them}</strong>` : waiting(g) ? '<small>Not in yet</small>' : ''}</li>` };
    return `<div class="hero" style="${team2({ team: t })}"><div class="w"><em aria-hidden="true">${t}</em><div class="pic">${photo(p, 1)}</div>
        <div class="name"><p>${x.div}</p><h1>${full(t)}</h1><p>${rec(x.rec)}, ${spot(t)}</p></div>
        <div class="call"><h2>${nth(seed(t))} <a href="#standings-playoffs">${conf(t)} order</a></h2><p>${seed(t) < 8 ? 'In the playoffs if the season ended today.' : 'Outside the seven playoff spots today.'} They ${+x.run.slice(1) === 1 ? '' : 'have '}${{ W: 'won', L: 'lost', T: 'tied' }[x.run[0]]} ${+x.run.slice(1) === 1 ? 'their last game' : `${word(+x.run.slice(1))} in a row`}.</p></div></div>
      <div class="facts"><dl class="w">${[[rec(x.home), 'At home'], [rec(x.away), 'Away'], [x.pf, 'Points for'], [x.pa, 'Points against']].map(([v, k]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl></div></div>
    <div class="w club2"><section><div class="bar"><h2>${x.name}, one stat at a time</h2></div><ol class="eight">${TS.map((_, i) => { const s = teamStat(t, i); return `<li><div><h3>${s.name}</h3><p>${s.what}</p></div><strong>${s.text}${s.unit ? `<small>${s.unit}</small>` : ''}</strong>${chip(s.g, nth(s.r), `${nth(s.r)} of 32`)}<div class="meter g-${s.g}"><i style="width:${4 + 96 * s.pct}%"></i></div></li>` }).join('')}</ol>
        <div class="tchat"><h2>Ask about the ${x.name}</h2><div id="tlog" role="log">${(logs[t] || []).map(bubble).join('')}</div><form id="askteam" data-t="${t}"><label class="vh" for="tq">Ask about the ${x.name}</label><input id="tq" autocomplete="off" maxlength="300" placeholder="How good is the defense?"><button class="btn dark">Ask</button></form></div></section>
      <section><div class="bar"><h2>Season</h2></div><ol class="sched">${mine.map(line).join('')}</ol></section></div>
    ${squad.length ? `<div class="band"><div class="w"><div class="bar"><h2>Players</h2></div><div class="squad">${squad.map(q => `<a href="#player-${q.id}">${photo(q)}<span>${q.name}<small>${q.pos}${q.out ? `, ${q.out.toLowerCase()}` : ''}</small></span></a>`).join('')}</div></div></div>` : ''}<div class="w">${credit(p)}</div>`;
  };
  const bubble = ([who, text]) => `<div class="${who}">${esc(text)}</div>`;

  /* ---------- What the analyst knows about teams ---------- */
  const facts = t => `${full(t)}: ${rec(T[t].rec)}, ${spot(t)}, ${nth(seed(t))} in the ${conf(t)}, streak ${T[t].run}. ${TS.map((s, i) => { const x = teamStat(t, i); return `${s[0]} ${x.text} (${nth(x.r)} of 32)` }).join('; ')}. Results: ${ALLG.filter(g => g.score && (g.away === t || g.home === t)).map(g => { const h = g.home === t; return `week ${g.week} ${h ? 'vs' : 'at'} ${T[h ? g.away : g.home].name} ${g.score[h ? 1 : 0]}-${g.score[h ? 0 : 1]}` }).join(', ')}. Next: ${ALLG.filter(g => !g.score && (g.away === t || g.home === t)).map(g => `week ${g.week} ${g.home === t ? 'vs' : 'at'} ${T[g.home === t ? g.away : g.home].name}, ${g.day} ${g.short}`).join(', ')}.`;
  const order = () => Object.keys(CONFS).map(c => `${c} playoff order if the season ended today: ${L.seeds[c].map((t, i) => `${i + 1} ${T[t].name} ${rec(T[t].rec)}`).join(', ')}.`).join(' ');
  const tops = () => `League leaders: ${L.leaders.map(([k, r]) => `${k}: ${r.slice(0, 5).map(x => `${x[0]} ${x[3]}`).join(', ')}`).join('. ')}.`;
  // Nicknames always count. A city counts when only one team plays there.
  const named = text => { const t = text.toLowerCase(), has = w => new RegExp(`(^|[^a-z0-9])${w.toLowerCase()}($|[^a-z0-9])`).test(t);
    return ABBR.filter(k => has(T[k].name) || has(T[k].name.replace(/s$/, '')) && !['jet', 'bill', 'brown', 'saint', 'chief', 'ram', 'bear', 'lion', 'giant', 'titan', 'bronco'].includes(T[k].name.toLowerCase().replace(/s$/, '')) || has(TEAMS[k][0]) && ABBR.filter(u => TEAMS[u][0] === TEAMS[k][0]).length === 1) };
  return { home, scores, standings, stats, teams, club, facts, order, tops, named, logs, bubble, full, name: t => T[t].name, through: L.through };
};
