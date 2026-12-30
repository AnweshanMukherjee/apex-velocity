/**
 * @file "Tap to Start" screen: the player's first action opens full screen and the menu.
 */

// A full-page button, so a tap anywhere starts the game
const startScreen = document.createElement('button');
// Name used by the stylesheet
startScreen.id = 'start';
// Title and instruction shown to the player
startScreen.innerHTML = '<h1>APEX <b>VELOCITY</b></h1><span>Tap to Start</span>';
// Place the screen on top of the game
document.body.appendChild(startScreen);

/**
 * Removes the start screen, turns on sound and asks for full screen.
 * @param {Object} event The tap, click or key press. Empty for a controller.
 */
function leaveStartScreen(event) {
  // Ask for full screen while the browser still counts this as a player action
  goFullScreen(event);
  // Switch on sound so the menu music can play
  audio();
  // Reveal the menu
  startScreen.remove();
}

// Tap or click anywhere on the screen
startScreen.addEventListener('click', leaveStartScreen);

// Any key starts the game without also triggering a menu button
addEventListener(
  'keydown',
  (event) => {
    // Ignore keys once the start screen has gone
    if (!startScreen.isConnected) return;
    // Stop the key from doing anything else
    event.preventDefault();
    // Stop the other key listeners from reacting
    event.stopImmediatePropagation();
    // Open the menu
    leaveStartScreen(event);
  },
  // Run before the other listeners
  true,
);

// Keep the normal controller menu navigation
const menuControls = padMenu;
// While the start screen is up, A or Start on a controller only closes it
padMenu = function (hit) {
  // Normal navigation once the start screen has gone
  if (!startScreen.isConnected) return menuControls(hit);
  // Button 0 is A and button 9 is Start
  if (hit(0) || hit(9)) leaveStartScreen({});
};
