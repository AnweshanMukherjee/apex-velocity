/**
 * @file Race logic: physics, rivals, police, combat and input.
 */

// Create s (distance travelled) from 0
let s = 0,
  // Set sideways position to 0
  x = 0,
  // Set speed to 0
  v = 0,
  // Set time left to 0
  time = 0,
  // Set game state to 'menu'
  state = 'menu',
  // Set camera shake to 0
  shake = 0;
// Create keys (keys being pressed) from {}
const keys = {},
  // Set $ to (id) => document.getElementById(id)
  $ = (id) => document.getElementById(id);
// Create ROUTES
const ROUTES = {
    // Text value: 'Uttarpara Kotrung': 4000
    'Uttarpara Kotrung': 4000,
    // Property Patuli: 3000
    Patuli: 3000,
    // Text value: 'Park Street': 1500
    'Park Street': 1500,
    // Text value: 'Salt Lake Sector V': 3500
    'Salt Lake Sector V': 3500,
    // Text value: 'Howrah Bridge road': 1500
    'Howrah Bridge road': 1500,
  // End of this block
  },
  // Set RN to Object.keys(ROUTES)
  RN = Object.keys(ROUTES);
// Create len (race length) from 3000
let len = 3000,
  // Set route to RN[0]
  route = RN[0];
// Repeat for every item
RN.forEach((n) => {
  // Create b from document.createElement('button')
  const b = document.createElement('button');
  // Set b.textContent to n + ' (' + ROUTES[n] / 1000 + ' km)'
  b.textContent = n + ' (' + ROUTES[n] / 1000 + ' km)';
  // Set b.onclick to () =>
  b.onclick = () => {
    // Set route to n
    route = n;
    // Load the chosen map
    pick('Bengal');
  // End of b.onclick
  };
  // Attach an element to the page
  $('routes').append(b);
// End of RN.forEach((n)
});
// Create TERRAIN
const TERRAIN = {
    // Property City: ['Bengaluru']
    City: ['Bengaluru'],
    // Property Mountains: ['Ladakh']
    Mountains: ['Ladakh'],
    // Text value: 'Coastal Area': ['Mumbai']
    'Coastal Area': ['Mumbai'],
  // End of this block
  },
  // Set label to () => Object.keys(TERRAIN).find((k) => TERRAIN[k].includes(current...
  label = () => Object.keys(TERRAIN).find((k) => TERRAIN[k].includes(city));
// Repeat for every item
Object.keys(TERRAIN).forEach((t) => {
  // Create b from document.createElement('button')
  const b = document.createElement('button');
  // Set b.textContent to t
  b.textContent = t;
  // Set b.onclick to () => pick(TERRAIN[t][0])
  b.onclick = () => pick(TERRAIN[t][0]);
  // Attach an element to the page
  $('terrains').append(b);
// End of Object.keys(TERRAIN).forEach((t)
});
// Create names from Object.values(TERRAIN).flat()
const names = Object.values(TERRAIN).flat();
// Repeat for every item
names.forEach((n) => {
  // Create b from document.createElement('button')
  const b = document.createElement('button');
  // Set b.textContent to n
  b.textContent = n;
  // Set b.onclick to () => pick(n)
  b.onclick = () => pick(n);
  // Attach an element to the page
  $('cities').append(b);
// End of names.forEach((n)
});
/**
 * Selects a map and resets the track.
 * @param {string} n Map name.
 */
// Function pick: takes n
function pick(n) {
  // Set current map to n
  city = n;
  // Create t from Object.keys(TERRAIN).find((k) => TERRAIN[k].includes(n))
  const t = Object.keys(TERRAIN).find((k) => TERRAIN[k].includes(n));
  // Repeat for every item
  [...$('terrains').children].forEach(
    // Start a group of values: (b) => (b.className = b.textContent equals t ? 'on' : '')
    (b) => (b.className = b.textContent == t ? 'on' : ''),
  // End of the $ call
  );
  // Repeat for every item
  [...$('cities').children].forEach(
    // Start a group of values: (b) => (b.style.display = TERRAIN[t].includes(b.textContent) ? ''...
    (b) => (b.style.display = TERRAIN[t].includes(b.textContent) ? '' : 'none'),
  // End of the $ call
  );
  // Set race length to n equals 'Bengal' ? ROUTES[route] : 3000
  len = n == 'Bengal' ? ROUTES[route] : raceKm * 1000;
  // Set real road data to n equals 'Bengal' and PATHS[route] ? trace(PATHS[route]) : null
  REAL = n == 'Bengal' && PATHS[route] ? trace(PATHS[route]) : null;
  // Set $('routes').style.display to n equals 'Bengal' ? 'flex' : 'none'
  $('routes').style.display = n == 'Bengal' ? 'flex' : 'none';
  // Repeat for every item
  [...$('routes').children].forEach((b, i) => (b.className = RN[i] == route ? 'on' : ''));
  // Repeat for every item
  [...$('cities').children].forEach(
    // Start a group of values: (b) => (b.className = b.textContent equals n ? 'on' : '')
    (b) => (b.className = b.textContent == n ? 'on' : ''),
  // End of the $ call
  );
  // Set distance travelled to sideways position = speed = 0
  s = x = v = 0;
  // Rebuild the scenery
  build();
  // Place riders and traffic at the start
  spawn();
// End of pick
}
// Create rivals (rival riders) from [
const rivals = [
  // Value or argument: 0x1d4ed8, 0x16a34a, 0x9333ea, 0xf97316, 0x0891b2, 0xdb2777,...
  0x1d4ed8, 0x16a34a, 0x9333ea, 0xf97316, 0x0891b2, 0xdb2777, 0x84cc16, 0x64748b,
  // Value or argument: 0xfacc15
  0xfacc15,
// Value or argument: ].map((c) =>
].map((c) => {
  // Create m from bike(c)
  const m = bike(c);
  // Add an item
  scene.add(m);
  // Return { m }
  return { m };
// End of the map call
});
// Create cop (police model) from bike(0xf8fafc)
const cop = bike(0xf8fafc),
  // Set siren to P(police model, BOX, 0xff0000, 0.4, 0.2, 0.2, 0, 2.25, -0.15)
  siren = P(cop, BOX, 0xff0000, 0.4, 0.2, 0.2, 0, 2.25, -0.15);
// Add an item
scene.add(cop);
// Create arm (punching arm) from P(player's bike, BOX, 0x22304a, 1.3, 0.18, 0.18, 0, 1.55, -0.1)
const arm = P(me, BOX, 0x22304a, 1.3, 0.18, 0.18, 0, 1.55, -0.1),
  // Set kicking leg to P(player's bike, BOX, 0x222222, 1.3, 0.22, 0.22, 0, 0.75, 0.2)
  leg = P(me, BOX, 0x222222, 1.3, 0.22, 0.22, 0, 0.75, 0.2);
// Set punching arm.visible to kicking leg.visible = false
arm.visible = leg.visible = false;
// Create save (saved progress) from { cash: 0, lv: 0 }
let save = { cash: 0, lv: 0 },
  // Set health to 100
  hp = 100,
  // Set attack cooldown to 0
  cool = 0,
  // Set attack animation timer to 0
  swing = 0,
  // Set keys held last frame to {}
  held = {},
  // Set police bike to { distance travelled: -60, sideways position: 0 }
  police = { s: -60, x: 0 },
  // Value or argument: audio engine
  ac,
  // Value or argument: osc
  osc,
  // Value or argument: vol
  vol;
// Value or argument: try
try {
  // Set saved progress to JSON.parse(localStorage.junoon) or saved progress
  save = JSON.parse(localStorage.junoon) || save;
// Value or argument: } catch (e) {}
} catch (e) {}
/**
 * Saves progress in the browser.
 */
// Create keep from () =>
const keep = () => {
  // Value or argument: try
  try {
    // Set localStorage.junoon to JSON.stringify(saved progress)
    localStorage.junoon = JSON.stringify(save);
  // Value or argument: } catch (e) {}
  } catch (e) {}
// End of keep
};
/**
 * Plays a short sound effect.
 */
// Function tone: takes f, d, g = 0.15
function tone(f, d, g = 0.15) {
  // Check whether !audio engine or saved progress.mute
  if (!ac || save.mute) return;
  // Create o from audio engine.createOscillator()
  const o = ac.createOscillator(),
    // Set q to audio engine.createGain()
    q = ac.createGain();
  // Set o.type to 'square'
  o.type = 'square';
  // Set o.frequency.value to f
  o.frequency.value = f;
  // Set the sound level at a set moment
  q.gain.setValueAtTime(g, ac.currentTime);
  // Fade the sound smoothly
  q.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + d);
  // Route the sound onward
  o.connect(q);
  // Route the sound onward
  q.connect(ac.destination);
  // Begin a race
  o.start();
  // Call o.stop
  o.stop(ac.currentTime + d);
// End of tone
}
/**
 * Starts the audio engine after a user action.
 */
// Function audio: takes no inputs
function audio() {
  // Value or argument: try
  try {
    // Check whether !audio engine
    if (!ac) {
      // Set audio engine to new AudioContext()
      ac = new AudioContext();
      // Set osc to audio engine.createOscillator()
      osc = ac.createOscillator();
      // Set vol to audio engine.createGain()
      vol = ac.createGain();
      // Set osc.type to 'sawtooth'
      osc.type = 'sawtooth';
      // Set vol.gain.value to 0
      vol.gain.value = 0;
      // Route the sound onward
      osc.connect(vol);
      // Route the sound onward
      vol.connect(ac.destination);
      // Begin a race
      osc.start();
    // End of the if block
    }
    // Call ac.resume
    ac.resume();
  // Value or argument: } catch (e) {}
  } catch (e) {}
// End of audio
}
/**
 * Handles punches, kicks, rivals, damage and police.
 * @param {number} dt Seconds since last frame.
 * @param {Object} g Controller state.
 */
// Function fight: takes dt, g
function fight(dt, g) {
  // Decrease attack cooldown by seconds since the last frame
  cool -= dt;
  // Decrease attack animation timer by seconds since the last frame
  swing -= dt;
  // Create pu from g.pu or (keys being pressed.z and !keys held last frame.z)
  const pu = g.pu || (keys.z && !held.z),
    // Set ki to g.ki or (keys being pressed.x and !keys held last frame.x)
    ki = g.ki || (keys.x && !held.x);
  // Set keys held last frame to { z: keys being pressed.z, sideways position: keys being pressed.x }
  held = { z: keys.z, x: keys.x };
  // Check whether (pu or ki) and attack cooldown is at most 0
  if ((pu || ki) && cool <= 0) {
    // Set attack cooldown to ki ? 0.8 : 0.4
    cool = ki ? 0.8 : 0.4;
    // Set attack animation timer to 0.25
    swing = 0.25;
    // Set punching arm.visible to !ki
    arm.visible = !ki;
    // Set kicking leg.visible to !!ki
    leg.visible = !!ki;
    // Loop: const r of rival riders
    for (const r of rivals)
      // Check whether r.down is at most 0 and Math.abs(r.s - distance travelled) is...
      if (r.down <= 0 && Math.abs(r.s - s) < 4 && Math.abs(r.x - x) < 2.8) {
        // Create side from Math.sign(r.x - sideways position) or 1
        const side = Math.sign(r.x - x) || 1;
        // Start a group of values: (ki ? kicking leg : punching arm).position.x = side * 0.6
        (ki ? leg : arm).position.x = side * 0.6;
        // Decrease r.hp by ki ? 2 : bat swings left is above 0 ? 3 : 1
        r.hp -= ki ? 2 : bat > 0 ? 3 : 1;
        // Increase r.x by side * (ki ? 1.8 : 0.6)
        r.x += side * (ki ? 1.8 : 0.6);
        // Play a sound effect
        tone(110, 0.15);
        // Check whether r.hp is at most 0
        if (r.hp <= 0) {
          // Set r.down to 4
          r.down = 4;
          // Increase saved progress.cash by 50
          save.cash += 50;
        // End of the if block
        }
      // End of the if block
      }
  // End of the if block
  }
  // Check whether pu and attack cooldown equals 0.4 and bat swings left is above 0
  if (pu && cool == 0.4 && bat > 0) bat--;
  // Check whether attack animation timer is at most 0
  if (swing <= 0) arm.visible = leg.visible = false;
  // Set bat model.visible to bat swings left is above 0
  club.visible = bat > 0;
  // Set bat model.position.x to attack animation timer is above 0 and punching arm.visible ?...
  club.position.x = swing > 0 && arm.visible ? arm.position.x * 2.2 : 0.5;
  // Set bat model.rotation.z to attack animation timer is above 0 ? 1.5 : 0.3
  club.rotation.z = swing > 0 ? 1.5 : 0.3;
  // Check whether Math.abs(bat pickup.s - distance travelled) is below 2.5 and...
  if (Math.abs(drop.s - s) < 2.5 && Math.abs(drop.x - x) < 1.8) {
    // Set bat swings left to 5
    bat = 5;
    // Play a sound effect
    tone(660, 0.2);
    // Set bat pickup.s to distance travelled + 500
    drop.s = s + 500;
  // Otherwise, check whether bat pickup.s is below distance travelled - 10
  } else if (drop.s < s - 10) {
    // Set bat pickup.s to distance travelled + 400
    drop.s = s + 400;
    // Set bat pickup.x to [-4, 0, 4][(Math.random() * 3) | 0]
    drop.x = [-4, 0, 4][(Math.random() * 3) | 0];
  // End of this block
  }
  // Loop: const r of rival riders
  for (const r of rivals) {
    // Decrease r.hit by seconds since the last frame
    r.hit -= dt;
    // Check whether r.down is above 0
    if (r.down > 0) {
      // Decrease r.down by seconds since the last frame
      r.down -= dt;
      // Multiply r.v by 1 - seconds since the last frame * 3
      r.v *= 1 - dt * 3;
      // Check whether r.down is at most 0
      if (r.down <= 0) r.hp = 3;
    // Otherwise, when the check above fails
    } else {
      // Create want from r.top + (r.s is below distance travelled - 40 ? 6 : 0)
      const want = r.top + (r.s < s - 40 ? 6 : 0);
      // Increase r.v by (want - r.v) * seconds since the last frame * 0.7
      r.v += (want - r.v) * dt * 0.7;
      // Increase r.x by (r.lane + Math.sin(r.s / 40) * 1.5 - r.x) * seconds since the last...
      r.x += (r.lane + Math.sin(r.s / 40) * 1.5 - r.x) * dt * 0.6;
      // Loop: const c of traffic vehicles
      for (const c of cars)
        // Check whether c.s is above r.s and c.s - r.s is below 12 and Math.abs(c.x - r.x)...
        if (c.s > r.s && c.s - r.s < 12 && Math.abs(c.x - r.x) < 2)
          // Increase r.x by (r.x is below c.x ? -1 : 1) * seconds since the last frame * 7
          r.x += (r.x < c.x ? -1 : 1) * dt * 7;
      // Check whether Math.abs(r.s - distance travelled) is below 3 and Math.abs(r.x -...
      if (r.s - s > -0.5 && r.s - s < 2.2 && Math.abs(r.x - x) < 1.2 && v > 2 && r.hit <= 0) {
        // Set r.hit to 1.5
        r.hit = 1.5;
        // Decrease health by Math.round(11 * BIKES[saved progress.b].drift)
        hp -= hurt(DAMAGE.rival * BIKES[save.b].drift);
        // Set camera shake to 0.3
        shake = 0.3;
        // Play a sound effect
        tone(80, 0.2);
      // End of the if block
      }
    // End of this block
    }
    // Increase r.s by r.v * seconds since the last frame
    r.s += r.v * dt;
  // End of the for block
  }
  // Check whether health is at most 0
  if (hp <= 0) {
    // Set health to 100
    hp = 100;
    // Set speed to 0
    v = 0;
    // Set camera shake to 0.8
    shake = 0.8;
    // Decrease time left by 4
    time -= 4;
  // End of the if block
  }
  // Check whether distance travelled is above 500
  if (s > 500 && !difficulty().noPolice) {
    // Set police bike.v to Math.min(ENGINES[saved progress.e].top * 0.8, (police bike.v or...
    police.v = Math.min(ENGINES[save.e].top * difficulty().police, (police.v || 20) + dt * 3);
    // Increase police bike.s by police bike.v * seconds since the last frame
    police.s += police.v * dt;
    // Increase police bike.x by (sideways position - police bike.x) * seconds since the last frame
    police.x += (x - police.x) * dt;
    // Check whether police bike.s is below distance travelled - 60
    if (police.s < s - 60) police.s = s - 60;
    // Check whether police bike.s is above distance travelled - 2
    if (police.s > s - 2) {
      // Check whether speed is below 12
      if (v < 12) end('Busted by the police in ' + label() + '.');
      // Otherwise, when the check above fails
      else police.s = s - 2;
    // End of the if block
    }
  // End of the if block
  }
// End of fight
}
// Create mark (map landmark)
let mark,
  // Set bat swings left to 0
  bat = 0,
  // Set beat to 0
  beat = 0,
  // Set note to 0
  note = 0;
// Create drop (bat pickup) from { distance travelled: 150, sideways position: 0, m: P(3D scene,...
const drop = { s: 150, x: 0, m: P(scene, CYL, 0xffc300, 0.35, 1.8, 0.35, 0, 1, 0) },
  // Set bat model to P(player's bike, CYL, 0x8d5524, 0.16, 1.3, 0.16, 0, 1.9, -0.1)
  club = P(me, CYL, 0x8d5524, 0.16, 1.3, 0.16, 0, 1.9, -0.1);
// Set bat model.visible to false
club.visible = false;
// Create spots (landmarks) from []
let spots = [];
/**
 * Adds a name board to a landmark.
 */
// Function board: takes g, text, x, y, z
function board(g, text, x, y, z) {
  // Create k from document.createElement('canvas')
  const k = document.createElement('canvas');
  // Set k.width to 512
  k.width = 512;
  // Set k.height to 96
  k.height = 96;
  // Create q from k.getContext('2d')
  const q = k.getContext('2d');
  // Set q.fillStyle to '#14532d'
  q.fillStyle = '#14532d';
  // Paint a rectangle
  q.fillRect(0, 0, 512, 96);
  // Set q.fillStyle to '#fff'
  q.fillStyle = '#fff';
  // Set q.font to 'bold 44px sans-serif'
  q.font = 'bold 44px sans-serif';
  // Set q.textAlign to 'center'
  q.textAlign = 'center';
  // Set q.textBaseline to 'middle'
  q.textBaseline = 'middle';
  // Call q.fillText
  q.fillText(text, 256, 50, 490);
  // Create m from new THREE.Mesh
  const m = new THREE.Mesh(
    // Value or argument: BOX
    BOX,
    // Value or argument: new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(k) })
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(k) }),
  // End of m
  );
  // Set the values
  m.scale.set(8, 1.5, 0.2);
  // Set the values
  m.position.set(x, y, z);
  // Add an item
  g.add(m);
// End of board
}
/**
 * Places the Park Street landmarks.
 */
// Function spotsBuild: takes no inputs
function spotsBuild() {
  // Repeat for every item
  spots.forEach((o) => scene.remove(o.m));
  // Set landmarks to []
  spots = [];
  // Check whether !(real road data and route equals 'Park Street')
  if (!(REAL && route == 'Park Street')) return;
  // Create cream from 0xeadfc2
  const cream = 0xeadfc2,
    // Set red to 0x9e3b2f
    red = 0x9e3b2f;
  // Loop: const [name, at, side, kind] of [
  for (const [name, at, side, kind] of [
    // Start a group of values: ['South Park Street Cemetery', 150, -1, 0]
    ['South Park Street Cemetery', 150, -1, 0],
    // Start a group of values: ["St. Xavier's College", 650, -1, 1]
    ["St. Xavier's College", 650, -1, 1],
    // Start a group of values: ['Park Mansions', 1090, -1, 2]
    ['Park Mansions', 1090, -1, 2],
    // Start a group of values: ['Flurys', 1200, -1, 3]
    ['Flurys', 1200, -1, 3],
    // Start a group of values: ['The Park Hotel', 1290, 1, 4]
    ['The Park Hotel', 1290, 1, 4],
    // Start a group of values: ['Asiatic Society', 1470, -1, 5]
    ['Asiatic Society', 1470, -1, 5],
  // Value or argument: ])
  ]) {
    // Create g from new THREE.Group()
    const g = new THREE.Group(),
      // Set B to (c, w, h, d, sideways position, y, z = 0) => P(g, BOX, c, w, h, d,...
      B = (c, w, h, d, x, y, z = 0) => P(g, BOX, c, w, h, d, x, y, z),
      // Set face to -side
      face = -side;
    // Check whether kind equals 0
    if (kind == 0) {
      // Add a box part
      B(0xd8d0bd, 0.6, 2.4, 30, face * 5, 1.2);
      // Loop: let i = 0; i is below 12; i++
      for (let i = 0; i < 12; i++) {
        // Create x (sideways position) from face * (2 - (i % 3) * 3)
        const x = face * (2 - (i % 3) * 3),
          // Set z to (i >> 2) * 8 - 9
          z = (i >> 2) * 8 - 9;
        // Add a box part
        B(0x9a9588, 1.6, 1.6, 1.6, x, 0.8, z);
        // Add a shape
        P(g, CONE, 0xb5b0a3, 1.4, 3 + (i % 3), 1.4, x, 3.1 + (i % 3) / 2, z);
      // End of the for block
      }
      // Add a shape
      P(g, SPH, 0x2f6b3a, 6, 5, 6, -face * 5, 6, -4);
    // End of the if block
    }
    // Check whether kind equals 1
    if (kind == 1) {
      // Add a box part
      B(cream, 10, 11, 24, 0, 5.5);
      // Add a box part
      B(red, 11, 0.8, 25, 0, 11.4);
      // Loop: let z = -10; z is at most 10; z += 4
      for (let z = -10; z <= 10; z += 4)
        // Add a shape
        P(g, CYL, 0xffffff, 0.8, 9, 0.8, face * 5.4, 4.5, z);
      // Add a box part
      B(red, 8, 3, 8, 0, 13);
      // Add a shape
      P(g, CONE, cream, 8, 3, 8, 0, 16, 0);
    // End of the if block
    }
    // Check whether kind equals 2
    if (kind == 2) {
      // Add a box part
      B(red, 10, 13, 28, 0, 6.5).material = facade(red, 5);
      // Loop: const y of [3, 8, 13]) B(cream, 10.6, 0.6, 28.6, 0, y)
      for (const y of [3, 8, 13]) B(cream, 10.6, 0.6, 28.6, 0, y);
    // End of the if block
    }
    // Check whether kind equals 3
    if (kind == 3) {
      // Add a box part
      B(0xe8d8c8, 9, 9, 12, 0, 4.5).material = facade(0xe8d8c8, 3);
      // Add a box part
      B(0xec4899, 9.4, 3, 12.4, 0, 1.5);
      // Add a box part
      B(0xfbcfe8, 11, 0.3, 12, face * 0.6, 3.2);
    // End of the if block
    }
    // Check whether kind equals 4
    if (kind == 4) {
      // Add a box part
      B(0x33536b, 10, 18, 18, 0, 9).material = facade(0x33536b, 6);
      // Add a box part
      B(0xd4af37, 12, 0.6, 10, face * 1.5, 3.4);
    // End of the if block
    }
    // Check whether kind equals 5
    if (kind == 5) {
      // Add a box part
      B(0xd9c39a, 12, 12, 20, 0, 6).material = facade(0xd9c39a, 4);
      // Add a box part
      B(cream, 13, 0.8, 21, 0, 12.4);
    // End of the if block
    }
    // Add a name board
    board(g, name, face * 3, kind == 0 ? 4 : 5, 16);
    // Add an item
    scene.add(g);
    // Add to the list
    spots.push({ m: g, s: at, side });
  // End of this block
  }
// End of spotsBuild
}
/**
 * Builds the landmark for the current map.
 */
// Function landmark: takes no inputs
function landmark() {
  // Check whether map landmark
  if (mark) scene.remove(mark);
  // Create g from (map landmark = new THREE.Group())
  const g = (mark = new THREE.Group()),
    // Set white to 0xf1ede2
    white = 0xf1ede2,
    // Set red to 0xb5523b
    red = 0xb5523b,
    // Set B to (c, w, h, d, sideways position, y) => P(g, BOX, c, w, h, d,...
    B = (c, w, h, d, x, y) => P(g, BOX, c, w, h, d, x, y, 0),
    // Set T to (c, w, h, sideways position, y) => P(g, CYL, c, w, h, w, sideways...
    T = (c, w, h, x, y) => P(g, CYL, c, w, h, w, x, y, 0),
    // Set V to (c, w, h, sideways position, y) => P(g, CONE, c, w, h, w, sideways...
    V = (c, w, h, x, y) => P(g, CONE, c, w, h, w, x, y, 0);
  // Check whether current map equals 'Bengal'
  if (city == 'Bengal') {
    // Add a box part
    B(white, 18, 6, 6, 0, 3);
    // Add a cylinder part
    T(white, 8, 3, 0, 7.5);
    // Add a cone part
    V(white, 8, 5, 0, 11.5);
    // Loop: const sideways position of [-8, 8]
    for (const x of [-8, 8]) {
      // Add a cylinder part
      T(white, 3, 8, x, 4);
      // Add a cone part
      V(white, 3.5, 3, x, 9.5);
    // End of the for block
    }
  // End of the if block
  }
  // Check whether current map equals 'Ladakh'
  if (city == 'Ladakh') {
    // Add a box part
    B(white, 10, 3, 10, 0, 1.5);
    // Add a box part
    B(white, 7, 2, 7, 0, 4);
    // Add a cylinder part
    T(white, 6, 4, 0, 7);
    // Add a cone part
    V(0xffc300, 3, 7, 0, 12.5);
  // End of the if block
  }
  // Check whether current map equals 'Bengaluru'
  if (city == 'Bengaluru') {
    // Add a box part
    B(0xc9c2b4, 20, 7, 6, 0, 3.5);
    // Loop: let sideways position = -8; sideways position is at most 8;...
    for (let x = -8; x <= 8; x += 4) T(white, 1, 7, x, 3.5);
    // Add a cylinder part
    T(0xc9c2b4, 6, 3, 0, 8.5);
    // Add a cone part
    V(0xc9c2b4, 6, 4, 0, 12);
  // End of the if block
  }
  // Check whether current map equals 'Mumbai'
  if (city == 'Mumbai') {
    // Loop: const sideways position of [-5, 5]) B(0xc9a66b, 5, 12, 5, sideways...
    for (const x of [-5, 5]) B(0xc9a66b, 5, 12, 5, x, 6);
    // Add a box part
    B(0xc9a66b, 15, 4, 5, 0, 14);
    // Loop: const sideways position of [-7, 7]) V(0xc9a66b, 2.5, 3, sideways...
    for (const x of [-7, 7]) V(0xc9a66b, 2.5, 3, x, 17.5);
  // End of the if block
  }
  // Check whether current map equals 'Guwahati'
  if (city == 'Guwahati') {
    // Add a box part
    B(red, 12, 4, 8, 0, 2);
    // Loop: const sideways position of [-4, 0, 4]
    for (const x of [-4, 0, 4]) {
      // Add a cylinder part
      T(red, 4, 3, x, 5.5);
      // Add a cone part
      V(0xd97941, 4, x ? 4 : 7, x, x ? 9 : 10.5);
    // End of the for block
    }
  // End of the if block
  }
  // Check whether current map equals 'Chennai'
  if (city == 'Chennai') {
    // Loop: let k = 0; k is below 7; k++
    for (let k = 0; k < 7; k++)
      // Add a cylinder part
      T(k % 2 ? white : 0xc1121f, 4 - k * 0.25, 3, 0, 1.5 + k * 3);
    // Add a cylinder part
    T(0xfff3b0, 2, 2, 0, 22);
    // Add a cone part
    V(0xc1121f, 3, 2, 0, 24);
  // End of the if block
  }
  // Add an item
  scene.add(g);
  // Set g.userData.s to 200
  g.userData.s = 200;
// End of landmark
}
/**
 * Places rivals, traffic and police at the start line.
 */
// Function spawn: takes no inputs
function spawn() {
  // Set bat swings left to 0
  bat = 0;
  // Set bat pickup.s to 150
  drop.s = 150;
  // Set health to 100
  hp = 100;
  // Set police bike to { distance travelled: -60, sideways position: 0 }
  police = { s: -60, x: 0 };
  // Repeat for every item
  rivals.forEach((r, i) =>
    // Call Object.assign
    Object.assign(r, {
      // Property s: i is below riders() ? 6 + i * 4 : -1e9
      s: i < riders() ? 6 + i * 4 : -1e9,
      // Property x: i % 2 ? 3 : -3
      x: i % 2 ? 3 : -3,
      // Property lane: i % 2 ? 3 : -3
      lane: i % 2 ? 3 : -3,
      // Property v: 0
      v: 0,
      // Property top: (31 + (12 * i) / riders()) * difficulty().rival
      top: (31 + (12 * i) / riders()) * difficulty().rival,
      // Property hp: 3
      hp: 3,
      // Property down: 0
      down: 0,
      // Property hit: 2
      hit: 4,
    // End of the assign call
    }),
  // End of the forEach call
  );
  // Repeat for every item
  cars.forEach((c, i) => {
    // Set c.s to 60 + i * 35
    c.s = 60 + i * 35;
    // Set c.x to [-4, 0, 4][(Math.random() * 3) | 0]
    c.x = [-4, 0, 4][(Math.random() * 3) | 0];
    // Set c.v to 14 + Math.random() * 12
    c.v = 14 + Math.random() * 12;
  // End of the forEach call
  });
// End of spawn
}
/**
 * Begins a race, or opens the rules first.
 */
// Function start: takes no inputs
function start() {
  // Switch sound on
  audio();
  // Load the chosen map
  pick(city);
  // Set time left to time allowed = race length / 26
  time = limit = timeLimit();
  // Set game state to 'ride'
  state = 'ride';
  // Add an item
  document.body.classList.add('race');
  // Set $('menu').style.display to 'none'
  $('menu').style.display = 'none';
// End of start
}
/**
 * Ends the race and shows the outcome.
 * @param {string} msg Message to show.
 */
// Function end: takes t
function end(t) {
  // Check whether game state differs from 'ride'
  if (state != 'ride') return;
  // Set game state to 'menu'
  state = 'menu';
  // Set speed to 0
  v = 0;
  // Check whether vol
  if (vol) vol.gain.value = 0;
  // Save progress
  keep();
  // Go to the home screen
  showHome();
  // Set $('msg').textContent to t
  $('msg').textContent = t;
  // Set $('menu').style.display to 'flex'
  $('menu').style.display = 'flex';
  // Set $('go').textContent to 'Ride again'
  $('go').textContent = 'Ride again';
// End of end
}
// Set $('go').onclick to start
$('go').onclick = start;
// Set onkeydown to (e) =>
onkeydown = (e) => {
  // Value or argument: keys being pressed[e.key.length equals 1 ? e.key.toLowerCase() :...
  keys[e.key.length == 1 ? e.key.toLowerCase() : e.key] = 1;
  // Check whether e.key.startsWith('Arrow')
  if (e.key.startsWith('Arrow')) e.preventDefault();
  // Check whether e.key equals 'Escape'
  if (e.key == 'Escape') state == 'ride' ? quit() : showHome();
// End of onkeydown
};
// Set onkeyup to (e) => (keys being pressed[e.key.length equals 1 ?...
onkeyup = (e) => (keys[e.key.length == 1 ? e.key.toLowerCase() : e.key] = 0);
// Repeat for every item
document.querySelectorAll('#pad button').forEach((b) => {
  // Set b.onpointerdown to (e) =>
  b.onpointerdown = (e) => {
    // Call b.setPointerCapture
    b.setPointerCapture(e.pointerId);
    // Set keys being pressed[b.dataset.k] to 1
    keys[b.dataset.k] = 1;
  // End of b.onpointerdown
  };
  // Set b.onpointerup to b.onpointercancel = () => (keys being pressed[b.dataset.k] = 0)
  b.onpointerup = b.onpointercancel = () => (keys[b.dataset.k] = 0);
// End of the querySelectorAll call
});
// Create prev (controller buttons last frame) from []
let prev = [];
/**
 * Reads the controller.
 * @returns {Object} Steering, throttle, brake and attacks.
 */
// Function gamepad: takes no inputs
function gamepad() {
  // Create p
  let p;
  // Value or argument: try
  try {
    // Set p to [...navigator.getGamepads()].find(Boolean)
    p = [...navigator.getGamepads()].find(Boolean);
  // Value or argument: } catch (e) {}
  } catch (e) {}
  // Check whether !p
  if (!p) return { st: 0, gas: 0, br: 0 };
  // Create b from p.buttons.map((k) => k.value)
  const b = p.buttons.map((k) => k.value),
    // Set hit to (i) => b[i] is above 0.5 and !(controller buttons last frame[i] is...
    hit = (i) => b[i] > 0.5 && !(prev[i] > 0.5);
  // Check whether game state equals 'menu'
  if (state == 'menu') padMenu(hit);
  // Otherwise, check whether hit(8) or hit(9)) quit()
  else if (hit(8) || hit(9)) quit();
  // Create pu from hit(2)
  const pu = hit(2),
    // Set ki to hit(3)
    ki = hit(3);
  // Set controller buttons last frame to b
  prev = b;
  // Create a from p.axes[0] or 0
  const a = p.axes[0] || 0;
  // Return 
  return {
    // Value or argument: pu
    pu,
    // Value or argument: ki
    ki,
    // Property st: Math.abs(a) is above 0.15 ? a : (b[15] or 0) - (b[14] or 0)
    st: Math.abs(a) > 0.15 ? a : (b[15] || 0) - (b[14] || 0),
    // Property gas: Math.max(b[7] or 0, b[0] or 0)
    gas: Math.max(b[7] || 0, b[0] || 0),
    // Property br: Math.max(b[6] or 0, b[1] or 0)
    br: Math.max(b[6] || 0, b[1] || 0),
  // End of this block
  };
// End of gamepad
}
// Create last from performance.now()
let last = performance.now();
/**
 * Main frame loop.
 * @param {number} now Timestamp in ms.
 */
// Function loop: takes now
function loop(now) {
  // Schedule the next frame
  requestAnimationFrame(loop);
  // Create dt (seconds since the last frame) from Math.min((now - last) / 1000, 0.05)
  const dt = Math.min((now - last) / 1000, 0.05);
  // Set last to now
  last = now;
  // Create g from gamepad()
  const g = gamepad();
  // Create st from 0
  let st = 0;
  // Check whether game state equals 'ride'
  if (state == 'ride') {
    // Set st to g.st or (keys being pressed.ArrowRight or 0) - (keys being...
    st = g.st || (keys.ArrowRight || 0) - (keys.ArrowLeft || 0);
    // Create gas from Math.max(g.gas, keys being pressed.ArrowUp or 0)
    const gas = Math.max(g.gas, keys.ArrowUp || 0),
      // Set br to Math.max(g.br, keys being pressed.ArrowDown or 0)
      br = Math.max(g.br, keys.ArrowDown || 0);
    // Create E from ENGINES[saved progress.e]
    const E = ENGINES[save.e],
      // Set B to BIKES[saved progress.b]
      B = BIKES[save.b];
    // Increase speed by (gas * E.acc * Math.max(0, 1 - (speed / E.top) ** 2) - br * 45 -...
    v += (gas * E.acc * Math.max(0, 1 - (v / E.top) ** 2) - br * 45 - (gas ? 0 : 5)) * dt;
    // Handle combat and police
    fight(dt, g);
    // Check whether Math.abs(sideways position) is above 7
    if (Math.abs(x) > 7) v -= v * 1.2 * dt;
    // Set speed to Math.max(0, speed)
    v = Math.max(0, v);
    // Create curve from (cx(distance travelled + 10) + cx(distance travelled - 10) - 2 *...
    const curve = (cx(s + 10) + cx(s - 10) - 2 * cx(s)) / 100;
    // Increase sideways position by (st * B.ctl * Math.min(speed / 15, 1) - curve * speed * speed *...
    x += (st * B.ctl * Math.min(v / 15, 1) - curve * v * v * 0.12 * B.drift) * dt;
    // Set sideways position to Math.max(-10, Math.min(10, sideways position))
    x = Math.max(-10, Math.min(10, x));
    // Increase distance travelled by speed * seconds since the last frame
    s += v * dt;
    // Decrease time left by seconds since the last frame
    time -= dt;
    // Loop: const c of traffic vehicles
    for (const c of cars) {
      // Increase c.s by c.v * seconds since the last frame
      c.s += c.v * dt;
      // Create d from c.s - distance travelled
      const d = c.s - s;
      // Check whether d is below -15
      if (d < -15) {
        // Set c.s to distance travelled + 260 + Math.random() * 60
        c.s = s + 260 + Math.random() * 60;
        // Set c.x to [-4, 0, 4][(Math.random() * 3) | 0]
        c.x = [-4, 0, 4][(Math.random() * 3) | 0];
      // End of the if block
      }
      // Check whether Math.abs(d) is below 3.2 and Math.abs(c.x - sideways position) is...
      if (Math.abs(d) < 3.2 && Math.abs(c.x - x) < 1.5 && v > c.v) {
        // Set speed to BIKES[saved progress.b].keep
        v = BIKES[save.b].keep;
        // Set camera shake to 0.6
        shake = 0.6;
        // Set c.s to distance travelled + 12
        c.s = s + 12;
        // Value or argument: try
        try {
          // Value or argument: g.st
          g.st;
          // Create p from [...navigator.getGamepads()].find(Boolean)
          const p = [...navigator.getGamepads()].find(Boolean);
          // Call p.vibrationActuator.playEffect
          p.vibrationActuator.playEffect('dual-rumble', {
            // Property duration: 350
            duration: 350,
            // Property strongMagnitude: 1
            strongMagnitude: 1,
          // End of the playEffect call
          });
        // Value or argument: } catch (e) {}
        } catch (e) {}
      // End of the if block
      }
    // End of the for block
    }
    // Check whether distance travelled is at least race length
    if (s >= len) finish();
    // Otherwise, check whether time left is at most 0) end('Time up. You covered ' + (distance...
    else if (time <= 0) end('Time up. You covered ' + (s / 1000).toFixed(1) + ' km.');
  // End of the if block
  }
  // Set road heading to real road data ? sample(distance travelled).a : 0
  K = roadSlope(s);
  // Create base from cx(distance travelled)
  const base = cx(s);
  // Loop: const r of road strips
  for (const r of roads) {
    // Create a from r.g.attributes.position
    const a = r.g.attributes.position;
    // Loop: let i = 0; i is at most road segment count; i++
    for (let i = 0; i <= N; i++) {
      // Create d from i * road segment length - 15
      const d = i * STEP - 15,
        // Set c to cx(distance travelled + d) - base + r.off
        c = cx(s + d) - base + r.off;
      // Move a road corner
      a.setXYZ(i * 2, c - r.w / 2, r.y, -d);
      // Move a road corner
      a.setXYZ(i * 2 + 1, c + r.w / 2, r.y, -d);
    // End of the for block
    }
    // Set a.needsUpdate to true
    a.needsUpdate = true;
  // End of the for block
  }
  // Repeat for every item
  dashes.forEach((m, i) => {
    // Create d from Math.floor(distance travelled / 10) * 10 + (i >> 1) * 10 -...
    const d = Math.floor(s / 10) * 10 + (i >> 1) * 10 - s;
    // Set the values
    m.position.set(cx(s + d) - base + (i % 2 ? 2.2 : -2.2), 0.03, -d);
  // End of the forEach call
  });
  // Loop: const p of roadside scenery
  for (const p of props) {
    // Check whether p.s is below distance travelled - 20
    if (p.s < s - 20) p.s += 350;
    // Create d from p.s - distance travelled
    const d = p.s - s;
    // Set the values
    p.m.position.set(cx(p.s) - base + p.off, 0, -d);
    // Set p.m.visible to the value below
    p.m.visible =
      // Value or argument: d is below 290 and 
      d < 290 &&
      // Value or argument: !landmarks.some((o) => Math.sign(p.off) equals o.side and...
      !spots.some((o) => Math.sign(p.off) == o.side && Math.abs(p.s - o.s) < 20);
  // End of the for block
  }
  // Loop: const o of landmarks
  for (const o of spots) {
    // Create d from o.s - distance travelled
    const d = o.s - s;
    // Set the values
    o.m.position.set(cx(o.s) - base + o.side * 14, 0, -d);
    // Set o.m.visible to d is below 290 and d is above -25
    o.m.visible = d < 290 && d > -25;
  // End of the for block
  }
  // Loop: const c of traffic vehicles
  for (const c of cars) {
    // Create d from c.s - distance travelled
    const d = c.s - s;
    // Set the values
    c.m.position.set(cx(c.s) - base + c.x, 0, -d);
    // Set c.m.visible to d is below 290
    c.m.visible = d < 290;
  // End of the for block
  }
  // Set camera shake to Math.max(0, camera shake - seconds since the last frame)
  shake = Math.max(0, shake - dt);
  // Check whether map landmark.userData.s is below distance travelled - 30
  if (mark.userData.s < s - 30) mark.userData.s += 700;
  // Start a group of values: 
  {
    // Create m from map landmark.userData.s
    const m = mark.userData.s;
    // Set the values
    mark.position.set(cx(m) - base + (city == 'Mumbai' ? 28 : -30), 0, s - m);
    // Set map landmark.visible to !real road data and m - distance travelled is below 290
    mark.visible = !REAL && m - s < 290;
  // End of this block
  }
  // Set the values
  drop.m.position.set(cx(drop.s) - base + drop.x, 1, s - drop.s);
  // Set bat pickup.m.rotation.z to now / 250
  drop.m.rotation.z = now / 250;
  // Loop: const r of rival riders
  for (const r of rivals) {
    // Create d from r.s - distance travelled
    const d = r.s - s;
    // Set the values
    r.m.position.set(cx(r.s) - base + r.x, r.down > 0 ? 0.2 : 0, -d);
    // Set r.m.rotation.z to r.down is above 0 ? 1.4 : 0
    r.m.rotation.z = r.down > 0 ? 1.4 : 0;
    // Set r.m.visible to d is below 290 and d is above -12
    r.m.visible = d < 290 && d > -12;
  // End of the for block
  }
  // Set the values
  cop.position.set(cx(police.s) - base + police.x, 0, s - police.s);
  // Set police model.visible to game state equals 'ride' and distance travelled is above 500
  cop.visible = state == 'ride' && s > 500 && !difficulty().noPolice;
  // Set siren.material to M(now % 300 is below 150 ? 0xff0000 : 0x0000ff)
  siren.material = M(now % 300 < 150 ? 0xff0000 : 0x0000ff);
  // Check whether vol and game state equals 'ride'
  if (vol && state == 'ride') {
    // Set osc.frequency.value to 45 + (speed % 9) * 9 + speed * 2
    osc.frequency.value = 45 + (v % 9) * 9 + v * 2;
    // Set vol.gain.value to saved progress.mute ? 0 : 0.04
    vol.gain.value = save.mute ? 0 : 0.04;
  // End of the if block
  }
  // Set the values
  me.position.set(x, Math.sin(now / 35) * v * 0.0005, 0);
  // Increase player's bike.rotation.z by (-st * 0.4 - player's bike.rotation.z) * Math.min(1, seconds since...
  me.rotation.z += (-st * 0.4 - me.rotation.z) * Math.min(1, dt * 8);
  // Set the values
  cam.position.set(
    // Value or argument: sideways position * 0.8 + (Math.random() - 0.5) * camera shake
    x * 0.8 + (Math.random() - 0.5) * shake,
    // Value or argument: 3.4 + (Math.random() - 0.5) * camera shake
    3.4 + (Math.random() - 0.5) * shake,
    // Value or argument: 6.5
    6.5,
  // End of the set call
  );
  // Point the camera
  cam.lookAt(x * 0.8, 1.4, -10);
  // Set camera.fov to 65 + speed * 0.3
  cam.fov = 65 + v * 0.3;
  // Call cam.updateProjectionMatrix
  cam.updateProjectionMatrix();
  // Refresh the dashboard
  dash();
  // Check whether avatar page flag
  if (garage) {
    // Set player's bike.rotation.y to now / 1400
    me.rotation.y = now / 1400;
    // Set the values
    cam.position.set(2.8, 2.2, -3.6);
    // Point the camera
    cam.lookAt(0, 0.6, 0);
  // Otherwise, when the check above fails
  } else me.rotation.y = 0;
  // Draw the frame
  ren.render(scene, cam);
// End of loop
}
