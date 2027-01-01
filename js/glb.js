/**
 * @file Reads the game's own .glb models (see models/source). Each model is a set
 * of named parts; every surface carries a material name that the game fills in.
 */

const modelCache = {};

/** Decode one model into { partName: { at: [x, y, z], prims: [[material, geometry]] } }. */
function readModel(name) {
  if (modelCache[name]) return modelCache[name];
  const bytes = Uint8Array.from(atob(MODEL_DATA[name]), (c) => c.charCodeAt(0));
  const jsonLength = new DataView(bytes.buffer).getUint32(12, true);
  const doc = JSON.parse(new TextDecoder().decode(bytes.subarray(20, 20 + jsonLength)));
  const base = 28 + jsonLength;
  const types = { 5120: Int8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array };

  /** Raw values of one accessor, copied out so that views are correctly aligned. */
  const read = (index, size) => {
    const acc = doc.accessors[index], view = doc.bufferViews[acc.bufferView], Type = types[acc.componentType];
    const start = base + view.byteOffset, raw = new Type(bytes.slice(start, start + view.byteLength).buffer);
    const step = (view.byteStride || size * Type.BYTES_PER_ELEMENT) / Type.BYTES_PER_ELEMENT;
    const out = new Type(acc.count * size);
    for (let i = 0; i < acc.count; i++) for (let k = 0; k < size; k++) out[i * size + k] = raw[i * step + k];
    return out;
  };

  const parts = {};
  for (const index of doc.scenes[0].nodes) {
    const node = doc.nodes[index], child = doc.nodes[node.children[0]], scale = child.scale[0];
    const prims = doc.meshes[child.mesh].primitives.map((p) => {
      const geo = new THREE.BufferGeometry();
      const pos = Float32Array.from(read(p.attributes.POSITION, 3), (v) => v * scale);
      const nor = Float32Array.from(read(p.attributes.NORMAL, 3), (v) => v / 127);
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
      geo.setIndex(new THREE.BufferAttribute(read(p.indices, 1), 1));
      return [doc.materials[p.material].name, geo];
    });
    parts[node.name] = { at: node.translation, prims };
  }
  return (modelCache[name] = parts);
}

/** Surfaces that look the same on every model. Paint and clothing are passed in per model. */
const std = (colour, roughness, metalness, extra) => new THREE.MeshStandardMaterial(Object.assign({ color: lin(colour), roughness, metalness }, extra));
const MODEL_MATS = {
  rubber: std(0x131315, 0.85, 0),
  carbon: std(0x16171b, 0.45, 0.35),
  alloy: std(0x6a6e76, 0.32, 0.9),
  steel: std(0xbfc2c7, 0.24, 1),
  gold: std(0xd4a546, 0.28, 1),
  titanium: std(0x96847a, 0.36, 1),
  engine: std(0x52555b, 0.48, 0.82),
  leather: std(0x1b191a, 0.6, 0.05),
  chrome: MAT.chrome,
  glass: MAT.glass,
  visor: MAT.visor,
  stripe: MAT.galvanised,
  headlight: MAT.headlight,
  tail: MAT.taillight,
  indicator: MAT.indicator,
  screen: new THREE.MeshPhysicalMaterial({ color: lin(0x5a6e7d), roughness: 0.04, metalness: 0.4, clearcoat: 1, transparent: true, opacity: 0.4, depthWrite: false }),
  white: gloss(0xe6e6ea),
  yellow: gloss(0xe0a912),
  cargo: std(0x8d877a, 0.55, 0.3),
};

/** Build one named part of a model as a group, positioned where the model put it. */
function modelPart(model, part, paints = {}) {
  const source = readModel(model)[part], g = new THREE.Group();
  for (const [name, geo] of source.prims) mesh(g, geo, paints[name] || MODEL_MATS[name]);
  g.position.set(...source.at);
  return g;
}
