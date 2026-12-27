/* Sample data. Replace this file with a licensed match-data feed.
   Everything the pages show is read through the DATA object at the bottom. */
const DATA = (() => {
  // id: [name, strength 1-10, shirt pattern, colour 1, colour 2]
  const EN = {
    ars: ['Arsenal', 9, 'sleeves', '#db1f2f', '#fff'], avl: ['Aston Villa', 7, 'sleeves', '#7a1f3d', '#9cc7ea'],
    bou: ['Bournemouth', 6, 'stripes', '#d3202f', '#1b1b1f'], bre: ['Brentford', 5, 'stripes', '#d3202f', '#fff'],
    bha: ['Brighton', 6, 'stripes', '#1c57b8', '#fff'], che: ['Chelsea', 8, 'solid', '#1f45a5', '#fff'],
    cov: ['Coventry City', 3, 'solid', '#8fc9ec', '#fff'], cry: ['Crystal Palace', 6, 'stripes', '#1c4da8', '#c9243f'],
    eve: ['Everton', 5, 'solid', '#1f4aa8', '#fff'], ful: ['Fulham', 5, 'solid', '#fff', '#1b1b1f'],
    hul: ['Hull City', 2, 'stripes', '#f0a02c', '#1b1b1f'], ips: ['Ipswich Town', 3, 'sleeves', '#2450a8', '#fff'],
    lee: ['Leeds United', 4, 'solid', '#fff', '#22408f'], liv: ['Liverpool', 9, 'solid', '#c4142b', '#fff'],
    mci: ['Manchester City', 9, 'solid', '#84c0e8', '#1d2f5c'], mun: ['Manchester United', 7, 'solid', '#d0202c', '#1b1b1f'],
    new: ['Newcastle', 7, 'stripes', '#1b1b1f', '#fff'], nfo: ['Nottingham Forest', 5, 'solid', '#cf1f2e', '#fff'],
    sun: ['Sunderland', 4, 'stripes', '#d3202f', '#fff'], tot: ['Tottenham', 6, 'solid', '#fff', '#1b2350'] };
  const ES = {
    ala: ['Alavés', 4, 'stripes', '#2354b0', '#fff'], ath: ['Athletic Club', 7, 'stripes', '#d3202f', '#fff'],
    atm: ['Atlético Madrid', 8, 'stripes', '#cc2434', '#fff'], bar: ['Barcelona', 10, 'stripes', '#1c3f93', '#a31a3e'],
    cel: ['Celta Vigo', 6, 'solid', '#93cdee', '#fff'], dep: ['Deportivo', 4, 'stripes', '#2a5fc0', '#fff'],
    elc: ['Elche', 4, 'hoop', '#fff', '#1b7a45'], esp: ['Espanyol', 5, 'stripes', '#2461b8', '#fff'],
    get: ['Getafe', 4, 'solid', '#2450a8', '#fff'], lev: ['Levante', 3, 'stripes', '#24408f', '#a5223f'],
    mlg: ['Málaga', 3, 'stripes', '#6fb4e6', '#fff'], osa: ['Osasuna', 5, 'solid', '#c21f2f', '#1b2350'],
    rac: ['Racing Santander', 3, 'solid', '#fff', '#1b7a45'], ray: ['Rayo Vallecano', 5, 'sash', '#fff', '#d3202f'],
    bet: ['Real Betis', 7, 'stripes', '#1b8a4a', '#fff'], rma: ['Real Madrid', 10, 'solid', '#fff', '#3b3f8f'],
    rso: ['Real Sociedad', 6, 'stripes', '#2558b0', '#fff'], sev: ['Sevilla', 5, 'solid', '#fff', '#c8202f'],
    val: ['Valencia', 5, 'solid', '#fff', '#1b1b1f'], vil: ['Villarreal', 7, 'solid', '#f5d934', '#1d4f9c'] };
  const PE = {
    uni: ['Universitario', 8, 'solid', '#f6ecd0', '#a8152c'], mel: ['Melgar', 7, 'halves', '#c8152d', '#1b1b1f'],
    ali: ['Alianza Lima', 8, 'stripes', '#17357f', '#fff'], cri: ['Sporting Cristal', 8, 'solid', '#7cc7ee', '#fff'],
    cie: ['Cienciano', 7, 'solid', '#d3202f', '#fff'], cus: ['Cusco FC', 7, 'solid', '#e0ad2b', '#1b1b1f'],
    gar: ['Deportivo Garcilaso', 5, 'hoop', '#5fb4e5', '#fff'], hua: ['Sport Huancayo', 5, 'solid', '#b8142a', '#1b1b1f'],
    adt: ['ADT', 5, 'solid', '#9ad4ef', '#17357f'], cha: ['Los Chankas', 5, 'hoop', '#8c1830', '#fff'],
    aas: ['Alianza Atlético', 5, 'sash', '#fff', '#5b3a94'], gra: ['Atlético Grau', 5, 'sash', '#fff', '#c8152d'],
    man: ['Carlos Mannucci', 4, 'halves', '#1f4aa8', '#c8152d'], usm: ['San Martín', 4, 'hoop', '#fff', '#c8152d'],
    boy: ['Sport Boys', 4, 'solid', '#f28db8', '#1b1b1f'], com: ['Comerciantes Unidos', 3, 'stripes', '#c8152d', '#1f4aa8'],
    jpi: ['Juan Pablo II', 3, 'solid', '#f3cf2e', '#17357f'], moq: ['CD Moquegua', 3, 'halves', '#7b1c3a', '#fff'] };

  // This week's matches: home, away, day (0 = today), kick-off, state, minute, goals [minute, side, shirt no., 'pen' if a penalty], yellow cards, red cards
  const leagues = {
    pl: { name: 'Premier League', country: 'England', teams: EN, round: 27, top: 4, down: 3, detail: true,
      names: 'Harlow Whitcombe Pryce Ellery Stanton Marlowe Ashby Thorne Okonjo Bexley Carrick Dunmore Fenwick Garrow Holtby Ingram Keaton Lockwood Mercer Norwood Asante Penrose Quill Radley Selby Tolland Umber Vance Wexford Yarrow',
      now: [['mci','ars',0,'15:00','live',62,[[18,0,9],[44,1,11],[71,1,9],[88,0,10]],[[33,1,5],[57,0,6]]],
        ['new','bha',0,'14:45','live',78,[[9,0,9],[52,0,11],[83,1,10]],[[45,1,2]]],
        ['bou','cry',0,'12:30','fin',90,[[12,1,9],[40,0,10],[58,1,11,'pen'],[84,1,9]],[[30,0,3]],[[66,0,5]]],
        ['ful','eve',-1,'20:00','fin',90,[],[[38,0,5],[71,1,3]]],
        ['tot','avl',0,'17:30','pre',0,[],[]], ['che','lee',0,'20:00','pre',0,[],[]],
        ['liv','nfo',1,'14:00','pre',0,[],[]], ['bre','ips',1,'14:00','pre',0,[],[]], ['mun','cov',1,'16:30','pre',0,[],[]],
        ['sun','hul',2,'20:00','pre',0,[],[]]] },
    ll: { name: 'LaLiga', country: 'Spain', teams: ES, round: 25, top: 4, down: 3, detail: true,
      names: 'Aldana Barrenechea Cifuentes Daroca Echarri Funes Garmendia Huerta Iriarte Jarque Lizarraga Montiel Nogueras Olmedo Pastrana Quiroga Rebolledo Salinas Tejada Urrutia Valdivieso Yanes Zubiri Berrocal Cordero Espejo Galindo Landa Murga Peralta',
      now: [['bar','atm',0,'15:45','live',34,[[21,1,9],[49,0,7],[76,0,9,'pen']],[[27,0,4],[61,1,8]],[[75,1,5]]],
        ['ray','elc',0,'13:00','fin',90,[[23,0,9],[51,1,10],[80,0,7]],[[66,1,4]]],
        ['get','osa',-1,'20:00','fin',90,[[67,1,9]],[[52,0,6]]],
        ['bet','val',0,'17:30','pre',0,[],[]], ['cel','lev',0,'18:30','pre',0,[],[]], ['rma','vil',0,'20:00','pre',0,[],[]],
        ['ath','rso',1,'15:15','pre',0,[],[]], ['sev','mlg',1,'17:30','pre',0,[],[]], ['esp','rac',1,'20:00','pre',0,[],[]],
        ['ala','dep',2,'20:00','pre',0,[],[]]] },
    pe: { name: 'Liga 1', country: 'Peru', teams: PE, round: 5, top: 0, down: 0, detail: false,
      names: 'Quispe Rojas Huamán Salazar Paredes Cárdenas Mendoza Chávez Vílchez Aguirre Tello Campos Ríos Zegarra Ponce Luján Arce Benites Cáceres Durand Espino Farfán Gálvez Hidalgo Injante Jara Ledesma Montes Navarro Ochoa',
      now: [['uni','mel',0,'15:05','live',57,[[14,1,9],[39,0,11],[74,0,9]],[[20,1,6]],[[48,1,4]]],
        ['usm','hua',0,'13:00','fin',90,[[12,1,9],[40,0,10],[58,1,11]],[[30,0,3]]],
        ['cie','adt',-1,'20:00','fin',90,[[23,0,9],[51,1,10],[80,0,7]],[[66,1,4]]],
        ['man','boy',-1,'18:00','fin',90,[],[[38,0,5]]],
        ['ali','gar',0,'20:00','pre',0,[],[]], ['aas','gra',0,'18:00','pre',0,[],[]],
        ['cri','cha',1,'15:30','pre',0,[],[]], ['cus','jpi',1,'13:00','pre',0,[],[]], ['moq','com',2,'19:00','pre',0,[],[]]] } };

  const TODAY = new Date(2027, 1, 20);
  const friends = [['Lucy', 31], ['Renzo', 29], ['Marcel', 26], ['Diego', 22]];

  // Repeatable pseudo-random numbers, so every visit shows the same season
  const rnd = seed => { let h = 2166136261; for (const c of String(seed)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; h = Math.imul(h, 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296 };
  const poisson = (l, seed) => { let u = rnd(seed), k = 0, p = Math.exp(-l), s = p; while (u > s && k < 9) { k++; p *= l / k; s += p } return k };

  // Shorter names for tight spaces
  const SHORT = { mci: 'Man City', mun: 'Man United', nfo: 'Forest', cry: 'Palace', cov: 'Coventry', hul: 'Hull', ips: 'Ipswich', lee: 'Leeds', avl: 'Villa', atm: 'Atlético', rac: 'Racing', ray: 'Rayo', rso: 'Sociedad', bet: 'Betis', gar: 'Garcilaso', cri: 'Cristal', hua: 'Huancayo', aas: 'A. Atlético', gra: 'Grau', man: 'Mannucci', com: 'Comerciantes', moq: 'Moquegua', jpi: 'J. Pablo II' };
  // Made-up channel names. About a third of matches are not televised
  const tv = k => rnd(k + 'tv') > .34 ? ['TV 1', 'TV 2', 'TV 3', 'Stream 1', 'Stream 2'][Math.floor(rnd(k + 'ch') * 5)] : '';
  const teams = {}, matches = [];
  for (const [id, L] of Object.entries(leagues)) {
    const names = L.names.split(' '), ids = Object.keys(L.teams), n = ids.length;
    L.id = id; L.ids = ids;
    ids.forEach((t, i) => { const [name, str, pattern, a, b] = L.teams[t]; teams[t] = { id: t, name, short: SHORT[t] || name, str, pattern, a, b, league: id, squad: Object.fromEntries([...Array(11).keys()].map(k => [k + 1, 'ABCDEFGHJKLMNOPRSTV'[Math.floor(rnd(t + 'i' + k) * 19)] + '. ' + names[(i * 7 + (k + 1) * 11) % names.length]])) } });
    const pairs = r => { const o = [...Array(n - 1).keys()].map(i => (i + r) % (n - 1)), p = [[n - 1, o[0]]]; for (let i = 1; i < n / 2; i++) p.push([o[i], o[n - 1 - i]]); return p };
    const cur = L.round - 1, base = cur % (n - 1), slot = {};
    pairs(base).forEach((p, i) => { slot[p[0]] = L.now[i][0]; slot[p[1]] = L.now[i][1] });
    for (let r = 0; r < L.round + 2; r++) {
      if (r === cur) { L.now.forEach((x, i) => matches.push({ id: `${id}${r + 1}-${i}`, league: id, r: r + 1, h: x[0], a: x[1], day: x[2], t: x[3], st: x[4], min: x[5], goals: x[6], cards: x[7], reds: x[8] || [], tv: tv(id + i) })); continue }
      pairs(r % (n - 1)).forEach((p, i) => {
        let [h, a] = p.map(s => slot[s]);
        if (r % (n - 1) === base) [h, a] = [a, h]; else if (((i || r % (n - 1)) + (r >= n - 1 ? 1 : 0)) % 2) [h, a] = [a, h];
        const mid = `${id}${r + 1}-${i}`, done = r < cur, d = (teams[h].str - teams[a].str) * .13, goals = [];
        if (done) [1.45 * Math.exp(d), 1.1 * Math.exp(-d)].forEach((l, s) => { for (let k = poisson(l, mid + 'g' + s); k--;) goals.push([1 + Math.floor(rnd(mid + s + 'm' + k) * 89), s, [9, 9, 9, 11, 7, 7, 10, 8, 4][Math.floor(rnd(mid + k + 'p' + s) * 9)]]) });
        matches.push({ id: mid, league: id, r: r + 1, h, a, day: (r - cur) * 7 + [-1, 0, 0, 0, 0, 1, 1, 1, 2, 0][i], t: ['20:00', '12:30', '15:00', '17:30', '20:00', '14:00', '16:30', '19:00', '20:00', '15:00'][i], st: done ? 'fin' : 'pre', min: done ? 90 : 0, goals: goals.sort((x, y) => x[0] - y[0]), cards: done ? [0, 1].filter(s => rnd(mid + 'c' + s) > .4).map(s => [20 + Math.floor(rnd(mid + 'cm' + s) * 65), s, 2 + Math.floor(rnd(mid + 'cp' + s) * 7)]) : [], reds: [], tv: tv(mid) })
      });
    }
  }

  // Every shot of a match. Shot, target and xG totals are all counted from this list.
  const cache = {};
  const shots = m => cache[m.id] ??= (() => {
    const out = [];
    const add = (min, s, n, res, k) => { const near = res === 'goal' ? .55 : 1, x = 4 + rnd(k + 'x') * 23 * near, y = (rnd(k + 'y') - .5) * 38 * near, dist = Math.hypot(x, y); out.push({ min, s, n, res, x, y, xg: Math.max(.02, Math.min(.62, .78 * Math.exp(-dist * .115))) }) };
    m.goals.forEach((g, i) => { add(g[0], g[1], g[2], 'goal', m.id + 'G' + i); if (g[3]) Object.assign(out.at(-1), { x: 11, y: 0, xg: .76 }) });
    [m.h, m.a].forEach((t, s) => { const N = 6 + Math.floor(rnd(m.id + 'N' + s) * 5 + teams[t].str * .55); for (let i = 0; i < N; i++) { const k = m.id + s + 'S' + i, q = rnd(k + 'r'); add(1 + Math.floor(rnd(k + 't') * 89), s, [9, 9, 11, 7, 10, 8, 6, 4, 11, 7][Math.floor(rnd(k + 'n') * 10)], q < .33 ? 'saved' : q < .6 ? 'blocked' : 'missed', k) } });
    return out.sort((a, b) => a.min - b.min) })();
  const assist = (m, g) => { const v = rnd(m.id + 'as' + g[0]); if (v < .25) return null; const n = [10, 7, 11, 8, 6, 3, 2][Math.floor(rnd(m.id + 'an' + g[0]) * 7)]; return n === g[2] ? 8 === g[2] ? 10 : 8 : n };

  return { leagues, teams, matches, friends, TODAY, rnd, shots, assist };
})();
