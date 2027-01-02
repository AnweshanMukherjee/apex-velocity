/**
 * @file Lifelike people for the story scenes: riders, police, the presenter and spectators.
 *
 * Bodies are not built from separate blocks. Torso, arms and legs are each one continuous
 * surface, re-shaped every frame around the skeleton, so elbows, knees, waist and shoulders
 * bend the way clothed bodies do. Heads have faces and hair; hands have fingers.
 */
const People = (() => {
  const vec = (x, y, z) => new THREE.Vector3(x, y, z);
  const cloth = (colour, roughness = 0.9, metalness = 0) => new THREE.MeshStandardMaterial({ color: lin(colour), roughness, metalness, envMapIntensity: 0.55 });
  const ball = new THREE.SphereGeometry(1, 20, 16), drum = new THREE.CylinderGeometry(1, 1, 1, 20);

  /** A closed surface made of rings, whose shape can be changed at any time. */
  function loft(rings, sides, material) {
    const geo = new THREE.BufferGeometry(), points = new Float32Array((rings * sides + 2) * 3), faces = [];
    const first = rings * sides, final = first + 1;
    for (let r = 0; r < rings - 1; r++)
      for (let k = 0; k < sides; k++) {
        const a = r * sides + k, b = r * sides + ((k + 1) % sides);
        faces.push(a, b, a + sides, b, b + sides, a + sides);
      }
    for (let k = 0; k < sides; k++) faces.push(first, (k + 1) % sides, k, final, (rings - 1) * sides + k, (rings - 1) * sides + ((k + 1) % sides));
    geo.setAttribute('position', new THREE.BufferAttribute(points, 3));
    geo.setIndex(faces);
    const model = new THREE.Mesh(geo, material);
    model.castShadow = model.receiveShadow = true;
    model.frustumCulled = false;
    const point = vec(0, 0, 0);
    /** `ring(i)` gives the centre, two sideways axes and two radii of ring i. */
    model.shape = (ring) => {
      for (let r = 0; r < rings; r++) {
        const { centre, across, deep, wide, thick } = ring(r);
        for (let k = 0; k < sides; k++) {
          const turn = (k / sides) * Math.PI * 2;
          point.copy(centre).addScaledVector(across, Math.cos(turn) * wide).addScaledVector(deep, Math.sin(turn) * thick);
          point.toArray(points, (r * sides + k) * 3);
        }
        if (r === 0) centre.toArray(points, first * 3);
        if (r === rings - 1) centre.toArray(points, final * 3);
      }
      geo.attributes.position.needsUpdate = true;
      geo.computeVertexNormals();
    };
    return model;
  }

  /* [how far along, radius] */
  const ARM = [[0, 0.02], [0.03, 0.058], [0.1, 0.082], [0.22, 0.079], [0.36, 0.072], [0.48, 0.068], [0.56, 0.069], [0.66, 0.068], [0.82, 0.056], [0.96, 0.045], [1, 0.042]];
  const LEG = [[0, 0.05], [0.05, 0.095], [0.16, 0.112], [0.32, 0.101], [0.45, 0.089], [0.52, 0.086], [0.62, 0.089], [0.72, 0.085], [0.86, 0.069], [0.96, 0.062], [1, 0.06]];
  /* [height along the spine, half width, half depth] */
  const HIPS = [[-0.13, 0.05, 0.05], [-0.07, 0.16, 0.12], [0.02, 0.19, 0.138], [0.1, 0.188, 0.134], [0.17, 0.183, 0.132]];
  const CHEST = [[0.14, 0.186, 0.135], [0.26, 0.174, 0.126], [0.4, 0.176, 0.127], [0.56, 0.205, 0.148], [0.72, 0.232, 0.162], [0.86, 0.255, 0.154], [0.95, 0.262, 0.135], [1.02, 0.228, 0.112], [1.08, 0.14, 0.09], [1.14, 0.075, 0.072]];

  /** A point on an arm or leg: two straight bones with a rounded bend at the joint. */
  function along(a, joint, b, t) {
    const soft = 0.16;
    if (t < 0.5 - soft) return a.clone().lerp(joint, t * 2);
    if (t > 0.5 + soft) return joint.clone().lerp(b, (t - 0.5) * 2);
    const from = a.clone().lerp(joint, 1 - soft * 2), to = joint.clone().lerp(b, soft * 2), u = (t - (0.5 - soft)) / (soft * 2);
    return from.multiplyScalar((1 - u) * (1 - u)).addScaledVector(joint, 2 * u * (1 - u)).addScaledVector(to, u * u);
  }

  /** Wrap a limb's surface round its three joints. */
  function limb(model, profile, a, joint, b, side) {
    const spine = profile.map((p) => along(a, joint, b, p[0]));
    let across = null, previous = null;
    const turn = new THREE.Quaternion();
    model.shape((i) => {
      const ahead = spine[Math.min(i + 1, spine.length - 1)].clone().sub(spine[Math.max(i - 1, 0)]).normalize();
      if (!across) across = side.clone().addScaledVector(ahead, -side.dot(ahead)).normalize();
      else across.applyQuaternion(turn.setFromUnitVectors(previous, ahead));
      previous = ahead;
      const r = profile[i][1];
      return { centre: spine[i], across, deep: ahead.clone().cross(across), wide: r, thick: r };
    });
  }

  /** A hand with a palm, four curled fingers and a thumb. Fingers point down its local y axis. */
  function hand(material, k) {
    const g = new THREE.Group();
    g.scale.setScalar(1.18);
    mesh(g, ball, material, 0, -0.035, 0, 0.022, 0.05, 0.043);
    for (let i = 0; i < 4; i++) {
      const z = -0.028 + i * 0.019, long = [0.036, 0.044, 0.042, 0.032][i];
      mesh(g, drum, material, -k * 0.004, -0.075 - long / 2, z, 0.0095, long, 0.0095).rotation.z = -k * 0.18;
      mesh(g, ball, material, -k * 0.01, -0.075 - long, z, 0.0095, 0.012, 0.0095);
    }
    const thumb = mesh(g, drum, material, -k * 0.012, -0.045, -0.047, 0.012, 0.055, 0.012);
    thumb.rotation.set(-0.6, 0, -k * 0.35);
    return g;
  }

  /** A shoe or riding boot, toe towards -z, with the ankle at the origin. */
  function shoe(material, sole, tall) {
    const g = new THREE.Group();
    mesh(g, drum, material, 0, tall ? 0.04 : -0.005, 0.005, 0.056, tall ? 0.15 : 0.07, 0.062);
    mesh(g, ball, material, 0, -0.038, -0.035, 0.064, 0.05, 0.125);
    mesh(g, ball, material, 0, -0.036, 0.04, 0.06, 0.055, 0.07);
    mesh(g, rbox(0.115, 0.028, 0.25, 0.012), sole, 0, -0.076, -0.028);
    return g;
  }

  const SKINS = [0x8d5a3b, 0xa86f4d, 0xc08a66, 0x7a4a30], HAIRS = [0x14100e, 0x241812, 0x3a2a1e, 0x55504a];
  let skull = null;
  /** A head shape: full at the crown, narrowing to the jaw and chin. */
  function skullShape() {
    if (skull) return skull;
    skull = new THREE.SphereGeometry(1, 30, 24);
    const p = skull.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), low = Math.max(0, -y);
      p.setXYZ(i, x * 0.102 * (1 - low * low * 0.36), y * 0.135, z * 0.117 * (z < 0 ? 1 - low * low * 0.12 : 1 - low * 0.3));
    }
    skull.computeVertexNormals();
    return skull;
  }

  /** A face with eyes, brows, nose, lips, ears and hair. Looks towards -z. */
  function face(skin, hair, cap) {
    const head = new THREE.Group(), lips = cloth(0x8a4a45, 0.5), white = cloth(0xd9d4cc, 0.35), iris = cloth(0x1c110b, 0.25);
    head.scale.setScalar(1.12);
    mesh(head, skullShape(), skin, 0, 0, 0);
    for (const k of [-1, 1]) {
      mesh(head, ball, white, k * 0.036, 0.012, -0.102, 0.016, 0.0085, 0.011);
      mesh(head, ball, iris, k * 0.036, 0.012, -0.1125, 0.0068, 0.0068, 0.003);
      mesh(head, ball, skin, k * 0.036, 0.022, -0.104, 0.021, 0.007, 0.012);
      mesh(head, ball, hair, k * 0.038, 0.038, -0.106, 0.026, 0.005, 0.008).rotation.z = -k * 0.08;
      mesh(head, ball, skin, k * 0.102, 0.0, 0.008, 0.012, 0.03, 0.02);
    }
    mesh(head, ball, skin, 0, -0.008, -0.111, 0.011, 0.034, 0.014).rotation.x = 0.22;
    mesh(head, ball, skin, 0, -0.03, -0.116, 0.019, 0.013, 0.013);
    mesh(head, ball, lips, 0, -0.06, -0.103, 0.028, 0.0065, 0.009);
    mesh(head, ball, lips, 0, -0.071, -0.101, 0.023, 0.007, 0.009);
    mesh(head, new THREE.SphereGeometry(1, 28, 14, 0, Math.PI * 2, 0, Math.PI * 0.52), hair, 0, 0.012, 0.012, 0.11, 0.138, 0.124).rotation.x = 0.42;
    if (cap) {
      mesh(head, drum, cap, 0, 0.115, 0.004, 0.114, 0.06, 0.124).rotation.x = 0.1;
      mesh(head, ball, cap, 0, 0.145, 0.006, 0.125, 0.028, 0.132);
      mesh(head, drum, cloth(0x101014, 0.25, 0.3), 0, 0.09, -0.115, 0.08, 0.008, 0.06).rotation.x = -0.22;
      mesh(head, ball, cloth(0xd4af37, 0.3, 1), 0, 0.122, -0.118, 0.016, 0.02, 0.006);
    }
    return head;
  }

  /**
   * A whole person. `look` gives jacket, trousers, shoes and glove materials, an accent for
   * sleeve bands, and either a helmet model (riders) or skin and hair (everyone else).
   */
  function build(parent, look) {
    const group = new THREE.Group(), sides = 20;
    const add = (o) => (group.add(o), o);
    const skin = look.skin || cloth(SKINS[1], 0.62);
    const who = {
      group, heading: 0, look,
      hips: add(loft(HIPS.length, sides, look.trousers)),
      torso: add(loft(CHEST.length, sides, look.jacket)),
      belt: add(loft(2, sides, look.belt)),
      collar: add(mesh(group, new THREE.TorusGeometry(0.076, 0.02, 8, 24), look.collar || look.jacket, 0, 0, 0)),
      front: add(mesh(group, drum, look.zip, 0, 0, 0)),
      neck: add(mesh(group, drum, look.helmet ? look.belt : skin, 0, 0, 0)),
      head: add(look.helmet ? modelPart('rider', 'helmet', { helmet: look.helmet }) : face(skin, look.hair || cloth(HAIRS[0], 0.7), look.cap)),
      limbs: [],
    };
    for (const k of [-1, 1])
      who.limbs.push({
        k,
        arm: add(loft(ARM.length, 16, look.jacket)),
        leg: add(loft(LEG.length, 18, look.trousers)),
        band: look.accent ? add(loft(2, 16, look.accent)) : null,
        hand: add(hand(look.gloves || skin, k)),
        boot: add(shoe(look.shoes, look.belt, !!look.helmet)),
      });
    group.traverse((o) => (o.castShadow = true));
    parent.add(group);
    return who;
  }

  const UP = vec(0, 1, 0), DOWN = vec(0, -1, 0);

  /** Re-shape a person around a pose. `spine` is the length from pelvis to shoulders. */
  function dress(who, p, spine) {
    const chest = p.pelvis.clone().add(vec(Math.sin(p.tip), Math.cos(p.lean) * Math.cos(p.tip), -Math.sin(p.lean)).multiplyScalar(spine));
    const up = chest.clone().sub(p.pelvis).normalize();
    const frame = (t) => {
      const across = vec(1, 0, 0).applyAxisAngle(UP, p.twist * Math.min(1, Math.max(0.3, t)));
      across.addScaledVector(up, -across.dot(up)).normalize();
      return { across, deep: up.clone().cross(across) };
    };
    /* A little curve in the back, so the torso is not a straight post. */
    const at = (t) => p.pelvis.clone().addScaledVector(up, t * spine).addScaledVector(frame(t).deep, Math.sin(Math.max(0, Math.min(1, t)) * Math.PI) * 0.018);
    const ring = (t, wide, thick) => ({ centre: at(t), ...frame(t), wide, thick });
    who.hips.shape((i) => ring(...HIPS[i]));
    who.torso.shape((i) => ring(...CHEST[i]));
    who.belt.shape((i) => ring(0.12 + i * 0.065, 0.204, 0.15));
    const top = frame(1);
    who.collar.position.copy(at(1.12));
    who.collar.quaternion.setFromUnitVectors(vec(0, 0, 1), up);
    const chestFront = at(0.62).addScaledVector(top.deep, 0.156), upper = at(0.98).addScaledVector(top.deep, 0.13);
    aim(who.front, chestFront.clone().addScaledVector(chestFront.clone().sub(upper), 0.5), upper);
    who.front.scale.x = who.front.scale.z = who.look.tie ? 0.018 : 0.006;

    const bend = p.lean * 0.55 + p.nod;
    const head = vec(chest.x + p.tip * 0.18, chest.y + 0.235 * Math.cos(bend), chest.z - 0.235 * Math.sin(bend) - 0.012);
    who.head.position.copy(head);
    who.head.rotation.set(-p.nod * 0.9, p.turn + p.twist * 0.6, -p.tip * 0.5, 'YXZ');
    aim(who.neck, at(1.08), head.clone().lerp(at(1.08), 0.25));
    who.neck.scale.x = who.neck.scale.z = 0.068;

    who.limbs.forEach((l, i) => {
      const side = vec(l.k, 0, 0).applyAxisAngle(UP, p.twist);
      const shoulder = at(0.93).addScaledVector(top.across, l.k * 0.212);
      const goal = p.hands[i], reach = shoulder.distanceTo(goal), grip = reach > 0.83 ? shoulder.clone().lerp(goal, 0.83 / reach) : goal;
      const elbow = solve(shoulder, grip, 0.42, 0.42, p.elbows[i]);
      limb(l.arm, ARM, shoulder, elbow, grip, side);
      if (l.band) l.band.shape((n) => {
        const centre = shoulder.clone().lerp(elbow, 0.4 + n * 0.14), tube = elbow.clone().sub(shoulder).normalize();
        const across = side.clone().addScaledVector(tube, -side.dot(tube)).normalize();
        return { centre, across, deep: tube.clone().cross(across), wide: 0.09, thick: 0.09 };
      });
      const forearm = grip.clone().sub(elbow).normalize();
      l.hand.position.copy(grip);
      l.hand.quaternion.setFromUnitVectors(DOWN, forearm);
      const root = p.pelvis.clone().add(vec(l.k * 0.112, -0.03, 0));
      const foot = p.feet[i], stretch = root.distanceTo(foot), sole = stretch > 1.105 ? root.clone().lerp(foot, 1.105 / stretch) : foot;
      const knee = solve(root, sole, 0.56, 0.55, p.knees[i]);
      limb(l.leg, LEG, root, knee, sole, vec(1, 0, 0));
      l.boot.position.copy(sole);
      /* A raised foot points its toe down a little. */
      l.boot.rotation.set(-Math.max(0, Math.min(0.5, (sole.y - 0.09) * 1.4)) * (sole.y < 0.4 ? 1 : 0), -l.k * 0.07, 0);
    });
  }

  /* ---------------------------------------------------------- spectators */

  /** Join many placed shapes into one, so a crowd costs only a few draw calls. */
  function weld(root) {
    const position = [], normal = [], index = [];
    root.updateMatrixWorld(true);
    root.traverse((o) => {
      if (!o.isMesh) return;
      const geo = o.geometry.clone().applyMatrix4(o.matrixWorld);
      if (!geo.attributes.normal) geo.computeVertexNormals();
      const start = position.length / 3, p = geo.attributes.position, n = geo.attributes.normal;
      for (let i = 0; i < p.count; i++) {
        position.push(p.getX(i), p.getY(i), p.getZ(i));
        normal.push(n.getX(i), n.getY(i), n.getZ(i));
      }
      if (geo.index) for (let i = 0; i < geo.index.count; i++) index.push(start + geo.index.getX(i));
      else for (let i = 0; i < p.count; i++) index.push(start + i);
    });
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
    out.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
    out.setIndex(index);
    return out;
  }

  /** One spectator in a given pose, split by colour: shirt, trousers, skin and hair. */
  function statue(hands, elbows) {
    const groups = [new THREE.Group(), new THREE.Group(), new THREE.Group(), new THREE.Group()], [shirt, legs, skin, hair] = groups;
    const any = new THREE.MeshBasicMaterial(), small = new THREE.SphereGeometry(1, 10, 8);
    const ring = (y, wide, thick) => ({ centre: vec(0, y, 0), across: vec(1, 0, 0), deep: vec(0, 0, -1), wide, thick });
    const torso = loft(7, 10, any), chest = [[0.9, 0.17, 0.12], [1.05, 0.17, 0.125], [1.2, 0.2, 0.14], [1.34, 0.238, 0.142], [1.43, 0.225, 0.118], [1.49, 0.12, 0.085], [1.52, 0.05, 0.05]];
    torso.shape((i) => ring(...chest[i]));
    shirt.add(torso);
    for (const k of [0, 1]) {
      const s = k ? 1 : -1, shoulder = vec(s * 0.22, 1.39, 0), grip = hands[k];
      const elbow = solve(shoulder, grip, 0.31, 0.29, elbows[k]);
      const arm = loft(6, 8, any);
      limb(arm, [[0, 0.03], [0.1, 0.074], [0.4, 0.07], [0.55, 0.066], [0.8, 0.055], [1, 0.04]], shoulder, elbow, grip, vec(s, 0, 0));
      shirt.add(arm);
      mesh(skin, small, any, grip.x, grip.y, grip.z, 0.035, 0.05, 0.035);
      const leg = loft(5, 8, any);
      limb(leg, [[0, 0.115], [0.25, 0.11], [0.5, 0.08], [0.72, 0.085], [1, 0.062]], vec(s * 0.09, 0.93, 0), vec(s * 0.1, 0.5, -0.015), vec(s * 0.11, 0.08, 0), vec(1, 0, 0));
      legs.add(leg);
      mesh(legs, small, any, s * 0.11, 0.045, -0.04, 0.06, 0.045, 0.12);
    }
    mesh(skin, skullShape(), any, 0, 1.64, 0);
    mesh(skin, new THREE.CylinderGeometry(0.048, 0.052, 0.09, 8), any, 0, 1.53, 0);
    for (const k of [-1, 1]) mesh(hair, small, any, k * 0.036, 1.655, -0.105, 0.012, 0.007, 0.006);
    mesh(hair, new THREE.SphereGeometry(1, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.52), any, 0, 1.652, 0.012, 0.11, 0.138, 0.124).rotation.x = 0.42;
    return groups.map(weld);
  }

  /**
   * A crowd standing at the given seats. Each person stands relaxed, claps or raises both arms.
   * Returns a function of (time, excitement 0 to 1) that moves them.
   */
  function crowd(parent, seats, glow) {
    const poses = [
      statue([vec(-0.27, 0.85, 0), vec(0.27, 0.85, 0)], [vec(-0.3, 0, 1), vec(0.3, 0, 1)]),
      statue([vec(-0.03, 1.22, -0.27), vec(0.03, 1.22, -0.27)], [vec(-1, -0.6, 0), vec(1, -0.6, 0)]),
      statue([vec(-0.3, 1.93, -0.06), vec(0.3, 1.93, -0.06)], [vec(-1, 0, 0.2), vec(1, 0, 0.2)]),
    ];
    const pick = (list) => list[(Math.random() * list.length) | 0];
    const SHIRTS = [0x24457a, 0x7a2430, 0xcfc9bc, 0x2f6b4f, 0x333740, 0xb06a28, 0x54467a, 0x9aa7b4], TROUSERS = [0x1c2232, 0x2d3a52, 0x3a342c, 0x17181c, 0x6b6250];
    const people = seats.map((seat) => ({
      ...seat, phase: Math.random() * 7, size: 0.9 + Math.random() * 0.16, keen: Math.random(),
      colours: [SHIRTS, TROUSERS, SKINS, HAIRS].map((set) => new THREE.Color(pick(set)).convertSRGBToLinear()),
    }));
    const meshes = poses.map((parts) => parts.map((geo, part) => {
      const material = new THREE.MeshStandardMaterial({ roughness: part === 2 ? 0.65 : 0.85, emissive: 0xffffff, emissiveIntensity: glow * 0.02 });
      const m = new THREE.InstancedMesh(geo, material, people.length);
      for (let i = 0; i < people.length; i++) m.setColorAt(i, people[i].colours[part]);
      m.frustumCulled = false;
      m.receiveShadow = true;
      parent.add(m);
      return m;
    }));
    const dummy = new THREE.Object3D();
    return (t, excitement) => {
      const used = [0, 0, 0];
      for (const who of people) {
        const beat = Math.sin(t * 7 + who.phase), eager = excitement * (0.4 + who.keen * 0.6);
        const pose = eager > 0.62 ? 2 : eager > 0.22 || (who.keen > 0.85 && Math.sin(t * 0.7 + who.phase) > 0) ? (beat > -0.3 ? 1 : 0) : 0;
        dummy.position.set(who.x, who.y + Math.max(0, beat) * 0.09 * eager, who.z);
        dummy.rotation.set(0, who.face + Math.sin(t * 0.5 + who.phase) * 0.18, Math.sin(t * 1.1 + who.phase) * 0.02);
        dummy.scale.setScalar(who.size);
        dummy.updateMatrix();
        const slot = used[pose]++;
        meshes[pose].forEach((m, part) => {
          m.setMatrixAt(slot, dummy.matrix);
          m.setColorAt(slot, who.colours[part]);
        });
      }
      meshes.forEach((set, pose) => set.forEach((m) => {
        m.count = used[pose];
        m.instanceMatrix.needsUpdate = true;
        m.instanceColor.needsUpdate = true;
      }));
    };
  }

  return { build, dress, crowd, cloth, SKINS, HAIRS };
})();
