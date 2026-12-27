/* Sample data. Every player and number here is invented.
   Replace this file with a licensed NFL feed; app.js only reads these names. */

// Change the name of the product here.
const BRAND = { name: 'Downfield', season: 'Week 16' };

// PPR scoring. Live points and the maths shown beside each play come from this.
const SCORING = { passYd: .04, passTd: 4, int: -2, rushYd: .1, rec: 1, recYd: .1, td: 6 };

// City, main colour, trim colour. No club logos are used.
const TEAMS = {
  BUF: ['Buffalo', '#0b4db0', '#ffffff'], ATL: ['Atlanta', '#b3142b', '#ffffff'],
  HOU: ['Houston', '#12304f', '#f0545c'], KC: ['Kansas City', '#d3202f', '#ffc72c'],
  MIN: ['Minnesota', '#54299a', '#ffc72c'], GB: ['Green Bay', '#1d5a3c', '#ffc72c'],
  CIN: ['Cincinnati', '#f2561d', '#14110f'], BAL: ['Baltimore', '#33258c', '#d8b354'],
  DET: ['Detroit', '#0a7cc0', '#dfe5ea'], LAC: ['Los Angeles', '#1289d8', '#ffd23f'],
  SEA: ['Seattle', '#16324f', '#7bd143'], DEN: ['Denver', '#f0561d', '#12264d'],
};

/* The stats, in the order the chat walks through them.
   mean and sd describe the group a player is ranked against (n players or defenses).
   weight is the most yards the stat can move the ball.
   means: what a high, middling or low rank means for a lineup. */
const SNAPS = {
  id: 'snaps', name: 'Snap share', unit: '%', chart: 'ticks', weight: 7, span: 'last 4 games',
  what: 'The share of his team’s plays he is on the field for. A player on the sideline can’t score for you.',
};
const MATCHUP = {
  id: 'matchup', name: 'Matchup', unit: ' pts', dp: 1, chart: 'cols', n: 32, sd: 2.6, weight: 9, span: 'last 6 games', pool: 'defenses',
  means: ['This defense gives up points to his position. It adds to a role that is already there.',
    'The defense won’t help or hurt much, so lean on his role instead.',
    'This is a hard opponent. Expect fewer easy yards and a lower ceiling than usual.'],
};
const FORM = {
  id: 'form', name: 'Recent scoring', unit: ' pts', dp: 1, chart: 'cols', weight: 6, span: 'last 6 games',
  what: 'Fantasy points per game lately. It comes last on purpose: points tell you what happened, while his role tells you what is likely next.',
  means: ['The points back up the role. You aren’t betting on a change.',
    'He is steady without winning weeks on his own.',
    'The points haven’t come. You would be betting on a turnaround.'],
};
const catcher = (who, n, m) => [
  { ...SNAPS, n, mean: m.snaps, sd: 11, means: ['He rarely leaves the field, so every kind of play can come his way.', 'He plays most downs but comes off in some packages.', 'He is a part-time player. He needs a big play to pay off.'] },
  { id: 'share', name: 'Target share', unit: '%', chart: 'shares', n, mean: m.share, sd: 5.5, weight: 14, span: 'last 6 games', count: 'targets',
    what: `The share of his team’s passes thrown to him. For a ${who}, this is the best single sign of a steady role.`,
    means: ['The offense runs through him. Even a quiet day should bring catches.', 'He is one of several options, so his week depends on the game plan.', 'Too few passes come his way to count on.'] },
  { id: 'eff', name: 'Yards per route', unit: '', dp: 2, chart: 'strip', n, mean: m.eff, sd: .42, weight: 9, span: 'this season',
    what: 'Receiving yards divided by every route he runs, including the ones where nobody throws to him. It shows how well he uses his chances.',
    means: ['He turns chances into yards better than most, so he can beat a modest number of targets.', 'He is about as productive as his peers. Volume decides his week.', 'He needs a lot of targets to produce a useful score.'] },
  { id: 'red', name: 'Red zone targets', unit: '', chart: 'zone', n, mean: m.red, sd: 3, weight: 8, span: 'last 6 games', count: 'targets', hit: 'caught',
    what: 'Passes thrown to him inside the 20 yard line, where most touchdown throws happen.',
    means: ['They look for him near the goal line. A touchdown is a fair hope.', 'He gets a few looks close in, but he isn’t the first choice.', 'Touchdowns will be hard to come by, so his points must come from yards.'] },
  { ...MATCHUP, mean: m.opp, what: `Fantasy points per game this defense has allowed to a team’s top ${who}. Higher is better for you.` },
  { ...FORM, n, mean: m.form, sd: 4.2 },
];
const STATS = {
  WR: catcher('receiver', 64, { snaps: 74, share: 18, eff: 1.65, red: 5, opp: 15.5, form: 12 }),
  TE: catcher('tight end', 32, { snaps: 70, share: 15, eff: 1.4, red: 5, opp: 11.5, form: 9.5 }),
  RB: [
    { ...SNAPS, n: 56, mean: 52, sd: 14, means: ['The backfield is his, including passing downs.', 'He shares the job, so his plays depend on the score.', 'He is the second choice in his own backfield.'] },
    { id: 'share', name: 'Backfield share', unit: '%', chart: 'shares', n: 56, mean: 48, sd: 15, weight: 14, span: 'last 6 games', count: 'touches',
      what: 'The share of carries and running back targets that go to him. For a running back, work comes before everything else.',
      means: ['He gets the work whatever the score. That gives you a safe base of points.', 'It’s a split. He can help you, but a teammate can take the good chances.', 'There isn’t enough work here unless a teammate is hurt.'] },
    { id: 'eff', name: 'Yards after contact', unit: '', dp: 2, chart: 'strip', n: 56, mean: 2.8, sd: .4, weight: 8, span: 'per carry this season',
      what: 'Yards he gains on each carry after a defender first touches him. It separates the runner from his blockers.',
      means: ['He makes his own yards, even when the blocking fails.', 'He takes what the blocking gives him.', 'He goes down early, so he needs clear lanes.'] },
    { id: 'red', name: 'Goal line work', unit: '', chart: 'zone', near: 10, n: 56, mean: 6, sd: 4, weight: 9, span: 'last 6 games', count: 'touches', hit: 'scored',
      what: 'Carries and catches inside the 10 yard line. A few of these can be worth more than a hundred yards.',
      means: ['He is the one they hand it to near the goal. Touchdowns are likely over time.', 'He gets some of the short scoring chances and shares the rest.', 'Someone else gets the short touchdowns.'] },
    { ...MATCHUP, mean: 17, what: 'Fantasy points per game this defense has allowed to lead running backs. Higher is better for you.' },
    { ...FORM, n: 56, mean: 12, sd: 4.4 },
  ],
  QB: [
    { id: 'snaps', name: 'Dropbacks', unit: '', dp: 1, chart: 'cols', n: 32, mean: 35, sd: 4, weight: 8, span: 'per game, last 6',
      what: 'How often he drops back to pass in a game. More tries mean more chances for yards and touchdowns.',
      means: ['His team asks him to throw a lot, which gives you a safe base.', 'His passing volume is normal, so touchdowns decide the week.', 'His team leans on the run. He has to be very efficient.'] },
    { id: 'share', name: 'Rushing yards', unit: '', dp: 1, chart: 'strip', n: 32, mean: 20, sd: 12, weight: 12, span: 'per game this season',
      what: 'Yards he gains with his legs. Ten rushing yards score as much as 25 passing yards.',
      means: ['His running gives you points before he throws a pass.', 'He adds a few points on the ground.', 'He is a pocket passer, so everything must come through the air.'] },
    { id: 'eff', name: 'Yards per attempt', unit: '', dp: 2, chart: 'strip', n: 32, mean: 7.1, sd: .6, weight: 9, span: 'this season',
      what: 'Passing yards divided by throws. It shows how much he gets from each pass.',
      means: ['He gets big value from each throw.', 'He is close to the middle of the group.', 'Short gains make for slow scoring.'] },
    { id: 'red', name: 'Red zone throws', unit: '', chart: 'zone', n: 32, mean: 26, sd: 6, weight: 8, span: 'last 6 games', count: 'throws', hit: 'touchdowns',
      what: 'Passes he throws inside the 20 yard line, where most touchdown throws happen.',
      means: ['His team trusts him to finish drives.', 'He gets a normal number of short scoring chances.', 'Near the goal, his team hands it off.'] },
    { ...MATCHUP, mean: 18, what: 'Fantasy points per game this defense has allowed to quarterbacks. Higher is better for you.' },
    { ...FORM, n: 32, mean: 18, sd: 4 },
  ],
};

/* Players. snaps: [played, team plays]. share: his count, then teammates.
   red: [total, successes]. matchup and form: one number per game, oldest first. */
const PLAYERS = {
  vail: { name: 'Marcus Vail', pos: 'WR', team: 'CIN', num: 84, game: 'cinbal', snaps: [236, 258], share: [62, ['Osei', 41], ['Lindqvist', 34], ['Barrow', 27], ['Others', 49]], eff: 2.24, red: [9, 6], matchup: [11.2, 9.8, 16.4, 12.1, 13.9, 10.6], form: [17.4, 11.2, 22.8, 9.6, 19.1, 16.3] },
  dufresne: { name: 'Cal Dufresne', pos: 'RB', team: 'DET', num: 33, game: 'detlac', snaps: [171, 252], share: [118, ['Whitmer', 52], ['Others', 14]], eff: 3.12, red: [13, 5], matchup: [18.1, 22.4, 15.7, 19.9, 21.2, 17.6], form: [14.8, 21.3, 12.9, 18.4, 9.7, 20.6] },
  brandt: { name: 'Theo Brandt', pos: 'QB', team: 'BUF', num: 14, game: 'bufatl', snaps: [38, 34, 41, 36, 39, 37], share: 37.4, eff: 7.62, red: [31, 13], matchup: [19.4, 22.1, 17.3, 20.8, 18.6, 21.5], form: [24.1, 19.8, 27.5, 16.9, 23.2, 25.4] },
  falk: { name: 'Omari Falk', pos: 'RB', team: 'ATL', num: 24, game: 'bufatl', snaps: [148, 247], share: [97, ['Teague', 61], ['Others', 13]], eff: 2.71, red: [8, 3], matchup: [14.2, 17.8, 12.9, 16.6, 15.1, 13.7], form: [13.2, 8.8, 15.9, 11.4, 17.7, 10.3] },
  castellan: { name: 'Dre Castellan', pos: 'WR', team: 'MIN', num: 17, game: 'mingb', snaps: [229, 249], share: [58, ['Abara', 43], ['Finch', 36], ['Others', 64]], eff: 2.41, red: [8, 5], matchup: [16.8, 14.1, 19.7, 17.2, 15.5, 18.9], form: [18.8, 14.3, 25.1, 12.7, 16.2, 20.9] },
  orlov: { name: 'Nate Orlov', pos: 'TE', team: 'KC', num: 81, game: 'houkc', snaps: [201, 255], share: [44, ['Maddox', 49], ['Ruiz', 38], ['Others', 81]], eff: 1.78, red: [10, 6], matchup: [12.4, 9.9, 14.8, 13.1, 11.7, 12.9], form: [11.3, 7.8, 16.4, 9.2, 13.5, 12.1] },
  pruitt: { name: 'Jalen Pruitt', pos: 'WR', team: 'HOU', num: 11, game: 'houkc', snaps: [204, 251], share: [45, ['Desmond', 52], ['Kerr', 31], ['Others', 66]], eff: 1.92, red: [6, 3], matchup: [13.1, 16.9, 14.4, 15.8, 12.7, 17.3], form: [10.9, 15.7, 8.4, 19.2, 13.6, 11.8] },
  monroe: { name: 'Tavi Monroe', pos: 'WR', team: 'LAC', num: 5, game: 'detlac', snaps: [178, 246], share: [36, ['Ibarra', 51], ['Cole', 38], ['Others', 70]], eff: 1.98, red: [3, 2], matchup: [19.3, 17.7, 22.6, 16.9, 20.4, 18.8], form: [6.2, 21.7, 8.9, 5.4, 18.3, 9.1] },
  sandoval: { name: 'Rico Sandoval', pos: 'RB', team: 'DEN', num: 22, game: 'seaden', snaps: [109, 243], share: [66, ['Hargrove', 88], ['Others', 11]], eff: 2.94, red: [3, 1], matchup: [15.9, 13.4, 17.2, 14.8, 12.6, 16.1], form: [7.1, 12.4, 5.8, 9.9, 14.2, 6.6] },
  abernathy: { name: 'Wes Abernathy', pos: 'QB', team: 'SEA', num: 7, game: 'seaden', snaps: [33, 36, 31, 35, 38, 32], share: 9.6, eff: 7.24, red: [24, 9], matchup: [15.2, 17.9, 13.8, 16.4, 18.1, 14.7], form: [16.4, 20.1, 12.7, 18.8, 15.3, 17.2] },
};

// Your lineup. x and y are where each slot stands on the lineup field, in %.
const SLOTS = [
  { id: 'wr1', label: 'WR', pos: 'WR', x: 13, y: 25 }, { id: 'flex', label: 'Flex', pos: 'WR', x: 37, y: 25 },
  { id: 'te', label: 'TE', pos: 'TE', x: 63, y: 25 }, { id: 'wr2', label: 'WR', pos: 'WR', x: 87, y: 25 },
  { id: 'qb', label: 'QB', pos: 'QB', x: 50, y: 54 },
  { id: 'rb1', label: 'RB', pos: 'RB', x: 24, y: 79 }, { id: 'rb2', label: 'RB', pos: 'RB', x: 76, y: 79 },
];
const LINEUP = { wr1: 'vail', flex: 'pruitt', te: 'orlov', wr2: 'castellan', qb: 'brandt', rb1: 'dufresne', rb2: 'falk' };
const RIVAL = 'Night Shift';

// Games. spot is yards from the away team's goal line (0 to 100).
const GAMES = {
  bufatl: { away: 'BUF', home: 'ATL', live: true, score: [14, 17], clock: 'Q3 9:12', ball: 'BUF', spot: 31 },
  houkc: { away: 'HOU', home: 'KC', live: true, score: [10, 13], clock: 'Q3 8:40', ball: 'KC', spot: 62 },
  mingb: { away: 'MIN', home: 'GB', live: true, score: [7, 10], clock: 'Q3 10:05', ball: 'MIN', spot: 44 },
  cinbal: { away: 'CIN', home: 'BAL', time: '4:25 PM ET' },
  detlac: { away: 'DET', home: 'LAC', time: '4:25 PM ET' },
  seaden: { away: 'SEA', home: 'DEN', time: '8:20 PM ET' },
};

// Stat lines when the page opens. Keys match SCORING.
const LINES = {
  brandt: { passYd: 168, passTd: 1, rushYd: 24 }, falk: { rushYd: 41, rec: 2, recYd: 13 },
  castellan: { rec: 4, recYd: 57 }, orlov: { rec: 3, recYd: 34, td: 1 }, pruitt: { rec: 3, recYd: 38 },
  // The other fantasy team's players in these games.
  whitlock: { passYd: 181, passTd: 1, int: 1 }, maddox: { rec: 5, recYd: 66 }, teague: { rushYd: 38, td: 1 }, abara: { rec: 3, recYd: 41 }, rowe: { rushYd: 52, rec: 1, recYd: 8 }, desmond: { rec: 4, recYd: 49, td: 1 },
};
const RIVALS = { whitlock: ['Dane Whitlock', 'QB', 'HOU', 9], maddox: ['Cory Maddox', 'WR', 'KC', 19], teague: ['Andre Teague', 'RB', 'ATL', 28], abara: ['Chidi Abara', 'WR', 'MIN', 83], rowe: ['Lamont Rowe', 'RB', 'GB', 30], desmond: ['Kip Desmond', 'WR', 'HOU', 3] };

// Simulated plays. add: what each fantasy player gains. pts: [away, home] scoreboard change.
const PLAYS = [
  { g: 'bufatl', clock: 'Q3 8:31', ball: 'BUF', spot: 57, text: 'Brandt finds a receiver over the middle for 26 yards', add: { brandt: { passYd: 26 } } },
  { g: 'mingb', clock: 'Q3 9:20', ball: 'MIN', spot: 63, text: 'Castellan catches a slant and runs for 19 yards', add: { castellan: { rec: 1, recYd: 19 } } },
  { g: 'houkc', clock: 'Q3 7:58', ball: 'KC', spot: 45, text: 'Maddox catches a 17-yard pass', add: { maddox: { rec: 1, recYd: 17 } } },
  { g: 'bufatl', clock: 'Q3 7:44', ball: 'BUF', spot: 71, text: 'Brandt keeps it and runs for 14 yards', add: { brandt: { rushYd: 14 } } },
  { g: 'mingb', clock: 'Q3 8:02', ball: 'GB', spot: 75, text: 'Castellan beats his man for a 37-yard touchdown. The kick is good', pts: [7, 0], add: { castellan: { rec: 1, recYd: 37, td: 1 } } },
  { g: 'houkc', clock: 'Q3 6:49', ball: 'KC', spot: 21, text: 'Orlov catches a 24-yard pass down the seam', add: { orlov: { rec: 1, recYd: 24 } } },
  { g: 'bufatl', clock: 'Q3 6:20', ball: 'ATL', spot: 75, text: 'Brandt throws a 29-yard touchdown pass. The kick is good', pts: [7, 0], add: { brandt: { passYd: 29, passTd: 1 } } },
  { g: 'houkc', clock: 'Q3 5:31', ball: 'HOU', spot: 25, text: 'Kansas City settles for a 33-yard field goal', pts: [0, 3], add: {} },
  { g: 'mingb', clock: 'Q3 6:47', ball: 'GB', spot: 52, text: 'Rowe breaks free for 23 yards', add: { rowe: { rushYd: 23 } } },
  { g: 'bufatl', clock: 'Q3 5:02', ball: 'ATL', spot: 58, text: 'Falk takes a short pass 17 yards', add: { falk: { rec: 1, recYd: 17 } } },
  { g: 'houkc', clock: 'Q3 4:36', ball: 'HOU', spot: 53, text: 'Whitlock hits Pruitt for 28 yards', add: { pruitt: { rec: 1, recYd: 28 }, whitlock: { passYd: 28 } } },
  { g: 'bufatl', clock: 'Q3 3:15', ball: 'ATL', spot: 34, text: 'Falk runs left for 24 yards', add: { falk: { rushYd: 24 } } },
  { g: 'houkc', clock: 'Q3 2:58', ball: 'KC', spot: 75, text: 'Whitlock throws a 47-yard touchdown to Desmond. The kick is good', pts: [7, 0], add: { desmond: { rec: 1, recYd: 47, td: 1 }, whitlock: { passYd: 47, passTd: 1 } } },
  { g: 'bufatl', clock: 'Q3 1:22', ball: 'BUF', spot: 25, text: 'Falk scores from 34 yards out. The kick is good', pts: [0, 7], add: { falk: { rushYd: 34, td: 1 } } },
  { g: 'mingb', clock: 'Q3 2:10', ball: 'MIN', spot: 25, text: 'Green Bay kicks a 44-yard field goal', pts: [0, 3], add: {} },
  { g: 'houkc', clock: 'Q3 0:41', ball: 'KC', spot: 58, text: 'Orlov makes a 17-yard catch on third down', add: { orlov: { rec: 1, recYd: 17 } } },
];
