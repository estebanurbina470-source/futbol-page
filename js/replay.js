/* A big play, rebuilt in 3D from the snap to the finish. js/bigplay.js loads this file and js/vendor/three-188.js when a play is opened.
   Everything on the field is a function of the play clock t, in seconds from the snap, so it can be scrubbed, slowed down and filmed.
   Field units are yards. x is the distance right of the middle of the field as the offense sees it. d is the distance from the offense's own goal line. */
const PLAYS = {
  /* What is on record: under center on the right hash, a man in motion, four rushers and six in the box, Stroud out of the pocket (FTN charting);
     rolled right, threw to the back right corner, Harrison barely beat Mac McWilliams and slid with a shin down; rain (game reports).
     The snap came with 0:55 left and the score with 0:46 left, so the play lasts nine seconds. The other routes and steps are drawn by us. */
  '2026_16_HOU_PHI': {
    from: -3, to: 12, snap: 0, throwAt: 5.6, catchAt: 7.9, los: 71, hash: 3.08, catchSpot: [22.9, 1.0, 106.9],
    clock: t => Math.max(46, 55 - Math.max(0, Math.floor(t))), endzone: ['EAGLES', '#0b5f3c', '#ffffff'],
    kits: { o: { shirt: '#eef0f2', trim: '#0c1f38', pants: '#eef0f2', sock: '#0c1f38', lid: '#0b1a2e', mask: '#b3122e', no: '#0c1f38' }, d: { shirt: '#0a7b4a', trim: '#e9edef', pants: '#b9c0c4', sock: '#0a7b4a', lid: '#0a6b41', mask: '#c9cfd2', no: '#ffffff' } },
    // side, [t, x, d] points, extras. do: [t, pose]. face: [t, target], where a target is 'run', 'up', 'down', 'ball' or another man's key.
    men: {
      qb: { side: 'o', no: 7, name: 'C.J. Stroud', path: [[-3, 3.08, 70], [0, 3.08, 70], [.5, 2.9, 67.6], [1.3, 2.5, 63.9], [1.9, 2.3, 63], [2.5, 2.9, 62.9], [3.2, 6.2, 62.3], [4.1, 11.6, 63], [5, 16.2, 65], [5.6, 18.2, 66.6], [6.3, 19.6, 68], [7.2, 20.2, 69], [8.6, 20.3, 69.6], [9.4, 20.8, 74], [12, 21.5, 92]], do: [[-3, 'center'], [.05, 'carry'], [5.05, 'cock'], [5.5, 'fire'], [5.85, 'run'], [8.3, 'up'], [9.6, 'run']], face: [[-3, 'up'], [.1, 'drop'], [1.3, 'up'], [2.6, 'run'], [4.9, 'aim'], [6.2, 'up'], [9, 'run']] },
      wr: { side: 'o', no: 18, name: 'Marvin Harrison Jr.', path: [[-3, 18.4, 70.4], [0, 18.4, 70.4], [.7, 18.4, 73.2], [1.7, 18, 81.5], [2.7, 16.4, 89], [3.5, 14.6, 92.3], [4.4, 14.4, 93.6], [5.2, 15.4, 95.4], [6, 17.4, 98.9], [7, 20.4, 103.8], [7.9, 22.7, 107.1], [8.5, 23.6, 108.3], [9, 23.7, 108.45], [12, 23.7, 108.45]], do: [[-3, 'split'], [.05, 'run'], [7.35, 'reach'], [7.85, 'slide'], [9.5, 'up'], [12, 'up']], face: [[-3, 'up'], [.2, 'run'], [9.1, 'up']] },
      cb: { side: 'd', no: 22, name: 'Mac McWilliams', path: [[-3, 17.6, 77.5], [0, 17.6, 77.8], [.8, 17.4, 80.4], [1.7, 17, 84.6], [2.7, 15.6, 90.4], [3.5, 14, 93.8], [4.4, 13.6, 94.7], [5.2, 14, 95.6], [6, 15.9, 98.4], [7, 19, 102.9], [7.85, 21.5, 106.1], [8.4, 22.1, 107], [12, 22.1, 107]], do: [[-3, 'ready'], [.1, 'run'], [7.6, 'dive'], [10.6, 'knees']], face: [[-3, 'down'], [1.5, 'down'], [1.9, 'run'], [3.4, 'qb'], [4.8, 'qb'], [5.3, 'run']] },
      c: { side: 'o', ol: 1, path: [[-3, 3.08, 70.5], [0, 3.08, 70.5], [.8, 3.2, 69], [2.5, 3.6, 67.5], [5, 6.5, 67.2], [12, 9, 69]] }, lg: { side: 'o', ol: 1, path: [[-3, 1.6, 70.3], [0, 1.6, 70.3], [.8, 1.3, 68.4], [2.5, .9, 66.3], [5, 4, 66], [12, 7, 68]] }, rg: { side: 'o', ol: 1, path: [[-3, 4.56, 70.3], [0, 4.56, 70.3], [.8, 5, 68.6], [2.5, 5.4, 67], [5, 8.4, 67], [12, 11, 70]] },
      lt: { side: 'o', ol: 1, path: [[-3, .1, 70], [0, .1, 70], [.8, -.9, 67.8], [1.7, -1.4, 64.8], [2.6, -.2, 61.8], [4, 4, 62.4], [6, 8, 65], [12, 11, 67]] }, rt: { side: 'o', ol: 1, path: [[-3, 6.06, 70], [0, 6.06, 70], [.8, 7, 68], [1.8, 7.7, 66.2], [3, 8, 65.6], [4.4, 11.2, 66.8], [6, 13.4, 68.4], [12, 15, 71]] },
      te: { side: 'o', path: [[-3, -1.5, 70.2], [0, -1.5, 70.2], [1, -1.6, 75], [2, 1.4, 79.3], [3.4, 9, 80.6], [5, 17, 80.8], [6.4, 20, 83], [8, 20.4, 90], [9.6, 21.4, 101], [10.6, 22, 106], [12, 22.1, 106.3]], do: [[-3, 'three'], [.05, 'run'], [10.7, 'up']] },
      mo: { side: 'o', path: [[-3, -10, 69], [-2.5, -9.6, 69], [-.2, 10.2, 69.2], [0, 11, 69.4], [.6, 11.9, 71], [1.5, 12.6, 76.2], [2.4, 16, 78], [3.6, 21, 78.6], [5.2, 23.5, 80], [6.4, 24, 84], [8, 24, 91], [9.6, 24.2, 102], [10.4, 24.6, 106.6], [12, 24.6, 106.8]], do: [[-3, 'split'], [-2.45, 'run'], [10.6, 'up']] },
      xl: { side: 'o', path: [[-3, -18.5, 70.4], [0, -18.5, 70.4], [1.6, -18, 81.5], [2.6, -14.5, 88.5], [4, -5, 90.8], [5.6, 4.5, 92], [7, 9.5, 95], [8.4, 14, 99.5], [10, 20.6, 105.4], [12, 21.2, 106]], do: [[-3, 'split'], [.05, 'run'], [10.3, 'up']] },
      rb: { side: 'o', path: [[-3, 3.1, 63.5], [0, 3.1, 63.5], [.8, 1.4, 64.8], [1.6, .4, 66], [2.4, 1.2, 66.8], [3.4, 5.4, 69.4], [5, 11, 72.4], [7, 13, 76], [12, 17, 92]], do: [[-3, 'ready'], [.1, 'run'], [1.1, 'block'], [2.2, 'run']] },
      e1: { side: 'd', dl: 1, path: [[-3, -2.6, 71.9], [0, -2.6, 71.9], [.8, -2.4, 68.6], [1.7, -2.4, 64.6], [2.6, -.4, 60.9], [3.4, 4.4, 60.5], [4.4, 10.4, 61.8], [5.4, 15.9, 64.6], [6.2, 17.9, 66.7], [7.2, 18.6, 67.6], [12, 18.6, 68]], free: 2.6 }, t1: { side: 'd', dl: 1, path: [[-3, 1.7, 71.8], [0, 1.7, 71.8], [.8, 1.4, 69.5], [2.5, 1, 67.4], [5, 4.6, 67.2], [12, 8, 68]] },
      t2: { side: 'd', dl: 1, path: [[-3, 4.7, 71.8], [0, 4.7, 71.8], [.8, 5, 69.7], [2.5, 5.2, 68.1], [5, 8.8, 68], [12, 12, 70]] }, e2: { side: 'd', dl: 1, path: [[-3, 8.2, 71.9], [0, 8.2, 71.9], [.8, 8, 69.1], [1.8, 8.1, 67.4], [3, 7.7, 66.7], [4.4, 11.3, 68], [6, 13.8, 69.5], [12, 15.5, 72]] },
      l1: { side: 'd', path: [[-3, -.4, 75.6], [0, -.4, 75.6], [1, -.6, 77.4], [2, 1.6, 80.4], [3.4, 8.6, 81.4], [5, 16, 81.6], [6.4, 19.2, 83.4], [8, 19.6, 89], [12, 20, 98]] }, l2: { side: 'd', path: [[-3, 6, 75.6], [0, 6.2, 75.6], [1, 5.6, 77], [2.4, 6, 76.6], [3.6, 10.4, 73.6], [5, 15.6, 70.4], [5.9, 18.3, 69], [7, 20, 71], [12, 20, 80]] },
      nb: { side: 'd', path: [[-3, -9, 75.4], [-2.4, -8.6, 75.4], [-.1, 8.8, 76], [.5, 10.4, 76.2], [1.5, 12.2, 78.4], [2.4, 14.8, 79.6], [3.6, 19.6, 80], [5.2, 22.4, 81.4], [6.4, 23, 85.2], [8, 23, 91], [12, 22, 98]] }, c2: { side: 'd', path: [[-3, -17.8, 77.5], [0, -17.8, 77.8], [1.6, -17.2, 84.2], [2.6, -14.4, 89.8], [4, -6, 92], [5.6, 3, 93], [7, 8, 95.8], [8.4, 12, 99], [12, 15.5, 102]] },
      s1: { side: 'd', path: [[-3, -8, 86], [0, -8, 86.4], [2, -7.6, 91], [3.6, -4.4, 94], [5.6, 4, 96.4], [7, 10.6, 100], [8.4, 16, 103.2], [12, 18, 104]] }, s2: { side: 'd', path: [[-3, 11.4, 85], [0, 11.4, 85.4], [1.4, 10.4, 89], [2.8, 8, 92], [4.4, 7, 93.4], [5.6, 9, 95], [7, 14.8, 100], [7.9, 18, 103.6], [8.8, 19.6, 105.2], [12, 19.8, 105.4]] },
    },
    ref: [[-3, 27.6, 101], [6, 27.6, 101.5], [7.6, 27.9, 104.6], [12, 27.9, 104.8]], signal: 8.75,
    // Which parts of the play run slowly in the directed view.
    slow: [[7.15, 8.75, .34]],
  },
};

window.makeReplay = (host, id, { onTick, still } = {}) => {
  const T3 = THREE, P = PLAYS[id], V = (x, y, d) => new T3.Vector3(x, y, -d), TAU = Math.PI * 2;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mix = (a, b, u) => a + (b - a) * u, ease = u => (u = clamp(u, 0, 1), u * u * (3 - 2 * u));
  let seedN = 7; const rnd = () => (seedN = (seedN * 16807) % 2147483647) / 2147483647;
  const renderer = new T3.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: !!still });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); renderer.toneMapping = T3.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12; renderer.shadowMap.enabled = true; renderer.shadowMap.type = T3.PCFShadowMap;
  host.append(renderer.domElement);
  const scene = new T3.Scene(), camera = new T3.PerspectiveCamera(40, 1, .1, 420); scene.background = new T3.Color('#070b12'); scene.fog = new T3.FogExp2('#0b121c', .0062);
  scene.add(new T3.HemisphereLight('#cfe0ff', '#20402c', 1.25));
  const sun = new T3.DirectionalLight('#fff6e6', 2.9); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 120 }); sun.shadow.bias = -.0001; sun.shadow.normalBias = .012; scene.add(sun, sun.target);
  const rim = new T3.DirectionalLight('#a9c8ff', .8); rim.position.set(-40, 30, -160); scene.add(rim);
  const made = [], canvasTex = (w, h, draw) => { const c = Object.assign(document.createElement('canvas'), { width: w, height: h }); draw(c.getContext('2d'), w, h); const t = new T3.CanvasTexture(c); t.colorSpace = T3.SRGBColorSpace; t.anisotropy = 8; made.push(t); return t };

  /* ---------- The field: the part from midfield to the stands is drawn sharply, the rest is plain grass ---------- */
  const D0 = 48, D1 = 116, X = 32, S = 32, px = x => (x + X) * S, py = d => (D1 - d) * S;
  const turf = canvasTex(X * 2 * S, (D1 - D0) * S, (c, w, h) => {
    for (let d = D0; d < D1; d += 5) { c.fillStyle = (d - 48) / 5 % 2 < 1 ? '#2f6140' : '#29583a'; c.fillRect(0, py(d + 5), w, 5 * S) }
    const img = c.getImageData(0, 0, w, h), a = img.data; for (let i = 0; i < a.length; i += 4) { const n = (rnd() - .5) * 26; a[i] += n; a[i + 1] += n; a[i + 2] += n * .7 } c.putImageData(img, 0, 0);
    const F = 26.65; c.fillStyle = P.endzone[1]; c.globalAlpha = .93; c.fillRect(px(-F), py(110), F * 2 * S, 10 * S); c.globalAlpha = 1;
    c.fillStyle = '#eef2ee'; const bar = (x, d, w2, h2) => c.fillRect(px(x), py(d), w2 * S, h2 * S);
    bar(-F - 2, 112, 2 * F + 4, 2); bar(-F - 2, 112, 2, D1 - D0); bar(F, 112, 2, D1 - D0); bar(-F, 100.12, 2 * F, .24);
    for (let d = 50; d < 100; d++) if (d % 5) for (const x of [-3.28, 2.9, -F + .3, F - .95]) bar(x, d + .05, .65, .11); else bar(-F, d + .06, 2 * F, .12);
    c.save(); c.translate(px(0), py(105)); c.fillStyle = P.endzone[2]; c.font = `800 ${6.4 * S}px Archivo, "Arial Narrow", Arial, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; try { c.letterSpacing = `${1.5 * S}px` } catch { } c.fillText(P.endzone[0], 0, .35 * S, 44 * S); c.restore();
    for (const d of [50, 60, 70, 80, 90]) for (const s of [-1, 1]) { c.save(); c.translate(px(s * 15.6), py(d)); c.rotate(s < 0 ? Math.PI / 2 : -Math.PI / 2); c.fillStyle = '#eef2ee'; c.font = `800 ${2.6 * S}px Archivo, Arial, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; const n = String(Math.min(d, 100 - d)); c.fillText(n[0], -1.25 * S, 0); c.fillText(n[1], 1.25 * S, 0); c.restore() }
  });
  const flat = (w, l, x, d, y, mat) => { const m = new T3.Mesh(new T3.PlaneGeometry(w, l), mat); m.rotation.x = -Math.PI / 2; m.position.copy(V(x, y, d)); m.receiveShadow = true; scene.add(m); return m };
  flat(X * 2, D1 - D0, 0, (D0 + D1) / 2, 0, new T3.MeshStandardMaterial({ map: turf, roughness: .95, metalness: 0 }));
  flat(400, 400, 0, 50, -.03, new T3.MeshStandardMaterial({ color: '#1d4228', roughness: .9 }));
  const glowLine = (d, color) => flat(53.3, .2, 0, d, .012, new T3.MeshBasicMaterial({ color, transparent: true, opacity: .85 })), scrim = glowLine(P.los, '#3f8cff'), gain = glowLine(P.los + 10, '#ffcf2e');
  const post = new T3.MeshStandardMaterial({ color: '#f4c81e', roughness: .4, emissive: '#5a4300', emissiveIntensity: .5 }), pole = (r, l, x, y, d, rz = 0, rx = 0) => { const m = new T3.Mesh(new T3.CylinderGeometry(r, r, l, 10), post); m.position.copy(V(x, y, d)); m.rotation.set(rx, 0, rz); m.castShadow = true; scene.add(m) };
  pole(.13, 3.33, 0, 1.67, 112.2); pole(.1, 2.2, 0, 3.33, 111.1, 0, Math.PI / 2); pole(.09, 6.17, 0, 3.33, 110, Math.PI / 2); for (const s of [-1, 1]) pole(.07, 11, s * 3.08, 8.8, 110);
  for (const x of [-26.9, 26.9]) for (const d of [100, 110]) { const m = new T3.Mesh(new T3.BoxGeometry(.13, .5, .13), new T3.MeshStandardMaterial({ color: '#ff5a14', emissive: '#7a2200' })); m.position.copy(V(x, .25, d)); m.castShadow = true; scene.add(m) }

  /* ---------- The stadium ---------- */
  const ring = (rows, mat, rep) => { // rows: [half width, half length, height]
    const N = 96, pos = [], uv = [], idx = []; rows.forEach(([a, b, y], j) => { for (let i = 0; i <= N; i++) { const q = i / N * TAU, c = Math.cos(q), s = Math.sin(q), k = 1 / Math.pow(Math.pow(Math.abs(c), 4) + Math.pow(Math.abs(s), 4), .25); pos.push(a * k * c, y, -52 + b * k * s); uv.push(i / N * rep[0], j / (rows.length - 1) * rep[1]) } });
    for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + N + 1; idx.push(a, b, a + 1, b, b + 1, a + 1) }
    const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('uv', new T3.BufferAttribute(new Float32Array(uv), 2)); g.setIndex(idx); mat.side = T3.DoubleSide; scene.add(new T3.Mesh(g, mat)) };
  const crowd = canvasTex(1024, 512, (c, w, h) => { c.fillStyle = '#0b1118'; c.fillRect(0, 0, w, h); const cols = ['#0f6b45', '#0c5437', '#7f8b94', '#c5ccd1', '#2a333c', '#1a222b', '#39424b', '#8c6f5c', '#14181e']; for (let y = 6; y < h; y += 13) for (let x = (y / 13 % 2) * 5; x < w; x += 10) { if (rnd() < .06) continue; const o = (rnd() - .5) * 4; c.fillStyle = cols[rnd() * cols.length | 0]; c.beginPath(); c.ellipse(x + o, y + 5, 4, 5, 0, 0, TAU); c.fill(); c.fillStyle = ['#6d5546', '#4c3a30', '#977a66', '#20262d', '#0e5a3b'][rnd() * 5 | 0]; c.beginPath(); c.arc(x + o, y - 1, 2.4, 0, TAU); c.fill() } c.filter = 'blur(1.5px)'; c.drawImage(c.canvas, 0, 0) });
  crowd.wrapS = crowd.wrapT = T3.RepeatWrapping; const seats = tint => new T3.MeshBasicMaterial({ map: crowd, color: tint });
  ring([[37, 71, 0], [37, 71, 1.7]], new T3.MeshBasicMaterial({ color: '#0a3f2a' }), [1, 1]); ring([[37.2, 71.2, 1.7], [62, 96, 15]], seats('#6d7886'), [9, 1.1]); ring([[62, 96, 15], [61, 95, 18]], new T3.MeshBasicMaterial({ color: '#16202b' }), [1, 1]); ring([[60.6, 94.6, 17.2], [60.6, 94.6, 18]], new T3.MeshBasicMaterial({ color: '#1f9d68' }), [1, 1]); ring([[61, 95, 18], [88, 122, 40]], seats('#4d5865'), [11, 1.1]); ring([[88, 122, 40], [84, 118, 45]], new T3.MeshBasicMaterial({ color: '#0d141c' }), [1, 1]);
  const halo = canvasTex(128, 128, c => { const g = c.createRadialGradient(64, 64, 2, 64, 64, 64); g.addColorStop(0, '#ffffff'); g.addColorStop(.12, '#eaf3ffd0'); g.addColorStop(.4, '#a8c8ff38'); g.addColorStop(1, '#a8c8ff00'); c.fillStyle = g; c.fillRect(0, 0, 128, 128) });
  for (let i = 0; i < 26; i++) { const q = i / 26 * TAU, c = Math.cos(q), s = Math.sin(q), k = 1 / Math.pow(c ** 4 + s ** 4, .25), m = new T3.Sprite(new T3.SpriteMaterial({ map: halo, blending: T3.AdditiveBlending, depthWrite: false, fog: false, opacity: .8 })); m.position.set(80 * k * c, 47, -52 + 114 * k * s); m.scale.setScalar(17); scene.add(m) }

  /* ---------- A player: 20 parts on 13 joints, all sharing the same shapes ---------- */
  const V2 = pts => pts.map(([r, y]) => new T3.Vector2(r, y));
  const limb = (r1, r2, len, bulge = 0) => { const p = []; for (let i = 0; i <= 5; i++) { const a = i / 5 * Math.PI / 2; p.push([r2 * Math.sin(a) + 1e-4, -len - r2 * Math.cos(a)]) } for (let i = 1; i < 6; i++) { const u = i / 6; p.push([mix(r2, r1, u) + bulge * Math.sin(u * Math.PI) * u, -len + len * u]) } for (let i = 5; i >= 0; i--) { const a = i / 5 * Math.PI / 2; p.push([r1 * Math.sin(a) + 1e-4, r1 * Math.cos(a)]) } return new T3.LatheGeometry(V2(p), 14) };
  const G = { chest: new T3.LatheGeometry(V2([[.001, -.06], [.15, -.05], [.172, .06], [.18, .2], [.205, .34], [.225, .45], [.2, .54], [.12, .6], [.07, .63], [.001, .64]]), 20), hips: new T3.SphereGeometry(.19, 16, 12), pad: new T3.SphereGeometry(.15, 16, 12), upper: limb(.082, .062, .3, .012), fore: limb(.06, .042, .27, .012), hand: new T3.SphereGeometry(.058, 10, 8), thigh: limb(.122, .078, .47, .02), shin: limb(.07, .046, .46, .024), shoe: new T3.SphereGeometry(.07, 12, 8), lid: new T3.SphereGeometry(.158, 22, 16), visor: new T3.SphereGeometry(.14, 18, 12), bar: new T3.TorusGeometry(.117, .01, 6, 16, Math.PI * .94), stripe: new T3.TorusGeometry(.159, .012, 6, 28, Math.PI), cuff: new T3.CylinderGeometry(.087, .08, .07, 14, 1, true), plate: new T3.CylinderGeometry(.232, .195, .3, 16, 1, true, -.62, 1.24) };
  G.chest.scale(1.12, 1, .74); G.hips.scale(1.02, .8, .82); G.pad.scale(1.02, .62, .9); G.shoe.scale(.82, .68, 1.85); G.lid.scale(.93, 1, 1.1); G.visor.scale(.9, .72, 1); G.plate.scale(1.12, 1, .78);
  const mat = (color, rough = .62, o = {}) => new T3.MeshStandardMaterial({ color, roughness: rough, ...o }), skin = mat('#1b2027', .5), dark = mat('#0c0f13', .25), kits = {};
  const kit = k => kits[k.shirt + k.lid] ??= { shirt: mat(k.shirt), trim: mat(k.trim), pants: mat(k.pants, .55), sock: mat(k.sock), lid: mat(k.lid, .2, { metalness: .25 }), mask: mat(k.mask, .35), shoe: mat('#101317', .4) };
  const numTex = (n, color) => canvasTex(256, 256, c => { c.fillStyle = color; c.font = '800 210px Archivo, "Arial Narrow", Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(n, 128, 138, 226) });
  function figure(k, no, big = 1) {
    const M = kit(k), j = {}, part = (p, g, m, x = 0, y = 0, z = 0, sx = 1) => { const o = new T3.Mesh(g, m); o.position.set(x, y, z); o.scale.x = sx; o.castShadow = true; p.add(o); return o }, joint = (n, p, x, y, z) => { const o = new T3.Group(); o.position.set(x, y, z); p.add(o); return j[n] = o };
    j.root = new T3.Group(); joint('hips', j.root, 0, 1, 0); part(j.hips, G.hips, M.pants, 0, .02, 0); joint('spine', j.hips, 0, .1, 0); part(j.spine, G.chest, M.shirt);
    joint('head', j.spine, 0, .73, .02); part(j.head, G.lid, M.lid, 0, .05, 0); part(j.head, G.visor, dark, 0, .02, .055); for (const y of [-.03, -.07, -.105]) { const b = part(j.head, G.bar, M.mask, 0, y, .07); b.rotation.x = Math.PI / 2 } const st = part(j.head, G.stripe, M.mask, 0, .05, 0); st.rotation.y = Math.PI / 2; st.scale.set(1.08, 1, 1);
    for (const [s, n] of [[1, 'L'], [-1, 'R']]) { // facing +z, his left is +x
      part(j.spine, G.pad, M.shirt, s * .2, .485, 0); joint('arm' + n, j.spine, s * .29, .46, 0); part(j['arm' + n], limbSleeve, M.shirt); part(j['arm' + n], G.cuff, M.trim, 0, -.17, 0); part(j['arm' + n], G.upper, skin); joint('elb' + n, j['arm' + n], 0, -.3, 0); part(j['elb' + n], G.fore, skin); part(j['elb' + n], G.hand, M.trim, 0, -.33, .01);
      joint('leg' + n, j.hips, s * .105, 0, 0); part(j['leg' + n], G.thigh, M.pants); joint('knee' + n, j['leg' + n], 0, -.47, 0); part(j['knee' + n], G.shin, M.sock); part(j['knee' + n], G.shoe, M.shoe, 0, -.5, .055) }
    if (no != null) { const m = new T3.MeshStandardMaterial({ map: numTex(no, k.no), transparent: true, roughness: .6, polygonOffset: true, polygonOffsetFactor: -2 }); for (const back of [0, 1]) { const o = part(j.spine, G.plate, m, 0, .29, 0); o.rotation.y = back * Math.PI; o.castShadow = false } }
    j.root.scale.set(big, 1.03, big); scene.add(j.root); return j;
  }
  const limbSleeve = limb(.105, .088, .15); // the jersey's short sleeve

  /* ---------- Poses. Angles in radians, forward is positive. ---------- */
  const K = ['pitch', 'lean', 'twist', 'nod', 'lL', 'lR', 'kL', 'kR', 'aL', 'aR', 'oL', 'oR', 'eL', 'eR', 'sL', 'sR', 'h', 'hw'], pose = o => K.map(k => o[k] ?? 0), pair = (l, k, a, o, e) => ({ lL: l, lR: l, kL: k, kR: k, aL: a, aR: a, oL: o, oR: o, eL: e, eR: e });
  const POSE = Object.fromEntries(Object.entries({
    stand: { ...pair(.06, .12, .05, .14, .3) }, ready: { ...pair(.62, .95, .35, .2, .55), lean: .55, nod: -.35, sL: .16, sR: .16 }, split: { lL: .75, kL: .75, lR: -.35, kR: .5, aL: .1, aR: .3, oL: .15, oR: .15, eL: .5, eR: .6, lean: .5, nod: -.35 },
    three: { lL: 1.2, kL: 1.7, lR: .95, kR: 1.75, lean: 1.2, nod: -1, aL: .75, aR: 1.3, oL: .1, oR: 0, eL: .9, eR: .05, sL: .2, sR: .2 }, center: { ...pair(.6, .85, 1, -.1, .35), lean: .55, nod: -.4, sL: .12, sR: .12 },
    block: { ...pair(.6, .9, 1.25, .12, .55), lean: .38, nod: -.2, sL: .2, sR: .2 }, up: { ...pair(.05, .1, 2.85, .3, .2), lean: -.08, nod: -.25 }, signal: { ...pair(.02, .05, 3.1, .06, .02) },
    slide: { lL: 1.15, kL: 2.45, lR: .8, kR: 2.25, lean: -.1, nod: .25, aL: .42, aR: .36, oL: -.34, oR: -.34, eL: 1.2, eR: 1.3, sL: .18, sR: .2 }, dive: { pitch: 1.42, lL: -.1, lR: .15, kL: .5, kR: .25, aL: 2.7, aR: 2.3, oL: .1, oR: .3, eL: .1, eR: .3, nod: -.7, h: .2, hw: 1 }, knees: { ...pair(.5, 2.1, .5, .15, .3), lean: .6, nod: .5 },
  }).map(([k, v]) => [k, pose(v)]));
  const lerp = (a, b, u) => a.map((v, i) => v + (b[i] - v) * u);
  // Running, from the stride's phase and the speed in yards a second. back is 1 when he moves backwards.
  const stride = (p, v, back) => { const a = clamp(v / 8.2, 0, 1.08), f = (.22 + .78 * a) * (back ? .7 : 1), leg = q => [.22 * f + .95 * f * Math.sin(q), .28 * f + .18 + 1.35 * f * Math.max(0, Math.cos(q + .25))], [lL, kL] = leg(p), [lR, kR] = leg(p + Math.PI), sw = 1.0 * f * Math.sin(p);
    return pose({ lL, kL, lR, kR, aL: -sw + .1, aR: sw + .1, oL: .14, oR: .14, eL: 1.35 * f + .2 + .25 * sw, eR: 1.35 * f + .2 - .25 * sw, lean: back ? .3 : .1 + .22 * a, nod: back ? -.2 : -.05 - .15 * a, twist: .16 * f * Math.sin(p) }) };
  function apply(j, q) {
    const g = Object.fromEntries(K.map((k, i) => [k, q[i]]));
    j.hips.rotation.x = g.pitch; j.spine.rotation.set(g.lean, g.twist, 0); j.head.rotation.set(g.nod, -g.twist * .8, 0);
    for (const [n, s] of [['L', 1], ['R', -1]]) { j['leg' + n].rotation.set(-g['l' + n], 0, s * g['s' + n]); j['knee' + n].rotation.x = g['k' + n]; j['arm' + n].rotation.set(-g['a' + n], 0, s * g['o' + n]); j['elb' + n].rotation.x = -g['e' + n] }
    const low = n => Math.max(.47 * Math.cos(g['l' + n]) + .53 * Math.cos(g['l' + n] - g['k' + n]), .47 * Math.cos(g['l' + n]) + .07); // foot or knee, whichever is lower
    j.hips.position.y = mix(Math.max(low('L'), low('R')) + .035, g.h, g.hw);
  }

  /* ---------- Paths: smooth curves through the points, without overshooting ---------- */
  function curve(pts) {
    const n = pts.length, s = [1, 2].map(k => pts.slice(1).map((p, i) => (p[k] - pts[i][k]) / (p[0] - pts[i][0]))), m = s.map(v => pts.map((_, i) => { if (!i || i === n - 1) return 0; const a = v[i - 1], b = v[i]; return a * b <= 0 ? 0 : (2 * a * b) / (a + b) }));
    return t => { if (t <= pts[0][0]) return [pts[0][1], pts[0][2]]; if (t >= pts[n - 1][0]) return [pts[n - 1][1], pts[n - 1][2]]; let i = 0; while (pts[i + 1][0] < t) i++; const h = pts[i + 1][0] - pts[i][0], u = (t - pts[i][0]) / h, u2 = u * u, u3 = u2 * u;
      return [0, 1].map(k => (2 * u3 - 3 * u2 + 1) * pts[i][k + 1] + (u3 - 2 * u2 + u) * h * m[k][i] + (3 * u2 - 2 * u3) * pts[i + 1][k + 1] + (u3 - u2) * h * m[k][i + 1]) } }
  const STEP = 1 / 60, men = {};
  for (const [key, m] of Object.entries(P.men)) {
    const at = curve(m.path), line = m.ol || m.dl;
    const doing = m.do || (line ? [[-3, 'three'], [.06, 'block'], ...(m.free ? [[m.free, 'run']] : [])] : [[-3, 'ready'], [.1, 'run']]);
    const face = m.face || (m.side === 'o' ? line ? [[-3, 'up']] : [[-3, 'up'], [.1, 'run']] : line ? [[-3, 'down'], ...(m.free ? [[m.free, 'run']] : [])] : [[-3, 'down'], [1.6, 'run']]);
    const vel = (t, w = .12) => { const a = at(t - w), b = at(t + w); return [(b[0] - a[0]) / (2 * w), (b[1] - a[1]) / (2 * w)] };
    const phase = [rnd() * TAU]; for (let t = P.from; t <= P.to; t += STEP) { const v = Math.hypot(...vel(t, .03)); phase.push(phase.at(-1) + v / (1.5 + .33 * v) * TAU * STEP) }
    men[key] = { ...m, key, at, vel, do: doing, face, phase, fig: figure(P.kits[m.side], m.no, line ? 1.16 : m.side === 'o' && key === 'te' ? 1.06 : 1) };
  }
  const ref = { at: curve(P.ref), fig: figure({ shirt: '#ffffff', trim: '#101317', pants: '#15181c', sock: '#101317', lid: '#101317', mask: '#101317' }) };
  { const st = canvasTex(256, 32, (c, w, h) => { c.fillStyle = '#f2f3f4'; c.fillRect(0, 0, w, h); c.fillStyle = '#14171a'; for (let x = 0; x < w; x += 16) c.fillRect(x, 0, 8, h) }), striped = new T3.MeshStandardMaterial({ map: st, roughness: .7 }), own = kit({ shirt: '#ffffff', lid: '#101317' }).shirt; ref.fig.root.traverse(o => { if (o.material === own) o.material = striped }) }
  const angles = (m, t, what) => { const [x, d] = m.at(t); if (what === 'up') return Math.PI; if (what === 'down') return 0; if (what === 'drop') return Math.PI - .95;
    let v; if (what === 'run') { v = m.vel(t, .2); if (Math.hypot(...v) < .5) { for (let k = 1; k < 30 && Math.hypot(...v) < .5; k++) v = m.vel(t - k * .1, .2) } if (Math.hypot(...v) < .3) return m.side === 'o' ? Math.PI : 0 } else { const [a, b] = what === 'aim' ? [P.catchSpot[0], P.catchSpot[2]] : men[what].at(t); v = [a - x, b - d] }
    return Math.atan2(v[0], -v[1]) };
  const turn = (a, b, u) => { let k = (b - a) % TAU; if (k > Math.PI) k -= TAU; if (k < -Math.PI) k += TAU; return a + k * u };
  const keyed = (list, t, fade, get, join) => { let i = 0; while (i < list.length - 1 && list[i + 1][0] <= t) i++; const now = get(list[i][1], list[i][0]); return i && t - list[i][0] < fade ? join(get(list[i - 1][1], list[i - 1][0]), now, ease((t - list[i][0]) / fade)) : now };
  function stance(m, t, name, since) {
    const [vx, vd] = m.vel(t), v = Math.hypot(vx, vd), ph = m.phase[clamp(Math.round((t - P.from) / STEP), 0, m.phase.length - 1)], h = m.heading, back = v > .4 && vx * Math.sin(h) + vd * -Math.cos(h) < 0, go = stride(back ? -ph : ph, v, back), idle = ['wr', 'qb'].includes(m.key) || t > 6 ? POSE.stand : POSE.ready, run = lerp(idle, go, ease(v / 2.2));
    const arms = (base, o) => { const p = [...base]; for (const k in o) p[K.indexOf(k)] = o[k]; return p };
    if (name === 'run') return run;
    if (name === 'block') return arms(lerp(POSE.block, go, .3 * ease(v / 3)), { aL: 1.2 + .1 * Math.sin(t * 9 + ph), aR: 1.25 + .1 * Math.cos(t * 8), eL: .5, eR: .55, lean: .36 });
    if (name === 'carry') return arms(run, { aL: .62, aR: .55, oL: -.28, oR: -.28, eL: 1.75, eR: 1.75, twist: 0 });
    if (name === 'cock') { const u = ease((t - since) / .4); return arms(run, { aR: mix(.55, .5, u), oR: mix(-.2, 1.75, u), eR: 1.9, aL: mix(.6, 1.35, u), oL: .15, eL: mix(1.7, .5, u), twist: mix(0, -.65, u) }) }
    if (name === 'fire') { const u = ease((t - since) / .16); return arms(run, { aR: mix(.9, 2.3, u), oR: mix(1.6, .35, u), eR: mix(1.9, .15, u), aL: mix(1.35, .1, u), eL: mix(.5, 1.3, u), twist: mix(-.65, .5, u), lean: .25 }) }
    if (name === 'reach') return arms(run, { aL: 1.75, aR: 1.7, oL: -.1, oR: -.1, eL: .45, eR: .5, nod: -.5 });
    if (name === 'up') { const w = .12 * Math.sin(t * 7); return arms(v > 1 ? run : POSE.stand, { aL: 2.7 + w, aR: 2.8 - w, oL: .3, oR: .25, eL: .2, eR: .2, nod: -.25 }) }
    return POSE[name];
  }

  /* ---------- The ball ---------- */
  const ball = new T3.Mesh(new T3.LatheGeometry(V2([[.001, -.158], [.03, -.142], [.066, -.095], [.088, -.03], [.09, 0], [.088, .03], [.066, .095], [.03, .142], [.001, .158]]), 14), mat('#7c3f1d', .5, { emissive: '#3a1a08', emissiveIntensity: .5 })); ball.castShadow = true;
  for (const y of [-.1, .1]) { const r = new T3.Mesh(new T3.TorusGeometry(.064, .008, 6, 16), mat('#f3efe6')); r.rotation.x = Math.PI / 2; r.position.y = y; ball.add(r) } scene.add(ball);
  const tmp = new T3.Vector3(), tmp2 = new T3.Vector3(), UPV = new T3.Vector3(0, 1, 0), release = V(18.6, 2.35, 67.1), target = V(...P.catchSpot), PEAK = 10.7 * (P.catchAt - P.throwAt) ** 2 / 8;
  const flight = u => new T3.Vector3().lerpVectors(release, target, u).add(new T3.Vector3(0, 4 * PEAK * u * (1 - u), 0));
  const trailMat = new T3.MeshBasicMaterial({ color: '#ff3b3b', transparent: true, opacity: .8, depthWrite: false, blending: T3.AdditiveBlending, fog: false }), trail = new T3.Mesh(new T3.TubeGeometry(new T3.CatmullRomCurve3(Array.from({ length: 40 }, (_, i) => flight(i / 39))), 160, .045, 6), trailMat); trail.frustumCulled = false; scene.add(trail);
  const hands = (m, both, out) => { m.fig.elbR.getWorldPosition(out); const w = m.fig.elbR.localToWorld(tmp2.set(0, -.4, .05)); if (!both) return out.copy(w); out.copy(w); return out.add(m.fig.elbL.localToWorld(tmp2.set(0, -.4, .05))).multiplyScalar(.5) };
  function placeBall(t) {
    const q = men.qb, w = men.wr; ball.quaternion.identity();
    if (t < 0) { ball.position.copy(V(P.hash, .13, P.los)); ball.rotation.set(Math.PI / 2, 0, 0) }
    else if (t < P.throwAt) { hands(q, t < 5.1, ball.position); if (t < .22) ball.position.lerp(V(P.hash, .5, P.los - .4), 1 - ease(t / .22)); ball.rotation.set(1.1, q.heading, .5); if (t > 5.4) ball.position.lerp(release, ease((t - 5.4) / .2)) }
    else if (t < P.catchAt) { const u = (t - P.throwAt) / (P.catchAt - P.throwAt); ball.position.copy(flight(u)); tmp.copy(flight(Math.min(1, u + .01))).sub(flight(Math.max(0, u - .01))).normalize(); ball.quaternion.setFromUnitVectors(UPV, tmp); ball.rotateY(t * 30); if (u > .93) ball.position.lerp(hands(w, true, new T3.Vector3()), ease((u - .93) / .07)) }
    else { hands(w, t < 9.5, ball.position); ball.rotation.set(.4, w.heading + 1.2, 1.2) }
    const u = (t - P.throwAt) / (P.catchAt - P.throwAt); trail.visible = u > 0 && t < P.catchAt + 1.6; if (trail.visible) { const n = trail.geometry.index.count / 160; trail.geometry.setDrawRange(view === 'top' ? 0 : Math.floor(Math.max(0, clamp(u, 0, 1) - .5) * 160) * n, Math.floor((view === 'top' ? clamp(u, 0, 1) : Math.min(.5, clamp(u, 0, 1))) * 160) * n); trailMat.opacity = .75 * (1 - ease((t - P.catchAt) / 1.4)) }
  }

  /* ---------- Paths on the ground, for the view from above ---------- */
  const path2 = (m, color, w, a, b) => { const N = 150, pos = [], idx = []; for (let i = 0; i <= N; i++) { const t = mix(a, b, i / N), [x, d] = m.at(t), v = m.vel(t, .15), l = Math.hypot(...v) || 1, nx = v[1] / l * w, nd = -v[0] / l * w; pos.push(x + nx, .05, -(d + nd), x - nx, .05, -(d - nd)); if (i < N) idx.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2) }
    const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.BufferAttribute(new Float32Array(pos), 3)); g.setIndex(idx); const o = new T3.Mesh(g, new T3.MeshBasicMaterial({ color, side: T3.DoubleSide, transparent: true, opacity: .95, fog: false })); o.frustumCulled = false; scene.add(o); return t => { o.visible = view === 'top' && t > a; g.setDrawRange(0, Math.floor(clamp((t - a) / (b - a), 0, 1) * N) * 6) } };
  const routes = [path2(men.wr, '#ffd23c', .17, 0, 8.5), path2(men.qb, '#ffffff', .14, 0, 5.6)];

  /* ---------- Rain ---------- */
  const drops = 1500, rp = new Float32Array(drops * 6), re = new Float32Array(drops * 2); for (let i = 0; i < drops; i++) { const a = [rnd() * 50, rnd() * 24, rnd() * 50]; rp.set([...a, ...a], i * 6); re.set([0, 1], i * 2) }
  const rg = new T3.BufferGeometry(); rg.setAttribute('position', new T3.BufferAttribute(rp, 3)); rg.setAttribute('e', new T3.BufferAttribute(re, 1));
  const rain = new T3.LineSegments(rg, new T3.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, c: { value: new T3.Vector3() } }, vertexShader: 'attribute float e;uniform float t;uniform vec3 c;varying float a;void main(){vec3 p=position;p.y-=t*17.;p.x+=t*2.;p=mod(p-c+vec3(25.,12.,25.),vec3(50.,24.,50.))-vec3(25.,12.,25.)+c;p.y+=e*.42;p.x-=e*.05;vec4 m=modelViewMatrix*vec4(p,1.);a=smoothstep(1.5,7.,-m.z)*(1.-smoothstep(16.,25.,-m.z));gl_Position=projectionMatrix*m;}', fragmentShader: 'varying float a;void main(){gl_FragColor=vec4(.78,.86,1.,.2*a);}' })); rain.frustumCulled = false; scene.add(rain);

  /* ---------- Cameras ---------- */
  let view = 'tv', size = [1, 1];
  const shot = (list, t) => { let i = 0; while (i < list.length - 2 && list[i + 1][0] <= t) i++; const a = list[i], b = list[i + 1], pts = k => curve(list.map(p => [p[0], p[k], p[k + 1]])); return { pos: [1, 2, 3].map(k => curve(list.map(p => [p[0], p[k], 0]))(t)[0]), look: [4, 5, 6].map(k => curve(list.map(p => [p[0], p[k], 0]))(t)[0]), fov: mix(a[7], b[7], ease((t - a[0]) / (b[0] - a[0]))) } };
  const OPEN = [[-3, 2, 9.5, 45, 6.5, .5, 79, 40], [0, 4, 6.4, 51.5, 7, 1, 78, 40], [2.4, 4.5, 4.8, 54, 7.5, 1.3, 72, 41], [4, 8.6, 4.2, 54.6, 13.5, 1.5, 72, 41], [5.5, 14, 4, 57.6, 19, 2.6, 76, 42], [6.3, 15.6, 6.2, 65, 20.6, 6.6, 90, 44], [7.15, 17.6, 8.6, 82, 22.3, 3.6, 105, 44]];
  const CATCH = [[7.15, 27.9, 1.15, 112.6, 21.9, 1.6, 105.6, 42], [7.9, 27.4, 1.0, 112.2, 22.7, 1.1, 106.8, 38], [8.8, 26.4, .95, 112.4, 23.5, .95, 108.2, 36], [10.2, 22.8, 1.2, 113, 23.6, 1.25, 108.4, 38], [12, 20.4, 1.5, 112.6, 23.5, 1.3, 108.2, 38]];
  function aimCamera(t) {
    const tall = size[1] > size[0]; let s, up = UPV;
    if (view === 'tv') s = shot(t < 7.15 ? OPEN : CATCH, t);
    else if (view === 'qb') { const c = curve([[-3, 3.08, 62.5], [.4, 3, 60.4], [1.6, 2.4, 56.6], [2.6, 3, 56.2], [4, 9, 56.4], [5.6, 15.8, 59.6], [6.5, 18, 63], [12, 19.4, 66]])(t), l = curve([[-3, 4, 80], [2.4, 6, 80], [5.6, 20, 92], [8, 22.4, 105], [12, 22.6, 106]])(t); s = { pos: [c[0], 2.75, c[1]], look: [l[0], 1.9, l[1]], fov: t > 6 ? mix(44, 24, ease((t - 6) / 1.8)) : 44 } }
    else { s = { pos: [4.2, 60, 86], look: [4.2, 0, 86.01], fov: 40 }; up = tall ? new T3.Vector3(0, 0, -1) : new T3.Vector3(-1, 0, 0); s.pos[0] = s.look[0] = tall ? 3.5 : 6 }
    camera.up.copy(up); camera.position.copy(V(...s.pos)); camera.lookAt(V(...s.look));
    // On a tall screen the picture is widened, so nobody is cut off at the sides.
    const asp = size[0] / size[1]; if (view === 'top') { const need = tall ? Math.max(56 / asp, 58) : Math.max(54, 60 / asp); camera.fov = 2 * Math.atan(need / 2 / 60) * 180 / Math.PI } else { const h = 2 * Math.atan(Math.tan(s.fov * Math.PI / 360) * 1.5); camera.fov = asp >= 1.5 ? s.fov : Math.min(s.fov * 1.5, 2 * Math.atan(Math.tan(h / 2) / asp) * 180 / Math.PI) }
    camera.aspect = asp; camera.updateProjectionMatrix();
  }

  /* ---------- Name tags ---------- */
  const tags = Object.values(men).filter(m => m.name).map(m => { const el = Object.assign(document.createElement('span'), { className: 'ptag ' + m.side, textContent: m.name }); host.append(el); return { m, el } });
  function placeTags(t) { const boxes = [];
    for (const { m, el } of tags) { const show = m.key === 'qb' ? t < 6.8 : m.key === 'wr' ? view !== 'tv' || t < 9 : t > 5.8 && t < 7.75 || view === 'top'; m.fig.head.getWorldPosition(tmp); tmp.y = Math.max(tmp.y, .8) + .42; tmp.project(camera); const x = (tmp.x + 1) / 2 * size[0], y = (1 - tmp.y) / 2 * size[1], w = el.offsetWidth / 2 || 50, on = show && tmp.z < 1 && x > -10 && x < size[0] + 10 && y > 20 && y < size[1] - 30; el.style.opacity = on ? 1 : 0; if (!on) continue;
      let cx = clamp(x, w + 6, size[0] - w - 6), cy = y; for (const b of boxes) if (Math.abs(b[0] - cx) < b[2] + w + 4 && Math.abs(b[1] - cy) < 24) cy = b[1] + (view === 'top' ? 46 : -26); boxes.push([cx, cy, w]); el.style.transform = `translate(${cx - w}px, ${cy}px) translateY(-100%)` } }

  /* ---------- One moment of the play ---------- */
  let now = P.from, wet = 0;
  function render(t = now) {
    now = t;
    for (const m of Object.values(men)) { const [x, d] = m.at(t); m.fig.root.position.copy(V(x, 0, d)); m.heading = keyed(m.face, t, .4, w => angles(m, t, w), turn); m.fig.root.rotation.y = m.heading; apply(m.fig, keyed(m.do, t, .28, (n, s) => stance(m, t, n, s), lerp)) }
    { const [x, d] = ref.at(t), v = 2 * (ref.at(t + .1)[1] - ref.at(t - .1)[1]) * 2.5; ref.fig.root.position.copy(V(x, 0, d)); ref.fig.root.rotation.y = -Math.PI / 2 + (t < 7 ? -.5 : .25); apply(ref.fig, lerp(lerp(POSE.stand, stride(t * 9, v, 0), ease(v / 3)), POSE.signal, ease((t - P.signal) / .35))) }
    scene.updateMatrixWorld(); placeBall(t); routes.forEach(f => f(t)); scrim.visible = gain.visible = t < P.throwAt + .8; aimCamera(t);
    const c = view === 'tv' ? t < 7.15 ? [ball.position.x * .6 + 3, -ball.position.z + 4] : [22, 105] : [ball.position.x, -ball.position.z], w = view === 'top' ? 42 : 24; sun.target.position.copy(V(c[0], 0, c[1])); sun.position.copy(V(c[0] - 20, 46, c[1] - 14)); if (sun.shadow.camera.right !== w) { Object.assign(sun.shadow.camera, { left: -w, right: w, top: w, bottom: -w }); sun.shadow.camera.updateProjectionMatrix() }
    rain.visible = view !== 'top'; rain.material.uniforms.t.value = wet; rain.material.uniforms.c.value.copy(camera.position);
    renderer.render(scene, camera); placeTags(t); onTick?.(t);
  }
  const rateAt = t => view === 'tv' ? P.slow.reduce((r, [a, b, k]) => t >= a && t < b ? k : r, 1) : 1;
  function fit() { const r = host.getBoundingClientRect(); if (!r.width) return; size = [r.width, r.height]; renderer.setSize(r.width, r.height); render() }
  let raf = 0, last = 0, speed = 1; const ro = new ResizeObserver(fit); ro.observe(host);
  const api = { P, get t() { return now }, get playing() { return !!raf }, get view() { return view },
    // Film one step, for the clip and the tests: seconds of screen time.
    step(dt) { wet += dt * rateAt(now) * speed; render(Math.min(P.to, now + dt * rateAt(now) * speed)); return now < P.to },
    play() { if (raf) return; if (now >= P.to - .01) now = P.from; last = performance.now(); const loop = n => { if (!host.isConnected) return api.close(); const dt = Math.min(.05, (n - last) / 1000); last = n; raf = requestAnimationFrame(loop); if (!api.step(dt)) api.pause() }; raf = requestAnimationFrame(loop); onTick?.(now) },
    pause() { cancelAnimationFrame(raf); raf = 0; onTick?.(now) }, seek(t, w) { if (w != null) wet = w; render(clamp(t, P.from, P.to)) }, look(v) { view = v; render() }, pace(v) { speed = v },
    close() { cancelAnimationFrame(raf); raf = 0; ro.disconnect(); scene.traverse(o => { o.geometry?.dispose(); o.material?.dispose?.() }); made.forEach(t => t.dispose()); renderer.dispose(); renderer.forceContextLoss() } };
  fit(); return api;
};
