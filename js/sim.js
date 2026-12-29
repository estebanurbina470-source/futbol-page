/* The playoff simulator. The first half is the rules and the arithmetic, the second half is the page. Data comes from league.js. */

/* ---------- Seeds by the NFL's tiebreakers, as in tools/league.py, and many simulated seasons ---------- */
const makeOdds = (L, SPOTS = 7, FUZZ = 4) => {
  const ID = Object.keys(L.teams), N = ID.length, ix = Object.fromEntries(ID.map((t, i) => [t, i])), DN = Object.keys(L.divs);
  const D = ID.map(t => DN.indexOf(L.teams[t].div)), C = ID.map(t => L.teams[t].div[0] === 'A' ? 0 : 1), HOME = 1.8, SD = 12.5; // points at home, and how far a game lands from the expected margin
  const G = L.games.filter(g => g[0] < 19).map(g => ({ id: `${L.season}_${String(g[0]).padStart(2, '0')}_${g[4]}_${g[5]}`, a: ix[g[4]], h: ix[g[5]], as: g[6], hs: g[7] }));
  const real = L.games.filter(g => g[0] > 18 && g[6] != null).map(g => [g[0], ix[g[4]], ix[g[5]], g[6] > g[7] ? ix[g[4]] : ix[g[5]]]);
  const OF = ID.map((_, t) => G.flatMap((g, k) => g.a === t || g.h === t ? [k] : [])), sides = [0, 1].map(c => ID.map((_, i) => i).filter(i => C[i] === c));

  // HS and AS hold the home and away points of every game, or -1 for a game without a result.
  function seeds(HS, AS, top = 16) {
    const W = new Float64Array(N), P = new Float64Array(N), F = new Float64Array(N), A = new Float64Array(N);
    G.forEach((g, k) => { const h = HS[k], a = AS[k]; if (h < 0) return; P[g.h]++; P[g.a]++; F[g.h] += h; A[g.h] += a; F[g.a] += a; A[g.a] += h; if (h > a) W[g.h]++; else if (a > h) W[g.a]++; else { W[g.h] += .5; W[g.a] += .5 } });
    const pct = W.map((w, i) => P[i] ? w / P[i] : 0), log = [];
    const played = t => log[t] ||= OF[t].filter(k => HS[k] >= 0).map(k => { const g = G[k], at = g.h === t, f = at ? HS[k] : AS[k], a = at ? AS[k] : HS[k]; return [at ? g.a : g.h, f > a ? 1 : f < a ? 0 : .5] });
    const share = (t, keep) => { let w = 0, n = 0; for (const [o, r] of played(t)) if (keep(o)) { w += r; n++ } return n ? w / n : 0 };
    const strength = (t, won) => { let w = 0, n = 0; for (const [o, r] of played(t)) if (!won || r === 1) { w += W[o]; n += P[o] } return n ? w / n : 0 };
    const ranks = t => { let n = 0; for (const u of sides[C[t]]) n -= (F[u] > F[t]) + (A[u] < A[t]); return n };
    function best(tied, wild) {
      if (tied.length === 1) return tied[0];
      if (wild) { // only the best team of each division takes part
        const ds = [...new Set(tied.map(t => D[t]))]; if (ds.length < tied.length) return best(ds.map(d => best(tied.filter(t => D[t] === d), false)), true);
      }
      const inTie = o => tied.includes(o), foes = tied.map(t => new Set(played(t).map(x => x[0]))), common = o => foes.every(s => s.has(o));
      // With three or more from different divisions, only a sweep of all the others counts, either way.
      const head = !wild || tied.length === 2 ? t => share(t, inTie) : t => foes[tied.indexOf(t)].size && tied.every(u => u === t || foes[tied.indexOf(t)].has(u)) ? { 1: 1, 0: -1 }[share(t, inTie)] || 0 : 0;
      const inside = t => share(t, o => C[o] === C[t]), both = t => share(t, common), enough = () => Math.min(...tied.map(t => played(t).filter(x => common(x[0])).length)) >= 4;
      const steps = [head, ...(wild ? [inside, ...(enough() ? [both] : [])] : [t => share(t, o => D[o] === D[t]), both, inside]), t => strength(t, true), t => strength(t, false), ranks, t => F[t] - A[t]];
      for (const f of steps) { const v = tied.map(f), m = Math.max(...v), up = tied.filter((_, i) => v[i] > m - 1e-9); if (up.length < tied.length) return best(up, wild) }
      return tied[0];
    }
    const order = (list, wild, n = 16) => { const left = [...list], out = []; while (left.length && out.length < n) { const m = Math.max(...left.map(t => pct[t])), b = best(left.filter(t => pct[t] > m - 1e-9), wild); out.push(b); left.splice(left.indexOf(b), 1) } return out };
    return sides.map(all => { const ds = [...new Set(all.map(t => D[t]))], first = order(ds.map(d => order(all.filter(t => D[t] === d), false, 1)[0]), true); return [...first, ...order(all.filter(t => !first.includes(t)), true, top - 4)] });
  }

  // The bracket, round by round. win(week, away, home) gives the winner, or null when nobody has picked one yet.
  function bracket(S, win) {
    const out = { 19: [], 20: [], 21: [], 22: [] }, play = (w, a, h) => { const x = win(w, a, h); out[w].push([a, h, x]); return x };
    const last = S.map((s, c) => {
      let left = s.slice(0, SPOTS); const seed = t => s.indexOf(t);
      for (const w of [19, 20, 21]) {
        const off = w === 19 ? left.splice(0, SPOTS === 7 ? 1 : 2) : [], n = left.length, on = [];
        for (let i = 0; i < n / 2; i++) on.push(play(w, left[n - 1 - i], left[i]));
        if (on.includes(null)) return null;
        left = [...off, ...on].sort((a, b) => seed(a) - seed(b));
      }
      return left[0];
    });
    const [a, h] = L.season % 2 ? [last[1], last[0]] : last; // the conferences take turns as the home team
    return { rounds: out, champion: a != null && h != null ? play(22, a, h) : null, last };
  }
  const known = (w, a, h) => { const g = real.find(g => g[0] === w && (g[1] === a && g[2] === h || g[1] === h && g[2] === a)); return g ? g[3] : null };

  const power = ID.map(t => L.power[t]), phi = z => { const t = 1 / (1 + .3275911 * Math.abs(z) / Math.SQRT2), y = ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - .284496736) * t + .254829592) * t * Math.exp(-z * z / 2); return z > 0 ? 1 - y / 2 : y / 2 };
  const chance = (a, h, neutral) => phi((power[h] - power[a] + (neutral ? 0 : HOME)) / Math.hypot(SD, FUZZ * Math.SQRT2)); // the home team's chance
  // A starting point for the numbers, so the same picks always give the same chances.
  const dice = s => { const u = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }; return () => Math.sqrt(-2 * Math.log(1 - u())) * Math.cos(2 * Math.PI * u()) };
  const scores = pick => { const HS = new Float64Array(G.length), AS = new Float64Array(G.length); G.forEach((g, k) => { const p = g.hs == null ? pick(g.id) : null; HS[k] = g.hs ?? (p == null ? -1 : p === g.h ? 24 : 20); AS[k] = g.as ?? (p == null ? -1 : p === g.a ? 24 : 20) }); return [HS, AS] };
  // Plays the open games of n seasons and counts, for every team: playoffs, division, first seed, Super Bowl, title.
  function run(pick, post, from, n, sum = ID.map(() => [0, 0, 0, 0, 0])) {
    const [HS, AS] = scores(pick), open = G.flatMap((_, k) => HS[k] < 0 ? [k] : []), fixed = open.length ? null : seeds(HS, AS, SPOTS);
    for (let i = from; i < from + n; i++) {
      const z = dice(i * 7919 + 11), form = power.map(p => p + FUZZ * z());
      for (const k of open) { const g = G[k], m = Math.round(form[g.h] - form[g.a] + HOME + SD * z()) || (z() > 0 ? 1 : -1), t = Math.max(Math.abs(m), Math.round(44 + 9 * z())); HS[k] = Math.max(0, Math.round((t + m) / 2)); AS[k] = Math.max(0, HS[k] - m) }
      const S = fixed || seeds(HS, AS, SPOTS), extra = ID.map(z);
      S.forEach(s => s.forEach((t, j) => { if (j < SPOTS) sum[t][0]++; if (j < 4) sum[t][1]++; if (!j) sum[t][2]++ }));
      const b = bracket(S, (w, a, h) => known(w, a, h) ?? post(w, a, h) ?? (form[h] - form[a] + (w === 22 ? 0 : HOME) + SD * (extra[h] + extra[a] + z()) / Math.sqrt(3) > 0 ? h : a));
      b.last.forEach(t => sum[t][3]++); sum[b.champion][4]++;
    }
    return sum;
  }
  return { ID, ix, G, C, seeds, scores, bracket, known, chance, run };
};

/* ---------- The page ---------- */
const makeSim = ({ L, T, ALLG, ROUND, badge, star, photo, team2, conf, over, waiting, store, mine, $ }) => {
  const O = makeOdds(L), KEY = `simulator-${L.season}`, SEASONS = 4000, SIDES = ['AFC', 'NFC'], id = i => O.ID[i];
  // One entry for each picked game: the winner, and 1 if the simulator chose it.
  // Two ways to play: the bracket with today's seeds, or every game left on the schedule. Each keeps its own picks.
  const keyOf = m => m === 'bracket' ? KEY + '-bracket' : KEY;
  let mode = 'season', picks = store.get(KEY) || {}, odds = null, base = null, turn = 0, side = 0, step = 0;
  const open = ALLG.filter(g => g.week < 19 && !g.score), WEEKS = [...new Set(open.map(g => g.week))], left = w => open.filter(g => (!w || g.week === w) && !pickOf(g.id));
  const slot = (w, a, h) => `${w}-${[id(a), id(h)].sort().join('-')}`;
  const pickOf = k => { const p = picks[k]; return p && T[p[0]] ? p : null };
  const reg = k => { const p = pickOf(k); return p ? O.ix[p[0]] : null }, post = (w, a, h) => { const p = pickOf(slot(w, a, h)), i = p && O.ix[p[0]]; return i === a || i === h ? i : null };
  const now = () => { const quick = mode === 'bracket', S = O.seeds(...O.scores(quick ? () => null : reg)), full = quick || !left().length; return { S, full, B: full ? O.bracket(S, (w, a, h) => O.known(w, a, h) ?? post(w, a, h)) : null } };
  const start = L.seeds && SIDES.map(c => L.seeds[c]);

  const side1 = (t, k, p, share, note, lock) => { const on = p?.[0] === t; return `<button data-do="simpick" data-k="${k}" data-b="${t}" aria-pressed="${on}" class="${on ? (p[1] ? 'auto' : 'on') : p ? 'off' : ''}" ${lock ? 'disabled' : ''}>${badge(t)}<span><b>${T[t].name}</b><small>${note}${share}</small></span></button>` };
  const pc = v => `${Math.min(99, Math.max(1, Math.round(v * 100)))}%`;
  const duel = (k, a, h, p, when, { neutral, seeds, score } = {}) => { const c = O.chance(O.ix[a], O.ix[h], neutral), n = t => seeds ? `Seed ${seeds(t)}, ` : '';
    return `<li><p>${when}</p><div>${side1(a, k, p, score ? score[0] : pc(1 - c), n(a), score)}${side1(h, k, p, score ? score[1] : pc(c), n(h), score)}</div></li>` };
  const week = w => `<ul class="duels">${open.filter(g => g.week === w).map(g => duel(g.id, g.away, g.home, pickOf(g.id), waiting(g) ? 'Score not in yet' : `${g.day}, ${g.short}, ${g.time} ET`)).join('')}</ul>`;

  // The bracket on its own: a column for each conference, and every round in view from the start.
  function quick({ S, B }) {
    const n = Object.values(B.rounds).flat().filter(x => x[2] != null).length, all = 13;
    return `<div class="simtop"><p class="how">${n === all ? 'All 13 games picked.' : `Tap the winner of each game. Seeds as of ${L.through.split(', ')[1]}.`}</p><div>${n === all ? '' : '<button class="btn" data-do="simrest">Fill in the rest</button>'}<button class="btn" data-do="simclear" ${Object.keys(picks).length ? '' : 'disabled'}>Start over</button></div></div>
      <p class="tally" role="status"><b>${n}</b> of ${all} picked<i style="width:${100 * n / all}%"></i></p>${rounds({ S, full: true, B })}`;
  }
  function rounds({ S, full, B }) {
    if (!full) return `<div class="wait"><p>The bracket opens once every regular season game has a winner. ${left().length} ${left().length === 1 ? 'game is' : 'games are'} still open.</p><button class="btn go" data-do="simrest" data-b="reg">Fill in the regular season</button></div>`;
    const seeds = t => S[conf(t) === 'AFC' ? 0 : 1].indexOf(O.ix[t]) + 1, champ = B.champion == null ? null : id(B.champion), need = { 19: 6, 20: 4, 21: 2, 22: 1 };
    return `${champ ? `<div class="champ" style="${team2({ team: champ })}">${photo(star(champ), 1)}<p><small>Your Super Bowl champions</small><b>${T[champ].name}</b>Seed ${seeds(champ)} in the ${conf(champ)}</p></div>` : ''}
      ${(champ ? [22, 21, 20, 19] : [19, 20, 21, 22]).map(w => { const l = B.rounds[w], quick = mode === 'bracket'; if (!l.length && !quick) return ''; const boxes = l => `<ul class="duels">${l.map(([a, h, x]) => { const g = ALLG.find(g => g.week === w && [g.away, g.home].includes(id(a)) && [g.away, g.home].includes(id(h))), done = g?.score, k = slot(w, a, h);
        return duel(k, id(a), id(h), done ? [id(x), 0] : post(w, a, h) == null ? null : pickOf(k), done ? g.final : w === 22 ? 'Neutral field' : `At ${TEAMS[id(h)][0]}`, { neutral: w === 22, seeds, score: done && (g.away === id(a) ? g.score : [...g.score].reverse()) }) }).join('')}</ul>`;
        if (!quick) return `<h2>${ROUND[w]}</h2>${boxes(l)}${l.length < need[w] ? '<p class="how">The other games appear as you pick the earlier winners.</p>' : ''}`;
        const wait = '<p class="later">Finish the round before to see who plays.</p>';
        return `<h2>${ROUND[w]}</h2>${w === 22 ? l.length ? boxes(l) : wait : `<div class="sides2">${SIDES.map((c, i) => { const own = l.filter(x => O.C[x[0]] === i); return `<section><h3>${c}</h3>${own.length ? boxes(own) : wait}${w === 19 ? `<p class="how">${T[id(S[i][0])].name}, the first seed, skip this round.</p>` : ''}</section>` }).join('')}</div>`}` }).join('')}`;
  }

  /* The chances: thousands of seasons, played in small bites so that the page never freezes. */
  function count() {
    const me = ++turn; let sum, i = 0;
    const bite = () => { if (me !== turn) return; sum = O.run(reg, post, i, 250, sum); i += 250; if (i < SEASONS) return setTimeout(bite); odds = sum; if (!Object.keys(picks).length) base = sum; const box = $('#simodds'); if (box) box.outerHTML = table(now()) };
    setTimeout(bite, 30);
  }
  const COLS = over ? [[3, 'Super Bowl'], [4, 'Title']] : [[0, 'Playoffs'], [1, 'Division'], [2, '1st seed'], [4, 'Title']];
  const share = (n, sure) => { const p = 100 * n / SEASONS; return sure ? (n ? 'Yes' : 'No') : n && Math.round(p) < 1 || !n ? '<1%' : Math.round(p) > 99 ? '>99%' : `${Math.round(p)}%` };
  function table({ S, full, B }) {
    const list = S[side].slice(0, over ? 7 : 16);
    return `<section id="simodds"><h2>Chances</h2><div class="row two2" role="group" aria-label="Conference">${SIDES.map((x, i) => `<button class="btn" data-do="simside" data-b="${i}" aria-pressed="${i === side}">${x}</button>`).join('')}</div>
      <table class="t"><thead><tr><th scope="col" class="l">Seed and team</th>${COLS.map(([, h]) => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${list.map((i, n) => { const t = id(i), was = start[side].indexOf(t), up = was - n; return `<tr class="${n === 7 ? 'cut' : ''} ${t === mine() ? 'me1' : ''}"><th scope="row" class="l"><div><i>${n + 1}</i>${badge(t)}<span>${T[t].name}${up && !over ? `<small class="${up > 0 ? 'pos' : 'neg'}">${up > 0 ? 'Up' : 'Down'} ${Math.abs(up)}</small>` : ''}</span></div></th>${COLS.map(([k]) => { const v = odds?.[i][k]; return `<td>${v == null ? '…' : `<b class="${v ? '' : 'nil'}">${share(v, full && (k < 3 || B.champion != null || k === 3 && B.last[side] != null))}</b>`}</td>` }).join('')}</tr>` }).join('')}</tbody></table>
      <p class="how">Our own estimate from ${SEASONS.toLocaleString('en-US')} simulated seasons that keep your picks.</p>
      <details><summary>How the chances work</summary><p>Every team gets a strength from its games so far. Betting lines at kickoff count for 70% and results for 30%, and newer games count more. We then play the open games thousands of times, with 1.8 points for the home team and a normal amount of luck, and break ties by the league’s rules.</p><p>We tried this on the 2009 to 2025 seasons after Weeks 10, 12, 14 and 16. Of the teams we would have given about an 85% chance, 88% made the playoffs. Of those given about 25%, 29% did. Injuries count only once they show in the lines or results.</p></details></section>`;
  }
  const strip = ({ S }) => `<div id="simbar">${SIDES.map((c, i) => `<div role="img" aria-label="${c} seeds: ${S[i].slice(0, 7).map((t, n) => `${n + 1} ${T[id(t)].name}`).join(', ')}"><b>${c}</b>${S[i].slice(0, 7).map(t => badge(id(t))).join('')}</div>`).join('')}</div>`;
  function body() {
    if (mode === 'bracket') return quick(now());
    const x = now(), tabs = [...WEEKS, 'post']; if (!tabs.includes(step)) step = left().length ? WEEKS.find(w => left(w).length) : 'post';
    const next = step !== 'post' && !left(step).length ? tabs[tabs.indexOf(step) + 1] : null;
    return `<div class="simtop"><p class="how">${over ? 'Tap the winner of each game and play the bracket to the Super Bowl.' : 'Tap who wins each game that is left. The seeds and the chances follow your picks, all the way to the Super Bowl.'}</p><div><button class="btn go" data-do="simrest">${Object.values(picks).some(p => p[1]) ? 'Simulate again' : 'Simulate the rest'}</button><button class="btn" data-do="simclear" ${Object.keys(picks).length ? '' : 'disabled'}>Start over</button></div></div>${strip(x)}
      <div class="simgrid"><section>${WEEKS.length ? `<div class="steps" role="group" aria-label="Part of the season">${tabs.map(w => `<button data-do="simstep" data-b="${w}" ${w === step ? 'aria-current="true"' : ''}><b>${w === 'post' ? 'Playoffs' : `Week ${w}`}</b><small>${w === 'post' ? (x.B?.champion != null ? 'Done' : x.full ? 'Ready' : 'Later') : left(w).length ? `${left(w).length} open` : 'Done'}</small></button>`).join('')}</div>` : ''}
      ${step === 'post' ? rounds(x) : week(step)}${next ? `<button class="btn go full" data-do="simstep" data-b="${next}">Next: ${next === 'post' ? 'the playoffs' : `Week ${next}`}</button>` : ''}</section>${table(x)}</div>`;
  }
  const view = (m = 'season') => { if (m !== mode) { mode = m; picks = store.get(keyOf(m)) || {}; step = 0 } if (mode === 'season') count(); else turn++; return `<div class="w allw" id="sim">${body()}</div>` };
  function draw(focus, top) { store.set(keyOf(mode), picks); $('#sim').innerHTML = body(); if (focus) $(focus)?.focus({ preventScroll: true }); if (top) { const y = $('.simgrid').getBoundingClientRect().top + scrollY - $('#simbar').offsetHeight - parseFloat(getComputedStyle($('#simbar')).top || 0) - 12; if (scrollY > y) scrollTo(0, y) } }
  // One random season around the picks that are already there.
  function rest(only) {
    for (const k in picks) if (picks[k][1]) delete picks[k];
    const toss = (a, h, n) => Math.random() < O.chance(a, h, n) ? h : a;
    if (mode === 'season') for (const g of open) if (!pickOf(g.id)) picks[g.id] = [id(toss(O.ix[g.away], O.ix[g.home])), 1];
    if (!only) O.bracket(now().S, (w, a, h) => { const x = O.known(w, a, h) ?? post(w, a, h); if (x != null) return x; const y = toss(a, h, w === 22); picks[slot(w, a, h)] = [id(y), 1]; return y });
    step = 'post';
  }
  // After a pick: new chances for the season, or up to the champion once the bracket is full.
  const again = () => { if (mode === 'season') return count(); const c = $('#sim .champ'); if (c) c.scrollIntoView({ block: 'center' }) };
  // Where the visitor's bracket stands, for the front page.
  const state = () => { const m = over ? 'season' : 'bracket', was = [mode, picks]; mode = m; picks = store.get(keyOf(m)) || {}; const { B } = now(), l = Object.values(B.rounds).flat(); [mode, picks] = was; return { done: Object.keys(store.get(keyOf(m)) || {}).length && l.filter(x => x[2] != null).length, all: 13, champ: B.champion == null ? null : id(B.champion) } };
  const act = {
    simpick: b => { const { k, b: t } = b.dataset, p = pickOf(k); if (p?.[0] === t && !p[1]) delete picks[k]; else picks[k] = [t, 0]; draw(`[data-k="${k}"][data-b="${t}"]`); again() },
    simrest: b => { rest(b.dataset.b); draw('[data-do=simrest]', mode === 'season'); again() },
    simclear: () => { picks = {}; step = 0; if (base) odds = base; draw('[data-do=simrest]'); if (mode === 'season') count() },
    simstep: b => { step = +b.dataset.b || 'post'; draw(`.steps [data-b="${b.dataset.b}"]`, true) },
    simside: b => { side = +b.dataset.b; $('#simodds').outerHTML = table(now()); $(`[data-do=simside][data-b="${side}"]`).focus({ preventScroll: true }) } };
  return { view, state, act, odds: O };
};
