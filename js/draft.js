/* The draft room. Three parts: the rules (the same as in supabase/migrations/0002_draft.sql), a draft kept on this device
   for practice, and the page. The page only talks to `cloud`, so it works the same for a real league and for practice. */
const Draft = (() => {
  const SCORES = ['ppr', 'half', 'standard'], NEED = { QB: 1, RB: 2, WR: 2, TE: 1 }, COACH = { ...NEED, HC: 1 }, CAP = { QB: 3, RB: 8, WR: 8, TE: 3, HC: 1 };
  // Thirteen players, and a head coach in drafts of 14 rounds. Drafts that began before there were coaches have 13.
  const need = rounds => rounds > 13 ? COACH : NEED;
  // The order turns around each round.
  const turn = (n, size) => { const i = (n - 1) % size; return Math.floor((n - 1) / size) % 2 ? size - 1 - i : i };
  const count = list => { const c = { QB: 0, RB: 0, WR: 0, TE: 0, HC: 0 }; for (const p of list) c[p.pos]++; return c };
  // Starters a team still has to find, with the flex.
  const missing = (c, rounds) => Object.keys(need(rounds)).reduce((t, k) => t + Math.max(0, need(rounds)[k] - c[k]), 0) + (c.RB > 2 || c.WR > 2 || c.TE > 1 ? 0 : 1);
  // `calm` also waits with a second QB or TE, never takes a third and leaves the coach for the last rounds, for picks made on someone's behalf.
  const spots = (list, rounds, calm) => { const c = count(list), n = list.length;
    return Object.keys(need(rounds)).filter(k => c[k] < CAP[k] && missing({ ...c, [k]: c[k] + 1 }, rounds) <= rounds - 1 - n && !(calm && k === 'HC' && n < 10) && !(calm && (k === 'QB' || k === 'TE') && c[k] >= (n < 9 ? 1 : 2))) };
  // Everyone who can be drafted, best first for the league's scoring. `val` is points a game above a freely available player.
  const made = {};
  const pool = (scoring, rounds) => made[scoring + rounds] ??= (() => { const k = SCORES.indexOf(scoring);
    const all = POOL.filter(p => rounds > 13 || p[2] !== 'HC').map(([id, name, pos, team, games, pts, rec, ...val]) => ({ id, name, pos, team, games, rec, pts: pts - k * rec / 2, val: val[k] })).sort((a, b) => b.val - a.val || (a.id < b.id ? -1 : 1));
    all.forEach((p, i) => p.rank = i + 1); return { all, by: Object.fromEntries(all.map(p => [p.id, p])) } })();
  const rosters = (picks, size, by) => { const r = Array.from({ length: size }, () => []); picks.forEach(([n, id, auto]) => r[turn(n, size)].push({ ...by[id], n, auto })); return r };

  // A draft on this device: you against the computer. The league object is stored by deviceCloud.
  const THINK = 1100;
  const local = {
    start: l => { if (l.teams.length < l.size) throw Error('The draft can start when every spot is taken.');
      const t = [...l.teams]; for (let i = t.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [t[i], t[j]] = [t[j], t[i]] }
      l.room ??= { teams: t, picks: [], at: Date.now() + 3000, seen: Date.now(), auto: false, list: [], skip: false, done: false, rounds: 14 } },
    run: (l, me) => { const r = l.room, now = Date.now(), rounds = r.rounds || 13, P = pool(l.scoring, rounds), left = P.all.filter(p => !r.picks.some(k => k[1] === p.id));
      // Nothing happens while the page is closed.
      if (now - r.seen > 5000) r.at += now - r.seen; r.seen = now;
      while (!r.done) {
        const n = r.picks.length + 1, i = turn(n, l.size), mine = r.teams[i].user === me, late = mine && now >= r.at + l.clock * 1000;
        if (mine ? !late && !r.auto : !r.skip && now < r.at + THINK) break;
        const ok = spots(rosters(r.picks, l.size, P.by)[i], rounds, true), can = left.filter(p => ok.includes(p.pos));
        // The computer mostly takes the best player left, but not always, as people do.
        const p = mine ? r.list.map(id => can.find(p => p.id === id)).find(Boolean) || can[0] : can[Math.min(can.length - 1, Math.floor(-Math.log(1 - Math.random()) * 1.6))];
        left.splice(left.indexOf(p), 1); r.picks.push([n, p.id, true]);
        if (late) r.auto = true;
        r.at = mine || r.skip ? now : r.at + THINK; r.done = n === l.size * rounds;
      }
      if (r.done || r.teams[turn(r.picks.length + 1, l.size)].user === me) r.skip = false },
    state: (l, me, since) => { const r = l.room; if (r) local.run(l, me);
      return { started: !!r, rounds: r ? r.rounds || 13 : 14, done: !!r?.done, host: l.owner === me, left: r ? (r.at - Date.now()) / 1000 + l.clock : 0, teams: (r?.teams || l.teams).map(t => ({ name: t.name, by: t.by, mine: t.user === me, auto: t.user === me && !!r?.auto })), picks: r ? r.picks.slice(since) : [], shortlist: r?.list || [] } },
    pick: (l, me, id) => { local.run(l, me); const r = l.room, n = r.picks.length + 1, rounds = r.rounds || 13, P = pool(l.scoring, rounds), i = turn(n, l.size); if (r.done || r.teams[i].user !== me) return;
      if (r.picks.some(k => k[1] === id)) throw Error(`${P.by[id].name} is already taken.`);
      if (!spots(rosters(r.picks, l.size, P.by)[i], rounds).includes(P.by[id].pos)) throw Error('You need that spot for another position.');
      r.picks.push([n, id, false]); r.at = Date.now(); r.done = n === l.size * rounds },
    plan: (l, me, { auto, shortlist }) => { const r = l.room; if (auto != null) r.auto = auto; if (shortlist) r.list = shortlist; if (r.auto) local.run(l, me) },
    skip: l => { l.room.skip = true },
  };
  return { turn, count, missing, spots, pool, rosters, local, need };
})();

function makeDraft(kit) {
  const { $, esc, photo, team2, nth, chip, last, GROUP, PLAYERS, crest, crumbs, draw, calm } = kit, { turn } = Draft;
  const TITLE = document.title, SLOT = { QB: 'QB', RB: 'RB', WR: 'WR', TE: 'TE', FLEX: 'Flex', HC: 'Coach' };
  let ROUNDS = 13, NEED = Draft.need(13), cloud, league, s, P, rs, gone, me, ends = 0, timer, clock, key = 0, pos = '', find = '', tab = 'players', who = null, opened = '', asked = '', more = 40, wrong = '', offline = false, practice = false;
  const size = () => s.teams.length, number = () => s.picks.length + 1, now = () => turn(number(), size()), myTurn = () => !s.done && now() === me;
  const until = () => { for (let n = number(); n <= size() * ROUNDS; n++) if (turn(n, size()) === me) return n - number(); return -1 };
  const f1 = v => v.toFixed(1), one = { QB: 'quarterback', RB: 'running back', WR: 'receiver', TE: 'tight end', HC: 'coach' }, tag = p => p.pos === 'HC' ? 'Coach' : p.pos;

  /* Best starters in the lineup order, then the bench. */
  function slots(list) {
    const left = [...list].sort((a, b) => b.pts - a.pts), out = [], take = (slot, ok) => { const i = left.findIndex(ok); out.push([slot, i < 0 ? null : left.splice(i, 1)[0]]) };
    for (const k in NEED) if (k !== 'HC') for (let i = 0; i < NEED[k]; i++) take(k, p => p.pos === k);
    take('FLEX', p => !['QB', 'HC'].includes(p.pos)); if (NEED.HC) take('HC', p => p.pos === 'HC'); const start = out.length;
    for (const p of left.sort((a, b) => a.n - b.n)) out.push(['', p]); while (out.length < ROUNDS) out.push(['', null]);
    return { start: out.slice(0, start), bench: out.slice(start) };
  }
  const total = list => slots(list).start.reduce((t, [, p]) => t + (p?.pts || 0), 0);

  /* What the analyst would do: value now, what waiting would cost, and what the team lacks. */
  function advice() {
    const mine = rs[me], c = Draft.count(mine), ok = Draft.spots(mine, ROUNDS).filter(k => k !== 'HC' || mine.length > 9 || Draft.missing(c, ROUNDS) >= ROUNDS - mine.length), free = P.all.filter(p => !gone.has(p.id)), wait = until();
    // Players likely to go before the pick after this one.
    let next = -1; for (let n = number() + wait + 1; n <= size() * ROUNDS; n++) if (turn(n, size()) === me) { next = n; break }
    const then = next < 0 ? [] : free.slice(next - number());
    const rated = free.filter(p => ok.includes(p.pos)).filter((p, i, l) => i < 60 || p.pos === 'HC' && l.find(q => q.pos === 'HC') === p).map(p => { const later = then.find(q => q.pos === p.pos), full = c[p.pos] >= NEED[p.pos];
      const spare = !full ? 1 : p.pos === 'QB' || p.pos === 'TE' ? .25 : c.RB + c.WR < 5 ? .9 : .7;
      return { p, later, score: spare * (p.val + 4) + (full ? .2 : .5) * Math.max(0, p.val - (later?.val ?? p.val)) } }).sort((a, b) => b.score - a.score);
    return rated.slice(0, 3).map(({ p, later }) => { const lost = later ? p.pts - later.pts : 0, why = [];
      if (!c[p.pos]) why.push(`You have no ${one[p.pos]} yet.`); else if (c[p.pos] < NEED[p.pos]) why.push(`You still need another ${one[p.pos]} to start.`);
      if (later && lost >= .5) why.push(`Wait for your next pick and the best ${one[p.pos]} left will probably score ${f1(lost)} fewer points a game.`); else if (later) why.push(`Others like him should still be there at your next pick.`);
      const best = PLAYERS[p.id] && [...PLAYERS[p.id].stats].sort((a, b) => b.pct - a.pct).find(x => !x.d.pool && x.g < 3);
      if (best) why.push(`${best.d.name}: ${best.text}, ${nth(best.rank)} of ${best.n} ${GROUP[p.pos]}.`);
      return { p, why } });
  }

  const draftBtn = (p, quiet) => !myTurn() || s.teams[me].auto ? '' : !Draft.spots(rs[me], ROUNDS).includes(p.pos) ? '<small class="no">No spot left for one</small>'
    : `<button class="btn ${quiet && asked !== p.id ? '' : 'dark'}" data-do="drpick" data-b="${p.id}" aria-label="${asked === p.id ? 'Confirm' : 'Draft'} ${esc(p.name)}">${asked === p.id ? 'Confirm' : 'Draft'}</button>`;
  const star = p => { const on = s.shortlist.includes(p.id); return `<button class="star" data-do="drstar" data-b="${p.id}" aria-pressed="${on}" aria-label="Shortlist ${esc(p.name)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.500l2.600 5.600 6.100.7-4.500 4.200 1.200 6L12 17l-5.400 3 1.200-6-4.500-4.200 6.100-.7z"/></svg></button>` };
  const boss = p => { const c = LEAGUE.coaches[p.team]; return `<p>${c.rec[0]} wins and ${c.rec[1]} losses this season. ${c.career[0]} wins in his career.</p><p class="cap">A coach scores 6 for a win and 3 for a tie, with 2 more for winning by ten or more and 2 more for winning as the underdog.</p>` };
  const facts = p => { if (p.pos === 'HC') return boss(p); const q = PLAYERS[p.id]; return q ? `<dl>${q.stats.map(x => `<div><dt>${x.d.name}</dt><dd><b>${x.text}</b>${chip(x.g, nth(x.rank))}</dd><dd>${x.d.means[x.tier]}</dd></div>`).join('')}</dl><p class="cap">Each rank is among ${q.stats[0].n} ${GROUP[p.pos]}, or 32 teams for team points.</p>`
    : `<p class="cap">${f1(p.rec)} catches a game over ${p.games} ${p.games === 1 ? 'game' : 'games'}. He played too little for a full breakdown.</p>` };
  const row = p => `<li class="${opened === p.id ? 'open' : ''}"><b class="n">${p.rank}</b>${photo(p)}<div class="id"><button data-do="dropen" data-b="${p.id}" aria-expanded="${opened === p.id}">${esc(p.name)}</button><small>${tag(p)}, ${p.team}, ${p.games} ${p.games === 1 ? 'game' : 'games'}</small></div><div class="pts"><b>${f1(p.pts)}</b><small>a game</small></div>${star(p)}<div class="go3">${draftBtn(p, 1)}</div>${opened === p.id ? `<div class="more3">${facts(p)}</div>` : ''}</li>`;
  const line = ([k, p]) => `<li><b>${SLOT[k] || (p ? tag(p) : '')}</b>${p ? `${photo(p)}<span>${esc(p.name)}<small>${tag(p)}, ${p.team}, pick ${p.n}</small></span><em>${f1(p.pts)}</em>` : '<span class="empty">Empty</span>'}</li>`;
  const roster = i => { const { start, bench } = slots(rs[i]); return `<ol class="ros">${start.map(line).join('')}</ol><h3>Bench</h3><ol class="ros">${bench.map(line).join('')}</ol>` };
  const choose = () => `<label class="vh" for="rwho">Whose team</label><select id="rwho">${s.teams.map((t, i) => `<option value="${i}" ${i === (who ?? me) ? 'selected' : ''}>${esc(t.name)}${i === me ? ' (you)' : ''}</option>`).join('')}</select>`;
  const board = () => `<div class="scroll"><table class="board"><thead><tr><th scope="col"><span class="vh">Round</span></th>${s.teams.map((t, i) => `<th scope="col" class="${i === me ? 'me' : ''}">${esc(t.name)}</th>`).join('')}</tr></thead><tbody>${Array.from({ length: ROUNDS }, (_, r) => `<tr><th scope="row">${r + 1}</th>${s.teams.map((_, i) => { const p = rs[i][r], n = r * size() + (r % 2 ? size() - i : i + 1);
    return p ? `<td class="p${p.pos}"><b>${esc(last(p))}</b><small>${tag(p)}, ${p.team}</small></td>` : `<td class="${!s.done && n === number() ? 'on' : ''}"><small>${!s.done && n === number() ? 'Picking' : n}</small></td>` }).join('')}</tr>`).join('')}</tbody></table></div>`;

  const part = {
    rbar: () => { const t = s.teams[now()], w = until(), mine = myTurn(), auto = s.teams[me].auto;
      return `<div class="w ${mine ? 'mine' : ''}"><div><p>Round ${Math.ceil(number() / size())} of ${ROUNDS}, pick ${number()} of ${size() * ROUNDS}</p><h1>${mine ? 'You’re up' : `${esc(t.name)} ${/s$/i.test(t.name) ? 'are' : 'is'} up`}</h1><p>${offline ? 'Connection lost. Trying again.' : auto ? 'Your picks are made for you.' : mine ? 'Pick before the time runs out.' : w < 0 ? 'Your team is complete.' : w === 1 ? 'You pick next.' : `You pick in ${w} turns.`}</p></div><b id="rclock" role="timer"></b>${auto ? '<button class="btn dark" data-do="drauto" data-b="">I’m back</button>' : practice && !mine ? '<button class="btn" data-do="drskip">Skip ahead</button>' : ''}</div>` },
    rturns: () => { const l = s.picks.at(-1), p = l && P.by[l[1]];
      return `${p ? `<div class="took" style="${team2(p)}">${photo(p)}<span><small>Pick ${l[0]}, ${esc(s.teams[turn(l[0], size())].name)}</small><b>${esc(p.name)}</b></span></div>` : ''}<ol>${Array.from({ length: Math.min(14, size() * ROUNDS - number() + 1) }, (_, k) => { const n = number() + k, i = turn(n, size()); return `<li class="${i === me ? 'me' : ''}">${crest(s.teams[i], i)}<small>${k ? n : 'Now'}</small><span>${i === me ? 'You' : esc(s.teams[i].name)}</span></li>` }).join('')}</ol>` },
    rbest: () => { if (s.teams[me].auto || until() < 0) return ''; const [a, ...rest] = advice(); if (!a) return '';
      return `<section class="best" style="${team2(a.p)}" aria-label="The analyst’s choice">${photo(a.p, 1)}<div><p>${myTurn() ? 'The analyst would take' : 'If you were picking now'}</p><h2>${esc(a.p.name)}</h2><p>${tag(a.p)}, ${a.p.team}, <b>${f1(a.p.pts)}</b> points a game</p><p class="why">${a.why.join(' ')}</p>${draftBtn(a.p)}</div></section>${rest.length ? `<p class="or">Or ${rest.map(({ p }) => `<button data-do="dropen" data-b="${p.id}" data-c="1">${esc(p.name)}<small>${tag(p)}, ${f1(p.pts)} a game</small></button>`).join('')}</p>` : ''}` },
    rlist: () => { const t = find.trim().toLowerCase().replace(/[.’']/g, ''), l = P.all.filter(p => !gone.has(p.id) && (!pos || (pos === 'star' ? s.shortlist.includes(p.id) : p.pos === pos)) && (!t || `${p.name} ${p.team}`.toLowerCase().replace(/[.’']/g, '').includes(t)));
      if (pos === 'star') l.sort((a, b) => s.shortlist.indexOf(a.id) - s.shortlist.indexOf(b.id));
      return `${wrong ? `<p class="oops" role="alert">${esc(wrong)}</p>` : ''}<ol>${l.slice(0, more).map(row).join('')}</ol>${l.length ? '' : `<p class="none">${pos === 'star' ? 'Tap the star beside a player to keep him here. If your time runs out, your starred players are taken first, from the top.' : 'No available player matches.'}</p>`}${l.length > more ? '<button class="btn full" data-do="drmore">Show more players</button>' : ''}` },
    rteam: () => { const auto = s.teams[me].auto; return `<div class="rhd">${choose()}</div>${roster(who ?? me)}<p class="row"><button class="btn" data-do="drauto" data-b="${auto ? '' : 1}">${auto ? 'Stop picking for me' : 'Pick for me'}</button></p><p class="cap">${auto ? 'Your starred players go first, then the best player left who fits.' : 'Need to leave? Your starred players go first, then the best player left who fits.'}</p>` },
    rboard: board,
  };
  const TABS = [['players', 'Players'], ['team', 'My team'], ['board', 'All picks']];
  const tabs = () => TABS.map(([k, t]) => `<button data-do="drtab" data-b="${k}" aria-pressed="${tab === k}">${t}</button>`).join('');
  const filters = () => [['', 'All'], ['QB', 'QB'], ['RB', 'RB'], ['WR', 'WR'], ['TE', 'TE'], ...(NEED.HC ? [['HC', 'Coach']] : []), ['star', 'Starred']].map(([k, t]) => `<button data-do="drpos" data-b="${k}" aria-pressed="${pos === k}">${t}</button>`).join('');
  const home = () => practice ? '#practice' : `#league-${league.code}`;

  const lobby = () => crumbs(esc(league.name), 'The draft room opens for everyone here at the same moment.') + `<div class="w narrow lobby">${!s.host ? `<p class="how">Waiting for ${esc(league.teams.find(t => t.user === league.owner)?.by || 'the host')} to start the draft. Keep this page open and it begins by itself.</p>`
      : size() < league.size ? `<p class="how">You can start when every spot is taken. ${league.size - size()} still open.</p>` : '<p class="how">Everyone is in. The order is drawn when you start, and the first pick gets 15 extra seconds.</p>'}
    <ol class="spots">${s.teams.map((t, i) => `<li>${crest(t, i)}<span><b>${esc(t.name)}</b><small>${esc(t.by)}${t.mine ? ' (you)' : ''}</small></span></li>`).join('')}</ol><p class="oops" role="alert">${esc(wrong)}</p>
    <p class="row">${s.host && size() === league.size ? '<button class="btn dark" data-do="drstart">Start the draft</button>' : ''}<a class="btn" href="${home()}">Back to the league</a></p></div>`;

  function results() {
    const order = s.teams.map((t, i) => ({ t, i, v: total(rs[i]) })).sort((a, b) => b.v - a.v), place = order.findIndex(o => o.i === me) + 1, top = slots(rs[me]).start.map(x => x[1]).filter(Boolean).sort((a, b) => b.val - a.val).slice(0, 3);
    const steal = rs.flatMap((r, i) => r.map(p => ({ p, i, d: p.n - p.rank }))).filter(x => x.p.val > 0).sort((a, b) => b.d - a.d)[0];
    return crumbs(place === 1 ? 'You won the draft' : `${nth(place)} of ${size()}`, `Your starters averaged ${f1(order[place - 1].v)} points a game together this season. ${place === 1 ? `Next best: ${f1(order[1].v)}.` : `The best team, ${esc(order[0].t.name)}: ${f1(order[0].v)}.`}`)
      + `<div class="podium">${top.map((p, i) => `<div class="pod" style="${team2(p)}">${photo(p, 1)}<span class="who2"><b>${esc(last(p))}</b>${tag(p)}, ${p.team}, pick ${p.n}</span><span class="pts"><b>${f1(p.pts)}</b>a game</span></div>`).join('')}</div>
      <div class="w side"><div><div class="bar"><h2>How the teams compare</h2></div><table class="t"><thead><tr><th scope="col" class="no"></th><th scope="col" class="l">Team</th><th scope="col">Starters</th></tr></thead><tbody>${order.map((o, k) => `<tr class="${o.i === me ? 'me' : ''}"><td class="no">${k + 1}</td><td class="l">${esc(o.t.name)}${o.i === me ? ' (you)' : ''}</td><td>${f1(o.v)}</td></tr>`).join('')}</tbody></table>
        ${steal && steal.d > 5 ? `<p class="note">Best value: ${esc(s.teams[steal.i].name)} got ${esc(steal.p.name)} at pick ${steal.p.n}. He ranks ${nth(steal.p.rank)} on our list.</p>` : ''}<p class="row">${practice ? '<a class="btn dark" href="#practice">Draft again</a><a class="btn" href="#leagues">Leagues</a>' : `<a class="btn dark" href="${home()}">Back to the league</a>`}</p></div>
        <aside id="rteam"><div class="rhd">${choose()}</div>${roster(who ?? me)}</aside></div><div class="w"><div class="bar"><h2>All picks</h2></div>${board()}</div>`;
  }

  const live = () => s.started && !s.done;
  function view() {
    if (!s) return crumbs('Draft', wrong ? esc(wrong) : 'Loading');
    if (!s.started) return lobby(); if (s.done) return `<div class="after">${results()}</div>`;
    return `<div class="room" data-tab="${tab}"><header id="rbar">${part.rbar()}</header><p class="vh" role="status" id="rsay"></p><div id="rturns">${part.rturns()}</div><div class="rtabs w" role="group" aria-label="Show">${tabs()}</div>
      <div class="w rgrid"><div class="rmain"><div id="rbest">${part.rbest()}</div><div class="rfind"><label class="vh" for="rfind">Find a player</label><input id="rfind" type="search" placeholder="Find a player" autocomplete="off" value="${esc(find)}"><div id="rpos" role="group" aria-label="Position">${filters()}</div></div><div id="rlist">${part.rlist()}</div><p class="note">Points a game are from ${kit.SEASON}. The order compares each player with one you could pick up for free at his position.${NEED.HC ? ' Coaches are compared the same way.' : ''}</p></div>
      <aside id="rteam">${part.rteam()}</aside><div id="rboard">${part.rboard()}</div></div><p class="w rout"><a href="${home()}">Leave the room</a>. ${practice ? 'The draft waits for you.' : 'The draft goes on, and you can come back at any time.'}</p></div>`;
  }
  // Redraw only the parts named, and keep the keyboard where it was.
  function paint(...names) {
    if (!$('.room')) return;
    for (const n of names) { const el = $('#' + n), a = document.activeElement, k = el.contains(a) && a.dataset?.do && `[data-do="${a.dataset.do}"][data-b="${a.dataset.b || ''}"]`, x = n === 'rboard' && $('.scroll', el)?.scrollLeft;
      el.innerHTML = part[n](); if (k) $(k, el)?.focus({ preventScroll: true }); if (x) $('.scroll', el).scrollLeft = x }
    if (names.includes('rbar')) tick();
  }
  const all = () => paint('rbar', 'rturns', 'rbest', 'rlist', 'rteam', 'rboard');
  function tick() {
    const el = $('#rclock'); if (!el) return; const t = Math.max(0, Math.ceil((ends - Date.now()) / 1000));
    el.textContent = t >= 3600 ? `${Math.floor(t / 3600)}h ${String(Math.floor(t % 3600 / 60)).padStart(2, '0')}m` : `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; el.classList.toggle('late', t <= 10);
  }

  async function load() {
    const my = key, had = s, since = s?.picks.length || 0;
    let n; try { n = await cloud.draftState(league.code, since); if (my !== key) return; offline = false } catch (e) { if (my !== key) return; if (!had) { wrong = e.message; draw() } else if (!offline) { offline = true; paint('rbar') } return }
    // Two answers can cross, so add only the picks that are new.
    const picks = [...(s?.picks || [])]; for (const k of n.picks) if (k[0] === picks.length + 1) picks.push(k);
    const was = s && JSON.stringify([s.started, s.done, s.picks.length, s.teams, s.shortlist]); s = { ...n, picks }; ends = Date.now() + n.left * 1000; me = s.teams.findIndex(t => t.mine); ROUNDS = s.rounds || 13; NEED = Draft.need(ROUNDS); P = Draft.pool(league.scoring, ROUNDS);
    if (was === JSON.stringify([s.started, s.done, picks.length, s.teams, s.shortlist])) return tick();
    gone = new Set(picks.map(k => k[1])); rs = Draft.rosters(picks, size(), P.by); if (gone.has(asked) || !live() || !myTurn()) asked = ''; if (picks.length !== since) wrong = '';
    const mine = live() && myTurn() && !s.teams[me].auto; document.title = mine ? 'Your pick! ' + TITLE : TITLE;
    if (!had || had.started !== s.started || had.done !== s.done || !live()) { draw(); if (had) scrollTo(0, 0); tick() } else all();
    if (mine && $('#rsay')) $('#rsay').textContent = 'You’re up. Pick a player.'; else if ($('#rsay')) $('#rsay').textContent = '';
  }
  // Ask again and again while the page is open: often in a fast draft, less in a slow one or out of sight.
  function loop() { const my = key; clearTimeout(timer); if (s?.done) return;
    timer = setTimeout(async () => { if (!(cloud.preview && document.hidden)) await load(); if (my === key) loop() }, cloud.preview ? 400 : document.hidden || league.clock > 3600 ? 12000 : s?.started ? 2000 : 4000) }
  async function enter(c, l, drill) {
    leave(); const my = key; cloud = c; league = l; practice = !!drill; s = null; who = null; pos = find = opened = asked = wrong = ''; tab = 'players'; more = 40; offline = false;
    await load(); if (my !== key) return; clock = setInterval(tick, 250); loop();
  }
  function leave() { key++; clearTimeout(timer); clearInterval(clock); document.title = TITLE }
  // Do something, then show what the server now says.
  async function send(f) { wrong = ''; try { await f() } catch (e) { wrong = e.message } const w = wrong; await load(); wrong = w; if (w) s.started ? (paint('rlist'), $('#rlist .oops')?.scrollIntoView({ block: 'center' })) : draw() }
  const set = (t, ...parts) => { t(); const r = $('.room'); r.dataset.tab = tab; $('.rtabs').innerHTML = tabs(); $('#rpos').innerHTML = filters(); paint(...parts) };
  const act = {
    drstart: b => { b.disabled = true; send(() => cloud.startDraft(league.code)) },
    drpick: b => { const id = b.dataset.b; if (asked !== id) { asked = id; return paint('rbest', 'rlist') } b.disabled = true; opened = ''; send(() => cloud.makePick(league.code, id)) },
    drstar: b => { const id = b.dataset.b, l = s.shortlist.includes(id) ? s.shortlist.filter(x => x !== id) : [...s.shortlist, id].slice(-100); s.shortlist = l; paint('rlist'); send(() => cloud.setPlan(league.code, { shortlist: l })) },
    drauto: b => send(() => cloud.setPlan(league.code, { auto: !!b.dataset.b })),
    drskip: () => send(() => cloud.skip(league.code)),
    dropen: b => { const id = b.dataset.b; if (b.dataset.c) { opened = id; pos = find = ''; $('#rfind').value = ''; more = Math.max(more, P.all.filter(p => !gone.has(p.id)).findIndex(p => p.id === id) + 1); set(() => { tab = 'players' }, 'rlist'); $('#rlist .open').scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' }) } else { opened = opened === id ? '' : id; paint('rlist') } },
    drtab: b => { set(() => { tab = b.dataset.b }); if (tab === 'board') { const m = $('.board .me'), x = $('#rboard .scroll'); x.scrollLeft = m.offsetLeft - x.clientWidth / 2 + m.offsetWidth / 2 } $(`.rtabs [data-b="${tab}"]`).focus() }, drpos: b => { set(() => { pos = b.dataset.b; more = 40 }, 'rlist'); $(`#rpos [data-b="${pos}"]`).focus() },
    drmore: () => { const n = more; more += 60; paint('rlist'); $(`#rlist li:nth-child(${n + 1}) .id button`)?.focus({ preventScroll: true }) },
  };
  const change = e => { if (e.target.id === 'rwho') { who = +e.target.value; if (s.done) { draw(); $('#rwho').focus({ preventScroll: true }) } else { paint('rteam'); $('#rwho').focus({ preventScroll: true }) } } };
  const input = e => { if (e.target.id === 'rfind') { find = e.target.value; more = 40; paint('rlist') } };
  return { enter, leave, view, act, change, input };
}
