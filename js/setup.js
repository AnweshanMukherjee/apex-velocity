/** @file A clearer race setup screen and themed drop-downs. */
const race = $('race'), make = (tag, cls, html = '') => Object.assign(document.createElement(tag), { className: cls, innerHTML: html });
const card = (title) => make('section', 'card', `<h4>${title}</h4>`);
/** One labelled line of choices, reusing an existing container when given. */
function row(label, items, box = make('div', '')) {
  box.className = 'row';
  [...box.childNodes].filter((n) => n.nodeType === 3).forEach((n) => n.remove());
  const opts = make('div', 'opts');
  opts.append(...items);
  box.replaceChildren(make('b', '', label), opts);
  return box;
}
const option = (id, text, click) => {
  const b = Object.assign(make('button', '', text), { id, onclick: click });
  return b;
};
/** Replaces the phone's own drop-down with a themed list. */
function dropdown(select) {
  const wrap = make('div', 'drop'), list = make('div', 'list');
  const face = option('', '', () => (list.hidden = !list.hidden));
  const label = () => (face.textContent = select.options[select.selectedIndex].text + ' ▾');
  list.hidden = true;
  for (const o of select.options)
    list.append(option('', o.text, () => {
      select.value = o.value;
      select.onchange({ target: select });
      list.hidden = true;
      label();
    }));
  label();
  select.style.display = 'none';
  wrap.append(face, list, select);
  return wrap;
}
const pickTime = (name) => {
  sky = name;
  setNight(name === 'night');
  for (const [key, id] of [['dawn', 'dawn'], ['day', 'day'], ['sunset', 'dusk'], ['night', 'nite']]) $(id).className = key === name ? 'on' : '';
};
const pickWeather = (name) => {
  fogOn = name === 'fog';
  setRain(name === 'rain');
  for (const [key, id] of [['dry', 'dry'], ['rain', 'wet'], ['fog', 'fog']]) $(id).className = key === name ? 'on' : '';
};
const dawn = option('dawn', 'Dawn', () => pickTime('dawn')), dusk = option('dusk', 'Sunset', () => pickTime('sunset')), fog = option('fog', 'Fog', () => pickWeather('fog'));
$('day').onclick = () => pickTime('day');
$('nite').onclick = () => pickTime('night');
$('dry').onclick = () => pickWeather('dry');
$('wet').onclick = () => pickWeather('rain');
$('m1').textContent = 'Chrono Sprint';
$('m2').textContent = 'Podium Rush';
const parts = { day: $('day'), nite: $('nite'), dry: $('dry'), wet: $('wet'), m1: $('m1'), m2: $('m2'), go: $('go'), limit: $('limit'), terrains: $('terrains'), levels: $('levels'), steer: $('steer'), field: $('field'), count: $('count'), dist: $('dist') };
const home = race.querySelector('[data-go="home"]');
const one = card('1 · Race'), two = card('2 · Track'), three = card('3 · Conditions');
one.append(row('Mode', [parts.m1, parts.m2]), row('Racers', [dropdown(parts.count)], parts.field), row('Level', [...parts.levels.querySelectorAll('button')], parts.levels));
two.append(row('Terrain', [parts.terrains]), row('Distance', [dropdown(parts.dist)]));
if (parts.steer) two.append(row('Steering', [...parts.steer.querySelectorAll('button')], parts.steer));
three.append(row('Time', [dawn, parts.day, dusk, parts.nite]), row('Weather', [parts.dry, parts.wet, fog]));
const grid = make('div', 'cards'), actions = make('div', 'actions');
grid.append(one, two, three);
actions.append(home, parts.go);
// The old wrappers and headings are no longer needed; hidden holders stay for other code
const spare = make('div', 'spare');
spare.append($('cities'), $('routes'));
race.replaceChildren(grid, parts.limit, actions, spare);
pickTime('day');
pickWeather('dry');
