/**
 * @file Phone support: landscape only, and menus that fit the screen without scrolling.
 */

// Message shown when a touch device is held upright
const rotateScreen = document.createElement('div');
// Name used by the stylesheet
rotateScreen.id = 'rotate';
// Instruction for the player
rotateScreen.textContent = '⟳ Tilt the phone sideways and tap the screen to continue';
// Hidden until the phone is held upright
rotateScreen.hidden = true;
// Add it above everything else
document.body.appendChild(rotateScreen);
// Matches phones and tablets held upright
const upright = matchMedia('(orientation: portrait) and (pointer: coarse)');

/**
 * Shows the message when upright, and pauses the race until the player taps.
 */
function checkRotation() {
  // The message stays until it is tapped in landscape
  if (upright.matches) rotateScreen.hidden = false;
  // Stop the clock and the bike while the message is up
  if (!rotateScreen.hidden && state === 'ride') state = 'pause';
  // Carry on once it has been dismissed
  else if (rotateScreen.hidden && state === 'pause') state = 'ride';
}
// Check a few times a second, which also covers a countdown ending while upright
setInterval(checkRotation, 200);

// A tap tries to turn the screen, then closes the message if the phone is sideways
rotateScreen.addEventListener('click', () => {
  goFullScreen({});
  lockLandscape();
  setTimeout(() => {
    if (!upright.matches) rotateScreen.hidden = true;
  }, 400);
});

/**
 * Locks the screen to landscape where the browser allows it (mainly Android, in full screen).
 */
function lockLandscape() {
  // Some browsers, including iPhone Safari, cannot lock at all
  if (!screen.orientation || !screen.orientation.lock) return;
  // A refusal is fine because the rotate message covers that case
  screen.orientation.lock('landscape').catch(() => {});
}
// Locking is only permitted once full screen has started
document.addEventListener('fullscreenchange', lockLandscape);

/**
 * Shrinks the menu contents until everything is visible at once.
 */
function fitMenu() {
  // The menu container
  const menu = $('menu');
  // Its direct contents
  const parts = [...menu.children];
  // Measure at normal size first
  parts.forEach((part) => (part.style.zoom = 1));
  // How much the contents must shrink, never enlarging
  const scale = Math.min(1, (menu.clientHeight - 16) / menu.scrollHeight || 1);
  // Apply the same scale to every part
  parts.forEach((part) => (part.style.zoom = scale));
}

/**
 * Fits the menu after the browser has finished updating it.
 */
function queueFit() {
  // Wait for the next frame
  requestAnimationFrame(fitMenu);
}
// Refit when a panel or its text changes
new MutationObserver(queueFit).observe($('menu'), {
  subtree: true,
  childList: true,
  attributeFilter: ['hidden', 'class'],
});
// Refit when the screen size or orientation changes
addEventListener('resize', queueFit);
// Fit the first screen
queueFit();
