/**
 * @file Story scenes after a race: the podium and prize, the arrest, and running out of time.
 *
 * Nothing here is a video file. Each scene is acted out live on the road of the race just run,
 * so the terrain, weather and time of day are the race's own, by a rider wearing the chosen
 * jacket, jeans and helmet, beside the chosen bike. People are built in people.js.
 * Feet are planted step by step and limbs are solved with two-bone inverse kinematics.
 * The race result is already settled before a scene starts: this file only draws.
 */
(() => {
  const clamp = (n) => Math.max(0, Math.min(1, n));
  /** 0 to 1 between two times, easing in and out. */
  const span = (t, from, to) => {
    const u = clamp((t - from) / (to - from));
    return u * u * u * (u * (u * 6 - 15) + 10);
  };
  const vec = (x, y, z) => new THREE.Vector3(x, y, z);
  const between = (a, b, t) => a.clone().lerp(b, t);
  const UP = vec(0, 1, 0);
  const flat = (colour, roughness = 0.7, metalness = 0) => new THREE.MeshStandardMaterial({ color: lin(colour), roughness, metalness });
  const fabric = (colour) => People.cloth(colour);

  /* ------------------------------------------------------------- people */

  const HIP = 1.16, TORSO = 0.68, ANKLE = 0.09;
  const ball = new THREE.SphereGeometry(1, 24, 18), drum = new THREE.CylinderGeometry(1, 1, 1, 28);
  const BRASS = flat(0xd4af37, 0.3, 1), BLACK = flat(0x121317, 0.5, 0.15), GLOVE = flat(0x1a1b20, 0.6, 0.1);

  const person = (stage, look) => People.build(stage, { belt: BLACK, zip: BLACK, shoes: BLACK, ...look });
  /** The rider chosen for this race: same jacket, jeans and helmet, with riding gloves. */
  const racer = (R) => ({ jacket: fabric(R.jacket), trousers: fabric(R.jeans), helmet: gloss(R.helmet), accent: fabric(R.helmet), gloves: GLOVE, zip: flat(0xb8bcc4, 0.35, 0.8) });
  /** Indian police khaki with a cap, belt and brass. */
  const constable = (i) => ({ jacket: fabric(0x8f7a48), trousers: fabric(0x7d6a3d), belt: flat(0x2a1c10, 0.5), accent: flat(0x14244a, 0.6), zip: BRASS, shoes: flat(0x2a1c10, 0.4), skin: flat(People.SKINS[i], 0.62), hair: flat(People.HAIRS[i], 0.75), cap: flat(0x85713f, 0.8) });

  /** Put a person at a spot on the ground, facing a heading. */
  function stand(who, x, z, heading) {
    who.group.position.set(x, 0, z);
    who.group.rotation.y = who.heading = heading;
  }
  const local = (who, point) => point.clone().sub(who.group.position).applyAxisAngle(UP, -who.heading);
  const world = (who, point) => point.clone().applyAxisAngle(UP, who.heading).add(who.group.position);

  /** A relaxed standing pose, which scenes then change. All points are relative to the person. */
  function rest(ground = 0) {
    return {
      pelvis: vec(0, ground + HIP, 0), lean: 0.03, tip: 0, twist: 0, nod: 0, turn: 0,
      hands: [vec(-0.37, ground + 0.99, -0.02), vec(0.37, ground + 0.99, -0.02)],
      feet: [vec(-0.15, ground + ANKLE, 0.01), vec(0.15, ground + ANKLE, -0.03)],
      elbows: [vec(-0.35, -0.1, 1), vec(0.35, -0.1, 1)],
      knees: [vec(-0.12, 0.1, -1), vec(0.12, 0.1, -1)],
    };
  }

  /** Move every joint into place. */
  const wear = (who, p) => People.dress(who, p, TORSO);

  /**
   * Walk from one spot to another. Each foot stays exactly where it lands, so nothing slides.
   * `ground` gives the height of the floor at a point, which is how steps are climbed.
   * Returns the pose and leaves the person standing at the right place.
   */
  function walk(who, from, to, progress, ground = () => 0) {
    const path = to.clone().sub(from), distance = Math.max(0.01, Math.hypot(path.x, path.z));
    const count = Math.max(2, Math.round(distance / 0.55)), length = distance / count;
    const u = clamp(progress), step = (count + 1) * (u * 0.8 + u * u * (3 - 2 * u) * 0.2);
    const heading = Math.atan2(-path.x, -path.z);
    const along = (d) => from.clone().addScaledVector(path, clamp(d / distance));
    const root = along((step - 0.5) * length);
    stand(who, root.x, root.z, heading);
    const right = vec(1, 0, 0).applyAxisAngle(UP, heading);
    const feet = [-1, 1].map((k) => {
      /* Right foot swings on even steps, left on odd ones. */
      const first = k > 0 ? 0 : 1, i = Math.floor((step - first) / 2) * 2 + first;
      const swing = clamp(step - i);
      const a = along((i - 1) * length), b = along((i + 1) * length), ease = swing * swing * (3 - 2 * swing);
      const spot = between(a, b, ease);
      const lift = Math.sin(Math.PI * swing) * (0.11 + Math.abs(ground(b) - ground(a)) * 0.5) * (a.distanceToSquared(b) > 0.0001 ? 1 : 0);
      spot.y = ground(a) + (ground(b) - ground(a)) * Math.min(1, ease * 1.6) + ANKLE + lift;
      return local(who, spot.add(right.clone().multiplyScalar(k * 0.14)));
    });
    const moving = Math.sin(Math.PI * clamp(u * 8)) * 0.5 + 0.5, done = u <= 0 || u >= 1;
    const floor = (feet[0].y + feet[1].y) / 2 - ANKLE;
    const p = rest(Math.max(0, Math.min(floor, Math.min(feet[0].y, feet[1].y) + 0.1)));
    p.feet = feet;
    if (!done) {
      const beat = Math.sin(step * Math.PI);
      p.pelvis.y += Math.abs(Math.cos(step * Math.PI)) * 0.035 - 0.035;
      p.lean = 0.09;
      p.twist = beat * 0.09 * moving;
      p.hands.forEach((h, i) => (h.z = (i ? 1 : -1) * beat * 0.24 * moving));
    }
    return p;
  }

  /** Blend one pose into another. */
  function blend(a, b, t) {
    const p = {};
    for (const key in a) {
      if (Array.isArray(a[key])) p[key] = a[key].map((v, i) => between(v, b[key][i], t));
      else if (typeof a[key] === 'number') p[key] = a[key] + (b[key] - a[key]) * t;
      else p[key] = between(a[key], b[key], t);
    }
    return p;
  }

  /* ------------------------------------------------------------- scenery */

  /** Spectators, barriers and a banner, placed along the road the race was run on. */
  function arena(group, dark) {
    const white = flat(0xd9dbe0, 0.5), red = flat(0xb01024, 0.5), steel = flat(0x8d929a, 0.35, 0.9), terrace = flat(0x2c2f36, 0.9);
    const banner = tex(1024, 192, (q, R) => {
      R('#0b0d12', 0, 0, 1024, 192);
      R('#c8102e', 0, 168, 1024, 24);
      for (let i = 0; i < 64; i++) R(i % 2 ? '#f4f4f4' : '#15161a', i * 16, 0, 16, 16);
      q.textAlign = 'center';
      q.font = 'italic 900 88px system-ui, sans-serif';
      q.fillStyle = '#f4f4f4';
      q.fillText('APEX VELOCITY', 512, 124, 900);
    });
    const face = new THREE.MeshStandardMaterial({ map: banner, roughness: 0.6, emissive: 0xffffff, emissiveMap: banner, emissiveIntensity: dark ? 0.3 : 0.12 });
    mesh(group, new THREE.PlaneGeometry(9.2, 1.72), face, 0, 4.1, 8).rotation.y = Math.PI;
    for (const x of [-5.3, 5.3]) mesh(group, drum, steel, x, 2.5, 8.05, 0.09, 5, 0.09);
    const seats = [];
    for (const k of [-1, 1]) {
      for (let i = 0; i < 17; i++) mesh(group, rbox(0.12, 0.62, 1.16, 0.05), i % 2 ? white : red, k * 6.1, 0.42, i * 1.2 - 4);
      for (let row = 0; row < 3; row++) {
        const height = 0.06 + row * 0.32;
        mesh(group, BOX, terrace, k * (6.75 + row * 0.8), height / 2, 5.6, 0.8, height, 20);
        for (let i = 0; i < 26; i++)
          seats.push({ x: k * (6.75 + row * 0.8 + Math.random() * 0.16), y: height, z: -4 + i * 0.76 + (row % 2) * 0.38 + Math.random() * 0.2, face: (k * Math.PI) / 2 });
      }
    }
    return People.crowd(group, seats, dark ? 1 : 0);
  }

  /** Paper confetti that falls with gravity and air drag, tumbling as it goes. */
  function confetti(group) {
    const COUNT = 260, cloud = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.06, 0.038), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), COUNT);
    const bits = [], dummy = new THREE.Object3D(), shade = new THREE.Color(), colours = [0xffd54a, 0xffffff, 0xd81b3c, 0x2f7fd8, 0x35b36b];
    for (let i = 0; i < COUNT; i++) {
      bits.push({ p: vec((Math.random() - 0.5) * 5, 3.6 + Math.random() * 2.2, (Math.random() - 0.5) * 2.4 + 0.3), v: vec((Math.random() - 0.5) * 2.4, Math.random() * 2, (Math.random() - 0.5) * 1.6), spin: 3 + Math.random() * 7, phase: Math.random() * 7 });
      cloud.setColorAt(i, shade.set(colours[i % colours.length]));
    }
    cloud.visible = false;
    cloud.frustumCulled = false;
    group.add(cloud);
    return (t, dt) => {
      cloud.visible = true;
      bits.forEach((b, i) => {
        b.v.y -= 9.8 * dt;
        b.v.multiplyScalar(Math.exp(-dt * 4.2));
        if (b.p.y > 0.02) {
          b.p.addScaledVector(b.v, dt);
          b.p.x += Math.sin(t * b.spin * 0.6 + b.phase) * dt * 0.35;
        }
        dummy.position.copy(b.p);
        if (b.p.y > 0.02) dummy.rotation.set(t * b.spin + b.phase, b.phase, t * b.spin * 0.5);
        else dummy.rotation.set(-Math.PI / 2, 0, b.phase);
        dummy.updateMatrix();
        cloud.setMatrixAt(i, dummy.matrix);
      });
      cloud.instanceMatrix.needsUpdate = true;
    };
  }

  /** A cup on a dark plinth. Its origin is midway between the two hands that hold it. */
  function trophy(colour) {
    const metal = flat(colour, 0.22, 1), cup = new THREE.Group();
    const profile = [[0.001, -0.02], [0.085, -0.02], [0.08, 0], [0.025, 0.02], [0.022, 0.09], [0.06, 0.12], [0.125, 0.18], [0.155, 0.27], [0.165, 0.37], [0.15, 0.38], [0.14, 0.27], [0.001, 0.15]].map(([r, y]) => new THREE.Vector2(r, y - 0.17));
    mesh(cup, new THREE.LatheGeometry(profile, 32), metal, 0, 0, 0);
    mesh(cup, drum, flat(0x15171c, 0.35, 0.2), 0, -0.22, 0, 0.1, 0.07, 0.1);
    for (const k of [-1, 1]) {
      const ear = mesh(cup, new THREE.TorusGeometry(0.075, 0.014, 8, 24, Math.PI * 1.3), metal, k * 0.16, 0.09, 0);
      ear.rotation.z = k > 0 ? -2.05 : 1.09;
    }
    return cup;
  }

  /** The chosen bike with nobody on it. */
  function parked(group, kind) {
    const m = new THREE.Group(), { frame, wheels } = machine(kind % 2 === 0, BIKES[kind].color, true);
    m.add(frame, ...wheels);
    shadow(m, 0.55, 1.35);
    m.userData.wheels = wheels;
    group.add(m);
    return m;
  }

  /** A police jeep, parked. */
  function jeep(group) {
    const g = new THREE.Group(), white = flat(0xdfe2e6, 0.3, 0.3), navy = flat(0x14244a, 0.35, 0.3), dark = flat(0x101216, 0.2, 0.5), tyre = flat(0x111112, 0.9);
    mesh(g, rbox(1.7, 0.62, 3.4, 0.14), white, 0, 0.78, 0);
    mesh(g, BOX, navy, 0, 0.72, 0, 1.89, 0.2, 3.3);
    mesh(g, rbox(1.62, 0.72, 2.0, 0.18), white, 0, 1.4, 0.45);
    mesh(g, BOX, dark, 0, 1.47, 0.45, 1.86, 0.4, 1.75);
    mesh(g, BOX, dark, 0, 1.47, -0.54, 1.42, 0.42, 0.05);
    mesh(g, rbox(0.9, 0.12, 0.3, 0.05), navy, 0, 1.83, 0.1);
    for (const x of [-0.86, 0.86]) for (const z of [-1.1, 1.15]) {
      mesh(g, drum, tyre, x, 0.4, z, 0.4, 0.28, 0.4).rotation.z = Math.PI / 2;
      mesh(g, drum, MAT.galvanised, x * 1.04, 0.4, z, 0.2, 0.28, 0.2).rotation.z = Math.PI / 2;
    }
    const name = tex(512, 128, (q, R) => {
      R('#14244a', 0, 0, 512, 128);
      q.fillStyle = '#ffffff';
      q.textAlign = 'center';
      q.font = 'bold 82px system-ui, sans-serif';
      q.fillText('POLICE', 256, 94);
    });
    const plate = new THREE.MeshStandardMaterial({ map: name, roughness: 0.4 });
    for (const k of [-1, 1]) mesh(g, new THREE.PlaneGeometry(1.2, 0.3), plate, k * 0.952, 0.93, 0.2).rotation.y = (k * Math.PI) / 2;
    group.add(g);
    return g;
  }

  /* ------------------------------------------------------------- the three stories */

  /** Points on a camera path: [time, camera, looking at]. */
  function film(shots, t) {
    let i = 0;
    while (i < shots.length - 2 && t > shots[i + 1][0]) i++;
    const a = shots[i], b = shots[i + 1], u = span(t, a[0], b[0]);
    return [vec(...a[1]).lerp(vec(...b[1]), u), vec(...a[2]).lerp(vec(...b[2]), u)];
  }

  /** Finished in the top three: up onto the podium and handed the cup. */
  function podiumStory(group, look, place) {
    const SPOTS = { 1: [0, 0.5, 0xd4af37], 2: [1.65, 0.36, 0xc0c5cc], 3: [-1.65, 0.26, 0xb0703c] };
    for (const key in SPOTS) {
      const [x, h, colour] = SPOTS[key];
      mesh(group, rbox(1.5, h, 1.4, 0.04), flat(0xe8e9ec, 0.4, 0.1), x, h / 2, 0);
      mesh(group, BOX, flat(colour, 0.25, 1), x, h - 0.04, -0.705, 1.46, 0.07, 0.01);
      const digit = tex(128, 128, (q) => {
        q.clearRect(0, 0, 128, 128);
        q.fillStyle = '#14161c';
        q.textAlign = 'center';
        q.font = '900 104px system-ui, sans-serif';
        q.fillText(key, 64, 100);
      });
      mesh(group, new THREE.PlaneGeometry(h * 0.62, h * 0.62), new THREE.MeshBasicMaterial({ map: digit, transparent: true }), x, h * 0.46, -0.72).rotation.y = Math.PI;
    }
    const [x, h, colour] = SPOTS[place];
    const ground = (p) => (Math.abs(p.x - x) < 0.75 && Math.abs(p.z) < 0.7 ? h : 0);
    const rider = person(group, look), host = person(group, { jacket: fabric(0x1b2236), trousers: fabric(0x15171d), collar: flat(0xeceef2, 0.6), zip: flat(0x8a1022, 0.5), tie: true, skin: flat(People.SKINS[2], 0.62), hair: flat(People.HAIRS[1], 0.7) });
    const rivalsUp = Object.keys(SPOTS).filter((k) => +k !== place).map((k, i) => {
      const other = person(group, racer({ jacket: [0x1d4ed8, 0x16803a][i], jeans: 0x1c1f27, helmet: [0xe8e8ec, 0x222226][i] }));
      return { other, at: SPOTS[k], beat: i * 1.7 };
    });
    const cup = trophy(colour), fall = confetti(group), toss = { done: false };
    group.add(cup);
    const from = vec(x + 0.25, 0, 3.1), top = vec(x, 0, -0.1);
    const hostFrom = vec(x + 3.6, 0, -0.5), hostAt = vec(x + 0.82, 0, -0.75), facing = Math.atan2(-(x - hostAt.x), -(top.z - hostAt.z));

    return {
      title: place === 1 ? 'CHAMPION' : 'ON THE PODIUM',
      length: 9,
      energy: (t) => 0.25 + span(t, 6.3, 7) * 0.75,
      shots: [
        [0, [x + 2.6, 2.1, -6.4], [x, 1.25, 0.6]],
        [3.2, [x + 1.2, 1.9, -5.2], [x, 1.5, 0]],
        [5.2, [x - 0.25, 2.05, -4.2], [x + 0.35, 1.55, -0.2]],
        [6.6, [x, 1.45, -4.4], [x, 1.95, 0]],
        [9, [x + 0.5, 1.7, -5.3], [x, 1.75, 0]],
      ],
      sounds: [[3.3, 523], [6.5, 523], [6.7, 659], [6.9, 784], [7.15, 1047]],
      act(t, dt) {
        /* The winner walks on from behind and climbs the step. */
        let p = walk(rider, from, top, t / 3.2, ground);
        const settle = span(t, 3.1, 3.7);
        if (t >= 3.1) {
          stand(rider, top.x, top.z, 0);
          p = blend(p, rest(h), settle);
        }
        const still = rest(h), breath = Math.sin(t * 2.1) * 0.008;
        if (t >= 3.7) p = still;
        const take = span(t, 4.7, 5.5), lift = span(t, 6.1, 6.9);
        /* Bow and reach for the cup, then raise it overhead. */
        const reach = take * (1 - lift);
        p.pelvis.y -= reach * 0.14;
        p.lean += reach * 0.34 - lift * 0.06 + breath;
        p.twist = -reach * 0.42;
        p.nod = reach * 0.25 - lift * 0.18;
        const offer = vec(x + 0.4, h + 1.18, -0.5), high = vec(x, h + 2.28 + Math.sin(Math.max(0, t - 6.9) * 5) * 0.035, -0.16);
        const held = between(offer, high, lift);
        if (take > 0) {
          p.hands = p.hands.map((hand, i) => between(hand, local(rider, held.clone().add(vec((i ? 1 : -1) * 0.17, 0, 0))), take));
          p.elbows = p.elbows.map((e, i) => between(e, vec(i ? 1 : -1, -0.5, -0.1), take));
        }
        wear(rider, p);

        /* The presenter brings the cup across, hands it over and applauds. */
        let q = walk(host, hostFrom, hostAt, (t - 1.6) / 2.4);
        if (t >= 4) {
          stand(host, hostAt.x, hostAt.z, host.heading + Math.atan2(Math.sin(facing - host.heading), Math.cos(facing - host.heading)) * span(t, 4, 4.5));
          q = blend(q, rest(), span(t, 4, 4.4));
        }
        const give = span(t, 4.2, 4.9) * (1 - span(t, 5.5, 6.1)), clap = span(t, 6.2, 6.7);
        const carry = [vec(-0.17, 1.34, -0.42), vec(0.17, 1.34, -0.42)];
        const handed = [-1, 1].map((k) => local(host, offer.clone().add(vec(k * 0.15, -0.05, -0.06))));
        const apart = 0.04 + Math.abs(Math.sin(t * 9)) * 0.13, applause = [vec(-apart, 1.52, -0.38), vec(apart, 1.52, -0.38)];
        const holding = 1 - span(t, 5.4, 6);
        q.hands = q.hands.map((hand, i) => between(between(between(hand, carry[i], holding), handed[i], give), applause[i], clap));
        q.lean += give * 0.12;
        wear(host, q);

        /* The cup is in the presenter's hands until the rider takes it. */
        const passing = span(t, 5.25, 5.55);
        const hostGrip = world(host, between(q.hands[0], q.hands[1], 0.5));
        const riderGrip = world(rider, between(p.hands[0], p.hands[1], 0.5));
        cup.position.copy(between(hostGrip, riderGrip, passing)).add(vec(0, 0.05, 0));

        rivalsUp.forEach(({ other, at, beat }) => {
          stand(other, at[0], -0.05, 0);
          const r = rest(at[1]), gap = 0.04 + Math.abs(Math.sin(t * 7.5 + beat)) * 0.13;
          r.hands = [vec(-gap, at[1] + 1.52, -0.38), vec(gap, at[1] + 1.52, -0.38)];
          r.turn = (x - at[0] > 0 ? -1 : 1) * 0.45;
          wear(other, r);
        });
        if (t > 6.7) {
          toss.done = true;
          fall(t, dt);
        }
      },
    };
  }

  /** Caught: hands up, handcuffed, walked to the police jeep. */
  function bustedStory(group, look, kind) {
    const rider = person(group, look), officer = person(group, constable(1)), partner = person(group, constable(0));
    const bikeModel = parked(group, kind);
    bikeModel.position.set(1.35, 0, 0.5);
    bikeModel.rotation.y = 0.75;
    const car = jeep(group);
    car.position.set(-4.5, 0, 1.2);
    car.rotation.y = -0.35;
    const cuffs = new THREE.Group(), ring = new THREE.TorusGeometry(0.055, 0.014, 8, 24);
    const loops = [-1, 1].map(() => {
      const loop = mesh(cuffs, ring, MAT.chrome, 0, 0, 0);
      loop.rotation.x = Math.PI / 2;
      return loop;
    });
    const chain = mesh(cuffs, drum, MAT.chrome, 0, 0, 0, 0.012, 0.1, 0.012);
    cuffs.visible = false;
    group.add(cuffs);
    const home = vec(0, 0, 0), away = vec(-2.5, 0, 0.55);
    const start = vec(-2.9, 0, -0.5), beside = vec(-0.85, 0, -0.3), behind = vec(0, 0, 0.6);
    const toCar = Math.atan2(-(away.x - home.x), -(away.z - home.z));

    return {
      title: 'BUSTED',
      length: 9,
      energy: () => 0,
      shots: [
        [0, [1.4, 1.75, -5.6], [-0.5, 1.2, 0]],
        [2.8, [-0.4, 1.6, -4.3], [-0.2, 1.25, 0.1]],
        [4.4, [1.7, 1.65, -3.6], [-0.2, 1.2, 0.2]],
        [6.2, [0.2, 1.8, -5.2], [-1.2, 1.15, 0.4]],
        [9, [-0.8, 2.0, -5.8], [-2.4, 1.1, 0.6]],
      ],
      sounds: [[4.15, 1500], [4.35, 1150]],
      act(t) {
        /* The rider: hands up, then behind the back, then led away. */
        let p = rest();
        stand(rider, home.x, home.z, 0);
        const up = span(t, 0.5, 1.4) * (1 - span(t, 2.9, 3.7)), back = span(t, 3.1, 4.1);
        const surrender = [vec(-0.5, 2.02, -0.12), vec(0.5, 2.02, -0.12)], cuffed = [vec(-0.07, 1.2, 0.27), vec(0.07, 1.2, 0.27)];
        const turn = span(t, 4.6, 5.3);
        if (t >= 5.3) p = walk(rider, home, away, (t - 5.3) / 3.4);
        else {
          stand(rider, home.x, home.z, toCar * turn);
          const shuffle = Math.sin(Math.PI * turn);
          p.feet[0].y += Math.max(0, Math.sin(turn * Math.PI * 2)) * 0.09 * shuffle;
          p.feet[1].y += Math.max(0, -Math.sin(turn * Math.PI * 2)) * 0.09 * shuffle;
        }
        p.hands = p.hands.map((hand, i) => between(between(hand, surrender[i], up), cuffed[i], back));
        p.elbows = p.elbows.map((e, i) => {
          const raised = between(e, vec(i ? 1 : -1, -0.3, 0.2), up);
          return between(raised, vec(i ? 0.7 : -0.7, 0, 1), back);
        });
        p.lean += back * 0.08 + span(t, 5, 5.8) * 0.06;
        p.nod = span(t, 2.4, 4) * 0.42;
        p.turn = -span(t, 0.2, 1) * (1 - span(t, 2, 3)) * 0.6;
        wear(rider, p);

        /* The officer walks up, steps round behind and takes the wrists. */
        let q;
        if (t < 1.9) q = walk(officer, start, beside, (t - 0.2) / 1.7);
        else if (t < 3.1) q = walk(officer, beside, behind, (t - 1.9) / 1.15);
        else if (t < 5.3) {
          q = rest();
          const round = turn * toCar;
          stand(officer, Math.sin(round) * 0.6, Math.cos(round) * 0.6, round);
          const shuffle = Math.sin(Math.PI * turn);
          q.feet[0].y += Math.max(0, Math.sin(turn * Math.PI * 2)) * 0.1 * shuffle;
          q.feet[1].y += Math.max(0, -Math.sin(turn * Math.PI * 2)) * 0.1 * shuffle;
        } else {
          const gap = home.clone().sub(away).normalize().multiplyScalar(0.6);
          q = walk(officer, home.clone().add(gap), away.clone().add(gap), (t - 5.3) / 3.4);
        }
        const grab = span(t, 3, 3.6);
        if (grab > 0) {
          const wrists = p.hands.map((hand) => local(officer, world(rider, hand)));
          const firm = [wrists[0], local(officer, world(rider, vec(0.27, 1.55, 0.06)))];
          const lead = span(t, 5, 5.6);
          q.hands = q.hands.map((hand, i) => between(hand, between(wrists[i], firm[i], lead), grab));
          q.lean += 0.14 * grab * (1 - span(t, 4.3, 5));
        }
        wear(officer, q);

        /* A second officer waits by the jeep. */
        stand(partner, -3.5, -0.25, -1.75);
        const wait = rest();
        wait.hands = [vec(-0.16, 1.2, 0.2), vec(0.16, 1.2, 0.2)];
        wait.turn = Math.sin(t * 0.8) * 0.15;
        wear(partner, wait);

        cuffs.visible = t > 4.15;
        if (cuffs.visible) {
          const wrists = p.hands.map((hand) => world(rider, hand));
          loops.forEach((loop, i) => loop.position.copy(wrists[i]).y += 0.05);
          aim(chain, loops[0].position, loops[1].position);
        }
      },
    };
  }

  /** Too slow (or outside the top three): pull up, climb off and take it badly. */
  function beatenStory(group, look, kind, late) {
    const rider = person(group, look), bikeModel = parked(group, kind), classic = kind % 2 === 0;
    const fit = classic ? FIT.classic : FIT.sport, SIDE = Math.PI / 2;
    const seat = () => {
      const p = rest();
      p.pelvis = vec(0, 1.1, 0.34);
      p.lean = classic ? 0.32 : 0.68;
      p.hands = [-1, 1].map((k) => vec(k * fit.grip[0], fit.grip[1], fit.grip[2]));
      p.feet = [-1, 1].map((k) => vec(k * fit.foot[0], fit.foot[1], fit.foot[2]));
      p.elbows = [vec(-1, -0.6, 0.3), vec(1, -0.6, 0.3)];
      p.knees = [vec(-0.15, 0.2, -1), vec(0.15, 0.2, -1)];
      return p;
    };
    let rolled = 5;

    return {
      title: late ? 'TIME UP' : 'SO CLOSE',
      length: 10,
      energy: () => 0,
      shots: [
        [0, [-0.6, 1.5, -6.4], [1.6, 1.05, 0]],
        [2.6, [-0.4, 1.55, -4.8], [0, 1.15, -0.2]],
        [5, [-1.6, 1.65, -5.6], [-0.1, 1.2, -0.6]],
        [7.4, [-0.3, 1.4, -5.3], [0, 1.25, -1]],
        [10, [0.9, 1.15, -4.7], [0, 0.95, -1]],
      ],
      sounds: [[5.2, 392], [5.6, 330], [6.1, 262]],
      act(t) {
        /* The bike coasts in, braking hard enough to dip its nose. */
        const u = clamp(t / 2.6), x = 5 * (1 - u) * (1 - u);
        bikeModel.position.set(x, 0, 0);
        bikeModel.rotation.set(-Math.sin(Math.PI * clamp((t - 1.4) / 1.6)) * 0.035, SIDE, 0, 'YXZ');
        for (const w of bikeModel.userData.wheels) w.rotation.x -= (rolled - x) / w.userData.radius;
        rolled = x;

        let p = seat();
        const upright = span(t, 1.6, 2.8), foot = span(t, 2.4, 3), off = span(t, 3.2, 4.5);
        stand(rider, x, 0, SIDE);
        p.lean += (0.16 - p.lean) * upright;
        p.feet[1] = between(p.feet[1], vec(0.52, ANKLE, 0.16), foot);
        if (off > 0) {
          /* Weight moves onto the planted right foot while the left leg swings over the seat. */
          const end = rest();
          end.pelvis = vec(0.72, HIP, 0.22);
          end.feet = [vec(0.62, ANKLE, 0.36), vec(0.9, ANKLE, 0.12)];
          end.hands = [vec(0.35, 0.99, 0.2), vec(1.09, 0.99, 0.2)];
          p = blend(p, end, off);
          const arc = Math.sin(Math.PI * off);
          p.feet[0].y += arc * 1.12;
          p.feet[0].z += arc * 0.55;
          p.pelvis.y += arc * 0.08;
          p.lean += arc * 0.28;
          p.knees[0] = vec(-0.6, 0.7, 0.3).lerp(vec(-0.12, 0.1, -1), span(off, 0.6, 1));
        }
        if (t >= 4.5) {
          /* Step away from the bike and face the camera. */
          const here = vec(x + 0.22, 0, -0.76), there = vec(0, 0, -1.25);
          const q = walk(rider, here, there, (t - 4.5) / 1);
          const square = span(t, 5.4, 5.9);
          stand(rider, rider.group.position.x, rider.group.position.z, rider.heading * (1 - square));
          p = q;
          const despair = span(t, 5.5, 6.2) * (1 - span(t, 7.3, 7.9)), slump = span(t, 7.4, 8.4);
          const onHead = [vec(-0.2, 2.03, -0.08), vec(0.2, 2.03, -0.08)];
          p.hands = p.hands.map((hand, i) => between(hand, onHead[i], despair));
          p.elbows = p.elbows.map((e, i) => between(e, vec(i ? 1 : -1, 0.1, -0.35), despair));
          p.turn = Math.sin((t - 6.2) * 7.5) * 0.4 * span(t, 6.2, 6.5) * (1 - span(t, 7, 7.4));
          p.nod = despair * 0.18 + slump * 0.6;
          p.lean += despair * 0.04 + slump * (0.58 + Math.sin(t * 2.4) * 0.025);
          p.pelvis.y -= slump * 0.34;
          p.pelvis.z += slump * 0.16;
          p.hands = p.hands.map((hand, i) => between(hand, vec(i ? 0.2 : -0.2, 0.74, -0.3), slump));
          p.elbows = p.elbows.map((e, i) => between(e, vec(i ? 1 : -1, 0, 0.2), slump));
          p.feet.forEach((f, i) => (f.x += (i ? 1 : -1) * slump * 0.05));
        }
        wear(rider, p);
      },
    };
  }

  /* ------------------------------------------------------------- projector */

  let reel = null, last = performance.now();

  const overlay = document.createElement('div');
  overlay.id = 'scene';
  overlay.hidden = true;
  overlay.innerHTML = '<b></b><button>Skip ›</button>';
  document.body.appendChild(overlay);

  /** Let the results appear; the last pose stays alive behind them. */
  function reveal() {
    if (!reel || reel.revealed) return;
    reel.revealed = true;
    overlay.hidden = true;
    $('menu').style.visibility = '';
    $('menu').classList.add('side');
    if ($('again')) $('again').focus();
  }

  /** Jump to the end of the story. Ignored for a moment, so a held button does not skip it. */
  function skip() {
    if (!reel || reel.revealed || performance.now() - reel.born < 800) return;
    while (reel.t < reel.story.length) {
      reel.t += 1 / 30;
      reel.story.act(reel.t, 1 / 30);
    }
    reel.sounds.length = 0;
    reveal();
  }

  /** Everything that moves in a race is cleared off the road while a story plays. */
  function clear() {
    const moving = [me, cop, drop.m, potion.m, podium, ...others, ...rivals.map((r) => r.m), ...cars.map((c) => c.m), ...barriers.map((b) => b.m), heli, spot, shaft];
    for (const o of moving)
      if (o && o.visible) {
        o.visible = false;
        reel.hidden.add(o);
      }
  }

  function stop() {
    if (!reel) return;
    scene.remove(reel.root);
    /* Hand the graphics memory back; anything still shared with the race is simply sent again. */
    reel.root.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.material && o.material.map) o.material.map.dispose();
      if (o.isInstancedMesh) o.dispose();
    });
    for (const o of reel.hidden) o.visible = true;
    headlight.intensity = reel.beam;
    reel = null;
    overlay.hidden = true;
    $('menu').style.visibility = '';
  }

  /** Begin one of the stories. `outcome` is 'podium', 'busted', 'late' or 'beaten'. */
  function play(outcome, place) {
    stop();
    const root = new THREE.Group(), group = new THREE.Group(), R = RIDERS[save.r] || RIDERS[0], kind = BIKES[save.b] ? save.b : 0, look = racer(R);
    const story = outcome === 'podium' ? podiumStory(group, look, place) : outcome === 'busted' ? bustedStory(group, look, kind) : beatenStory(group, look, kind, outcome === 'late');
    const dark = night || sky === 'sunset' || fogOn || rain;
    const cheer = arena(group, dark);
    /* In poor light the actors get a gentle lift, as trackside floodlights would give them. */
    if (dark)
      group.traverse((o) => {
        if (!o.isMesh || o.isInstancedMesh || !o.material.isMeshStandardMaterial || o.material.emissiveMap) return;
        o.material = o.material.clone();
        o.material.emissive.copy(o.material.color);
        o.material.emissiveIntensity = night ? 0.14 : 0.07;
      });
    /* The story is staged facing down the road, so the terrain, sky and weather are behind it. */
    root.rotation.y = Math.PI;
    root.add(group);
    scene.add(root);
    reel = { story, root, outcome, cheer, t: 0, revealed: false, sounds: story.sounds.slice(), shift: 0, born: performance.now(), hidden: new Set(), beam: headlight.intensity };
    story.act(0, 0);
    overlay.querySelector('b').textContent = story.title;
    overlay.className = outcome;
    overlay.hidden = false;
    $('menu').style.visibility = 'hidden';
    document.activeElement.blur();
    last = performance.now();
  }

  /** Move the story on and point the race camera at it. Called just before the frame is drawn. */
  function arrange() {
    const now = performance.now(), dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    const cut = reel, story = cut.story;
    cut.t += dt;
    const t = Math.min(cut.t, story.length);
    story.act(t, dt);
    cut.cheer(cut.t, story.energy(t));
    while (cut.sounds.length && t >= cut.sounds[0][0]) tone(cut.sounds.shift()[1], 0.28, 0.14);
    if (cut.t >= story.length + 0.4) reveal();
    clear();

    const [from, at] = film(story.shots, t);
    const drift = Math.sin(cut.t * 0.35) * 0.06;
    cut.shift += ((cut.revealed ? 0.23 : 0) - cut.shift) * (1 - Math.exp(-dt * 4));
    cam.aspect = innerWidth / innerHeight;
    /* Narrow screens widen the lens so the whole action stays in frame. */
    cam.fov = Math.max(38, Math.min(62, 38 * Math.pow(1.78 / cam.aspect, 0.8)));
    cam.position.set(-from.x - drift, from.y, -from.z);
    cam.lookAt(-at.x, at.y, -at.z);
    cam.setViewOffset(innerWidth, innerHeight, -innerWidth * cut.shift, 0, innerWidth, innerHeight);
    cam.updateProjectionMatrix();
    /* At night the bike's lamp is borrowed to light the scene from beside the camera. */
    headlight.intensity = night ? 1.1 : 0;
    headlight.position.set(cam.position.x + 1, 3.6, cam.position.z + 1);
    headlight.target.position.set(0, 0.8, 0);
    headlight.target.updateMatrixWorld();
    clouds.position.x = stars.position.x = cam.position.x;
  }

  const drawRace = present;
  present = () => {
    if (reel && (state !== 'menu' || $('result').hidden)) stop();
    if (!reel) return drawRace();
    /* Let the race draw as usual (sky, rain, fog and all), adjusting it just before the shot. */
    const paint = paintFrame;
    paintFrame = () => {
      arrange();
      paint();
    };
    drawRace();
    paintFrame = paint;
  };

  /** Pick the story from how the race ended. */
  const settle = end;
  end = function (msg) {
    const racing = state === 'ride' || state === 'slow' || state === 'count', finished = s >= len;
    const place = mode === 'chrono' ? 1 : 1 + rivals.filter((r) => r.s > s).length;
    settle(msg);
    if (!racing || state !== 'menu' || msg === 'Race abandoned.' || $('result').hidden) return;
    if (msg.startsWith('Busted')) play('busted');
    else if (!finished) play('late');
    else if (place <= 3) play('podium', place);
    else play('beaten');
  };

  /* Any tap, key or controller button skips. */
  overlay.addEventListener('click', skip);
  addEventListener(
    'keydown',
    (event) => {
      if (!reel || reel.revealed) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      if (!event.repeat && ['Enter', 'Escape', ' '].includes(event.key)) skip();
    },
    true,
  );
  const menuPad = padMenu;
  padMenu = function (hit) {
    if (!reel || reel.revealed) return menuPad(hit);
    if (hit(0) || hit(1) || hit(9)) skip();
  };

  /** Used by the automated checks. */
  window.apexScene = { play, skip, stop, now: () => reel && { outcome: reel.outcome, t: reel.t, revealed: reel.revealed }, seek: (t) => reel && ((reel.t = t), reel.story.act(t, 0.03)) };
})();
