/* Advanced stats: what each one is called, what it means, and how it is drawn. The numbers are in advanced.js. */
const makeDeep = ({ esc, nth, grade, chip, GROUP, UPTO }) => {
  const cap = t => t[0].toUpperCase() + t.slice(1), plus = d => v => { const t = Math.abs(v).toFixed(d); return (+t ? v > 0 ? '+' : '−' : '') + t }, pct = v => v.toFixed(1) + '%';
  // name, short name for tables, how to write the value, what it means. `flat` numbers describe a role, so they are not graded.
  const ALL = {
    epa: ['EPA per play', 'EPA/play', plus(2), 'Expected points added.'],
    succ: ['Success rate', 'Success', pct, ''],
    cpoe: ['Completion rate over expected', 'CPOE', plus(1), 'In points, against an average passer on the same throws.'],
    adot: ['Average depth of target', 'aDOT', v => v.toFixed(1) + ' yds', 'His role, not a grade.', 'flat'],
    pa: ['EPA on play action', 'Play act.', plus(2), ''],
    blitz: ['EPA against the blitz', 'Blitz', plus(2), ''],
    risk: ['Interception-worthy throws', 'INT-worthy', pct, 'Caught or not. Lower is better.'],
    run: ['EPA per run', 'EPA/run', plus(2), 'Scrambles included.'],
    boom: ['Explosive runs', 'Explosive', pct, '10 yards or more.'],
    stuff: ['Stuffed runs', 'Stuffed', pct, 'No gain or a loss. Lower is better.'],
    first: ['First down rate', '1st downs', pct, 'Runs, touchdowns included.'],
    box: ['Stacked boxes', 'Stacked', pct, 'Runs against eight or more in the box.', 'flat'],
    croe: ['Catch rate over expected', 'Catch rate', plus(1), 'In points, against the usual rate on those throws.'],
    yacoe: ['Yards after catch over expected', 'After catch', plus(1), 'Per catch, against an average player in the same spot.'],
    drop: ['Drops', 'Drops', pct, 'Lower is better.'],
    epat: ['EPA per target', 'EPA/tgt', plus(2), ''],
    air: ['Air yards share', 'Air yards', pct, 'In games where he is targeted.'],
    cont: ['Contested catches', 'Contested', pct, ''],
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
  const section = (p, season) => `<section class="deep"><div class="w"><div class="bar"><h2>Advanced stats</h2></div><p class="how">${UPTO.replace('Week ', 'Weeks 1 to ')}, ranked by position.${season ? '' : ' Not part of the score: they didn’t make it more accurate in our tests on 2022 to 2024.'}</p>
    <div class="two2"><ol>${list(p).map(x => `<li><div><h3>${x.name}</h3>${x.what && `<p>${x.what}</p>`}</div><b class="big2">${x.text}</b><div class="meter"><i class="b${x.g || 3}" style="width:${x.rank ? 4 + 96 * x.q : 0}%"></i></div><small>${place(x, p)}</small></li>`).join('')}</ol>
    <div>${map(p)}<p class="how">Green is above average for ${GROUP[p.pos]}, orange is below. Fewer than 5 plays stay grey.</p></div></div></div></section>`;

  // For the chat: his two best numbers and his worst.
  const card = p => { const l = list(p).filter(x => x.g).sort((a, b) => b.q - a.q), pick = l.length > 3 ? [l[0], l[1], l.at(-1)] : l;
    return `<article class="end go2"><header><h3>${l.length ? 'Beyond the box score' : 'Not enough plays yet'}</h3></header>${pick.map((x, i) => `<div><h4>${x.name} <b>${x.text}</b> ${chip(x.g, nth(x.rank))}</h4><p>${cap(place(x, p))}${i === 2 ? (x.q < .5 ? ', his weakest spot' : ', and that’s his lowest rank') : ''}. ${x.what}</p></div>`).join('')}<div class="row"><button class="btn" data-do="todeep">All his advanced stats</button></div></article>` };
  const facts = p => list(p).map(x => `${x.name} ${x.text} (${place(x, p)})`).join('; ');
  const columns = pos => KEYS[pos].map(k => [k, ALL[k][1], p => { const x = get(p, k); return x ? x.v : -999 }, p => { const x = get(p, k); return !x ? '–' : x.g ? chip(x.g, x.text, `${x.name}: ${place(x, p)}`) : `<span class="g none" title="${esc(`${x.name}: ${place(x, p)}`)}">${x.text}</span>` }]);
  return { section, card, facts, columns, map };
};
