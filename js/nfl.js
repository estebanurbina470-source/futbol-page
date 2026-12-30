/* The league side of the site: front page, scores, games, standings, stats and teams. Data comes from league.js. */
var onGames; // called by js/games/
const makeNFL = kit => {
  const { $, esc, photo, team2, face, chip, grade, nth, cap, signed, crumbs, grid, st, PLAYERS, SKIP, waiting, credit, last, GROUP, ONE, season, LOG, store, redraw, closeCall } = kit;
  const L = LEAGUE, T = L.teams, ABBR = Object.keys(T), CONFS = { AFC: 'AFC', NFC: 'NFC' };
  const LONG = { Sun: 'Sunday', Mon: 'Monday', Tue: 'Tuesday', Wed: 'Wednesday', Thu: 'Thursday', Fri: 'Friday', Sat: 'Saturday' };
  const full = t => `${TEAMS[t][0]} ${T[t].name}`, rec = v => v.slice(0, v[2] ? 3 : 2).join('-'), pct = ([w, l, d]) => (w + d / 2) / (w + l + d || 1);
  const seed = t => L.seeds[T[t].div.slice(0, 3)].indexOf(t) + 1, place = t => L.divs[T[t].div].indexOf(t) + 1, conf = t => T[t].div.slice(0, 3);
  const ALLG = L.games.map(([week, date, time, kick, away, home, a, h, ot, spread, late]) => { const d = new Date(date + 'T12:00Z'), f = o => d.toLocaleDateString('en-US', { timeZone: 'UTC', ...o });
    return { iso: date, id: `${L.season}_${String(week).padStart(2, '0')}_${away}_${home}`, week, kick, away, home, day: f({ weekday: 'short' }), date: f({ weekday: 'long', month: 'long', day: 'numeric' }), short: f({ month: 'short', day: 'numeric' }), time, ot, spread, ...(a == null ? {} : { score: [a, h], late, final: ot ? 'Final in overtime' : 'Final' }) } });
  const badge = (t, big = '', dark) => `<span class="club ${big}" style="${team2({ team: t })}" aria-hidden="true">${crestOf(t, dark || big)}</span>`;
  const teamLink = (t, sub = '', mark = '') => `<a class="tl" href="#team-${t.toLowerCase()}">${badge(t)}<span><b>${T[t].name}${mark}</b>${sub ? `<small>${sub}</small>` : ''}</span></a>`;
  const shirt = (name, team, num) => ({ id: '', name, team, num }); // enough of a player to draw his jersey
  const nb = v => `<span class="nb">${v}</span>`;
  // How far a team is behind the last playoff spot.
  const back = t => { const a = T[L.seeds[conf(t)][6]].rec, b = T[t].rec, n = (a[0] - b[0] + b[1] - a[1]) / 2; return n <= 0 ? 'Behind on tiebreakers' : `${n % 1 ? (n > 1 ? Math.floor(n) : '') + '½' : n} game${n > 1 ? 's' : ''} back` };
  // The face of a team: its quarterback if there is any photo of him, or else the best open-faced photo.
  const star = t => { const l = Object.values(PLAYERS).filter(p => p.team === t && !SKIP.includes(p.id)), q = p => (face(p) ? 0 : PHOTOS[p.id] ? 1 : 4) + (p.pos === 'QB' ? 0 : 1.5); return l.sort((a, b) => q(a) - q(b) || !!a.out - !!b.out || b.proj - a.proj)[0] || shirt(T[t].name, t) }; // on a bye, nobody has a page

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

  /* ---------- Season lines, each ranked among players at the position ---------- */
  // Name, unit, decimals, what it is, and whether the number is part of a word like "yards" in a sentence.
  const CATCH = [['Receiving yards', '', 0, 'Yards gained on passes he caught.'], ['Catches', '', 0, 'Passes caught.'], ['Receiving touchdowns', '', 0, 'Catches that ended in the end zone.'],
    ['Targets', '', 0, 'Passes thrown his way, caught or not. It shows how much the offense looks for him.'], ['Catch rate', '%', 0, 'The share of those passes he caught. Short routes make it higher and deep ones lower.'],
    ['Yards per catch', '', 1, 'How far an average catch goes. A high number points to a deep threat.'], ['Yards after the catch', '', 0, 'What he added with the ball in his hands.'], ['First downs', '', 0, 'Catches that moved the chains.']];
  const LS = {
    QB: [['Passing yards', '', 0, 'Yards gained on completed passes. Quarterbacks who throw more get more of them.'], ['Passing touchdowns', '', 0, 'Passes that ended in the end zone.'], ['Interceptions thrown', '', 0, 'Passes caught by the other team. Fewer is better.'],
      ['Completion rate', '%', 1, 'The share of passes caught by a teammate.'], ['Yards per attempt', '', 1, 'Passing yards for every throw, complete or not. It is one of the best simple measures of a passer.'],
      ['Passer rating', '', 1, 'One number for completions, yards, touchdowns and interceptions. The scale runs from 0 to 158.3.'], ['Rushing yards', '', 0, 'Yards gained with his legs.'], ['Rushing touchdowns', '', 0, 'Touchdowns he ran in himself.']],
    RB: [['Rushing yards', '', 0, 'Yards gained on the ground.'], ['Rushing touchdowns', '', 0, 'Runs that ended in the end zone.'], ['Carries', '', 0, 'How often they hand him the ball.'], ['Yards per carry', '', 1, 'How far an average run goes. Around 4.3 is normal for a back.'],
      ['First downs', '', 0, 'Runs that moved the chains.'], ['Catches', '', 0, 'Passes caught out of the backfield.'], ['Receiving yards', '', 0, 'Yards gained on those catches.'], ['Fumbles lost', '', 0, 'Fumbles the other team recovered. Fewer is better.']],
    WR: CATCH, TE: CATCH };
  const CAP = { QB: 32, RB: 48, WR: 64, TE: 32 }; // how many players at a position count as regulars
  const lineStat = (p, i) => { const [name, unit, dp, what] = LS[p.pos][i], [v, rank, size] = L.lines[p.id][1][i], n = size || CAP[p.pos], q = rank ? Math.max(0, 1 - (rank - 1) / (n - 1)) : 0;
    return { name, what, v, r: rank, n: size, pct: q, g: rank ? grade(q) : 3, text: (dp ? v.toFixed(dp) : Math.round(v).toLocaleString('en-US')) + unit, unit: '',
      place: rank ? `${nth(rank)} ${size ? `of the ${size} ${GROUP[p.pos]} with enough plays to rank` : `among ${GROUP[p.pos]}`}` : 'Not enough plays to rank' } };

  /* ---------- Playoffs: weeks 19 to 22 ---------- */
  const ROUND = { 19: 'Wild card round', 20: 'Divisional round', 21: 'Conference championships', 22: 'Super Bowl' }, wkName = w => ROUND[w] || `Week ${w}`, inWk = w => ROUND[w] ? `the ${ROUND[w].replace(/^[WDC]/, c => c.toLowerCase())}` : `Week ${w}`;
  const POST = ALLG.filter(g => g.week > 18), over = ALLG.every(g => g.week > 18 || g.final), vs = g => g.week === 22 ? 'vs' : 'at';
  const won = g => g.score[1] > g.score[0] ? g.home : g.away, lost = g => won(g) === g.home ? g.away : g.home;
  // Where a team's season stands once the regular season is done: champion, out (with the round), still in, or missed.
  const fate = t => { if (seed(t) > 7) return { k: 'missed' }; const l = POST.filter(g => g.final && (g.away === t || g.home === t)).at(-1); return !l ? { k: 'in' } : lost(l) === t ? { k: 'out', w: l.week } : { k: l.week === 22 ? 'champion' : 'in' } };
  const fateText = t => { const f = fate(t); return { missed: 'Missed the playoffs.', champion: 'Super Bowl champions.', out: `Lost in ${inWk(f.w)}.`, in: seed(t) === 1 && !POST.some(g => g.final && (g.away === t || g.home === t)) && !POST.some(g => g.week === 20 && (g.away === t || g.home === t)) ? 'Still in, with the opening round off.' : 'Still in the playoffs.' }[f.k] };

  /* ---------- The result of a game ---------- */
  const run = t => { const [k, n] = [T[t].run[0], +T[t].run.slice(1)]; return { k, n } }, NUM = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'], word = n => NUM[n] || n;
  const about = g => { const hw = g.score[1] >= g.score[0], w = hw ? g.home : g.away, l = hw ? g.away : g.home, hi = Math.max(...g.score), lo = Math.min(...g.score), under = hw ? -g.spread : g.spread; return { w, l, hi, lo, m: hi - lo, under } };
  const tidy = text => text.replace(/'/g, '’').replace(/\d+-\d+(?!-)/g, nb), headline = g => tidy(headOf(g)[0]);
  // Headline, second line and weight of a finished game. The score is out hours before the plays, so until the report is made the result has to do.
  function headOf(g) { const { w, l, hi, lo } = about(g); return L.heads[g.id] || [hi === lo ? `${T[g.away].name} and ${T[g.home].name} tie ${hi}-${lo}` : `${T[w].name} beat ${T[l].name} ${hi}-${lo}`, 'The full report follows once the stats are in.', 3] }

  /* ---------- Front page ---------- */
  const spot = t => { const n = seed(t); if (over) return n < 8 ? `${conf(t)} number ${n} seed` : 'Missed the playoffs'; if (markOf(t) === 'e') return 'eliminated'; if (markOf(t) === 'z') return `${T[t].div} winner`; return place(t) === 1 ? `${T[t].div} leader` : n < 8 ? `${conf(t)} wild card` : `${nth(n)} in the ${conf(t)}` };
  const stakes = (a, b, w) => { if (w === 22) return 'The winner is the champion.'; if (w > 18) return `The winner goes to ${w === 21 ? 'the Super Bowl' : inWk(w + 1)}. The loser is out.`; const x = seed(a) < 8, y = seed(b) < 8, i = x ? a : b, o = x ? b : a;
    return x && y ? 'Both would make the playoffs if the season ended today.' : x || y ? `The ${T[i].name} hold a playoff spot. The ${T[o].name} are ${nth(seed(o))} in the ${conf(o)} and on the outside.` : 'Neither team is in a playoff spot today.' };
  const row = (a, b, i) => { const x = teamStat(a, i), y = teamStat(b, i), bar = (win, w) => `<i class="${win ? 'win' : ''}" style="--w:${6 + 94 * w}%"></i>`, l = x.r <= y.r, r = y.r <= x.r;
    return `<div class="versus"><b class="${l ? 'win' : ''}">${x.text}</b><span>${x.name}<u>${bar(l, x.pct)}${bar(r, y.pct)}</u></span><b class="${r ? 'win' : ''}">${y.text}</b></div>` };
  // What is settled before the season ends: z won the division, x is in the playoffs, e is out. Worked out in tools/clinch.js.
  const MARK = { z: 'Won the division', x: 'Clinched a playoff spot', e: 'Eliminated' }, markOf = t => over ? '' : L.marks?.[t] || '';
  const markTag = t => markOf(t) ? `<abbr class="clin1 clin1-${markOf(t)}" title="${MARK[markOf(t)]}">${markOf(t)}</abbr>` : '';
  const settled = t => ({ z: `They have won the ${T[t].div}.`, x: 'They have clinched a playoff spot.', e: 'They are out of the playoff race.' })[markOf(t)] || '';
  const markKey = () => over ? '' : ABBR.some(markOf) ? `<p class="mkey">${Object.entries(MARK).map(([k, v]) => `<span><abbr class="clin1 clin1-${k}">${k}</abbr>${v}</span>`).join('')}</p>` : '';
  const seedRow = (t, i) => `<li class="${i === 7 ? 'cut' : ''} ${i > 6 ? 'off' : ''}"><b>${i + 1}</b>${teamLink(t, markOf(t) === 'e' ? 'Eliminated' : i > 6 ? back(t) : i < 4 ? `${T[t].div.slice(4)} ${markOf(t) === 'z' ? 'winner' : 'leader'}` : 'Wild card', markOf(t) === 'e' ? '' : markTag(t))}<span>${rec(T[t].rec)}</span></li>`;
  const picture = n => `<div class="seeds">${Object.keys(CONFS).map(c => `<section><h3>${c}</h3><ol>${L.seeds[c].slice(0, n).map(seedRow).join('')}</ol></section>`).join('')}</div>`;
  // One box for each game, newest round first on the front page. Before the first games are listed, the seeds say who meets.
  const duo = (g, w) => { const line = (t, i) => `<p class="${g.final && won(g) !== t ? 'off' : ''}"><i>${seed(t)}</i>${teamLink(t)}<b>${g.score ? g.score[i] : ''}</b></p>`;
    return `<li><small>${g.id ? `${g.final || (waiting(g) ? 'Score not in yet' : `${g.day}, ${g.short}, ${g.time} ET`)}` : 'Date not set'}</small>${line(g.away, 0)}${line(g.home, 1)}</li>` };
  function bracket(brief) {
    const all = [19, 20, 21, 22].map(w => [w, POST.filter(g => g.week === w)]).filter(([, l]) => l.length);
    if (!all.length) all.push([19, Object.keys(CONFS).flatMap(c => [[7, 2], [6, 3], [5, 4]].map(([a, h]) => ({ away: L.seeds[c][a - 1], home: L.seeds[c][h - 1] })))]);
    const show = brief ? all.slice(-2).reverse() : all, champ = POST.find(g => g.week === 22 && g.final), rest = Object.keys(CONFS).map(c => L.seeds[c][0]);
    return `${champ ? `<p class="how">The ${T[won(champ)].name} are the champions.</p>` : ''}<div class="brackets">${show.map(([w, l]) => `<section><h3>${ROUND[w]}</h3><ol class="duos">${l.map(g => duo(g, w)).join('')}</ol>${w === 19 ? `<p class="how">The ${T[rest[0]].name} and the ${T[rest[1]].name} have the first seeds and skip this round.</p>` : ''}</section>`).join('')}</div>`;
  }
  // The table a leaders list comes from.
  const tableOf = k => `stats-${{ Passing: 'passing', Rushing: 'rushing', Receiving: 'receiving', Catches: 'receiving', Field: 'kicking' }[k.split(' ')[0]] || 'defense'}`;
  const board = k => L.leaders.find(l => l[0] === k);
  /* ---------- Your team: picked once, kept on this device ---------- */
  let chosen = store.get('favorite-team'), open = false;
  const mine = () => T[chosen] ? chosen : null, pick = t => { chosen = t || null; open = false; store.set('favorite-team', chosen) }, change = () => { open = true };
  const games = (a, b) => (a[0] - b[0] + b[1] - a[1]) / 2, half = n => `${n % 1 ? (n > 1 ? Math.floor(n) : '') + '½' : n} game${n > 1 ? 's' : ''}`;
  // Where a team stands in its division and against the playoff line, in one or two sentences.
  function race(t) {
    if (/[ze]/.test(markOf(t))) return settled(t);
    const r = T[t].rec, d = L.divs[T[t].div], first = d[0] === t, n = games(T[first ? d[1] : d[0]].rec, r) * (first ? -1 : 1), inn = seed(t) < 8, line = L.seeds[conf(t)][inn ? 7 : 6], m = games(inn ? r : T[line].rec, inn ? T[line].rec : r), left = ALLG.filter(g => !g.score && (g.away === t || g.home === t)).length;
    return `${markOf(t) ? settled(t) + ' ' : ''}They ${first ? n > 0 ? `lead the ${T[t].div} by ${half(n)}` : `lead the ${T[t].div} on tiebreakers` : n > 0 ? `are ${half(n)} behind the ${T[d[0]].name} in the ${T[t].div}` : `trail the ${T[d[0]].name} on tiebreakers in the ${T[t].div}`}. ${markOf(t) ? '' : `${inn ? `The first team out, the ${T[line].name}, ${m > 0 ? `is ${half(m)} back` : 'has the same record'}` : `The last playoff spot is ${m > 0 ? `${half(m)} away, held by the ${T[line].name}` : `held by the ${T[line].name} on tiebreakers`}`}. `}${left ? `${left} game${left > 1 ? 's' : ''} left.` : 'The regular season is over.'}`;
  }
  /* ---------- Reports: the headline and first lines are in league.js, the rest in js/games/ ---------- */
  const link = id => `#game-${id}`, told = {}, asked = {}, failed = {};
  onGames = (w, data) => { Object.assign(told, data) };
  const fetchWeek = w => asked[w] ??= new Promise((ok, no) => document.head.append(Object.assign(document.createElement('script'), { src: `js/games/${w}.js?v=${L.told}`, onload: ok, onerror: () => { delete asked[w]; no(Error('The report could not load.')) } })));
  const faceOf = g => { const s = L.stars[g.id]?.[0], p = s && PLAYERS[s[3]]; return p && face(p) && !SKIP.includes(p.id) ? p : null };
  const result = g => { const { w, l, hi, lo, m } = about(g); return m ? `${T[w].name} ${hi}, ${T[l].name} ${lo}` : `${T[g.away].name} ${lo}, ${T[g.home].name} ${hi}` };
  // Close races, as headlines. Only when the season is far enough along for them to mean something.
  function races() {
    if (over || L.week < 10) return [];
    const out = [];
    for (const [k, verb, unit, max] of [['Passing yards', 'passing', 'yard', 60], ['Rushing yards', 'rushing', 'yard', 45], ['Receiving yards', 'receiving', 'yard', 45], ['Sacks', 'sacks', 'sack', .5]]) {
      const [x, y] = L.leaders.find(l => l[0] === k)[1], n = Math.round((x[3] - y[3]) * 10) / 10; if (n > max) continue;
      const a = last({ name: x[0] }), b = last({ name: y[0] });
      out.push([n / max, n ? `${a} leads ${b} by ${n} ${unit}${n === 1 ? '' : 's'} in ${verb} race` : `${a}, ${b} tied for ${verb} lead`, `${x[3].toLocaleString('en-US')} ${n ? `to ${y[3].toLocaleString('en-US')}` : 'each'} through ${L.counted.split(', ')[1]}`, `#stats-${verb === 'sacks' ? 'defense' : verb}`, x[2]]);
    }
    for (const c of Object.keys(CONFS)) { const [i, o] = L.seeds[c].slice(6, 8), n = games(T[i].rec, T[o].rec); if (n <= 1) out.push([n / 2, n > 0 ? `${T[o].name} ${half(n)} back of ${T[i].name} for last ${c} spot` : `Tiebreaker keeps ${T[i].name} ahead of ${T[o].name} for last ${c} spot`, `${T[i].name} ${rec(T[i].rec)}, ${T[o].name} ${rec(T[o].rec)}`, '#playoffs-picture', T[i] && i]) }
    return out.sort((a, b) => a[0] - b[0]).slice(0, 3).map(([, h, s, to, t]) => [tidy(h), s, to, t]);
  }
  // The player to show large with a story, if there is a good photo of him.
  const shown = x => { const s = L.stars[x.id]?.[0], p = s && PLAYERS[s[3]]; return p && PHOTOS[p.id] && !PHOTOS[p.id].soft && !SKIP.includes(p.id) ? p : faceOf(x) };
  /* The front page follows the order big league sites use: a lead story with the news beside it, two things to do, then rows of picture cards. */
  let tab = 'news';
  const newsTab = k => { tab = k; };
  const arrow = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M${d < 0 ? '15 5l-7 7 7 7' : '9 5l7 7-7 7'}"/></svg>`;
  const rail = (title, cards, more = '', to = '') => cards.length ? `<section class="rail2"><header><h2>${title}</h2>${to ? `<a class="all2" href="#${to}">${more}</a>` : ''}<div class="pager"><button data-do="slide" data-b="-1" aria-label="Previous in ${title}">${arrow(-1)}</button><span></span><button data-do="slide" data-b="1" aria-label="Next in ${title}">${arrow(1)}</button></div></header><ol class="reel" tabindex="0" aria-label="${title}">${cards.join('')}</ol></section>` : '';
  const pcard = (to, pic, kick, title) => `<li><a class="pc" href="${to}"><span class="art">${pic}</span><span class="tx"><small>${kick}</small><b>${title}</b></span></a></li>`;
  // Two clubs side by side, with the score once there is one.
  const vsArt = g => `<span class="va">${[g.away, g.home].map((t, i) => `<span class="${g.final && won(g) !== t ? 'off' : ''}" style="${team2({ team: t })}"><b>${crestOf(t, 1)}</b>${g.score ? `<em>${g.score[i]}</em>` : ''}</span>`).join('')}</span>`;
  // The next games: a photo of the home team, or else the visitors, with both marks on it.
  const gameArt = g => { const s = art.scene([], [g.home, g.away]); return s ? `${art.shot(s)}<span class="duel2">${badge(g.away, '', 1)}<i>${vs(g)}</i>${badge(g.home, '', 1)}</span>` : vsArt(g) };
  const seen = p => p && (OFFICIAL?.face(p) || PHOTOS[p.id] && !PHOTOS[p.id].whole);
  const art = makeArt({ T, L, team2, badge, last, link, won, PLAYERS });
  // The photo for a story: someone who starred in the game, or else the team that won it.
  const sceneOf = g => art.scene((L.stars[g.id] || []).map(s => s[3]), [won(g)].filter(Boolean));
  const playGame = (t, o) => ALLG.find(g => g.week === L.show && [g.away, g.home].includes(t) && [g.away, g.home].includes(o)), moment = clock => cap(clock.replace(/^(\w+) quarter/, (_, q) => `${{ first: '1st', second: '2nd', third: '3rd', fourth: '4th' }[q]} quarter`));
  const manArt = (p, t) => `<span class="ma" style="${team2({ team: t })}"><b>${crestOf(t, 1)}</b>${seen(p) ? photo(p, 1) : ''}</span>`;
  // The front page and the news open with the newest game day. Within a day the bigger story wins.
  const newestOf = l => l.reduce((m, x) => x.iso > m ? x.iso : m, '');
  const home = () => {
    const newest = newestOf(ALLG.filter(x => x.final)), ago = x => Math.min(7, (Date.parse(newest) - Date.parse(x.iso)) / 864e5), own = mine(), fresh = ALLG.filter(x => x.week > L.show && x.final), done = ALLG.filter(x => x.week === L.show && x.final), worth = x => headOf(x)[2] + (own && [x.away, x.home].includes(own) ? 9 : 0) - 1.5 * ago(x);
    const top = [...fresh, ...done].sort((x, y) => worth(y) - worth(x)), day1 = top.filter(x => x.iso === newest), first = day1.slice(0, 5).find(sceneOf) || day1.find(shown) || day1[0], pic = sceneOf(first), hero = !pic && shown(first), others = top.filter(x => x !== first), { w, l, hi, lo } = about(first);
    const list = others.slice(0, 7).map(x => [headline(x), won(x), link(x.id)]); races().forEach(([h, , to, t], i) => list.splice(2 + i * 3, 0, [h, t, to]));
    if (POWERS.length) list.splice(1, 0, [`Power rankings: ${T[POWERS[0].teams[0][0]].name} No. 1 after Week ${POWERS[0].week}`, POWERS[0].teams[0][0], '#power']);
    const wk = over && L.show > 18 ? inWk(L.show) : `Week ${L.show}`, best = g => pct(T[g.away].rec) + pct(T[g.home].rec) + ([g.away, g.home].includes(own) ? 9 : 0), soon = ALLG.filter(g => g.week === L.week && !g.final && !waiting(g)).sort((a, b) => best(b) - best(a));
    const plays = L.plays.map(x => { const [t, o, text, clock, up, id] = x, g = playGame(t, o); return pcard(g ? link(g.id) : '#scores-all', x[7] ? art.play(x, g?.home) : manArt(PLAYERS[id], t), `${moment(clock)}. Win probability +${up}%`, text) });
    const tops = Object.keys(GROUP).sort((a, b) => 'QRWT'.indexOf(a[0]) - 'QRWT'.indexOf(b[0])).map(k => { const l = Object.values(PLAYERS).filter(p => p.pos === k && !p.out).sort((a, b) => b.proj - a.proj).slice(0, 3); return l.length ? pcard(`#rankings-${k.toLowerCase()}`, art.ranges(l), `${cap(ONE[k])} projections, floor to ceiling`, `${last(l[0])} leads ${GROUP[k]} in Week ${L.week}`) : '' });
    const chief = ['Passing yards', 'Rushing yards', 'Receiving yards', 'Passing touchdowns', 'Sacks', 'Interceptions caught'].map(k => { const l = board(k)[1], [x, y] = l, n = Math.round((x[3] - y[3]) * 10) / 10; return pcard(`#${tableOf(k)}`, art.bars(l.map(v => [v[2], last({ name: v[0] }), v[3]])), k.replace(' caught', ''), n ? `${x[0]} leads ${last({ name: y[0] })} by ${n.toLocaleString('en-US')}` : `${x[0]} and ${last({ name: y[0] })} share the lead`) });
    return `<div class="w fp"><h1 class="vh">NFL news, scores and stats</h1>
      <article class="top1"><a href="${link(first.id)}"><div class="shot" style="${team2({ team: w })}">${pic ? art.shot(pic, 1) : photo(hero || star(w), 1)}<dl><p>${first.final}, ${LONG[first.day]}</p><div><dt>${T[w].name}</dt><dd>${hi}</dd></div><div class="lost"><dt>${T[l].name}</dt><dd>${lo}</dd></div></dl></div>
        <div class="tx"><h2>${headline(first)}</h2><p>${tidy(headOf(first)[1])}</p></div></a>${pic ? `<div class="cr">${art.credit(pic)}</div>` : hero && credit(hero) ? `<div class="cr">${credit(hero)}</div>` : ''}</article>
      <aside class="sidebar">
        <section class="box news"><div class="ntabs" role="group" aria-label="News or your team">${[['news', 'News'], ['team', own ? T[own].name : 'My team']].map(([k, t]) => `<button data-do="news" data-b="${k}" aria-pressed="${tab === k}">${t}</button>`).join('')}</div>
          ${tab === 'team' ? myTeam(own) : `<ul>${list.map(([h, t, to]) => `<li><a href="${to}">${badge(t)}<b>${h}</b></a></li>`).join('')}</ul><a class="see" href="#news">More news</a>`}</section>
        ${doors()}
        <section class="box pp"><h2>${over ? 'Playoffs' : 'Playoff picture'}</h2>${over ? bracket(true) : picture(7)}<a class="see" href="#playoffs-picture">${over ? 'Full bracket' : 'Full playoff picture'}</a></section>
      </aside>
      <div class="rails">
        ${rail(`Biggest plays of ${wk}`, plays, 'News', 'news')}
        ${rail(`${wkName(L.week)} games`, soon.map(g => pcard(link(g.id), gameArt(g), `${LONG[g.day]}, ${g.short}, ${g.time} ET`, `${T[g.away].name} ${nb(`(${rec(T[g.away].rec)})`)} ${vs(g)} ${T[g.home].name} ${nb(`(${rec(T[g.home].rec)})`)}`)), 'Scores', 'scores-all')}
        ${over ? '' : rail('Fantasy football', tops, 'Rankings', 'rankings')}
        ${rail(`${fresh.length ? 'Latest' : wkName(L.show)} recaps`, others.slice(7).map(x => pcard(link(x.id), art.flow(x) || vsArt(x), `${x.ot ? 'Final in overtime' : 'Final'}, ${x.day}`, headline(x))), 'News', 'news')}
        ${rail('League leaders', chief, 'Stats', 'stats')}
      </div></div>`;
  };
  // Your team inside the news box: pick one of 32, then see where it stands.
  function myTeam(t) {
    if (!t || open) return `<h3>Pick your team</h3><div class="pick32">${[...ABBR].sort((a, b) => T[a].name < T[b].name ? -1 : 1).map(k => `<button data-do="fav" data-b="${k}" aria-label="${T[k].name}" ${k === t ? 'aria-pressed="true"' : ''}>${badge(k)}</button>`).join('')}</div>${t ? '<button class="see" data-do="fav" data-b="">No team</button>' : ''}`;
    const g = ALLG.filter(g => g.away === t || g.home === t), was = g.filter(x => x.final).at(-1), soon = g.filter(x => !x.final && !waiting(x)).slice(0, 2), row = (to, a, b) => `<li><a href="${to}">${badge(a)}<b>${b}</b></a></li>`, foe = x => x.home === t ? x.away : x.home;
    return `<div class="mine1">${teamLink(t, `${rec(T[t].rec)}, ${spot(t)}`)}<p>${over ? fateText(t) : race(t)}</p></div><ul>${was ? row(link(was.id), foe(was), headline(was)) : ''}${soon.map(x => row(link(x.id), foe(x), `${x.home === t ? 'vs' : 'at'} ${T[foe(x)].name}, ${x.day}, ${x.short}, ${x.time} ET`)).join('')}</ul><div class="row"><a class="btn dark" href="#team-${t.toLowerCase()}">${T[t].name} page</a><button class="btn" data-do="change">Change team</button></div>`;
  }
  // The two things to do on the site, right under the news.
  function doors() {
    const s = sim?.state(), [x, y] = closeCall(), fan = [['rankings', 'Rankings'], ['matchups', 'Matchups'], ['leagues', 'Leagues']];
    return `${s ? `<section class="promo"><h2><a class="cover1" href="#playoffs">Playoff simulator</a></h2><p>${s.champ ? `You have the ${T[s.champ].name} winning the Super Bowl.` : s.done ? `${s.done} of ${s.all} games picked.` : 'Pick every winner, all the way to the Super Bowl.'}</p>
        <div class="field">${Object.keys(CONFS).map(c => `<div><b>${c}</b>${L.seeds[c].slice(0, 7).map(t => badge(t, '', 1)).join('')}</div>`).join('')}</div><span class="btn" aria-hidden="true">${s.champ ? 'See your bracket' : s.done ? 'Keep picking' : 'Pick your bracket'}</span></section>` : ''}
      <section class="box fan2"><a class="art" href="#fantasy" tabindex="-1" aria-hidden="true">${art.ranges([x, y])}</a><h2><a href="#fantasy">Fantasy football</a></h2><p>${over ? 'Final rankings and leagues with friends.' : `${last(x)} or ${last(y)}? See who to start in Week ${L.week}.`}</p>
        <a class="btn dark" href="#fantasy">${over ? 'Go to Fantasy' : 'Who should I start?'}</a><div class="ways">${fan.map(([h, t]) => `<a href="#${h}">${t}</a>`).join('')}</div></section>`;
  }
  /* ---------- News: every report of the season, newest first, for the league or one team ---------- */
  const item = (g, t) => { const w = won(g), us = t && (g.home === t ? 1 : 0); return `<li><a href="${link(g.id)}">${badge(t ? (t === g.home ? g.away : g.home) : w)}<span><b>${headline(g)}</b><i>${tidy(headOf(g)[1])}</i><small>${t ? `${g.score[us] > g.score[1 - us] ? 'Won' : g.score[us] < g.score[1 - us] ? 'Lost' : 'Tied'} ${nb(`${g.score[us]}-${g.score[1 - us]}`)}` : result(g)}, ${wkName(g.week)}</small></span></a></li>` };
  const news = k => {
    const t = T[k?.toUpperCase()] ? k.toUpperCase() : '', all = ALLG.filter(g => g.final && (!t || g.home === t || g.away === t)).reverse(), lately = t ? all.slice(0, 1) : all.filter(g => g.iso === newestOf(all)), first = [...lately].sort((a, b) => headOf(b)[2] - headOf(a)[2])[0], p = first && sceneOf(first), rest = all.filter(g => g !== first), cut = st.full ? rest.length : t ? 18 : 24, wks = [...new Set(rest.slice(0, cut).map(g => g.week))];
    const pickTeam = `<label class="pickt"><span class="vh">Show news about</span><select id="newsof"><option value="">All teams</option>${[...ABBR].sort((a, b) => T[a].name < T[b].name ? -1 : 1).map(u => `<option value="${u.toLowerCase()}" ${u === t ? 'selected' : ''}>${T[u].name}</option>`).join('')}</select></label>`, hot = races();
    return page(t ? `${T[t].name} news` : 'Latest news', pickTeam, `<div class="w newsp"><section>${first ? `<a class="lead5" href="${link(first.id)}"><span class="art">${p ? art.shot(p, 1) : art.flow(first) || vsArt(first)}</span><span class="tx"><small>${result(first)}, ${wkName(first.week)}</small><b>${headline(first)}</b><i>${tidy(headOf(first)[1])}</i></span></a>${p ? art.credit(p) : ''}` : '<p class="how">No games yet.</p>'}
        ${t ? `<ul class="feed">${rest.slice(0, cut).map(g => item(g, t)).join('')}</ul>` : wks.map(w => `<h2>${wkName(w)}</h2><ul class="feed">${rest.slice(0, cut).filter(g => g.week === w).map(g => item(g)).join('')}</ul>`).join('')}${rest.length > cut ? `<button class="btn full" data-do="full">Show all ${rest.length + 1} stories</button>` : ''}</section>
      <aside>${t ? `<section><h2>${T[t].name}</h2>${teamLink(t, `${rec(T[t].rec)}, ${spot(t)}`)}<p class="how">${over ? fateText(t) : race(t)}</p><a class="btn dark" href="${teamAt(t)}">Team page</a></section>` : ''}
        ${hot.length ? `<section><h2>Close races</h2><ul class="brief">${hot.map(([h, s, to]) => `<li><a href="${to}"><b>${h}</b><small>${s}</small></a></li>`).join('')}</ul></section>` : ''}
        ${!t && powerOf('BUF') ? `<section><h2><a href="#power">Power rankings</a></h2><ol class="top5">${[...ABBR].sort((a, b) => powerOf(a).rank - powerOf(b).rank).slice(0, 5).map((u, i) => `<li>${badge(u)}<a href="#power">${T[u].name}</a><b>${i + 1}</b></li>`).join('')}</ol></section>` : ''}
        <section><h2>Biggest plays</h2><ul class="brief">${L.plays.slice(0, 5).map(([u, o, text, clock, up]) => { const g = playGame(u, o); return `<li><a href="${g ? link(g.id) : '#scores-all'}"><b>${text}</b><small>${moment(clock)}. Win probability +${up}%</small></a></li>` }).join('')}</ul></section></aside></div>`);
  };
  const clubs = () => Object.keys(CONFS).map(c => `<section><h2>${c}</h2><div>${ABBR.filter(t => conf(t) === c).sort((a, b) => a < b ? -1 : 1).map(t => `<a href="#team-${t.toLowerCase()}" aria-label="${full(t)}">${badge(t, '', 1)}</a>`).join('')}</div></section>`).join('');
  const duelOf = g => people.duel(g).replace(L.coaches[g.away].name, `<a href="#coach-${g.away.toLowerCase()}">$&</a>`).replace(L.coaches[g.home].name, `<a href="#coach-${g.home.toLowerCase()}">$&</a>`);

  /* ---------- One game: the report, the scoring and the box score, or a preview ---------- */
  const TEAMROWS = ['Total yards', 'Passing yards', 'Rushing yards', 'Third downs', 'Turnovers', 'Sacks', 'Penalties, yards', 'Time of possession'];
  function game(id) {
    const g = ALLG.find(x => x.id === id); if (!g) return crumbs('Game not found', '<a href="#scores-all">All scores</a>');
    const { away: a, home: b } = g, d = told[id], lost = failed[id]; delete failed[id];
    if (g.final && !g.late && !d && !lost) fetchWeek(g.week).then(() => redraw('game', id), () => { failed[id] = true; redraw('game', id) });
    const qs = d ? d.line[0].map((_, i) => i < 4 ? i + 1 : 'OT') : [], line = (t, i) => `<tr class="${g.final && g.score[i] < g.score[1 - i] ? 'lost' : ''}"><th scope="row" class="l">${teamLink(t, d?.rec[i] || rec(T[t].rec))}</th>${d ? d.line[i].map(v => `<td>${v}</td>`).join('') : ''}${g.score ? `<td>${g.score[i]}</td>` : ''}</tr>`;
    const head = `<div class="gtop"><div class="w"><p class="when">${wkName(g.week)}. ${g.final ? `${g.final}, ${g.date}` : waiting(g) ? 'Score not in yet' : `${g.date}, ${g.time} ET`}${d ? `. ${d.place}` : ''}</p><table class="lines">${d ? `<thead><tr><th class="l"></th>${qs.map(q => `<th scope="col">${q}</th>`).join('')}<th scope="col">Final</th></tr></thead>` : ''}<tbody>${line(a, 0)}${line(b, 1)}</tbody></table></div></div>`;
    const pre = !g.final && art.scene([], [b, a]);
    if (!g.final) return `${head}<div class="w story"><section><h1>${T[a].name} ${vs(g)} ${T[b].name}</h1><div class="txt"><p>${stakes(a, b, g.week)} ${duelOf(g)}</p></div>${pre ? `<figure class="pic1"><img src="img/scenes/${pre.id}.webp" alt=""><figcaption>${art.credit(pre)}</figcaption></figure>` : ''}</section><aside><h2>How they compare</h2><div class="ends"><b>${T[a].name}</b><b>${T[b].name}</b></div>${TS.map((_, i) => row(a, b, i)).join('')}</aside></div>${injuries.preview(g)}`;
    const p = sceneOf(g), ends = `<thead><tr><th></th><td>${a}</td><td>${b}</td></tr></thead>`;
    // The first mention of a player who has a page links to it.
    const rich = text => { let t = esc(text).replace(/&#39;/g, '’'); const names = [...new Set(d.men.flat(2).map(m => m[0]))].sort((x, y) => y.length - x.length); for (const n of names) { const q = n.replace(/'/g, '’'), tm = d.men[0].flat().some(m => m[0] === n) ? a : b, to = people.link(q, tm, idFor(n, tm)); if (to !== q && t.includes(q)) t = t.replace(q, to) } return t };
    const men = i => `<div class="lead4"><h2>${T[[a, b][i]].name}</h2>${['Passing', 'Rushing', 'Receiving'].map((h, k) => d.men[i][k].length ? `<h3>${h}</h3>${d.men[i][k].map(([n, v]) => `<p><b>${people.link(esc(n), [a, b][i], idFor(n, [a, b][i]))}</b><span>${v}</span></p>`).join('')}` : '').join('')}</div>`;
    let q = 0;
    return `${head}<div class="w story"><section><h1>${headline(g)}</h1><div class="txt">${d ? d.story.map(x => `<p>${rich(x)}</p>`).join('') : `<p role="status">${g.late ? 'The full report, the scoring and the box score follow once the stats are in, usually the next morning.' : lost ? 'The report could not load. Check your connection and open the page again.' : 'Loading the report.'}</p>`}</div>
      ${art.chart(g)}${d ? `<h2>Scoring</h2><table class="drives"><thead><tr><th></th><th></th><th></th><th class="n">${a}</th><th class="n">${b}</th></tr></thead><tbody>${d.scoring.map(([n, time, t, what, x, y]) => `${n !== q && (q = n) ? `<tr class="q"><th colspan="5" scope="rowgroup">${n > 4 ? 'Overtime' : `${cap(['', 'first', 'second', 'third', 'fourth'][n])} quarter`}</th></tr>` : ''}<tr><td>${time}</td><td>${t}</td><td>${esc(what)}</td><td class="n">${x}</td><td class="n">${y}</td></tr>`).join('')}</tbody></table>` : ''}</section>
      <aside>${p ? `<figure class="pic1"><img src="img/scenes/${p.id}.webp" alt=""><figcaption>${art.credit(p)}</figcaption></figure>` : ''}${d ? `<h2>Team stats</h2><table class="sides">${ends}<tbody>${TEAMROWS.map((n, i) => `<tr><th scope="row">${n}</th><td>${d.teams[0][i]}</td><td>${d.teams[1][i]}</td></tr>`).join('')}</tbody></table>${men(0)}${men(1)}<p class="note">Compiled from the play-by-play. ${DATA}</p>` : ''}</aside></div>`;
  }
  const idFor = (n, t) => Object.values(PLAYERS).find(p => p.name === n.replace(/'/g, '’') && p.team === t)?.id;

  /* ---------- Scores: any week of the season ---------- */
  const mark = g => g.final ? g.final : waiting(g) ? 'Score not in yet' : `${LONG[g.day]}, ${g.time} ET`;
  const DATA = 'Data: nflverse (CC BY 4.0).';
  const card = g => { const line = (t, i) => `<tr class="${g.final && g.score[i] < g.score[1 - i] ? 'lost' : ''}" style="${team2({ team: t })}"><td class="l"><a><b>${crestOf(t)}</b>${T[t].name}</a></td><td>${g.score ? `<b class="fig">${g.score[i]}</b>` : `<small>${rec(T[t].rec)}</small>`}</td></tr>`, s = L.stars[g.id]?.[0];
    return `<article class="game" id="g-${g.id}"><p>${mark(g)}</p><table>${line(g.away, 0)}${line(g.home, 1)}</table>${g.final ? `<p class="best1"><a class="cover1" href="${link(g.id)}">${headline(g)}</a></p>` : `<p class="best1"><a class="cover1" href="${link(g.id)}">${stake(g)}</a></p>`}</article>` };
  const stake = g => { const n = [g.away, g.home].filter(t => seed(t) < 8); return g.week > 18 || L.week < 10 || !n.length ? 'Preview' : n.length > 1 ? 'Both hold playoff spots' : `${T[n[0]].name} hold a playoff spot` };
  const scores = wk => {
    const w = +wk || L.week, list = ALLG.filter(g => g.week === w), open = w === L.week ? list.filter(g => !g.final) : [], rest = list.filter(g => !open.includes(g)), days = [...new Set(rest.map(g => g.date))], last = Math.max(...ALLG.map(g => g.week));
    // This week starts with what is still to come, then the newest results.
    const groups = [...(open.length ? [['Still to play', open]] : []), ...(w === L.week ? days.reverse() : days).map(d => [d, rest.filter(g => g.date === d)])];
    return crumbs(`${wkName(w)} ${list.some(g => g.final) ? 'scores' : 'schedule'}`, `Final scores through ${L.through}.`) +
      `<div class="w allw"><div class="weeks18" role="group" aria-label="Week">${Array.from({ length: Math.min(last, 18) }, (_, i) => `<a href="#scores-${i + 1}" ${i + 1 === w ? 'aria-current="true"' : ''} aria-label="Week ${i + 1}">${i + 1}</a>`).join('')}</div>${last > 18 ? `<div class="weeks18 post4" role="group" aria-label="Playoff round">${[19, 20, 21, 22].filter(n => n <= last).map(n => `<a href="#scores-${n}" ${n === w ? 'aria-current="true"' : ''}>${ROUND[n].replace(' round', '').replace('Conference championships', 'Conference')}</a>`).join('')}</div>` : ''}
      ${groups.map(([h, l]) => `<h2>${h}</h2><div class="games">${l.map(card).join('')}</div>`).join('')}<p class="note">${DATA}</p></div>`;
  };

  /* ---------- Standings ---------- */
  const page = (title, tabs, body) => `<div class="rhead"><div class="w"><h1>${title}</h1>${tabs}</div></div>${body}`;
  const table = (d, own, list = L.divs[d]) => `<section><h2>${d}</h2><div class="scroll"><table class="t stand"><thead><tr><th scope="col" class="l">Team</th>${[['W-L', ''], ['Pct', ''], ['For', 'mid'], ['Against', 'mid'], ['Diff', ''], ['Div', 'mid'], ['Conf', 'mid'], ['Streak', '']].map(([h, c]) => `<th scope="col" class="${c}">${h}</th>`).join('')}</tr></thead><tbody>
    ${list.map((t, i) => { const x = T[t]; return `<tr class="${t === own ? 'own1' : ''} ${list.length > 4 && i === 7 ? 'cut' : ''}"><td class="l">${teamLink(t, seed(t) < 8 ? `${nth(seed(t))} seed` : markOf(t) === 'e' ? 'Eliminated' : list.length > 4 && !over ? back(t) : '', markTag(t))}</td><td><b>${rec(x.rec)}</b></td><td>${pct(x.rec).toFixed(3).replace(/^0/, '')}</td><td class="mid">${x.pf}</td><td class="mid">${x.pa}</td><td class="${x.pf >= x.pa ? 'pos' : 'neg'}">${signed(x.pf - x.pa)}</td><td class="mid">${rec(x.indiv)}</td><td class="mid">${rec(x.inconf)}</td><td>${x.run}</td></tr>` }).join('')}</tbody></table></div></section>`;
  const ended = POST.some(g => g.week === 22 && g.final), sim = ended ? null : makeSim({ L, T, ALLG, ROUND, badge, star, photo, team2, conf, over, waiting, store, mine, $ });
  const views = [...(sim ? [['playoffs', over ? 'Pick the winners' : 'Pick a bracket'], ...(over ? [] : [['playoffs-season', 'Pick every game']])] : []), ['playoffs-picture', over ? 'Results' : 'Picture']];
  const throughNote = `<p class="note">Through ${L.through}. Ties broken by NFL tiebreaker rules.</p>`;
  const LEAGUECOLS = [['team', 'Team', t => T[t].name, t => teamLink(t, T[t].div, markTag(t)), 'l stick'], ['c0', 'W-L', t => pct(T[t].rec) * 1e4 + T[t].pf - T[t].pa, t => `<b>${rec(T[t].rec)}</b>`], ['c1', 'Pct', t => pct(T[t].rec), t => pct(T[t].rec).toFixed(3).replace(/^0/, '')], ['c2', 'For', t => T[t].pf, t => T[t].pf], ['c3', 'Against', t => T[t].pa, t => T[t].pa],
    ['c4', 'Diff', t => T[t].pf - T[t].pa, t => `<span class="${T[t].pf >= T[t].pa ? 'pos' : 'neg'}">${signed(T[t].pf - T[t].pa)}</span>`], ['c5', 'Home', t => pct(T[t].home), t => rec(T[t].home)], ['c6', 'Away', t => pct(T[t].away), t => rec(T[t].away)], ['c7', 'Conf', t => pct(T[t].inconf), t => rec(T[t].inconf)], ['c8', 'Streak', t => (T[t].run[0] === 'W' ? 1 : -1) * T[t].run.slice(1), t => T[t].run]];
  const standings = v => page(`${v === 'conference' ? 'Conference' : v === 'league' ? 'League' : 'Division'} standings`, '', `<div class="w allw">${v === 'league' ? grid('standings', ABBR, LEAGUECOLS) : `<div class="divs">${v === 'conference' ? Object.keys(CONFS).map(c => table(c, mine(), L.seeds[c])).join('') : Object.keys(L.divs).map(d => table(d, mine())).join('')}</div>`}
    ${markKey()}${v === 'conference' ? '<p class="note">The line marks the last playoff spot. Seven teams in each conference get in.</p>' : ''}${throughNote}</div>`);
  const playoffs = v => sim && v !== 'picture' ? page('Playoff simulator', '', sim.view(over || v === 'season' ? 'season' : 'bracket'))
    : page('Playoff picture', '', `<div class="w allw">${over ? `${bracket()}<h2 class="gap">Final seeds</h2>` : ''}${picture(16)}${markKey()}${throughNote}</div>`);

  /* ---------- Stats ---------- */
  // One sortable table for each kind of stat. Columns: heading, value for sorting, digits after the point, and `text` where the value needs another form.
  const sum = a => a.reduce((t, v) => t + v, 0), per = (a, b, k = 1) => b ? k * a / b : 0, up = (v, hi) => Math.max(0, Math.min(v, hi));
  const rating = ([, , , , , y, c, a, td, n]) => a ? 100 * (up((c / a - .3) * 5, 2.375) + up((y / a - 3) / 4, 2.375) + up(td / a * 20, 2.375) + up(2.375 - n / a * 25, 2.375)) / 6 : 0;
  const n = (h, i, dp = 0) => [h, r => r[i], dp];
  // The last entry says who has done enough for the averages, with the league's own minimums for each team game. The rest sort below them.
  const KINDS = {
    passing: ['Passing', [n('Yds', 5), n('TD', 8), n('Int', 9), ['Rate', rating, 1], n('Cmp', 6), n('Att', 7), ['Pct', r => per(r[6], r[7], 100), 1], ['Avg', r => per(r[5], r[7]), 1], n('Sack', 10), n('1st', 11), n('20+', 12)], r => r[7] / 14],
    rushing: ['Rushing', [n('Yds', 5), n('TD', 7), n('Att', 6), ['Avg', r => per(r[5], r[6]), 1], ['Yds/G', r => per(r[5], r[4]), 1], n('1st', 8), n('20+', 9), n('Lost', 10)], r => r[6] / 6.25],
    receiving: ['Receiving', [n('Yds', 5), n('Rec', 6), n('TD', 8), n('Tgt', 7), ['Avg', r => per(r[5], r[6]), 1], ['Yds/G', r => per(r[5], r[4]), 1], n('1st', 9), n('20+', 10), n('YAC', 11)], r => r[6] / 1.875],
    defense: ['Defense', [n('Tkl', 5), n('Sack', 6), n('TFL', 7), n('QB hit', 8), n('Int', 9), n('PD', 10), n('FF', 11)]],
    kicking: ['Kicking', [n('FG', 5), n('Att', 6), ['Pct', r => per(r[5], r[6], 100), 1], n('Long', 10), n('50+', 7), n('XP', 8), n('XPA', 9), ['Pts', r => 3 * r[5] + r[8], 0]], r => r[6] / .75],
  };
  const statTable = k => grid('st-' + k, L.tables[k], [['name', 'Player', r => r[0], r => `<span class="who">${badge(r[2])}<span>${people.link(tidy(r[0]), r[2], r[3])}<small>${r[1]}, ${r[2]}</small></span></span>`, 'l stick'],
    ...KINDS[k][1].map(([h, v, dp], i) => ['c' + i, h, r => dp && KINDS[k][2](r) < sum(T[r[2]].rec) ? -1 : v(r), r => { const x = v(r), t = x.toLocaleString('en-US', { minimumFractionDigits: dp, maximumFractionDigits: dp || 1 }); return i ? t : `<b>${t}</b>` }]), ['gp', 'GP', r => r[4], r => r[4]]], undefined, 25);
  const cols = [['team', 'Team', t => T[t].name, t => teamLink(t, rec(T[t].rec)), 'l stick'], ...TS.map((s, i) => ['t' + i, s[0], t => s[3] * T[t].stats[i], t => { const x = teamStat(t, i); return chip(x.g, x.text, `${nth(x.r)} of 32`) }])];
  // The section opens on the leaders. Every list leads to its full table.
  const topFive = (title, to, l) => `<section><h3><a href="#${to}">${title}</a></h3><ol class="top5">${l.slice(0, 5).map(([t, name, v]) => `<li>${badge(t)}<span>${name}</span><b>${v}</b></li>`).join('')}</ol></section>`;
  const leadersOf = k => topFive(k.replace(' caught', ''), tableOf(k), board(k)[1].map(x => [x[2], people.link(tidy(x[0]), x[2], x[4]), x[3].toLocaleString('en-US')]));
  const teamsAt = i => topFive(TS[i][0], 'stats-teams', [...ABBR].sort((a, b) => TS[i][3] * (T[b].stats[i] - T[a].stats[i])).map(t => [t, `<a href="#team-${t.toLowerCase()}/stats">${T[t].name}</a>`, teamStat(t, i).text]));
  const leaders = () => [['Offense', L.leaders.slice(0, 7).map(l => leadersOf(l[0])).filter((_, i) => i !== 5)], ['Defense and kicking', L.leaders.slice(7).map(l => leadersOf(l[0]))], ['Teams', [0, 1, 2, 3, 6, 7].map(teamsAt)]].map(([h, l]) => `<h2>${h}</h2><div class="fives">${l.join('')}</div>`).join('');
  const stats = v => { const k = KINDS[v] ? v : '', note = `${over ? 'Regular season totals' : `Season totals through ${L.counted}`}. ${k && k !== 'defense' ? 'Averages sort players with enough attempts first. ' : ''}${DATA}`;
    return page(k ? `${KINDS[k][0]} stats` : v === 'teams' ? 'Team stats' : v === 'coaches' ? 'Coaches' : 'League leaders', '',
      `${k ? `<div class="kinds"><div class="w" role="group" aria-label="Category">${Object.entries(KINDS).map(([q, [t]]) => `<a href="#stats-${q}" ${q === k ? 'aria-current="true"' : ''}>${t}</a>`).join('')}</div></div>` : ''}<div class="w allw">${v === 'coaches' ? people.coachTable() : v === 'teams' ? `<p class="how">Colors show league rank.</p>${grid('clubs', ABBR, cols)}` : k ? statTable(k) : leaders()}<p class="note">${note}</p></div>`) };
  // The best on one team in each category, for its page.
  const LEAD = [['Passing', (y, td, n) => `${y.toLocaleString('en-US')} yds, ${td} TD, ${n} INT`], ['Rushing', (y, td) => `${y.toLocaleString('en-US')} yds, ${td} TD`], ['Receiving', (y, c, td) => `${c} rec, ${y.toLocaleString('en-US')} yds, ${td} TD`], ['Tackles', String], ['Sacks', String], ['Interceptions', String]];
  const teamLeaders = t => `<table class="t leads">${LEAD.map(([h, text], i) => { const r = L.best[t][i]; return r ? `<tr><th scope="row" class="l">${people.link(tidy(r[0]), t, r[1])}<small>${h}</small></th><td>${text(...r.slice(2))}</td></tr>` : '' }).join('')}</table>`;

  /* ---------- Teams ---------- */
  const TABS = [['', 'Overview'], ['schedule', 'Schedule'], ['roster', 'Roster'], ['stats', 'Stats']], teamAt = (t, k = '') => `#team-${t.toLowerCase()}${k && '/' + k}`;
  const teams = () => page('Teams', '', '') + `<div class="w allw"><div class="clubs">${Object.entries(L.divs).map(([d, l]) => `<section><h2>${d}</h2>${l.map(t => `<div class="tm"><a class="tile" href="${teamAt(t)}" style="${team2({ team: t })}"><b>${crestOf(t)}</b><span>${full(t)}<small>${rec(T[t].rec)}</small></span></a><p>${TABS.slice(1).map(([k, n]) => `<a href="${teamAt(t, k)}" aria-label="${T[t].name} ${n.toLowerCase()}">${n}</a>`).join('')}</p></div>`).join('')}</section>`).join('')}</div></div>`;
  const logs = {};
  const club = (t, tab = '') => {
    const x = T[t], played = ALLG.filter(g => g.away === t || g.home === t);
    const line = (g, more) => { const h = g.home === t, o = h ? g.away : g.home, us = g.score?.[h ? 1 : 0], them = g.score?.[h ? 0 : 1];
      return `<li><b>${ROUND[g.week] ? '' : g.week}</b>${badge(o)}<span><a href="${link(g.id)}">${h || g.week === 22 ? 'vs' : 'at'} ${T[o].name}</a>${more && g.final ? `<em>${headline(g)}</em>` : ''}<small>${ROUND[g.week] ? `${ROUND[g.week].replace(/s$/, '')}, ${g.short}` : `${g.day}, ${g.short}`}${g.final ? '' : waiting(g) ? '' : `, ${g.time} ET`}</small></span>${g.score ? `<strong class="${us > them ? 'pos' : us < them ? 'neg' : ''}">${us > them ? 'W' : us < them ? 'L' : 'T'} ${us}-${them}</strong>` : waiting(g) ? '<small>Not in yet</small>' : ''}</li>` };
    const pic = art.scene([], [t]); return `<div class="hero team1" style="${team2({ team: t })}">${pic ? art.shot(pic, 1) : ''}<div class="w"><i class="crest1" aria-hidden="true">${crestOf(t, 1)}</i>
        <div class="name"><p>${x.div}</p><h1>${full(t)}</h1><p>${rec(x.rec)}, ${spot(t)}</p>${powerOf(t) ? `<p><a href="#power">${nth(powerOf(t).rank)} in our power rankings</a></p>` : ''}<p>Coach: <a href="#coach-${t.toLowerCase()}">${L.coaches[t].name}</a></p></div>
        <div class="call"><h2>${nth(seed(t))} <a href="#playoffs-picture">${conf(t)} order</a></h2><p>${over ? fateText(t) : settled(t) ? settled(t) : seed(t) < 8 ? 'In the playoffs if the season ended today.' : 'Outside the seven playoff spots today.'}${over ? '' : ` They ${+x.run.slice(1) === 1 ? '' : 'have '}${{ W: 'won', L: 'lost', T: 'tied' }[x.run[0]]} ${+x.run.slice(1) === 1 ? 'their last game' : `${word(+x.run.slice(1))} in a row`}.`}</p><p><button class="btn ${mine() === t ? '' : 'dark'}" data-do="fav" data-b="${mine() === t ? '' : t}">${mine() === t ? 'Your team. Remove' : 'Make this my team'}</button></p></div></div>
      <div class="facts"><dl class="w">${[[rec(x.home), 'At home'], [rec(x.away), 'Away'], [x.pf, 'Points for'], [x.pa, 'Points against']].map(([v, k]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl></div></div>
<div class="ptabs"><div class="w" role="group" aria-label="${x.name}">${TABS.map(([k, n]) => `<a href="${teamAt(t, k)}" ${k === tab ? 'aria-current="true"' : ''}>${n}</a>`).join('')}</div></div>
    ${{ schedule: () => `<div class="w allw"><ol class="sched long1">${played.map(g => line(g, true)).join('')}</ol></div>`,
      roster: () => `<div class="w allw"><h2>Head coach</h2>${people.coachCard(t)}<h2>Players</h2>${people.roster(t)}</div>`,
      stats: () => `<div class="w club2"><section><div class="bar"><h2>League ranks</h2></div>${eight(TS.map((_, i) => teamStat(t, i)))}</section><section><div class="bar"><h2>Team leaders</h2></div>${teamLeaders(t)}${chat(t, `the ${x.name}`, 'How good is the defense?')}</section></div>` }[tab]?.() || overview(t, played, line)}`;
  };
  // The overview answers three things: how the season is going, what is next and who matters.
  function overview(t, played, line) {
    const done = played.filter(g => g.final), was = done.at(-1), next = played.find(g => !g.final && !waiting(g)), i = Math.max(0, Math.min(done.length - 3, played.length - 6)), told = [...done].reverse().slice(1, 5);
    return `<div class="w club2"><section>${injuries.team(t)}${was || next ? `<div class="games two1">${[was && ['Last game', was], next && ['Next game', next]].filter(Boolean).map(([h, g]) => `<div><div class="bar"><h2>${h}</h2><small>${wkName(g.week)}</small></div>${card(g)}</div>`).join('')}</div>` : ''}
        <div class="bar"><h2>${T[t].div}</h2><a class="more" href="#standings">Standings</a></div>${table('', t, L.divs[T[t].div]).replace('<h2></h2>', '')}
        ${told.length ? `<div class="bar"><h2>Earlier this season</h2><a class="more" href="#news-${t.toLowerCase()}">All ${T[t].name} news</a></div><ul class="feed small1">${told.map(g => item(g, t)).join('')}</ul>` : ''}</section>
      <section><div class="bar"><h2>Schedule</h2><a class="more" href="${teamAt(t, 'schedule')}">All games</a></div><ol class="sched">${played.slice(i, i + 6).map(g => line(g)).join('')}</ol>
        <div class="bar"><h2>Team leaders</h2><a class="more" href="${teamAt(t, 'stats')}">Team stats</a></div>${teamLeaders(t)}
        <div class="bar"><h2>Head coach</h2><a class="more" href="${teamAt(t, 'roster')}">Full roster</a></div>${people.coachCard(t)}</section></div>`;
  }
  const bubble = ([who, text]) => who === 'fact' ? `<div class="fact">${explain(...text)}</div>` : `<div class="${who}">${esc(text)}</div>`;

  /* ---------- Player page: the season first. The fantasy call has its own tab. ---------- */
  const eight = (l, define) => `<ol class="eight">${l.map(s => `<li><div><h3>${s.name}</h3>${define ? `<p>${s.what}</p>` : ''}</div><strong>${s.text}${s.unit ? `<small>${s.unit}</small>` : ''}</strong>${s.r ? chip(s.g, nth(s.r), s.place || `${nth(s.r)} of 32`) : '<span class="g g3" title="Not enough plays to rank">–</span>'}<div class="meter g-${s.g}"><i style="width:${s.r ? 4 + 96 * s.pct : 0}%"></i></div></li>`).join('')}</ol>`;
  // The chat walks through the same stats one at a time. A key is a team or a player id.
  const steps = {}, subject = k => T[k] ? { n: TS.length, at: i => teamStat(k, i), who: `The ${T[k].name}`, place: s => `${nth(s.r)} of 32 teams` } : k.startsWith('coach-') ? { n: people.coachStats, at: i => people.cstat(k.slice(6), i), who: people.coachLast(k.slice(6)), place: s => s.place } : people.has(k) && !PLAYERS[k] ? { n: people.stats(people.get(k)).length, at: i => people.stats(people.get(k))[i], who: last(people.get(k)), place: s => s.place } : { n: 8, at: i => lineStat(PLAYERS[k], i), who: last(PLAYERS[k]), place: s => s.place };
  const VERDICT = ['', 'That is among the best.', 'That is a good number.', 'That is about average.', 'That is below average.', 'That is among the lowest.'];
  const explain = (k, i) => { const u = subject(k), s = u.at(i); return `<header><h3>${s.name}</h3><b>${s.text}</b>${s.r ? chip(s.g, nth(s.r)) : ''}</header><div class="meter g-${s.g}"><i style="width:${s.r ? 4 + 96 * s.pct : 0}%"></i></div><p>${s.what}</p><p>${cap(u.place(s))}.${s.r && !s.style ? ` ${VERDICT[s.g]}` : ''}</p>` };
  const chips = k => { const u = subject(k), i = steps[k] || 0, p = PLAYERS[k]; return `${i < u.n ? `<button class="btn dark" data-do="fact" data-b="${k}">${i ? 'Next: ' : 'Start with '}${u.at(i).name.toLowerCase()}</button>` : ''}${p ? `<a class="btn" href="#player-${k}/fantasy">Should I start him?</a>` : ''}` };
  const stepOn = k => { const i = steps[k] || 0; if (i >= subject(k).n) return null; steps[k] = i + 1; const m = ['fact', [k, i]]; (logs[k] ??= []).push(m); return m };
  const chat = (k, who, hint) => `<div class="tchat"><h2>Ask about ${who}</h2><div id="tlog" role="log">${(logs[k] || []).map(bubble).join('')}</div><div id="steps" class="row">${chips(k)}</div><form id="askteam" data-t="${k}"><label class="vh" for="tq">Ask about ${who}</label><input id="tq" autocomplete="off" maxlength="300" placeholder="${hint}"><button class="btn dark">Ask</button></form></div>`;
  const rows = p => [...p.log.map(g => g.slice(0, -1)), ...L.lines[p.id][2].filter(x => x[0] < 19 && !p.log.some(g => g[0] === x[0]))], extra = p => L.lines[p.id][2].filter(x => x[0] > 18);
  const glog = (p, list = rows(p)) => logTable(LOG[p.pos === 'QB' ? 'QB' : 'x'].slice(0, -1), list);
  const logTable = (heads, list) => `<div class="scroll"><table class="t log"><thead><tr>${heads.map((h, i) => `<th scope="col" class="${i === 1 ? 'l' : ''}">${h}</th>`).join('')}</tr></thead><tbody>${[...list].reverse().map(g => `<tr>${g.map((v, i) => `<td class="${i === 1 ? 'l' : ''}">${i ? v ?? '–' : { 19: 'WC', 20: 'Div', 21: 'Conf', 22: 'SB' }[v] || v}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  const tabs = (p, on) => `<div class="ptabs"><div class="w" role="group" aria-label="${p.name}">${[['season', 'Season'], ['fantasy', 'Fantasy']].map(([k, t]) => `<a href="#player-${p.id}/${k}" ${k === on ? 'aria-current="true"' : ''}>${t}</a>`).join('')}</div></div>`;
  const FOUR = { QB: [1, 2, 4, 5], RB: [1, 3, 5, 6], WR: [1, 2, 3, 5], TE: [1, 2, 3, 5] }; // the numbers in the strip under the name
  const hurtLine = (id, t) => { const x = injuries.line(id, t); return x ? `<p class="ail"><a href="#injuries-${t.toLowerCase()}">${x}</a></p>` : '' };
  function profile(p) {
    const [games, , , wk, did] = L.lines[p.id], S = LS[p.pos].map((_, i) => lineStat(p, i)), t = p.team, top = S[0], g = ALLG.filter(g => g.away === t || g.home === t), next = g.find(x => !x.final && !waiting(x)), now = wk ? g.find(x => x.week === wk && x.final) : g.filter(x => x.final).at(-1);
    const opp = x => `${x.home === t || x.week === 22 ? 'vs' : 'at'} ${T[x.home === t ? x.away : x.home].name}`;
    const idx = p.pos === 'QB' || p.pos === 'RB' ? 4 : 7, r = rows(p);
    return `<div class="hero" style="${team2(p)}"><div class="w"><em aria-hidden="true">${OFFICIAL ? crestOf(p.team, 1) : p.num}</em><div class="pic">${photo(p, 1)}</div>
        <div class="name"><p>${ONE[p.pos]}, number ${p.num}</p><h1>${p.name}</h1><p><a href="#team-${t.toLowerCase()}">${full(t)}</a>${p.out && !/stats|play/.test(p.out) ? `, ${p.out.toLowerCase()}` : p.injury ? `. ${p.injury}` : ''}</p>${hurtLine(p.id, t)}</div>
        <div class="call"><h2>${top.text} <a href="#stats-${{ QB: 'passing', RB: 'rushing' }[p.pos] || 'receiving'}">${top.r && top.r < 100 ? `${nth(top.r)} among ${GROUP[p.pos]}` : ''}</a></h2><p><b>${top.name} in ${games} games</b></p>
          ${now ? `<p>${did && !/ 0 (yards|passes)$/.test(did) ? `In ${inWk(now.week)} he ${did}` : wk ? `He played in ${inWk(now.week)}` : `He has no stats from ${inWk(now.week)}`}. The ${T[t].name} ${headResult(now, t)}.</p>` : ''}${next ? `<p>Next: ${opp(next)}, ${next.day}, ${next.short}.</p>` : ''}</div></div>
      <div class="facts"><dl class="w">${FOUR[p.pos].map(i => S[i]).map(s => `<div><dt>${s.name.replace(' thrown', '')}</dt><dd>${s.text}</dd></div>`).join('')}</dl></div></div>${tabs(p, 'season')}
    <div class="w club2"><section><div class="bar"><h2>Season stats</h2></div>${eight(S)}<p class="note">${over ? 'Regular season' : `Through ${L.counted}`}. Ranks are among all ${GROUP[p.pos]}.</p></section>
      <section>${chat(p.id, last(p), 'What is he best at?')}</section></div>
    <div class="band"><div class="w"><div class="bar"><h2>${p.pos === 'QB' ? 'Passing' : p.pos === 'RB' ? 'Rushing' : 'Receiving'} yards by week</h2></div>${season(p, r.map(x => [x[0], x[1], x[idx]]), 0)}${extra(p).length ? `<div class="bar"><h2>Playoff games</h2></div>${glog(p, extra(p))}<div class="gap"></div>` : ''}<div class="bar"><h2>Game log</h2></div>${glog(p)}${credit(p)}</div></div>`;
  }
  const headResult = (g, t) => { const h = g.home === t, us = g.score[h ? 1 : 0], them = g.score[h ? 0 : 1], o = T[h ? g.away : g.home].name; return `${us > them ? 'beat' : us < them ? 'lost to' : 'tied'} the ${o}, ${nb(us > them ? `${us}-${them}` : `${them}-${us}`)}` };
  const season1 = p => `${L.lines[p.id][0]} games, ${LS[p.pos].map((_, i) => { const x = lineStat(p, i); return `${x.name} ${x.text}${x.r ? ` (${x.place})` : ''}` }).join('; ')}`;

  /* ---------- What the analyst knows about teams ---------- */
  const facts = t => `${full(t)}: ${people.coachFacts(t)} Record ${rec(T[t].rec)}, ${spot(t)}, ${nth(seed(t))} in the ${conf(t)}, streak ${T[t].run}. ${TS.map((s, i) => { const x = teamStat(t, i); return `${s[0]} ${x.text} (${nth(x.r)} of 32)` }).join('; ')}. ${over ? `Playoffs: ${fateText(t)} ` : ''}Results: ${ALLG.filter(g => g.score && (g.away === t || g.home === t)).map(g => { const h = g.home === t; return `${wkName(g.week).toLowerCase()} ${h ? 'vs' : 'at'} ${T[h ? g.away : g.home].name} ${g.score[h ? 1 : 0]}-${g.score[h ? 0 : 1]}` }).join(', ')}. Next: ${ALLG.filter(g => !g.score && (g.away === t || g.home === t)).map(g => `${wkName(g.week).toLowerCase()} ${g.home === t ? 'vs' : 'at'} ${T[g.home === t ? g.away : g.home].name}, ${g.day} ${g.short}`).join(', ')}.${injuries.facts(t)}`;
  const order = () => Object.keys(CONFS).map(c => `${c} ${over ? 'final seeds' : 'playoff order if the season ended today'}: ${L.seeds[c].map((t, i) => `${i + 1} ${T[t].name} ${rec(T[t].rec)}`).join(', ')}.`).join(' ') + POST.filter(g => g.final).map(g => ` ${ROUND[g.week]}: ${headline(g).replace(/<[^>]+>/g, '')}.`).join('');
  const tops = () => `League leaders: ${L.leaders.map(([k, r]) => `${k}: ${r.slice(0, 5).map(x => `${x[0]} ${x[3]}`).join(', ')}`).join('. ')}.`;
  // Nicknames always count. A city counts when only one team plays there.
  const named = text => { const t = text.toLowerCase(), has = w => new RegExp(`(^|[^a-z0-9])${w.toLowerCase()}($|[^a-z0-9])`).test(t);
    const bosses = people.coachIn(text); return ABBR.filter(k => bosses.includes(k) || has(T[k].name) || has(T[k].name.replace(/s$/, '')) && !['jet', 'bill', 'brown', 'saint', 'chief', 'ram', 'bear', 'lion', 'giant', 'titan', 'bronco'].includes(T[k].name.toLowerCase().replace(/s$/, '')) || has(TEAMS[k][0]) && ABBR.filter(u => TEAMS[u][0] === TEAMS[k][0]).length === 1) };
  const people = makePeople({ $, esc, photo, team2, chip, grade, nth, cap, signed, crumbs, grid, credit, last, PLAYERS, T, L, ABBR, full, rec, pct, badge, teamLink, eight, chat, LS, CAP, ALLG, over, waiting, wkName, inWk, headResult, logTable, redraw, hurt: (id, t) => injuries.line(id, t) });
  const injuries = makeInjuries({ esc, badge, T, ABBR, ALLG, full, PLAYERS, wkName, inWk, waiting, week: L.week, crumbs });
  return { injuries, people, sim, over, game, news, views, tabs1: TABS, DIVS: L.divs, badge, show: L.show, week: L.week, wkName, games: w => ALLG.filter(g => g.week === w), pick, change, newsTab, clubs, profile, tabs, chips, stepOn, season1, home, scores, standings, playoffs, stats, teams, club, facts, order, tops, named, logs, bubble, full, name: t => T[t].name, through: L.through };
};
