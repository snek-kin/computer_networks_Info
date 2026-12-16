/* Компьютерные сети — V2. Без внешних зависимостей. Все координаты сцены — 1920x1080. */
(() => {
'use strict';

const $ = s => document.querySelector(s);
const $$ = s => Array.from(document.querySelectorAll(s));
const TAU = Math.PI * 2;
const rnd = (a, b) => a + Math.random() * (b - a);
const rgba = (h, a) => { const n = parseInt(h.slice(1), 16); return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`; };
const setTxt = (s, t) => { $(s).textContent = t; };
const setRL = (s, t) => { const el = $(s); el.style.display = t ? '' : 'none'; el.innerHTML = t ? '<b>В РЕАЛЬНОЙ ЖИЗНИ</b>' + t : ''; };
const stage = $('#stage'), slides = $$('.slide'), N = slides.length;
const bg = $('#bg'), bx = bg.getContext('2d');

/* Акценты и тип фона для каждого слайда: у каждого своя визуальная сцена */
const ACC = [['#00f0ff','#ff2bd6'],['#ff2bd6','#00f0ff'],['#9d4dff','#00f0ff'],['#00f0ff','#9d4dff'],['#ff2bd6','#b6ff3b'],['#ffb020','#00f0ff'],['#b6ff3b','#ff2bd6'],['#00f0ff','#b6ff3b'],['#9d4dff','#00f0ff'],['#ff2bd6','#00f0ff']];
const KIND = ['nodes','hub','zones','grid','pcb','fiber','grid','stars','globe','thanks'];
const VEIL = { nodes: .35, grid: .25, pcb: .25, fiber: .25, stars: .2 };
const STATE = { type: 0, hub: -1 };
let cur = 0;

/* ================= ДАННЫЕ ================= */
const TYPES = [
  { tab: 'ЛВС · LAN', sub: 'одно здание', name: 'ЛВС — локальная сеть (LAN)',
    d: 'Компьютеры в одном здании или помещении. Общий сервер, принтер, быстрая связь на коротких расстояниях.',
    rl: 'Компьютерный класс в университете: все ПК соединены в одну сеть и видят общий принтер.' },
  { tab: 'РВС · MAN', sub: 'город, регион', name: 'РВС — региональная сеть (MAN)',
    d: 'Соединяет здания одного города или региона: офисы, филиалы, отделения. Обычно линии предоставляет провайдер.',
    rl: 'Сеть банка: отделения в разных районах города работают с одной базой счетов.' },
  { tab: 'Internet · WAN', sub: 'страны и континенты', name: 'Глобальная сеть (WAN), в т. ч. Internet',
    d: 'Связывает сети по всей планете: огромные расстояния, длинные линии, в том числе подводные оптоволоконные кабели.',
    rl: 'Переписка с другом в другой стране: письмо проходит через сети разных операторов.' }
];

const circ = (n, cx, cy, rx, ry) => Array.from({ length: n }, (_, i) => { const a = -Math.PI / 2 + i * TAU / n; return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)]; });
const pairs = n => { const r = []; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) r.push([i, j]); return r; };
const ringE = n => Array.from({ length: n }, (_, i) => [i, (i + 1) % n]);
const TOPO = [
  { tab: 'Шина', name: 'Шина (bus)', hub: '', P: [[120,310],[360,310],[600,310],[840,310],[1080,310]], E: [[0,1],[1,2],[2,3],[3,4]],
    d: 'Все компьютеры подключены к одному кабелю (сегменту). Сигнал получают все, принимает только адресат. Терминаторы на концах гасят сигнал. Обрыв кабеля останавливает сеть.',
    rl: 'Первые офисные сети строились на одном коаксиальном кабеле. Один разрыв — и сеть «падает» целиком.' },
  { tab: 'Звезда', name: 'Звезда (star)', hub: 'Концентратор', P: [[600,310], ...circ(6, 600, 310, 400, 220)], E: [[0,1],[0,2],[0,3],[0,4],[0,5],[0,6]],
    d: 'Все компьютеры подключены к центральному узлу, управление централизовано. Если выйдет из строя один компьютер, пострадает только он. Если выйдет из строя центр, остановится вся сеть.',
    rl: 'Классный кабинет: все компьютеры подключены к одному коммутатору. Обрыв одного кабеля не мешает остальным.' },
  { tab: 'Кольцо', name: 'Кольцо (ring)', hub: '', P: circ(6, 600, 310, 420, 230), E: ringE(6),
    d: 'Кабель замкнут в кольцо. Каждый компьютер работает как репитер и передаёт сигнал дальше. Данные идут по маркеру: отправляет тот, кто его получил. Отказ одного компьютера останавливает кольцо.',
    rl: 'Маркерные кольца (Token Ring) были популярны в офисах прошлого: маркер передаётся по кругу.' },
  { tab: 'Дерево', name: 'Дерево (tree)', hub: 'Главный', P: [[600,95],[360,255],[840,255],[220,430],[480,430],[720,430],[980,430]], E: [[0,1],[0,2],[1,3],[1,4],[2,5],[2,6]],
    d: 'Есть «главный» компьютер, которому подчинены компьютеры следующего уровня, и так далее. Иерархическая структура, похожая на схему подчинения в компании.',
    rl: 'Структура школы: директор → завучи → учителя. Сети тоже строятся от главного узла к подчинённым.' },
  { tab: 'Полносвязная', name: 'Полносвязная (mesh)', hub: '', P: circ(6, 600, 310, 420, 230), E: pairs(6),
    d: 'Каждый компьютер связан напрямую с каждым. Связей много, зато отказ одной линии почти не мешает работе. Строить такую сеть дорого, поэтому её применяют точечно.',
    rl: 'Крупные узлы интернета связаны несколькими путями. Если один путь сломан, трафик идёт по другому.' }
];

const DEVS = [
  { tab: 'Повторитель', lvl: 'Физический уровень', name: 'Повторитель (repeater)',
    d: 'Усиливает сигнал, который затухает на длинном кабеле. Не требует программ и не разбирает адреса: просто передаёт сигнал дальше.',
    rl: 'Удлинитель для большого здания: сигнал восстанавливается, и кабель может тянуться дальше.',
    cfg: { n: { A: { x: 170, y: 360, k: 'box', l: 'ПК-1' }, R: { x: 600, y: 360, k: 'box', w: 210, h: 120, c: '#b6ff3b', l: 'Повторитель' }, B: { x: 1030, y: 360, k: 'box', l: 'ПК-2' } },
      links: [['A','R'],['R','B']], pulses: [{ r: ['A','R','B'], d: 0, u: 3 }, { r: ['B','R','A'], d: 3, u: 3, c: '#b6ff3b' }], L: 6 } },
  { tab: 'Мост', lvl: 'Канальный уровень', name: 'Мост (bridge)',
    d: 'Соединяет два сегмента сети. Пропускает кадр в другой сегмент только тогда, когда адресат находится там. Трафик внутри сегмента остаётся внутри.',
    rl: 'Два отдела на разных этажах, у каждого свой сегмент. Мост связывает их и не пускает лишний трафик друг к другу.',
    cfg: { n: { P1: { x: 170, y: 220, k: 'box', l: 'ПК-A' }, P2: { x: 170, y: 500, k: 'box', l: 'ПК-B' }, Br: { x: 600, y: 360, k: 'box', w: 200, h: 130, c: '#9d4dff', l: 'Мост' }, P3: { x: 1030, y: 220, k: 'box', l: 'ПК-C' }, P4: { x: 1030, y: 500, k: 'box', l: 'ПК-D' } },
      links: [['P1','Br'],['P2','Br'],['Br','P3'],['Br','P4']], pulses: [{ r: ['P1','Br','P3'], d: 0, u: 3 }, { r: ['P2','Br','P4'], d: 3, u: 3, c: '#9d4dff' }], L: 6 } },
  { tab: 'Коммутатор', lvl: 'Канальный уровень', name: 'Коммутатор (switch)',
    d: 'Многопортовый мост: соединяет устройства звездой и отправляет кадр только на порт получателя. Концентратор (хаб) рассылает данные на все порты. Коммутатор работает внутри сети, маршрутизатор — между сетями.',
    rl: 'Офис на 15 компьютеров: все ПК подключены к коммутатору, и обмен между двумя не загружает остальных.',
    cfg: { n: { Sw: { x: 600, y: 360, k: 'box', w: 280, h: 120, c: '#ff2bd6', l: 'Коммутатор' }, c1: { x: 170, y: 150, k: 'box', l: 'ПК-1' }, c2: { x: 170, y: 360, k: 'box', l: 'ПК-2' }, c3: { x: 170, y: 570, k: 'box', l: 'ПК-3' }, c4: { x: 1030, y: 150, k: 'box', l: 'ПК-4' }, c5: { x: 1030, y: 360, k: 'box', l: 'ПК-5' }, c6: { x: 1030, y: 570, k: 'box', l: 'ПК-6' } },
      links: [['c1','Sw'],['c2','Sw'],['c3','Sw'],['c4','Sw'],['c5','Sw'],['c6','Sw']], pulses: [{ r: ['c1','Sw','c5'], d: 0, u: 2.6 }, { r: ['c3','Sw','c4'], d: 1.5, u: 2.6, c: '#b6ff3b' }], L: 6 } },
  { tab: 'Маршрутизатор', lvl: 'Сетевой уровень (IP)', name: 'Маршрутизатор (router)',
    d: 'Соединяет разные сети. Читает IP-адреса в пакете и выбирает путь по таблице маршрутизации.',
    rl: 'Домашний Wi-Fi: телефон, ноутбук и телевизор подключены к роутеру, который направляет их трафик в интернет. Внутри домашнего роутера обычно есть и коммутатор, и точка Wi-Fi.',
    cfg: { n: { L1: { x: 170, y: 200, k: 'box', l: 'Телефон' }, L2: { x: 170, y: 360, k: 'box', l: 'Ноутбук' }, L3: { x: 170, y: 520, k: 'box', l: 'Телевизор' }, Rt: { x: 600, y: 360, k: 'box', w: 240, h: 130, c: '#b6ff3b', l: 'Маршрутизатор' }, Net: { x: 1040, y: 360, k: 'cloud', w: 300, h: 220, c: '#9d4dff', l: 'Интернет' } },
      links: [['L1','Rt'],['L2','Rt'],['L3','Rt'],['Rt','Net']], pulses: [{ r: ['L2','Rt','Net'], d: 0, u: 3 }, { r: ['Net','Rt','L3'], d: 3, u: 3, c: '#b6ff3b' }], L: 6 } },
  { tab: 'Шлюз', lvl: 'Верхние уровни стека', name: 'Шлюз (gateway)',
    d: 'Соединяет системы с разными протоколами и переводит данные из одного формата в другой. Работает на самых высоких уровнях стека.',
    rl: 'Письмо из старой корпоративной почты уходит в почту другой системы: шлюз переводит его в понятный формат.',
    cfg: { n: { A: { x: 250, y: 360, k: 'box', w: 300, h: 190, l: 'Система А\nпротокол X' }, G: { x: 600, y: 360, k: 'box', w: 200, h: 130, c: '#ff2bd6', l: 'Шлюз' }, B: { x: 950, y: 360, k: 'box', w: 300, h: 190, l: 'Система B\nпротокол Y' } },
      links: [['A','G'],['G','B']], pulses: [{ r: ['A','G','B'], d: 0, u: 3, c: '#ff2bd6' }, { r: ['B','G','A'], d: 3, u: 3 }], L: 6 } },
  { tab: 'Сетевой адаптер', lvl: 'Компьютер ↔ сеть', name: 'Сетевой адаптер (NIC)',
    d: 'Сетевая карта или Wi-Fi-модуль. Вставляется в компьютер и служит посредником между ним и сетью. Без него компьютер не видит ни одной сети.',
    rl: 'Ноутбук без рабочего Wi-Fi-адаптера не подключается к Wi-Fi, даже если сеть рядом.',
    cfg: { n: { Pc: { x: 360, y: 360, k: 'box', w: 330, h: 340, l: 'Компьютер' }, NIC: { x: 610, y: 360, k: 'box', w: 100, h: 170, c: '#ff2bd6', l: 'NIC' }, Net: { x: 1040, y: 360, k: 'cloud', w: 260, h: 200, c: '#b6ff3b', l: 'Сеть' } },
      links: [['Pc','NIC'],['NIC','Net']], pulses: [{ r: ['Pc','NIC','Net'], d: 0, u: 3 }, { r: ['Net','NIC','Pc'], d: 3, u: 3, c: '#b6ff3b' }], L: 6 } }
];

const CABS = [
  { tab: 'Витая пара', name: 'Витая пара (UTP / STP)', len: 100, lab: 'до 100 м', fiber: false, col: '#00f0ff', sp: .22,
    d: 'Медные пары проводов с разъёмом RJ-45. Для Ethernet в кабеле 4 пары. Бывает неэкранированная (UTP) и экранированная (STP). Самый распространённый вариант в офисах.',
    rl: 'Кабель от розетки в стене до коммутатора на этаже. Поэтому такой участок не длиннее 100 м.' },
  { tab: 'Тонкий коаксиал', name: 'Тонкий коаксиал', len: 185, lab: 'до 185 м', fiber: false, col: '#00f0ff', sp: .22,
    d: 'Медный проводник в экранирующей оплётке, волновое сопротивление 50 Ом. Раньше использовался в Ethernet, сегодня почти вытеснен витой парой.',
    rl: 'Кабельное телевидение в домах до сих пор использует коаксиал, хотя стандарт другой.' },
  { tab: 'Толстый коаксиал', name: 'Толстый коаксиал', len: 500, lab: 'до 500 м', fiber: false, col: '#00f0ff', sp: .22,
    d: 'Толстый экранированный кабель («Yellow Ethernet»). Выдерживает большие расстояния, но тяжелее в прокладке.',
    rl: 'Магистраль между этажами здания в старых сетях.' },
  { tab: 'Оптика · многомод.', name: 'Оптика: многомодовое волокно', len: 2000, lab: 'до 2 км', fiber: true, col: '#ffb020', sp: .34,
    d: 'Свет идёт по стеклянному или пластиковому волокну несколькими путями. Сердцевина толще, установка проще. Подходит для здания и кампуса.',
    rl: 'Линия между корпусами университета. Данные передаются светом, поэтому электромагнитные помехи им не мешают.' },
  { tab: 'Оптика · одномод.', name: 'Оптика: одномодовое волокно', len: 10000, lab: 'до 10 км', fiber: true, col: '#ffb020', sp: .34,
    d: 'Очень тонкое волокно (около 8–10 мкм), свет идёт по одному пути. Самая большая дальность и скорость, но дороже и требует точной сварки.',
    rl: 'Линии между городами и подводные кабели, которые соединяют континенты.' }
];

/* Схемы для canvas-сцен: узлы в логических координатах 1200xN, маршруты — последовательности узлов */
const CIRC = { n: { A: { x: 130, y: 280, k: 'box', w: 200, l: 'Компьютер\nA' }, S1: { x: 430, y: 280, k: 'box', w: 200, h: 110, c: '#b6ff3b', l: 'Коммутатор' }, S2: { x: 770, y: 280, k: 'box', w: 200, h: 110, c: '#b6ff3b', l: 'Коммутатор' }, B: { x: 1070, y: 280, k: 'box', w: 200, l: 'Компьютер\nB' }, C: { x: 430, y: 80, k: 'box', w: 200, h: 90, c: '#ff2bd6', l: 'ПК C' }, D: { x: 770, y: 480, k: 'box', w: 200, h: 90, c: '#ff2bd6', l: 'ПК D' } },
  links: [['A','S1','res'],['S1','S2','res'],['S2','B','res'],['C','S1','bad'],['D','S2','bad']],
  pulses: [{ r: ['A','S1','S2','B'], d: 0, u: 2.9, c: '#b6ff3b', s: 14 }, { r: ['A','S1','S2','B'], d: 3, u: 2.9, c: '#b6ff3b', s: 14 }], L: 6 };
const PKT = { n: { A: { x: 130, y: 280, k: 'box', w: 200, h: 130, l: 'ПК A\n(документ)' }, X: { x: 520, y: 110, k: 'box', w: 200, h: 100, c: '#00f0ff', l: 'Коммутатор 1' }, Y: { x: 520, y: 450, k: 'box', w: 200, h: 100, c: '#00f0ff', l: 'Коммутатор 2' }, B: { x: 1070, y: 280, k: 'box', w: 200, h: 130, l: 'ПК B' } },
  links: [['A','X'],['A','Y'],['X','B'],['Y','B']],
  pulses: [{ r: ['A','X','B'], d: 0, u: 2.4, l: '1' }, { r: ['A','Y','B'], d: .4, u: 1.6, l: '2', c: '#b6ff3b' }, { r: ['A','X','B'], d: .8, u: 2.4, l: '3' }, { r: ['A','Y','B'], d: 1.2, u: 1.6, l: '4', c: '#b6ff3b' }, { r: ['A','X','B'], d: 1.6, u: 2.4, l: '5' }], L: 6 };
const P2P = { n: { P1: { x: 170, y: 170, k: 'box', l: 'Ноутбук 1' }, P2: { x: 1030, y: 170, k: 'box', l: 'Ноутбук 2' }, P3: { x: 170, y: 400, k: 'box', l: 'ПК 3' }, P4: { x: 1030, y: 400, k: 'box', l: 'ПК 4' } },
  links: [['P1','P2'],['P1','P3'],['P2','P4'],['P3','P4'],['P1','P4'],['P3','P2']],
  pulses: [{ r: ['P1','P4'], d: 0, u: 2.5, l: 'файл' }, { r: ['P3','P2'], d: 1.5, u: 2.5, l: 'файл', c: '#b6ff3b' }], L: 5 };
const CS = { n: { SRV: { x: 600, y: 280, k: 'box', w: 260, h: 160, c: '#ff2bd6', l: 'Сервер' }, C1: { x: 170, y: 110, k: 'box', l: 'Клиент 1' }, C2: { x: 170, y: 450, k: 'box', l: 'Клиент 2' }, C3: { x: 1030, y: 110, k: 'box', l: 'Клиент 3' }, C4: { x: 1030, y: 450, k: 'box', l: 'Клиент 4' } },
  links: [['C1','SRV'],['C2','SRV'],['C3','SRV'],['C4','SRV']],
  pulses: [{ r: ['C1','SRV'], d: 0, u: 1.3, l: 'запрос' }, { r: ['SRV','C1'], d: 1.5, u: 1.3, l: 'ответ', c: '#ff2bd6' }, { r: ['C4','SRV'], d: 2.6, u: 1.3, l: 'запрос' }, { r: ['SRV','C4'], d: 4.1, u: 1.3, l: 'ответ', c: '#ff2bd6' }], L: 6 };

/* ================= ФОН: отдельная сцена на каждый слайд ================= */
const NODES = Array.from({ length: 30 }, () => ({ x: rnd(60, 1860), y: rnd(60, 1020), vx: rnd(-.3, .3), vy: rnd(-.3, .3) }));
const STARS = Array.from({ length: 180 }, () => ({ x: rnd(0, 1920), y: rnd(0, 1080), z: rnd(.2, 1) }));
const CITIES = Array.from({ length: 12 }, () => [rnd(-55, 55), rnd(-180, 180)]);
const ARCS = [[0,5],[2,8],[3,10],[1,7],[4,9],[6,11],[5,2],[8,0]];

function sceneNodes(t, a, b) {
  NODES.forEach(n => { n.x += n.vx; n.y += n.vy; if (n.x < 40 || n.x > 1880) n.vx *= -1; if (n.y < 40 || n.y > 1040) n.vy *= -1; });
  const E = [];
  for (let i = 0; i < NODES.length; i++) for (let j = i + 1; j < NODES.length; j++) {
    const d = Math.hypot(NODES[i].x - NODES[j].x, NODES[i].y - NODES[j].y);
    if (d < 280) E.push([i, j, d]);
  }
  bx.lineWidth = 1.4;
  E.forEach(([i, j, d]) => { bx.beginPath(); bx.moveTo(NODES[i].x, NODES[i].y); bx.lineTo(NODES[j].x, NODES[j].y); bx.strokeStyle = rgba(a, .05 + .3 * (1 - d / 280)); bx.stroke(); });
  for (let k = 0; k < 24 && E.length; k++) {
    const [i, j] = E[(k * 5) % E.length], u = (t * .15 + k * .0417) % 1, A = NODES[i], B = NODES[j], c = k % 2 ? b : a;
    bx.beginPath(); bx.arc(A.x + (B.x - A.x) * u, A.y + (B.y - A.y) * u, 6, 0, TAU); bx.fillStyle = c; bx.shadowColor = c; bx.shadowBlur = 20; bx.fill(); bx.shadowBlur = 0;
  }
  NODES.forEach(n => { bx.beginPath(); bx.arc(n.x, n.y, 5, 0, TAU); bx.fillStyle = '#e8f7ff'; bx.fill(); });
}

function monitor(x, y, c, on) {
  bx.save(); bx.globalAlpha = on;
  bx.fillStyle = '#0b0f22'; bx.strokeStyle = c; bx.lineWidth = on > .9 ? 4 : 2.5;
  if (on > .9) { bx.shadowColor = c; bx.shadowBlur = 26; }
  bx.beginPath(); bx.rect(x - 56, y - 40, 112, 74); bx.fill(); bx.stroke();
  bx.shadowBlur = 0; bx.fillStyle = rgba(c, .16); bx.fillRect(x - 46, y - 30, 92, 54);
  bx.fillStyle = c; bx.beginPath(); bx.moveTo(x - 12, y + 34); bx.lineTo(x + 12, y + 34); bx.lineTo(x + 18, y + 50); bx.lineTo(x - 18, y + 50); bx.closePath(); bx.fill();
  bx.restore();
}
function sceneHub(t, a, b) {
  const cx = 1480, cy = 540, act = STATE.hub;
  const D = Array.from({ length: 6 }, (_, i) => { const th = -Math.PI / 2 + i * TAU / 6; return [cx + Math.cos(th) * 330, cy + Math.sin(th) * 300]; });
  D.forEach(([x, y], i) => {
    const on = act < 0 ? .4 : i === act ? 1 : .22;
    bx.save(); bx.globalAlpha = on; bx.lineWidth = i === act ? 3 : 2;
    bx.beginPath(); bx.moveTo(cx, cy); bx.lineTo(x, y); bx.strokeStyle = rgba(a, .6); bx.stroke();
    if (on > .3) {
      const u = (t * .45 + i * .17) % 1, fwd = i % 2 === 0;
      const sx = fwd ? cx : x, sy = fwd ? cy : y, ex = fwd ? x : cx, ey = fwd ? y : cy;
      bx.beginPath(); bx.arc(sx + (ex - sx) * u, sy + (ey - sy) * u, i === act ? 9 : 6, 0, TAU);
      bx.fillStyle = i === act ? b : a; bx.shadowColor = b; bx.shadowBlur = 18; bx.fill(); bx.shadowBlur = 0;
    }
    bx.restore();
    monitor(x, y, i === act ? b : a, on);
  });
  bx.save(); bx.globalAlpha = 1; bx.fillStyle = '#0b0f22'; bx.strokeStyle = b; bx.lineWidth = 4; bx.shadowColor = b; bx.shadowBlur = 18;
  bx.beginPath(); bx.rect(cx - 70, cy - 36, 140, 72); bx.fill(); bx.stroke(); bx.shadowBlur = 0;
  [a, b, '#b6ff3b'].forEach((c, k) => { bx.beginPath(); bx.arc(cx - 36 + k * 18, cy + 12, 5, 0, TAU); bx.fillStyle = c; bx.fill(); });
  bx.restore();
}
function sceneZones(t, a, b) {
  const act = STATE.type, y = 560, on = i => (i === act ? 1 : .2);
  bx.setLineDash([12, 16]); bx.lineWidth = 3; bx.strokeStyle = rgba(a, .35);
  bx.beginPath(); bx.moveTo(560, y); bx.lineTo(790, y); bx.moveTo(1080, y); bx.lineTo(1390, y); bx.stroke(); bx.setLineDash([]);
  bx.globalAlpha = on(0); bx.fillStyle = 'rgba(10,14,30,.92)'; bx.strokeStyle = a; bx.lineWidth = 4;
  bx.fillRect(330, 260, 200, 300); bx.strokeRect(330, 260, 200, 300);
  for (let r = 0; r < 5; r++) for (let c = 0; c < 3; c++) { bx.fillStyle = rgba(a, (r * 3 + c + Math.floor(t * 2)) % 4 ? .45 : .95); bx.fillRect(356 + c * 58, 290 + r * 50, 38, 30); }
  bx.globalAlpha = on(1); bx.strokeStyle = b;
  [[790, 380, 60, 180], [860, 320, 70, 240], [945, 400, 55, 160], [1010, 350, 70, 210]].forEach(([x, yy, w, h]) => { bx.fillStyle = 'rgba(10,14,30,.92)'; bx.fillRect(x, yy, w, h); bx.strokeRect(x, yy, w, h); });
  bx.globalAlpha = 1;
  globe(1560, y, 170, t * .12, a, b, on(2), t);
  const hx = [415, 905, 1560][act];
  bx.beginPath(); bx.arc(hx, y - 150, 300, 0, TAU); bx.setLineDash([6, 14]); bx.strokeStyle = rgba(b, .55); bx.lineWidth = 2; bx.stroke(); bx.setLineDash([]);
}

function sceneGrid(t, a) {
  bx.lineWidth = 1;
  for (let x = 0; x <= 1920; x += 80) { bx.beginPath(); bx.moveTo(x, 0); bx.lineTo(x, 1080); bx.strokeStyle = rgba(a, .08); bx.stroke(); }
  for (let y = 0; y <= 1080; y += 80) { bx.beginPath(); bx.moveTo(0, y); bx.lineTo(1920, y); bx.strokeStyle = rgba(a, .08); bx.stroke(); }
  const sy = ((t * 120) % 1280) - 100, g = bx.createLinearGradient(0, sy - 90, 0, sy + 90);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(.5, rgba(a, .22)); g.addColorStop(1, 'rgba(0,0,0,0)');
  bx.fillStyle = g; bx.fillRect(0, sy - 90, 1920, 180);
}

function scenePcb(t, a, b) {
  sceneGrid(t, a);
  for (let k = 0; k < 14; k++) {
    bx.beginPath(); bx.moveTo(0, 60 + k * 75); bx.lineTo(1920, 60 + k * 75);
    bx.setLineDash([60, 140]); bx.lineDashOffset = -t * (120 + k * 15);
    bx.strokeStyle = rgba(k % 2 ? b : a, .35); bx.lineWidth = 3; bx.stroke(); bx.setLineDash([]);
  }
}

function sceneFiber(t, a, b) {
  for (let k = 0; k < 9; k++) {
    const y0 = 110 + k * 105;
    bx.beginPath();
    for (let x = 0; x <= 1920; x += 24) { const y = y0 + Math.sin(x / 300 + k * .7 + t * .5) * 36; x ? bx.lineTo(x, y) : bx.moveTo(x, y); }
    bx.setLineDash([160, 240]); bx.lineDashOffset = -t * (260 + k * 20);
    bx.strokeStyle = rgba(k % 2 ? b : a, .5); bx.lineWidth = 2 + k % 3; bx.stroke(); bx.setLineDash([]);
  }
}

function sceneStars(t, a) {
  STARS.forEach(s => { s.y += s.z * .6; if (s.y > 1080) { s.y = 0; s.x = rnd(0, 1920); } bx.beginPath(); bx.arc(s.x, s.y, s.z * 2.2, 0, TAU); bx.fillStyle = rgba(a, .25 + s.z * .6); bx.fill(); });
}

const P3 = (lat, lon, R, rot) => { const la = lat * Math.PI / 180, lo = lon * Math.PI / 180 + rot; return [R * Math.cos(la) * Math.sin(lo), -R * Math.sin(la), R * Math.cos(la) * Math.cos(lo)]; };
function globe(cx, cy, R, rot, a, b, al, t) {
  bx.lineWidth = 1.5;
  for (let lat = -60; lat <= 60; lat += 30) { bx.beginPath(); for (let lon = 0; lon <= 360; lon += 8) { const p = P3(lat, lon, R, rot); lon ? bx.lineTo(cx + p[0], cy + p[1]) : bx.moveTo(cx + p[0], cy + p[1]); } bx.strokeStyle = rgba(a, .2 * al); bx.stroke(); }
  for (let lon = 0; lon < 360; lon += 30) { bx.beginPath(); for (let lat = -90; lat <= 90; lat += 8) { const p = P3(lat, lon, R, rot); lat > -90 ? bx.lineTo(cx + p[0], cy + p[1]) : bx.moveTo(cx + p[0], cy + p[1]); } bx.strokeStyle = rgba(a, .16 * al); bx.stroke(); }
  bx.beginPath(); bx.arc(cx, cy, R, 0, TAU); bx.strokeStyle = rgba(a, .5 * al); bx.lineWidth = 2; bx.stroke();
  CITIES.forEach(([la, lo]) => { const p = P3(la, lo, R, rot); if (p[2] < 0) return; bx.beginPath(); bx.arc(cx + p[0], cy + p[1], 5, 0, TAU); bx.fillStyle = rgba(b, al); bx.fill(); });
  ARCS.forEach(([i, j], k) => {
    const A = P3(CITIES[i][0], CITIES[i][1], R, rot), B = P3(CITIES[j][0], CITIES[j][1], R, rot);
    let M = [A[0] + B[0], A[1] + B[1], A[2] + B[2]]; const ml = Math.hypot(M[0], M[1], M[2]) || 1; M = M.map(v => v / ml * R * 1.4);
    const pt = u => { const q = (1 - u) * (1 - u), w = 2 * (1 - u) * u, e = u * u; return [cx + q * A[0] + w * M[0] + e * B[0], cy + q * A[1] + w * M[1] + e * B[1]]; };
    bx.beginPath(); for (let s = 0; s <= 24; s++) { const q = pt(s / 24); s ? bx.lineTo(q[0], q[1]) : bx.moveTo(q[0], q[1]); }
    bx.strokeStyle = rgba(b, .45 * al); bx.lineWidth = 2; bx.stroke();
    if (t !== undefined) { const q = pt((t * .25 + k * .13) % 1); bx.beginPath(); bx.arc(q[0], q[1], 6, 0, TAU); bx.fillStyle = rgba('#ffffff', al); bx.shadowColor = rgba(a, 1); bx.shadowBlur = 16; bx.fill(); bx.shadowBlur = 0; }
  });
}

function drawBg(t) {
  const [a, b] = ACC[cur], k = KIND[cur];
  bx.clearRect(0, 0, 1920, 1080); bx.fillStyle = '#05060d'; bx.fillRect(0, 0, 1920, 1080);
  if (k === 'nodes') sceneNodes(t, a, b);
  else if (k === 'hub') sceneHub(t, a, b);
  else if (k === 'zones') sceneZones(t, a, b);
  else if (k === 'grid') sceneGrid(t, a);
  else if (k === 'pcb') scenePcb(t, a, b);
  else if (k === 'fiber') sceneFiber(t, a, b);
  else if (k === 'stars') sceneStars(t, a);
  else if (k === 'globe') { if (!window.Globe3D) globe(1480, 540, 380, t * .1, a, b, 1, t); }
  else if (k === 'thanks') { sceneStars(t, a); if (!window.Globe3D) globe(960, 540, 640, t * .05, a, b, .35, t); }
  if (VEIL[k]) { const g = bx.createLinearGradient(0, 0, 1100, 0); g.addColorStop(0, `rgba(5,6,13,${VEIL[k]})`); g.addColorStop(1, 'rgba(5,6,13,0)'); bx.fillStyle = g; bx.fillRect(0, 0, 1100, 1080); }
}

/* ================= ДИАГРАММЫ (canvas, логические координаты) ================= */
const LBL = '600 30px "Space Grotesk", sans-serif';
function nodeDraw(g, n) {
  const w = n.w || 180, h = n.h || 100, c = n.c || '#00f0ff';
  g.save(); g.fillStyle = '#0b0f22'; g.strokeStyle = c; g.lineWidth = 4; g.shadowColor = c; g.shadowBlur = 20;
  g.beginPath(); if (n.k === 'cloud') g.ellipse(n.x, n.y, w / 2, h / 2, 0, 0, TAU); else g.rect(n.x - w / 2, n.y - h / 2, w, h);
  g.fill(); g.stroke(); g.shadowBlur = 0;
  g.fillStyle = '#e8f7ff'; g.font = LBL; g.textAlign = 'center'; g.textBaseline = 'middle';
  const L = (n.l || '').split('\n'), lh = 36, y0 = n.y - (L.length - 1) * lh / 2;
  L.forEach((s, i) => g.fillText(s, n.x, y0 + i * lh));
  g.restore();
}

/* Общий движок схем: узлы, связи (res — выделенный канал, bad — занятый), импульсы по маршрутам */
function netDrawer(id, cfg) {
  const cv = document.getElementById(id), g = cv.getContext('2d'), NN = cfg.n, L = cfg.L || 6;
  return t => {
    g.clearRect(0, 0, cv.width, cv.height);
    (cfg.links || []).forEach(([p, q, s]) => {
      const A = NN[p], B = NN[q];
      g.beginPath(); g.moveTo(A.x, A.y); g.lineTo(B.x, B.y);
      g.setLineDash(s === 'bad' ? [14, 12] : []);
      g.strokeStyle = s === 'res' ? 'rgba(182,255,59,.6)' : s === 'bad' ? 'rgba(255,60,110,.7)' : 'rgba(0,240,255,.45)';
      g.lineWidth = s === 'res' ? 12 : 5; g.stroke();
    });
    g.setLineDash([]);
    const tc = t % L;
    (cfg.pulses || []).forEach(p => {
      const u = (tc - p.d) / p.u; if (u < 0 || u >= 1) return;
      const R = p.r, segs = R.length - 1, s = u * segs, i = Math.min(segs - 1, Math.floor(s)), f = s - i;
      const A = NN[R[i]], B = NN[R[i + 1]], x = A.x + (B.x - A.x) * f, y = A.y + (B.y - A.y) * f, c = p.c || '#ff2bd6';
      g.beginPath(); g.arc(x, y, p.s || 13, 0, TAU); g.fillStyle = c; g.shadowColor = c; g.shadowBlur = 22; g.fill(); g.shadowBlur = 0;
      if (p.l) { g.fillStyle = '#fff'; g.font = '700 26px Orbitron, sans-serif'; g.textAlign = 'center'; g.fillText(p.l, x, y - 38); }
    });
    Object.values(NN).forEach(n => nodeDraw(g, n));
  };
}

/* Топология: анимированные пакеты по рёбрам */
const TC = $('#topo'), tk = TC.getContext('2d');
let TI = 0, tp = [];
function topoSet(i) { TI = i; tp = Array.from({ length: 8 }, (_, k) => ({ e: k % TOPO[i].E.length, u: (k * .37) % 1 })); }
function topoDraw(t) {
  const d = TOPO[TI], P = d.P;
  tk.clearRect(0, 0, 1200, 620);
  tk.lineWidth = 6; tk.strokeStyle = 'rgba(0,240,255,.5)';
  d.E.forEach(([a, b]) => { tk.beginPath(); tk.moveTo(P[a][0], P[a][1]); tk.lineTo(P[b][0], P[b][1]); tk.stroke(); });
  tp.forEach((p, k) => {
    p.u += .007 + (k % 3) * .002;
    if (p.u >= 1) { p.u = 0; p.e = (p.e + 1 + k % 2) % d.E.length; }
    const [a, b] = d.E[p.e], x = P[a][0] + (P[b][0] - P[a][0]) * p.u, y = P[a][1] + (P[b][1] - P[a][1]) * p.u, c = k % 2 ? '#ff2bd6' : '#b6ff3b';
    tk.beginPath(); tk.arc(x, y, 12, 0, TAU); tk.fillStyle = c; tk.shadowColor = c; tk.shadowBlur = 20; tk.fill(); tk.shadowBlur = 0;
  });
  P.forEach((q, i) => {
    tk.beginPath(); tk.arc(q[0], q[1], 36, 0, TAU); tk.fillStyle = '#0b0f22'; tk.strokeStyle = '#00f0ff'; tk.lineWidth = 4; tk.fill(); tk.stroke();
    tk.fillStyle = '#e8f7ff'; tk.font = '600 24px "Space Grotesk", sans-serif'; tk.textAlign = 'center'; tk.textBaseline = 'middle';
    tk.fillText(i === 0 && d.hub ? '' : 'ПК', q[0], q[1]);
  });
  if (d.hub) { tk.fillStyle = '#e8f7ff'; tk.font = '600 26px "Space Grotesk", sans-serif'; tk.textAlign = 'center'; tk.textBaseline = 'middle'; tk.fillText(d.hub, P[0][0], P[0][1] + 72); }
}

/* Кабели: длина по логарифмической шкале, сигнал слабеет у медного кабеля */
const cabC = $('#cabC'), cg = cabC.getContext('2d');
let CABI = 0;
function drawCable(t) {
  const c = CABS[CABI], y = 300;
  cg.clearRect(0, 0, 1200, 600);
  const frac = Math.log10(c.len) / Math.log10(10000), x0 = 200, x1 = x0 + 780 * frac;
  cg.lineWidth = c.fiber ? 8 : 16; cg.strokeStyle = c.fiber ? 'rgba(255,176,32,.45)' : 'rgba(0,240,255,.22)';
  cg.beginPath(); cg.moveTo(x0, y); cg.lineTo(x1, y); cg.stroke();
  for (let k = 0; k < 5; k++) {
    const u = (t * c.sp + k / 5) % 1, x = x0 + (x1 - x0) * u, al = c.fiber ? 1 : Math.max(.08, 1 - u * .92);
    cg.beginPath(); cg.arc(x, y, c.fiber ? 12 : 14, 0, TAU); cg.fillStyle = rgba(c.col, al); cg.shadowColor = c.col; cg.shadowBlur = c.fiber ? 26 : 10; cg.fill(); cg.shadowBlur = 0;
  }
  nodeDraw(cg, { x: 110, y, k: 'box', w: 170, h: 130, c: '#93a2c0', l: 'Компьютер' });
  nodeDraw(cg, { x: x1 + 95, y, k: 'box', w: 170, h: 130, c: c.col, l: 'Приёмник' });
  cg.fillStyle = '#e8f7ff'; cg.font = '700 34px Orbitron, sans-serif'; cg.textAlign = 'center'; cg.textBaseline = 'alphabetic';
  cg.fillText(c.lab, (x0 + x1) / 2, y - 70);
}

/* ================= КОНТРОЛЫ ================= */
function selector(el, labels, cls, onPick) {
  el.innerHTML = '';
  const btns = labels.map((lab, i) => {
    const b = document.createElement('button'); b.className = cls; b.innerHTML = lab;
    b.onclick = () => { b.blur(); setStep(i); };
    el.appendChild(b); return b;
  });
  return k => btns.forEach((b, i) => b.classList.toggle('on', i === k));
}
const setFocus = (sl, k) => sl.querySelectorAll('[data-step]').forEach(el => el.classList.toggle('focus', +el.dataset.step === k));

const CIRCD = netDrawer('circC', CIRC), PKTD = netDrawer('pktC', PKT), P2PD = netDrawer('p2pC', P2P), CSD = netDrawer('csC', CS);
const DEVDRAW = DEVS.map(x => netDrawer('devC', x.cfg));
let DEVD = DEVDRAW[0];

/* ================= ШАГИ: последовательная навигация по элементам слайда ================= */
const SL = new Array(N).fill(null); // { n: число шагов, s: текущий шаг (-1 = начало), apply(k) }
function reg(i, n, apply) { SL[i] = { n, s: -1, apply }; }

const hlTypes = selector($('#typeTabs'), TYPES.map(x => `${x.tab}<small>${x.sub}</small>`), 'tab');
reg(2, TYPES.length, k => {
  hlTypes(k); STATE.type = Math.max(0, k);
  if (k < 0) { setTxt('#typeT', 'Виды сетей по масштабу'); setTxt('#typeD', 'Три уровня: от одного здания до всей планеты.'); setRL('#typeRL', ''); }
  else { const x = TYPES[k]; setTxt('#typeT', x.name); setTxt('#typeD', x.d); setRL('#typeRL', ''); }
});

const hlTopo = selector($('#topoTabs'), TOPO.map(x => x.tab), 'tab');
reg(3, TOPO.length, k => {
  hlTopo(k);
  if (k < 0) { topoSet(0); setTxt('#topoT', 'Топологии сети'); setTxt('#topoD', 'Пять способов соединить компьютеры между собой.'); setRL('#topoRL', ''); }
  else { topoSet(k); setTxt('#topoT', TOPO[k].name); setTxt('#topoD', TOPO[k].d); setRL('#topoRL', k === 1 ? TOPO[k].rl : ''); }
});

const hlDev = selector($('#devs'), DEVS.map(x => x.tab), 'dev');
reg(4, DEVS.length, k => {
  hlDev(k); DEVD = DEVDRAW[Math.max(0, k)]; if (window.Scene3D) window.Scene3D.setDevice(Math.max(0, k));
  if (k < 0) { setTxt('#devL', 'Сетевые устройства'); setTxt('#devT', 'Шесть устройств по порядку'); setTxt('#devD', 'Устройства, которые соединяют компьютеры и сети.'); setRL('#devRL', ''); }
  else { const x = DEVS[k]; setTxt('#devL', x.lvl); setTxt('#devT', x.name); setTxt('#devD', x.d); setRL('#devRL', k === 3 ? x.rl : ''); }
});

const hlCab = selector($('#cabTabs'), CABS.map(x => x.tab), 'tab');
reg(5, CABS.length, k => {
  hlCab(k); CABI = Math.max(0, k); if (window.Scene3D) window.Scene3D.setCable(Math.max(0, k));
  if (k < 0) { setTxt('#cabT', 'Типы кабелей'); setTxt('#cabD', 'Длина сегмента зависит от типа кабеля.'); setRL('#cabRL', ''); }
  else { const x = CABS[k]; setTxt('#cabT', x.name); setTxt('#cabD', x.d); setRL('#cabRL', ''); }
});

reg(1, 6, k => { STATE.hub = k; });
reg(6, 2, k => setFocus(slides[6], k));
reg(7, 2, k => setFocus(slides[7], k));

/* ================= НАВИГАЦИЯ ================= */
function render() {
  $$('.dot').forEach((d, k) => d.classList.toggle('on', k === cur));
  setTxt('#count', `${cur + 1} / ${N}`);
  $('#prog').style.width = ((cur + 1) / N * 100) + '%';
  const st = SL[cur], ind = $('#stepInd');
  ind.classList.toggle('show', !!(st && st.n));
  if (st && st.n) {
    const k = st.s + 1;
    setTxt('#stepTxt', k === 0 ? 'Обзор' : `Шаг ${k} из ${st.n}`);
    $('#stepBar').style.width = (k / st.n * 100) + '%';
  }
  document.documentElement.style.setProperty('--acc', ACC[cur][0]);
  document.documentElement.style.setProperty('--acc2', ACC[cur][1]);
}
function setStep(k) { const st = SL[cur]; if (!st) return; st.s = Math.max(-1, Math.min(st.n - 1, k)); st.apply(st.s); render(); }
function go(i) {
  i = Math.max(0, Math.min(N - 1, i));
  if (i === cur) return;
  const dir = i > cur ? 1 : -1;
  slides[cur].classList.remove('on'); cur = i; slides[cur].classList.add('on');
  const st = SL[cur];
  if (st) { st.s = dir > 0 ? -1 : st.n - 1; st.apply(st.s); } // назад — сразу показываем слайд завершённым
  render();
}
function fwd() { const st = SL[cur]; if (st && st.s < st.n - 1) setStep(st.s + 1); else go(cur + 1); }
function back() { const st = SL[cur]; if (st && st.s > -1) setStep(st.s - 1); else go(cur - 1); }
function fs() { if (document.fullscreenElement) document.exitFullscreen(); else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen(); }

slides.forEach((_, i) => { const b = document.createElement('button'); b.className = 'dot'; b.setAttribute('aria-label', 'Слайд ' + (i + 1)); b.onclick = () => { b.blur(); go(i); }; $('#dots').appendChild(b); });
$('#prev').onclick = () => { $('#prev').blur(); back(); };
$('#next').onclick = () => { $('#next').blur(); fwd(); };
$('#fs').onclick = fs;

addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  switch (e.key) {
    case 'ArrowRight': case 'PageDown': case ' ': e.preventDefault(); fwd(); break;
    case 'ArrowLeft': case 'PageUp': e.preventDefault(); back(); break;
    case 'Home': go(0); break;
    case 'End': go(N - 1); break;
    case 'f': case 'F': fs(); break;
  }
});
addEventListener('keyup', e => { if (e.key === ' ') e.preventDefault(); });

/* Свайп: только если касание не на диаграмме и не на кнопке */
let sx = null, sy = null;
stage.addEventListener('touchstart', e => {
  if (e.target.closest('canvas,button,.stagebox,.card')) { sx = null; return; }
  sx = e.touches[0].clientX; sy = e.touches[0].clientY;
}, { passive: true });
stage.addEventListener('touchend', e => {
  if (sx === null) return;
  const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
  sx = null;
  if (Math.abs(dx) > 90 && Math.abs(dx) > Math.abs(dy) * 1.5) dx < 0 ? fwd() : back();
}, { passive: true });

/* Масштаб сцены 1920x1080 под любой экран */
function fit() { stage.style.transform = `scale(${Math.min(innerWidth / 1920, innerHeight / 1080)})`; }
addEventListener('resize', fit);

/* ================= ЦИКЛ ================= */
function frame(ms) {
  const t = ms / 1000;
  if (!document.hidden) {
    drawBg(t);
    if (cur === 3) topoDraw(t);
    if (window.Scene3D) window.Scene3D.update(cur, t);
    if (window.Globe3D) window.Globe3D.update(cur, t);
    if (cur === 4 && !document.body.classList.contains('has3d')) DEVD(t);
    if (cur === 5 && !document.body.classList.contains('has3d')) drawCable(t);
    if (cur === 6) { CIRCD(t); if (window.Scenes2D) Scenes2D.fileSplit(document.getElementById('pktC'), t); else PKTD(t); }
    if (cur === 7) { P2PD(t); if (window.Scenes2D) Scenes2D.clientServer(document.getElementById('csC'), t); else CSD(t); }
  }
  requestAnimationFrame(frame);
}

fit();
topoSet(0);
SL.forEach(st => { if (st) st.apply(-1); });
render();
requestAnimationFrame(frame);
})();
