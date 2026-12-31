/**
 * @file Road obstacles, extra traffic and the health potion pickup.
 */

// Traffic count and the metres between obstacles for each map; a bigger gap means fewer
const MIX = {
  // City: heavy traffic and many barricades, few boulders
  Bengaluru: { cars: 16, barricade: 90, boulder: 450 },
  // Mountains: many boulders, light traffic and few barricades
  Ladakh: { cars: 6, barricade: 450, boulder: 90 },
  // Coast: heavy traffic and plenty of boulders, few barricades
  Mumbai: { cars: 14, barricade: 450, boulder: 120 },
};
// Road positions used for obstacles and pickups: left, middle, right
const LANES = [-4, 0, 4];
// Distance travelled at the previous frame, used to detect what was passed
let lastS = 0;

/**
 * Picks one of the three lanes at random.
 * @returns {number} Sideways position.
 */
function randomLane() {
  // Random index from 0 to 2
  return LANES[Math.floor(Math.random() * 3)];
}

/**
 * Makes a jagged rock by pushing the corners of a faceted ball in and out.
 * @param {number} seed Gives each rock its own shape.
 * @returns {THREE.BufferGeometry}
 */
function rockShape(seed) {
  // Faceted ball, half a unit in radius
  const shape = new THREE.IcosahedronGeometry(0.5, 1);
  // Its corner positions
  const points = shape.attributes.position;
  // A temporary point used while editing
  const point = new THREE.Vector3();
  // Visit every corner
  for (let i = 0; i < points.count; i++) {
    // Read the corner
    point.fromBufferAttribute(points, i);
    // Corners in the same place get the same value, so no gaps open
    const bump = Math.sin(point.x * 12.7 + point.y * 31.3 + point.z * 17.9 + seed * 7);
    // Push the corner in or out
    point.multiplyScalar(1 + bump * 0.28);
    // Save the new position
    points.setXYZ(i, point.x, point.y, point.z);
  }
  // Recalculate the lighting for the new faces
  shape.computeVertexNormals();
  // Hand back the finished rock
  return shape;
}

/**
 * Builds a striped barricade or a boulder.
 * @param {number} index Even numbers are barricades, odd numbers are boulders.
 * The kind is stored on the result.
 * @returns {Object} The model and its position on the track.
 */
function makeBarrier(index) {
  // Group that holds the parts of one obstacle
  const model = new THREE.Group();
  // Every second obstacle is a boulder
  if (index % 2) {
    // One large rock, two smaller ones beside it and some loose pebbles
    for (const [width, height, depth, side, lift, back, colour] of [
      [1.7, 1.4, 1.4, -0.1, 0.55, 0, 0x7d746a],
      [1, 0.8, 0.9, 0.75, 0.3, 0.35, 0x938a7e],
      [0.8, 0.65, 0.8, -0.85, 0.25, 0.4, 0x675f57],
      [0.35, 0.25, 0.35, 0.3, 0.1, 0.85, 0x8a8176],
      [0.25, 0.2, 0.25, -0.45, 0.08, 0.95, 0x9d9488],
    ]) {
      // Add the rock at its size and place
      const rock = P(model, rockShape(index + side), colour, width, height, depth, side, lift, back);
      // Turn each rock differently so no two look alike
      rock.rotation.y = index + side * 4;
    }
    // Soft shadow on the road under the cluster
    shadow(model, 1.4, 1.1);
  } else {
    // Five alternating stripes make the barricade board
    for (let i = 0; i < 5; i++) {
      // Red and white in turn
      P(model, BOX, i % 2 ? 0xffffff : 0xd62828, 0.45, 0.5, 0.2, (i - 2) * 0.45, 0.9, 0);
    }
    // Left and right legs
    for (const side of [-0.9, 0.9]) P(model, BOX, 0x333333, 0.15, 0.8, 0.5, side, 0.4, 0);
  }
  // Show it in the 3D scene
  scene.add(model);
  // Position is set when the race resets
  return { m: model, s: 0, x: 0, kind: index % 2 ? 'boulder' : 'barricade' };
}

// The barriers used over and over during a race
const barriers = Array.from({ length: 10 }, (_, i) => makeBarrier(i));
// Health potion: its position and a model group
const potion = { s: 250, x: 0, m: new THREE.Group() };
// Glowing green bottle
Q(potion.m, SPH, 0x22c55e, 0.9, 0.9, 0.9, 0, 0, 0);
// Bottle neck
Q(potion.m, CYL, 0xd1fae5, 0.3, 0.5, 0.3, 0, 0.6, 0);
// White cross on the front, upright bar
P(potion.m, BOX, 0xffffff, 0.14, 0.5, 0.05, 0, 0, 0.46);
// White cross on the front, flat bar
P(potion.m, BOX, 0xffffff, 0.5, 0.14, 0.05, 0, 0, 0.46);
// Add the potion to the scene
scene.add(potion.m);

// Seven extra vehicles, so there are sixteen to choose from
for (let i = 0; i < 7; i++) {
  // The race logic moves and recycles every entry in this list
  cars.push({ m: vehicle(i % 3), s: 400 + i * 45, x: randomLane(), v: 16 });
}

// Every vehicle, including those a map does not use
const allCars = [...cars];
// Set once a race has run, so the track is laid out again afterwards
let used = true;
// Map that the current layout was made for
let layout = '';

/**
 * Lays out traffic, obstacles and the potion for a new race on the current map.
 */
function resetObstacles() {
  // Settings for this map
  const mix = MIX[city];
  // Hide all traffic first
  allCars.forEach((car) => (car.m.visible = false));
  // Keep only as many vehicles as this map needs
  cars.length = 0;
  // Put that many back into the race
  cars.push(...allCars.slice(0, mix.cars));
  // Spread the traffic over the road ahead
  cars.forEach((car, i) => {
    // Visible again
    car.m.visible = true;
    // Evenly spaced over 450 metres
    car.s = 60 + (i * 450) / mix.cars;
    // Random lane
    car.x = randomLane();
    // Traffic speed
    car.v = 14 + Math.random() * 12;
  });
  // Barricades and boulders each have their own spacing
  barriers.forEach((barrier, i) => {
    // Position within its own kind
    const order = Math.floor(i / 2);
    // Barricades and boulders are offset so they do not line up
    barrier.s = (barrier.kind === 'boulder' ? 165 : 120) + order * mix[barrier.kind] * difficulty().gap;
    // Random lane
    barrier.x = randomLane();
  });
  // First potion position
  potion.s = 250;
  // Random lane
  potion.x = randomLane();
  // Nothing has been passed yet
  lastS = 0;
  // Remember what this layout is for
  layout = city + difficulty().name;
  // Fresh until a race runs
  used = false;
}

/**
 * Plays a rising chime that lasts about one second.
 */
function potionSound() {
  // Four notes of a major chord
  [523, 659, 784, 1047].forEach((note, i) => {
    // One note every 0.2 seconds, the last ringing to the one second mark
    setTimeout(() => tone(note, 0.4, 0.15), i * 200);
  });
}

/**
 * Checks for collisions and pickups, and recycles what has been passed.
 */
function updateObstacles() {
  // Each barrier in turn
  for (const barrier of barriers) {
    // True if the bike crossed it since the last frame, in the same lane
    const crashed =
      barrier.s > lastS && barrier.s <= s + 1 && Math.abs(barrier.x - x) < 1.4;
    // Hitting it costs speed and health
    if (crashed) {
      // Lose most of the speed
      v *= 0.35;
      // Lose 8 health
      hp -= Math.round(8 * RIDERS[save.r].damage);
      // Shake the camera
      shake = 0.5;
      // Low thud
      tone(70, 0.25, 0.2);
    }
    // Move a hit or passed barrier far ahead
    if (crashed || barrier.s < s - 15) {
      // Ahead of the others of the same kind, keeping this map's spacing
      const ahead = barriers.filter((b) => b.kind === barrier.kind).map((b) => b.s);
      // A little randomness so the pattern is not obvious
      barrier.s = Math.max(...ahead) + MIX[city][barrier.kind] * difficulty().gap * (0.8 + Math.random() * 0.4);
      // New random lane
      barrier.x = randomLane();
    }
  }
  // Collected when close enough, the same rule as the bat
  if (Math.abs(potion.s - s) < 2.5 && Math.abs(potion.x - x) < 1.8) {
    // Add 5 health, up to 100
    hp = Math.min(100, hp + 5);
    // Play the chime
    potionSound();
    // Next potion 500 metres on
    potion.s = s + 500;
    // New random lane
    potion.x = randomLane();
  } else if (potion.s < s - 10) {
    // A missed potion returns 400 metres ahead
    potion.s = s + 400;
    // New random lane
    potion.x = randomLane();
  }
  // Remember where the bike is now
  lastS = s;
}

// Keep the existing drawing function
const drawRoad = ren.render.bind(ren);
// Update obstacles just before each frame is drawn
ren.render = (sceneToDraw, camera) => {
  // Collisions only count while racing
  if (state === 'ride') {
    // The layout will need replacing after this race
    used = true;
    // Check for hits and pickups
    updateObstacles();
  }
  // Start afresh whenever the track is back at the start line
  else if (s === 0 && (used || layout !== city + difficulty().name)) resetObstacles();
  // Put every obstacle and the potion at its place on the road
  for (const item of [...barriers, potion]) {
    // Potion floats, barriers stand on the road
    item.m.position.set(cx(item.s) - cx(s) + item.x, item === potion ? 1 : 0, s - item.s);
    // Hide in menus and far away
    item.m.visible = state !== 'menu' && item.s - s < 290;
  }
  // Spin the potion like the bat
  potion.m.rotation.y = performance.now() / 250;
  // Draw the frame
  drawRoad(sceneToDraw, camera);
};
// Lay out the first race
resetObstacles();
