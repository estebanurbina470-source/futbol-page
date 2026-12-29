/* The players of the 3D replay: one real human body in a full uniform (js/vendor/player-1.js), dressed in each team's colors and moved by recorded human motion.
   Everything is in metres inside a player and he faces +z, his left is +x. A pose is the world rotation of every bone, so poses can be mixed and hands and feet can be placed. */
window.makePlayers = (T3, renderer) => {
  const D = PLAYER, V = (x = 0, y = 0, z = 0) => new T3.Vector3(x, y, z), Q = () => new T3.Quaternion(), M4 = T3.Matrix4, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mix = (a, b, u) => a + (b - a) * u;
  const raw = Uint8Array.from(atob(D.bin), c => c.charCodeAt(0)).buffer, arr = (T, [o, n]) => new T(raw, o, n), made = [];
  const B = D.bones, I = Object.fromEntries(B.map((n, i) => [n, i])), P = Object.fromEntries(B.map((n, i) => [n, V(...D.P[i])])), CB = D.cb;

  /* ---------- Shapes ---------- */
  const unpack = (a, lo, span) => { const o = new Float32Array(a.length); for (let i = 0; i < a.length; i++) o[i] = lo[i % 3] + a[i] / 65535 * span[i % 3]; return o };
  const body = new T3.BufferGeometry(), b = D.body, attr = (g, n, a, k, norm) => g.setAttribute(n, new T3.BufferAttribute(a, k, norm));
  attr(body, 'position', unpack(arr(Uint16Array, b.pos), [-1, -.1, -1], [2, 2.2, 2]), 3); attr(body, 'normal', arr(Int8Array, b.nor), 3, true); attr(body, 'uv', arr(Uint16Array, b.uv), 2, true); attr(body, 'uv1', arr(Uint16Array, b.kit), 2, true);
  attr(body, 'skinIndex', arr(Uint8Array, b.si), 4); attr(body, 'skinWeight', arr(Uint8Array, b.sw), 4, true); body.setIndex(new T3.BufferAttribute(arr(Uint16Array, b.ix), 1));
  const lids = [D.helm, D.hlow].map(h => ({ h, pos: unpack(arr(Uint16Array, h.pos), [-.4, -.4, -.4], [.8, .8, .8]), kind: arr(Uint8Array, h.k) })); // a fine helmet for the close shots, a light one for everybody else
  const image = src => { const t = new T3.Texture(); t.colorSpace = T3.NoColorSpace; t.anisotropy = 8; made.push(t); const im = new Image(); const ready = new Promise(r => { im.onload = im.onerror = r }); im.src = src; t.image = im; return [t, ready.then(() => { t.needsUpdate = true })] };
  const [normalMap, r1] = image(D.normal), [aoMap, r2] = image(D.ao);

  /* ---------- Uniforms: a drawing laid over the front, the back, the shoulders and the legs ---------- */
  function kitTex(k, no, S = 1024) {
    const c = Object.assign(document.createElement('canvas'), { width: S, height: S }), g = c.getContext('2d'); g.scale(S / 1024, S / 1024); const R = (col, x, y, w, h2) => { g.fillStyle = col; g.fillRect(x, y, w, h2) };
    R(k.shirt, 0, 0, 1024, 768);
    const word = (t, x, y, px, w, rot = 0) => { g.save(); g.translate(x, y); g.rotate(rot); g.font = `800 ${px}px Archivo, "Arial Narrow", Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; if (k.edge) { g.lineWidth = px * .1; g.strokeStyle = k.edge; g.strokeText(t, 0, 0, w) } g.fillStyle = k.no; g.fillText(t, 0, 0, w); g.restore() };
    // 512 px = .72 m. y runs from 1.78 m at the top to 1.06 m
    const Y = m => (1.78 - m) / .72 * 512;
    if (k.stripes) { for (let x = 0; x < 1024; x += 64) R(k.trim, x, 0, 32, 768) }
    for (const x0 of [0, 512]) { // sleeve ends and collar
      for (const s of [-1, 1]) { g.save(); g.beginPath(); g.rect(x0, 0, 512, 512); g.clip(); g.translate(x0 + 256 + s * 228, Y(1.44)); g.rotate(s * .84); R(k.cuff || k.trim, -12, -90, 13, 180); if (k.cuff2) R(k.cuff2, -26, -90, 7, 180); g.restore() }
      if (no != null) word(no, x0 + 256, Y(x0 ? 1.43 : 1.40), x0 ? 250 : 205, x0 ? 320 : 262) }
    if (no != null) for (const x of [0, 256]) word(no, x + 128, 512 + 112, 100, 150);
    R(k.pants, 512, 512, 512, 512); // the middle of this square is the outside of the leg
    const w = k.stripe; if (w) w.forEach(([col, a, z]) => R(col, 768 + a, 512 + 60, z - a, 452));
    const cell = (i, col) => R(col, i * 64, 768, 64, 256); cell(0, k.under); cell(1, k.glove); R(k.palm || k.glove, 38, 768, 0, 0); R(k.palm || k.glove, 96, 768, 32, 256); cell(2, k.sock); if (k.sock2) R(k.sock2, 128, 768, 64, 56); cell(3, '#14161a'); cell(6, k.belt || '#15181c');
    R(k.shoe, 256, 768, 128, 256); R(k.sole || '#dfe3e6', 256, 768 + 216, 128, 40); g.fillStyle = k.shoe2 || k.trim; g.beginPath(); g.moveTo(290, 960); g.lineTo(338, 900); g.lineTo(346, 906); g.lineTo(310, 968); g.fill();
    const t = new T3.CanvasTexture(c); t.colorSpace = T3.SRGBColorSpace; t.anisotropy = 8; t.channel = 1; made.push(t); return t }
  const bodyMat = (k, no) => { const m = new T3.MeshStandardMaterial({ map: kitTex(k, no, no != null ? 1024 : 512), normalMap, aoMap, aoMapIntensity: 1, roughness: k.rough ?? .62, metalness: 0, envMapIntensity: 1 }); m.normalScale.set(1.6, 1.6); return m };
  const helmGeo = (k, far) => { const { h, pos: hpos, kind: hkind } = lids[far ? 1 : 0], g = new T3.BufferGeometry(); attr(g, 'position', hpos, 3); attr(g, 'normal', arr(Int8Array, h.nor), 3, true); g.setIndex(new T3.BufferAttribute(arr(Uint16Array, h.ix), 1)); const cols = [k.lid, k.mask, '#050608', k.chin || '#e8eaec', '#0c0d10'].map(c => new T3.Color(c)), a = new Float32Array(hkind.length * 3); hkind.forEach((q, i) => cols[q].toArray(a, i * 3)); attr(g, 'color', a, 3); return g };
  const helmMat = new T3.MeshPhysicalMaterial({ vertexColors: true, roughness: .38, metalness: .12, clearcoat: 1, clearcoatRoughness: .07, envMapIntensity: 1.15 });
  const cache = new Map(), once = (k, f) => (cache.has(k) || cache.set(k, f()), cache.get(k));

  /* ---------- Bones ---------- */
  const inv = B.map((n, i) => new M4().makeTranslation(...D.P[i].map(x => -x)));
  function figure(k, no, { wide = 1, tall = 1, far = false } = {}) {
    const root = new T3.Group(), bones = B.map((n, i) => { const o = new T3.Bone(); o.name = n; const p = D.par[i]; o.position.copy(P[n]); if (p >= 0) o.position.sub(P[B[p]]); return o }); bones.forEach((o, i) => { const p = D.par[i]; (p < 0 ? root : bones[p]).add(o) });
    const mesh = new T3.SkinnedMesh(body, once(k.id + (no ?? ''), () => bodyMat(k, no))); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; root.add(mesh); mesh.bind(new T3.Skeleton(bones, inv), new M4());
    const lid = new T3.Mesh(once('lid' + k.id + far, () => helmGeo(k, far)), helmMat); lid.castShadow = lid.receiveShadow = true; bones[I.head].add(lid); root.scale.set(tall * wide, tall, tall * wide);
    return { root, bones, mesh, lid, tall, wide, bone: n => bones[I[n]] };
  }

  /* ---------- Turning my rest pose into directions ---------- */
  const m1 = new M4(), m2 = new M4(), vx = V(), vy = V(), vz = V();
  const frame = (m, a, b2) => { vx.copy(a).normalize(); vy.copy(b2).addScaledVector(vx, -b2.dot(vx)).normalize(); vz.crossVectors(vx, vy); return m.makeBasis(vx, vy, vz) };
  const aligner = (a, b2) => { const r = frame(new M4(), a, b2).transpose(); return (c, d, out) => out.setFromRotationMatrix(frame(m2, c, d).multiply(r)) };
  const sub = (a, c) => P[a].clone().sub(P[c]), RIG = {};
  for (const s of 'LR') {
    const a = sub('fore' + s, 'arm' + s), f = sub('hand' + s, 'fore' + s), th = sub('shin' + s, 'thigh' + s), sh = sub('foot' + s, 'shin' + s), X = V(1), hd = sub('fing' + s, 'hand' + s), tb = sub('thumb' + s, 'hand' + s), hinge = V().crossVectors(a, f), palm = V().crossVectors(hd, tb).normalize(); if (palm.y > 0) palm.negate();
    RIG[s] = { arm: aligner(a, hinge), fore: aligner(f, hinge), la: a.length(), lf: f.length(), thigh: aligner(th, X), shin: aligner(sh, X), lt: th.length(), ls: sh.length(), hand: aligner(hd, palm), foot: aligner(V(sub('toe' + s, 'foot' + s).x, 0, sub('toe' + s, 'foot' + s).z), V(0, 1)), curl: V().crossVectors(hd, palm).normalize(), curlT: V().crossVectors(tb, palm).normalize(), fdir: f.clone().normalize(), ft: sub('toe' + s, 'foot' + s) };
  }

  /* ---------- Poses: rotations for the 19 moving joints, and the height of the hips ---------- */
  const N = CB.length, CI = Object.fromEntries(CB.map((n, i) => [n, i])), newPose = () => ({ q: CB.map(Q), y: 1, x: 0, z: 0, curl: [.55, .55] });
  const clips = {}; for (const [n, c] of Object.entries(D.clips)) { const a = arr(Int16Array, [c.o, c.n * N * 4]), q = []; for (let i = 0; i < c.n; i++) q.push(CB.map((_, j) => new T3.Quaternion(...a.slice((i * N + j) * 4, (i * N + j) * 4 + 4)).normalize())); clips[n] = { ...c, q };
    if (c.loop) clips[n].mean = CB.map((_, j) => { const m = new T3.Quaternion(0, 0, 0, 0); for (const f of q) { const s = f[j].dot(q[0][j]) < 0 ? -1 : 1; m.x += f[j].x * s; m.y += f[j].y * s; m.z += f[j].z * s; m.w += f[j].w * s } return m.normalize() }) }
  const LEGS = new Set(['thighL', 'thighR', 'shinL', 'shinR', 'footL', 'footR', 'toeL', 'toeR'].map(n => CI[n])), ARMS = new Set(['armL', 'armR', 'foreL', 'foreR', 'handL', 'handR'].map(n => CI[n]));
  function sample(name, u, out, amp = 1, armAmp = amp) { const c = clips[name], n = c.n; u = c.loop ? ((u % 1) + 1) % 1 * n : clamp(u, 0, 1) * (n - 1); const i = Math.floor(u), j = c.loop ? (i + 1) % n : Math.min(n - 1, i + 1), f = u - i; for (let k = 0; k < N; k++) { out.q[k].slerpQuaternions(c.q[i][k], c.q[j][k], f); const a = LEGS.has(k) ? amp : ARMS.has(k) ? armAmp : 1; if (a !== 1 && c.mean) stretch(c.mean[k], out.q[k], a) } out.y = mix(c.hip[i], c.hip[j], f); out.x = out.z = 0; return out }
  // Swing further from (or closer to) the average pose of the stride than the recording does.
  const qa = Q(), qb = Q(), stretch = (mean, q, a) => { qa.copy(mean).invert().premultiply(q); if (qa.w < 0) qa.set(-qa.x, -qa.y, -qa.z, -qa.w); const w = clamp(qa.w, -1, 1), t = Math.acos(w), s = Math.sin(t); if (s > 1e-4) { const k = Math.sin(t * a) / s; qa.set(qa.x * k, qa.y * k, qa.z * k, Math.cos(t * a)) } q.copy(qa.multiply(mean)) };
  const blend = (a, b2, u, out) => { for (let k = 0; k < N; k++) { qb.copy(b2.q[k]); out.q[k].copy(a.q[k]).slerp(qb, u) } out.y = mix(a.y, b2.y, u); out.x = mix(a.x, b2.x, u); out.z = mix(a.z, b2.z, u); out.curl = [0, 1].map(i => mix(a.curl[i], b2.curl[i], u)); return out };
  const copy = (a, out) => blend(a, a, 0, out);
  const TORSO = ['spine', 'chest', 'neck', 'head', 'clavL', 'clavR', 'armL', 'armR', 'foreL', 'foreR', 'handL', 'handR'].map(n => CI[n]);
  // Turn the upper body: k is how much each part takes. Angles: forward bend, turn to his left, tilt to his left... in his own axes.
  const eu = new T3.Euler(), turnBy = (p, names, rx, ry, rz) => { qa.setFromEuler(eu.set(rx, ry, rz, 'YXZ')); for (const n of names) p.q[CI[n]].premultiply(qa) }, UP2 = ['chest', 'neck', 'head', 'clavL', 'clavR', 'armL', 'armR', 'foreL', 'foreR', 'handL', 'handR'], UP1 = ['spine', ...UP2], ALL = ['hips', ...UP1, 'thighL', 'thighR', 'shinL', 'shinR', 'footL', 'footR', 'toeL', 'toeR'], HEAD = ['neck', 'head'];
  const bend = (p, rx, ry = 0, rz = 0) => { turnBy(p, UP1, rx * .5, ry * .5, rz * .5); turnBy(p, UP2, rx * .5, ry * .5, rz * .5) };

  /* ---------- Where a joint is in this pose ---------- */
  const PAR = { spine: 'hips', chest: 'spine', neck: 'chest', head: 'neck' }; for (const s of 'LR') Object.assign(PAR, { ['clav' + s]: 'chest', ['arm' + s]: 'clav' + s, ['fore' + s]: 'arm' + s, ['hand' + s]: 'fore' + s, ['thigh' + s]: 'hips', ['shin' + s]: 'thigh' + s, ['foot' + s]: 'shin' + s, ['toe' + s]: 'foot' + s });
  const OFF = Object.fromEntries(Object.entries(PAR).map(([n, p]) => [n, sub(n, p)])), where = (p, n, out) => { if (n === 'hips') return out.set(p.x, p.y, p.z); const o = OFF[n].clone().applyQuaternion(p.q[CI[PAR[n]]]); where(p, PAR[n], out); return out.add(o) };
  // Two bones reaching for a point; toward is where the elbow or knee points.
  const t1 = V(), t2 = V(), t3 = V(), t4 = V();
  const reach = (p, s, target, toward, palm, k = 1) => { const r = RIG[s], a = t1, d = t2; where(p, 'arm' + s, a); d.copy(target).sub(a); let l = clamp(d.length(), .12, (r.la + r.lf) * .995); d.normalize(); const c = clamp((r.la ** 2 + l * l - r.lf ** 2) / (2 * r.la * l), -1, 1), out = t3.copy(toward).addScaledVector(d, -toward.dot(d)).normalize(), ua = d.clone().multiplyScalar(c).addScaledVector(out, Math.sqrt(1 - c * c)), hand = d.clone().multiplyScalar(l), fa = hand.clone().addScaledVector(ua, -r.la).normalize(), hinge = V().crossVectors(ua, fa); if (hinge.lengthSq() < 1e-6) hinge.crossVectors(ua, out).negate();
    r.arm(ua, hinge, qa); p.q[CI['arm' + s]].slerp(qa, k); r.fore(fa, hinge, qa); p.q[CI['fore' + s]].slerp(qa, k); if (palm) { r.hand(palm.dir || fa, palm.face, qa); p.q[CI['hand' + s]].slerp(qa, k) } };
  const step = (p, s, target, toward, toe, k = 1) => { const r = RIG[s], a = t1, d = t2; where(p, 'thigh' + s, a); d.copy(target).sub(a); const l = clamp(d.length(), .2, (r.lt + r.ls) * .998); d.normalize(); const c = clamp((r.lt ** 2 + l * l - r.ls ** 2) / (2 * r.lt * l), -1, 1), out = t3.copy(toward).addScaledVector(d, -toward.dot(d)).normalize(), ua = d.clone().multiplyScalar(c).addScaledVector(out, Math.sqrt(1 - c * c)), fa = d.clone().multiplyScalar(l).addScaledVector(ua, -r.lt).normalize(), side = V().crossVectors(out, d).negate(); if (side.lengthSq() < 1e-6) side.set(1, 0, 0); side.crossVectors(d, out).negate();
    r.thigh(ua, side, qa); p.q[CI['thigh' + s]].slerp(qa, k); r.shin(fa, side, qa); p.q[CI['shin' + s]].slerp(qa, k); if (toe) { r.foot(toe.dir, toe.up || UP, qa); p.q[CI['foot' + s]].slerp(qa, k); qb.copy(qa); if (toe.bend) { t4.crossVectors(UP, toe.dir).normalize(); qb.premultiply(qa.setFromAxisAngle(t4, -toe.bend)) } p.q[CI['toe' + s]].slerp(qb, k) } };
  const UP = V(0, 1);
  // The lowest point of the feet (soles), and of the knees when asked.
  const SOLE = [['foot', V(0, -.088, -.055)], ['toe', V(0, -.036, 0)], ['toe', V(0, -.034, .065)]];
  const low = (p, knees) => { let m = 9; for (const s of 'LR') { for (const [n, o] of SOLE) m = Math.min(m, where(p, n + s, V()).y + t4.copy(o).applyQuaternion(p.q[CI[n + s]]).y); if (knees) m = Math.min(m, where(p, 'shin' + s, V()).y - .075) } return m };

  /* ---------- Put the pose on the bones ---------- */
  const world = B.map(Q), curlQ = Q(), rel = Q();
  function put(f, p) {
    B.forEach((n, i) => { const k = CI[n]; if (k != null) world[i].copy(p.q[k]) });
    for (const [j, s] of ['L', 'R'].entries()) { const r = RIG[s], fo = world[I['fore' + s]], ha = world[I['hand' + s]], c = p.curl[j];
      // the forearm turns with the hand: half of the hand's twist about the forearm
      rel.copy(fo).invert().multiply(ha); const d = rel.x * r.fdir.x + rel.y * r.fdir.y + rel.z * r.fdir.z; qb.set(r.fdir.x * d, r.fdir.y * d, r.fdir.z * d, rel.w); if (qb.lengthSq() < 1e-6) qb.identity(); else qb.normalize(); qa.identity().slerp(qb, .55); world[I['twist' + s]].copy(fo).multiply(qa);
      world[I['fing' + s]].copy(ha).multiply(curlQ.setFromAxisAngle(r.curl, c * .85)); world[I['fing2' + s]].copy(ha).multiply(curlQ.setFromAxisAngle(r.curl, c * 2.1)); world[I['thumb' + s]].copy(ha).multiply(curlQ.setFromAxisAngle(r.curlT, c * .55)) }
    B.forEach((n, i) => { const pr = D.par[i]; f.bones[i].quaternion.copy(world[i]); if (pr >= 0) f.bones[i].quaternion.premultiply(qa.copy(world[pr]).invert()) });
    f.bones[0].position.set(p.x, p.y, p.z);
  }
  // The middle of the grip, off the palm.
  const palm = Object.fromEntries(['L', 'R'].map(s => { const hd = sub('fing' + s, 'hand' + s), tb = sub('thumb' + s, 'hand' + s), n = V().crossVectors(hd, tb).normalize(); if (n.y > 0) n.negate(); return [s, hd.clone().multiplyScalar(.95).addScaledVector(n, .075)] }));
  return { palm, figure, put, sample, blend, copy, bend, turnBy, reach, step, where, low, newPose, clips, CI, V, ALL, UP1, UP2, HEAD, ready: Promise.all([r1, r2]), helmMat, dispose() { made.forEach(t => t.dispose()) } };
};
