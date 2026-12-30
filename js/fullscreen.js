/**
 * @file Switches to full screen on the player's first action, and again if they leave it.
 */

/**
 * Requests full screen. Browsers only allow this during a tap, click or key press.
 * @param {Event} event The action that triggered the request.
 */
function goFullScreen(event) {
  // Escape is used to leave full screen, so never re-enter on that key
  if (event.key === 'Escape') return;
  // Stop if the page is already full screen
  if (document.fullscreenElement || document.webkitFullscreenElement) return;
  // The whole page is the element to enlarge
  const page = document.documentElement;
  // Pick the standard method, or the older WebKit one
  const request = page.requestFullscreen || page.webkitRequestFullscreen;
  // Some devices, such as iPhones, offer neither method
  if (!request) return;
  // A refusal must not break the game
  try {
    // Ask the browser for full screen and ignore a rejected request
    Promise.resolve(request.call(page)).catch(() => {});
    // Catch browsers that throw an error straight away
  } catch (error) {}
}

// Mouse clicks and screen taps
addEventListener('pointerup', goFullScreen);
// Keyboard presses
addEventListener('keydown', goFullScreen);
