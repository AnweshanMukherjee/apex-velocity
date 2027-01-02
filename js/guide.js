/** @file Rider and bike bars, How to Play and About tables. */
const meter = (label, fraction, text) => `<div class="meter"><span>${label}</span><i><b style="width:${Math.round(Math.max(0.05, Math.min(1, fraction)) * 100)}%"></b></i><em>${text}</em></div>`;
// Items already paid for, such as 'b1' for the second bike
if (!save.own) {
  // Whatever a returning player is already using stays theirs
  save.own = ['r' + save.r, 'b' + save.b, 'e' + save.e];
  keep();
}
// The item waiting for a second press to confirm a purchase
let pending = '';
/** Draws the choices; unlocking one spends points. */
function drawChoices() {
  $('shelf').innerHTML = '';
  for (const [title, list, key] of [['Rider', RIDERS, 'r'], ['Bike', BIKES, 'b'], ['Engine', ENGINES, 'e']]) {
    const row = document.createElement('div');
    row.innerHTML = '<h3>' + title + '</h3>';
    list.forEach((item, i) => {
      const id = key + i, owned = !item.need || save.own.includes(id), button = document.createElement('button');
      button.textContent = owned ? item.name : pending === id ? `Spend ${item.need}? Press again` : `${item.name} 🔒 ${item.need}`;
      button.disabled = !owned && save.cash < item.need;
      button.className = save[key] === i ? 'on' : '';
      button.onclick = () => {
        if (!owned && pending !== id) {
          pending = id;
          shelf();
          return;
        }
        if (!owned) {
          save.cash -= item.need;
          save.own.push(id);
          $('pts').textContent = 'Points ' + save.cash;
        }
        pending = '';
        save[key] = i;
        keep();
        dress();
        shelf();
      };
      row.append(button);
    });
    $('shelf').append(row);
  }
}
shelf = function () {
  drawChoices();
  $('pts').textContent = 'Points ' + save.cash;
  const R = RIDERS[save.r], B = BIKES[save.b], E = ENGINES[save.e];
  $('specs').innerHTML =
    meter('Health', 0.55 / R.damage, `-${hurt(DAMAGE.rival * B.drift)} per rival hit`) +
    meter('Control', B.ctl / 15, `${B.ctl} m/s sideways`) +
    meter('Stability', (1.2 - B.drift) / 0.6, `${Math.round((1 - B.drift) * 100)}% steadier`) +
    meter('Recovery', B.keep / 9, `${Math.round(B.keep * 3.6)} km/h after crash`) +
    meter('Acceleration', E.acc / 30, `${E.acc} m/s²`) +
    meter('Top speed', E.top / 66, `${Math.round(E.top * 3.6)} km/h`) +
    `<small>${R.name} on ${difficulty().name}: rival hit -${hurt(DAMAGE.rival * B.drift)}, obstacle -${hurt(DAMAGE.barrier)}, off road -${hurt(DAMAGE.offRoad)} per second (out of 100)</small>`;
};
const table = (title, head, rows) => `<h3>${title}</h3><table><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr>${rows.map((r) => `<tr>${r.map((d) => `<td>${d}</td>`).join('')}</tr>`).join('')}</table>`;
const points = (n) => (n ? n + ' pts' : 'Free');
/** Health lost by one rider on the Pro level. */
const loss = (rider, base) => Math.max(1, Math.round(base * rider.damage));
function fillGuide() {
  $('help').innerHTML =
    '<div class="sheet">' + table('Game modes', ['Mode', 'To win', 'Points'], [['Chrono Sprint', 'Finish within the time limit', '500'], ['Podium Rush (4 to 10 riders)', 'In time and top 3', '1200 / 900 / 700']]) +
    table('Controls', ['Action', 'Controller', 'Keyboard', 'Phone / tablet'], [['Steer', 'Left stick / D-pad', '← →', 'Tilt or arrows'], ['Accelerate', 'RT or A', '↑', 'Gas'], ['Brake', 'LT or B', '↓', 'Brake'], ['Punch', 'X', 'Z', 'Punch'], ['Kick', 'Y', 'X', 'Kick'], ['Quit (press twice)', 'Start', 'Esc', 'Back']]) +
    table('Play with friends (2 to 4 players, online)', ['Step', 'What to do'], [['1. Open', 'Home, then Play with friends, and type your name'], ['2. Host', 'One player taps Create a room, then Invite friends or reads out the 5-letter code'], ['3. Join', 'Friends open the invite link, or type the code, and tap Join'], ['4. Start', 'Host taps Choose race, picks the settings, then Start for everyone'], ['5. Again', 'After the results, tap Race again to return to the room']]) +
    table('Racing with friends', ['Topic', 'How it works'], [['Riders', 'Friends show name tags; computer riders fill the other places'], ['Same for all', 'Mode, level, terrain, distance, time, weather, traffic, barricades and boulders'], ['Your own', 'Police, helicopter, potions, bats and health'], ['Punch or kick a friend', 'They lose health and get shoved aside'], ['Bat a friend', 'Double kick damage and knocks them down briefly; +50 points'], ['Results', 'One live table for everyone, ordered by real time from GO; DNF means did not finish'], ['Leaving', 'If the host leaves the room, the room closes'], ['Connection', 'Needs internet. If phones cannot link directly, a backup server is used. Share codes only with people you trust']]) +
    table('Levels', ['', 'Kids', 'Amateur', 'Pro', 'Legendary'], [['Rival speed', '80%', '80%', '108%', '122%'], ['Police', 'None', 'Slow', 'Fast', 'Very fast'], ['Obstacles', 'Half', 'Half', 'Normal', 'Almost double'], ['Damage taken', '60%', '60%', '100%', '140%'], ['Rivals punch and kick', 'Never', 'Rarely', 'Often', 'Relentlessly'], ['Helicopter', 'No', 'No', 'No', 'Yes']]) +
    table('Health (starts at 100, Pro level)', ['Rider', 'Rival hit*', 'Obstacle', 'Off road /s', 'Unlock'], RIDERS.map((r) => [r.name, loss(r, DAMAGE.rival), loss(r, DAMAGE.barrier), loss(r, DAMAGE.offRoad), points(r.need)])) +
    '<p>*Before bike stability. At 0 health you stop, lose 4 seconds and return to 100. A potion restores 5.</p>' +
    table('Bikes', ['Bike', 'Control', 'Rival-hit and bend effect', 'Speed after crash', 'Unlock'], BIKES.map((b) => [b.name, b.ctl, Math.round(b.drift * 100) + '%', Math.round(b.keep * 3.6) + ' km/h', points(b.need)])) +
    table('Engines', ['Engine', 'Acceleration', 'Top speed', 'Unlock'], ENGINES.map((e) => [e.name, e.acc + ' m/s²', Math.round(e.top * 3.6) + ' km/h', points(e.need)])) +
    table('What the numbers mean', ['Stat', 'Effect'], [['Control', 'Metres per second you move sideways. Higher dodges sooner.'], ['Stability', 'Lower bend effect means less drifting outwards and less damage from rival hits.'], ['Recovery', 'Speed you keep after hitting traffic.'], ['Acceleration', '18 m/s² adds about 65 km/h each second from a standstill; it fades near top speed.'], ['Top speed', 'The fastest the engine can go on the road.']]) +
    table('On the road', ['Item', 'What happens'], [['Yellow stick', 'Bat for 5 swings; one hit knocks a rival down'], ['Green potion', '+5 health'], ['Barricade / boulder', 'Lose health and most of your speed'], ['Traffic', 'Crash slows you sharply'], ['Police', 'After 500 m; busted if caught below 43 km/h'], ['Searchlight', 'Legendary: change lane or brake to escape'], ['Knockdown', '+50 points']]) +
    '<p>Unlocking a rider, bike or engine spends its points once; it then stays yours.</p></div><button class="home">Home</button>';
  $('about').innerHTML =
    '<div class="sheet">' + table('About the game', ['', ''], [['Game', 'Apex Velocity'], ['What it is', 'Arcade bike racing across city, mountain and coast'], ['Version', VERSION], ['Play on', 'Phone, tablet, desktop (keyboard or controller)'], ['Contact', '<a href="mailto:anweshanmukherjee22@gmail.com">anweshanmukherjee22@gmail.com</a>']]) +
    '</div><button class="home">Home</button>';
  for (const b of document.querySelectorAll('#help .home, #about .home')) b.onclick = () => show('home');
}
fillGuide();
// Long tables scroll at a readable size instead of being shrunk to fit
const plainFit = fitMenu;
fitMenu = function () {
  const reading = !$('help').hidden || !$('about').hidden;
  $('menu').classList.toggle('reading', reading);
  if (reading) [...$('menu').children].forEach((p) => (p.style.zoom = 1));
  else plainFit();
};
