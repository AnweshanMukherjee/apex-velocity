/**
 * @file In-race bike dashboard.
 */

// Speed unit: false means km/h, true means mph
let mph = false;
/**
 * Formats seconds as m:ss.
 */
// Arrow function that takes a number of seconds
const clock = (t) =>
  // Join whole minutes and two-digit seconds with a colon
  Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
/**
 * Refreshes speed, rank, time, health and distance.
 */
// Called every frame to redraw the dashboard
function dash() {
  // Do nothing unless a race is running
  if (state != 'ride') return;
  // Convert speed from metres per second to km/h
  const k = v * 3.6,
    // Helper that writes text into the element with a given id
    put = (i, t) => ($(i).textContent = t);
  // Find the speedometer needle
  $('needle').setAttribute(
    // Change its rotation
    'transform',
    // Map 0 to 260 km/h onto -120 to +120 degrees
    'rotate(' + ((Math.min(k, 260) / 260) * 240 - 120) + ' 60 60)',
  // End of the needle update
  );
  // Show the speed in the chosen unit
  put('spd', Math.round(mph ? k * 0.621 : k));
  // Show the unit label
  put('unit', mph ? 'mph' : 'km/h');
  // Position is one plus the number of rivals ahead, out of all racers
  put('rank', 1 + rivals.filter((r) => r.s > s).length + '/' + (riders() + 1));
  // Time already used
  put('used', clock(limit - time));
  // Time remaining, never below zero
  put('left', clock(Math.max(0, time)));
  // Turn the time red in the last 15 seconds
  $('left').className = time < 15 ? 'warn' : '';
  // Health percentage, never below zero
  put('hp', Math.max(0, hp) + '%');
  // Turn health red below 30
  $('hp').className = hp < 30 ? 'warn' : '';
  // Bat swings left, or a dash if you have no bat
  put('bat', bat || '-');
  // Fill the progress bar by the share of distance covered
  $('prog').style.width = Math.min(100, (s / len) * 100) + '%';
// End of the dashboard update
}
// Tapping the dial switches between km/h and mph
$('dial').onclick = () => (mph = !mph);
