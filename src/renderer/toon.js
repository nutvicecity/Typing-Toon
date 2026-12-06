import * as THREE from 'three';

// ---------- renderer / scene ----------
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setClearColor(0x000000, 0);
renderer.outputColorSpace = THREE.SRGBColorSpace;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 50);
camera.position.set(0, 2.75, 6.1);
const lookTarget = new THREE.Vector3(0, 1.12, 0.4);
camera.lookAt(lookTarget);

scene.add(new THREE.HemisphereLight(0xffffff, 0xffe2c8, 1.3));
const sun = new THREE.DirectionalLight(0xffffff, 2.2);
sun.position.set(-2, 4, 5);
scene.add(sun);

function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();

// ---------- toon materials ----------
const gradient = new THREE.DataTexture(new Uint8Array([90, 90, 90, 255, 185, 185, 185, 255, 255, 255, 255, 255]), 3, 1);
gradient.minFilter = gradient.magFilter = THREE.NearestFilter;
gradient.needsUpdate = true;
const toon = color => new THREE.MeshToonMaterial({ color, gradientMap: gradient });
const flat = color => new THREE.MeshBasicMaterial({ color });
const OUTLINE = new THREE.MeshBasicMaterial({ color: 0x4a2e2a, side: THREE.BackSide });

function outlined(mesh, thickness = 1.05) {
  const o = new THREE.Mesh(mesh.geometry, OUTLINE);
  o.scale.setScalar(thickness);
  o.raycast = () => {};
  mesh.add(o);
  return mesh;
}

const C = {
  fur: 0xffc48a, belly: 0xfff1de, cheek: 0xff8fa3, ear: 0xff9e7a,
  eye: 0x2b1d1a, leaf: 0x7fd17a, desk: 0xc98d5e, deskDark: 0xa26d45,
  kb: 0x9d8ce0, key: 0xffffff, keyHit: 0xff9ec0, mug: 0x8fd3ff,
};

// ---------- character ----------
const toonRoot = new THREE.Group();
scene.add(toonRoot);

// body (เตี้ยกลม)
const body = outlined(new THREE.Mesh(new THREE.SphereGeometry(0.62, 40, 32), toon(C.fur)));
body.scale.set(1, 0.92, 0.85);
body.position.set(0, 0.62, 0);
toonRoot.add(body);
const belly = new THREE.Mesh(new THREE.SphereGeometry(0.45, 32, 24), toon(C.belly));
belly.scale.set(1, 1, 0.55);
belly.position.set(0, -0.05, 0.42);
body.add(belly);

// head
const headPivot = new THREE.Group();
headPivot.position.set(0, 1.12, 0.02);
toonRoot.add(headPivot);
const head = outlined(new THREE.Mesh(new THREE.SphereGeometry(0.62, 48, 36), toon(C.fur)), 1.04);
head.scale.set(1.08, 0.95, 0.95);
head.position.y = 0.45;
headPivot.add(head);

// ears
for (const s of [-1, 1]) {
  const ear = outlined(new THREE.Mesh(new THREE.SphereGeometry(0.2, 24, 16), toon(C.fur)), 1.08);
  ear.position.set(0.47 * s, 0.5, -0.05);
  ear.scale.set(1, 1, 0.6);
  head.add(ear);
  const inner = new THREE.Mesh(new THREE.SphereGeometry(0.12, 20, 12), toon(C.ear));
  inner.position.set(0, 0, 0.1);
  inner.scale.set(1, 1, 0.4);
  ear.add(inner);
}

// sprout on top
const sprout = new THREE.Group();
sprout.position.set(0, 0.6, 0);
head.add(sprout);
const stem = outlined(new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.024, 0.18, 8), toon(0x5fb35b)), 1.2);
stem.position.y = 0.08;
sprout.add(stem);
for (const s of [-1, 1]) {
  const leaf = outlined(new THREE.Mesh(new THREE.SphereGeometry(0.09, 16, 10), toon(C.leaf)), 1.1);
  leaf.scale.set(1.5, 0.35, 0.8);
  leaf.position.set(0.11 * s, 0.17, 0);
  leaf.rotation.z = 0.45 * s;
  sprout.add(leaf);
}

// face (อยู่ใน head scale space จึงใช้กลุ่มแยก)
const face = new THREE.Group();
face.position.set(0, 1.12 + 0.43, 0.02);
headPivot.position.y = 1.12;
face.position.set(0, 0.43, 0);
headPivot.add(face);

const eyes = [];
for (const s of [-1, 1]) {
  const eyeGroup = new THREE.Group();
  eyeGroup.position.set(0.22 * s, 0.02, 0.555);
  face.add(eyeGroup);
  const open = new THREE.Group();
  eyeGroup.add(open);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.095, 24, 16), flat(C.eye));
  ball.scale.set(0.9, 1.15, 0.5);
  open.add(ball);
  const hl = new THREE.Mesh(new THREE.SphereGeometry(0.032, 12, 8), flat(0xffffff));
  hl.position.set(0.03 * -s + 0.02, 0.045, 0.045);
  open.add(hl);
  const hl2 = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 6), flat(0xffffff));
  hl2.position.set(-0.03, -0.04, 0.045);
  open.add(hl2);
  // ตาปิดแบบ ^ ^ (ใช้ตอนดีใจ / กะพริบ)
  const happy = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.016, 8, 20, Math.PI), flat(C.eye));
  happy.position.set(0, -0.02, 0.03);
  happy.visible = false;
  eyeGroup.add(happy);
  eyes.push({ eyeGroup, open, happy });
}

for (const s of [-1, 1]) {
  const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.085, 20, 12), new THREE.MeshBasicMaterial({ color: C.cheek, transparent: true, opacity: 0.75 }));
  cheek.scale.set(1.3, 0.7, 0.3);
  cheek.position.set(0.36 * s, -0.13, 0.5);
  cheek.rotation.y = 0.5 * s;
  face.add(cheek);
}

const nose = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 8), flat(0x7a4a3a));
nose.scale.set(1.3, 0.9, 0.8);
nose.position.set(0, -0.1, 0.6);
face.add(nose);

const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.013, 8, 20, Math.PI), flat(0x6b3a30));
mouth.rotation.z = Math.PI;
mouth.position.set(0, -0.15, 0.585);
face.add(mouth);
const mouthO = new THREE.Mesh(new THREE.SphereGeometry(0.045, 16, 12), flat(0x8a3b3b));
mouthO.scale.set(1, 0.9, 0.3);
mouthO.position.set(0, -0.2, 0.575);
mouthO.visible = false;
face.add(mouthO);

// ---------- desk + keyboard ----------
const DESK_Y = 0.62;
const desk = outlined(new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.1, 1.15), toon(C.desk)), 1.015);
desk.position.set(0, DESK_Y - 0.05, 1.02);
scene.add(desk);
const deskFront = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.32, 0.06), toon(C.deskDark));
deskFront.position.set(0, DESK_Y - 0.25, 1.57);
scene.add(deskFront);

const U = 0.112;                  // ขนาด 1 ช่องปุ่ม
const KB_W = 15 * U + 0.06;
const KB_D = 5 * U + 0.06;
const KB_Z = 1.02;
const keyboard = outlined(new THREE.Mesh(new THREE.BoxGeometry(KB_W, 0.05, KB_D), toon(C.kb)), 1.01);
keyboard.position.set(0, DESK_Y + 0.025, KB_Z);
keyboard.rotation.x = 0.12;
scene.add(keyboard);

// แถวปุ่ม มองจากมุมของตัวการ์ตูน (แถวตัวเลขอยู่ไกลตัว = ใกล้กล้อง)
const ROWS = [
  [['Backquote'], ['1'], ['2'], ['3'], ['4'], ['5'], ['6'], ['7'], ['8'], ['9'], ['0'], ['Minus'], ['Equal'], ['Backspace', 2]],
  [['Tab', 1.5], ['Q'], ['W'], ['E'], ['R'], ['T'], ['Y'], ['U'], ['I'], ['O'], ['P'], ['BracketLeft'], ['BracketRight'], ['Backslash', 1.5]],
  [['CapsLock', 1.75], ['A'], ['S'], ['D'], ['F'], ['G'], ['H'], ['J'], ['K'], ['L'], ['Semicolon'], ['Quote'], ['Enter', 2.25]],
  [['Shift', 2.25], ['Z'], ['X'], ['C'], ['V'], ['B'], ['N'], ['M'], ['Comma'], ['Period'], ['Slash'], ['ShiftRight', 2.75]],
  [['Ctrl', 1.5], ['Meta', 1.25], ['Alt', 1.25], ['Space', 6.25], ['AltRight', 1.25], ['MetaRight', 1.25], ['ContextMenu', 1.25], ['CtrlRight', 1.5]],
];
const keys = {};          // name -> { mesh, local:Vector3, side: 'L'|'R', down, glow }
const keyList = [];
ROWS.forEach((row, r) => {
  let u = 0;
  row.forEach(([name, w = 1]) => {
    const geo = new THREE.BoxGeometry(w * U - 0.016, 0.04, U - 0.016);
    const mesh = new THREE.Mesh(geo, toon(C.key));
    const cx = u + w / 2;
    // ด้านซ้ายของตัวการ์ตูน = +X ของฉาก (เพราะหันหน้าเข้าหากล้อง)
    const x = KB_W / 2 - 0.03 - cx * U;
    const z = (2 - r) * U;           // แถวบนสุด (r=0) อยู่ใกล้กล้องที่สุด
    mesh.position.set(x, 0.045, z);
    keyboard.add(mesh);
    const k = { name, mesh, side: cx < 7.5 ? 'L' : 'R', baseY: 0.045, press: 0, hold: false, glow: 0 };
    keys[name] = k;
    keyList.push(k);
    u += w;
  });
});
keys.Space.side = 'thumb';

// ชื่อปุ่มเพิ่มเติม -> ปุ่มที่ใกล้เคียง (คีย์บอร์ดจิ๋วไม่มีแถว F / ลูกศร / numpad)
const ALIAS = {
  Escape: 'Backquote', F1: '1', F2: '2', F3: '3', F4: '4', F5: '5', F6: '6', F7: '7', F8: '8', F9: '9', F10: '0', F11: 'Minus', F12: 'Equal',
  Delete: 'Backspace', Insert: 'Backspace', Home: 'Backspace', End: 'Backslash', PageUp: 'Backspace', PageDown: 'Backslash', PrintScreen: 'Backspace',
  ArrowUp: 'ShiftRight', ArrowDown: 'CtrlRight', ArrowLeft: 'MetaRight', ArrowRight: 'CtrlRight',
  NumpadEnter: 'Enter', ScrollLock: 'Backspace', NumLock: 'Backspace',
};
function resolveKey(name) {
  if (keys[name]) return keys[name];
  if (ALIAS[name]) return keys[ALIAS[name]];
  const m = /^Numpad(\d)$/.exec(name);
  if (m) return keys[m[1]];
  if (/^F\d+$/.test(name)) return keys[String((parseInt(name.slice(1), 10) % 10))];
  if (/^Numpad/.test(name)) return keys.Enter;
  return keyList[Math.floor(Math.random() * keyList.length)];
}

// ---------- arms ----------
const tmpV = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);
function makeArm(side) {
  const s = side === 'L' ? 1 : -1;
  const shoulder = new THREE.Vector3(0.5 * s, 0.86, 0.18);
  const armMat = toon(C.fur);
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.105, 1, 16, 1, true), armMat);
  const armOutline = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.125, 1, 16, 1, true), OUTLINE);
  const hand = outlined(new THREE.Mesh(new THREE.SphereGeometry(0.12, 24, 16), armMat), 1.12);
  hand.scale.set(1, 0.8, 1.1);
  const shoulderBall = new THREE.Mesh(new THREE.SphereGeometry(0.105, 16, 12), armMat);
  shoulderBall.position.copy(shoulder);
  scene.add(arm, armOutline, hand, shoulderBall);
  const home = side === 'L' ? keys.F : keys.J;
  return {
    side, s, shoulder, arm, armOutline, hand,
    pos: new THREE.Vector3(), target: new THREE.Vector3(),
    hitTime: -10, key: home, home,
  };
}
const arms = { L: null, R: null };
scene.updateMatrixWorld(true);
arms.L = makeArm('L');
arms.R = makeArm('R');

function keyWorld(k, out) {
  return k.mesh.getWorldPosition(out);
}
for (const a of Object.values(arms)) keyWorld(a.home, a.pos).y += 0.12;

function updateArm(a, now, dt) {
  const sinceHit = now - a.hitTime;
  const k = sinceHit > 1.6 ? a.home : a.key;
  keyWorld(k, a.target);
  const pressDepth = sinceHit < 0.07 ? 1 : sinceHit < 0.16 ? 1 - (sinceHit - 0.07) / 0.09 : 0;
  a.target.y += THREE.MathUtils.lerp(0.13, 0.065, pressDepth);
  if (sinceHit > 1.6) a.target.y += Math.sin(now * 2 + a.s) * 0.01; // พักมือ ขยับเบา ๆ
  a.target.z -= 0.02;
  const speed = sinceHit < 0.1 ? 38 : 12;
  a.pos.lerp(a.target, 1 - Math.exp(-speed * dt));
  a.hand.position.copy(a.pos);

  // แขนเป็นทรงกระบอกยืดจากไหล่ถึงมือ
  const sh = a.shoulder.clone();
  sh.y += body.position.y - 0.62;
  tmpV.subVectors(a.pos, sh);
  const len = tmpV.length();
  const mid = sh.clone().addScaledVector(tmpV, 0.5);
  const q = new THREE.Quaternion().setFromUnitVectors(UP, tmpV.normalize());
  for (const m of [a.arm, a.armOutline]) {
    m.position.copy(mid);
    m.quaternion.copy(q);
    m.scale.set(1, len, 1);
  }
}

// ---------- props: แก้วโกโก้ ----------
const mug = outlined(new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.1, 0.22, 20), toon(C.mug)), 1.07);
mug.position.set(-1.08, DESK_Y + 0.11, 1.0);
scene.add(mug);
const handle = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.018, 8, 16), toon(C.mug));
handle.position.set(-0.12, 0, 0);
mug.add(handle);
const cocoa = new THREE.Mesh(new THREE.CircleGeometry(0.095, 20), toon(0x8a5a3c));
cocoa.rotation.x = -Math.PI / 2;
cocoa.position.y = 0.09;
mug.add(cocoa);
const steam = [];
for (let i = 0; i < 3; i++) {
  const p = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.6 }));
  scene.add(p);
  steam.push({ p, off: i / 3 });
}

// ---------- particles (หัวใจ/ดาว ตอนกด Enter หรือพิมพ์เร็ว) ----------
const heartShape = new THREE.Shape();
heartShape.moveTo(0, -0.06);
heartShape.bezierCurveTo(-0.1, 0.0, -0.06, 0.08, 0, 0.035);
heartShape.bezierCurveTo(0.06, 0.08, 0.1, 0.0, 0, -0.06);
const heartGeo = new THREE.ShapeGeometry(heartShape);
const starShape = new THREE.Shape();
for (let i = 0; i < 10; i++) {
  const r = i % 2 ? 0.03 : 0.07, a = (i / 10) * Math.PI * 2 + Math.PI / 2;
  i ? starShape.lineTo(Math.cos(a) * r, Math.sin(a) * r) : starShape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
}
const starGeo = new THREE.ShapeGeometry(starShape);
const particles = [];
function spawnParticle(kind) {
  const mat = new THREE.MeshBasicMaterial({ color: kind === 'heart' ? 0xff6f91 : 0xffd84d, transparent: true, side: THREE.DoubleSide });
  const m = new THREE.Mesh(kind === 'heart' ? heartGeo : starGeo, mat);
  m.position.set((Math.random() - 0.5) * 1.4, 1.9 + Math.random() * 0.3, 1.1);
  scene.add(m);
  particles.push({ m, life: 0, vx: (Math.random() - 0.5) * 0.4, spin: (Math.random() - 0.5) * 3 });
}

// ---------- input ----------
let lastSide = 'R';
let lastKeyTime = -10;
let typedTimes = [];
let happyUntil = 0;
let surpriseUntil = 0;
let headKick = 0;
let lean = 0;
const clock = new THREE.Timer();

function onKeyDown(name) {
  const now = clock.getElapsed();
  const k = resolveKey(name);
  if (!k) return;
  k.press = 1;
  k.hold = true;
  k.glow = 1;

  let side = k.side;
  if (side === 'thumb') side = lastSide === 'L' ? 'R' : 'L';
  if (/^(Shift|Ctrl|Alt|Meta)/.test(name) && !/Right/.test(name)) side = 'L';
  lastSide = side;
  const a = arms[side];
  a.key = k;
  a.hitTime = now;

  lastKeyTime = now;
  typedTimes.push(now);
  headKick = 1;
  lean = side === 'L' ? 1 : -1;

  if (name === 'Enter' || name === 'NumpadEnter') {
    happyUntil = now + 0.9;
    for (let i = 0; i < 3; i++) spawnParticle(Math.random() < 0.6 ? 'heart' : 'star');
  } else if (name === 'Backspace' || name === 'Delete') {
    surpriseUntil = now + 0.35;
  }
}
function onKeyUp(name) {
  const k = resolveKey(name);
  if (k) k.hold = false;
}

if (window.toon) {
  window.toon.onKey(({ type, key }) => (type === 'down' ? onKeyDown(key) : onKeyUp(key)));
  window.toon.onMoveMode(on => document.body.classList.toggle('move', on));
} else {
  // โหมดทดลองในเบราว์เซอร์ทั่วไป
  const norm = c => c.replace(/^Key/, '').replace(/^Digit/, '').replace(/^ControlLeft$/, 'Ctrl').replace(/^ControlRight$/, 'CtrlRight')
    .replace(/^(Shift|Alt|Meta)Left$/, '$1').replace(/^OSLeft$/, 'Meta');
  window.addEventListener('keydown', e => { onKeyDown(norm(e.code)); e.preventDefault(); });
  window.addEventListener('keyup', e => onKeyUp(norm(e.code)));
  window.__toonPress = onKeyDown;
}

// ---------- loop ----------
let nextBlink = 2;
let blinkUntil = 0;

function animate() {
  clock.update();
  const dt = Math.min(clock.getDelta(), 0.05);
  const now = clock.getElapsed();

  typedTimes = typedTimes.filter(t => now - t < 1.5);
  const kps = typedTimes.length / 1.5;
  const typing = now - lastKeyTime < 1.2;
  if (kps > 6 && Math.random() < dt * 2.5) spawnParticle('star');
  if (kps > 6) happyUntil = Math.max(happyUntil, now + 0.2);

  // หายใจ + โยกตัว
  const breathe = Math.sin(now * 2.2) * 0.012;
  body.position.y = 0.62 + breathe;
  body.scale.set(1 - breathe, 0.92 + breathe * 1.5, 0.85);
  headKick = Math.max(0, headKick - dt * 7);
  lean *= Math.exp(-dt * 5);
  headPivot.position.y = 1.12 + breathe * 1.4 - headKick * 0.025;
  toonRoot.rotation.z = lean * 0.025;
  toonRoot.rotation.y = lean * 0.04;

  // หัว: ตอนพิมพ์ก้มมองคีย์บอร์ด ตอนว่างมองคนดูแล้วเอียงหัวเล่น
  const targetPitch = typing ? 0.2 : -0.02 + Math.sin(now * 0.7) * 0.03;
  headPivot.rotation.x += (targetPitch - headPivot.rotation.x) * (1 - Math.exp(-dt * 6));
  const targetRoll = typing ? Math.sin(now * 9) * 0.03 : Math.sin(now * 0.9) * 0.08;
  headPivot.rotation.z += (targetRoll - headPivot.rotation.z) * (1 - Math.exp(-dt * 4));
  headPivot.rotation.y = typing ? -lean * 0.08 : Math.sin(now * 0.5) * 0.06;
  sprout.rotation.z = Math.sin(now * 3.1) * 0.12 + headKick * 0.2 * (lastSide === 'L' ? 1 : -1);

  // ตา: กะพริบ / ดีใจ
  if (now > nextBlink) { blinkUntil = now + 0.12; nextBlink = now + 2 + Math.random() * 3; }
  const happy = now < happyUntil;
  const blink = now < blinkUntil;
  for (const e of eyes) {
    e.open.visible = !happy;
    e.happy.visible = happy;
    e.open.scale.y = blink ? 0.12 : 1;
    e.open.position.y = typing ? -0.025 : 0;
  }
  const surprised = now < surpriseUntil;
  mouth.visible = !surprised;
  mouthO.visible = surprised;
  mouth.scale.set(happy ? 1.3 : 1, happy ? 1.4 : 1, 1);

  // ปุ่ม
  for (const k of keyList) {
    k.press = k.hold ? Math.max(k.press, 0.6) : Math.max(0, k.press - dt * 10);
    k.mesh.position.y = k.baseY - k.press * 0.022;
    k.glow = Math.max(0, k.glow - dt * 2.5);
    k.mesh.material.color.setHex(C.key).lerp(new THREE.Color(C.keyHit), k.glow);
  }

  updateArm(arms.L, now, dt);
  updateArm(arms.R, now, dt);

  // ไอร้อน
  for (const s of steam) {
    const t = (now * 0.5 + s.off) % 1;
    s.p.position.set(-1.08 + Math.sin(t * 8 + s.off * 5) * 0.04, DESK_Y + 0.26 + t * 0.4, 1.0);
    s.p.scale.setScalar(0.6 + t);
    s.p.material.opacity = 0.55 * (1 - t);
  }

  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life += dt;
    p.m.position.y += dt * 0.6;
    p.m.position.x += p.vx * dt;
    p.m.rotation.z += p.spin * dt;
    p.m.scale.setScalar(Math.min(1, p.life * 6) * 1.2);
    p.m.material.opacity = Math.max(0, 1 - p.life / 1.3);
    if (p.life > 1.3) { scene.remove(p.m); p.m.material.dispose(); particles.splice(i, 1); }
  }

  renderer.render(scene, camera);
}
renderer.setAnimationLoop(animate);
