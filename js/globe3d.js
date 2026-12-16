/* Земной шар на Three.js r128 (локальная копия).
   Рельеф: точки по упрощённым контурам материков; маршруты: дуги над поверхностью; сигналы: бегущие точки.
   Без WebGL или без холста #globe3d модуль не активен, и слайды используют 2D-версию. */
(() => {
'use strict';
const T = window.THREE;
const cv = document.getElementById('globe3d');

function hasGL() {
  try { const c = document.createElement('canvas'); return !!(window.WebGLRenderingContext && (c.getContext('webgl') || c.getContext('experimental-webgl'))); }
  catch (e) { return false; }
}
if (!T || !cv || !hasGL()) { window.Globe3D = null; return; }

const R = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true });
R.setPixelRatio(1);
R.setSize(cv.width, cv.height, false);
const S = new T.Scene();
const cam = new T.PerspectiveCamera(30, cv.width / cv.height, .1, 100);
cam.position.set(0, .3, 6.6); cam.lookAt(0, 0, 0);
const G = new T.Group(); S.add(G);
S.add(new T.AmbientLight(0x3a4560, .8));
const sun = new T.DirectionalLight(0xcfeeff, 1.15); sun.position.set(4, 3, 5); S.add(sun);
const rim = new T.PointLight(0xff2bd6, 1.1, 22); rim.position.set(-4.5, -1.5, -3); S.add(rim);

/* упрощённые контуры материков: [долгота, широта] */
const LAND = [
  [[-168,66],[-140,70],[-110,73],[-85,72],[-70,60],[-56,52],[-66,44],[-76,35],[-81,25],[-97,26],[-98,19],[-88,16],[-83,9],[-77,8],[-80,0],[-90,0],[-110,22],[-118,33],[-124,40],[-130,54],[-150,60],[-165,60]],
  [[-55,60],[-42,60],[-22,68],[-28,83],[-60,82],[-72,77]],
  [[-80,10],[-62,11],[-50,0],[-35,-6],[-40,-22],[-55,-34],[-68,-52],[-74,-50],[-72,-30],[-70,-18],[-81,-5]],
  [[-10,36],[-9,44],[-2,48],[4,52],[8,57],[5,62],[15,70],[28,71],[40,67],[60,69],[80,73],[110,77],[140,72],[160,70],[178,66],[160,60],[140,55],[135,44],[128,38],[122,30],[120,22],[108,20],[106,10],[100,4],[100,14],[96,18],[90,22],[80,15],[72,20],[66,25],[58,25],[50,30],[38,35],[35,28],[30,36],[26,40],[20,40],[12,44],[3,43],[-5,36]],
  [[-17,21],[-9,30],[-5,36],[10,37],[20,31],[32,31],[35,22],[43,12],[51,12],[42,-2],[40,-15],[35,-25],[27,-34],[18,-34],[12,-18],[13,-5],[9,4],[-8,5],[-17,14]],
  [[114,-22],[122,-18],[131,-12],[142,-11],[146,-19],[153,-27],[150,-37],[141,-38],[131,-31],[117,-35]],
  [[44,-13],[50,-15],[49,-25],[44,-24]],
  [[130,31],[141,36],[145,44],[141,42],[130,33]]
];
const vec = (lon, lat, r) => {
  const phi = (90 - lat) * Math.PI / 180, th = (lon + 180) * Math.PI / 180;
  return new T.Vector3(-r * Math.sin(phi) * Math.cos(th), r * Math.cos(phi), r * Math.sin(phi) * Math.sin(th));
};
function inPoly(x, y, poly) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c;
  }
  return c;
}
const isLand = (lon, lat) => LAND.some(p => inPoly(lon, lat, p));

/* 1. океан: тёмная сфера, которая скрывает заднюю часть точек */
G.add(new T.Mesh(new T.SphereGeometry(.996, 64, 48), new T.MeshStandardMaterial({ color: 0x060b18, roughness: .9, metalness: 0 })));

/* 2. точечный рельеф суши */
const pts = [];
for (let lat = -58; lat <= 80; lat += 1.6) {
  const step = Math.min(4, 1.6 / Math.max(.25, Math.cos(lat * Math.PI / 180)));
  for (let lon = -180; lon < 180; lon += step) {
    if (isLand(lon, lat)) { const v = vec(lon, lat, 1.004); pts.push(v.x, v.y, v.z); }
  }
}
const dotGeo = new T.BufferGeometry();
dotGeo.setAttribute('position', new T.Float32BufferAttribute(pts, 3));
G.add(new T.Points(dotGeo, new T.PointsMaterial({ color: 0x7fe9ff, size: .02, transparent: true, opacity: .85, depthWrite: false })));

/* 3. координатная сетка: меридианы и параллели */
const grid = [];
for (let lat = -60; lat <= 60; lat += 30) for (let lon = 0; lon < 360; lon += 6) {
  const a = vec(lon, lat, 1.001), b = vec(lon + 6, lat, 1.001); grid.push(a.x, a.y, a.z, b.x, b.y, b.z);
}
for (let lon = 0; lon < 360; lon += 30) for (let lat = -84; lat < 84; lat += 6) {
  const a = vec(lon, lat, 1.001), b = vec(lon, lat + 6, 1.001); grid.push(a.x, a.y, a.z, b.x, b.y, b.z);
}
const gridGeo = new T.BufferGeometry();
gridGeo.setAttribute('position', new T.Float32BufferAttribute(grid, 3));
G.add(new T.LineSegments(gridGeo, new T.LineBasicMaterial({ color: 0x00f0ff, transparent: true, opacity: .1 })));

/* 4. атмосфера: внешняя сфера с обратными гранями даёт мягкое свечение по краю */
G.add(new T.Mesh(new T.SphereGeometry(1.13, 64, 48), new T.MeshBasicMaterial({ color: 0x2fd8ff, transparent: true, opacity: .07, side: T.BackSide, depthWrite: false, blending: T.AdditiveBlending })));

/* 5. города и маршруты: [долгота, широта] */
const CITY = [[-0.1,51.5],[-74,40.7],[-46.6,-23.5],[31.2,30],[72.9,19],[116.4,39.9],[139.7,35.7],[151.2,-33.9],[18.4,-33.9],[37.6,55.7],[-122.4,37.8],[-0.2,5.6]];
/* [город A, город B, основной маршрут 1 / вторичный 0] */
const ROUTE = [[0,1,1],[1,2,1],[0,3,1],[3,4,1],[4,5,1],[5,6,1],[6,7,1],[7,4,0],[0,9,0],[9,5,1],[3,8,0],[8,7,0],[10,1,1],[10,6,1],[2,8,0],[11,3,0]];
const cityGeo = new T.SphereGeometry(.024, 12, 10), haloGeo = new T.SphereGeometry(.07, 16, 12);
const cityMat = new T.MeshBasicMaterial({ color: 0x00f0ff }), haloMat = new T.MeshBasicMaterial({ color: 0x00f0ff, transparent: true, opacity: .14, depthWrite: false });
CITY.forEach(([lon, lat]) => {
  const p = vec(lon, lat, 1.01);
  const c = new T.Mesh(cityGeo, cityMat); c.position.copy(p); G.add(c);
  const h = new T.Mesh(haloGeo, haloMat); h.position.copy(p); G.add(h);
});
const sig = [];
const sigMatA = new T.MeshBasicMaterial({ color: 0xff2bd6 }), sigMatB = new T.MeshBasicMaterial({ color: 0x00f0ff });
const sigGeo = new T.SphereGeometry(.018, 10, 8);
ROUTE.forEach(([a, b, major]) => {
  const A = vec(CITY[a][0], CITY[a][1], 1.01), B = vec(CITY[b][0], CITY[b][1], 1.01);
  const mid = A.clone().add(B).multiplyScalar(.5).normalize();
  const h = .12 + A.angleTo(B) * .22;
  const curve = new T.QuadraticBezierCurve3(A, mid.multiplyScalar(1 + h * 2.2), B);
  const geo = new T.BufferGeometry().setFromPoints(curve.getPoints(72));
  G.add(new T.Line(geo, new T.LineBasicMaterial({ color: 0x00f0ff, transparent: true, opacity: major ? .55 : .2 })));
  const n = major ? 2 : 1;
  for (let k = 0; k < n; k++) {
    const m = new T.Mesh(sigGeo, k ? sigMatA : sigMatB); G.add(m);
    sig.push({ m, c: curve, u0: Math.random(), sp: .05 + Math.random() * .035 });
  }
});

/* 6. анимация. Глобус виден только на слайдах 8 и 9, иначе холст очищается один раз. */
let cleared = true;
function update(slide, t) {
  if (slide !== 8 && slide !== 9) {
    if (!cleared) { R.clear(); cleared = true; }
    return;
  }
  cleared = false;
  if (slide === 8) { G.position.set(1.5, -.05, 0); G.scale.setScalar(.85); cam.position.z = 6.6; }
  else { G.position.set(0, 0, 0); G.scale.setScalar(1.12); cam.position.z = 6.0; }
  G.rotation.set(.28, t * .05, 0);
  sig.forEach(s => { const u = (s.u0 + t * s.sp) % 1; s.m.position.copy(s.c.getPointAt(u)); });
  R.render(S, cam);
}
window.Globe3D = { update };
})();
