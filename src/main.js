/*
 * GAME: LIFE IN KAMPUNG
 * DEVELOPER: FACHRI HIDAYATULLAH
 * TECHNOLOGY: THREE.JS
 * PLATFORM: WEB
 */
import * as T from 'three';
import { scene, solids, chunks, tex, build, water, human, animal } from './world.js';
const $ = id => document.getElementById(id), rnd = (a, b) => a + Math.random() * (b - a);
const KEY = 'life-in-kampung';
const S = { money: 20000, energy: 100, time: 420, day: 1, x: -10, z: 3, padi: 0, nasi: 1, cangkul: false, job: false, shadow: true };
try { Object.assign(S, JSON.parse(localStorage.getItem(KEY))); } catch {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };

const renderer = new T.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5)); renderer.shadowMap.enabled = S.shadow; renderer.shadowMap.type = T.PCFSoftShadowMap;
document.body.prepend(renderer.domElement);
const camera = new T.PerspectiveCamera(60, 1, .1, 500);
const resize = () => { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); };
addEventListener('resize', resize); resize();
const sky = new T.Color(); scene.background = sky; scene.fog = new T.Fog(sky, 70, 260);
const hemi = new T.HemisphereLight(0xdcefff, 0x55643a, 1.4), sun = new T.DirectionalLight(0xfff0d0, 2);
sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30 });
scene.add(hemi, sun, sun.target);

let player, npcs = [], animals = [], clouds = [], rain, raining = false, playing = false;
function actor(o, x, z, data) { o.position.set(x, 0, z); return { o, wait: 0, ...data }; }
function init() {
  build();
  player = human(0x2f6fb5, 0x333a45); player.position.set(S.x, 0, S.z);
  // NPC: rumah, lalu tempat kerja (pagi-sore)
  [['Bu Sari', -2, -6, -4, 8, 0xc0506a, 'Mampir ke warung, nasinya masih hangat.'],
   ['Pak Budi', -22, -5, 45, 4, 0x4b7a3a, 'Sawah sebelah timur jembatan butuh tenaga.'],
   ['Kang Asep', -32, -5, -40, 24, 0xd19a2e, 'Kambing saya suka kabur ke lapangan.'],
   ['Pak Lurah', 8, -6, -28, 14, 0x6a4c93, 'Tekan Interaksi di sini untuk ambil antaran.']].forEach(([name, hx, hz, wx, wz, c, say]) =>
    npcs.push(actor(human(c, 0x2b2b2b), hx, hz, { name, say, home: [hx, 0], work: [wx, wz] })));
  [[0xf4f4ee, .45, false, -8, 9], [0xc9772b, .45, false, -5, 10], [0xeeeeee, 1.5, true, -45, 34], [0x6b4a32, 1.5, true, -40, 40],
   [0xb9a58a, 1, true, -50, 31], [0xe08a30, .5, false, 6, -5], [0x8a6038, .75, false, -18, 8]].forEach(([c, s, h, x, z]) =>
    animals.push(actor(animal(c, s, h), x, z, { hx: x, hz: z, to: [x, z] })));
  for (let i = 0; i < 14; i++) { const c = new T.Mesh(new T.IcosahedronGeometry(6, 1), new T.MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: .8 })); c.scale.set(2, .4, 1); c.position.set(rnd(-150, 150), rnd(45, 65), rnd(-150, 150)); scene.add(c); clouds.push(c); }
  const p = []; for (let i = 0; i < 1500; i++) p.push(rnd(-25, 25), rnd(0, 20), rnd(-25, 25));
  rain = new T.Points(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(p, 3)), new T.PointsMaterial({ color: 0xbfd8ff, size: .09 }));
  rain.visible = false; scene.add(rain);
  requestAnimationFrame(loop);
}
// progress bar mengikuti pemuatan tekstur
const mgr = new T.LoadingManager(() => { init(); $('load').hidden = true; $('menu').hidden = false; });
mgr.onProgress = (u, n, total) => $('bar').value = n / total;
mgr.onError = u => console.error('Gagal memuat', u);
const loader = new T.TextureLoader(mgr);
for (const n of ['roof_tiles', 'wood_planks', 'thatched_roof', 'bark']) { tex[n] = loader.load(`./tex/${n}.webp`); tex[n].colorSpace = T.SRGBColorSpace; }
setTimeout(() => $('splash').hidden = true, 3000);

// ---------- input ----------
const keys = {}, joy = { x: 0, y: 0 };
let yaw = 0, pitch = .35, zoom = 1, vy = 0, runT = false, drag;
addEventListener('keydown', e => { keys[e.code] = true; if (!playing) return; if (e.code === 'KeyE' && !e.repeat) interact(); if (e.code === 'Space') e.preventDefault(); });
addEventListener('keyup', e => keys[e.code] = false);
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
function joyMove(e) {
  const r = $('joy').getBoundingClientRect(); let x = (e.clientX - r.left - 60) / 45, y = (e.clientY - r.top - 60) / 45;
  const l = Math.max(1, Math.hypot(x, y)); joy.x = x / l; joy.y = y / l; $('knob').style.transform = `translate(${joy.x * 35}px,${joy.y * 35}px)`;
}
$('joy').onpointerdown = e => { $('joy').setPointerCapture(e.pointerId); joyMove(e); };
$('joy').onpointermove = e => { if ($('joy').hasPointerCapture(e.pointerId)) joyMove(e); };
$('joy').onlostpointercapture = () => { joy.x = joy.y = 0; $('knob').style.transform = ''; };
const cv = renderer.domElement;
cv.onpointerdown = e => { drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; cv.setPointerCapture(e.pointerId); };
cv.onpointermove = e => { if (drag?.id !== e.pointerId) return; yaw -= (e.clientX - drag.x) * .006; pitch = T.MathUtils.clamp(pitch + (e.clientY - drag.y) * .004, .1, 1.2); drag.x = e.clientX; drag.y = e.clientY; };
cv.onlostpointercapture = () => drag = null;
const jump = () => { if (player.position.y === 0) vy = 7; };
$('jump').onpointerdown = jump;
$('run').onclick = () => { runT = !runT; $('run').style.background = runT ? '#8fd16a' : ''; };
$('cam').onclick = () => zoom = zoom === 1 ? 1.8 : zoom > 1 ? .6 : 1;

// ---------- UI & ekonomi ----------
let msgT;
function say(t) { $('msg').textContent = t; $('msg').hidden = false; clearTimeout(msgT); msgT = setTimeout(() => $('msg').hidden = true, 3500); }
function panel(title, items) {
  const p = $('panel'); p.innerHTML = `<b>${title}</b>`; p.hidden = false;
  for (const [label, fn] of [...items, ['Tutup', () => p.hidden = true]]) { const b = document.createElement('button'); b.textContent = label; b.onclick = fn; p.append(b); }
}
const near = (x, z, r = 4) => Math.hypot(player.position.x - x, player.position.z - z) < r;
function buy(cost, fn) { if (S.money < cost) return say('Uang tidak cukup.'); S.money -= cost; fn(); save(); }
function shop() {
  panel('Warung Bu Sari', [
    ['Beli nasi bungkus (Rp5.000)', () => buy(5000, () => { S.nasi++; say('Nasi masuk tas.'); })],
    ...(S.cangkul ? [] : [['Beli cangkul (Rp30.000, panen 2x)', () => buy(30000, () => { S.cangkul = true; shop(); })]]),
    [`Jual hasil panen (${S.padi} ikat)`, () => { S.money += S.padi * 6000; say(`Terjual Rp${S.padi * 6000}.`); S.padi = 0; save(); shop(); }]]);
}
function bag() {
  panel(`Tas: ${S.nasi} nasi, ${S.padi} padi${S.cangkul ? ', cangkul' : ''}`, [['Makan nasi (+35 energi)', () => { if (!S.nasi) return say('Nasi habis.'); S.nasi--; S.energy = Math.min(100, S.energy + 35); save(); bag(); }]]);
}
function interact() {
  if (near(-4, 5.5)) return shop();
  if (S.job && near(-40, 24, 7)) { S.job = false; S.money += 15000; save(); return say('Antaran sampai. Upah Rp15.000.'); }
  if (near(-28, 14, 6)) { if (S.job) return say('Antar paket ke peternakan di barat.'); S.job = true; save(); return say('Paket diambil. Antar ke peternakan.'); }
  if (near(51, 21, 18)) {
    if (S.energy < 15) return say('Terlalu lelah. Makan atau tidur dulu.');
    S.energy -= 15; S.time += 45; S.padi += S.cangkul ? 2 : 1; save(); return say('Panen padi berhasil. Jual di warung.');
  }
  if (near(-42, -6)) { if (S.time >= 360) S.day++; S.time = 360; S.energy = 100; save(); return say('Kamu tidur di rumah. Selamat pagi!'); }
  const n = npcs.find(n => near(n.o.position.x, n.o.position.z, 3));
  say(n ? `${n.name}: ${n.say}` : 'Tidak ada yang bisa dilakukan di sini.');
}
$('act').onclick = interact; $('inv').onclick = bag;
$('play').onclick = () => { $('menu').hidden = true; $('game').hidden = false; playing = true; say('Ke sawah di timur untuk panen. Rumahmu di ujung barat.'); };
$('home').onclick = () => { playing = false; save(); $('panel').hidden = true; $('game').hidden = true; $('menu').hidden = false; };
$('set').onclick = () => panel('Settings', [
  ['Bayangan: nyala/mati', () => { S.shadow = !S.shadow; sun.castShadow = S.shadow; renderer.shadowMap.enabled = true; save(); }],
  ['Hapus progress', () => panel('Yakin hapus progress?', [['Ya, hapus', () => { try { localStorage.removeItem(KEY); } catch {} removeEventListener('pagehide', save); location.reload(); }]])]]);
$('about').onclick = () => panel('GAME: LIFE IN KAMPUNG<br>DEVELOPER: FACHRI HIDAYATULLAH<br>ENGINE: THREE.JS<br>PLATFORM: WEB / ANDROID BROWSER<br>YEAR: 2026', []);
addEventListener('pagehide', save);

// ---------- simulasi ----------
function walk(o, dx, dz, dist) {
  const p = o.position, free = (x, z) => !solids.some(s => Math.hypot(x - s.x, z - s.z) < s.r) && !(x > 20 && x < 30 && Math.abs(z) > 1.8) && Math.abs(x) < 85 && Math.abs(z) < 85;
  if (free(p.x + dx * dist, p.z)) p.x += dx * dist;
  if (free(p.x, p.z + dz * dist)) p.z += dz * dist;
  o.rotation.y = Math.atan2(dx, dz);
}
function swing(o, amp, t) { o.userData.limbs.forEach((l, i) => l.rotation.x = Math.sin(t) * amp * (i === 1 || i === 2 ? -1 : 1)); }
// menuju titik; NPC lewat jalan (z=0) sebagai waypoint
function goTo(a, tx, tz, speed, dt, t) {
  const dx = tx - a.o.position.x, dz = tz - a.o.position.z, d = Math.hypot(dx, dz);
  if (d > .5) walk(a.o, dx / d, dz / d, speed * dt);
  swing(a.o, d > .5 ? .5 : .03, d > .5 ? t * 7 : t * 2); return d <= .8;
}
const mc = $('map').getContext('2d');
function drawMap() {
  mc.clearRect(0, 0, 110, 110);
  const dot = (x, z, c, w = 4, h = 4) => { mc.fillStyle = c; mc.fillRect(55 + x * .65 - w / 2, 55 + z * .65 - h / 2, w, h); };
  dot(25, 0, '#3a9bbf', 6, 110); dot(0, 0, '#b89463', 110, 3); dot(-4, 5, '#f55', 6, 6); dot(51, 21, '#cf4', 20, 20); dot(-42, -9, '#fff', 6, 6); dot(-28, 14, '#c8f'); dot(-42, 30, '#fa0');
  npcs.forEach(n => dot(n.o.position.x, n.o.position.z, '#ffd'));
  dot(player.position.x, player.position.z, '#000', 6, 6);
}
let last = 0, weatherT = 40, hudT = 0;
function loop(ms) {
  requestAnimationFrame(loop);
  const t = ms / 1000, dt = Math.min(.05, t - last); last = t;
  const p = player.position;
  if (playing && $('panel').hidden) {
    let x = joy.x + (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0), y = joy.y + (keys.KeyS ? 1 : 0) - (keys.KeyW ? 1 : 0);
    const m = Math.min(1, Math.hypot(x, y)), run = (runT || keys.ShiftLeft || keys.ShiftRight) && S.energy > 0;
    if (m > .1) { const a = Math.atan2(x, y) + yaw; walk(player, Math.sin(a), Math.cos(a), m * (run ? 8 : 4) * dt); if (run) S.energy = Math.max(0, S.energy - dt * 1.5); }
    swing(player, m > .1 ? (run ? 1 : .55) : .04, m > .1 ? t * (run ? 12 : 8) : t * 2);
    if (keys.Space) jump();
    vy -= 20 * dt; p.y = Math.max(0, p.y + vy * dt); if (!p.y) vy = 0; else swing(player, .7, 1.5);
    S.x = p.x; S.z = p.z;
    S.time += dt * 2; if (S.time >= 1440) { S.time -= 1440; S.day++; }
    if ((weatherT -= dt) < 0) { weatherT = rnd(30, 70); raining = Math.random() < .35; rain.visible = raining; }
    const hour = S.time / 60;
    npcs.forEach(n => {
      const [tx, tz] = hour > 7 && hour < 17 ? n.work : n.home, o = n.o.position;
      if (near(o.x, o.z, 2)) return swing(n.o, .03, t * 2);
      const viaRoad = Math.abs(o.x - tx) > 3; // waypoint: ke jalan, susuri, lalu belok
      goTo(n, viaRoad ? (Math.abs(o.z) > 1.5 ? o.x : tx) : tx, viaRoad ? 0 : tz, 2, dt, t);
    });
    animals.forEach(a => { if ((a.wait -= dt) < 0 && goTo(a, ...a.to, 1, dt, t)) { a.wait = rnd(2, 6); a.to = [a.hx + rnd(-4, 4), a.hz + rnd(-4, 4)]; } else if (a.wait < -12) a.to = [a.hx, a.hz], a.wait = 0; });
  }
  // siang & malam
  const d = Math.max(0, Math.sin((S.time - 360) / 1440 * Math.PI * 2)), light = Math.min(1, d * 2.5);
  sky.setHex(0x0b1630).lerp(new T.Color(raining ? 0x7d8b99 : 0x8cc8ee), light);
  hemi.intensity = .35 + light * 1.1; sun.intensity = light * (raining ? .6 : 2);
  sun.position.set(p.x + Math.cos((S.time - 360) / 1440 * 6.283) * 40, 10 + d * 40, p.z + 20); sun.target.position.copy(p);
  const w = water.geometry.attributes.position;
  for (let i = 0; i < w.count; i++) w.setZ(i, Math.sin(w.getY(i) * .8 + t * 2 + w.getX(i)) * .07);
  w.needsUpdate = true;
  clouds.forEach(c => { c.position.x += dt; if (c.position.x > 160) c.position.x = -160; });
  if (raining) { rain.position.set(p.x, 0, p.z); const r = rain.geometry.attributes.position; for (let i = 0; i < r.count; i++) r.setY(i, (r.getY(i) - dt * 18 + 20) % 20); r.needsUpdate = true; }
  chunks.forEach(c => c.visible = Math.hypot(c.userData.x - p.x, c.userData.z - p.z) < 130);
  const a = playing ? yaw : t * .1, dist = (playing ? 9 : 30) * zoom;
  camera.position.set(p.x + Math.sin(a) * Math.cos(pitch) * dist, p.y + 1.5 + Math.sin(pitch) * dist, p.z + Math.cos(a) * Math.cos(pitch) * dist);
  camera.lookAt(p.x, p.y + 1.4, p.z);
  if (playing && (hudT -= dt) < 0) {
    hudT = .2; drawMap();
    $('hud').innerHTML = `Hari ${S.day}, ${String(S.time / 60 | 0).padStart(2, '0')}:${String(S.time % 60 | 0).padStart(2, '0')} ${raining ? '🌧️' : d ? '☀️' : '🌙'}<br>Rp${S.money.toLocaleString('id-ID')}<br>Energi ${S.energy | 0}%${S.job ? '<br>📦 Antar ke peternakan' : ''}`;
  }
  renderer.render(scene, camera);
}
