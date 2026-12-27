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

// Player photos we are licensed to show, by player. Everyone else gets a plain figure in their place.
const PHOTOS = {
  'ashton-jeanty': { src: 'img/ashton-jeanty.jpg', by: 'All-Pro Reels', license: 'CC BY-SA 4.0', page: 'https://commons.wikimedia.org/wiki/File:Ashton_Jeanty_-_2025_Raiders_vs_Commanders_(cropped).jpg' },
};

/* The stats, in the order the analyst walks through them.
   Players are ranked against the most-used players at their position, teams against each other.
   WEIGHTS holds the most points each stat can add to or take from the 50 a player starts with. They were
   fitted on the 2022 to 2024 seasons and must match WEIGHT in tools/stats.py.
   means: what a high, middling or low rank means for a lineup. */
const SNAPS = {
  id: 'snaps', name: 'Snap share', unit: '%', chart: 'ticks', span: 'last 4 games',
  what: 'The share of his team’s plays he is on the field for. A player on the sideline can’t score for you.',
};
const OUTLOOK = {
  id: 'outlook', name: 'Team points', unit: ' pts', dp: 1, chart: 'strip', span: 'this week', pool: 'teams',
  what: 'How many points his team is expected to score this week, taken from the betting total and spread before kickoff. It already accounts for the opponent. When a team scores more, there is more to share.',
  means: ['His offense should score, so there are more chances for everyone in it.',
    'An ordinary scoring day is expected, so his role decides the week.',
    'His team isn’t expected to score much. He needs a big share of a small total.'],
};
const FORM = {
  id: 'form', name: 'Recent scoring', unit: ' pts', dp: 1, chart: 'cols', span: 'this season',
  what: 'His fantasy points per game this season, with newer games counting more. A game six games back counts half as much as the last one.',
  means: ['The points back up the role. You aren’t betting on a change.',
    'He is steady without winning weeks on his own.',
    'The points haven’t come. You would be betting on a turnaround.'],
};
const catcher = who => [
  { ...SNAPS, means: ['He rarely leaves the field, so every kind of play can come his way.', 'He plays most downs but comes off in some packages.', 'He is a part-time player. He needs a big play to pay off.'] },
  { id: 'share', name: 'Target share', unit: '%', chart: 'shares', span: 'last 6 games', count: 'targets',
    what: `The share of his team’s passes thrown to him. For a ${who}, this is the best single sign of a steady role.`,
    means: ['The offense runs through him. Even a quiet day should bring catches.', 'He is one of several options, so his week depends on the game plan.', 'Too few passes come his way to count on.'] },
  { id: 'eff', name: 'Yards per pass play', unit: '', dp: 2, chart: 'strip', span: 'this season',
    what: 'Receiving yards divided by the pass plays he is on the field for, including the ones thrown to someone else. The pass plays are our estimate from his snap share and his team’s passes.',
    means: ['He turns chances into yards better than most, so he can beat a modest number of targets.', 'He is about as productive as his peers. Volume decides his week.', 'He needs a lot of targets to produce a useful score.'] },
  { id: 'red', name: 'Red zone targets', unit: '', chart: 'zone', span: 'last 6 games', count: 'targets', hit: 'caught',
    what: 'Passes thrown to him inside the 20 yard line, where most touchdown throws happen.',
    means: ['They look for him near the goal line. A touchdown is a fair hope.', 'He gets a few looks close in, but he isn’t the first choice.', 'Touchdowns will be hard to come by, so his points must come from yards.'] },
  OUTLOOK,
  FORM,
];
const WEIGHTS = { QB: [2, 13, 2, 4, 19, 13], RB: [17, 2, 2, 2, 10, 20], WR: [5, 9, 11, 6, 6, 16], TE: [14, 14, 6, 2, 9, 8] };
// Expected points: a start, plus so much for each point of recent scoring and each point of the score. Fitted on the same seasons.
const EXPECT = { QB: [8.40, .022, .146], RB: [3.86, .219, .113], WR: [4.17, .268, .091], TE: [3.52, .096, .098] };
const STATS = {
  WR: catcher('receiver'),
  TE: catcher('tight end'),
  RB: [
    { ...SNAPS, means: ['The backfield is his, including passing downs.', 'He shares the job, so his plays depend on the score.', 'He is off the field for much of the game.'] },
    { id: 'share', name: 'Backfield share', unit: '%', chart: 'shares', span: 'last 6 games', count: 'chances',
      what: 'The share of carries and running back targets that go to him. Snap share covers much of the same ground, so this moves his score only a little.',
      means: ['He gets the work whatever the score. That gives you a safe base of points.', 'It’s a split. He can help you, but a teammate can take the good chances.', 'Teammates take much of the work, so he has to make each chance count.'] },
    { id: 'eff', name: 'Success rate', unit: '%', chart: 'strip', span: 'this season',
      what: 'The share of his carries that left his team more likely to score than before the play. It rewards steady gains over one long run.',
      means: ['He keeps the offense moving, so his team has reason to keep feeding him.', 'He is about as steady as other backs. His workload decides the week.', 'Many of his carries go nowhere, so he needs volume or a touchdown.'] },
    { id: 'red', name: 'Goal line work', unit: '', chart: 'zone', near: 10, span: 'last 6 games', count: 'chances', hit: 'scored',
      what: 'Carries and catches inside the 10 yard line. A few of these can be worth more than a hundred yards.',
      means: ['He is the one they hand it to near the goal. Touchdowns are likely over time.', 'He gets some of the short scoring chances and shares the rest.', 'Few short scoring chances come his way, so touchdowns may need a long run.'] },
    OUTLOOK,
    FORM,
  ],
  QB: [
    { id: 'snaps', name: 'Dropbacks', unit: '', dp: 1, chart: 'cols', span: 'per game, last 6',
      what: 'How often he drops back to pass in a game. More tries mean more chances for yards and touchdowns.',
      means: ['His team asks him to throw a lot, which gives you a safe base.', 'His passing volume is normal, so touchdowns decide the week.', 'He passes less than most, so he has to be very efficient.'] },
    { id: 'share', name: 'Rushing yards', unit: '', dp: 1, chart: 'strip', span: 'per game this season',
      what: 'Yards he gains with his legs. Ten rushing yards score as much as 25 passing yards.',
      means: ['His running gives you points before he throws a pass.', 'He adds a few points on the ground.', 'He is a pocket passer, so everything must come through the air.'] },
    { id: 'eff', name: 'Yards per attempt', unit: '', dp: 2, chart: 'strip', span: 'this season',
      what: 'Passing yards divided by throws. It shows how much he gets from each pass.',
      means: ['He gets big value from each throw.', 'He is close to the middle of the group.', 'Short gains make for slow scoring.'] },
    { id: 'red', name: 'Red zone throws', unit: '', chart: 'zone', span: 'last 6 games', count: 'throws', hit: 'touchdowns',
      what: 'Passes he throws inside the 20 yard line, where most touchdown throws happen.',
      means: ['His team trusts him to finish drives.', 'He gets a normal number of short scoring chances.', 'Near the goal, his team hands it off.'] },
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
