/** @file Hard-surface superbikes and classic bikes, with a jointed rider posed by inverse kinematics. */
const paintCache = {};
/** Cached glossy metallic paint. */
const gloss = (c) => paintCache[c] || (paintCache[c] = new THREE.MeshPhongMaterial({ color: c, shininess: 140, specular: 0xaaaaaa }));
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
/** Adds a mesh with glossy paint. */
function hard(g, geo, c, sx, sy, sz, x, y, z) { const m = P(g, geo, c, sx, sy, sz, x, y, z); m.material = gloss(c); return m; }
/** Tapered tube that can be re-aimed every frame. */
function bone(g, c, thick) { const m = hard(g, TAPER, c, thick, 1, thick, 0, 0, 0); return m; }
function aim(m, a, b) { const d = b.clone().sub(a); m.scale.y = d.length(); m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(V3(0, 1, 0), d.normalize().negate()); }
/** Two-bone inverse kinematics: finds the elbow or knee between root and target. */
function solve(root, target, l1, l2, pole) {
  const d = target.clone().sub(root), len = Math.min(d.length(), l1 + l2 - 0.001);
  d.normalize();
  const a = (l1 * l1 - l2 * l2 + len * len) / (2 * len), h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  const side = pole.clone().addScaledVector(d, -pole.dot(d)).normalize();
  return root.clone().addScaledVector(d, a).addScaledVector(side, h);
}
function bike(body, look = {}) {
  const g = new THREE.Group(), black = 0x0d0d10, chrome = 0xd5dade, engine = 0x3a3d42;
  const classic = look.kind !== undefined ? look.kind % 2 === 0 : body % 2 === 0;
  const jacket = look.jacket || 0x1c2230, jeans = look.jeans || 0x151a24, helmet = look.helmet || body;
  shadow(g, 0.6, 1.5);
  for (const z of [0.82, -0.82]) {
    hard(g, TOR, black, 1.05, 1.05, classic ? 1.1 : z > 0 ? 2.1 : 1.6, 0, 0.43, z).rotation.y = Math.PI / 2;
    for (let i = 0; i < (classic ? 9 : 3); i++) hard(g, BOX, classic ? chrome : engine, 0.03, 0.56, classic ? 0.02 : 0.09, 0, 0.43, z).rotation.x = (i * Math.PI) / (classic ? 9 : 3);
    hard(g, CYL, chrome, 0.3, 0.09, 0.3, 0.07, 0.43, z).rotation.z = Math.PI / 2;
  }
  for (const k of [-1, 1]) {
    aim(bone(g, chrome, 0.09), V3(k * 0.13, 1.18, -0.53), V3(k * 0.13, 0.43, -0.82));
    aim(bone(g, black, 0.06), V3(0, 1.2, -0.5), V3(k * 0.43, classic ? 1.32 : 1.14, -0.42));
  }
  hard(g, BOX, engine, 0.34, 0.34, 0.5, 0, 0.6, -0.02);
  if (classic) {
    // Teardrop tank, finned single cylinder, long mudguards and a chrome exhaust
    prof(g, body, [[-0.55, 0.98], [-0.4, 1.2], [0, 1.18], [0.12, 0.98], [-0.2, 0.9]], 0.4);
    prof(g, 0x2b1d14, [[0.1, 0.95], [0.75, 0.95], [0.72, 1.07], [0.15, 1.05]], 0.34);
    for (let i = 0; i < 6; i++) hard(g, BOX, chrome, 0.42 - i * 0.015, 0.025, 0.3, 0, 0.66 + i * 0.05, -0.12);
    for (const z of [0.82, -0.82]) prof(g, body, [[z - 0.45, 0.72], [z - 0.2, 0.98], [z + 0.2, 0.98], [z + 0.45, 0.68], [z + 0.2, 0.89], [z - 0.2, 0.89]], 0.24);
    aim(bone(g, chrome, 0.13), V3(0.25, 0.42, -0.2), V3(0.27, 0.45, 1.15));
    hard(g, CYL, chrome, 0.3, 0.18, 0.3, 0, 1.14, -0.66).rotation.x = Math.PI / 2;
  } else {
    // Full fairing, windscreen, angular tail and a short exhaust
    prof(g, body, [[-1.05, 0.82], [-0.82, 1.2], [-0.35, 1.02], [0, 1.18], [0.2, 0.86], [-0.1, 0.42], [-0.62, 0.45]], 0.52);
    prof(g, 0x16202c, [[-0.83, 1.19], [-0.55, 1.42], [-0.4, 1.12]], 0.34, 1);
    prof(g, body, [[0.35, 0.92], [1.2, 1.3], [1.12, 1.1], [0.6, 0.82]], 0.3);
    prof(g, black, [[0.1, 0.9], [0.68, 0.94], [0.7, 1.03], [0.12, 1.02]], 0.28);
    aim(bone(g, engine, 0.16), V3(0.24, 0.62, 1.05), V3(0.2, 0.45, 0.35));
  }
  hard(g, BOX, 0xfff4cc, 0.2, 0.09, 0.04, 0, 1.03, classic ? -0.76 : -1.06);
  hard(g, BOX, 0xff1818, 0.18, 0.07, 0.04, 0, classic ? 0.93 : 1.22, classic ? 1.27 : 1.22);
  const ik = { classic, chest: bone(g, jacket, 0.5), hip: hard(g, BOX, jeans, 0.38, 0.22, 0.32, 0, 1.08, 0.34), head: new THREE.Group(), limbs: [] };
  hard(ik.head, SPH, helmet, 0.4, 0.4, 0.46, 0, 0, 0);
  hard(ik.head, BOX, 0x070a12, 0.3, 0.11, 0.08, 0, 0.01, -0.21);
  hard(ik.head, BOX, helmet, 0.26, 0.09, 0.2, 0, -0.15, -0.12);
  g.add(ik.head);
  for (const k of [-1, 1]) ik.limbs.push({ k, up: bone(g, jacket, 0.17), low: bone(g, jacket, 0.13), thigh: bone(g, jeans, 0.23), shin: bone(g, jeans, 0.17), hand: hard(g, BOX, black, 0.11, 0.09, 0.14, 0, 0, 0), boot: hard(g, BOX, black, 0.16, 0.14, 0.34, 0, 0, 0) });
  g.userData.ik = ik;
  pose(g, 0);
  return g;
}
/** Poses the rider: the body shifts into the bend while hands and feet stay on the bike. */
function pose(g, lean) {
  const ik = g.userData.ik;
  if (!ik) return;
  const hips = V3(lean * 0.2, 1.1, 0.34), chest = V3(lean * 0.38, ik.classic ? 1.72 : 1.55 - Math.abs(lean) * 0.07, ik.classic ? 0.14 : -0.08);
  ik.hip.position.copy(hips);
  aim(ik.chest, chest, hips);
  ik.head.position.set(chest.x * 1.15, chest.y + 0.28, chest.z - 0.14);
  for (const l of ik.limbs) {
    const shoulder = chest.clone().add(V3(l.k * 0.27, -0.04, 0)), grip = V3(l.k * 0.4, ik.classic ? 1.31 : 1.15, -0.42);
    const elbow = solve(shoulder, grip, 0.46, 0.46, V3(l.k, -0.6, 0.3));
    aim(l.up, shoulder, elbow); aim(l.low, elbow, grip); l.hand.position.copy(grip);
    const root = hips.clone().add(V3(l.k * 0.15, -0.03, 0)), foot = V3(l.k * 0.28, 0.45, ik.classic ? -0.1 : 0.32);
    // The knee on the inside of a bend swings outwards
    const knee = solve(root, foot, 0.62, 0.6, V3(l.k * (0.15 + Math.max(0, l.k * lean) * 1.6), 0.2, -1));
    aim(l.thigh, root, knee); aim(l.shin, knee, foot); l.boot.position.copy(foot);
  }
}
