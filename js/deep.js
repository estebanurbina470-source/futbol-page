/* Advanced stats: what each one is called, what it means, and how it is drawn. The numbers are in advanced.js. */
const makeDeep = ({ esc, nth, grade, chip, GROUP, UPTO }) => {
  const plus = d => v => { const t = Math.abs(v).toFixed(d); return (+t ? v > 0 ? '+' : '−' : '') + t }, pct = v => v.toFixed(1) + '%';
  // name, short name for tables, how to write the value, what it means. `flat` numbers describe a role, so they are not graded.
  const ALL = {
    epa: ['Points added per play', 'Pts/play', plus(2), 'How much each play with him moves the points his team can expect.'],
    succ: ['Success rate', 'Success', pct, 'How often a play with him leaves his team better off.'],
    cpoe: ['Accuracy over expected', 'Accuracy', plus(1), 'Completion rate against what an average passer would manage on the same throws, in points.'],
    adot: ['Average depth', 'Depth', v => v.toFixed(1) + ' yds', 'How far downfield the ball travels in the air. It shows his role, not how good he is.', 'flat'],
    pa: ['With play action', 'Play act.', plus(2), 'Points added per play when he fakes the handoff first.'],
    blitz: ['Against the blitz', 'Blitz', plus(2), 'Points added per play when extra defenders rush him.'],
    risk: ['Risky throws', 'Risky', pct, 'Throws that should have been intercepted, caught or not. Lower is better.'],
    run: ['Points added per run', 'Runs', plus(2), 'What his own runs and scrambles are worth.'],
    boom: ['Big runs', 'Big runs', pct, 'Runs that gain 10 yards or more.'],
    stuff: ['Runs stopped cold', 'Stopped', pct, 'Runs that gain nothing or lose yards. Lower is better.'],
    first: ['Runs that move the chains', '1st downs', pct, 'Runs that end in a first down or a touchdown.'],
    box: ['Crowded boxes faced', 'Crowded', pct, 'Runs against eight or more defenders near the line. It shows how defenses treat him.', 'flat'],
    croe: ['Catches over expected', 'Catches', plus(1), 'Catch rate against what those throws usually give, in points.'],
    yacoe: ['Yards after catch over expected', 'After catch', plus(1), 'Extra yards he makes after each catch, against an average player in the same spot.'],
    drop: ['Drops', 'Drops', pct, 'Catchable passes he drops. Lower is better.'],
    epat: ['Points added per target', 'Per target', plus(2), 'What throwing to him is worth.'],
    air: ['Share of the deep work', 'Air share', pct, 'His part of all the yards his team’s throws travel, in games where he is targeted.'],
    cont: ['Contested catches', 'Contested', pct, 'Catches when a defender is on him.'],
  };
  const catcher = ['epa', 'succ', 'air', 'croe', 'yacoe', 'cont', 'drop', 'adot'];
  const KEYS = { QB: ['epa', 'succ', 'cpoe', 'risk', 'pa', 'blitz', 'run', 'adot'], RB: ['epa', 'succ', 'boom', 'stuff', 'first', 'epat', 'yacoe', 'drop', 'box'], WR: catcher, TE: catcher, flex: ['epa', 'succ', 'croe', 'yacoe', 'drop'] };
  const get = (p, k) => { const x = ADV[p.id]?.[k]; if (!x) return null;
    const [name, short, text, what, flat] = ALL[k], [v, rank, n] = x, of = ADV_OF[p.pos][k][0], q = rank && 1 - (rank - 1) / (of - 1);
    return { k, name, what, v, n, rank, of, flat, q, text: text(v), g: rank && !flat ? grade(q) : 0 } };
  const list = p => KEYS[p.pos].map(k => get(p, k)).filter(Boolean);
  const place = (x, p) => x.rank ? `${x.flat ? `${nth(x.rank)} highest` : nth(x.rank)} of ${x.of} ${GROUP[p.pos]}` : 'Too few plays to rank';

  // Each area is shaded by its yards per play against the average for the position.
  const shade = ([n, v], [, m]) => n < 5 ? 0 : v > m * 1.3 ? 1 : v > m * 1.08 ? 2 : v >= m * .92 ? 3 : v >= m * .7 ? 4 : 5;
  const map = p => { const m = ADV[p.id].map, norm = ADV_NORM[p.pos], qb = p.pos === 'QB';
    if (p.pos === 'RB') { const top = Math.max(...m.filter(c => c[0] >= 5).map(c => c[1]), 6);
      return `<figure class="lanes"><figcaption><h3>Where he runs</h3><small>Yards per run by direction, with the number of runs below</small></figcaption><div>${m.map((c, i) => `<span><b>${c[0] ? c[1].toFixed(1) : '–'}</b><i class="b${shade(c, norm[i]) || 3}" style="height:${c[0] < 5 ? 4 : Math.max(4, 130 * c[1] / top)}px"></i><u>${['End', 'Tackle', 'Guard', 'Middle', 'Guard', 'Tackle', 'End'][i]}</u><small>${c[0]}</small></span>`).join('')}</div><p class="ends"><span>Left</span><span>Right</span></p></figure>` }
    const row = (r, label) => `<tr><th scope="row">${label}</th>${[0, 1, 2].map(s => { const i = r * 3 + s, c = m[i]; return `<td class="z${shade(c, norm[i])}">${c[0] ? `<b>${c[1].toFixed(1)}</b><small>${c[0]} ${c[0] === 1 ? 'throw' : 'throws'}</small>` : '<small>None</small>'}</td>` }).join('')}</tr>`;
    return `<figure class="zones"><figcaption><h3>${qb ? 'Where he throws' : 'Where he’s thrown to'}</h3><small>Yards per throw in each part of the field</small></figcaption><table><thead><tr><td></td><th scope="col">Left</th><th scope="col">Middle</th><th scope="col">Right</th></tr></thead><tbody>${row(3, '20+ yards')}${row(2, '10 to 19')}${row(1, 'Up to 9')}${row(0, 'Behind line')}</tbody></table></figure>` };
  const section = (p, season) => `<section class="deep"><div class="w"><div class="bar"><h2>Advanced stats</h2></div><p class="how">${UPTO.replace('Week ', 'Weeks 1 to ')}, ranked against everyone at the position with enough plays. They explain how he plays.${season ? '' : ' They are not in the score, because adding them did not make it more accurate in our tests on 2022 to 2024.'}</p>
    <div class="two2"><ol>${list(p).map(x => `<li><div><h3>${x.name}</h3><p>${x.what}</p></div><b class="big2">${x.text}</b><div class="meter"><i class="b${x.g || 3}" style="width:${x.rank ? 4 + 96 * x.q : 0}%"></i></div><small>${place(x, p)}</small></li>`).join('')}</ol>
    <div>${map(p)}<p class="how">Green beats the average for ${GROUP[p.pos]} there and orange falls short. Grey is about average, or fewer than 5 plays.</p></div></div></div></section>`;

  // For the chat: his two best numbers and his worst.
  const card = p => { const l = list(p).filter(x => x.g).sort((a, b) => b.q - a.q), pick = l.length > 3 ? [l[0], l[1], l.at(-1)] : l;
    return `<article class="end go2"><header><h3>${l.length ? 'Beneath the box score' : 'Not enough plays yet'}</h3></header>${pick.map((x, i) => `<div><h4>${x.name} <b>${x.text}</b> ${chip(x.g, nth(x.rank))}</h4><p>${i === 2 ? (x.q < .5 ? 'His weakest spot. ' : 'Even his lowest rank is a good one. ') : ''}${x.what} ${place(x, p)}.</p></div>`).join('')}<div class="row"><button class="btn" data-do="todeep">See all his advanced stats</button></div></article>` };
  const facts = p => list(p).map(x => `${x.name} ${x.text} (${place(x, p)})`).join('; ');
  const columns = pos => KEYS[pos].map(k => [k, ALL[k][1], p => { const x = get(p, k); return x ? x.v : -999 }, p => { const x = get(p, k); return !x ? '–' : x.g ? chip(x.g, x.text, `${x.name}: ${place(x, p)}`) : `<span class="g none" title="${esc(`${x.name}: ${place(x, p)}`)}">${x.text}</span>` }]);
  return { section, card, facts, columns, map };
};
