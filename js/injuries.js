/* The injury report: its own page, and the parts of it on team, game and player pages. Data comes from js/injurylist.js, made every morning. */
const injuriesOf = t => INJURIES.teams[t] || { week: 0, done: 0, rows: [], lists: [] };
const makeInjuries = kit => {
  const { esc, badge, T, ABBR, ALLG, full, conf, PLAYERS, wkName, inWk, waiting, week, crumbs } = kit;
  const PRACTICE = ['Missed practice', 'Limited in practice', 'Full practice'], TONE = { Out: 5, Doubtful: 4, Questionable: 3 };
  const NOW = INJURIES.week, tidy = n => esc(n.replace(/'/g, '’')), byline = 'Data: nflverse (CC BY 4.0).';
  const man = ([name, pos, id], sub = pos) => `<td class="l wrap"><a href="#player-${id}">${tidy(name)}</a><small>${sub}</small></td>`;
  const mark = s => s ? `<span class="g g${TONE[s]} inj">${s}</span>` : '<span class="nil">Not set</span>';
  // Before the game the practice says how he is doing. After it, whether he played says it all.
  const how = r => r.length > 6 ? r[6] ? 'Played' : 'Did not play' : PRACTICE[r[4]] || '';
  const row = (r, sub) => `<tr>${man(r, sub)}<td class="l wrap">${esc(r[3] || 'Not given')}<small>${how(r)}</small></td><td>${mark(r[5])}</td></tr>`;
  const table = (rows, sub = () => undefined) => `<table class="t hurt"><thead><tr><th scope="col" class="l">Player</th><th scope="col" class="l">Injury</th><th scope="col">Game status</th></tr></thead><tbody>${rows.map(r => row(r, sub(r))).join('')}</tbody></table>`;
  const stamp = x => x.week ? `${wkName(x.week)}${x.done ? ', final' : ''}` : '';
  const none = (t, x) => `<p class="how">${x.done ? `No ${T[t].name} player still on the roster had a game status in ${inWk(x.week)}.` : x.week ? 'Nobody is listed.' : 'No report yet.'}</p>`;
  const report = t => { const x = injuriesOf(t); return x.rows.length ? table(x.rows) : none(t, x) };
  const lists = t => { const l = injuriesOf(t).lists; return l.length ? `<table class="t hurt"><thead><tr><th scope="col" class="l">Player</th><th scope="col" class="l">List</th><th scope="col">Since</th></tr></thead><tbody>${l.map(r => `<tr>${man(r)}<td class="l wrap">${r[3]}${r[5] ? `<small>${esc(r[5])}</small>` : ''}</td><td>${r[4] < 2 ? 'All season' : `Week ${r[4]}`}</td></tr>`).join('')}</tbody></table>` : '<p class="how">Nobody is on a reserve list.</p>' };
  const head = (t, tag, id) => `<h3 class="hteam">${badge(t)}<a href="#injuries-${t.toLowerCase()}"${id ? ` id="${id}"` : ''}>${T[t].name}</a><small>${tag}</small></h3>`;
  const block = t => `<section>${head(t, stamp(injuriesOf(t)))}${report(t)}</section>`;
  const inNow = t => injuriesOf(t).week === NOW, games = ALLG.filter(g => g.week === week), playing = new Set(games.flatMap(g => [g.away, g.home]));
  const strip = on => `<div class="jump" role="group" aria-label="Choose a team"><a href="#injuries" ${on ? '' : 'aria-current="true"'}>All</a>${[...ABBR].sort((a, b) => a < b ? -1 : 1).map(t => `<a href="#injuries-${t.toLowerCase()}" aria-label="${full(t)}" ${t === on ? 'aria-current="true"' : ''}>${badge(t)}</a>`).join('')}</div>`;
  const views = on => `<div class="tabs" role="group" aria-label="View">${[['injuries', 'Injury report'], ['injuries-reserve', 'Injured reserve']].map(([h, t]) => `<a href="#${h}" ${h === on ? 'aria-current="true"' : ''}><span>${t}</span></a>`).join('')}</div>`;
  const NOTE = `<p class="note">Out: will not play. Doubtful: unlikely to play. Questionable: may or may not play. Teams set the game status after the last practice of the week, and players can still be ruled out on game day. ${byline} Who played comes from Pro Football Reference snap counts via nflverse.</p>`;
  // The passers, runners and catchers fans look for first, best scorers on top.
  const big = () => { const l = ABBR.filter(t => playing.has(t)).flatMap(t => injuriesOf(t).rows.filter(r => PLAYERS[r[2]] && (r[5] || r[4] < 1)).map(r => [r, t])); return l.sort((a, b) => PLAYERS[b[0][2]].ppg - PLAYERS[a[0][2]].ppg).slice(0, 10) };
  const lead = () => { const n = [...playing].filter(inNow).length, old = [...playing].filter(t => !inNow(t) && injuriesOf(t).done).length;
    return !n ? `${wkName(NOW)} reports are not in yet. Until then: the last game statuses and who played.` : old ? `${wkName(NOW)} reports are in for ${n} of ${playing.size} teams. The others show their last one.` : `${wkName(NOW)}, all ${playing.size} teams.` };
  function page(arg = '') {
    const t = arg.toUpperCase();
    if (T[t]) { const g = ALLG.find(g => !g.final && !waiting(g) && [g.away, g.home].includes(t)), x = injuriesOf(t);
      return crumbs(`${T[t].name} injuries`, g ? `Next: ${g.home === t ? 'vs' : g.week === 22 ? 'vs' : 'at'} ${T[g.home === t ? g.away : g.home].name}, ${g.day}, ${g.short}, ${g.time} ET` : 'No game ahead.') + `<div class="w allw">${strip(t)}<div class="divs hurts"><section><h2>Injury report${x.week ? `, ${wkName(x.week)}` : ''}</h2>${report(t)}</section><section><h2>Reserve lists</h2>${lists(t)}</section></div>${NOTE}<a class="btn" href="#team-${t.toLowerCase()}">${T[t].name} page</a></div>` }
    if (arg === 'reserve') return crumbs('Injuries', 'Players on injured reserve and similar lists.') + `<div class="w allw">${views('injuries-reserve')}${strip()}<div class="divs hurts">${[...ABBR].sort((a, b) => T[a].name < T[b].name ? -1 : 1).map(t => `<section>${head(t, `${injuriesOf(t).lists.length} players`)}${lists(t)}</section>`).join('')}</div><p class="note">Under each list: the injury last reported around the time he went on it, where there was one. ${byline}</p></div>`;
    const top = big(), off = ABBR.filter(t => !playing.has(t));
    return crumbs('Injuries', lead()) + `<div class="w allw">${views('injuries')}${strip()}
      ${top.length ? `<h2>Notable players</h2><div class="divs hurts">${[top.slice(0, 5), top.slice(5)].filter(l => l.length).map(l => table(l.map(x => x[0]), r => { const t = top.find(x => x[0] === r)[1]; return `${r[1]}, ${T[t].name}` })).join('')}</div>` : ''}
      ${games.map(g => `<h2 class="hgame"><a href="#game-${g.id}">${T[g.away].name} ${g.week === 22 ? 'vs' : 'at'} ${T[g.home].name}</a><small>${g.final || `${g.day}, ${g.short}, ${g.time} ET`}</small></h2><div class="divs hurts">${block(g.away)}${block(g.home)}</div>`).join('')}
      ${off.length && week < 19 ? `<h2 class="hgame">No game this week</h2><div class="divs hurts">${off.map(block).join('')}</div>` : ''}${NOTE}</div>`;
  }
  // On a team's own page: who may miss the next game, with a way to the full report and to that game.
  const team = t => { const x = injuriesOf(t), n = x.lists.length, g = ALLG.find(g => !g.final && !waiting(g) && [g.away, g.home].includes(t)), some = x.rows.slice(0, 6), more = x.rows.length - some.length;
    return `<div class="bar"><h2>Injury report</h2></div><p class="how">${x.week ? `${wkName(x.week)}${x.week < NOW && g ? `. The ${wkName(NOW)} report is not in yet` : ''}.` : ''}${g ? ` Next game: <a href="#game-${g.id}">${g.home === t || g.week === 22 ? 'vs' : 'at'} ${T[g.home === t ? g.away : g.home].name}, ${g.day}, ${g.short}</a>.` : ''}</p>${some.length ? table(some) : none(t, x)}<p class="how tohurt"><a class="btn" href="#injuries-${t.toLowerCase()}">${more > 0 ? `See ${more} more and injured reserve` : n ? `See ${n} on injured reserve and other lists` : 'Full injury page'}</a></p>` };
  // On the preview of a game.
  const preview = g => g.week === week && !g.final ? `<div class="w allw"><h2>Injuries</h2><div class="divs hurts">${block(g.away)}${block(g.home)}</div>${NOTE}</div>` : '';
  // One line under a player's name.
  const line = (id, t) => { const x = injuriesOf(t), r = x.rows.find(r => r[2] === id), l = x.lists.find(r => r[2] === id);
    return l ? `${l[3]} ${l[4] < 2 ? 'all season' : `since Week ${l[4]}`}${l[5] ? `: ${esc(l[5].toLowerCase())}` : ''}.` : r ? `${wkName(x.week)} injury report: ${esc((r[3] || 'injury not given').toLowerCase())}${r[5] ? `, ${r[5].toLowerCase()}` : ''}. ${how(r)}.` : '' };
  const facts = t => { const x = injuriesOf(t), l = x.rows.filter(r => r[5] || !x.done); return x.week ? ` Injury report for ${wkName(x.week).toLowerCase()}${x.week < NOW ? ` (the ${wkName(NOW).toLowerCase()} report is not in yet)` : ''}: ${l.map(r => `${r[0]} ${r[1]}, ${r[3]}${r[5] ? `, ${r[5].toLowerCase()}` : ', no game status set'}, ${how(r).toLowerCase()}`).join('; ') || 'nobody listed'}. Injured reserve and other lists: ${x.lists.map(r => r[0]).join(', ') || 'nobody'}.` : '' };
  return { page, team, preview, line, facts };
};
