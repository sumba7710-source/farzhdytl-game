// LIFE IN KAMPUNG | DEVELOPER: FACHRI HIDAYATULLAH
import * as T from 'three';
export const scene = new T.Scene(), solids = [], chunks = new Map(), tex = {};
const mats = {};
export const mat = c => mats[c] ||= new T.MeshLambertMaterial(typeof c === 'string' ? { map: tex[c] } : { color: c });
const BOX = new T.BoxGeometry(1, 1, 1), CYL = new T.CylinderGeometry(.5, .5, 1, 7),
  BALL = new T.IcosahedronGeometry(.5, 1), CONE = new T.ConeGeometry(.5, 1, 4);
export function part(p, g, c, sx, sy, sz, x = 0, y = 0, z = 0) {
  const m = new T.Mesh({ box: BOX, cyl: CYL, ball: BALL, cone: CONE }[g], mat(c));
  m.scale.set(sx, sy, sz); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; p.add(m); return m;
}
// objek statis dikelompokkan per chunk 40 m
function prop(x, z, r) {
  const k = Math.floor(x / 40) + ',' + Math.floor(z / 40);
  if (!chunks.has(k)) { const c = new T.Group(); c.userData = { x: Math.floor(x / 40) * 40 + 20, z: Math.floor(z / 40) * 40 + 20 }; chunks.set(k, c); scene.add(c); }
  const g = new T.Group(); g.position.set(x, 0, z); chunks.get(k).add(g);
  if (r) solids.push({ x, z, r });
  return g;
}
function house(x, z, wall, roof) {
  const g = prop(x, z, 3.4);
  part(g, 'box', 'wood_planks', 5.4, .4, 4.6, 0, .2);
  part(g, 'box', wall, 5, 2.6, 4, 0, 1.7);
  part(g, 'cone', roof, 8, 2, 7, 0, 4).rotation.y = Math.PI / 4;
  part(g, 'box', 0x5a3418, 1, 1.8, .1, 0, 1.3, 2.02);
  for (const s of [-1.6, 1.6]) part(g, 'box', 0x9fd0e0, .9, .8, .1, s, 1.9, 2.02);
}
function palm(x, z) {
  const g = prop(x, z, .4), h = 5 + Math.random() * 2;
  part(g, 'cyl', 'bark', .45, h, .45, 0, h / 2);
  for (let i = 0; i < 7; i++) {
    const a = i * .9, l = part(g, 'box', i % 2 ? 0x2f7d32 : 0x45943a, 3, .08, .7, Math.cos(a) * 1.3, h - .2, Math.sin(a) * 1.3);
    l.rotation.set(0, -a, -.35, 'YXZ');
  }
  part(g, 'ball', 0x7a5a20, .7, .7, .7, 0, h - .3);
}
function tree(x, z) {
  const g = prop(x, z, .5);
  part(g, 'cyl', 'bark', .5, 2, .5, 0, 1);
  part(g, 'ball', Math.random() < .5 ? 0x2e6b30 : 0x3f7f35, 3, 3.2, 3, 0, 3);
}
export let water;
export function build() {
  // tanah dengan variasi warna rumput
  const geo = new T.PlaneGeometry(400, 400, 100, 100), col = [], c = new T.Color();
  for (let i = 0; i < geo.attributes.position.count; i++) { c.setHSL(.27 + Math.random() * .03, .45, .29 + Math.random() * .06); col.push(c.r, c.g, c.b); }
  geo.setAttribute('color', new T.Float32BufferAttribute(col, 3));
  const ground = new T.Mesh(geo, new T.MeshLambertMaterial({ vertexColors: true }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const flat = (col, w, d, x, z, y = .02) => part(scene, 'box', col, w, .04, d, x, y, z);
  flat(0x9a7448, 140, 4, 0, 0); flat(0x9a7448, 3, 80, -12, 0, .03);      // jalan
  flat(0xb89463, 22, 18, -28, 18);                                        // lapangan
  water = new T.Mesh(new T.PlaneGeometry(9, 400, 6, 160), new T.MeshPhongMaterial({ color: 0x3a9bbf, transparent: true, opacity: .85, shininess: 90 }));
  water.rotation.x = -Math.PI / 2; water.position.set(25, .12, 0); scene.add(water);
  part(scene, 'box', 'wood_planks', 12, .3, 4.2, 25, .1, 0);              // jembatan
  for (const z of [-2, 2]) part(scene, 'box', 0x6b4523, 12, .15, .15, 25, 1.1, z);
  // sawah
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
    const x = 40 + i * 11, z = 10 + j * 11;
    flat(0x6f8f3a, 10, 10, x, z);
    for (let a = -4; a <= 4; a += 1.3) for (let b = -4; b <= 4; b += 1.3) part(prop(x + a, z + b), 'cone', 0x8fce3c, .5, .7, .5, 0, .35).castShadow = false;
  }
  [[-22, -9], [-32, -9], [-42, -9], [-2, -10], [8, -10], [-2, 12], [8, 13]].forEach(([x, z], i) => house(x, z, [0xf2e6c9, 0xcfe0c3, 0xe8c9a0][i % 3], i % 2 ? 'roof_tiles' : 'thatched_roof'));
  // warung
  const w = prop(-4, 5.5, 2);
  part(w, 'box', 'wood_planks', 3.4, 1, 1.6, 0, .5);
  for (const s of [-1.6, 1.6]) part(w, 'cyl', 'bark', .15, 2.6, .15, s, 1.3);
  part(w, 'box', 0xb8442f, 4, .2, 2.6, 0, 2.7);
  // kandang, kebun pisang, hutan, kelapa
  for (let i = -10; i <= 10; i += 2) for (const [x, z] of [[-45 + i, 26], [-45 + i, 46], [-55, 36 + i]]) part(prop(x, z, .3), 'box', 0x7a5230, .25, 1.1, .25, 0, .55);
  for (let i = 0; i < 30; i++) palm(-5 + (i % 10) * 4.6 - 8, -24 - Math.floor(i / 10) * 7 + Math.random() * 3);
  for (let i = 0; i < 160; i++) tree(-75 + Math.random() * 145, -50 - Math.random() * 35);
  for (const x of [-48, -17, 3, 15, 35, 50, 66]) palm(x, -5);
  // perbukitan & gunung
  for (let i = 0; i < 22; i++) {
    const a = i / 22 * 6.283, h = 25 + Math.random() * 40;
    part(scene, 'cone', i % 2 ? 0x4a6b52 : 0x5d7f6a, 90, h, 90, Math.cos(a) * 180, h / 2 - 2, Math.sin(a) * 180).castShadow = false;
  }
}
// manusia sederhana dengan sendi kaki & tangan
export function human(shirt, pants) {
  const g = new T.Group(), limb = (x, y, c, len) => { const p = new T.Group(); p.position.set(x, y, 0); part(p, 'box', c, .22, len, .22, 0, -len / 2); g.add(p); return p; };
  part(g, 'box', shirt, .65, .75, .35, 0, 1.2); part(g, 'ball', 0xc68a5e, .48, .52, .48, 0, 1.82); part(g, 'ball', 0x1d130c, .52, .3, .52, 0, 2.04);
  g.userData.limbs = [limb(-.18, .85, pants, .85), limb(.18, .85, pants, .85), limb(-.45, 1.5, shirt, .7), limb(.45, 1.5, shirt, .7)];
  scene.add(g); return g;
}
export function animal(color, s, horns) {
  const g = new T.Group(), legs = [];
  part(g, 'box', color, .6, .6, 1.1, 0, .75); part(g, 'box', color, .4, .4, .45, 0, 1.15, .7);
  for (const x of [-.2, .2]) { if (horns) part(g, 'cone', 0xe9dfc0, .1, .3, .1, x, 1.5, .7); for (const z of [-.4, .4]) legs.push(part(g, 'box', color, .13, .5, .13, x, .25, z)); }
  g.scale.setScalar(s); g.userData.limbs = legs; scene.add(g); return g;
}
