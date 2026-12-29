/* The big play alert: a red bar over the scores, and a page where the play runs again in 3D. The field and the players are in js/replay.js, with the players in js/players.js, fetched when the page opens.
   The alert shows only while its week is the last finished one. Its words never suggest a game that is still going on. */
const BIG = {
  id: '2026_16_HOU_PHI', week: 16, team: 'HOU', foe: 'PHI',
  short: 'Harrison’s 29-yard TD beats the Eagles', alert: 'Stroud finds Harrison for 29 yards to beat the Eagles with 0:55 left', result: 'Texans 17, Eagles 13. Final',
  title: 'Stroud rolls right, Harrison wins it in the corner', lead: 'Down three with 55 seconds left, C.J. Stroud left the pocket and threw to the back right corner of the end zone. Marvin Harrison Jr. beat Mac McWilliams by a step and slid in bounds.',
  score: { before: [10, 13], after: [16, 13], at: 8.75 }, down: '1st & 10', quarter: '4th',
  facts: [['Win probability', '45%', '72%'], ['Score', '10-13', '16-13'], ['Game clock', '0:55', '0:46']], names: ['Texans', 'Eagles'],
  // Seconds from the snap, a short line for the picture, and what is known about the moment.
  steps: [[-3, '1st and 10 at the Eagles 29', 'The Texans trail 13-10. A man goes in motion and Stroud is under center.'], [0, 'Stroud drops back', 'The Eagles rush four and keep seven in coverage.'], [2.5, 'He leaves the pocket to his right', 'The first look is not there, so the play goes off script.'], [5.2, 'He throws on the run', 'The ball goes to the back right corner of the end zone.'], [7.2, 'Harrison has a step on McWilliams', 'He is alone with Mac McWilliams, who is close behind him.'], [7.9, 'Sliding catch, shin down in bounds', 'Harrison goes to the ground with the ball.'], [8.75, 'Touchdown, Texans', 'They lead with 46 seconds left and win 17-13.']],
};
const makeBig = ({ $, NFL, calm }) => {
  const live = () => NFL.show === BIG.week, own = id => live() && id === BIG.id, link = `#play-${BIG.id}`, bar = $('#alert'), dark = t => NFL.badge(t, '', 1);
  const PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.500v15l13-7.500z"/></svg>', STOP = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4.500h4.500v15H6zM13.500 4.500H18v15h-4.500z"/></svg>', AGAIN = '<svg viewBox="0 0 24 24" class="ln1" aria-hidden="true"><path d="M5 5v5h5M5.500 10a7.500 7.500 0 1 1-1 5"/></svg>';
  let gone = false, rep = null, turn = 0, view = 'tv', slow = false;

  /* ---------- The alert ---------- */
  function alert(first) {
    if (gone || !live()) { bar.hidden = true; return }
    if (first) {
      bar.innerHTML = `<a href="${link}"><b class="tab">Big play alert</b>${dark(BIG.team)}<span class="tx"><i>Big play alert</i><b><span class="long">${BIG.alert}</span><span class="brief1">${BIG.short}</span></b><small>${BIG.result}</small></span><span class="go1">${PLAY}<span>Watch<span class="long"> the play</span></span></span></a><button data-do="hush" aria-label="Close the big play alert"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>`;
      if (!calm && !location.hash.startsWith('#play')) { // one red sweep over the scores, then it folds up into the bar
        const f = Object.assign(document.createElement('div'), { id: 'flash', innerHTML: '<b>Big play alert</b>' }); f.setAttribute('aria-hidden', true); document.body.prepend(f); bar.classList.add('in'); f.addEventListener('animationend', e => { if (e.target === f) f.remove() }); setTimeout(() => f.remove(), 4000) }
    }
    bar.hidden = location.hash.startsWith('#play');
  }
  const hush = () => { gone = true; alert(); $('#brand').focus({ preventScroll: true }) };

  /* ---------- The page ---------- */
  const VIEWS = [['tv', 'Broadcast'], ['qb', 'Behind Stroud'], ['top', 'From above']], P = [-3, 12];
  const page = () => `<div class="w play1">
    <div id="stage" class="tv" role="group" aria-label="Animated replay of the play"><p class="wait" role="status">Setting up the field</p>
      <div class="bug" aria-hidden="true"><span>${dark(BIG.team)}<b data-s="0">${BIG.score.before[0]}</b></span><span>${dark(BIG.foe)}<b data-s="1">${BIG.score.before[1]}</b></span><em>${BIG.quarter} <i>0:55</i></em></div>
      <p class="say" aria-hidden="true"></p><div class="td1" aria-hidden="true"><b>Touchdown</b><span>${BIG.names[0]} ${BIG.score.after.join('-')}</span></div></div>
    <div class="ctl"><button data-do="replay" class="pl" aria-label="Pause">${STOP}</button><input id="scrub" type="range" min="${P[0]}" max="${P[1]}" step="0.05" value="${P[0]}" aria-label="Moment of the play"><button data-do="pace" class="sp" aria-pressed="${slow}">Slow</button>
      <div class="tabs3" role="group" aria-label="Camera">${VIEWS.map(([k, n]) => `<button data-do="cam" data-b="${k}" aria-pressed="${k === view}">${n}</button>`).join('')}</div></div>
    <div class="under"><section><p class="kick"><b>Big play</b>Week ${BIG.week}. ${BIG.result}</p><h1>${BIG.title}</h1><p class="lead">${BIG.lead}</p><ol class="beats">${BIG.steps.map(([t, h, x], i) => `<li><button data-do="beat" data-b="${t}"><b>${h}</b><small>${x}</small></button></li>`).join('')}</ol></section>
      <aside><h2>What it changed</h2><dl>${BIG.facts.map(([n, a, b]) => `<div><dt>${n}</dt><dd><s>${a}</s><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6"/></svg><b>${b}</b></dd></div>`).join('')}</dl><a class="btn go" href="#game-${BIG.id}">Full game report</a>
      <h2>How it was rebuilt</h2><p class="note">On record: the spot, the man in motion, four rushers, the roll to the right, McWilliams in coverage and the sliding catch in the back right corner. The routes and steps in between are drawn by us, so this is not player tracking. Players without a number are not identified in the data.</p><p class="note">This is an animation, not footage. The players are 3D figures and are not meant to look like the real men, so their faces stay behind dark visors.</p><p class="note">Sources: nflverse play-by-play (CC BY 4.0), FTN Data via nflverse (CC BY-SA 4.0), and the game reports of the <a href="https://www.philadelphiaeagles.com/news/game-recap-texans-vs-eagles-nfl-week-16-2026-thursday-night-football-christmas-eve">Eagles</a> and <a href="https://www.foxsports.com/articles/nfl/stroud-connects-with-harrison-to-rally-texans-past-eagles-1713-in-rainy-philly">Fox Sports</a>. The body is based on MakeHuman (CC0). The running comes from motion capture: the data used in this project was obtained from <a href="http://mocap.cs.cmu.edu">mocap.cs.cmu.edu</a>, and the database was created with funding from NSF EIA-0196217.</p></aside></div></div>`;
  const got = {}, fetchJs = src => got[src] ??= new Promise((ok, no) => document.head.append(Object.assign(document.createElement('script'), { src, onload: ok, onerror: () => { delete got[src]; no(Error(src)) } })));
  function tick(t) {
    const st = $('#stage'); if (!st) return; const i = BIG.steps.findLastIndex(s => t >= s[0] - .01), scored = t >= BIG.score.at, end = t >= P[1] - .02, on = rep?.playing, b = $('.ctl .pl');
    const set = (el, k, v) => { if (el[k] !== v) el[k] = v };
    set(st.querySelector('.say'), 'textContent', scored ? '' : BIG.steps[Math.max(0, i)][1]); set(st.querySelector('.bug i'), 'textContent', `0:${rep ? rep.P.clock(t) : 55}`); set(st.querySelector('[data-s="0"]'), 'textContent', String((scored ? BIG.score.after : BIG.score.before)[0]));
    st.classList.toggle('scored', scored); st.classList.toggle('td', t >= BIG.score.at + .25 && t < 11.4);
    const mode = on ? 'Pause' : end ? 'Watch again' : 'Play'; if (b.getAttribute('aria-label') !== mode || !b.dataset.set) { b.dataset.set = 1; b.setAttribute('aria-label', mode); b.innerHTML = on ? STOP : end ? AGAIN : PLAY }
    const s = $('#scrub'); if (document.activeElement !== s || on) s.value = t; s.style.setProperty('--p', `${(t - P[0]) / (P[1] - P[0]) * 100}%`); s.setAttribute('aria-valuetext', BIG.steps[Math.max(0, i)][1]);
    document.querySelectorAll('.beats li').forEach((li, k) => li.classList.toggle('on', k === i));
  }
  const leave = () => { turn++; rep?.close(); rep = null };
  async function mount() {
    const mine = turn, st = $('#stage'); if (!st) return;
    try {
      await Promise.all(['js/vendor/three-188.js', 'js/vendor/player-1.js', $('#playersjs').getAttribute('href')].map(fetchJs)); await fetchJs($('#replayjs').getAttribute('href')); await Promise.race([document.fonts?.load('800 40px Archivo'), new Promise(r => setTimeout(r, 1500))]).catch(() => {});
      if (mine !== turn || !st.isConnected) return;
      rep = makeReplay(st, BIG.id, { onTick: tick, still: window.FILM }); st.querySelector('.wait').remove(); rep.look(view); rep.pace(slow ? .4 : 1); if (window.FILM) window.FILM = rep; else if (!calm) rep.play(); else tick(rep.t);
    } catch (e) { // no 3D on this device, or the files did not arrive: the drawn play still tells it
      if (mine !== turn || !st.isConnected) return; rep = null; st.className = 'flat'; st.innerHTML = `${NFL.drawn()}<p>The animation could not start on this device. This is the same play, drawn.</p>`; $('.ctl').hidden = true; document.querySelectorAll('.beats button').forEach(b => { b.disabled = true });
    }
  }
  const act = { hush, replay: () => rep && (rep.playing ? rep.pause() : rep.play()), pace: b => { slow = !slow; b.setAttribute('aria-pressed', slow); rep?.pace(slow ? .4 : 1) },
    cam: b => { view = b.dataset.b; $('#stage').className = $('#stage').className.replace(/\b(tv|qb|top)\b/, view); document.querySelectorAll('.tabs3 button').forEach(x => x.setAttribute('aria-pressed', x === b)); rep?.look(view) },
    beat: b => { if (!rep) return; rep.seek(+b.dataset.b); $('#stage').scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' }); if (!calm) rep.play() } };
  document.addEventListener('input', e => { if (e.target.id === 'scrub' && rep) { rep.pause(); rep.seek(+e.target.value) } });
  return { alert, page, mount, leave, act, own, link, live };
};
