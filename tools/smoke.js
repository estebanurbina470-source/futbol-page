/* Open every kind of page with the data in js/ and fail on any error or hole: node tools/smoke.js [folder with index.html]
   The site changes with the clock, because games lock at kickoff, so each page is tried now and on the days ahead. */
const path = require('path');
const { chromium } = (() => { try { return require('playwright') } catch { return require('playwright-core') } })();
const url = 'file://' + path.resolve(process.argv[2] || '.', 'index.html');

(async () => {
  const browser = await chromium.launch(process.env.CHROME_CHANNEL ? { channel: process.env.CHROME_CHANNEL } : {}), bad = new Set(); let slowest = [0, 'none'];
  await Promise.all([0, 1, 3, 7].map(async days => {
    const page = await browser.newPage({ viewport: { width: 360, height: 740 } });
    page.on('pageerror', e => bad.add(`${e.message.split('\n')[0]} (${days} days ahead)`));
    await page.route(/^https?:/, r => r.abort());
    await page.addInitScript(ms => { const D = Date; window.Date = class extends D { constructor(...a) { a.length ? super(...a) : super(D.now() + ms) } static now() { return D.now() + ms } } }, days * 864e5);
    await page.goto(url);
    const { out, slow } = await page.evaluate(async full => {
      const out = [], teams = Object.keys(TEAMS), ids = Object.keys(PLAYERS), wait = () => new Promise(r => setTimeout(r, 5));
      const pages = ['home', 'play-' + BIG.id, 'scores-all', 'standings', 'playoffs', 'playoffs-season', 'playoffs-picture', 'standings-playoffs', 'standings-simulator', 'standings-conference', 'standings-league', 'news', ...(powerOf('BUF') ? ['power'] : []), 'injuries', 'injuries-reserve', ...teams.map(t => 'injuries-' + t.toLowerCase()), ...teams.map(t => 'news-' + t.toLowerCase()), 'more', 'stats', 'stats-passing', 'stats-rushing', 'stats-receiving', 'stats-defense', 'stats-kicking', 'stats-teams', 'stats-coaches', 'teams', 'fantasy', 'rankings', 'rankings-te', 'matchups', 'team', 'leagues', 'about',
        ...LEAGUE.games.map(g => 'scores-' + g[0]).filter((x, i, a) => a.indexOf(x) === i), ...teams.flatMap(t => ['', '/schedule', '/roster', '/stats'].map(k => 'team-' + t.toLowerCase() + k)), ...teams.map(t => 'coach-' + t.toLowerCase()), ...(full ? ids : ids.slice(0, 12)).flatMap(i => [`player-${i}/season`, `player-${i}/fantasy`])];
      // A file that is fetched when its page opens gets 20 seconds. On GitHub's machine one now and then takes several. The slowest is printed at the end.
      let slow = [0, 'none'];
      const loaded = async text => { const start = performance.now(); do await wait(); while (text.test(document.querySelector('#page').innerText) && performance.now() - start < 2e4); const s = (performance.now() - start) / 1e3; if (s > slow[0]) slow = [s, location.hash] };
      const look = name => { const el = document.querySelector('#page'), t = el.innerText;
        if (t.length < 150) out.push(`${name} is empty`);
        if (/\bNaN\b|undefined|\bnull\b|Infinity/.test(t)) out.push(`${name} shows a hole`);
        if (document.documentElement.scrollWidth > innerWidth) out.push(`${name} is too wide`) };
      for (const p of pages) { location.hash = p; await wait(); look(p) }
      // Everyone on a roster, opened from his team's page. On the other days a few from each team.
      for (const t of teams) {
        location.hash = 'team-' + t.toLowerCase() + '/roster'; await wait(); const l = [...document.querySelectorAll('.mates a')].map(a => a.hash.slice(1)); if (l.length < 44) out.push(`the roster of ${t} has ${l.length} players`);
        for (const p of full ? l : l.filter((_, i) => i % 23 === 0)) { location.hash = p; await loaded(/Loading his numbers/); look(p); if (/could not load|Loading his|not found/.test(document.querySelector('#page').innerText)) out.push(`${p} did not load`) }
      }
      // The report on every finished game. On the other days a few, and the games still to come.
      for (const g of LEAGUE.games.filter((g, i) => full ? 1 : i % 40 === 0 || g.length < 7)) {
        const id = `${LEAGUE.season}_${String(g[0]).padStart(2, '0')}_${g[4]}_${g[5]}`; location.hash = 'game-' + id; await loaded(/Loading the report/); look('the game ' + id);
        if (g.length > 6 && !document.querySelector('.drives')) out.push(`${id} has no report`) }
      // The simulator counts seeds by itself, so it has to agree with the standings. Then play the season out twice.
      const odds = makeOdds(LEAGUE), own = odds.seeds(...odds.scores(() => null)).map(l => l.map(i => odds.ID[i]).join());
      if (own[0] !== LEAGUE.seeds.AFC.join() || own[1] !== LEAGUE.seeds.NFC.join()) out.push('the simulator and the standings disagree on the seeds');
      location.hash = 'standings-simulator'; await wait(); if (document.querySelector('#sim')) { document.querySelector('.duels button:not(:disabled)').click(); for (let i = 0; i < 2; i++) { document.querySelector('[data-do=simrest]').click(); look('the simulated season'); if (!document.querySelector('.champ')) out.push('the simulator found no champion') } document.querySelector('[data-do=simclear]').click(); look('the simulator after starting over') }
      // The quick bracket: tap the first team of every open game until there is a champion. Then the front page must know him.
      location.hash = 'playoffs'; await wait(); if (document.querySelector('#sim .sides2')) { for (let i = 0; i < 20 && !document.querySelector('.champ'); i++) document.querySelector('.duels li:not(:has([aria-pressed=true])) button')?.click(); look('the finished bracket'); if (!document.querySelector('.champ')) out.push('the bracket found no champion'); location.hash = 'home'; await wait(); if (!/winning the Super Bowl/.test(document.querySelector('.promo').innerText)) out.push('home does not know the bracket'); location.hash = 'playoffs'; await wait(); document.querySelector('[data-do=simclear]').click(); look('the empty bracket') }
      // Every link inside the site has to open a page of its own, not fall back to home.
      for (const p of ['home', 'news', 'injuries', 'injuries-reserve', 'more', 'playoffs', 'playoffs-picture', 'standings', 'stats', 'teams', 'team-det', 'fantasy', 'scores-all']) { location.hash = p; await wait(); const to = [...new Set([...document.querySelectorAll('a[href^="#"]')].map(a => a.hash.slice(1)))]; for (const h of to) { location.hash = h; await new Promise(r => setTimeout(r)); if (h && h !== 'home' && document.querySelector('#page').className === 'home') out.push(`${p} links to ${h}, which does not exist`) } }
      for (const t of full ? teams : teams.slice(0, 6)) { location.hash = 'team-' + t.toLowerCase(); await wait(); document.querySelector('[data-do=fav]')?.click(); location.hash = 'home'; await wait(); document.querySelector('[data-do=news][data-b=team]').click(); look('home for ' + t); if (!document.querySelector('.mine1')) out.push('no team on home for ' + t) }
      return { out, slow };
    }, days === 0);
    out.forEach(x => bad.add(`${x} (${days} days ahead)`)); if (slow[0] > slowest[0]) slowest = slow;
  }));
  if (!bad.size && process.env.FACTS) {
    const page = await browser.newPage(); await page.route(/^https?:/, r => r.abort()); await page.goto(url);
    require('fs').writeFileSync(process.env.FACTS, JSON.stringify(await page.evaluate(() => siteFacts()), null, 1) + '\n');
  }
  await browser.close();
  console.log(bad.size ? [`${bad.size} problems on the pages:`, ...[...bad].slice(0, 20)].join('\n') : `Every page opens. Slowest file: ${slowest[0].toFixed(1)} s, ${slowest[1]}`);
  process.exit(bad.size ? 1 : 0);
})();
