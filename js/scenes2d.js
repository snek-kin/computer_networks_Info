/* Canvas 2D сцены: передача файла по пакетам и клиент-серверный обмен.
   Логические координаты 1200x560. Каждая сцена — отдельная функция, цикл задаётся временем t. */
(() => {
'use strict';
const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, u) => a + (b - a) * u;

/* точка на ломаной линии с равномерной по длине скоростью */
function alongPath(pts, u) {
  const L = [0];
  for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const s = clamp(u, 0, 1) * L[L.length - 1];
  let i = 1; while (i < L.length - 1 && L[i] < s) i++;
  const f = (s - L[i - 1]) / ((L[i] - L[i - 1]) || 1);
  return [lerp(pts[i - 1][0], pts[i][0], f), lerp(pts[i - 1][1], pts[i][1], f)];
}
function rr(g, x, y, w, h, r) {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}
function label(g, text, x, y, color, size = 24, weight = 600) {
  g.fillStyle = color; g.font = `${weight} ${size}px "Space Grotesk", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, x, y);
}
function device(g, x, y, w, h, c, text, alpha = 1) {
  g.save(); g.globalAlpha = alpha; rr(g, x, y, w, h, 14);
  g.fillStyle = '#0b0f22'; g.fill(); g.strokeStyle = c; g.lineWidth = 3; g.shadowColor = c; g.shadowBlur = 16; g.stroke(); g.shadowBlur = 0;
  if (text) label(g, text, x + w / 2, y + h / 2, '#e8f7ff', 24);
  g.restore();
}
function pill(g, text, x, y, color, alpha = 1) {
  g.save(); g.globalAlpha = alpha; g.font = '700 22px Orbitron, sans-serif';
  const w = g.measureText(text).width + 30;
  rr(g, x - w / 2, y - 19, w, 38, 19); g.fillStyle = '#05060d'; g.fill(); g.strokeStyle = color; g.lineWidth = 2.5; g.shadowColor = color; g.shadowBlur = 14; g.stroke(); g.shadowBlur = 0;
  g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, x, y + 1);
  g.restore();
}
function docIcon(g, cx, cy, w, h, alpha, filled, color) {
  g.save(); g.globalAlpha = alpha;
  const x = cx - w / 2, y = cy - h / 2;
  rr(g, x, y, w, h, 10); g.fillStyle = 'rgba(12,18,40,.95)'; g.fill(); g.strokeStyle = '#00f0ff'; g.lineWidth = 3; g.stroke();
  const n = filled.length, gap = (h - 60) / (n - 1 || 1);
  for (let i = 0; i < n; i++) {
    g.fillStyle = filled[i] ? color : 'rgba(0,240,255,.18)';
    g.fillRect(x + 18, y + 30 + i * gap, w * (i % 3 === 2 ? .45 : .7) - 18, 9);
  }
  g.restore();
}
function link(g, pts, c, dashed) {
  g.save(); g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
  g.setLineDash(dashed ? [10, 12] : []); g.strokeStyle = c; g.lineWidth = 3; g.stroke(); g.restore();
}

/* ============ СЦЕНА 1: ФАЙЛ → ПАКЕТЫ → ПОЛУЧАТЕЛЬ ============ */
const FS_L = 8.5;
const FS_PK = [0, 1, 2, 3, 4].map(i => ({
  d: 2.2 + i * .2, dur: [2.4, 1.9, 2.6, 1.7, 2.4][i], y: 170 + i * 60, node: i % 2 ? 420 : 140,
  c: i % 2 ? '#b6ff3b' : '#00f0ff'
}));
const FS_PHASE = [[0, 'Файл у отправителя'], [1, 'Файл делится на пакеты'], [2.2, 'Пакеты идут разными путями'], [5.2, 'Получатель собирает файл по номерам']];

function fileSplit(cv, t) {
  const g = cv.getContext('2d'), W = cv.width, H = cv.height;
  g.clearRect(0, 0, W, H);
  const tc = t % FS_L;

  // линии связи: отправитель → узлы → получатель
  const S = [300, 280], R = [960, 280];
  link(g, [S, [540, 140]], 'rgba(0,240,255,.35)', true); link(g, [S, [540, 420]], 'rgba(0,240,255,.35)', true);
  link(g, [[740, 140], R], 'rgba(0,240,255,.35)', true); link(g, [[740, 420], R], 'rgba(0,240,255,.35)', true);
  device(g, 540, 100, 200, 80, '#b6ff3b', 'Маршрутизатор');
  device(g, 540, 380, 200, 80, '#b6ff3b', 'Маршрутизатор');

  // отправитель: файл, который распадается на пакеты
  const senderAlpha = tc < 1 ? 1 : tc < 2.2 ? 1 - (tc - 1) / 1.2 : 0;
  docIcon(g, 175, 280, 130, 170, senderAlpha, [true, true, true, true, true], '#00f0ff');
  label(g, 'Отправитель', 175, 470, '#93a2c0', 24);

  // получатель: файл собирается по мере прихода пакетов
  const filled = FS_PK.map(p => tc >= p.d + p.dur);
  docIcon(g, 1040, 280, 140, 180, .9, filled, '#ff2bd6');
  label(g, 'Получатель', 1040, 470, '#93a2c0', 24);

  // пакеты
  FS_PK.forEach((p, i) => {
    if (tc < p.d) return;
    const u = (tc - p.d) / p.dur;
    if (u >= 1) return;
    const pos = alongPath([[175, 280], [370, p.y], [560 + 80, p.node], R], u);
    const a = u > .92 ? (1 - u) / .08 : 1;
    g.save(); g.globalAlpha = a; rr(g, pos[0] - 31, pos[1] - 20, 62, 40, 8);
    g.fillStyle = '#0b0f22'; g.fill(); g.strokeStyle = p.c; g.lineWidth = 3; g.shadowColor = p.c; g.shadowBlur = 16; g.stroke(); g.shadowBlur = 0;
    label(g, String(i + 1), pos[0], pos[1] + 1, p.c, 24, 700); g.restore();
  });

  // подпись текущей фазы
  let ph = FS_PHASE[0][1];
  FS_PHASE.forEach(([t0, txt]) => { if (tc >= t0) ph = txt; });
  label(g, ph, W / 2, 40, '#e8f7ff', 26, 700);
}

/* ============ СЦЕНА 2: КЛИЕНТ — СЕРВЕР ============ */
const CS_L = 7;
const CS_PHASE = [[0, '1 · Запрос'], [1.2, '2 · Обработка на сервере'], [2.4, '3 · Ответ'], [3.6, '4 · Страница на экране']];

function clientServer(cv, t) {
  const g = cv.getContext('2d'), W = cv.width;
  g.clearRect(0, 0, W, cv.height);
  const tc = t % CS_L;

  // браузер клиента
  const bx = 60, by = 90, bw = 380, bh = 340;
  rr(g, bx, by, bw, bh, 16); g.fillStyle = '#0b0f22'; g.fill(); g.strokeStyle = '#00f0ff'; g.lineWidth = 3; g.shadowColor = '#00f0ff'; g.shadowBlur = 16; g.stroke(); g.shadowBlur = 0;
  g.fillStyle = 'rgba(0,240,255,.12)'; g.fillRect(bx + 2, by + 2, bw - 4, 46);
  ['#ff2bd6', '#b6ff3b', '#00f0ff'].forEach((c, i) => { g.beginPath(); g.arc(bx + 26 + i * 22, by + 25, 6, 0, TAU); g.fillStyle = c; g.fill(); });
  rr(g, bx + 110, by + 12, bw - 130, 26, 13); g.fillStyle = '#05060d'; g.fill();
  label(g, 'univ.edu', bx + 110 + (bw - 130) / 2, by + 25, '#93a2c0', 18);
  // содержимое страницы: появляется после ответа сервера
  const rv = clamp((tc - 3.6) / 1.6, 0, 1);
  const reveal = (th, x, y, w, h, c) => { const a = clamp((rv - th) * 4, 0, 1); if (!a) return; g.save(); g.globalAlpha = a; rr(g, x, y, w, h, 8); g.fillStyle = c; g.fill(); g.restore(); };
  reveal(0, bx + 24, by + 70, bw - 48, 46, 'rgba(255,43,214,.85)');
  [0, 1, 2].forEach(i => reveal(.25 + i * .1, bx + 24, by + 136 + i * 26, bw - 48 - i * 60, 12, 'rgba(0,240,255,.45)'));
  reveal(.6, bx + 24, by + 230, bw - 48, 84, 'rgba(182,255,59,.35)');
  label(g, 'Клиент', bx + bw / 2, by + bh + 36, '#93a2c0', 24);

  // сервер
  const sx = 760, sy = 110, sw = 380, sh = 300;
  const busy = tc >= 1.2 && tc < 2.4;
  device(g, sx, sy, sw, sh, '#ff2bd6', null, 1);
  for (let u = 0; u < 4; u++) {
    const y = sy + 30 + u * 62;
    g.fillStyle = 'rgba(255,43,214,.12)'; g.fillRect(sx + 26, y, sw - 52, 46);
    const on = busy ? (Math.sin(tc * 14 + u * 1.7) > 0) : u % 2 === 0;
    g.beginPath(); g.arc(sx + sw - 46, y + 23, 7, 0, TAU); g.fillStyle = on ? '#b6ff3b' : '#26304d'; g.fill();
  }
  label(g, 'Сервер', sx + sw / 2, sy + sh + 36, '#93a2c0', 24);
  if (busy) label(g, 'обрабатывает запрос', sx + sw / 2, sy + sh + 70, '#ff2bd6', 20, 600);

  // запрос (голубой) и ответ (малиновый) — разные стили
  const lineY = 250;
  link(g, [[bx + bw, lineY], [sx, lineY]], 'rgba(0,240,255,.25)', true);
  link(g, [[sx, lineY + 60], [bx + bw, lineY + 60]], 'rgba(255,43,214,.25)', true);
  if (tc < 1.2) {
    const u = tc / 1.2, x = lerp(bx + bw + 10, sx - 10, u);
    pill(g, 'GET /index.html', x, lineY - 36, '#00f0ff');
    g.beginPath(); g.moveTo(x - 10, lineY - 12); g.lineTo(x + 10, lineY); g.lineTo(x - 10, lineY + 12); g.closePath(); g.fillStyle = '#00f0ff'; g.fill();
  }
  if (tc >= 2.4 && tc < 3.6) {
    const u = (tc - 2.4) / 1.2, x = lerp(sx - 10, bx + bw + 10, u);
    pill(g, 'HTML-страница', x, lineY + 96, '#ff2bd6');
    g.beginPath(); g.moveTo(x + 10, lineY + 72); g.lineTo(x - 10, lineY + 60); g.lineTo(x + 10, lineY + 48); g.closePath(); g.fillStyle = '#ff2bd6'; g.fill();
  }

  let ph = CS_PHASE[0][1];
  CS_PHASE.forEach(([t0, txt]) => { if (tc >= t0) ph = txt; });
  label(g, ph, W / 2, 40, '#e8f7ff', 26, 700);
}

window.Scenes2D = { fileSplit, clientServer };
})();
