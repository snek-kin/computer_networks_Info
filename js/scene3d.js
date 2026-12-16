/* 3D-модели сетевого оборудования и кабелей (Three.js r128, локальная копия).
   Без WebGL модуль ничего не делает, и презентация использует 2D-схемы. */
(() => {
'use strict';
const T = window.THREE;

function hasGL() {
  try { const c = document.createElement('canvas'); return !!(window.WebGLRenderingContext && (c.getContext('webgl') || c.getContext('experimental-webgl'))); }
  catch (e) { return false; }
}
if (!T || !hasGL()) { window.Scene3D = null; return; }
document.body.classList.add('has3d');

/* ---------- материалы ---------- */
const MAT = {
  dark: new T.MeshStandardMaterial({ color: 0x1a2038, roughness: .42, metalness: .25 }),
  dark2: new T.MeshStandardMaterial({ color: 0x0b0e1c, roughness: .65, metalness: .1 }),
  metal: new T.MeshStandardMaterial({ color: 0xb8c4dc, roughness: .22, metalness: .95 }),
  pcb: new T.MeshStandardMaterial({ color: 0x0f5d3a, roughness: .55, metalness: .05 }),
  gold: new T.MeshStandardMaterial({ color: 0xd8b24a, roughness: .25, metalness: 1 }),
  cream: new T.MeshStandardMaterial({ color: 0xe9e1c8, roughness: .8 }),
  jacket: new T.MeshStandardMaterial({ color: 0x1d2440, roughness: .5, metalness: .1, transparent: true, opacity: .42 })
};
const LED = [0x00f0ff, 0xb6ff3b, 0xff2bd6];
const ledMat = c => new T.MeshStandardMaterial({ color: 0x000000, emissive: c, emissiveIntensity: 1, roughness: .3 });

/* ---------- геометрия ---------- */
function roundedBox(w, h, d, r) {
  const s = new T.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  const g = new T.ExtrudeGeometry(s, { depth: Math.max(.02, d - .06), bevelEnabled: true, bevelSize: .03, bevelThickness: .03, bevelSegments: 2, curveSegments: 6 });
  g.center(); return g;
}
const mesh = (geo, mat, x = 0, y = 0, z = 0) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); return m; };
function addLed(g, x, y, z, c, list) {
  const m = mesh(new T.SphereGeometry(.06, 14, 10), ledMat(c), x, y, z); g.add(m); list.push(m); return m;
}

/* ---------- модели ---------- */
function router() {
  const g = new T.Group(), leds = [], waves = [];
  g.add(mesh(roundedBox(3.2, 1.0, 2.0, .18), MAT.dark));
  for (let i = 0; i < 6; i++) g.add(mesh(new T.BoxGeometry(.14, .03, 1.2), MAT.dark2, -1.25 + i * .5, .52, -.1));
  for (let i = 0; i < 4; i++) addLed(g, -1.2 + i * .28, .24, 1.04, LED[i % 3], leds);
  for (let i = 0; i < 4; i++) g.add(mesh(new T.BoxGeometry(.2, .14, .06), MAT.dark2, -1.25 + i * .26, -.22, 1.04));
  g.add(mesh(new T.BoxGeometry(.6, .05, .05), MAT.metal, 1.1, -.22, 1.05));
  [-1, 1].forEach(s => {
    const a = mesh(new T.CylinderGeometry(.04, .05, 2.2, 12), MAT.metal, s * 1.1, 1.5, -.5);
    a.rotation.z = -s * .28; a.rotation.x = .12; g.add(a);
    const tip = mesh(new T.SphereGeometry(.09, 12, 10), ledMat(0x00f0ff), s * 1.4, 2.56, -.5);
    g.add(tip); leds.push(tip);
  });
  for (let i = 0; i < 3; i++) {
    const r = new T.Mesh(new T.RingGeometry(.9, 1, 48), new T.MeshBasicMaterial({ color: 0x00f0ff, transparent: true, opacity: .5, side: T.DoubleSide, depthWrite: false }));
    r.position.set(0, 1.25, 1.3); g.add(r); waves.push(r);
  }
  g.userData = { leds, waves };
  return g;
}

function sw(ports) {
  const g = new T.Group(), leds = [], w = Math.max(3.2, ports * .36 + .8);
  g.add(mesh(roundedBox(w, .55, 2.0, .08), MAT.dark));
  const step = (w - .8) / ports;
  for (let i = 0; i < ports; i++) {
    const x = -w / 2 + .4 + step * (i + .5);
    g.add(mesh(new T.BoxGeometry(.22, .18, .08), MAT.dark2, x, -.06, 1.04));
    addLed(g, x, .2, 1.04, LED[i % 3], leds);
  }
  g.userData = { leds, waves: [] };
  return g;
}

function rack() {
  const g = new T.Group(), leds = [];
  [-1.45, 1.45].forEach(x => g.add(mesh(new T.BoxGeometry(.12, 2.8, .12), MAT.metal, x, 0, .9)));
  for (let u = 0; u < 4; u++) {
    const y = 1.0 - u * .66;
    g.add(mesh(roundedBox(2.6, .5, 1.8, .05), MAT.dark, 0, y, 0));
    g.add(mesh(new T.BoxGeometry(2.2, .34, .05), MAT.dark2, 0, y, .92));
    for (let b = 0; b < 4; b++) g.add(mesh(new T.BoxGeometry(.28, .08, .05), MAT.metal, -.75 + b * .5, y - .06, .97));
    addLed(g, 1.1, y + .1, .97, LED[u % 3], leds);
    addLed(g, 1.1, y - .1, .97, 0x00f0ff, leds);
  }
  g.userData = { leds, waves: [] };
  return g;
}

function nic() {
  const g = new T.Group(), leds = [];
  g.add(mesh(new T.BoxGeometry(3.2, 2.0, .14), MAT.pcb));
  for (let i = 0; i < 14; i++) g.add(mesh(new T.BoxGeometry(.1, .3, .06), MAT.gold, -1.4 + i * .2, -1.1, .04));
  g.add(mesh(new T.BoxGeometry(.8, .8, .1), MAT.dark2, .2, .15, .1));
  g.add(mesh(new T.BoxGeometry(.1, 2.2, .3), MAT.metal, -1.7, 0, .05));
  g.add(mesh(roundedBox(.9, .75, .8, .05), MAT.dark2, 1.1, .35, .4));
  addLed(g, 1.0, .65, .8, LED[0], leds);
  addLed(g, 1.3, .65, .8, LED[1], leds);
  g.userData = { leds, waves: [] };
  return g;
}

function gateway() {
  const g = new T.Group(), leds = [];
  g.add(mesh(roundedBox(1.3, 1.6, 1.4, .12), MAT.dark, -1.7, 0, 0));
  g.add(mesh(roundedBox(1.3, 1.6, 1.4, .12), MAT.dark, 1.7, 0, 0));
  g.add(mesh(new T.BoxGeometry(2.1, .14, .14), new T.MeshStandardMaterial({ color: 0x00f0ff, emissive: 0x00e5ff, emissiveIntensity: 1, roughness: .3 }), 0, 0, 0));
  [-1.7, 1.7].forEach(x => { for (let i = 0; i < 2; i++) g.add(mesh(new T.BoxGeometry(.5, .22, .08), MAT.metal, x, -.3 + i * .6, .72)); });
  addLed(g, -1.7, .6, .75, LED[0], leds); addLed(g, 1.7, .6, .75, LED[2], leds);
  g.userData = { leds, waves: [] };
  return g;
}

/* ---------- кабели ---------- */
const CAB_KIND = ['utp', 'coax', 'coax', 'fiber', 'fiber'];
function cable(kind, L) {
  const g = new T.Group(), half = L / 2, pulses = [];
  const A = new T.Vector3(-half, 0, 0), B = new T.Vector3(half, 0, 0), line = new T.LineCurve3(A, B);
  const jm = kind === 'fiber' ? new T.MeshStandardMaterial({ color: 0x2a3a66, roughness: .15, transparent: true, opacity: .14, depthWrite: false }) : MAT.jacket;
  g.add(mesh(new T.TubeGeometry(line, 64, .34, 20, false), jm));
  if (kind === 'fiber') g.add(mesh(new T.TubeGeometry(line, 64, .2, 16, false), new T.MeshStandardMaterial({ color: 0x9fd8ff, transparent: true, opacity: .18, roughness: .1, depthWrite: false })));
  const endCaps = [-half - .45, half + .45];
  if (kind === 'utp') {
    const cols = [0xff8a3d, 0x3dff8a, 0x3d8aff, 0xc9a06a];
    cols.forEach((c, i) => {
      const pts = [];
      for (let s = 0; s <= 160; s++) { const u = s / 160, ph = u * Math.PI * 2 * 14 + i * Math.PI / 2; pts.push(new T.Vector3(-half + L * u, .13 * Math.cos(ph), .13 * Math.sin(ph))); }
      g.add(mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 220, .03, 8, false), new T.MeshStandardMaterial({ color: c, roughness: .4 })));
    });
    endCaps.forEach(x => g.add(mesh(roundedBox(.7, .5, .6, .06), MAT.dark2, x, 0, 0)));
    endCaps.forEach(x => [-.14, -.05, .05, .14].forEach(y => g.add(mesh(new T.BoxGeometry(.05, .05, .05), MAT.gold, x + (x < 0 ? -.25 : .25), y, 0))));
  } else if (kind === 'coax') {
    g.add(mesh(new T.TubeGeometry(line, 64, .2, 20, false), MAT.cream));
    g.add(mesh(new T.TubeGeometry(line, 64, .3, 20, false), new T.MeshStandardMaterial({ color: 0x9aa6c0, roughness: .3, metalness: .9, transparent: true, opacity: .35 })));
    g.add(mesh(new T.TubeGeometry(line, 64, .07, 16, false), MAT.gold));
    endCaps.forEach(x => g.add(mesh(new T.CylinderGeometry(.34, .34, .6, 20), MAT.metal, x, 0, 0).rotateZ(Math.PI / 2)));
  } else {
    g.add(mesh(new T.TubeGeometry(line, 64, .14, 16, false), new T.MeshStandardMaterial({ color: 0x00f0ff, emissive: 0x00e5ff, emissiveIntensity: 1.1, transparent: true, opacity: .95 })));
    endCaps.forEach(x => g.add(mesh(new T.CylinderGeometry(.22, .22, .6, 20), MAT.metal, x, 0, 0).rotateZ(Math.PI / 2)));
  }
  const n = kind === 'fiber' ? 6 : 4;
  for (let i = 0; i < n; i++) {
    const c = kind === 'fiber' ? (i % 2 ? 0xffb020 : 0x00f0ff) : 0x00f0ff;
    const m = new T.Mesh(new T.SphereGeometry(kind === 'fiber' ? .1 : .12, 12, 10), new T.MeshBasicMaterial({ color: c, transparent: true, opacity: 1, depthWrite: false }));
    g.add(m); pulses.push({ m, u: i / n, speed: .22 });
  }
  g.userData = { pulses, line, copper: kind === 'utp' || kind === 'coax' };
  return g;
}

/* ---------- сцены ---------- */
function lights(s) {
  s.add(new T.HemisphereLight(0x9fb6ff, 0x05060d, .7));
  const k = new T.DirectionalLight(0xffffff, .9); k.position.set(3, 5, 6); s.add(k);
  const c = new T.PointLight(0x00f0ff, 1.4, 30); c.position.set(-4, 2, 4); s.add(c);
  const m = new T.PointLight(0xff2bd6, 1.1, 30); m.position.set(4, -2, 4); s.add(m);
}
function view(id, z) {
  const canvas = document.getElementById(id);
  const r = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
  r.setPixelRatio(1); r.setSize(canvas.width, canvas.height, false);
  const s = new T.Scene(), cam = new T.PerspectiveCamera(32, canvas.width / canvas.height, .1, 100);
  cam.position.set(0, .6, z); cam.lookAt(0, 0, 0); lights(s);
  const group = new T.Group(); s.add(group);
  return { r, s, cam, group, slot: null };
}

const devView = view('dev3d', 9.6);
const cabView = view('cab3d', 9);
const DEV_MODEL = [() => sw(2), () => sw(4), () => sw(8), router, gateway, nic];
const CAB_LEN = [100, 185, 500, 2000, 10000];

function swap(v, obj) { if (v.slot) v.group.remove(v.slot); v.slot = obj; v.group.add(obj); }

function setDevice(k) { swap(devView, DEV_MODEL[k]()); }
function setCable(k) {
  const frac = Math.log10(CAB_LEN[k]) / Math.log10(10000), L = 3 + 7 * frac;
  swap(cabView, cable(CAB_KIND[k], L));
  cabView.cam.position.z = 5 + L * .66;
}

function blink(list, t) { list.forEach((m, i) => { m.material.emissiveIntensity = .35 + .9 * (.5 + .5 * Math.sin(t * 3 + i * 1.3)); }); }

function update(slide, t) {
  if (slide === 4 && devView.slot) {
    const o = devView.slot.userData;
    devView.group.rotation.y = Math.sin(t * .35) * .6;
    devView.group.rotation.x = .12 + Math.sin(t * .5) * .04;
    if (o.leds) blink(o.leds, t);
    o.waves.forEach((r, i) => { const p = (t * .4 + i / 3) % 1; r.scale.setScalar(.5 + p * .9); r.material.opacity = (1 - p) * .5; });
    devView.r.render(devView.s, devView.cam);
  }
  if (slide === 5 && cabView.slot) {
    const o = cabView.slot.userData;
    cabView.group.rotation.y = Math.sin(t * .25) * .25;
    o.pulses.forEach(p => {
      p.u = (p.u + .004) % 1;
      p.m.position.copy(o.line.getPointAt(p.u));
      if (o.copper) p.m.material.opacity = 1 - p.u * .85; // медь: сигнал слабеет по длине
    });
    cabView.r.render(cabView.s, cabView.cam);
  }
}

setDevice(0);
setCable(0);
window.Scene3D = { setDevice, setCable, update };
})();
