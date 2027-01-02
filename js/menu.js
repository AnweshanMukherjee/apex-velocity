/**
 * @file Home menu, game modes, avatar customisation and controller navigation.
 */

/**
 * Shows one menu panel.
 * @param {string} id Panel id.
 */
// Create show from (id) =>
const show = (id) => {
  // Repeat for every item
  document.querySelectorAll('.panel').forEach((p) => (p.hidden = p.id != id));
  // Set avatar page flag to id equals 'garage'
  garage = id == 'garage';
  // Call $
  $('menu').classList.toggle('side', garage);
// End of show
};
/**
 * Returns to the home screen.
 */
// Function showHome: takes no inputs
function showHome() {
  // Remove the item
  document.body.classList.remove('race');
  // Set $('menu').style.display to 'flex'
  $('menu').style.display = 'flex';
  // Set $('pts').textContent to 'Points ' + saved progress.cash
  $('pts').textContent = 'Points ' + save.cash;
  // Switch menu panel
  show('home');
  // Load the chosen map
  pick(city);
// End of showHome
}
/**
 * Scores a completed race and awards points.
 */
// Function finish: takes no inputs
function finish() {
  // Check whether game state differs from 'ride'
  if (state != 'ride') return;
  // Create pos from 1 + rival riders.filter((r) => r.s is above distance travelled).length
  const pos = 1 + rivals.filter((r) => r.s > s).length,
    // Set ok to game mode equals 'chrono' or pos is at most 3
    ok = mode == 'chrono' || pos <= 3,
    // Set win to !ok ? 0 : game mode equals 'chrono' ? 500 : [1200, 900, 700][pos - 1]
    // In a room race the shared results table awards the points (net.js)
    win = !ok || window.apexRoomRace ? 0 : mode == 'chrono' ? 500 : [1200, 900, 700][pos - 1];
  // Increase saved progress.cash by win
  save.cash += win;
  // End the race
  end(
    // Start a group of values: (ok ? 'Race won. ' : 'Outside the top 3. ') +
    (ok ? 'Race won. ' : 'Outside the top 3. ') +
      // Text value: 'Position ' +
      'Position ' +
      // Value or argument: pos +
      pos +
      // Text value: ' of ' +
      ' of ' +
      // Start a group of values: (riders() + 1) +
      (riders() + 1) +
      // Text value: ', time left ' +
      ', time ' +
      // Call clock
      clock(limit - time) +
      // Text value: '. +' +
      '. +' +
      // Value or argument: win +
      win +
      // Text value: ' points.'
      ' points.',
  // End of the end call
  );
// End of finish
}
// Create armed from 0
let armed = 0;
/**
 * Leaves a race after a second press.
 */
// Function quit: takes no inputs
function quit() {
  // Check whether Date.now() - armed is below 3000
  if (Date.now() - armed < 3000) {
    // Set armed to 0
    armed = 0;
    // Set $('quit').textContent to '‹ Back'
    $('quit').textContent = '‹ Back';
    // End the race
    end('Race abandoned.');
  // Otherwise, when the check above fails
  } else {
    // Set armed to Date.now()
    armed = Date.now();
    // Set $('quit').textContent to 'Press again to quit'
    $('quit').textContent = 'Press again to quit';
    // Run code after a delay
    setTimeout(() => ($('quit').textContent = '‹ Back'), 3000);
  // End of this block
  }
// End of quit
}
// Set $('quit').onclick to (e) =>
$('quit').onclick = (e) => {
  // Call e.target.blur
  e.target.blur();
  // Leave the race
  quit();
// End of $('quit').onclick
};
/**
 * Applies the chosen rider and bike to the player model.
 */
// Function dress: takes no inputs
function dress() {
  // Create old from player's bike
  const old = me,
    // Set R to RIDERS[saved progress.r]
    R = RIDERS[save.r],
    // Set B to BIKES[saved progress.b]
    B = BIKES[save.b];
  // Set player's bike to bike(B.color, { ...R, kind: save.b })
  me = bike(B.color, { ...R, kind: save.b });
  // Add an item
  me.add(arm, leg, club);
  // Set punching arm.material to M(R.jacket)
  arm.material = M(R.jacket);
  // Set kicking leg.material to M(R.jeans)
  leg.material = M(R.jeans);
  // Check whether saved progress.b is above 0
  // Remove the item
  scene.remove(old);
  // Add an item
  scene.add(me);
// End of dress
}
/**
 * Draws the rider, bike and engine choices.
 */
// Function shelf: takes no inputs
function shelf() {
  // Set $('shelf').innerHTML to ''
  $('shelf').innerHTML = '';
  // Loop: const [title, list, key] of [
  for (const [title, list, key] of [
    // Start a group of values: ['Rider', RIDERS, 'r']
    ['Rider', RIDERS, 'r'],
    // Start a group of values: ['Bike', BIKES, 'b']
    ['Bike', BIKES, 'b'],
    // Start a group of values: ['Engine', ENGINES, 'e']
    ['Engine', ENGINES, 'e'],
  // Value or argument: ])
  ]) {
    // Create row from document.createElement('div')
    const row = document.createElement('div');
    // Set row.innerHTML to '<h3>' + title + '</h3>'
    row.innerHTML = '<h3>' + title + '</h3>';
    // Repeat for every item
    list.forEach((it, i) => {
      // Create b from document.createElement('button')
      const b = document.createElement('button'),
        // Set open to saved progress.cash is at least it.need
        open = save.cash >= it.need;
      // Set b.textContent to it.name + (open ? '' : ' 🔒 ' + it.need)
      b.textContent = it.name + (open ? '' : ' 🔒 ' + it.need);
      // Set b.disabled to !open
      b.disabled = !open;
      // Set b.className to saved progress[key] equals i ? 'on' : ''
      b.className = save[key] == i ? 'on' : '';
      // Set b.title to it.info or ''
      b.title = it.info || '';
      // Set b.onclick to () =>
      b.onclick = () => {
        // Set saved progress[key] to i
        save[key] = i;
        // Save progress
        keep();
        // Apply the chosen rider and bike
        dress();
        // Redraw the avatar choices
        shelf();
      // End of b.onclick
      };
      // Attach an element to the page
      row.append(b);
    // End of the forEach call
    });
    // Attach an element to the page
    $('shelf').append(row);
  // End of this block
  }
  // Create E from ENGINES[saved progress.e]
  const E = ENGINES[save.e];
  // Set $('specs').textContent to the value below
  $('specs').textContent =
    // Value or argument: BIKES[saved progress.b].info +
    BIKES[save.b].info +
    // Text value: '. Top speed ' +
    '. Top speed ' +
    // Call Math.round
    Math.round(E.top * 3.6) +
    // Text value: ' km/h, acceleration ' +
    ' km/h, acceleration ' +
    // Value or argument: E.acc +
    E.acc +
    // Text value: '.'
    '.';
// End of shelf
}
// Repeat for every item
document.querySelectorAll('[data-go]').forEach(
  // Start a group of values: (b) =>
  (b) =>
    // Set (b.onclick to () =>
    (b.onclick = () => {
      // Switch menu panel
      show(b.dataset.go);
      // Check whether b.dataset.go equals 'garage'
      if (b.dataset.go == 'garage') shelf();
    // End of (b.onclick
    }),
// End of the querySelectorAll call
);
/**
 * Selects Chrono Sprint or Podium Rush.
 */
// Function setMode: takes m
function setMode(m) {
  // Set game mode to m
  mode = m;
  // Set $('m1').className to m equals 'chrono' ? 'on' : ''
  $('m1').className = m == 'chrono' ? 'on' : '';
  // Set $('m2').className to m equals 'podium' ? 'on' : ''
  $('m2').className = m == 'podium' ? 'on' : '';
  // Set $('field').hidden to m differs from 'podium'
  $('field').hidden = m != 'podium';
// End of setMode
}
// Set $('m1').onclick to () => setMode('chrono')
$('m1').onclick = () => setMode('chrono');
// Set $('m2').onclick to () => setMode('podium')
$('m2').onclick = () => setMode('podium');
// Loop: let n = 4; n is at most 10; n++
for (let n = 4; n <= 10; n++)
  // Add an item
  $('count').add(new Option(n + ' riders', n, n == 6, n == 6));
// Set $('count').onchange to (e) => (number of racers = +e.target.value)
$('count').onchange = (e) => (field = +e.target.value);
/**
 * Updates the music button labels.
 */
// Function musicUI: takes no inputs
function musicUI() {
  // Set $('track').textContent to 'Music: ' + SONGS[saved progress.track].name
  $('track').textContent = 'Music: ' + SONGS[save.track].name;
  // Set $('mute').textContent to saved progress.mute ? 'Unmute' : 'Mute'
  $('mute').textContent = save.mute ? 'Unmute' : 'Mute';
// End of musicUI
}
// Set $('track').onclick to () =>
$('track').onclick = () => {
  // Set saved progress.track to (saved progress.track + 1) % 3
  save.track = (save.track + 1) % 3;
  // Set music beat counter to 0
  step = 0;
  // Save progress
  keep();
  // Update the music buttons
  musicUI();
// End of $('track').onclick
};
// Set $('mute').onclick to () =>
$('mute').onclick = () => {
  // Set saved progress.mute to !saved progress.mute
  save.mute = !save.mute;
  // Save progress
  keep();
  // Update the music buttons
  musicUI();
// End of $('mute').onclick
};
// Listen for a user action
addEventListener('pointerdown', audio);
// Listen for a user action
addEventListener('keydown', audio);
// Create cur from 0
let cur = 0;
/**
 * Moves through menus with a controller.
 */
// Function padMenu: takes hit
function padMenu(hit) {
  // Create all from [...document.querySelectorAll('#menu button,#menu select')].filter
  const all = [...document.querySelectorAll('#menu button,#menu select')].filter(
      // Start a group of values: (e) => e.offsetParent and !e.disabled
      (e) => e.offsetParent && !e.disabled,
    // End of this block
    ),
    // Set d to hit(13) or hit(15) ? 1 : hit(12) or hit(14) ? -1 : 0
    d = hit(13) || hit(15) ? 1 : hit(12) || hit(14) ? -1 : 0;
  // Check whether d
  if (d) {
    // Set cur to (cur + d + all.length) % all.length
    cur = (cur + d + all.length) % all.length;
    // Highlight the control
    all[cur].focus();
  // End of the if block
  }
  // Check whether hit(0)
  if (hit(0)) {
    // Create e from all[cur % all.length]
    const e = all[cur % all.length];
    // Check whether e.tagName equals 'SELECT'
    if (e.tagName == 'SELECT') {
      // Set e.selectedIndex to (e.selectedIndex + 1) % e.length
      e.selectedIndex = (e.selectedIndex + 1) % e.length;
      // Call e.onchange
      e.onchange({ target: e });
    // Otherwise, when the check above fails
    } else e.click();
  // End of the if block
  }
  // Check whether hit(1)
  if (hit(1)) showHome();
  // Check whether hit(9)
  if (hit(9)) start();
// End of padMenu
}
// Set saved progress to Object.assign({ r: 0, b: 0, e: 0, track: 0, mute: false }, saved...
save = Object.assign({ r: 0, b: 0, e: 0, track: 0, mute: false }, save);
// Set $('ver').textContent to VERSION
$('ver').textContent = VERSION;
// Apply the chosen rider and bike
dress();
// Choose the game mode
setMode('chrono');
// Update the music buttons
musicUI();
// Go to the home screen
showHome();
// Schedule the next frame
requestAnimationFrame(loop);
