/**
 * @file Extra instrument details: dial markings and a health bar.
 */

/** Tick marks around the speed dial. */
(() => {
  const ns = 'http://www.w3.org/2000/svg', dial = $('dial'), needle = $('needle');
  for (let i = 0; i <= 24; i++) {
    const a = ((-120 + i * 10) * Math.PI) / 180, long = i % 4 === 0, r0 = long ? 37 : 41;
    const tick = document.createElementNS(ns, 'line');
    for (const [name, value] of [['x1', 60 + Math.sin(a) * r0], ['y1', 60 - Math.cos(a) * r0], ['x2', 60 + Math.sin(a) * 45], ['y2', 60 - Math.cos(a) * 45]]) tick.setAttribute(name, value.toFixed(1));
    tick.setAttribute('stroke', i > 19 ? '#ef4444' : long ? '#e8edf3' : '#6b7483');
    tick.setAttribute('stroke-width', long ? '2' : '1');
    dial.insertBefore(tick, needle);
  }
  $('hp').insertAdjacentHTML('afterend', '<span id="health"><i></i></span>');
})();

/** Keep the health bar in step with the number. */
const dashBeforeHud = dash;
dash = function () {
  dashBeforeHud();
  const bar = $('health').firstChild;
  bar.style.width = Math.max(0, Math.min(100, hp)) + '%';
  bar.className = hp < 30 ? 'low' : hp < 60 ? 'mid' : '';
};
