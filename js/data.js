/* Names, scoring and explanations. The players, stats and games are in stats.js. */

// Change the name of the product here.
const BRAND = { name: 'The Playcaller', score: 'Playcaller score' };

// City, and flat colours for photo places and end zones. No club logos or uniforms are used.
const TEAMS = {
  CIN: ['Cincinnati', '#f2561d', '#14110f'], MIA: ['Miami', '#00808a', '#f7772e'],
  LAC: ['Los Angeles', '#1289d8', '#ffd23f'], DAL: ['Dallas', '#17335f', '#c3ccd3'],
  BUF: ['Buffalo', '#0b4db0', '#ffffff'], CLE: ['Cleveland', '#4a2511', '#ff5a1f'],
  JAX: ['Jacksonville', '#00677a', '#d7a94b'], DEN: ['Denver', '#f0561d', '#12264d'],
  ATL: ['Atlanta', '#b3142b', '#ffffff'], ARI: ['Arizona', '#9b1c3c', '#ffffff'],
  PIT: ['Pittsburgh', '#1c1f22', '#ffc72c'], DET: ['Detroit', '#0a7cc0', '#dfe5ea'],
  NE: ['New England', '#12294d', '#c8102e'], BAL: ['Baltimore', '#33258c', '#d8b354'],
  KC: ['Kansas City', '#d3202f', '#ffc72c'], TEN: ['Tennessee', '#3f86c9', '#12294d'],
  MIN: ['Minnesota', '#54299a', '#ffc72c'], NYG: ['New York', '#1a3f94', '#ffffff'],
  NYJ: ['New York', '#15573f', '#ffffff'], NO: ['New Orleans', '#a08d5b', '#14110f'],
  TB: ['Tampa Bay', '#b5121b', '#3a3632'], CAR: ['Carolina', '#0b85c8', '#14110f'],
  GB: ['Green Bay', '#1d5a3c', '#ffc72c'], CHI: ['Chicago', '#12203f', '#d9531e'],
  PHI: ['Philadelphia', '#0b4c52', '#c3ccd3'], WAS: ['Washington', '#5f1719', '#ffc72c'],
  LA: ['Los Angeles', '#17479e', '#ffd23f'], SEA: ['Seattle', '#16324f', '#7bd143'],
  SF: ['San Francisco', '#a81212', '#c5a869'], IND: ['Indianapolis', '#123a78', '#ffffff'],
  LV: ['Las Vegas', '#24282b', '#b9c1c6'], HOU: ['Houston', '#12304f', '#f0545c'],
};

/* The stats, in the order the analyst walks through them.
   Players are ranked against the most-used players at their position, teams against each other.
   WEIGHTS holds the most points each stat can add to or take from the 50 a player starts with. They were
   fitted on the 2022 to 2024 seasons and must match WEIGHT in tools/stats.py.
   means: what a high, middling or low rank means for a lineup. what: only for stats a fan would not know by name. */
const SNAPS = { id: 'snaps', name: 'Snap share', unit: '%', chart: 'ticks', span: 'last 4 games' };
const OUTLOOK = {
  id: 'outlook', name: 'Team points', unit: ' pts', dp: 1, chart: 'strip', span: 'this week', pool: 'teams',
  what: 'Implied by the betting total and spread before kickoff, so the opponent is already counted.',
  means: ['His offense should score.',
    'An average scoring day for his offense, so his role decides the week.',
    'Not many points expected here. He needs a big share of them.'],
};
const FORM = {
  id: 'form', name: 'Recent scoring', unit: ' pts', dp: 1, chart: 'cols', span: 'this season',
  what: 'Fantasy points per game, with recent games counting more.',
  means: ['The points have been there.',
    'Middle of the pack.',
    'The points haven’t come. Starting him is a bet on a turnaround.'],
};
const catcher = [
  { ...SNAPS, means: ['On the field more than most.', 'Plays most downs but sits in some packages.', 'Part-time player. He needs a big play to pay off.'] },
  { id: 'share', name: 'Target share', unit: '%', chart: 'shares', span: 'last 6 games', count: 'targets',
    means: ['A big part of the passing game.', 'One of several options, so the game plan decides his week.', 'Not enough looks to count on.'] },
  { id: 'eff', name: 'Yards per pass play', unit: '', dp: 2, chart: 'strip', span: 'this season',
    what: 'Receiving yards per team pass play with him on the field. The pass plays are estimated from his snap share.',
    means: ['Does more with his snaps than most.', 'About average for the position. Volume decides his week.', 'Needs heavy volume to produce.'] },
  { id: 'red', name: 'Red zone targets', unit: '', chart: 'zone', span: 'last 6 games', count: 'targets', hit: 'caught',
    means: ['They look for him near the goal line.', 'A few looks close in, but he isn’t the first choice.', 'Few looks close in. His points have to come from yards.'] },
  OUTLOOK,
  FORM,
];
const WEIGHTS = { QB: [2, 13, 2, 4, 19, 13], RB: [17, 2, 2, 2, 10, 20], WR: [5, 9, 11, 6, 6, 16], TE: [14, 14, 6, 2, 9, 8] };
// Projected points: a start, plus so much for each point of recent scoring and each point of the score. Fitted on the same seasons.
const EXPECT = { QB: [8.40, .022, .146], RB: [3.86, .219, .113], WR: [4.17, .268, .091], TE: [3.52, .096, .098] };
const STATS = {
  WR: catcher,
  TE: catcher,
  RB: [
    { ...SNAPS, means: ['Plays more snaps than most backs.', 'Splits the snaps, so the score decides how much he plays.', 'On the sideline for much of the game.'] },
    { id: 'share', name: 'Backfield share', unit: '%', chart: 'shares', span: 'last 6 games', count: 'chances',
      what: 'His part of the backfield’s carries and targets.',
      means: ['A heavy share of the work.', 'It’s a split, and a teammate can take the good chances.', 'Teammates take much of the work.'] },
    { id: 'eff', name: 'Success rate', unit: '%', chart: 'strip', span: 'this season',
      what: 'Carries that left his team more likely to score.',
      means: ['Keeps the offense on schedule.', 'As steady as most backs. His workload decides the week.', 'Too many carries go nowhere. He needs volume or a touchdown.'] },
    { id: 'red', name: 'Goal line work', unit: '', chart: 'zone', near: 10, span: 'last 6 games', count: 'chances', hit: 'scored',
      means: ['Plenty of work at the goal line.', 'Shares the short scoring chances.', 'Few chances up close. His touchdowns may have to come from distance.'] },
    OUTLOOK,
    FORM,
  ],
  QB: [
    { id: 'snaps', name: 'Dropbacks', unit: '', dp: 1, chart: 'cols', span: 'per game, last 6',
      means: ['His team throws more than most.', 'Normal passing volume, so touchdowns decide his week.', 'Low volume. He has to be efficient.'] },
    { id: 'share', name: 'Rushing yards', unit: '', dp: 1, chart: 'strip', span: 'per game this season',
      means: ['His legs give him a head start on most quarterbacks.', 'Adds a few points on the ground.', 'A pocket passer. It all has to come through the air.'] },
    { id: 'eff', name: 'Yards per attempt', unit: '', dp: 2, chart: 'strip', span: 'this season',
      means: ['Gets chunks when he throws.', 'Middle of the pack.', 'Short gains make for slow scoring.'] },
    { id: 'red', name: 'Red zone throws', unit: '', chart: 'zone', span: 'last 6 games', count: 'throws', hit: 'touchdowns',
      means: ['His team throws it near the goal line.', 'A normal share of throws close in.', 'His team rarely throws it near the goal line.'] },
    OUTLOOK,
    FORM,
  ],
};

// Your lineup, in the order the team page lists it. Your bench is everyone in MINE who isn't here.
const SLOTS = [
  { id: 'qb', label: 'QB', pos: 'QB' }, { id: 'rb1', label: 'RB', pos: 'RB' }, { id: 'rb2', label: 'RB', pos: 'RB' },
  { id: 'wr1', label: 'WR', pos: 'WR' }, { id: 'wr2', label: 'WR', pos: 'WR' }, { id: 'te', label: 'TE', pos: 'TE' }, { id: 'flex', label: 'Flex', pos: 'WR' },
];
const LINEUP = { qb: 'jared-goff', rb1: 'ashton-jeanty', rb2: 'james-cook', wr1: 'tee-higgins', wr2: 'ceedee-lamb', te: 'trey-mcbride', flex: 'ladd-mcconkey' };
// Players on your team, starters and bench, and the made-up team you face.
const MINE = [...Object.values(LINEUP), 'trevor-lawrence', 'javonte-williams', 'jakobi-meyers'];
const RIVAL = 'Night Shift', RIVALS = ['josh-allen', 'derrick-henry', 'blake-corum', 'jaxon-smith-njigba', 'zay-flowers', 'george-kittle', 'chris-olave'];

// Licensed team logos and headshots, off on the public site: official/official.js, not in this repository, sets window.OFFICIAL.
const OFFICIAL = window.OFFICIAL, mug = p => OFFICIAL?.face(p);
// The second argument says the mark sits on a dark or team-colored ground, whatever the look.
const crestOf = (t, dark) => OFFICIAL ? `<img class="mk" src="${OFFICIAL.logo(t, dark || document.documentElement.dataset.look === 'dark')}" alt="${t}">` : t;
