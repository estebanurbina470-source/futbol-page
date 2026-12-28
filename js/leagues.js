/* Accounts and leagues with friends: sign in, create a league, invite people, join.
   Everything the pages need from the outside goes through one object, `cloud`. There are two with the
   same functions. deviceCloud keeps its data in this browser only, so the screens can be tried without an account.
   liveCloud uses Supabase, set up by the files in supabase/, on the hosts listed in LIVE. */
// The publishable key is meant to be public: the database rules decide who can read what.
const LIVE = { hosts: ['estebanurbina470-source.github.io'], url: 'https://atmwcbvoqjhatieclzow.supabase.co', key: 'sb_publishable_WzwruJSLqlKWP2559RkXhQ_c27kuUVY' };
const SCORING = { ppr: ['PPR', '1 point per catch'], half: ['Half PPR', 'Half a point per catch'], standard: ['Standard', 'No points for catches'] };
const SIZES = [8, 10, 12, 14], CLOCKS = { 30: '30 seconds', 60: '1 minute', 90: '90 seconds', 28800: '8 hours' };
const LEAGUE_SLOTS = 'QB, 2 RB, 2 WR, TE, flex and 6 bench', WITH_COACH = 'QB, 2 RB, 2 WR, TE, flex, a head coach and 6 bench';
// Coaches are in every practice draft. Set this to true once supabase/migrations/0004_coaches.sql has run in the database.
const COACHES_LIVE = false;

const deviceCloud = (store, KEY = 'leagues-preview') => {
  const read = () => store.get(KEY) || { me: null, leagues: [] }, write = d => store.set(KEY, d);
  const code = () => [...crypto.getRandomValues(new Uint8Array(8))].map(n => 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[n % 31]).join('');
  const find = (d, c) => { const l = d.leagues.find(l => l.code === c); if (!l) throw Error('No league has that code. Check it with the person who invited you.'); return l };
  const change = async f => { const d = read(), r = f(d); write(d); return r };
  return {
    preview: true,
    me: async () => read().me,
    signIn: name => change(d => { d.me = { id: 'you', name } }),
    signOut: () => change(d => { d.me = null }),
    mine: async () => { const d = read(); return d.leagues.filter(l => l.teams.some(t => t.user === d.me?.id)) },
    peek: async c => find(read(), c),
    create: v => change(d => { const l = { code: code(), name: v.name, size: v.size, scoring: v.scoring, clock: v.clock, draft: v.draft, owner: d.me.id, teams: [{ user: d.me.id, by: d.me.name, name: v.team }] }; d.leagues.unshift(l); return l.code }),
    join: (c, team) => change(d => { const l = find(d, c); if (l.teams.some(t => t.user === d.me.id)) return; if (l.teams.length >= l.size) throw Error('This league is full.'); if (l.teams.some(t => t.name.toLowerCase() === team.toLowerCase())) throw Error('Another team in this league has that name.'); l.teams.push({ user: d.me.id, by: d.me.name, name: team }) }),
    setDraft: (c, at) => change(d => { find(d, c).draft = at }),
    leave: c => change(d => { const l = find(d, c); if (l.owner === d.me.id) d.leagues = d.leagues.filter(x => x !== l); else l.teams = l.teams.filter(t => t.user !== d.me.id) }),
    fill: c => change(d => { const l = find(d, c); for (const n of ['Fourth and Long', 'Hail Marys', 'Red Zone Regulars', 'Two Minute Drill', 'The Audibles', 'Blitz Pickup', 'Monday Night Miracles', 'Bye Week Blues', 'Goal Line Stand', 'Screen Pass Club', 'Play Action', 'Hurry Up', 'Pick Six', 'Shotgun Start', 'Extra Point']) if (l.teams.length < l.size && !l.teams.some(t => t.name.toLowerCase() === n.toLowerCase())) l.teams.push({ user: n, by: 'Practice team', name: n }) }),
    draftState: (c, since) => change(d => Draft.local.state(find(d, c), d.me?.id, since)),
    startDraft: c => change(d => Draft.local.start(find(d, c))),
    makePick: (c, id) => change(d => Draft.local.pick(find(d, c), d.me.id, id)),
    setPlan: (c, v) => change(d => Draft.local.plan(find(d, c), d.me.id, v)),
    skip: c => change(d => Draft.local.skip(find(d, c))),
  };
};
// Where a league's draft stands: not started, on, or done.
const stageOf = l => !l.room ? '' : l.room.done || l.room.done_at ? 'done' : 'on';

const liveCloud = async store => {
  await new Promise((ok, no) => document.head.append(Object.assign(document.createElement('script'), { src: 'js/vendor/supabase.js', onload: ok, onerror: () => no(Error('Accounts could not load. Check your connection and try again.')) })));
  // The link in the email carries the sign-in, so it also works when it opens in another browser.
  const db = supabase.createClient(LIVE.url, LIVE.key, { auth: { flowType: 'implicit', detectSessionInUrl: false } });
  const ok = async q => { const { data, error } = await q; if (error) throw Error(error.code === 'P0001' || error.name?.startsWith('Auth') ? error.message : 'That did not work. Please try again.'); return data };
  const user = async () => (await db.auth.getSession()).data.session?.user, call = (f, v) => ok(db.rpc(f, v));
  const COLS = 'code, name, season, size, scoring, clock, draft, owner, teams (name, joined_at, user:person, profiles (name)), room:drafts (done_at)';
  const shape = l => ({ ...l, teams: l.teams.sort((a, b) => a.joined_at < b.joined_at ? -1 : 1).map(t => ({ user: t.user, name: t.name, by: t.profiles.name })) });
  return {
    me: async () => { const u = await user(); return u ? { id: u.id, name: (await ok(db.from('profiles').select('name').eq('id', u.id).maybeSingle()))?.name } : null },
    // The link in the email comes back with the sign-in after the #.
    arrive: async h => { const v = new URLSearchParams(h); if (v.get('error_description')) throw Error(`${v.get('error_description')}. Ask for a new link.`); await ok(db.auth.setSession({ access_token: v.get('access_token'), refresh_token: v.get('refresh_token') })) },
    sendLink: async email => { store.set('after-signin', location.hash.slice(1)); await ok(db.auth.signInWithOtp({ email, options: { emailRedirectTo: location.origin + location.pathname } })) },
    signIn: name => call('set_name', { name }),
    signOut: () => db.auth.signOut(),
    mine: async () => (await ok(db.from('leagues').select(COLS).order('created_at', { ascending: false }))).map(shape),
    peek: async code => { const l = await user() && await ok(db.from('leagues').select(COLS).eq('code', code).maybeSingle()); if (l) return shape(l);
      const p = await call('peek_league', { code }); if (!p) throw Error('No league has that code. Check it with the person who invited you.');
      return { ...p, owner: 'host', teams: Array.from({ length: p.count }, (_, i) => i ? {} : { user: 'host', by: p.host }) } },
    create: v => call('create_league', v),
    join: (code, team) => call('join_league', { code, team }),
    leave: code => call('leave_league', { code }),
    setDraft: (code, draft) => call('set_draft', { code, draft }),
    draftState: (code, since) => call('draft_state', { code, since }),
    startDraft: code => call('start_draft', { code }),
    makePick: (code, player) => call('make_pick', { code, player }),
    setPlan: (code, { auto = null, shortlist = null }) => call('set_plan', { code, auto, shortlist }),
  };
};

/* The pages. `kit` is what app.js shares: small helpers, the page header, and ways to move and redraw. */
function makeLeagues(kit) {
  const { $, esc, crumbs, go, draw, season } = kit, live = LIVE.hosts.includes(location.hostname), SPOTS = !live || COACHES_LIVE ? WITH_COACH : LEAGUE_SLOTS;
  let cloud = live ? {} : deviceCloud(kit.store), ready = !live, half = false, sent = '', late = '', me = null, mine = [], now = null, route = '', wrong = '', sure = false;
  // Practice drafts stay on this device and need no account, also on the live site.
  const drill = deviceCloud(kit.store, 'practice-draft');
  const G = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285f4" d="M22 12.200c0-.7-.1-1.400-.2-2H12v3.900h5.600a4.800 4.800 0 0 1-2.100 3.100v2.600h3.400c2-1.800 3.100-4.500 3.100-7.600z"/><path fill="#34a853" d="M12 22c2.800 0 5.200-.9 6.900-2.500l-3.400-2.600a6.300 6.300 0 0 1-9.400-3.300H2.600v2.700A10 10 0 0 0 12 22z"/><path fill="#fbbc05" d="M6.100 13.600a6 6 0 0 1 0-3.800V7.100H2.600a10 10 0 0 0 0 9.200z"/><path fill="#ea4335" d="M12 5.900c1.500 0 2.900.5 4 1.600l3-3A10 10 0 0 0 2.600 7.100l3.500 2.700A6 6 0 0 1 12 5.900z"/></svg>';
  const note = !live ? '<p class="trial"><b>Preview.</b> Accounts are not switched on yet. What you enter here stays on this device, and invite links do not work for other people.</p>' : '';
  const oops = () => `<p class="oops" role="alert">${esc(wrong)}</p>`;
  const crest = (t, i) => `<i class="crest" style="--c:${['#0a673a', '#17479e', '#b3142b', '#54299a', '#8a4b0f', '#00677a', '#33383e'][i % 7]}" aria-hidden="true">${esc([...t.name.replace(/^the /i, '')][0].toUpperCase())}</i>`;
  const room = makeDraft({ ...kit, crest });
  const when = d => d ? new Date(d).toLocaleString('en-US', { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', year: new Date(d).getFullYear() === new Date().getFullYear() ? undefined : 'numeric', minute: '2-digit' }) : 'Not set yet';
  const pick = (name, list, on, more = '') => `<div class="pick ${more}">${list.map(([v, t, s]) => `<label><input type="radio" name="${name}" value="${v}" ${v == on ? 'checked' : ''}><span>${t}${s ? `<small>${s}</small>` : ''}</span></label>`).join('')}</div>`;
  const link = c => `${location.href.split('#')[0]}#join-${c}`;
  const isMine = l => me && l.teams.some(t => t.user === me.id);

  const signIn = why => `<section class="card" aria-label="Sign in"><h2>${why}</h2>${!live
    ? `<form id="signin"><label for="myname">Your name</label><input id="myname" name="name" maxlength="30" required autocomplete="nickname">${oops()}<button class="btn dark">Continue</button></form>
       <p class="cap">On the live site this is where you choose Google, Apple or email:</p><div class="ways off"><span>${G} Google</span><span><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M16.700 12.700c0-2.400 2-3.500 2-3.600a4.400 4.400 0 0 0-3.400-1.800c-1.500-.2-2.800.8-3.600.8s-1.900-.8-3.100-.8a4.600 4.600 0 0 0-3.900 2.400c-1.700 2.900-.4 7.200 1.200 9.500.8 1.200 1.700 2.400 3 2.400s1.700-.8 3.100-.8 1.900.8 3.200.8 2.100-1.200 2.900-2.300a9.700 9.700 0 0 0 1.300-2.700 4.200 4.200 0 0 1-2.700-3.900zM14.300 5.700A4.200 4.200 0 0 0 15.300 2.600a4.300 4.300 0 0 0-2.800 1.400 4 4 0 0 0-1 3 3.600 3.600 0 0 0 2.800-1.300z"/></svg> Apple</span><span>Email</span></div>`
    : half ? `<form id="signin"><label for="myname">Your name, as friends will see it</label><input id="myname" name="name" maxlength="30" required autocomplete="nickname">${oops()}<button class="btn dark">Continue</button></form>`
    : sent ? `<p>We sent a link to <b>${esc(sent)}</b>. Open it to sign in. You can close this page.</p>`
    : `<form id="sendlink"><label for="email">Your email</label><input id="email" name="email" type="email" required autocomplete="email">${oops()}<button class="btn dark">Email me a sign-in link</button><p class="cap">New here or coming back, it works the same way. There is no password.</p></form>`}</section>`;
  const codeBox = `<form id="usecode"><label for="code">Have an invite code?</label><div><input id="code" name="code" maxlength="8" required autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="8 letters and numbers"><button class="btn">Join</button></div></form>`;

  const DRILL = '<section class="drill"><h2>Practice a draft</h2><p>Draft against the computer whenever you like. No account needed.</p><a class="btn" href="#practice">Start a practice draft</a></section>';

  const page = {
    practice: () => { const l = now, on = stageOf(l || {}) === 'on'; return crumbs('Practice draft', 'You against the computer, with the same rules as a real league.') + `<div class="w narrow">${on ? `<section class="invite"><h2>You have a draft open</h2><p>${l.teams.length} teams, ${l.room.picks.length} of ${l.size * (l.room.rounds || 13)} picks made.</p><a class="btn" href="#practice-draft">Go back to it</a></section>` : ''}<form id="drill" class="form">
        <fieldset><legend>Teams</legend>${pick('size', SIZES.map(n => [n, n]), 10, 'quad')}</fieldset>
        <fieldset><legend>Scoring</legend>${pick('scoring', Object.entries(SCORING).map(([k, v]) => [k, ...v]), 'ppr')}</fieldset>
        <fieldset><legend>Time for each of your picks</legend>${pick('clock', Object.entries(CLOCKS).slice(0, 3), 60, 'quad wide')}</fieldset>
        <p class="note">You pick 13 players and a head coach: ${WITH_COACH}. A coach scores 6 for a win and 3 for a tie, with 2 more for winning by ten or more and 2 more for winning as the underdog. ${on ? 'Starting again replaces the draft you have open.' : ''}</p>${oops()}<button class="btn dark">Start drafting</button></form></div>` },

    list: () => me
      ? crumbs('Leagues', `Playing as ${esc(me.name)}.`) + `<div class="w side"><div>${note}<div class="bar"><h2>Your leagues</h2></div>${mine.length ? mine.map(l => `<a class="mylg" href="#league-${l.code}"><b>${esc(l.name)}</b><span>${l.teams.length} of ${l.size} teams<small>${{ on: 'Drafting now', done: 'Draft done' }[stageOf(l)] || `Draft: ${when(l.draft)}`}</small></span></a>`).join('') : '<p class="none">You are not in a league yet. Create one and send your friends the link, or enter the code someone sent you.</p>'}
          <p class="row"><a class="btn dark" href="#new-league">Create a league</a></p></div><aside>${codeBox}${DRILL}<p class="row"><button class="btn" data-do="lgout">Sign out</button></p></aside></div>`
      : crumbs('Play your friends', 'Start a private league, draft together and let the analyst help you win it. Free to play.') + `<div class="w side"><div>${note}<ol class="steps"><li><b>Create a league</b>Pick the number of teams and the scoring. It takes a minute.</li><li><b>Send one link</b>Friends open it, name their team and they are in.</li><li><b>Draft together</b>Everyone takes turns, with the numbers on each player beside the pick.</li><li><b>Play every week</b>Set your lineup, face one friend and climb the standings.</li></ol>${DRILL}</div><aside>${signIn('Create your account')}</aside></div>`,

    make: () => me ? crumbs('Create a league', `For the ${season} season. The rules stay the same once the league exists. Only the draft time can move.`) + `<div class="w narrow">${note}<form id="makelg" class="form">
        <div class="pair"><p><label for="lname">League name</label><input id="lname" name="name" maxlength="40" required placeholder="Sunday Crew"></p><p><label for="tname">Your team name</label><input id="tname" name="team" maxlength="30" required placeholder="Fourth and Long"></p></div>
        <fieldset><legend>Teams</legend>${pick('size', SIZES.map(n => [n, n]), 10, 'quad')}</fieldset>
        <fieldset><legend>Scoring</legend>${pick('scoring', Object.entries(SCORING).map(([k, v]) => [k, ...v]), 'ppr')}</fieldset>
        <fieldset><legend>Time for each draft pick</legend>${pick('clock', Object.entries(CLOCKS), 60, 'quad wide')}</fieldset>
        <p><label for="ldraft">Draft day and time</label><input id="ldraft" name="draft" type="datetime-local"><small>You can leave this empty and set it later.</small></p>
        <p class="note">Each team starts ${SPOTS}. Kickers and defenses are not included yet.</p>${oops()}
        <button class="btn dark">Create league</button></form></div>` : page.gate('Create a league', 'First, tell us who you are.'),

    gate: (h, t) => crumbs(h, t) + `<div class="w narrow">${note}${signIn('Create your account')}</div>`,

    home: l => { const boss = l.owner === me?.id, open = l.size - l.teams.length, stage = stageOf(l);
      return crumbs(esc(l.name), `${l.teams.length} of ${l.size} teams are in. ${open ? 'The draft can start when every spot is taken.' : stage === 'done' ? 'The draft is done.' : stage ? 'The draft is on now.' : 'Everyone is here.'}`) + `<div class="w side"><div>${note}
        ${open ? `<section class="invite"><h2>Invite your friends</h2><p>Anyone with this link can take one of the ${open} open spots.</p><div><input readonly value="${esc(link(l.code))}" aria-label="Invite link" id="ilink"><button class="btn dark" data-do="lgcopy" data-b="${l.code}">${navigator.share ? 'Share link' : 'Copy link'}</button></div><p>Or give them the code <b>${l.code}</b></p></section>` : ''}
        ${open ? '' : `<section class="invite"><h2>${stage === 'done' ? 'See how you drafted' : stage ? 'The draft is on' : 'Ready to draft'}</h2><p>${stage === 'done' ? 'Every team, every pick and how the starters compare.' : stage ? 'Your league is picking right now.' : boss ? 'Tell everyone to open the draft room, then start when you are ready.' : 'Open the draft room and wait there. It begins when the host starts it.'}</p><a class="btn" href="#draft-${l.code}">${stage === 'done' ? 'See the results' : 'Go to the draft room'}</a></section>`}
        <div class="bar"><h2>Teams</h2></div><ol class="spots">${l.teams.map((t, i) => `<li>${crest(t, i)}<span><b>${esc(t.name)}</b><small>${esc(t.by)}${t.user === l.owner ? ', runs the league' : ''}${t.user === me?.id ? ' (you)' : ''}</small></span></li>`).join('')}${Array.from({ length: open }, () => '<li class="open"><i class="crest"></i><span>Open spot</span></li>').join('')}</ol>
        ${!live ? `<p class="row"><a class="btn" href="#join-${l.code}">See what a friend sees</a>${open ? `<button class="btn" data-do="lgfill" data-b="${l.code}">Fill with practice teams</button>` : ''}</p>` : ''}</div>
        <aside><h2>League rules</h2><table class="t"><tr><td class="l">Season</td><td>${season}</td></tr><tr><td class="l">Scoring</td><td>${SCORING[l.scoring][0]}</td></tr><tr><td class="l">Draft</td><td>${when(l.draft)}</td></tr><tr><td class="l">Draft order</td><td>Snake, random start</td></tr><tr><td class="l">Time per pick</td><td>${CLOCKS[l.clock]}</td></tr><tr><td class="l">Lineup</td><td class="wrap">${SPOTS}</td></tr><tr><td class="l">Entry fee</td><td>None</td></tr></table>
        <p class="note">Snake means the order turns around each round, so whoever picks last in one round picks first in the next.</p>
        ${boss && !stage ? `<form id="movedraft" class="form"><p><label for="newdraft">${l.draft ? 'Move the draft' : 'Set the draft time'}</label><input id="newdraft" name="draft" type="datetime-local" required></p>${oops()}<button class="btn">Save</button></form>` : ''}
        ${stage && !boss ? '' : `<p class="row">${sure ? `<button class="btn dark" data-do="lgleave" data-b="${l.code}">${boss ? 'Yes, delete it' : 'Yes, leave'}</button><button class="btn" data-do="lgstay">Keep it</button>` : `<button class="btn" data-do="lgask">${boss ? 'Delete league' : 'Leave league'}</button>`}</p>${sure && boss ? '<p class="note">This removes the league for everyone in it.</p>' : ''}`}</aside></div>` },

    join: l => { const host = l.teams.find(t => t.user === l.owner), full = l.teams.length >= l.size, inn = isMine(l);
      const box = inn && live ? `<p><a class="btn dark" href="#league-${l.code}">Go to the league</a></p>` : full && !inn ? `<p>This league is full.${me ? '' : ' If one of the teams is yours, sign in to open it.'}</p>${me ? '' : signIn('Sign in')}`
        : !me ? signIn('Create your account to join') : `<form id="joinlg" class="form card"><h2>Take your spot</h2><label for="jteam">Your team name</label><input id="jteam" name="team" maxlength="30" required>${oops()}<button class="btn dark" ${inn ? 'disabled' : ''}>Join league</button>${inn ? `<p class="cap">You are already in this league, so the button is off for you. <a href="#league-${l.code}">Go back to it</a></p>` : ''}</form>`;
      return crumbs(esc(l.name), `${esc(host?.by || 'A friend')} invited you to play fantasy football.`) + `<div class="w side"><div>${note}${box}</div><aside><h2>The league</h2><table class="t"><tr><td class="l">Teams</td><td>${l.teams.length} of ${l.size} in</td></tr><tr><td class="l">Scoring</td><td>${SCORING[l.scoring][0]}<small>${SCORING[l.scoring][1]}</small></td></tr><tr><td class="l">Draft</td><td>${when(l.draft)}</td></tr><tr><td class="l">Entry fee</td><td>None</td></tr></table></aside></div>` },

    lost: () => crumbs('League not found', esc(wrong)) + `<div class="w narrow">${note}${codeBox}</div>`,
  };

  const arriving = h => live && /(^|&)(access_token|error_description)=/.test(h);
  // Fetch what a page needs, then draw it.
  async function open(r) {
    room.leave(); route = r; wrong = late; late = ''; sure = false; now = null;
    try {
      if (r.startsWith('practice')) { now = (await drill.mine())[0] || null; if (r === 'practice') return draw(); if (!now?.room) return kit.go('practice'); draw(); return await room.enter(drill, now, true) }
      if (!ready) { draw(); cloud = await liveCloud(kit.store); ready = true }
      // Then back to the page the person was on, such as an invite.
      if (arriving(r)) { history.replaceState(null, '', '#' + (kit.store.get('after-signin') || 'leagues')); try { await cloud.arrive(r); return kit.show() } catch (e) { late = e.message; return kit.show() } }
      const m = await cloud.me(); half = !!m && !m.name; me = half ? null : m;
      if (r === 'leagues' && me) mine = await cloud.mine(); if (/^(league|join|draft)-/.test(r)) now = await cloud.peek(r.replace(/^\w+-/, '').toUpperCase()) } catch (e) { wrong = e.message }
    if (route !== r) return; draw();
    if (r.startsWith('draft-') && now && isMine(now)) await room.enter(cloud, now);
  }
  const view = () => { if (route === 'practice') return page.practice(); if (route === 'practice-draft') return room.view(); if (!ready) return crumbs('Leagues', wrong ? esc(wrong) : 'Loading'); const [k] = route.split('-');
    if (route === 'leagues') return page.list(); if (route === 'new-league') return page.make();
    if (!now) return wrong ? page.lost() : crumbs('Leagues', 'Loading');
    return k === 'join' || !isMine(now) ? page.join(now) : k === 'draft' ? room.view() : page.home(now) };
  // Run something that changes data. A problem is shown in the form, and what was typed stays.
  async function run(form, f) {
    const b = form?.querySelector('.btn'); if (b) b.disabled = true;
    try { await f() } catch (e) { wrong = e.message; const o = form && $('.oops', form); if (o) o.textContent = wrong } finally { if (b) b.disabled = false }
  }
  const text = (f, k) => f.elements[k].value.trim().replace(/\s+/g, ' ');
  const need = (f, k, what) => { const v = text(f, k); if (!v) throw Error(`Enter ${what}.`); return v };
  const future = f => { const at = f.elements.draft.value; if (at && new Date(at) < new Date()) throw Error('Pick a draft time in the future.'); return at ? new Date(at).toISOString() : null };
  const submit = {
    drill: f => run(f, async () => { for (const l of await drill.mine()) await drill.leave(l.code); await drill.signIn('You');
      const c = await drill.create({ name: 'Practice draft', team: 'Your team', season, size: +f.elements.size.value, scoring: f.elements.scoring.value, clock: +f.elements.clock.value, draft: null }); await drill.fill(c); await drill.startDraft(c); go('practice-draft') }),
    sendlink: f => run(f, async () => { const e = need(f, 'email', 'your email'); await cloud.sendLink(e); sent = e; draw() }),
    movedraft: f => run(f, async () => { await cloud.setDraft(now.code, future(f)); await open(route) }),
    signin: f => run(f, async () => { await cloud.signIn(need(f, 'name', 'your name')); await open(route) }),
    usecode: f => go('join-' + text(f, 'code').toUpperCase()),
    makelg: f => run(f, async () => { const draft = future(f);
      go('league-' + await cloud.create({ name: need(f, 'name', 'a league name'), team: need(f, 'team', 'a team name'), season, size: +f.elements.size.value, scoring: f.elements.scoring.value, clock: +f.elements.clock.value, draft })) }),
    joinlg: f => run(f, async () => { await cloud.join(now.code, need(f, 'team', 'a team name')); go('league-' + now.code) }),
  };
  const act = { ...room.act,
    lgout: () => run(null, async () => { await cloud.signOut(); sent = ''; await open('leagues') }),
    lgfill: b => run(null, async () => { await cloud.fill(b.dataset.b); await open(route) }),
    lgask: () => { sure = true; draw(); $('[data-do=lgstay]').focus() }, lgstay: () => { sure = false; draw(); $('[data-do=lgask]').focus() },
    lgleave: b => run(null, async () => { await cloud.leave(b.dataset.b); go('leagues') }),
    lgcopy: async b => { const url = link(b.dataset.b);
      try { if (navigator.share) await navigator.share({ title: now.name, text: `Join my fantasy league, ${now.name}`, url }); else { await navigator.clipboard.writeText(url); b.textContent = 'Copied' } }
      catch (e) { if (e.name !== 'AbortError') { $('#ilink').select(); b.textContent = 'Press and hold to copy' } } },
  };
  return { open, view, submit, act, change: room.change, input: room.input, leave: room.leave, owns: h => arriving(h) || /^(leagues|new-league|practice|practice-draft|(league|join|draft)-.+)$/.test(h) };
}
