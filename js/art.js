/* The pictures on cards and stories. Photos show real games and come from js/scenes.js. Everything else is drawn from the same data as the text beside it.
   A headshot belongs on a page about that person, not here. */
const makeArt = ({ T, L, team2, badge, last, link, won, PLAYERS }) => {
  const W = 320, H = 180, n1 = v => v.toFixed(1);
  // A big play from above, moving left to right. d: how, yards from the end zone, yards gained, yards in the air, side of the field.
  const play = ([t, o, , , , , , d], home) => {
    const [how, from, gain, air, side] = d, los = 100 - from, kick = how === 'field_goal', end = kick ? 110 : los + gain;
    const wide = Math.max(46, end - los + 22), a = Math.min(los - 10, 112 - wide), k = W / wide, x = y => (y - a) * k, lane = [46, 88, 128][side], back = x(los - (kick ? 7 : how === 'pass' ? 6 : 4));
    let g = ''; for (let y = Math.ceil(a / 5) * 5; y <= 100; y += 5) { if (y < 1) continue; g += `<path d="M${x(y)} 0V${H}" stroke="#fff" stroke-opacity="${y % 10 ? .16 : .42}" stroke-width="${y === 100 ? 3 : 1}"/>`; if (y % 10 === 0 && y < 100 && x(y) > 14) g += `<text x="${x(y)}" y="170" text-anchor="middle" class="yd">${Math.min(y, 100 - y)}</text>` }
    for (let y = Math.max(1, Math.ceil(a)); y < 100; y++) g += `<path d="M${x(y)} 62v5M${x(y)} 112v5" stroke="#fff" stroke-opacity=".3"/>`;
    const zone = `<rect x="${x(100)}" width="${10 * k}" height="${H}" style="fill:${TEAMS[home || o][1]}"/>${10 * k > 24 ? `<text class="ez" transform="translate(${x(105)} 90) rotate(90)" text-anchor="middle" dominant-baseline="central" style="font-size:${Math.min(26, 6.6 * k)}px">${T[home || o].name.toUpperCase()}</text>` : ''}`;
    const goal = `<path d="M${x(110) - 2} 72v32" stroke="#ffd84a" stroke-width="4"/>`, to = kick ? x(110) - 4 : x(end), y0 = 89;
    let line;
    if (kick) line = `<path class="air" d="M${back} ${y0}Q${(back + to) / 2} ${y0 - 34} ${to} 88"/>`;
    else if (how === 'pass' && air !== null) { const c = x(Math.min(end, los + air)), run = Math.abs(to - c) > 5; line = `<path class="air" d="M${back} ${y0}Q${(back + c) / 2} ${lane - (side === 2 ? -26 : 34)} ${c} ${lane}"/>${run ? `<path class="run" d="M${c} ${lane}C${c + (to - c) * .4} ${lane + (side ? -20 : 20)} ${c + (to - c) * .7} ${lane + (side ? 6 : -6)} ${to} ${lane - 4}"/><circle cx="${c}" cy="${lane}" r="4" fill="#fff"/>` : ''}`; if (!run) line += `<circle cx="${to}" cy="${lane}" r="6" fill="#ffd84a" stroke="#0e2417" stroke-width="2"/>`; else line += `<circle cx="${to}" cy="${lane - 4}" r="6" fill="#ffd84a" stroke="#0e2417" stroke-width="2"/>` }
    else line = `<path class="run" d="M${back} ${y0}C${x(los)} ${lane} ${x(los + gain * .5)} ${lane} ${to} ${lane}"/><circle cx="${to}" cy="${lane}" r="6" fill="#ffd84a" stroke="#0e2417" stroke-width="2"/>`;
    return `<span class="ga turf"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${g}${zone}<path d="M${x(los)} 0V${H}" stroke="#8fd0ff" stroke-width="2.5"/>${kick ? goal : ''}${line}</svg><span class="tag1">${badge(t, '', 1)}<em>${gain}<small>yards</small></em></span></span>`;
  };
  // How each team's chance of winning moved from kickoff to the end. Top is the home team.
  const curve = (g, big) => { const f = L.flow?.[g.id]; if (!f) return '';
    const w = big ? 720 : W, h = big ? 240 : H, pad = big ? 10 : 22, X = i => i / (f.length - 1) * w, Y = v => pad + (100 - v) / 100 * (h - 2 * pad), pts = f.map((v, i) => `${X(i).toFixed(1)} ${Y(v).toFixed(1)}`).join('L'), mid = Y(50), id = `${big ? 'b' : 's'}${g.id}`;
    const area = `M0 ${mid}L${pts}L${w} ${mid}Z`, marks = big ? [15, 30, 45].filter(m => m / 2 < f.length).map(m => Math.min(1, m / 2 / (f.length - 1)) * w) : [];
    return `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true"><clipPath id="u${id}"><rect width="${w}" height="${mid}"/></clipPath><clipPath id="d${id}"><rect y="${mid}" width="${w}" height="${h}"/></clipPath>${marks.map(m => `<path class="qt" d="M${m} 0V${h}"/>`).join('')}<path class="ar" style="${team2({ team: g.home })}" clip-path="url(#u${id})" d="${area}"/><path class="ar" style="${team2({ team: g.away })}" clip-path="url(#d${id})" d="${area}"/><path class="md" d="M0 ${mid}H${w}"/><path class="ln" d="M${pts}"/></svg>` };
  const flow = g => L.flow?.[g.id] ? `<span class="ga flow">${curve(g)}<span class="t1">${badge(g.home)}<b>${g.score[1]}</b></span><span class="t2">${badge(g.away)}<b>${g.score[0]}</b></span></span>` : '';
  const chart = g => { const f = L.flow?.[g.id]; if (!f) return '';
    return `<figure class="wp"><h2>Who was winning</h2><div>${curve(g, 1)}<b class="t1">${badge(g.home)}${T[g.home].name}</b><b class="t2">${badge(g.away)}${T[g.away].name}</b></div><p class="qs">${['1st', '2nd', '3rd', '4th', ...(f.length > 31 ? ['OT'] : [])].map((q, i) => `<span style="flex:${i < 4 ? 7.5 : f.length - 31}">${q}</span>`).join('')}</p><figcaption>Each team’s chance of winning from kickoff to the end.</figcaption></figure>` };
  // The top three in a category, as bars.
  const bars = rows => { const top = rows.slice(0, 3), m = top[0][2]; return `<span class="ga top3">${top.map(([t, name, v]) => `<span style="${team2({ team: t })}">${badge(t)}<span><b>${name}</b><i style="width:${Math.max(6, 100 * v / m)}%"></i></span><em>${v.toLocaleString('en-US')}</em></span>`).join('')}</span>` };
  // A few players' projections: floor to ceiling, with the projection marked.
  const ranges = list => { const hi = Math.max(...list.map(p => p.high)) * 1.04, x = v => 100 * Math.max(0, v) / hi; return `<span class="ga top3 rng">${list.map(p => `<span style="${team2(p)}">${badge(p.team)}<span><b>${last(p)}</b><i><u style="left:${x(p.low)}%;right:${100 - x(p.high)}%"></u><s style="left:${x(p.proj)}%"></s></i></span><em>${n1(p.proj)}</em></span>`).join('')}</span>` };
  // A real game photo of one of these people, or else of one of these teams.
  const all = Object.entries(typeof SCENES === 'object' ? SCENES : {}).map(([id, s]) => ({ id, ...s }));
  const scene = (ids, teams = []) => all.find(s => s.who?.some(i => ids.includes(i))) || teams.map(t => all.find(s => s.team === t)).filter(Boolean).sort((a, b) => aged(a) - aged(b))[0], aged = s => +s.what.slice(-4) < 2025;
  const shot = (s, big) => `<img class="scene" src="img/scenes/${s.id}${big ? '' : '-s'}.webp" alt="" ${s.pos ? `style="object-position:${s.pos}"` : ''} loading="${big ? 'eager' : 'lazy'}">`;
  const credit = s => `<p class="by">${s.what}. <a href="${s.page}">Photo: ${s.by}, ${s.license}</a></p>`;
  return { play, flow, chart, bars, ranges, scene, shot, credit };
};
