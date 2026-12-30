/**
 * @file Phone steering: the player chooses tilt or arrow buttons before a race.
 */

// Tilt in degrees that is ignored, so a slightly uneven grip goes straight
const TILT_DEAD_ZONE = 3;
// Tilt in degrees that gives full steering
const TILT_FULL = 22;
// Current steering from the sensor, -1 (left) to 1 (right)
let tiltSteer = 0;
// Becomes true once the sensor has sent a real reading
let tiltSeen = false;

/**
 * Converts a sensor reading into steering, for any way round the screen is held.
 * @param {DeviceOrientationEvent} event The phone's orientation.
 */
function readTilt(event) {
  // Desktop browsers may send an empty reading
  if (event.beta === null || event.gamma === null) return;
  // Angles in radians
  const beta = (event.beta * Math.PI) / 180;
  const gamma = (event.gamma * Math.PI) / 180;
  // Which way is up, measured along the phone's short side and long side
  const upX = -Math.cos(beta) * Math.sin(gamma);
  const upY = Math.sin(beta);
  // How far the screen is turned from the phone's natural position
  const turned = screen.orientation ? screen.orientation.angle : window.orientation || 0;
  const angle = (turned + 360) % 360;
  // How high the right-hand edge of the screen is, from -1 to 1
  const rightUp = { 0: upX, 90: -upY, 180: -upX, 270: upY }[angle] || 0;
  // Lowering the right-hand edge steers right
  const lean = (-Math.asin(rightUp) * 180) / Math.PI;
  // Steering strength beyond the dead zone
  const amount = (Math.abs(lean) - TILT_DEAD_ZONE) / (TILT_FULL - TILT_DEAD_ZONE);
  // Keep between 0 and 1, then restore the direction
  tiltSteer = Math.sign(lean) * Math.min(1, Math.max(0, amount));
  // The sensor works
  if (!tiltSeen) {
    tiltSeen = true;
    showSteering();
  }
}

/**
 * Starts listening to the sensor. iPhones ask the player for permission first.
 */
function enableTilt() {
  // Some browsers have no orientation sensor support
  if (!window.DeviceOrientationEvent) return;
  // Only iPhones and iPads have this permission method
  const ask = DeviceOrientationEvent.requestPermission;
  // Ask where needed, otherwise treat as already allowed
  Promise.resolve(ask ? ask() : 'granted')
    .then((answer) => {
      // Adding the same listener twice has no effect
      if (answer === 'granted') addEventListener('deviceorientation', readTilt);
    })
    // A refusal leaves the arrow buttons in place
    .catch(() => {});
}
// Permission may only be requested from a tap, so hook every click
addEventListener('click', enableTilt, true);

// Add the steering choice above the Start button
$('go').insertAdjacentHTML(
  'beforebegin',
  '<div id="steer">Steering <button id="useTilt">Tilt</button>' +
    '<button id="useButtons">Buttons</button></div>',
);

/**
 * Highlights the chosen steering and shows or hides the arrow buttons.
 */
function showSteering() {
  // Tilt is the default on a first visit
  const wantsTilt = save.steer !== 'buttons';
  // Highlight the choice
  $('useTilt').className = wantsTilt ? 'on' : '';
  $('useButtons').className = wantsTilt ? '' : 'on';
  // Arrows are hidden only when tilt is chosen and working
  document.body.classList.toggle('tilt', wantsTilt && tiltSeen);
  // The choice is offered only when a tilt signal has arrived
  $('steer').hidden = !tiltSeen;
  // How to Play describes only the controls this device can use
  $('touchHelp').textContent =
    (tiltSeen ? 'tilt the phone or use the arrow buttons to steer' : 'use the arrow buttons to steer') +
    ', with punch and kick on the left and brake and gas on the right.';
}

/**
 * Remembers the steering choice.
 * @param {string} choice 'tilt' or 'buttons'.
 */
function chooseSteering(choice) {
  save.steer = choice;
  keep();
  showSteering();
}
$('useTilt').onclick = () => chooseSteering('tilt');
$('useButtons').onclick = () => chooseSteering('buttons');
// Set the starting state, before any sensor reading
showSteering();

// Keep the existing controller reader
const readController = gamepad;
// Add tilt steering when it is chosen and no controller stick is in use
gamepad = function () {
  // Controller input first
  const input = readController();
  // The stick wins over tilt
  if (!input.st && save.steer !== 'buttons') input.st = tiltSteer;
  // Used by the race loop
  return input;
};
