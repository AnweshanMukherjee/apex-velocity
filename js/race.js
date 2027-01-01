/**
 * @file Race flow: rules, countdown, finish line, results and day or night.
 */

// Race flow: rules, countdown, finish line, results, day/night
let night = false,
  // Set countdown timers to []
  timers = [];
/**
 * Appends HTML inside an element.
 */
// Create add from (p, h) => p.insertAdjacentHTML('beforeend', h)
const add = (p, h) => p.insertAdjacentHTML('beforeend', h);
// Add an item
add(
  // Call $
  $('menu'),
  // Text value: '<div class="panel" id="rules" hidden><h3>Race rules</h3><ul
  '<div class="panel" id="rules" hidden><h3>Race rules</h3><ul id="rl"></ul><button id="lets">Let’s race</button><button id="rback">Back</button></div><div class="panel" id="result" hidden><h3 id="rt"></h3><p id="rm"></p><table id="tb"></table><button id="again">Race again</button><button id="rhome">Home</button></div>',
// End of the add call
);
// Call $
$('go').insertAdjacentHTML(
  // Text value: 'beforebegin'
  'beforebegin',
  // Text value: '<div><button id="day" class="on">☀ Day</button><button...
  '<div><button id="day" class="on">☀ Day</button><button id="nite">☾ Night</button></div>',
// End of the $ call
);
// Add an item
add(
  // Call $
  $('dash'),
  // Text value: '<div><small>COVERED</small><span id="cov"></span><small>TO.
  '<div><small>COVERED</small><span id="cov"></span><small>TO GO</small><span id="togo"></span></div>',
// End of the add call
);
// Add an item
add(document.body, '<div id="cd" hidden></div>');
/**
 * Switches between day and night.
 */
// Create setNight from (n) =>
const setNight = (n) => {
  // Set night setting to n
  night = n;
  // Set $('nite').className to n ? 'on' : ''
  $('nite').className = n ? 'on' : '';
  // Set $('day').className to n ? '' : 'on'
  $('day').className = n ? '' : 'on';
  // Load the chosen map
  pick(city);
// End of setNight
};
// Set $('day').onclick to () => setNight(false)
$('day').onclick = () => setNight(false);
// Set $('nite').onclick to () => setNight(true)
$('nite').onclick = () => setNight(true);
// lighting
const lamp = new THREE.PointLight(0xffefc2, 0, 60);
// Add an item
scene.add(lamp);
// Create tint from road strips.map((r) => r.m.material.color.clone())
const tint = roads.map((r) => r.m.material.color.clone()),
  // Set dayBuild to build
  dayBuild = build;
/**
 * Rebuilds sky and scenery for the selected map.
 */
// Set build to function ()
build = function () {
  // Call dayBuild
  dayBuild();
  // Repeat for every item
  roads.forEach((r, i) =>
    // Copy the value
    r.m.material.color.copy(tint[i]).multiplyScalar(night ? 0.45 : 1),
  // End of the forEach call
  );
  // Loop: const l of 3D scene.children
  for (const l of scene.children) {
    // Check whether l.isHemisphereLight
    if (l.isHemisphereLight) l.intensity = night ? 0.35 : 0.9;
    // Check whether l.isDirectionalLight
    if (l.isDirectionalLight) l.intensity = night ? 0.12 : 0.6;
  // End of the for block
  }
  // Set headlight.intensity to night setting ? 1.6 : 0
  lamp.intensity = night ? 1.6 : 0;
  // Check whether night setting
  if (night) {
    // Set the values
    scene.fog.color.set(0x0b1026);
    // Set 3D scene.background to tex(512, 512, (q, R) =>
    scene.background = tex(512, 512, (q, R) => {
      // Paint a rectangle
      R('#0b1026', 0, 0, 512, 512);
      // Loop: let i = 0; i is below 180; i++
      for (let i = 0; i < 180; i++)
        // Paint a rectangle
        R('#fff', Math.random() * 512, Math.random() * 220, 1.5, 1.5);
      // Set q.fillStyle to '#f5f3d7'
      q.fillStyle = '#f5f3d7';
      // Call q.beginPath
      q.beginPath();
      // Call q.arc
      q.arc(420, 70, 22, 0, 7);
      // Fill the shape
      q.fill();
    // End of scene.background
    });
  // End of the if block
  }
// End of build
};
// finish line
const line = new THREE.Group();
// Add an item
scene.add(line);
// Create chk from tex(256, 32, (q, R) =>
const chk = tex(256, 32, (q, R) => {
    // Loop: let i = 0; i is below 16; i++
    for (let i = 0; i < 16; i++)
      // Loop: let j = 0; j is below 2; j++
      for (let j = 0; j < 2; j++)
        // Paint a rectangle
        R((i + j) % 2 ? '#111' : '#fff', i * 16, j * 16, 16, 16);
  // End of this block
  }),
  // Set cm to new THREE.MeshBasicMaterial({ map: chk })
  cm = new THREE.MeshBasicMaterial({ map: chk });
// Create part from (m, w, h, d, sideways position, y) =>
const part = (m, w, h, d, x, y) => {
  // Create o from new THREE.Mesh(BOX, m)
  const o = new THREE.Mesh(BOX, m);
  // Set the values
  o.scale.set(w, h, d);
  // Set the values
  o.position.set(x, y, 0);
  // Add an item
  line.add(o);
// End of part
};
// Call part
part(cm, 14, 0.04, 2.5, 0, 0.06);
// Call part
part(cm, 15, 1.6, 0.3, 0, 6);
// Loop: const k of [-7.4, 7.4]) part(M(0xd8d8d8), 0.35, 6.8, 0.35, k, 3.4)
for (const k of [-7.4, 7.4]) part(M(0xd8d8d8), 0.35, 6.8, 0.35, k, 3.4);
// Create paint from renderer.render.bind(renderer)
const paint = ren.render.bind(ren);
// Set renderer.render to (sc, c) =>
ren.render = (sc, c) => {
  // Set finish line.visible to game state differs from 'menu' and race length - distance...
  line.visible = state != 'menu' && len - s < 290;
  // Set the values
  line.position.set(cx(len) - cx(s), 0, s - len);
  // Set the values
  lamp.position.set(x, 4, -9);
  // Check whether game state equals 'ride'
  if (state == 'ride')
    // Repeat for every item
    rivals.forEach((r, i) => {
      // Check whether i is below riders() and !r.ft and r.s is at least race length
      if (i < riders() && !r.ft && r.s >= len) r.ft = limit - time;
    // End of the forEach call
    });
  // Call paint
  paint(sc, c);
// End of ren.render
};
// rules and countdown
/**
 * Shows the rules before a race.
 */
// Function showRules: takes no inputs
function showRules() {
  // Create n from riders()
  const n = riders(),
    // Set km to race length / 1000
    km = len / 1000;
  // Set $('rl').innerHTML to [
  $('rl').innerHTML = [
    // Text value: `<b>${game mode equals 'chrono' ? 'Chrono Sprint' : 'Podium.
    `<b>${mode == 'chrono' ? 'Chrono Sprint' : 'Podium Rush'}</b> against ${n} riders, ${night ? 'at night' : 'in daylight'}, ${difficulty().name} level.`,
    // Text value: `Cover ${km} km within ${clock(race length / 26)}${game mode
    `Cover ${km} km within ${clock(timeLimit())}${mode == 'podium' ? ' and finish in the top 3' : ''}.`,
    // Text value: `Health starts at 100%. Each rival hit costs ${Math.round(11
    `Health starts at 100%. Each rival hit costs ${hurt(DAMAGE.rival * BIKES[save.b].drift)}%. At zero you stop, lose 4 seconds and recover.`,
    // Text value: 'Ride through the yellow stick for a bat swings left: 5 swin
    'Ride through the yellow stick for a bat: 5 swings, one hit knocks a rival down. Without it, punch (Z / X button) or kick (X / Y button).',
    // Text value: `Dodge barricades and boulders: a hit costs ${hurt(DAMAGE.barrier)} health. A green potion restores 5%.`,
    `Dodge barricades and boulders: a hit costs ${hurt(DAMAGE.barrier)} health. A green potion restores 5%.`,
    difficulty().noPolice ? 'Kids mode: no police on this ride.' : 'Police chase after 500 m. Keep above 43 km/h so they cannot bust you.',
    // Text value: 'Hitting traffic slows you sharply. Each knockdown earns 50 
    'Hitting traffic slows you sharply. Each knockdown earns 50 points.',
  // End of $('rl').innerHTML
  ]
    // Continue the expression: .map((t) => '<li>' + t + '</li>')
    .map((t) => '<li>' + t + '</li>')
    // Continue the expression: .join('')
    .join('');
  // Switch menu panel
  show('rules');
  // Highlight the control
  $('lets').focus();
// End of showRules
}
// Create rideNow from start
const rideNow = start;
/**
 * Begins a race, or opens the rules first.
 */
// Set start to function ()
start = function () {
  // Check whether !$('rules').hidden
  if (!$('rules').hidden) countdown();
  // Otherwise, when the check above fails
  else showRules();
// End of start
};
// Set $('go').onclick to showRules
$('go').onclick = showRules;
// Set $('lets').onclick to () => countdown()
$('lets').onclick = () => countdown();
// Set $('rback').onclick to () => show('race')
$('rback').onclick = () => show('race');
/**
 * Cancels the start countdown.
 */
// Function stopCount: takes no inputs
function stopCount() {
  // Repeat for every item
  timers.forEach(clearTimeout);
  // Set countdown timers to []
  timers = [];
  // Set $('cd').hidden to true
  $('cd').hidden = true;
// End of stopCount
}
/**
 * Runs READY, SET, GO and starts the race.
 */
// Function countdown: takes no inputs
function countdown() {
  // Cancel the countdown
  stopCount();
  // Call document.activeElement.blur
  document.activeElement.blur();
  // Call rideNow
  rideNow();
  // Set game state to 'count'
  state = 'count';
  // Repeat for every item
  rivals.forEach((r) => (r.ft = 0));
  // Repeat for every item
  ['READY', 'SET', 'GO!'].forEach((w, i) =>
    // Add to the list
    timers.push(
      // Run code after a delay
      setTimeout(
        // Start a group of values: () =>
        () => {
          // Set $('cd').hidden to false
          $('cd').hidden = false;
          // Set $('cd').textContent to w
          $('cd').textContent = w;
          // Play a sound effect
          tone(i < 2 ? 440 : 880, 0.3, 0.2);
          // Check whether i equals 2
          if (i == 2) state = 'ride';
        // End of ()
        },
        // Value or argument: i * 1000 + 100
        i * 1000 + 100,
      // End of the setTimeout call
      ),
    // End of the push call
    ),
  // End of the forEach call
  );
  // Add to the list
  timers.push(setTimeout(() => ($('cd').hidden = true), 2900));
// End of countdown
}
// Create goHome from showHome
const goHome = showHome;
/**
 * Returns to the home screen.
 */
// Set showHome to function ()
showHome = function () {
  // Cancel the countdown
  stopCount();
  // Set game state to 'menu'
  state = 'menu';
  // Call goHome
  goHome();
// End of showHome
};
// results
/**
 * Formats a finishing time with hundredths.
 */
// Create finishTime from (t) => Math.floor(t / 60) + ':' + (t % 60).toFixed(2).padStart(5, '0')
const finishTime = (t) => Math.floor(t / 60) + ':' + (t % 60).toFixed(2).padStart(5, '0');
// Create oldEnd from end
const oldEnd = end;
/**
 * Ends the race and shows the outcome.
 * @param {string} msg Message to show.
 */
// Set end to function (msg)
end = function (msg) {
  // Check whether game state equals 'count'
  if (state == 'count') state = 'ride';
  // Check whether game state differs from 'ride'
  if (state != 'ride') return;
  // Cancel the countdown
  stopCount();
  // Create done from distance travelled is at least race length
  const done = s >= len,
    // Set used to time allowed - time left
    used = limit - time,
    // Set list to [{ n: 'You', t: done ? used : Infinity, player's bike: 1 }]
    list = [{ n: 'You', t: done ? used : Infinity, me: 1 }];
  // Check whether game mode equals 'podium'
  if (mode == 'podium')
    // Value or argument: rival riders
    rivals
      // Continue the expression: .slice(0, riders())
      .slice(0, riders())
      // Repeat for every item
      .forEach((r, i) =>
        // Add to the list
        list.push({
          // Property n: 'Rival ' + (i + 1)
          n: 'Rival ' + (i + 1),
          // Property t: r.ft or used + (race length - r.s) / Math.max(r.v, 20)
          t: r.ft || used + (len - r.s) / Math.max(r.v, 20),
          // Property est: !r.ft
          est: !r.ft,
        // End of the push call
        }),
      // End of the forEach call
      );
  // Call list.sort
  list.sort((a, b) => a.t - b.t);
  // Call oldEnd
  oldEnd(msg);
  // Check whether msg equals 'Race abandoned.'
  if (msg == 'Race abandoned.') return;
  // Set $('rt').textContent to done ? 'Finish' : 'Race over'
  $('rt').textContent = done ? 'Finish' : 'Race over';
  // Set $('rm').textContent to msg
  $('rm').textContent = msg;
  // Set $('tb').innerHTML to the value below
  $('tb').innerHTML =
    // Text value: '<tr><th>Rank</th><th>Rider</th><th>Time</th></tr>' +
    '<tr><th>Rank</th><th>Rider</th><th>Time</th></tr>' +
    // Value or argument: list
    list
      // Continue the expression: .map
      .map(
        // Start a group of values: (p, i) =>
        (p, i) =>
          // Text value: `<tr class="${p.me ? 'me' : ''}"><td>${game mode equals 'pod
          `<tr class="${p.me ? 'me' : ''}"><td>${mode == 'podium' ? i + 1 : '-'}</td><td>${p.n}</td><td>${p.t == Infinity ? 'DNF' : finishTime(p.t) + (p.est ? ' *' : '')}</td></tr>`,
      // End of the map call
      )
      // Continue the expression: .join('') +
      .join('') +
    // Start a group of values: (list.some((p) => p.est)
    (list.some((p) => p.est)
      // Continue the expression: ? '<tr><td colspan="3"><small>* projected: still riding when you...
      ? '<tr><td colspan="3"><small>* projected: still riding when you finished</small></td></tr>'
      // Continue the expression: : '')
      : '');
  // Switch menu panel
  show('result');
  // Highlight the control
  $('again').focus();
// End of end
};
// Set $('again').onclick to showRules
$('again').onclick = showRules;
// Set $('rhome').onclick to showHome
$('rhome').onclick = showHome;
// Create oldDash from dash
const oldDash = dash;
/**
 * Refreshes speed, rank, time, health and distance.
 */
// Set dash to function ()
dash = function () {
  // Call oldDash
  oldDash();
  // Check whether game state differs from 'ride'
  if (state != 'ride') return;
  // Set $('cov').textContent to (Math.min(distance travelled, race length) / 1000).toFixed(2) + ' km'
  $('cov').textContent = (Math.min(s, len) / 1000).toFixed(2) + ' km';
  // Set $('togo').textContent to (Math.max(0, race length - distance travelled) / 1000).toFixed(2)...
  $('togo').textContent = (Math.max(0, len - s) / 1000).toFixed(2) + ' km';
// End of dash
};
