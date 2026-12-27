/* Drawings: player figures and the stadium. Original art. Colours follow position, not club,
   and helmets are plain, so nothing here copies a real uniform, logo or person. */
const KIT = { QB: ['#d43a2f', '#ffd9a8'], RB: ['#0f8a7e', '#c9f5e4'], WR: ['#2c6be0', '#cfe2ff'], TE: ['#e08416', '#fff0c9'] };

// Angles are in degrees from straight down, positive toward the way the figure faces.
// Order: lean, front thigh, front knee, back thigh, back knee, front arm, front elbow, back arm, back elbow, head tilt.
const POSES = {
  ready: [16, 24, 34, -20, 22, 22, 62, 8, 60, 6],
  carry: [18, 26, 30, -22, 26, 6, 108, -34, 70, 6],
  throw: [-6, 34, 14, -24, 18, 78, 10, 214, 96, 0],
  catch: [8, 58, 74, -34, 52, 148, 14, 164, 12, -22],
  block: [26, 34, 44, -34, 20, 72, 22, 84, 16, 4],
  cheer: [-4, 20, 10, -20, 8, 156, 18, -160, -18, -14],
  wait: [0, 9, 4, -9, 4, -34, 92, -40, 96, 0],
  bench: [20, 84, 82, 78, 92, 30, 48, 22, 58, 26],
};
const BY_POS = { QB: 'throw', RB: 'carry', WR: 'catch', TE: 'block' };
// One moment of a run. t goes up by 1 for every full stride.
function stride(t, carry) {
  const a = t * Math.PI * 2, s = Math.sin(a), c = Math.cos(a);
  return [20, 16 + 46 * s, 22 + 42 * (1 + c) / 2, 16 - 46 * s, 22 + 42 * (1 - c) / 2, carry ? 4 : -48 * s, carry ? 112 : 88, 48 * s, 88, 8];
}

/* A figure about 100 units tall with its feet at 0,0. */
function figure(pos, num, pose, { ball = false, air = 0 } = {}) {
  const [main, trim] = KIT[pos], P = Array.isArray(pose) ? pose : POSES[pose];
  const [lean, t1, k1, t2, k2, a1, e1, a2, e2, tilt] = P, rad = Math.PI / 180;
  const go = ([x, y], deg, len) => [x + Math.sin(deg * rad) * len, y + Math.cos(deg * rad) * len];
  const hip = [0, 0], chest = go(hip, 180 - lean, 29), neck = go(hip, 180 - lean, 36), head = go(neck, 180 - lean * .6 - tilt * .3, 10);
  const leg = (t, k) => { const knee = go(hip, t, 22), foot = go(knee, t - k, 23); return [hip, knee, foot, t - k] };
  const arm = (a, e) => { const el = go(chest, a, 15), hand = go(el, a + e, 15); return [chest, el, hand] };
  const L1 = leg(t1, k1), L2 = leg(t2, k2), A1 = arm(a1, e1), A2 = arm(a2, e2);
  const f = n => n.toFixed(1), at = p => f(p[0]) + ' ' + f(p[1]);
  const mid = (p, q, r) => [p[0] + (q[0] - p[0]) * r, p[1] + (q[1] - p[1]) * r];
  const line = (pts, c, w) => `<path d="M${pts.map(at).join('L')}" stroke="${c}" stroke-width="${w}"/>`;
  const limb = (pts, c, w) => line(pts, '#04120c', w + 3) + line(pts, c, w);
  const drawLeg = ([h, k, ft, sh], dark) => { const toe = go(ft, clamp90(sh + 82), 8), P1 = dark ? '#aab6b2' : '#eef2ee', S = dark ? shade(main) : main;
    return limb([k, ft], S, 7) + limb([ft, toe], dark ? '#1b2723' : '#26342f', 5.5) + limb([h, k], P1, 11) + line([mid(h, k, .1), mid(h, k, .85)], S, 2) };
  const drawArm = ([s, el, h], dark) => limb([el, h], dark ? '#17241f' : '#24352e', 6) + limb([h, mid(h, el, -.12)], trim, 6.5) + limb([s, el], dark ? shade(main) : main, 9.5) + line([mid(s, el, .72), mid(s, el, .84)], trim, 9.5);
  const low = Math.max(L1[2][1], L2[2][1]) + 4, spin = 90 - lean;
  const ballAt = ([, el, h]) => { const c = pose === 'throw' ? go(h, 180, 3) : mid(h, el, .15); return `<g transform="translate(${at(c)}) rotate(${pose === 'throw' ? -25 : -20}) scale(.62) translate(-14 -10)">${BALL_ART}</g>` };
  const thrown = pose === 'throw';
  return `<g transform="translate(0 ${f(-low - air)})" fill="none" stroke-linecap="round" stroke-linejoin="round">${ball && thrown ? ballAt(A2) : ''}${drawArm(A2, true)}${drawLeg(L2, true)}${drawLeg(L1)}
    ${limb([go(hip, 180 - lean, 3), chest], main, 19)}<path d="M${at(mid(hip, chest, -.02))}L${at(mid(hip, chest, .13))}" stroke="#eef2ee" stroke-width="18" stroke-linecap="butt"/>
    <ellipse cx="${f(chest[0])}" cy="${f(chest[1])}" rx="13" ry="8.500" transform="rotate(${lean} ${at(chest)})" fill="${main}" stroke="#04120c" stroke-width="1.500"/>
    <path d="M${at(go(chest, 180 - lean - 62, 9))}L${at(go(chest, 180 - lean + 62, 9))}" stroke="#fff" stroke-opacity=".28" stroke-width="3"/>
    <text transform="translate(${at(mid(hip, chest, .6))}) rotate(${lean})" text-anchor="middle" dominant-baseline="central" font-size="17" fill="#fff" style="font-family:var(--head);font-weight:800">${num}</text>
    <g transform="translate(${at(head)}) rotate(${f(lean * .5 + tilt)})"><circle r="10.500" fill="${main}" stroke="#04120c" stroke-width="1.500"/><path d="M-7-6Q0-12 7-6" stroke="#fff" stroke-opacity=".4" stroke-width="2.500"/><path d="M-9.500 1Q-4-9 6-8.500" stroke="${trim}" stroke-width="2.500"/><path d="M2-3.500H10.500Q11.500 1 9 4H3.500Z" fill="#0a1512"/><path d="M5-2H9" stroke="#8fd0e6" stroke-width="1.600"/><path d="M3 6.500H11.500M10.500 1.500 12 6.500 8 10" stroke="#e7ece8" stroke-width="1.700"/></g>
    ${drawArm(A1)}${ball && !thrown ? ballAt(A1) : ''}</g>`;
}
const BALL_ART = '<path d="M0 10C5 2 23 2 28 10 23 18 5 18 0 10Z" fill="#a5512a" stroke="#04120c" stroke-width="1.500"/><path d="M2.500 7C8 1.800 20 1.800 25.500 7 19 5 9 5 2.500 7Z" fill="#cf7a4c"/><path d="M9 10h10M11 8v4M14 8v4M17 8v4" stroke="#fff" stroke-width="1.400"/>';
const clamp90 = d => Math.max(35, Math.min(110, d));
const shade = c => `color-mix(in srgb, ${c} 62%, #000)`;
const portrait = (p, pose, h, opt = {}) => `<svg class="fig" viewBox="-42 -${opt.air ? 122 : 112} 84 ${opt.air ? 128 : 118}" height="${h}" aria-hidden="true"><ellipse cx="0" cy="1" rx="${opt.air ? 15 : 24}" ry="4" fill="#000" opacity=".35"/>${pose === 'bench' ? '<path d="M-30-26H20" stroke="#c9d3cc" stroke-width="6" stroke-linecap="round"/><path d="M-22-24V0M12-24V0" stroke="#8d9a92" stroke-width="4"/>' : ''}${figure(p.pos, p.num, pose, opt)}</svg>`;

/* A bowl at dusk: sky, two light towers and a crowd. Drawn once per size. */
function stadium(W, H, id, towers = []) {
  let seed = 7; const r = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  // The rim of the stands dips in the middle, so the sky shows there and text sits on the dark sides.
  const rim = x => H * (.16 + .42 * Math.exp(-(((x / W - .5) / .24) ** 2)));
  const rimPath = [...Array(41)].map((_, i) => `${i ? 'L' : 'M'}${(W * i / 40).toFixed(1)} ${rim(W * i / 40).toFixed(1)}`).join('');
  const dots = { '#e9d9c2': '', '#7fa8a0': '', '#c96a45': '', '#4d6f86': '' }, keys = Object.keys(dots), gap = W > 600 ? 9 : 8;
  for (let y = H * .14; y < H; y += 7) for (let x = (y % 2) * 4; x < W; x += gap) { const yy = y + r() * 2.5; if (yy > rim(x) + 7 && r() > .24) dots[keys[Math.floor(r() * r() * 4)]] += `M${(x + r() * 3).toFixed(1)} ${yy.toFixed(1)}h0` }
  const tower = x => { const y = H * .1, k = Math.min(1, W / 900); let l = ''; for (let i = 0; i < 3; i++) for (let j = 0; j < 5; j++) l += `<circle cx="${x + (j - 2) * 8 * k}" cy="${y + i * 7 * k}" r="${2.7 * k}" fill="#fffbe6"/>`;
    return `<circle cx="${x}" cy="${y + 7 * k}" r="${120 * k}" fill="url(#${id}g)"/><path d="M${x} ${y + 16}V${H}" stroke="#0a1a1c" stroke-width="${5 * k}"/><rect x="${x - 22 * k}" y="${y - 5 * k}" width="${44 * k}" height="${24 * k}" rx="3" fill="#12262a"/>${l}` };
  let flash = ''; for (let i = 0; i < 12; i++) { const x = r() * W, y = rim(x) + 12 + r() * (H - rim(x) - 16); flash += `<path class="flash" style="animation-delay:${(-r() * 7).toFixed(1)}s" d="M${x - 5} ${y}h10M${x} ${y - 5}v10"/>` }
  return `<svg class="stadium" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="${id}s" x2="0" y2="1"><stop stop-color="#15304a"/><stop offset=".34" stop-color="#7d4560"/><stop offset=".62" stop-color="#f08a4d"/></linearGradient><radialGradient id="${id}g"><stop stop-color="#fff6d0" stop-opacity=".62"/><stop offset=".3" stop-color="#ffe9b0" stop-opacity=".2"/><stop offset="1" stop-color="#ffe9b0" stop-opacity="0"/></radialGradient><linearGradient id="${id}d" x2="0" y2="1"><stop stop-color="#0c2320"/><stop offset="1" stop-color="#071812"/></linearGradient></defs>
    <rect width="${W}" height="${H}" fill="url(#${id}s)"/>${towers.map(x => tower(W * x)).join('')}
    <path d="${rimPath}L${W} ${H}L0 ${H}Z" fill="url(#${id}d)"/><path d="${rimPath}" fill="none" stroke="#5d7a70" stroke-width="2"/>
    <g fill="none" stroke-linecap="round" stroke-width="3.400" opacity=".5">${keys.map(k => `<path d="${dots[k]}" stroke="${k}"/>`).join('')}</g><g stroke="#fff" stroke-width="1.400" stroke-linecap="round">${flash}</g></svg>`;
}
