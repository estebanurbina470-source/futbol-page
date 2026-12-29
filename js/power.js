/* The weekly power rankings page, #power. The rankings are in powerlist.js. An edition that is not live shows only where window.DRAFT is set, on a preview. */
const POWERS = POWER.editions.filter(e => e.live || window.DRAFT);
// Where a team ranks now, where it ranked the week before (null in the first edition), and what was written about it.
const powerOf = t => { const i = POWERS[0]?.teams.findIndex(x => x[0] === t) ?? -1; if (i < 0) return null; const [, rec, blurb, take = ''] = POWERS[0].teams[i], j = POWERS[1]?.teams.findIndex(x => x[0] === t) ?? -1; return { rank: i + 1, last: j < 0 ? null : j + 1, week: POWERS[0].week, rec, blurb, take } };
const makePower = ({ esc, team2, crumbs, PLAYERS, NFL }) => {
  const nb = s => s.replace(/\d+-\d+(-\d+)?/g, '<span class="nb">$&</span>');
  // The first mention of one of the team's players links to his page.
  const rich = (text, t) => { let s = esc(text); for (const p of Object.values(PLAYERS).filter(p => p.team === t)) { const n = esc(p.name.replace(/'/g, '’')); if (s.includes(n)) s = s.replace(n, `<a href="#player-${p.id}/season">${n}</a>`) } return nb(s) };
  const move = (i, t, old) => { const j = old ? old.teams.findIndex(x => x[0] === t) : -1; if (j < 0) return ''; const d = j - i; return `<small class="${d > 0 ? 'pos' : d < 0 ? 'neg' : ''}">${d ? `${d > 0 ? 'Up' : 'Down'} ${Math.abs(d)}` : 'Same'}</small>` };
  const next = (t, w) => { const g = NFL.games(w + 1).find(g => g.away === t || g.home === t); return g ? `Week ${w + 1}: ${g.home === t ? 'vs' : 'at'} ${NFL.name(g.home === t ? g.away : g.home)}` : '' };
  return week => {
    const k = Math.max(0, POWERS.findIndex(e => e.week === +week)), e = POWERS[k], old = POWERS[k + 1];
    return crumbs('Power rankings', `${e.live ? '' : 'Draft, not published. '}After Week ${e.week}. ${POWER.by ? `By ${POWER.by}, ` : ""}${e.date}`) + `<div class="w allw"><ol class="pow">${e.teams.map(([t, rec, blurb, take], i) => `<li id="pow-${t}"><strong>${i + 1}${move(i, t, old)}</strong>
      <a class="who1" href="#team-${t.toLowerCase()}"><span class="club" style="${team2({ team: t })}" aria-hidden="true">${crestOf(t)}</span><span><b>${NFL.name(t)}</b><small>${rec}</small></span></a>
      <div><p>${rich(blurb, t)}</p>${take ? `<blockquote><b>${POWER.by || "The author"}’s take</b>${esc(take)}</blockquote>` : ''}<small>${next(t, e.week)}</small></div></li>`).join('')}</ol>
      ${POWERS.length > 1 ? `<div class="row">${POWERS.filter(x => x !== e).map(x => `<a class="btn" href="#power-${x.week}">After Week ${x.week}</a>`).join('')}</div>` : ''}
      <p class="note">The order starts from record, betting lines, results and EPA per play, with recent games counting more. A few teams are then moved by judgment. Data: nflverse (CC BY 4.0).</p></div>`;
  };
};
