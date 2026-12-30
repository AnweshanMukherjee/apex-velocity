/**
 * @file Race distance choice and the time limit that goes with it.
 */


/**
 * Time allowed to finish: an average of 33 m/s plus 5 seconds to get up to speed.
 * @returns {number} Seconds.
 */
function timeLimit() {
  // The same limit for every engine, so upgrades make winning easier
  return (raceKm * 1000) / 33 + 5;
}

/**
 * Quickest possible run with the chosen engine, with no crashes.
 * @returns {number} Seconds.
 */
function bestTime() {
  // The engine currently selected on the avatar page
  const engine = ENGINES[save.e];
  // Cruising time at top speed plus time lost while accelerating
  return (raceKm * 1000) / engine.top + engine.top / engine.acc;
}

// Add the distance list and the time note above the Start button
$('go').insertAdjacentHTML(
  'beforebegin',
  '<label>Distance <select id="dist"></select></label><p id="limit"></p>',
);

/**
 * Shows the time limit for the chosen distance.
 */
function showLimit() {
  // Both figures in minutes and seconds
  $('limit').textContent =
    'Finish within ' + clock(timeLimit()) + ' (best possible about ' + clock(bestTime()) + ')';
}

// Offer five distances
for (const km of [2, 3, 5, 8, 10]) {
  // The 3 km option starts selected
  $('dist').add(new Option(km + ' km', km, km === 3, km === 3));
}

// Apply a new distance straight away
$('dist').onchange = (event) => {
  // Remember the chosen number of kilometres
  raceKm = +event.target.value;
  // Reset the track to the new length
  pick(city);
  // Update the time note
  showLimit();
};

// Refresh the note after any button press, in case the panel or engine changed
addEventListener('click', showLimit);
// Fill in the note for the first time
showLimit();
