/* Mark who has clinched and who is out, in js/league.js: node tools/clinch.js
   z: won the division, x: sure of the playoffs, e: out. First by records alone, which is certain. What tiebreakers decide is
   tried in many made-up endings, all with the worst (or best) luck for the team: a team is marked only if none of them says otherwise. */
const fs = require('fs'), path = require('path');
const js = path.join(__dirname, '..', 'js') + '/';
const makeOdds = new Function(fs.readFileSync(js + 'sim.js', 'utf8').split('/* ---------- The page')[0] + ';return makeOdds')();

function marks(L, tries = 12000, SPOTS = 7) {
  const o = makeOdds(L, SPOTS), { ID, G } = o, [HS, AS] = o.scores(() => null), open = G.flatMap((_, k) => HS[k] < 0 ? [k] : []), out = {};
  if (open.length > 112) return out; // before the last seven weeks nothing is worth the time
  let seed = 7; const u = () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 };
  const now = ID.map(() => 0), left = ID.map(() => 0);
  G.forEach((g, k) => { if (HS[k] < 0) { left[g.h]++; left[g.a]++ } else if (HS[k] > AS[k]) now[g.h]++; else if (AS[k] > HS[k]) now[g.a]++; else { now[g.h] += .5; now[g.a] += .5 } });
  const div = ID.map(t => L.teams[t].div), inDiv = {}; div.forEach((d, i) => (inDiv[d] ||= []).push(i));
  const near = open.length <= 64; // endings are tried in the last four weeks only; before that there are too many
  // One made-up ending. Every try favors other teams, and half of them the whole conference (or the other one), so rare endings come up too. A few games end in a tie.
  const ending = (t, win) => { const push = u() < .5 ? 0 : (win ? -1 : 1) * 40 * u(), like = ID.map((_, i) => (u() - .5) * (u() < .5 ? 40 : 8) + (div[i][0] === div[t][0] ? push : 0)); for (const k of open) { const g = G[k];
    let m = g.h === t ? (win ? 1 : -1) * (1 + 30 * u() | 0) : g.a === t ? (win ? -1 : 1) * (1 + 30 * u() | 0) : u() < .06 ? 0 : Math.round(like[g.h] - like[g.a] + 20 * (u() - .5)) || 1;
    AS[k] = Math.max(0, -m) + (24 * u() | 0); HS[k] = AS[k] + m } return o.seeds(HS, AS, SPOTS)[div[t][0] === 'A' ? 0 : 1].slice(0, SPOTS).indexOf(t) };
  ID.forEach((id, t) => {
    const low = now[t], high = now[t] + left[t], own = inDiv[div[t]].filter(i => i !== t);
    const others = keep => Object.values(inDiv).filter(l => div[l[0]][0] === div[t][0]).reduce((n, l) => n + Math.max(0, l.filter(i => i !== t && keep(i)).length - 1), 0); // teams ahead that did not win their division
    let z = own.every(i => now[i] + left[i] < low), x = z || others(i => now[i] + left[i] >= low) < SPOTS - 4, e = own.some(i => now[i] > high) && others(i => now[i] > high) >= SPOTS - 4;
    if (near && !e && !z) { z = true; const sure = x; x = true; for (let n = 0; n < tries && (z || x && !sure); n++) { const s = ending(t, false); if (s < 0 || s > 3) z = false; if (s < 0) x = false } if (sure && !x) throw Error(`${id}: the records and the endings disagree`); x ||= sure }
    if (near && !e && !x) { e = true; for (let n = 0; n < tries && e; n++) if (ending(t, true) >= 0) e = false }
    if (z || x || e) out[id] = z ? 'z' : x ? 'x' : 'e';
  });
  return out;
}
module.exports = { marks };
if (require.main === module) {
  const f = js + 'league.js', src = fs.readFileSync(f, 'utf8'), L = new Function(src + ';return LEAGUE')(), t0 = Date.now(), m = marks(L);
  fs.writeFileSync(f, src.replace(/^  "marks": .*\n/m, '').replace(/^  "seeds": /m, `  "marks": ${JSON.stringify(m)},\n$&`));
  console.log('Clinched or out:', Object.entries(m).map(x => x.join(' ')).join(', ') || 'nobody yet', `(${((Date.now() - t0) / 1e3).toFixed(1)} s)`);
}
