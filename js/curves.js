/**
 * @file Keeps vehicles and buildings lined up with the road on bends.
 */

/**
 * Slope of the road: sideways metres per metre travelled.
 * @param {number} q Distance along the track in metres.
 * @returns {number}
 */
function roadSlope(q) {
  // Real road traces already store their heading
  if (REAL) return sample(q).a;
  // Strength of the two curves on the current map
  const [first, second] = BEND[city];
  // Rate of change of the road centre formula
  return (first / 170) * Math.cos(q / 170) + (second / 71) * Math.cos(q / 71);
}

/**
 * Turns a model to face along the road.
 * @param {THREE.Object3D} model The model to turn.
 * @param {number} q Its distance along the track.
 */
function faceRoad(model, q) {
  // Angle between the road there and the road under the player
  model.rotation.y = -Math.atan(roadSlope(q) - K);
}

// Keep the existing drawing function
const drawScene = ren.render.bind(ren);
// Line everything up just before each frame is drawn
ren.render = (sceneToDraw, camera) => {
  // Turn every rival to follow the road
  rivals.forEach((rival) => faceRoad(rival.m, rival.s));
  // Turn every traffic vehicle
  cars.forEach((car) => faceRoad(car.m, car.s));
  // Turn every roadside object
  props.forEach((prop) => faceRoad(prop.m, prop.s));
  // Turn the police bike
  faceRoad(cop, police.s);
  // Draw the frame
  drawScene(sceneToDraw, camera);
};
