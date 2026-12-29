/* A big play, rebuilt in 3D from the snap to the finish. js/bigplay.js loads this file, js/players.js, js/vendor/player-1.js and js/vendor/three-188.js when a play is opened.
   Everything on the field is a function of the play clock t, in seconds from the snap, so it can be scrubbed, slowed down and filmed.
   Field units are yards. x is the distance right of the middle of the field as the offense sees it. d is the distance from the offense's own goal line. */
const PLAYS = {
  /* What is on record: under center on the right hash, a man in motion, four rushers and six in the box, Stroud out of the pocket (FTN charting);
     rolled right, threw to the back right corner, Harrison barely beat Mac McWilliams and slid with a shin down; rain (game reports).
     The snap came with 0:55 left and the score with 0:46 left, so the play lasts nine seconds. The other routes and steps are drawn by us. */
  '2026_16_HOU_PHI': {
    from: -3, to: 12, snap: 0, throwAt: 5.6, catchAt: 7.9, los: 71, hash: 3.08, catchSpot: [22.95, 1.92, 107.45],
    clock: t => Math.max(46, 55 - Math.max(0, Math.floor(t))), endzone: ['EAGLES', '#0b5f3c', '#ffffff'],
    kits: { o: { id: 'o', shirt: '#cdd2d7', trim: '#0c1f38', cuff: '#b3122e', cuff2: '#0c1f38', edge: '#b3122e', pants: '#c9ced3', stripe: [['#0c1f38', -12, -3], ['#b3122e', 3, 12]], sock: '#0c1f38', under: '#0c1f38', glove: '#c4c9ce', palm: '#0c1f38', lid: '#0b1a2e', mask: '#b3122e', no: '#0c1f38', shoe: '#c9ced3' },
      d: { id: 'd', shirt: '#07593a', trim: '#e9edef', cuff: '#e9edef', edge: '#101417', pants: '#a3aaaf', stripe: [['#07593a', -9, 9]], sock: '#07593a', under: '#15181c', glove: '#15181c', lid: '#054c31', mask: '#b9c0c4', no: '#f4f6f7', shoe: '#15181c', sole: '#20242a' } },
    // side, [t, x, d] points, extras. do: [t, pose]. face: [t, target], where a target is 'run', 'up', 'down', 'ball' or another man's key.
    men: {
      qb: { side: 'o', no: 7, name: 'C.J. Stroud', path: [[-3, 3.08, 70], [0, 3.08, 70], [.5, 2.9, 67.6], [1.3, 2.5, 63.9], [1.9, 2.3, 63], [2.5, 2.9, 62.9], [3.2, 6.2, 62.3], [4.1, 11.6, 63], [5, 16.2, 65], [5.6, 18.2, 66.6], [6.3, 19.6, 68], [7.2, 20.2, 69], [8.6, 20.3, 69.6], [9.4, 20.8, 74], [12, 21.5, 92]], do: [[-3, 'center'], [.05, 'carry'], [5.0, 'throw'], [6.3, 'run'], [8.3, 'up'], [9.6, 'run']], face: [[-3, 'up'], [.1, 'drop'], [1.3, 'up'], [2.6, 'run'], [4.9, 'aim'], [6.2, 'up'], [9, 'run']] },
      wr: { side: 'o', no: 18, name: 'Marvin Harrison Jr.', path: [[-3, 18.4, 70.4], [0, 18.4, 70.4], [.7, 18.4, 73.2], [1.7, 18, 81.5], [2.7, 16.4, 89], [3.5, 14.6, 92.3], [4.4, 14.4, 93.6], [5.2, 15.4, 95.4], [6, 17.4, 98.9], [7, 20.4, 103.8], [7.9, 22.7, 107.1], [8.5, 23.6, 108.3], [9, 23.7, 108.45], [12, 23.7, 108.45]], do: [[-3, 'split'], [.05, 'run'], [7.2, 'reach'], [7.99, 'slide'], [9.7, 'joy']], face: [[-3, 'up'], [.2, 'run'], [9.1, 'up']] },
      cb: { side: 'd', no: 22, name: 'Mac McWilliams', path: [[-3, 17.6, 77.5], [0, 17.6, 77.8], [.8, 17.4, 80.4], [1.7, 17, 84.6], [2.7, 15.6, 90.4], [3.5, 14, 93.8], [4.4, 13.6, 94.7], [5.2, 14, 95.6], [6, 15.9, 98.4], [7, 19, 102.9], [7.85, 21.5, 106.1], [8.4, 22.1, 107], [12, 22.1, 107]], do: [[-3, 'ready'], [.1, 'run'], [7.25, 'play'], [7.62, 'dive'], [8.15, 'down'], [10.4, 'knees']], face: [[-3, 'down'], [1.5, 'down'], [1.9, 'run'], [3.4, 'qb'], [4.8, 'qb'], [5.3, 'run']] },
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
  const renderer = new T3.WebGLRenderer({ antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!still });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); renderer.toneMapping = T3.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.02; renderer.shadowMap.enabled = true; renderer.shadowMap.type = T3.PCFShadowMap;
  host.append(renderer.domElement);
  const scene = new T3.Scene(), camera = new T3.PerspectiveCamera(40, 1, .1, 420); scene.background = new T3.Color('#05080d'); scene.fog = new T3.FogExp2('#1a2431', .0048);
  scene.add(new T3.HemisphereLight('#c4d4ee', '#1c3222', .38));
  const sun = new T3.DirectionalLight('#fff7ea', 2.05); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 120 }); sun.shadow.bias = -.0002; sun.shadow.normalBias = .014; sun.shadow.radius = 2.2; scene.add(sun, sun.target);
  for (const [c, k, p] of [['#dfe9ff', 1.25, [-60, 46, -170]], ['#eaf1ff', .85, [70, 46, -120]]]) { const l = new T3.DirectionalLight(c, k); l.position.set(...p); l.target.position.set(0, 0, -80); scene.add(l, l.target) }
  // What helmets, visors and wet cloth reflect: a dark bowl with banks of lights around the rim and grass below.
  { const env = new T3.Scene(), box = (w, h, x, y, z, c) => { const m = new T3.Mesh(new T3.PlaneGeometry(w, h), new T3.MeshBasicMaterial({ color: c, side: T3.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, y > 0 ? 0 : 99, 0); env.add(m) }; env.background = new T3.Color('#0a1018');
    for (let i = 0; i < 14; i++) { const q = i / 14 * TAU; box(2.6, .7, 10 * Math.cos(q), 5.2, 10 * Math.sin(q), new T3.Color(17, 17.5, 18.5)); box(4.8, 3, 12 * Math.cos(q), 2, 12 * Math.sin(q), new T3.Color('#2b343d')) } box(80, 80, 0, -1.2, 0, new T3.Color('#2a4a2c')); const pm = new T3.PMREMGenerator(renderer); scene.environment = pm.fromScene(env, .02).texture; scene.environmentIntensity = .8; pm.dispose() }
  const made = [], canvasTex = (w, h, draw) => { const c = Object.assign(document.createElement('canvas'), { width: w, height: h }); draw(c.getContext('2d'), w, h); const t = new T3.CanvasTexture(c); t.colorSpace = T3.SRGBColorSpace; t.anisotropy = 8; made.push(t); return t };

  /* ---------- The field: the part from midfield to the stands is drawn sharply, the rest is plain grass ---------- */
  const D0 = 48, D1 = 116, X = 32, S = 32, px = x => (x + X) * S, py = d => (D1 - d) * S;
  const turf = canvasTex(X * 2 * S, (D1 - D0) * S, (c, w, h) => {
    for (let d = D0; d < D1; d += 5) { c.fillStyle = (d - 48) / 5 % 2 < 1 ? '#3f6231' : '#385a2d'; c.fillRect(0, py(d + 5), w, 5 * S) }
    // Wear: darker, muddier patches down the middle and by the hash marks.
    for (let i = 0; i < 900; i++) { const x = px((rnd() + rnd() + rnd() - 1.5) * 24), y = rnd() * h, r = (4 + rnd() * 30), g = c.createRadialGradient(x, y, 0, x, y, r), k = rnd() < .5 ? '60,62,34' : '30,58,28'; g.addColorStop(0, `rgba(${k},.20)`); g.addColorStop(1, `rgba(${k},0)`); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2) }
    const F = 26.65; c.fillStyle = P.endzone[1]; c.globalAlpha = .72; c.fillRect(px(-F), py(110), F * 2 * S, 10 * S); c.globalAlpha = 1;
    c.fillStyle = '#eef2ee'; const bar = (x, d, w2, h2) => c.fillRect(px(x), py(d), w2 * S, h2 * S);
    bar(-F - 2, 112, 2 * F + 4, 2); bar(-F - 2, 112, 2, D1 - D0); bar(F, 112, 2, D1 - D0); bar(-F, 100.12, 2 * F, .24);
    for (let d = 50; d < 100; d++) if (d % 5) for (const x of [-3.28, 2.9, -F + .3, F - .95]) bar(x, d + .05, .65, .11); else bar(-F, d + .06, 2 * F, .12);
    c.save(); c.translate(px(0), py(105)); c.fillStyle = P.endzone[2]; c.font = `800 ${6.4 * S}px Archivo, "Arial Narrow", Arial, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; try { c.letterSpacing = `${1.5 * S}px` } catch { } c.fillText(P.endzone[0], 0, .35 * S, 44 * S); c.restore();
    for (const d of [50, 60, 70, 80, 90]) for (const s of [-1, 1]) { c.save(); c.translate(px(s * 15.6), py(d)); c.rotate(s < 0 ? Math.PI / 2 : -Math.PI / 2); c.fillStyle = '#eef2ee'; c.font = `800 ${2.6 * S}px Archivo, Arial, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; const n = String(Math.min(d, 100 - d)); c.fillText(n[0], -1.25 * S, 0); c.fillText(n[1], 1.25 * S, 0); c.restore() }
    const img = c.getImageData(0, 0, w, h), a = img.data; for (let i = 0; i < a.length; i += 4) { const n = 1 + (rnd() - .5) * .22; a[i] *= n * .97; a[i + 1] *= n * .97; a[i + 2] *= n * .95 } c.putImageData(img, 0, 0);
  });
  const flat = (w, l, x, d, y, mat) => { const m = new T3.Mesh(new T3.PlaneGeometry(w, l), mat); m.rotation.x = -Math.PI / 2; m.position.copy(V(x, y, d)); m.receiveShadow = true; scene.add(m); return m };
  // Blades: a small patch of grass, repeated, gives the ground its grain and its bumps.
  const GN = 256, grain = (() => { const H = new Float32Array(GN * GN); for (let i = 0; i < 5200; i++) { const x = rnd() * GN, y = rnd() * GN, a = rnd() * TAU, l = 6 + rnd() * 13, top = .35 + rnd() * .65; for (let k = 0; k < l; k += .5) { const u = k / l, hx = (x + Math.cos(a) * k + GN) & 255, hy = (y + Math.sin(a) * k + GN) & 255, v = top * (.35 + .65 * u), j = hy * GN + hx; if (H[j] < v) H[j] = v } }
    const d = new Uint8Array(GN * GN * 4); for (let y = 0; y < GN; y++) for (let x = 0; x < GN; x++) { const g = (i, j) => H[((y + j) & 255) * GN + ((x + i) & 255)], nx = (g(-1, 0) - g(1, 0)) * 1.1, ny = (g(0, -1) - g(0, 1)) * 1.1, l = Math.hypot(nx, ny, 1), i = (y * GN + x) * 4; d[i] = (nx / l * .5 + .5) * 255; d[i + 1] = (ny / l * .5 + .5) * 255; d[i + 2] = (1 / l * .5 + .5) * 255; d[i + 3] = g(0, 0) * 255 }
    const t = new T3.DataTexture(d, GN, GN); t.wrapS = t.wrapT = T3.RepeatWrapping; t.generateMipmaps = true; t.minFilter = T3.LinearMipmapLinearFilter; t.magFilter = T3.LinearFilter; t.anisotropy = 8; t.needsUpdate = true; made.push(t); return t })();
  const sod = (o, w, l) => { const g = grain.clone(); g.repeat.set(w / 1.1, l / 1.1); g.needsUpdate = true; made.push(g); const m = new T3.MeshStandardMaterial({ ...o, normalMap: g, roughness: .78, metalness: 0, envMapIntensity: .55 }); m.normalScale.set(1.1, 1.1); m.onBeforeCompile = q => { q.fragmentShader = q.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n float gh=texture2D(normalMap,vNormalMapUv).a, gw=texture2D(normalMap,vNormalMapUv*.137).a; diffuseColor.rgb*=mix(.42,1.5,gh)*mix(.86,1.16,gw);') }; return m };
  flat(X * 2, D1 - D0, 0, (D0 + D1) / 2, 0, sod({ map: turf }, X * 2, D1 - D0));
  flat(400, 400, 0, 50, -.03, sod({ color: '#35552b' }, 400, 400));
  // Standing blades around whatever the camera is watching. The patch follows the camera, the blades stay where they are.
  const PATCH = 11, BL = 70000, blades = (() => { const p = new Float32Array(BL * 9), r = new Float32Array(BL * 12), n = new Float32Array(BL * 9); for (let i = 0; i < BL; i++) { const x = rnd() * PATCH, z = rnd() * PATCH, a = rnd() * TAU, h = .016 + rnd() * .022, w = .006, lean = .012 + rnd() * .022, b = rnd() * TAU; for (let k = 0; k < 3; k++) { p.set(k < 2 ? [Math.cos(a) * w * (k ? 1 : -1), 0, Math.sin(a) * w * (k ? 1 : -1)] : [Math.cos(b) * lean, h, Math.sin(b) * lean], (i * 3 + k) * 3); r.set([x, z, k === 2 ? 1 : 0, rnd()], (i * 3 + k) * 4); n.set([Math.cos(b) * .5, .86, Math.sin(b) * .5], (i * 3 + k) * 3) } }
    const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.BufferAttribute(p, 3)); g.setAttribute('normal', new T3.BufferAttribute(n, 3)); g.setAttribute('root', new T3.BufferAttribute(r, 4)); const m = new T3.MeshStandardMaterial({ roughness: .6, side: T3.DoubleSide, envMapIntensity: .6 }), at = { value: new T3.Vector2() };
    m.onBeforeCompile = q => { q.uniforms.at = at; q.uniforms.turf = { value: turf }; q.vertexShader = q.vertexShader.replace('#include <common>', `#include <common>\nattribute vec4 root;uniform vec2 at;uniform sampler2D turf;varying vec3 vT;`).replace('#include <begin_vertex>', `vec2 rt=mod(root.xy-at,vec2(${PATCH}.))-vec2(${PATCH / 2})+at; float rim=1.-smoothstep(.78,1.,length(rt-at)/${PATCH / 2}); vec3 transformed=position*vec3(1.,rim,1.)+vec3(rt.x,0.,rt.y); vT=texture2D(turf,vec2((rt.x+${X}.)/${X * 2}.,(-rt.y-${D0}.)/${D1 - D0}.)).rgb*mix(.62,1.32,root.z)*mix(.8,1.2,root.w);`); q.fragmentShader = q.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vT;').replace('#include <color_fragment>', 'diffuseColor.rgb*=vT;').replace('#include <normal_fragment_begin>', T3.ShaderChunk.normal_fragment_begin.replace(/gl_FrontFacing \? 1\.0 : - ?1\.0/, '1.0')) };
    const o = new T3.Mesh(g, m); o.receiveShadow = true; o.frustumCulled = false; scene.add(o); return { o, at: at.value } })();
  const glowLine = (d, color) => flat(53.3, .2, 0, d, .012, new T3.MeshBasicMaterial({ color, transparent: true, opacity: .85 })), scrim = glowLine(P.los, '#3f8cff'), gain = glowLine(P.los + 10, '#ffcf2e');
  const post = new T3.MeshStandardMaterial({ color: '#f4c81e', roughness: .4, emissive: '#5a4300', emissiveIntensity: .5 }), pole = (r, l, x, y, d, rz = 0, rx = 0) => { const m = new T3.Mesh(new T3.CylinderGeometry(r, r, l, 10), post); m.position.copy(V(x, y, d)); m.rotation.set(rx, 0, rz); m.castShadow = true; scene.add(m) };
  pole(.13, 3.33, 0, 1.67, 112.2); pole(.1, 2.2, 0, 3.33, 111.1, 0, Math.PI / 2); pole(.09, 6.17, 0, 3.33, 110, Math.PI / 2); for (const s of [-1, 1]) pole(.07, 11, s * 3.08, 8.8, 110);
  for (const x of [-26.9, 26.9]) for (const d of [100, 110]) { const m = new T3.Mesh(new T3.BoxGeometry(.13, .5, .13), new T3.MeshStandardMaterial({ color: '#ff5a14', emissive: '#7a2200' })); m.position.copy(V(x, .25, d)); m.castShadow = true; scene.add(m) }

  /* ---------- The stadium ---------- */
  const ring = (rows, mat, rep) => { // rows: [half width, half length, height]
    const N = 96, pos = [], uv = [], idx = []; rows.forEach(([a, b, y], j) => { for (let i = 0; i <= N; i++) { const q = i / N * TAU, c = Math.cos(q), s = Math.sin(q), k = 1 / Math.pow(Math.pow(Math.abs(c), 4) + Math.pow(Math.abs(s), 4), .25); pos.push(a * k * c, y, -52 + b * k * s); uv.push(i / N * rep[0], j / (rows.length - 1) * rep[1]) } });
    for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + N + 1; idx.push(a, b, a + 1, b, b + 1, a + 1) }
    const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('uv', new T3.BufferAttribute(new Float32Array(uv), 2)); g.setIndex(idx); mat.side = T3.DoubleSide; scene.add(new T3.Mesh(g, mat)) };
  const crowd = canvasTex(2048, 1024, (c, w, h) => { c.fillStyle = '#0a0e13'; c.fillRect(0, 0, w, h); const coat = ['#0d4a33', '#0b3d2b', '#116343', '#7d868d', '#c9ced2', '#1d242b', '#12171c', '#2b323a', '#3a2f2b', '#5d656c', '#101418', '#23415a'], face = ['#8a6a55', '#6d5141', '#4b382e', '#a8866f', '#5b4538'];
    for (let y = 14; y < h + 20; y += 25) for (let x = (y / 25 | 0) % 2 * 9; x < w; x += 18) { if (rnd() < .05) continue; const o = (rnd() - .5) * 8, v = (rnd() - .5) * 5, l = .55 + rnd() * .65; c.globalAlpha = l > 1 ? 1 : l; c.fillStyle = coat[rnd() * coat.length | 0]; c.beginPath(); c.ellipse(x + o, y + 10 + v, 7.5, 11, 0, 0, TAU); c.fill(); c.fillStyle = rnd() < .45 ? coat[rnd() * coat.length | 0] : '#241c18'; c.beginPath(); c.arc(x + o, y - 4 + v, 4.7, 0, TAU); c.fill(); c.fillStyle = face[rnd() * face.length | 0]; c.beginPath(); c.arc(x + o, y - 2.4 + v, 3.5, 0, TAU); c.fill(); if (rnd() < .07) { c.fillStyle = '#e9edf0'; c.fillRect(x + o - 8, y - 14 + v, 13, 5) } }
    c.globalAlpha = .5; c.fillStyle = '#05080b'; for (let x = 0; x < w; x += 512) c.fillRect(x, 0, 26, h); c.globalAlpha = 1 });
  crowd.wrapS = crowd.wrapT = T3.RepeatWrapping; const seats = tint => new T3.MeshBasicMaterial({ map: crowd, color: tint });
  const board = canvasTex(2048, 64, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#0d6a45'); g.addColorStop(1, '#084a30'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.fillStyle = '#e8f3ee'; c.font = '800 40px Archivo, Arial, sans-serif'; c.textBaseline = 'middle'; c.textAlign = 'center'; for (let i = 0; i < 4; i++) c.fillText(['TOUCHDOWN', 'THE PLAYCALLER'][i % 2], 256 + i * 512, 34) }); board.wrapS = T3.RepeatWrapping;
  const ribbon = canvasTex(2048, 64, (c, w, h) => { c.fillStyle = '#063b28'; c.fillRect(0, 0, w, h); c.fillStyle = '#7fe0b4'; for (let x = 0; x < w; x += 8) for (let y = 6; y < h; y += 8) { c.globalAlpha = .15 + .5 * Math.max(0, Math.sin(x / w * TAU * 6 + y * .03)); c.fillRect(x, y, 5, 5) } }); ribbon.wrapS = T3.RepeatWrapping;
  ring([[37, 71, 0], [37, 71, .25]], new T3.MeshBasicMaterial({ color: '#0a0d10' }), [1, 1]); ring([[37, 71, .25], [37, 71, 1.35]], new T3.MeshBasicMaterial({ map: board, color: '#8d9a94' }), [9, 1]); ring([[37, 71, 1.35], [37.5, 71.5, 1.5]], new T3.MeshBasicMaterial({ color: '#2c353c' }), [1, 1]);
  ring([[37.5, 71.5, 1.5], [62, 96, 15]], seats('#c3ccd6'), [11, 1.25]); ring([[62, 96, 15], [61, 95, 17.2]], new T3.MeshBasicMaterial({ color: '#0f151b' }), [1, 1]); ring([[60.6, 94.6, 17.2], [60.6, 94.6, 18.5]], new T3.MeshBasicMaterial({ map: ribbon }), [8, 1]); ring([[61, 95, 18.5], [88, 122, 42]], seats('#8c96a2'), [14, 1.6]); ring([[88, 122, 42], [70, 104, 50]], new T3.MeshBasicMaterial({ color: '#0a0f15' }), [1, 1]);
  // Lights under the edge of the roof: rows of lamps, each bank with its own glow.
  const halo = canvasTex(128, 128, c => { const g = c.createRadialGradient(64, 64, 2, 64, 64, 64); g.addColorStop(0, '#ffffff'); g.addColorStop(.1, '#eaf3ffa0'); g.addColorStop(.35, '#a8c8ff26'); g.addColorStop(1, '#a8c8ff00'); c.fillStyle = g; c.fillRect(0, 0, 128, 128) }), lampMat = new T3.MeshBasicMaterial({ color: new T3.Color(9, 9.4, 10), fog: false }), lamp = new T3.SphereGeometry(.42, 8, 6);
  { const N = 26, lamps = new T3.InstancedMesh(lamp, lampMat, N * 12), o = new T3.Object3D(); let n = 0; for (let i = 0; i < N; i++) { const q = (i + .5) / N * TAU, c = Math.cos(q), s = Math.sin(q), k = 1 / Math.pow(c ** 4 + s ** 4, .25), x = 71 * k * c, z = -52 + 105 * k * s, a = Math.atan2(x, z + 52), sp = new T3.Sprite(new T3.SpriteMaterial({ map: halo, blending: T3.AdditiveBlending, depthWrite: false, fog: false, opacity: .55 })); for (let j = 0; j < 12; j++) { const u = (j % 6 - 2.5) * 1.15; o.position.set(x + Math.cos(a) * u, 47 + (j < 6 ? 1.15 : 0), z - Math.sin(a) * u); o.updateMatrix(); lamps.setMatrixAt(n++, o.matrix) } sp.position.set(x, 47.5, z); sp.scale.set(22, 15, 1); scene.add(sp) } scene.add(lamps); lamps.frustumCulled = false }

  /* ---------- The players: js/players.js holds the body, the uniforms and the recorded movement ---------- */
  const M = .9144, YD = 1 / M, K = makePlayers(T3, renderer), L3 = (x, y, z) => new T3.Vector3(x, y, z), mat = (color, rough = .62, o = {}) => new T3.MeshStandardMaterial({ color, roughness: rough, ...o }), V2 = pts => pts.map(([r, y]) => new T3.Vector2(r, y));
  const figure = (k, no, big) => { const f = K.figure(k, no, { wide: big > 1 ? 1.13 : 1, tall: YD * (big > 1 ? 1.02 : 1), far: no == null }); scene.add(f.root); f.head = f.bone('head'); f.elbL = f.bone('handL'); f.elbR = f.bone('handR'); return f };
  const pose = () => K.newPose(), join = (a, b, u) => K.blend(a, b, u, pose()), ground = (p, slack = 0) => { const l = K.low(p); p.y -= l < 0 ? l : Math.max(0, l - slack); return p };
  // A held position, from where the hips, feet and hands are. Feet: [x, z, lift]. Metres, in front is +z, his left is +x.
  const UP = L3(0, 1, 0), AHEAD = L3(0, 0, 1);
  function held({ y, z = 0, tip = 0, roll = 0, bend = 0, twist = 0, nod = 0, turnH = 0, L, R, kneeL = [.25, 0, 1], kneeR = [-.25, 0, 1], hL, hR, elL = [.6, -1, -.3], elR = [-.6, -1, -.3], toeL = [.18, 0, 1], toeR = [-.18, 0, 1], bL = 0, bR = 0, palmL, palmR, curl = .6 }) {
    const p = pose(); p.y = y; p.z = z; K.turnBy(p, K.ALL, tip, 0, roll); K.bend(p, bend, twist); K.turnBy(p, K.HEAD, nod, turnH, 0); p.curl = [curl, curl];
    for (const [s, f, k, toe, b] of [['L', L, kneeL, toeL, bL], ['R', R, kneeR, toeR, bR]]) K.step(p, s, L3(f[0], .088 + (f[2] || 0), f[1]), L3(...k), { dir: L3(...toe).normalize(), up: f[3] ? L3(...f[3]) : UP, bend: b });
    for (const [s, h, e, m] of [['L', hL, elL, palmL], ['R', hR, elR, palmR]]) if (h) K.reach(p, s, L3(...h), L3(...e), m && { face: L3(...m[0]), dir: m[1] && L3(...m[1]) });
    return p }
  const HELD = {
    three: held({ y: .80, z: -.18, tip: .5, bend: .85, nod: -.95, L: [.24, .02], R: [-.26, -.34, .05], bR: .5, hR: [-.10, .10, .52], hL: [.20, .62, .22], palmR: [[0, -.3, -1], [0, -1, .15]], elR: [-1, 0, -.4], curl: .9 }),
    snap: held({ y: .76, z: -.16, tip: .5, bend: .8, nod: -.9, L: [.30, -.02], R: [-.30, -.06], hR: [-.02, .16, .50], hL: [.24, .58, .24], palmR: [[.3, -1, 0], [0, -.4, 1]], curl: .8 }),
    center: held({ y: .93, tip: .2, bend: .42, nod: -.4, L: [.20, .02], R: [-.20, -.04], hL: [.04, .86, .48], hR: [-.04, .90, .47], palmL: [[-.2, -1, .2], [0, -.2, 1]], palmR: [[0, -1, 0], [0, -.2, 1]], curl: .3 }),
    split: held({ y: .955, z: .02, tip: .15, bend: .42, nod: -.4, L: [.12, .30], R: [-.12, -.34, .06], bR: .55, hL: [.30, .80, .22], hR: [-.30, .84, .10], curl: .8 }),
    ready: held({ y: .90, z: -.06, tip: .25, bend: .5, nod: -.5, L: [.26, .06], R: [-.26, -.06], hL: [.27, .80, .36], hR: [-.27, .82, .34], curl: .5 }),
    slide: held({ y: .27, tip: -.32, roll: .16, bend: .42, twist: -.12, nod: .22, L: [-.02, .16, -.03, [.5, .2, -.8]], kneeL: [.75, -.25, .8], toeL: [-.75, .1, .3], R: [-.20, .82, .02, [0, .3, -1]], kneeR: [-.15, 1, .35], toeR: [-.1, .92, .4], hL: [.05, .62, .26], hR: [-.08, .56, .24], elL: [.8, -.7, -.1], elR: [-.8, -.7, -.1], palmL: [[-.6, .1, -.6], [-.6, .5, .3]], palmR: [[.6, .2, -.5], [.6, .4, .4]], curl: 1 }),
    joy: held({ y: .555, tip: .06, bend: -.05, nod: -.35, L: [.17, -.46, .02, [0, 0, -1]], R: [-.17, -.46, .02, [0, 0, -1]], kneeL: [.1, -.3, 1], kneeR: [-.1, -.3, 1], toeL: [0, -1, -.15], toeR: [0, -1, -.15], hL: [.36, 1.78, .16], hR: [-.34, 1.82, .14], elL: [1, 0, .2], elR: [-1, 0, .2], palmL: [[-.4, .1, 1], [0, 1, 0]], curl: .8 }),
    dive: held({ y: .34, tip: 1.38, bend: .02, nod: -.7, L: [.13, -.92, .06, [0, 1, -.2]], R: [-.18, -.90, .20, [0, 1, -.2]], kneeL: [.1, -1, 0], kneeR: [-.2, -1, 0], toeL: [0, -.35, -1], toeR: [0, -.2, -1], hL: [.24, .20, 1.10], hR: [-.12, .34, 1.14], palmL: [[0, -1, 0], [0, 0, 1]], palmR: [[0, -1, .1], [0, 0, 1]], elL: [1, -.2, 0], elR: [-1, -.2, 0], curl: .2 }),
    down: held({ y: .17, tip: 1.50, bend: -.10, nod: -.55, L: [.16, -.90, -.02, [0, 1, 0]], R: [-.16, -.90, -.02, [0, 1, 0]], kneeL: [.3, -1, 0], kneeR: [-.3, -1, 0], toeL: [.1, -.1, -1], toeR: [-.1, -.1, -1], hL: [.36, .06, .84], hR: [-.34, .06, .80], palmL: [[0, -1, 0], [0, 0, 1]], palmR: [[0, -1, 0], [0, 0, 1]], elL: [1, .3, 0], elR: [-1, .3, 0], curl: .3 }),
    knees: held({ y: .50, z: -.12, tip: .75, bend: .4, nod: .15, L: [.16, -.62, .0, [0, .2, -1]], R: [-.16, -.62, .0, [0, .2, -1]], kneeL: [.1, -.6, 1], kneeR: [-.1, -.6, 1], toeL: [0, -1, -.3], toeR: [0, -1, -.3], hL: [.22, .07, .42], hR: [-.22, .07, .42], palmL: [[0, -1, 0], [0, 0, 1]], palmR: [[0, -1, 0], [0, 0, 1]], elL: [1, .2, 0], elR: [-1, .2, 0], curl: .2 }),
  };
  for (const n of ['three', 'snap', 'center', 'split', 'ready']) ground(HELD[n]);
  // Running at v metres a second: the recorded stride, longer or shorter, turned towards where he is going, leaning into every change of speed.
  const cadence = v => 1.12 + .155 * v, span = v => v / cadence(v);
  function moving(m, t, idle) {
    const [vx, vd] = m.vel(t, .1).map(q => q * M), v = Math.hypot(vx, vd), h = m.heading, fx = Math.sin(h), fd = -Math.cos(h), fwd = vx * fx + vd * fd, left = -(vx * fd - vd * fx), ph = m.phase[clamp(Math.round((t - P.from) / STEP), 0, m.phase.length - 1)];
    const p = pose(), back = fwd < -.15 * v, amp = clamp(span(v) / 2.61 * (back ? .8 : 1.02), .22, 1.24), q = pose(); K.sample('run', back ? -ph : ph, p, amp, clamp(.55 + v * .09, .5, 1.12)); if (v < 5) { K.sample('jog', back ? -ph : ph, q, amp * 1.05, .8); K.blend(q, p, ease((v - 2) / 3), p) } p.curl = [.95, .95];
    if (v > .3) { let a = Math.atan2(back ? -left : left, Math.abs(fwd)); a = clamp(a, -1.25, 1.25) * ease(v / 1.5); K.turnBy(p, K.ALL, 0, a, 0); K.turnBy(p, K.UP1, 0, -a * .55, 0); K.turnBy(p, K.UP2, 0, -a * .45, 0) }
    K.bend(p, back ? .28 : .06 + .026 * v); K.turnBy(p, K.HEAD, back ? -.2 : -.05 - .022 * v, 0, 0);
    const [ax, ad] = [0, 1].map(i => (m.vel(t + .12, .1)[i] - m.vel(t - .12, .1)[i]) / .24 * M), af = clamp((ax * fx + ad * fd) * .045, -.24, .34), al = clamp(-(ax * fd - ad * fx) * .05, -.36, .36); K.turnBy(p, K.ALL, af, 0, -al); K.turnBy(p, K.HEAD, -af * .7, 0, al * .7); p.x += Math.sin(al) * p.y; p.z += Math.sin(af) * p.y * .8;
    ground(p, .1); return v < 1.6 ? join(idle, p, ease(v / 1.6)) : p }
  const local = (m, w, out = L3()) => { const [x, d] = m.at(now); out.set(w.x - x, w.y, w.z + d).applyAxisAngle(UP, -m.heading).multiplyScalar(M / m.fig.tall * YD); return out };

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
    const phase = [rnd()]; for (let t = P.from; t <= P.to; t += STEP) { const v = Math.hypot(...vel(t, .03)); phase.push(phase.at(-1) + (v < .05 ? 0 : cadence(v * M) * ease(v / .8)) * STEP) }
    men[key] = { ...m, key, at, vel, do: doing, face, phase, fig: figure(P.kits[m.side], m.no, line ? 1.13 : 1) };
  }
  const ref = { at: curve(P.ref), phase: men.wr.phase.map(() => 0), key: 'ref', fig: figure({ id: 'ref', shirt: '#cfd3d6', trim: '#14171a', stripes: 1, pants: '#15181c', sock: '#101317', under: '#f2f3f4', glove: '#2a2320', lid: '#101317', mask: '#101317', no: '#14171a', shoe: '#101317' }) }; ref.vel = (t, w = .12) => { const a = ref.at(t - w), b = ref.at(t + w); return [(b[0] - a[0]) / (2 * w), (b[1] - a[1]) / (2 * w)] };
  { let q = 0; ref.phase = ref.phase.map((_, i) => q += cadence(Math.hypot(...ref.vel(P.from + i * STEP)) * M) * ease(Math.hypot(...ref.vel(P.from + i * STEP))) * STEP) }
  const angles = (m, t, what) => { const [x, d] = m.at(t); if (what === 'up') return Math.PI; if (what === 'down') return 0; if (what === 'drop') return Math.PI - .95;
    let v; if (what === 'run') { v = m.vel(t, .2); if (Math.hypot(...v) < .5) { for (let k = 1; k < 30 && Math.hypot(...v) < .5; k++) v = m.vel(t - k * .1, .2) } if (Math.hypot(...v) < .3) return m.side === 'o' ? Math.PI : 0 } else { const [a, b] = what === 'aim' ? [P.catchSpot[0], P.catchSpot[2]] : men[what].at(t); v = [a - x, b - d] }
    return Math.atan2(v[0], -v[1]) };
  const turn = (a, b, u) => { let k = (b - a) % TAU; if (k > Math.PI) k -= TAU; if (k < -Math.PI) k += TAU; return a + k * u };
  const keyed = (list, t, fade, get, join) => { let i = 0; while (i < list.length - 1 && list[i + 1][0] <= t) i++; const now = get(list[i][1], list[i][0]); return i && t - list[i][0] < fade ? join(get(list[i - 1][1], list[i - 1][0]), now, ease((t - list[i][0]) / fade)) : now };
  const chestAt = (p, x, y, z) => K.where(p, 'chest', L3()).add(L3(x, y, z).applyQuaternion(p.q[K.CI.chest]));
  const cradle = p => { const c = chestAt(p, -.02, .02, .30); K.reach(p, 'L', c.clone().add(L3(.085, -.01, -.02)), L3(.7, -1, -.4), { face: L3(-1, .1, -.2), dir: L3(-.25, .35, .9) }); K.reach(p, 'R', c.clone().add(L3(-.085, .02, -.02)), L3(-.7, -1, -.4), { face: L3(1, .1, -.2), dir: L3(.25, .45, .85) }); p.curl = [.75, .75]; return p };
  // The throw: the ball goes back by the ear, over the top and across the body, while the trunk turns from side on to square.
  const THROW = [[-.55, [-.12, .10, .28], -.25], [-.25, [-.30, .20, -.12], -.85], [-.08, [-.36, .26, -.20], -.75], [0, [-.26, .50, .34], .15], [.1, [-.08, .22, .62], .5], [.3, [.16, -.22, .42], .62], [.6, [-.02, -.24, .34], .2]];
  function throwing(p, u) { let i = 0; while (i < THROW.length - 2 && THROW[i + 1][0] <= u) i++; const [a, A, ta] = THROW[i], [b, B2, tb] = THROW[i + 1], k = ease((u - a) / (b - a)), w = ease((u + .55) / .2) * (1 - ease((u - .35) / .25)), tw = mix(ta, tb, k) * w; K.bend(p, u > -.05 ? .16 * w : -.06 * w, tw); K.turnBy(p, K.HEAD, 0, -tw * .8, 0);
    const n = K.where(p, 'neck', L3()), h = L3(...A.map((v, j) => mix(v, B2[j], k))).add(n).add(L3(0, -.02, 0)), r = pose(); K.copy(p, r); K.reach(r, 'R', h, u < 0 ? L3(-1, -.35, -.2) : L3(-1, -.2, .1), { face: u < 0 ? L3(.35, .1, 1) : L3(.5, -.9, .2), dir: u < -.05 ? L3(.1, 1, -.35) : u < .05 ? L3(0, .8, .6) : L3(.1, -.4, 1) });
    const g = ease((u + .3) / .3); K.reach(r, 'L', n.clone().add(L3(mix(.22, .20, g), mix(-.05, -.36, g), mix(.55, .20, g))), L3(1, -.6, -.2)); r.curl = [.5, u < 0 ? .7 : .3]; return K.blend(p, r, w, r) }
  const nearest = (m, t) => { let b = null, bd = 2.2; const [x, d] = m.at(t); for (const o of Object.values(men)) if (o.side !== m.side) { const [a, c] = o.at(t), q = Math.hypot(a - x, c - d); if (q < bd) { bd = q; b = o } } return b };
  const STAND = pose(), idle = (m, t) => { const n = K.clips.stand, u = Math.abs(((t * .28 + m.phase[0] * 2) % 2) - 1), p = K.sample('stand', u, pose()); p.curl = [.7, .7]; return ground(p) };
  function stance(m, t, name, since) {
    if (name === 'three' && m.key === 'c') return HELD.snap;
    if (HELD[name] && !['ready', 'joy'].includes(name)) return HELD[name];
    if (name === 'joy') { const p = pose(); K.copy(HELD.joy, p); K.turnBy(p, K.UP1, .05 * Math.sin(t * 6), .1 * Math.sin(t * 3.1), 0); return p }
    if (name === 'ready') return HELD.ready;
    const live = t > 0 && t < 8.6, run = moving(m, t, live && !['wr', 'qb'].includes(m.key) ? HELD.ready : idle(m, t));
    if (name === 'carry') { K.turnBy(run, K.UP1, -.06, 0, 0); return cradle(run) }
    if (name === 'throw') return throwing(cradle(run), t - P.throwAt);
    if (name === 'block') { const o = nearest(m, t), p = run, s = .012 * Math.sin(t * 11 + m.phase[0] * 9); K.bend(p, .22); K.turnBy(p, K.HEAD, -.2, 0, 0); const c = o ? local(m, V(o.at(t)[0], 1.42, o.at(t)[1])) : L3(0, 1.35, .9); c.z = Math.max(.5, c.z - .24);
      for (const [n, q] of [['L', 1], ['R', -1]]) { const a = K.where(p, 'arm' + n, L3()), h = L3(c.x * .8 + q * .15, a.y - .10 + s * q, c.z).sub(a), l = h.length(); h.multiplyScalar(Math.min(l, .52 + s) / l).add(a); K.reach(p, n, h, L3(q * .9, -1, -.1), { face: L3(-q * .25, -.1, 1), dir: L3(-q * .3, .85, .45) }) } p.curl = [.15, .15]; return p }
    if (name === 'reach' || name === 'play') { const c = local(m, flight(clamp((t + .04 - P.throwAt) / (P.catchAt - P.throwAt), 0, 1))), p = run, two = name === 'reach'; if (two) c.lerp(L3(0, 1.56, .44), ease((t - P.catchAt + .05) / .1)); K.bend(p, .12);
      for (const [n, q] of two ? [['L', 1], ['R', -1]] : [['L', 1]]) { const a = K.where(p, 'arm' + n, L3()), h = c.clone().add(L3(q * .09, -.02, -.03)).sub(a), l = h.length(); h.multiplyScalar(Math.min(l, .56) / l).add(a); K.reach(p, n, h, L3(q * .8, -1, .1), { face: L3(-q * .5, .3, two ? -.55 : 1), dir: L3(-q * .1, .8, .55) }) } p.curl = [.25, .25]; return p }
    if (name === 'up' || name === 'signal') { const p = run, w = .03 * Math.sin(t * 7 + m.phase[0] * 5), st = name === 'signal'; for (const [n, q] of [['L', 1], ['R', -1]]) { const a = K.where(p, 'arm' + n, L3()); K.reach(p, n, a.add(L3(q * (st ? .02 : .16) + w, .55, st ? .02 : .10)), L3(q, 0, .3), { face: st ? L3(-q, 0, 0) : L3(0, .1, 1), dir: UP }) } if (!st) K.turnBy(p, K.HEAD, -.12, 0, 0); p.curl = st ? [.05, .05] : [.9, .9]; return p }
    return run;
  }

  let now = P.from, wet = 0;
  const place = (m, t) => { const [x, d] = m.at(t); m.fig.root.position.copy(V(x, 0, d)); m.heading = keyed(m.face, t, .4, w => angles(m, t, w), turn); m.fig.root.rotation.y = m.heading; const p = keyed(m.do, t, m.key === 'cb' && t > 7.5 ? .4 : .3, (n, s) => stance(m, t, n, s), join), l = K.low(p); if (l < 0) p.y -= l; K.put(m.fig, p) };

  /* ---------- The ball ---------- */
  const ball = new T3.Mesh(new T3.LatheGeometry(V2([[.001, -.158], [.03, -.142], [.066, -.095], [.088, -.03], [.09, 0], [.088, .03], [.066, .095], [.03, .142], [.001, .158]]), 14), mat('#7c3f1d', .5, { emissive: '#3a1a08', emissiveIntensity: .5 })); ball.castShadow = true;
  for (const y of [-.1, .1]) { const r = new T3.Mesh(new T3.TorusGeometry(.064, .008, 6, 16), mat('#f3efe6')); r.rotation.x = Math.PI / 2; r.position.y = y; ball.add(r) } scene.add(ball);
  const tmp = new T3.Vector3(), tmp2 = new T3.Vector3(), UPV = new T3.Vector3(0, 1, 0), release = L3(), target = V(...P.catchSpot), PEAK = 10.7 * (P.catchAt - P.throwAt) ** 2 / 8;
  const flight = u => new T3.Vector3().lerpVectors(release, target, u).add(new T3.Vector3(0, 4 * PEAK * u * (1 - u), 0));
  const palm = (m, s, out) => { const f = m.fig; return out.copy(K.palm[s]).applyMatrix4(f.bone('hand' + s).matrixWorld) }, hands = (m, both, out) => { palm(m, 'R', out); return both ? out.add(palm(m, 'L', tmp2)).multiplyScalar(.5) : out };
  // The ball leaves from his hand.
  { now = P.throwAt; const m = men.qb; place(m, now); m.fig.root.updateMatrixWorld(true); palm(m, 'R', release) }
  const trailMat = new T3.MeshBasicMaterial({ color: '#ff3b3b', transparent: true, opacity: .8, depthWrite: false, blending: T3.AdditiveBlending, fog: false }), trail = new T3.Mesh(new T3.TubeGeometry(new T3.CatmullRomCurve3(Array.from({ length: 40 }, (_, i) => flight(i / 39))), 160, .02, 6), trailMat); trail.frustumCulled = false; scene.add(trail);
  const wideTrail = new T3.TubeGeometry(new T3.CatmullRomCurve3(Array.from({ length: 40 }, (_, i) => flight(i / 39))), 160, .13, 6), thinTrail = trail.geometry;
  function placeBall(t) {
    const q = men.qb, w = men.wr; ball.quaternion.identity();
    if (t < 0) { ball.position.copy(V(P.hash, .13, P.los)); ball.rotation.set(Math.PI / 2, 0, 0) }
    else if (t < P.throwAt) { hands(q, t < 5.08, ball.position); if (t >= 5.08 && t < 5.3) ball.position.lerp(hands(q, true, L3()), 1 - ease((t - 5.08) / .22)); if (t < .22) ball.position.lerp(V(P.hash, .5, P.los - .4), 1 - ease(t / .22)); ball.quaternion.copy(q.fig.bone('handR').getWorldQuaternion(new T3.Quaternion())); ball.rotateX(1.2); }
    else if (t < P.catchAt) { const u = (t - P.throwAt) / (P.catchAt - P.throwAt); ball.position.copy(flight(u)); tmp.copy(flight(Math.min(1, u + .01))).sub(flight(Math.max(0, u - .01))).normalize(); ball.quaternion.setFromUnitVectors(UPV, tmp); ball.rotateY(t * 30); if (u > .93) ball.position.lerp(hands(w, true, new T3.Vector3()), ease((u - .93) / .07)) }
    else { hands(w, t < 9.5, ball.position); ball.rotation.set(.4, w.heading + 1.2, 1.2) }
    const u = (t - P.throwAt) / (P.catchAt - P.throwAt); trail.visible = u > 0 && t < P.catchAt + .3; trail.geometry = view === 'top' ? wideTrail : thinTrail; if (trail.visible) { const n = trail.geometry.index.count / 160; trail.geometry.setDrawRange(view === 'top' ? 0 : Math.floor(Math.max(0, clamp(u, 0, 1) - .5) * 160) * n, Math.floor((view === 'top' ? clamp(u, 0, 1) : Math.min(.5, clamp(u, 0, 1))) * 160) * n); trailMat.opacity = .62 * (1 - ease((t - P.catchAt + .25) / .5)) }
  }

  /* ---------- Paths on the ground, for the view from above ---------- */
  const path2 = (m, color, w, a, b) => { const N = 150, pos = [], idx = []; for (let i = 0; i <= N; i++) { const t = mix(a, b, i / N), [x, d] = m.at(t), v = m.vel(t, .15), l = Math.hypot(...v) || 1, nx = v[1] / l * w, nd = -v[0] / l * w; pos.push(x + nx, .05, -(d + nd), x - nx, .05, -(d - nd)); if (i < N) idx.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2) }
    const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.BufferAttribute(new Float32Array(pos), 3)); g.setIndex(idx); const o = new T3.Mesh(g, new T3.MeshBasicMaterial({ color, side: T3.DoubleSide, transparent: true, opacity: .95, fog: false })); o.frustumCulled = false; scene.add(o); return t => { o.visible = view === 'top' && t > a; g.setDrawRange(0, Math.floor(clamp((t - a) / (b - a), 0, 1) * N) * 6) } };
  const routes = [path2(men.wr, '#ffd23c', .17, 0, 8.5), path2(men.qb, '#ffffff', .14, 0, 5.6)];

  /* ---------- Rain ---------- */
  const drops = 1500, rp = new Float32Array(drops * 6), re = new Float32Array(drops * 2); for (let i = 0; i < drops; i++) { const a = [rnd() * 50, rnd() * 24, rnd() * 50]; rp.set([...a, ...a], i * 6); re.set([0, 1], i * 2) }
  const rg = new T3.BufferGeometry(); rg.setAttribute('position', new T3.BufferAttribute(rp, 3)); rg.setAttribute('e', new T3.BufferAttribute(re, 1));
  const rain = new T3.LineSegments(rg, new T3.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, c: { value: new T3.Vector3() } }, vertexShader: 'attribute float e;uniform float t;uniform vec3 c;varying float a;void main(){vec3 p=position;p.y-=t*17.;p.x+=t*2.;p=mod(p-c+vec3(25.,12.,25.),vec3(50.,24.,50.))-vec3(25.,12.,25.)+c;p.y+=e*.42;p.x-=e*.05;vec4 m=modelViewMatrix*vec4(p,1.);a=smoothstep(1.5,7.,-m.z)*(1.-smoothstep(16.,25.,-m.z));gl_Position=projectionMatrix*m;}', fragmentShader: 'varying float a;void main(){gl_FragColor=vec4(.78,.86,1.,.2*a);}' })); rain.frustumCulled = false; scene.add(rain);

  /* ---------- The lens: soft background, glow around the lamps, darker corners and a little grain, as on television ---------- */
  const quad = new T3.Mesh(new T3.PlaneGeometry(2, 2)), flatCam = new T3.OrthographicCamera(-1, 1, 1, -1, 0, 1), flatScene = new T3.Scene(); quad.frustumCulled = false; flatScene.add(quad);
  const shader = (u, f) => new T3.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: Object.fromEntries(Object.entries(u).map(([k, value]) => [k, { value }])), vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 v;' + f });
  const target2 = (o = {}) => new T3.WebGLRenderTarget(2, 2, { type: T3.HalfFloatType, depthBuffer: false, ...o }), full = target2({ depthBuffer: true, samples: 4, depthTexture: new T3.DepthTexture(2, 2) }), half = target2(), soft = target2(), gA = target2(), gB = target2();
  const near = .1, far = 420, DEPTH = `uniform sampler2D z;uniform float focus,aperture;float coc(vec2 p){float d=texture2D(z,p).x;float e=${near.toFixed(1)}*${far.toFixed(1)}/(${far.toFixed(1)}-d*(${(far - near).toFixed(1)}));float c=(e-focus)/e*aperture;return clamp(c>0.?c:c*.6,-1.,1.);}`;
  const downM = shader({ map: null, z: null, focus: 10, aperture: 0 }, DEPTH + 'uniform sampler2D map;void main(){gl_FragColor=vec4(min(texture2D(map,v).rgb,vec3(5.)),abs(coc(v)));}');
  const blurM = shader({ map: null, px: new T3.Vector2(), size: 10 }, 'uniform sampler2D map;uniform vec2 px;uniform float size;void main(){vec4 c=texture2D(map,v);vec3 s=c.rgb;float w=1.;float a=0.;for(int i=1;i<30;i++){float r=sqrt(float(i)/30.);a+=2.39996;vec4 q=texture2D(map,v+vec2(cos(a),sin(a))*r*size*px);float k=smoothstep(r-.25,r+.05,q.a);s+=q.rgb*k;w+=k;}gl_FragColor=vec4(s/w,c.a);}');
  const glowM = shader({ map: null, dir: new T3.Vector2(), cut: 0 }, 'uniform sampler2D map;uniform vec2 dir;uniform float cut;void main(){vec3 s=vec3(0.);for(int i=-6;i<7;i++){vec3 c=texture2D(map,v+dir*float(i)).rgb;s+=max(c-cut,vec3(0.))*exp(-float(i*i)/14.)*.1525;}gl_FragColor=vec4(s,1.);}');
  const lensM = shader({ map: null, blur: null, glow: null, z: null, focus: 10, aperture: 0, time: 0, plain: 0 }, DEPTH + `uniform sampler2D map,blur,glow;uniform float time,plain;float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}void main(){vec3 c=texture2D(map,v).rgb;vec2 e=vec2(dFdx(v.x),dFdy(v.y))*1.6;vec3 b=(texture2D(blur,v+e).rgb+texture2D(blur,v-e).rgb+texture2D(blur,v+vec2(e.x,-e.y)).rgb+texture2D(blur,v+vec2(-e.x,e.y)).rgb)*.25;c=mix(c,b,smoothstep(.06,.30,abs(coc(v))));c+=texture2D(glow,v).rgb*.42;vec2 q=v-.5;c*=1.-plain*dot(q,q)*.75;gl_FragColor=vec4(c,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    vec3 o=gl_FragColor.rgb;o=mix(o,o*o*(3.-2.*o),.30);float l=dot(o,vec3(.3,.59,.11));o=mix(vec3(l),o,.94)*vec3(1.01,1.,.985);o+=(h(v*913.+fract(time))-.5)*.022;gl_FragColor=vec4(o,1.);}`); lensM.toneMapped = true;
  const lens = { focus: 20, aperture: .3 }, paint = (m, to, set) => { for (const k in set) m.uniforms[k].value = set[k]; quad.material = m; renderer.setRenderTarget(to); renderer.render(flatScene, flatCam) };
  function expose(t) { const d = { z: full.depthTexture, focus: lens.focus, aperture: lens.aperture }; renderer.setRenderTarget(full); renderer.render(scene, camera); paint(downM, half, { map: full.texture, ...d }); paint(blurM, soft, { map: half.texture, px: new T3.Vector2(1 / half.width, 1 / half.height), size: half.height * .021 });
    paint(glowM, gA, { map: soft.texture, dir: new T3.Vector2(1.4 / gA.width, 0), cut: 1.1 }); paint(glowM, gB, { map: gA.texture, dir: new T3.Vector2(0, 1.4 / gA.height), cut: 0 }); paint(lensM, null, { map: full.texture, blur: soft.texture, glow: gB.texture, time: t % 7, plain: view === 'top' ? 0 : 1, ...d }) }
  const sizeLens = (w, h) => { full.setSize(w, h); half.setSize(w >> 1, h >> 1); soft.setSize(w >> 1, h >> 1); gA.setSize(w >> 2, h >> 2); gB.setSize(w >> 2, h >> 2) };

  /* ---------- Cameras ---------- */
  let view = 'tv', size = [1, 1];
  const shot = (list, t) => { let i = 0; while (i < list.length - 2 && list[i + 1][0] <= t) i++; const a = list[i], b = list[i + 1]; return { pos: [1, 2, 3].map(k => curve(list.map(p => [p[0], p[k], 0]))(t)[0]), look: [4, 5, 6].map(k => curve(list.map(p => [p[0], p[k], 0]))(t)[0]), fov: mix(a[7], b[7], ease((t - a[0]) / (b[0] - a[0]))) } };
  // Four cameras, cut together: behind the offense, the sideline on the quarterback, behind the throw, and the back corner of the end zone.
  const CUTS = [
    [-3, [[-3, 3, 9, 46, 6.5, .5, 78, 36], [0, 4, 6, 51.5, 6.6, 1, 76, 37], [2.4, 4.4, 4.4, 53.6, 6.4, 1.2, 70, 39], [3.4, 6.4, 3.8, 54.2, 9.4, 1.3, 69, 39]], 'qb', .38],
    [3.05, [[3.05, 28.6, 1.75, 72.5, 6.2, 1.15, 62.4, 17], [4.1, 28.6, 1.7, 72.4, 11.7, 1.15, 63.1, 19], [5, 28.6, 1.65, 72.4, 16.3, 1.2, 65.1, 23], [5.6, 28.6, 1.65, 72.4, 18.4, 1.35, 66.8, 26], [5.95, 28.6, 1.65, 72.4, 19.2, 1.5, 67.5, 26]], 'qb', 1.15, .84],
    [5.85, [[5.85, 15.2, 3.6, 57.4, 20.2, 4.4, 78, 40], [6.4, 16, 5.6, 65, 21, 5.4, 90, 40], [7.15, 17.6, 7.6, 82, 22.3, 3.2, 105, 40]], 'wr', .45],
    [7.12, [[7.12, 27.4, 1.0, 113.2, 21.7, 1.5, 105.4, 33], [7.9, 27.1, .85, 112.9, 22.7, 1.05, 107.0, 29], [8.8, 26.4, .8, 112.8, 23.5, .8, 108.2, 27], [10.2, 25.4, .9, 113, 23.5, 1.15, 108.3, 30], [12, 24.6, 1.0, 113.1, 23.4, 1.15, 108.2, 31]], 'wr', 1.1, 1.18],
  ];
  function aimCamera(t) {
    const tall = size[1] > size[0]; let s, up = UPV;
    let cut = null; if (view === 'tv') { cut = CUTS.findLast(c => t >= c[0]) || CUTS[0]; s = shot(cut[1], t) }
    else if (view === 'qb') { const c = curve([[-3, 3.08, 62.5], [.4, 3, 60.4], [1.6, 2.4, 56.6], [2.6, 3, 56.2], [4, 9, 56.4], [5.6, 15.8, 59.6], [6.5, 18, 63], [12, 19.4, 66]])(t), l = curve([[-3, 4, 80], [2.4, 6, 80], [5.6, 20, 92], [8, 22.4, 105], [12, 22.6, 106]])(t); s = { pos: [c[0], mix(2.75, 6.2, ease((t - 5.7) / 1.6)), c[1]], look: [l[0], 1.9, l[1]], fov: t > 6 ? mix(44, 24, ease((t - 6) / 1.8)) : 44 } }
    else { s = { pos: [4.2, 60, 86], look: [4.2, 0, 86.01], fov: 40 }; up = tall ? new T3.Vector3(0, 0, -1) : new T3.Vector3(-1, 0, 0); s.pos[0] = s.look[0] = tall ? 3.5 : 6 }
    if (view !== 'top') { const j = view === 'tv' ? .010 : .006, k = Math.hypot(...s.look.map((v, i) => v - s.pos[i])) * j * Math.min(1, s.fov / 34); s.look = s.look.map((v, i) => v + k * (Math.sin(t * (1.1 + i * .37) + i * 2) * .6 + Math.sin(t * (2.7 + i * .5) + i) * .25)) } // a person holds the camera
    camera.up.copy(up); camera.position.copy(V(...s.pos)); camera.lookAt(V(...s.look));
    // On a tall screen the picture is widened, so nobody is cut off at the sides.
    const asp = size[0] / size[1]; if (view === 'top') { const need = tall ? Math.max(56 / asp, 58) : Math.max(54, 60 / asp); camera.fov = 2 * Math.atan(need / 2 / 60) * 180 / Math.PI } else { const h = 2 * Math.atan(Math.tan(s.fov * Math.PI / 360) * 1.5); camera.fov = asp >= 1.5 ? s.fov : Math.min(s.fov * (cut?.[4] ?? 1.5), 2 * Math.atan(Math.tan(h / 2) / asp) * 180 / Math.PI) }
    camera.aspect = asp; camera.updateProjectionMatrix();
    const who = men[cut ? cut[2] : t > P.throwAt ? 'wr' : 'qb'], [wx, wd] = who.at(t); lens.focus = camera.position.distanceTo(V(wx, 1, wd)); lens.aperture = view === 'top' ? 0 : cut ? cut[3] : .3;
  }

  /* ---------- Name tags ---------- */
  const tags = Object.values(men).filter(m => m.name).map(m => { const el = Object.assign(document.createElement('span'), { className: 'ptag ' + m.side, textContent: m.name }); host.append(el); return { m, el } });
  function placeTags(t) { const boxes = [];
    for (const { m, el } of tags) { const show = m.key === 'qb' ? t < 5.85 : m.key === 'wr' ? view !== 'tv' || t < 9 : t > 5.8 && t < 7.75 || view === 'top'; m.fig.head.getWorldPosition(tmp); tmp.y = Math.max(tmp.y, .8) + .42; tmp.project(camera); const x = (tmp.x + 1) / 2 * size[0], y = (1 - tmp.y) / 2 * size[1], w = el.offsetWidth / 2 || 50, on = show && tmp.z < 1 && x > -10 && x < size[0] + 10 && y > 20 && y < size[1] - 30; el.style.opacity = on ? 1 : 0; if (!on) continue;
      let cx = clamp(x, w + 6, size[0] - w - 6), cy = y; for (const b of boxes) if (Math.abs(b[0] - cx) < b[2] + w + 4 && Math.abs(b[1] - cy) < 24) cy = b[1] + (view === 'top' ? 46 : -26); boxes.push([cx, cy, w]); el.style.transform = `translate(${cx - w}px, ${cy}px) translateY(-100%)` } }

  /* ---------- One moment of the play ---------- */
  function render(t = now) {
    now = t;
    for (const m of Object.values(men)) place(m, t);
    { const [x, d] = ref.at(t); ref.fig.root.position.copy(V(x, 0, d)); ref.fig.root.rotation.y = ref.heading = t < 7 ? Math.PI : -Math.PI / 2 + .25; K.put(ref.fig, join(stance(ref, t, 'run'), stance(ref, t, 'signal'), ease((t - P.signal) / .35))) }
    scene.updateMatrixWorld(); placeBall(t); routes.forEach(f => f(t)); scrim.visible = gain.visible = t < P.throwAt + .8; aimCamera(t);
    const c = view === 'tv' ? t < 7.12 ? [ball.position.x * .8 + 3, -ball.position.z + (t > 3.05 && t < 5.85 ? -2 : 4)] : [22, 105] : [ball.position.x, -ball.position.z], w = view === 'top' ? 42 : view === 'tv' && t >= 7.12 ? 13 : view === 'tv' && t > 3.05 && t < 5.85 ? 15 : 24; sun.target.position.copy(V(c[0], 0, c[1])); sun.position.copy(V(c[0] - 20, 46, c[1] - 14)); if (sun.shadow.camera.right !== w) { Object.assign(sun.shadow.camera, { left: -w, right: w, top: w, bottom: -w }); sun.shadow.camera.updateProjectionMatrix() }
    camera.getWorldDirection(tmp); { const y = camera.position.y, k = clamp(tmp.y < -.02 ? y / -tmp.y : 9, 2, 8.5); blades.at.set(camera.position.x + tmp.x * k, camera.position.z + tmp.z * k); blades.o.visible = view !== 'top' && y < 4.5 }
    rain.visible = view !== 'top'; rain.material.uniforms.t.value = wet; rain.material.uniforms.c.value.copy(camera.position);
    expose(t + wet); placeTags(t); onTick?.(t);
  }
  const rateAt = t => view === 'tv' ? P.slow.reduce((r, [a, b, k]) => t >= a && t < b ? k : r, 1) : 1;
  function fit() { const r = host.getBoundingClientRect(); if (!r.width) return; size = [r.width, r.height]; renderer.setSize(r.width, r.height); { const v = renderer.getDrawingBufferSize(new T3.Vector2()); sizeLens(v.x, v.y) } render() }
  let raf = 0, last = 0, speed = 1, slowness = 16, calm2 = 0; const ro = new ResizeObserver(fit); ro.observe(host);
  const api = { P, get t() { return now }, get playing() { return !!raf }, get view() { return view },
    // Film one step, for the clip and the tests: seconds of screen time.
    step(dt) { wet += dt * rateAt(now) * speed; render(Math.min(P.to, now + dt * rateAt(now) * speed)); return now < P.to },
    play() { if (raf) return; if (now >= P.to - .01) now = P.from; last = performance.now(); const loop = n => { if (!host.isConnected) return api.close(); const gap = n - last, dt = Math.min(.05, gap / 1000); last = n; if (gap < 250) { slowness = slowness * .94 + gap * .06; if (slowness > 27 && ++calm2 > 30) { calm2 = 0; slowness = 18; const r = renderer.getPixelRatio(); if (r > 1) { renderer.setPixelRatio(Math.max(1, r * .78)); fit() } else if (blades.o.parent) scene.remove(blades.o); else if (sun.shadow.mapSize.x > 1024) { sun.shadow.mapSize.set(1024, 1024); sun.shadow.map?.dispose(); sun.shadow.map = null } } } raf = requestAnimationFrame(loop); if (!api.step(dt)) api.pause() }; raf = requestAnimationFrame(loop); onTick?.(now) },
    pause() { cancelAnimationFrame(raf); raf = 0; onTick?.(now) }, seek(t, w) { if (w != null) wet = w; render(clamp(t, P.from, P.to)) }, look(v) { view = v; render() }, pace(v) { speed = v },
    close() { cancelAnimationFrame(raf); raf = 0; ro.disconnect(); scene.traverse(o => { o.geometry?.dispose(); o.material?.dispose?.() }); made.forEach(t => t.dispose()); [full, half, soft, gA, gB].forEach(t => t.dispose()); scene.environment.dispose(); K.dispose(); renderer.dispose(); renderer.forceContextLoss() } };
  fit(); K.ready.then(() => host.isConnected && render()); return api;
};
