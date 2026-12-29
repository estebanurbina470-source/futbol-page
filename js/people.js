/* Everyone on the 32 rosters and the head coaches. js/roster.js brings the names once the page is up, for search and the team pages.
   A team's numbers and game logs are in js/teams/, loaded when one of its pages is opened. The coaches are part of js/league.js. */
var onRoster, onTeam; // called by those files
const makePeople = kit => {
  const { $, esc, photo, team2, chip, grade, nth, cap, signed, crumbs, grid, credit, last, PLAYERS, T, L, ABBR, full, rec, pct, badge, teamLink, eight, chat, LS, CAP, ALLG, over, waiting, wkName, inWk, headResult, logTable, redraw, hurt } = kit;
  const slug = n => [...n.toLowerCase().replace(/ /g, '-')].filter(c => /[\p{L}\p{N}-]/u.test(c)).join('');
  const SPOT = { QB: 'Quarterback', RB: 'Running back', FB: 'Fullback', WR: 'Wide receiver', TE: 'Tight end', T: 'Offensive tackle', G: 'Guard', C: 'Center', OL: 'Offensive lineman', DE: 'Defensive end', DT: 'Defensive tackle', NT: 'Nose tackle', DL: 'Defensive lineman', OLB: 'Outside linebacker', ILB: 'Inside linebacker', MLB: 'Middle linebacker', LB: 'Linebacker', CB: 'Cornerback', FS: 'Free safety', SS: 'Strong safety', S: 'Safety', DB: 'Defensive back', K: 'Kicker', P: 'Punter', LS: 'Long snapper' };
  const PEERS = { QB: 'quarterbacks', RB: 'running backs', WR: 'receivers', TE: 'tight ends', OL: 'offensive linemen', DL: 'defensive linemen', LB: 'linebackers', DB: 'defensive backs', K: 'kickers', P: 'punters', LS: 'long snappers' };
  const UNIT = p => /^(QB|RB|FB|WR|TE|T|G|C|OL)$/.test(p.spot) ? 0 : /^(K|P|LS)$/.test(p.spot) ? 2 : 1;
  const HURT = { Out: 'out this week', Doubtful: 'doubtful this week', Questionable: 'questionable this week' }, KIND = ['', 'on a reserve list', 'on the practice squad'];

  /* ---------- Names ---------- */
  let ready = false, mark = '', by = {}, squads = {}; const more = {}, asked = {}, failed = {};
  onRoster = data => {
    mark = data.mark;
    for (const t of ABBR) squads[t] = (data[t] || []).map(([name, spot, num, kind, id, hurt]) => { const p = { id: id || slug(name), name, spot, pos: spot, num, team: t, kind, hurt: hurt || '' }; return by[p.id] = p });
    ready = true; redraw('names');
  };
  onTeam = (t, data) => { more[t] = data };
  // The numbers of a team's players. A failed download can be tried again.
  const load = t => asked[t] ??= new Promise((ok, no) => document.head.append(Object.assign(document.createElement('script'), { src: `js/teams/${t.toLowerCase()}.js?v=${mark}`, onload: ok, onerror: () => { delete asked[t]; no(Error('The numbers could not load.')) } })));
  const idOf = (name, t) => ready && squads[t]?.find(p => p.name === name)?.id || '';
  const link = (name, t, id) => { const k = PLAYERS[id] ? id : idOf(name, t); return k ? `<a href="#player-${k}">${name}</a>` : name };
  const find = (test, n) => ready ? Object.values(by).filter(p => !PLAYERS[p.id] && test(p)).sort((a, b) => a.kind - b.kind).slice(0, n) : [];

  /* ---------- What the numbers mean, in the order of tools/lines.py ---------- */
  const N = { sacks: ['Sacks', '', 0, 'Times he brought down the quarterback behind the line. Two players can share one, so halves count.'], hits: ['Quarterback hits', '', 0, 'Times he knocked the quarterback down, sacks included.'], loss: ['Tackles for loss', '', 0, 'Tackles behind the line, which cost the offense yards.'], tackles: ['Tackles', '', 0, 'Tackles he made alone or helped with.'],
    forced: ['Fumbles forced', '', 0, 'Times he knocked the ball loose.'], passes: ['Passes defended', '', 0, 'Passes he tipped, knocked down or caught.'], picks: ['Interceptions', '', 0, 'Passes he took from the other team.'], snaps: ['Defensive snaps', '', 0, 'Plays he was on the field for. It shows how much the coaches trust him.'] };
  const DEF = { DL: ['sacks', 'hits', 'loss', 'tackles', 'forced', 'passes', 'picks', 'snaps'], LB: ['tackles', 'loss', 'sacks', 'hits', 'picks', 'passes', 'forced', 'snaps'], DB: ['picks', 'passes', 'tackles', 'loss', 'sacks', 'forced', 'hits', 'snaps'] };
  const LINES = { ...LS, ...Object.fromEntries(Object.entries(DEF).map(([k, l]) => [k, l.map(x => N[x])])),
    K: [['Field goals made', '', 0, 'Kicks through the posts, 3 points each.'], ['Field goal rate', '%', 1, 'The share of his tries that were good. Long tries pull it down.'], ['Points', '', 0, 'Points from field goals and extra points.'], ['Longest field goal', ' yards', 0, 'His longest good kick this season.'], ['From 50 yards or more', '', 0, 'Good kicks from long range.'], ['From 40 to 49 yards', '', 0, 'Good kicks from the middle distance.'], ['Extra points made', '', 0, 'Kicks after touchdowns, 1 point each.'], ['Extra point rate', '%', 1, 'The share of extra points that were good.']],
    P: [['Yards per punt', '', 1, 'How far an average punt goes.'], ['Net yards per punt', '', 1, 'Yards after taking away the return and 20 for a touchback. It is the fairest single number for a punter.'], ['Inside the 20', '', 0, 'Punts that left the other team within 20 yards of its own goal line.'], ['Share inside the 20', '%', 0, 'How many of his punts did that.'], ['Punts', '', 0, 'How often he was needed. Bad offenses punt more.'], ['Longest punt', ' yards', 0, 'His longest this season.'], ['Touchbacks', '', 0, 'Punts that rolled into the end zone and came out to the 20. Fewer is better.'], ['Return yards allowed', '', 0, 'What the other team gained back. Fewer is better.']],
    OL: [['Offensive snaps', '', 0, 'Plays he was on the field for. Good linemen rarely leave it.'], ['Share of the snaps', '%', 0, 'How much of the offense he played in the games he appeared in.'], ['Penalties', '', 0, 'Flags against him, such as holding and false starts. Fewer is better. Only regulars are ranked.'], ['Special teams snaps', '', 0, 'Mostly blocking on kicks.']],
    LS: [['Special teams snaps', '', 0, 'Every punt, field goal and extra point starts with him.'], ['Tackles', '', 0, 'Tackles after covering a punt.']] };
  const REGULARS = { ...CAP, OL: 160, DL: 128, LB: 96, DB: 160, K: 32, P: 32, LS: 32 }, STYLE = new Set(['Punts', 'Special teams snaps']);
  const stat = (p, d, i) => { const [name, unit, dp, what] = LINES[d.g][i], [v, rank, size] = d.stats[i], shown = rank && (v || /Fewer/.test(what)), n = size || REGULARS[d.g], q = shown ? Math.max(0, 1 - (rank - 1) / (n - 1)) : 0;
    return { name, what, v, r: shown ? rank : 0, pct: q, g: !shown || STYLE.has(name) ? 3 : grade(q), text: (dp ? v.toFixed(dp) : v % 1 && !unit ? v.toFixed(1) : Math.round(v).toLocaleString('en-US')) + unit, unit: '',
      place: shown ? `${nth(rank)} ${size ? `of the ${size} ${PEERS[d.g]} with enough plays to rank` : `among ${PEERS[d.g]}`}` : v ? 'Not enough plays to rank' : 'None this season' } };
  const stats = p => { const d = more[p.team]?.[p.id]; return d?.stats ? d.stats.map((_, i) => stat(p, d, i)) : [] };

  /* ---------- A player's page ---------- */
  const DHEAD = ['Wk', 'Opp', 'Snaps', 'Tackles', 'Sacks', 'For loss', 'QB hits', 'Int', 'Defended', 'Forced'], SKILL = ['Wk', 'Opp', 'Snap %', 'Carries', 'Rush yds', 'Targets', 'Catches', 'Rec yds', 'TD'];
  const HEAD = { QB: ['Wk', 'Opp', 'Cmp', 'Att', 'Yds', 'TD', 'Int', 'Rush yds', 'Rush TD'], RB: SKILL, WR: SKILL, TE: SKILL, DL: DHEAD, LB: DHEAD, DB: DHEAD, K: ['Wk', 'Opp', 'FG', 'Tries', 'Long', 'XP', 'XP tries'], P: ['Wk', 'Opp', 'Punts', 'Average', 'Long', 'Inside 20'], OL: ['Wk', 'Opp', 'Snaps', 'Snap %', 'Special teams', 'Penalties'], LS: ['Wk', 'Opp', 'Snaps', 'Tackles'] };
  const age = born => { const a = new Date(born + 'T12:00Z'), n = new Date(); return n.getUTCFullYear() - a.getUTCFullYear() - (n.getUTCMonth() * 40 + n.getUTCDate() < a.getUTCMonth() * 40 + a.getUTCDate()) };
  const tall = ([h, w]) => [h ? `${Math.floor(h / 12)}′${h % 12}″` : '', w || ''];
  const state = p => p.kind ? KIND[p.kind] : HURT[p.hurt] || '';
  const games = t => ALLG.filter(g => g.away === t || g.home === t), opp = (g, t) => `${g.home === t || g.week === 22 ? 'vs' : 'at'} ${T[g.home === t ? g.away : g.home].name}`;
  const nextOf = t => games(t).find(g => !g.final && !waiting(g));
  const strip = l => `<div class="facts"><dl class="w">${l.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl></div>`;
  const plural = (n, one) => `${n.toLocaleString('en-US')} ${one}${n === 1 ? '' : 's'}`;
  function person(id) {
    const p = by[id]; if (!p) return crumbs(ready ? 'Player not found' : 'Loading', ready ? 'He may have left the league or changed teams. Search for a name at the top.' : 'Getting the rosters.') + '<div class="w narrow"><p class="how">Every player on a roster has a page here. The <a href="#teams">team pages</a> list them all.</p></div>';
    const t = p.team, d = more[t]?.[id]; const lost = failed[t]; delete failed[t]; // say so once, and try again the next time the page is opened
    if (!d && !lost) load(t).then(() => redraw('team', t), () => { failed[t] = true; redraw('team', t) });
    const S = stats(p), top = [...S].filter(s => s.r && !/snaps/i.test(s.name)).sort((a, b) => b.pct - a.pct)[0] || S.find(s => s.r) || S[0], next = nextOf(t), was = games(t).filter(g => g.final).at(-1), [h, w] = d ? tall(d.size) : [], log = d?.log || [], back = d?.back;
    const did = log.at(-1), played = did && was && did[0] === was.week;
    const bio = d ? [['Team', `<a href="#team-${t.toLowerCase()}">${full(t)}</a>`], ['Born', d.born ? new Date(d.born + 'T12:00Z').toLocaleDateString('en-US', { timeZone: 'UTC', month: 'long', day: 'numeric', year: 'numeric' }) : ''], ['College', esc(d.school)], ['Entered the NFL', d.pick[0] || ''], ['Drafted', d.pick[2] ? `${nth(d.pick[2])} overall${T[d.pick[1]] ? `, ${T[d.pick[1]].name}` : ''}` : 'Not drafted'],
      ['Games this season', d.games ?? 0], ...(d.snaps ? [['Snaps', [['offense', 0], ['defense', 1], ['special teams', 2]].filter(([, i]) => d.snaps[i]).map(([k, i]) => `${d.snaps[i].toLocaleString('en-US')} ${k}`).join(', ')]] : []), ...(back?.[0] ? [['Kick returns', `${back[0]} for ${back[1]} yards`]] : []), ...(back?.[2] ? [['Punt returns', `${back[2]} for ${back[3]} yards`]] : [])].filter(x => x[1] !== '') : [];
    return `<div class="hero" style="${team2(p)}"><div class="w"><em aria-hidden="true">${p.num || t}</em><div class="pic">${photo(p, 1)}</div>
        <div class="name"><p>${SPOT[p.spot] || p.spot}${p.num ? `, number ${p.num}` : ''}</p><h1>${esc(p.name)}</h1><p><a href="#team-${t.toLowerCase()}">${full(t)}</a>${state(p) && !(p.kind === 1 && hurt(id, t)) ? `, ${state(p)}` : ''}</p>${hurt(id, t) ? `<p class="ail"><a href="#injuries-${t.toLowerCase()}">${hurt(id, t)}</a></p>` : ''}</div>
        <div class="call">${top && (top.v || top.r) ? `<h2>${top.text} <span>${top.r && top.r < 100 ? cap(top.place.replace(/ with enough.*/, '')) : ''}</span></h2><p><b>${top.name} in ${plural(d.games, 'game')}</b></p>` : `<h2>${d ? d.games ? plural(d.games, 'game') : 'No games yet' : lost ? 'Not loaded' : 'Loading'}</h2><p>${d && !d.games ? 'He has not played this season.' : ''}</p>`}
          ${d?.games && was ? `<p>${played ? `He played in ${inWk(was.week)}` : `He did not play in ${inWk(was.week)}`}. The ${T[t].name} ${headResult(was, t)}.</p>` : ''}${next ? `<p>Next: ${opp(next, t)}, ${next.day}, ${next.short}.</p>` : ''}</div></div>
      ${d ? strip([['Age', d.born ? age(d.born) : '–'], ['Height', h || '–'], ['Pounds', w || '–'], ['Seasons', d.years ? d.years + 1 : 'Rookie']]) : ''}</div>
    ${!d ? `<div class="w narrow"><p class="how" role="status">${!lost ? 'Loading his numbers.' : 'His numbers could not load. Check your connection and open the page again.'}</p></div>` : `<div class="w club2"><section><div class="bar"><h2>Season stats</h2></div>${S.length ? `${eight(S)}<p class="note">${over ? 'Regular season' : `Through ${L.through}`}. Ranks are among all ${PEERS[d.g]}. ${d.g === 'OL' ? 'Few numbers are kept for linemen.' : 'Averages and rates rank only players with enough plays.'}</p>` : `<p class="how">${p.kind === 2 ? 'Practice squad players train with the team and only play when they are called up.' : 'He has no stats this season.'}</p>`}</section>
      <section><div class="bar"><h2>Bio</h2></div><table class="t bio">${bio.map(([k, v]) => `<tr><td class="l">${k}</td><td class="l wrap">${v}</td></tr>`).join('')}</table>${S.length ? chat(id, last(p), 'Is he one of the best?') : ''}</section></div>
    ${log.length ? `<div class="band"><div class="w"><div class="bar"><h2>Game log</h2></div>${logTable(HEAD[d.g], log)}${d.g === 'OL' || d.g === 'LS' ? '' : '<p class="note">Weeks he missed are left out.</p>'}</div></div>` : ''}<div class="w">${credit(p)}</div>`}`;
  }

  /* ---------- The full roster on a team page ---------- */
  const mate = p => `<li><a href="#player-${p.id}"><b ${p.num ? `aria-label="number ${p.num}"` : ''}>${p.num || ''}</b><span>${esc(p.name)}<small>${SPOT[p.spot] || p.spot}${p.kind ? '' : state(p) ? `, ${state(p)}` : ''}</small></span></a></li>`;
  const roster = t => { if (!ready) return '<p class="how">Loading the roster.</p>'; const all = squads[t], on = all.filter(p => !p.kind);
    const groups = [['Offense', on.filter(p => UNIT(p) === 0)], ['Defense', on.filter(p => UNIT(p) === 1)], ['Kickers, punters and snappers', on.filter(p => UNIT(p) === 2)], ['Injured and other reserve lists', all.filter(p => p.kind === 1)], ['Practice squad', all.filter(p => p.kind === 2)]].filter(g => g[1].length);
    return groups.map(([h, l], i) => `<details class="mates" ${i < 1 ? 'open' : ''}><summary>${h}<small>${l.length}</small></summary><ul>${l.map(mate).join('')}</ul></details>`).join('') };

  /* ---------- Coaches ---------- */
  const C = L.coaches, share = ([w, l, d]) => w + l + d ? (w + d / 2) / (w + l + d) : 0, count = v => v[0] + v[1] + v[2];
  // Name, unit, better when higher (1), lower (-1) or neither (0), how to compare, how to show, when it can be ranked, what it means.
  const CS = [
    ['Better than expected', 'points a game', 1, v => v, v => signed(v, 1), () => true, 'How his team did against the betting line, on average. Above zero means it did better than people expected.'],
    ['Close games', '', 1, share, rec, v => count(v) >= 4, 'The record in games decided by 8 points or fewer, where decisions late in the game matter most.'],
    ['As the underdog', '', 1, share, rec, v => count(v) >= 4, 'The record in games his team was expected to lose.'],
    ['Going for it', '%', 1, ([a, b]) => b ? 100 * a / b : 0, ([a, b]) => `${b ? Math.round(100 * a / b) : 0}%`, v => v[1] >= 8, 'How often he keeps the offense on the field on fourth down with two yards or less to go, while the game is still in doubt. Most studies say coaches should do it more.'],
    ['Opening drive', 'points a game', 1, v => v, v => v.toFixed(1), () => true, 'The first plays are usually planned before the game, so this shows the preparation. A touchdown counts as 7.'],
    ['After halftime', 'points a game', 1, v => v, v => signed(v, 1), () => true, 'The score of second halves alone, overtime included. It shows how well a team adjusts.'],
    ['Passing on early downs', 'vs expected', 0, v => v, v => signed(v, 1), () => true, 'How much more often than usual his team passes on first and second down, in percentage points. It is a style, not good or bad.'],
    ['Penalties', 'a game', -1, v => v, v => v.toFixed(1), () => true, 'Flags against his team. Fewer is better.']];
  const cstat = (t, i) => { const [name, unit, dir, worth, show, ok, what] = CS[i], v = C[t].stats[i], all = ABBR.filter(u => C[u].stats && ok(C[u].stats[i])), rank = ok(v) ? 1 + all.filter(u => (dir || 1) * worth(C[u].stats[i]) > (dir || 1) * worth(v) + 1e-9).length : 0, q = rank ? 1 - (rank - 1) / Math.max(1, all.length - 1) : 0;
    return { name, what, v, r: rank, pct: q, g: dir && rank ? grade(q) : 3, style: !dir, text: show(v), unit: unit === '%' ? '' : unit, place: rank ? `${nth(rank)} of ${all.length} coaches${dir ? '' : ', from most passes to fewest'}` : 'Too few games to rank' } };
  const END = { WC: 'Lost in the wild card round', DIV: 'Lost in the divisional round', CON: 'Lost the conference championship', SB: 'Lost the Super Bowl', champion: 'Won the Super Bowl' }, OLD = { OAK: 'Raiders', SD: 'Chargers', STL: 'Rams' };
  const titles = c => c.years.filter(y => y[5] === 'champion').length, coachLast = t => last(C[t]);
  // How two coaches have done against each other, in one sentence.
  const duel = g => { const w = L.duels[g.id], a = C[g.away], b = C[g.home]; if (!w) return `${a.name} and ${b.name} have never faced each other as head coaches.`; const [x, y, d] = w, n = x + y + d, lead = x >= y ? a : b, other = lead === a ? b : a;
    return n === 1 ? d ? `${a.name} and ${b.name} have met once and tied.` : `${lead.name} won his only game against ${other.name}.` : x === y ? `${a.name} and ${b.name} are even at ${rec([x, y, d])} against each other.` : `${lead.name} is ${rec([Math.max(x, y), Math.min(x, y), d])} against ${other.name}.` };
  const face = (t, big) => photo({ id: '', name: C[t].name, pos: 'HC', team: t }, big);
  const seasons = c => plural(new Set(c.years.map(y => y[0])).size, 'season');
  const FAN = 'In our fantasy drafts a coach scores 6 for a win and 3 for a tie, with 2 more for winning by ten or more and 2 more for winning as the underdog.';
  function coach(t) {
    const c = C[t], next = nextOf(t), was = games(t).filter(g => g.final).at(-1), S = c.stats ? CS.map((_, i) => cstat(t, i)) : [], order = [...ABBR].sort((a, b) => share(C[b].rec) - share(C[a].rec)), place = 1 + order.filter(u => share(C[u].rec) > share(c.rec) + 1e-9).length;
    return `<div class="hero" style="${team2({ team: t })}"><div class="w"><div class="pic">${face(t, 1)}</div>
        <div class="name"><p>Head coach</p><h1>${c.name}</h1><p><a href="#team-${t.toLowerCase()}">${full(t)}</a>, since ${c.since}</p></div>
        <div class="call"><h2>${rec(c.rec)} <span>${nth(place)} best record of 32</span></h2><p><b>This season</b></p>${was ? `<p>In ${inWk(was.week)} the ${T[t].name} ${headResult(was, t)}.</p>` : ''}${next ? `<p>Next: ${opp(next, t)}, ${next.day}, ${next.short}. ${duel(next)}</p>` : ''}</div></div>
      ${strip([['Career', `<span class="tight">${rec(c.career)}</span>`], ['Playoffs', c.post[0] + c.post[1] ? c.post.join('-') : 'None yet'], ['Super Bowls won', titles(c)], ['Fantasy points a game', c.fantasy.toFixed(1)]])}</div>
    <div class="w club2"><section><div class="bar"><h2>How he coaches</h2></div>${S.length ? eight(S, true) : '<p class="how">He has not coached a game this season yet.</p>'}<p class="note">This season with the ${T[t].name}, ${over ? 'regular season only' : `through ${L.through}`}. ${FAN}</p></section>
      <section><div class="bar"><h2>Season by season</h2></div><table class="t"><thead><tr><th scope="col" class="l">Season</th><th scope="col" class="l">Team</th><th scope="col">Record</th></tr></thead><tbody>${c.years.map(([y, u, w, l, d, end]) => `<tr><td class="l">${y}</td><td class="l wrap">${OLD[u] || T[u].name}${end && !(y === L.season && !L.games.some(g => g[0] === 22 && g.length > 6)) ? `<small>${END[end]}</small>` : ''}</td><td>${rec([w, l, d])}</td></tr>`).join('')}</tbody></table><p class="note">Head coach for ${seasons(c)}. Regular season records.</p>${S.length ? chat('coach-' + t, coachLast(t), 'Does he take risks?') : ''}</section></div>`;
  }
  const coachCard = t => { const c = C[t], n = titles(c); return `<a class="boss" href="#coach-${t.toLowerCase()}" style="${team2({ team: t })}">${face(t)}<span><small>Head coach since ${c.since}</small><b>${c.name}</b><small>${rec(c.rec)} this season, ${rec(c.career)} in his career${n ? `, ${n} Super Bowl${n > 1 ? 's' : ''} won` : ''}</small></span></a>` };
  const cols = [['name', 'Coach', t => C[t].name.split(' ').slice(1).join(' '), t => `<a class="tl" href="#coach-${t.toLowerCase()}">${badge(t)}<span><b>${C[t].name}</b><small>${T[t].name}</small></span></a>`, 'l stick'], ['c0', 'This season', t => share(C[t].rec), t => `<b>${rec(C[t].rec)}</b>`], ['c1', 'Career', t => share(C[t].career), t => rec(C[t].career)], ['c2', 'Playoff wins', t => C[t].post[0], t => C[t].post[0]], ['c3', 'Super Bowls', t => titles(C[t]), t => titles(C[t])],
    ...CS.map((s, i) => ['d' + i, s[0], t => { if (!C[t].stats) return -1e9; const x = cstat(t, i); return x.r ? (s[2] || 1) * s[3](x.v) : -1e9 }, t => { if (!C[t].stats) return '–'; const x = cstat(t, i); return x.r ? chip(x.g, x.text, x.place) : `<span title="${x.place}">${x.text}</span>` }]), ['c4', 'Fantasy points', t => C[t].fantasy, t => C[t].fantasy.toFixed(1)]];
  const coachTable = () => `<p class="how">Colors show league rank.</p>${grid('coaches', ABBR, cols)}<p class="note">${FAN} Records come from the nflverse schedule, from 1999 on.</p>`;

  /* ---------- For the analyst ---------- */
  const coachFacts = t => { const c = C[t]; return `Head coach ${c.name} (since ${c.since}): ${rec(c.rec)} this season, career ${rec(c.career)}, playoffs ${c.post.join('-')}, Super Bowls won ${titles(c)}${c.stats ? `; ${CS.map((s, i) => { const x = cstat(t, i); return `${s[0]} ${x.text}${x.unit ? ' ' + x.unit : ''} (${x.place})` }).join('; ')}` : ''}.` };
  const facts = p => { const S = stats(p), d = more[p.team]?.[p.id]; return `${p.name} (${SPOT[p.spot] || p.spot}, ${full(p.team)}${state(p) ? `, ${state(p)}` : ''}): ${d ? `${d.games || 0} games; ${S.map(s => `${s.name} ${s.text}${s.r ? ` (${s.place})` : ''}`).join('; ') || 'no stats this season'}` : 'numbers not loaded'}.` };
  const flat = t => t.toLowerCase().replace(/[’‘]/g, "'").replace(/[.]/g, '');
  // Players named in full in a question, with their numbers loaded, and teams whose coach is named.
  const named = async text => { const t = flat(text), l = ready ? Object.values(by).filter(p => !PLAYERS[p.id] && t.includes(flat(p.name))).slice(0, 4) : []; await Promise.allSettled(l.map(p => load(p.team))); return l };
  const coachIn = text => { const t = flat(text); return ABBR.filter(k => t.includes(flat(C[k].name)) || t.includes('coach ' + flat(coachLast(k)))) };
  return { has: id => !!by[id], get: id => by[id], ready: () => ready, person, roster, stats, load, link, idOf, find, coach, coachCard, coachTable, cstat, coachStats: CS.length, coachName: t => C[t].name, coachLast, coachFace: face, coachFacts, duel, facts, named, coachIn, SPOT };
};
