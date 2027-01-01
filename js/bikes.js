/**
 * @file Motorcycles and riders: assembles the classic and superbike models, and the two-bone
 * inverse kinematics that poses the rider as the bike leans.
 */

/** Shorthand for a 3D vector. */
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

/** Stretch and turn a bone mesh so it runs from point a to point b. */
function aim(m, a, b) {
  const d = b.clone().sub(a);
  m.scale.y = d.length();
  m.position.copy(a).addScaledVector(d, 0.5);
  m.quaternion.setFromUnitVectors(V3(0, 1, 0), d.normalize().negate());
}

/** Two-bone inverse kinematics: where the elbow or knee must be. */
function solve(root, target, l1, l2, pole) {
  const d = target.clone().sub(root), len = Math.min(d.length(), l1 + l2 - 0.001);
  d.normalize();
  const a = (l1 * l1 - l2 * l2 + len * len) / (2 * len), h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  const side = pole.clone().addScaledVector(d, -pole.dot(d)).normalize();
  return root.clone().addScaledVector(d, a).addScaledVector(side, h);
}

/** Models are built at real size; the game's bikes are a little larger. */
const BIKE_SCALE = 1.22;
/** Where the hands and feet go on each style of bike. */
const FIT = {
  classic: { grip: [0.39, 1.27, -0.49], foot: [0.27, 0.5, -0.04] },
  sport: { grip: [0.37, 1.15, -0.54], foot: [0.27, 0.55, 0.36] },
};

/** Wheels use only two surfaces, to keep draw calls low. */
const wheelPaints = { alloy: MODEL_MATS.alloy, steel: MODEL_MATS.alloy, gold: MODEL_MATS.alloy, chrome: MODEL_MATS.alloy, paint: MODEL_MATS.alloy, carbon: MODEL_MATS.rubber };

/** One bike (body and two wheels) per style, colour and detail level, cloned for reuse. */
const bikeCache = {};
function machine(classic, body, detailed) {
  const model = (classic ? 'classic' : 'superbike') + (detailed ? '' : 'Lo');
  const key = model + body;
  if (!bikeCache[key]) {
    const frame = bake(modelPart(model, 'body', { paint: gloss(body) }));
    const wheels = ['wheelFront', 'wheelRear'].map((part) => {
      const w = bake(modelPart(model, part, wheelPaints));
      w.position.multiplyScalar(BIKE_SCALE);
      w.scale.setScalar(BIKE_SCALE);
      return w;
    });
    frame.scale.setScalar(BIKE_SCALE);
    bikeCache[key] = { frame, wheels };
  }
  const { frame, wheels } = bikeCache[key];
  return {
    frame: frame.clone(),
    wheels: wheels.map((w) => {
      const copy = w.clone();
      copy.userData.radius = 0.31 * BIKE_SCALE;
      return copy;
    }),
  };
}

/**
 * Build a bike with its rider.
 * @param {number} body paint colour
 * @param {object} look rider clothing colours and bike kind (even = classic roadster)
 */
function bike(body, look = {}) {
  const g = new THREE.Group();
  const classic = look.kind !== undefined ? look.kind % 2 === 0 : body % 2 === 0;
  /* Only the player's bike (the one with a chosen kind) gets the detailed models. */
  const detailed = look.kind !== undefined && !look.lite;
  shadow(g, 0.55, 1.35);

  const { frame, wheels } = machine(classic, body, detailed);
  frame.userData.keep = true;
  g.add(frame);
  for (const w of wheels) {
    w.userData.keep = true;
    g.add(w);
  }

  /* Pool of tail and head light on the road, faded in after dark. */
  pool(g, 0xff2010, 0.9, 1.1, 0, 0.07, 1.9);
  const headPool = pool(g, 0xfff0d0, 2.2, 5, 0, 0.065, -6);

  /* Rider: separate parts that pose() moves every frame. */
  const rider = detailed ? 'rider' : 'riderLo';
  const paints = { jacket: M(look.jacket || 0x1c2230), jeans: M(look.jeans || 0x151a24), helmet: gloss(look.helmet || body) };
  const part = (name) => {
    const p = modelPart(rider, name, paints);
    g.add(p);
    return p;
  };
  const chest = part('chest'), hip = part('hips'), head = part('helmet');
  const ik = { classic, chest, hip, head, limbs: [] };
  for (const k of [-1, 1]) {
    ik.limbs.push({ k, up: part('upperArm'), low: part('foreArm'), thigh: part('thigh'), shin: part('shin'), hand: part('hand'), boot: part('boot') });
  }
  g.userData.ik = ik;
  g.userData.wheels = wheels;
  g.userData.headPool = headPool;
  pose(g, 0);
  return g;
}

/**
 * Pose the rider for a lean value between -1 and 1: hips shift into the corner,
 * the torso tucks and the inside knee opens.
 */
/** Blend from a towards b. */
const mix = (a, b, t) => a.lerp(b, Math.max(0, Math.min(1, t)));

function pose(g, lean) {
  const ik = g.userData.ik;
  if (!ik) return;
  const hips = V3(lean * 0.2, 1.1, 0.34), chest = V3(lean * 0.38, ik.classic ? 1.72 : 1.55 - Math.abs(lean) * 0.07, ik.classic ? 0.14 : -0.08);
  /* A punch, kick or a blow taken moves the whole body, not just one limb. */
  const hit = g.userData.strike, hurtBy = g.userData.flinch;
  const side = hit ? hit.k : 0, w = hit ? hit.w : 0, e = hit ? hit.e : 0, busy = Math.max(w, e);
  const punching = !!hit && hit.kind === 'punch', kicking = !!hit && hit.kind === 'kick';
  const yaw = punching ? side * (0.3 * w - 0.5 * e) : kicking ? side * 0.2 * e : 0;
  const jolt = hurtBy ? hurtBy.f : 0, away = hurtBy ? hurtBy.dir : 0;
  if (punching) chest.x += side * (0.17 * e - 0.05 * w);
  if (kicking) {
    chest.x -= side * (0.2 * e + 0.06 * w);
    hips.x -= side * 0.05 * e;
  }
  chest.x += away * jolt * 0.24;
  chest.z += jolt * 0.06;
  ik.hip.position.copy(hips);
  aim(ik.chest, chest, hips);
  ik.chest.scale.y = chest.distanceTo(hips) * 0.98;
  ik.chest.rotateY(yaw);
  ik.head.position.set(chest.x * 1.12 + away * jolt * 0.08, chest.y + 0.21, chest.z - 0.1 + jolt * 0.07);
  ik.head.rotation.set(jolt * 0.3, -side * 0.75 * busy, -away * jolt * 0.45);
  for (const l of ik.limbs) {
    const fit = ik.classic ? FIT.classic : FIT.sport;
    const shoulder = chest.clone().add(V3(l.k * 0.25, -0.06, 0).applyAxisAngle(V3(0, 1, 0), yaw));
    const grip = V3(l.k * fit.grip[0], fit.grip[1], fit.grip[2]), pole = V3(l.k, -0.6, 0.3);
    const mine = punching && l.k === side;
    if (mine) {
      const cocked = hit.bat ? V3(l.k * 0.42, chest.y + 0.16, chest.z + 0.18) : V3(l.k * 0.4, chest.y - 0.12, chest.z + 0.14);
      const out = shoulder.clone().addScaledVector(V3(l.k, hit.bat ? -0.08 : 0.02, -0.34).normalize(), 0.9);
      mix(mix(grip, cocked, w + e), out, e);
      mix(pole, V3(l.k * 0.4, -0.5, 0.9), busy);
    }
    const elbow = solve(shoulder, grip, 0.46, 0.46, pole);
    aim(l.up, shoulder, elbow);
    aim(l.low, elbow, grip);
    l.hand.position.copy(grip);
    l.hand.rotation.set(0, mine ? -l.k * 1.3 * busy : 0, 0);
    const root = hips.clone().add(V3(l.k * 0.14, -0.03, 0)), foot = V3(l.k * fit.foot[0], fit.foot[1], fit.foot[2]);
    const bend = V3(l.k * (0.15 + Math.max(0, l.k * lean) * 1.6), 0.2, -1);
    const booting = kicking && l.k === side;
    if (booting) {
      const chamber = V3(l.k * 0.5, hips.y - 0.34, 0.08);
      const out = root.clone().addScaledVector(V3(l.k, -0.2, -0.16).normalize(), 1.17);
      mix(mix(foot, chamber, w + e), out, e);
      mix(bend, V3(l.k * 0.2, 1, -0.5), busy);
    }
    const knee = solve(root, foot, 0.62, 0.6, bend);
    aim(l.thigh, root, knee);
    aim(l.shin, knee, foot);
    l.boot.position.copy(foot);
    l.boot.rotation.set(0, 0, booting ? l.k * 1.2 * e : 0);
  }
  if (g.userData.armed) holdBat(g, ik, hit);
}

/** The bat sits in the rider's fist and swings with the arm. */
function holdBat(g, ik, hit) {
  const swinging = !!hit && hit.kind === 'punch' && hit.bat;
  if (swinging) club.visible = true;
  if (!club.visible) return;
  const k = swinging ? hit.k : 1, hand = ik.limbs.find((l) => l.k === k).hand.position;
  const along = V3(0.3, 1, 0.25);
  if (swinging) {
    mix(along, V3(k * 0.15, 0.7, 0.8), hit.w + hit.e);
    mix(along, V3(k, 0.12, -0.45), hit.e);
  }
  along.normalize();
  club.position.copy(hand).addScaledVector(along, 0.46);
  club.quaternion.setFromUnitVectors(V3(0, 1, 0), along);
}
