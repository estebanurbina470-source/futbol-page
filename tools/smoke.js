/* Open every kind of page with the data in js/ and fail on any error or hole: node tools/smoke.js [folder with index.html]
   The site changes with the clock, because games lock at kickoff, so each page is tried now and on the days ahead. */
const path = require('path');
const { chromium } = (() => { try { return require('playwright') } catch { return require('playwright-core') } })();
const url = 'file://' + path.resolve(process.argv[2] || '.', 'index.html');

(async () => {
  const browser = await chromium.launch(process.env.CHROME_CHANNEL ? { channel: process.env.CHROME_CHANNEL } : {}), bad = new Set();
  await Promise.all([0, 1, 3, 7].map(async days => {
    const page = await browser.newPage({ viewport: { width: 360, height: 740 } });
    page.on('pageerror', e => bad.add(`${e.message.split('\n')[0]} (${days} days ahead)`));
    await page.route(/^https?:/, r => r.abort());
    await page.addInitScript(ms => { const D = Date; window.Date = class extends D { constructor(...a) { a.length ? super(...a) : super(D.now() + ms) } static now() { return D.now() + ms } } }, days * 864e5);
    await page.goto(url);
    const out = await page.evaluate(async full => {
      const out = [], teams = Object.keys(TEAMS), ids = Object.keys(PLAYERS), wait = () => new Promise(r => setTimeout(r, 5));
      const pages = ['home', 'scores-all', 'standings', 'standings-playoffs', 'stats', 'stats-teams', 'teams', 'fantasy', 'rankings', 'rankings-te', 'matchups', 'team', 'leagues', 'about',
        ...LEAGUE.games.map(g => 'scores-' + g[0]).filter((x, i, a) => a.indexOf(x) === i), ...teams.map(t => 'team-' + t.toLowerCase()), ...(full ? ids : ids.slice(0, 12)).flatMap(i => [`player-${i}/season`, `player-${i}/fantasy`])];
      const look = name => { const el = document.querySelector('#page'), t = el.innerText;
        if (t.length < 150) out.push(`${name} is empty`);
        if (/\bNaN\b|undefined|\bnull\b|Infinity/.test(t)) out.push(`${name} shows a hole`);
        if (document.documentElement.scrollWidth > innerWidth) out.push(`${name} is too wide`) };
      for (const p of pages) { location.hash = p; await wait(); look(p) }
      for (const t of full ? teams : teams.slice(0, 6)) { location.hash = 'team-' + t.toLowerCase(); await wait(); document.querySelector('[data-do=fav]')?.click(); location.hash = 'home'; await wait(); look('home for ' + t); if (!document.querySelector('.own')) out.push('no team on home for ' + t) }
      return out;
    }, days === 0);
    out.forEach(x => bad.add(`${x} (${days} days ahead)`));
  }));
  if (!bad.size && process.env.FACTS) {
    const page = await browser.newPage(); await page.route(/^https?:/, r => r.abort()); await page.goto(url);
    require('fs').writeFileSync(process.env.FACTS, JSON.stringify(await page.evaluate(() => siteFacts()), null, 1) + '\n');
  }
  await browser.close();
  console.log(bad.size ? [`${bad.size} problems on the pages:`, ...[...bad].slice(0, 20)].join('\n') : 'Every page opens');
  process.exit(bad.size ? 1 : 0);
})();
