/** @file No-cache service worker and the "install this game" prompt shown on each visit. */
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => {});
// index.html catches the browser's offer early, in case it arrives before this file loads
let installEvent = window.installOffer || null;
const banner = document.createElement('div');
banner.id = 'install';
banner.innerHTML = '<span>Install Apex Velocity on this device?</span><button id="doInstall">Install</button><button id="noInstall">Not now</button>';
if (!matchMedia('(display-mode: standalone), (display-mode: fullscreen) and (pointer: coarse)').matches && !navigator.standalone) document.body.appendChild(banner);
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installEvent = e; });
addEventListener('appinstalled', () => banner.remove());
banner.onclick = (e) => {
  if (e.target.id === 'noInstall') banner.remove();
  if (e.target.id !== 'doInstall') return;
  if (installEvent) { installEvent.prompt(); installEvent = null; banner.remove(); }
  // Browsers without a prompt (such as Safari) need the menu route
  else {
    banner.firstChild.textContent = 'This browser is not offering one-tap install. Try its menu: "Install app" or "Add to Home Screen". It may already be installed.';
    // Remove the button that cannot do anything here
    e.target.remove();
  }
};
