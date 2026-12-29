// Démo OsaDesk : le mini-jeu du site osadesk.osalabs.fr, avec le même délai entre le Mac et l'iPhone.
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))

export default function desk(root, { onDelay = () => {}, onMove = () => {} } = {}) {
root.innerHTML = `
  <div class="stage" id="stage" tabindex="0" role="application" aria-label="Mini-jeu de démonstration. Flèches gauche et droite pour marcher, espace pour sauter.">
    <div class="mac"><canvas id="mac" width="1280" height="800"></canvas></div>
    <div class="foot"></div>
    <div class="phone">
      <canvas id="phone" width="960" height="600"></canvas>
      <div class="gauge"><b id="ms">30</b> ms</div>
      <div class="stick" id="stick"><span></span></div>
      <div class="jump" id="jump"><span>A</span></div>
    </div>
  </div>
  <div class="lag" role="radiogroup" aria-label="Qualité de la connexion">
    <button type="button" role="radio" aria-checked="true" data-ms="30">Même Wi-Fi<small>30 ms</small></button>
    <button type="button" role="radio" aria-checked="false" data-ms="75">Par le serveur<small>75 ms</small></button>
    <button type="button" role="radio" aria-checked="false" data-ms="250">Mauvais réseau<small>250 ms</small></button>
  </div>`
const $ = s => root.querySelector(s)

/* La mascotte, mêmes proportions que dans l'app. */
function mascot(c, x, y, w, o = {}) {
  const h = w * .92, ink = '#1b1d24', L = '#fefdf7', S = '#d6cfc2', look = o.look || 0, t = o.t || 0;
  c.save(); c.translate(x, y); c.scale(1 + (o.squash || 0), 1 - (o.squash || 0));
  const ell = (a, b, rx, ry, f) => { c.fillStyle = f; c.beginPath(); c.ellipse(a, b, rx, ry, 0, 0, 7); c.fill(); };
  for (const s of [-1, 1]) ell(s * w * .2 + (o.walk ? Math.sin(t * 16 + s) * w * .06 : 0), h * .47, w * .12, w * .065, '#c2bbb0');
  for (const s of [-1, 1]) {
    const a = o.air ? 150 : o.wave && s > 0 ? 145 + Math.sin(t * 11) * 20 : 18 + (o.walk ? Math.sin(t * 16) * 14 * s : 0);
    c.save(); c.translate(s * w * .44, w * .02); c.rotate(-s * a * Math.PI / 180); c.fillStyle = S; c.beginPath(); c.roundRect(-w * .075, 0, w * .15, w * .36, w * .075); c.fill(); c.restore();
  }
  const g = c.createRadialGradient(-w * .15, -h * .22, 0, -w * .15, -h * .22, w * .78); g.addColorStop(0, L); g.addColorStop(.5, L); g.addColorStop(1, S);
  c.fillStyle = g; c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, w * .42); c.fill();
  c.translate(look * w * .07, 0);
  const blink = t % 3.7 < .11;
  for (const s of [-1, 1]) {
    c.fillStyle = ink; c.beginPath(); const eh = blink ? w * .02 : w * .2; c.roundRect(s * w * .17 - w * .06, -w * .05 - eh / 2, w * .12, eh, w * .06); c.fill();
    if (!blink) ell(s * w * .17 + w * .015, -w * .085, w * .0225, w * .0225, '#fff');
    ell(s * w * .3, w * .1, w * .08, w * .04, 'rgba(255,128,150,.55)');
  }
  c.strokeStyle = ink; c.lineWidth = w * .035; c.lineCap = 'round'; c.beginPath();
  if (o.air) { c.fillStyle = ink; c.ellipse(0, w * .17, w * .06, w * .055, 0, 0, 7); c.fill(); } else { c.moveTo(-w * .1, w * .14); c.quadraticCurveTo(0, w * .24, w * .1, w * .14); c.stroke(); }
  c.restore();
}

/* Le jeu : le bureau d'un Mac, dont les fenêtres servent de plateformes. */
const W = 640, H = 400, SOL = 350;
const wins = [[58, 266, 150, 84], [250, 204, 146, 100], [446, 258, 148, 92], [84, 138, 128, 76], [430, 128, 152, 84]];
const spots = [[133, 246], [323, 184], [520, 238], [148, 118], [506, 108], [320, 330]];
let p = { x: 320, y: SOL - 16, vx: 0, vy: 0, ground: true, face: 1, jumpAt: -9 }, got = 0, clock = 0, winAt = -9;
let past = [], sent = [], held = { x: 0, a: false }, seen = { x: 0, a: false }, delay = 30, human = -99;

/* Tant que personne ne joue, la mascotte se promène toute seule. */
const tour = [0, 1, 3, 1, 4, 2, 5]; let step = 0, stuck = 0;
function auto() {
  const i = tour[step % tour.length], [tx, ty] = spots[i], dx = tx - p.x, dy = (ty + 4) - p.y;
  if (Math.abs(dx) < 10 && Math.abs(dy) < 14 && p.ground) { step++; stuck = 0; return { x: 0, a: false }; }
  if (p.ground && dy < -100) { step = 0; }
  if ((stuck += 1 / 120) > 5) { step = 0; stuck = 0; }
  const near = Math.abs(dx) < 185, half = i < 5 ? wins[i][2] / 2 : 0;
  // Sous la fenêtre visée, on saute à travers : elle ne retient que par-dessus.
  return { x: Math.abs(dx) > 6 ? Math.sign(dx) * clamp(Math.abs(dx) / 30, .35, 1) : 0, a: p.ground && dy < -20 && near && Math.abs(dx) < half + 62 };
}
function tick(dt) {
  clock += dt;
  while (sent.length && sent[0].t <= clock) seen = sent.shift().k;
  const k = clock - human < 6 ? seen : calm ? { x: 0, a: false } : auto();
  p.vx += (k.x * 190 - p.vx) * Math.min(1, dt * 14);
  if (Math.abs(p.vx) > 12) p.face = Math.sign(p.vx);
  if (k.a && p.ground) { p.vy = -470; p.ground = false; p.jumpAt = clock; }
  p.vy = Math.min(620, p.vy + 1180 * dt);
  const foot = p.y + 16, nx = clamp(p.x + p.vx * dt, 18, W - 18), nf = foot + p.vy * dt;
  let floor = null;
  if (p.vy >= 0) {
    if (nf >= SOL) floor = SOL;
    for (const [x, y, w] of wins) if (foot <= y + .5 && nf >= y && nx > x - 8 && nx < x + w + 8) floor = floor === null ? y : Math.min(floor, y);
  }
  p.x = nx;
  if (floor !== null) { if (!p.ground) p.land = clock; p.y = floor - 16; p.vy = 0; p.ground = true; } else { p.y = nf - 16; p.ground = false; }
  spots.forEach(([x, y], i) => { if (!(got & 1 << i) && Math.hypot(x - p.x, y - p.y) < 25) got |= 1 << i; });
  if (got === 63) { got = 0; winAt = clock; }
  past.push({ t: clock, x: p.x, y: p.y, g: p.ground, v: p.vx, f: p.face, l: p.land || -9, got, win: winAt });
  if (past.length > 200) past.shift();
}
const at = t => { for (let i = past.length - 1; i >= 0; i--) if (past[i].t <= t) return past[i]; return past[0]; };

const back = document.createElement('canvas'); back.width = 1280; back.height = 800;
{ // Le décor ne bouge pas : dessiné une fois.
  const c = back.getContext('2d'); c.scale(2, 2);
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#24242c'); g.addColorStop(1, '#15151a'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.fillStyle = '#2c2c35'; c.beginPath(); c.moveTo(0, 300); c.bezierCurveTo(140, 190, 240, 330, 380, 250); c.bezierCurveTo(480, 195, 560, 260, 640, 210); c.lineTo(640, 400); c.lineTo(0, 400); c.fill();
  c.fillStyle = '#1e1e25'; c.beginPath(); c.moveTo(0, 350); c.bezierCurveTo(180, 280, 300, 380, 440, 320); c.bezierCurveTo(530, 285, 600, 330, 640, 300); c.lineTo(640, 400); c.lineTo(0, 400); c.fill();
  c.fillStyle = 'rgba(0,0,0,.4)'; c.fillRect(0, 0, W, 18);
  c.fillStyle = 'rgba(255,255,255,.75)'; [[12, 16], [36, 34], [78, 26], [112, 30], [560, 14], [582, 14], [604, 26]].forEach(([x, w]) => { c.beginPath(); c.roundRect(x, 7, w, 4, 2); c.fill(); });
  wins.forEach(([x, y, w, h], i) => {
    c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.roundRect(x + 2, y + 6, w, h, 10); c.fill();
    c.fillStyle = '#3b3b46'; c.beginPath(); c.roundRect(x, y, w, h, 9); c.fill();
    c.fillStyle = '#26262e'; c.beginPath(); c.roundRect(x + 1, y + 17, w - 2, h - 18, [0, 0, 8, 8]); c.fill();
    c.fillStyle = 'rgba(255,255,255,.9)'; c.fillRect(x + 8, y, w - 16, 1.5);
    c.fillStyle = 'rgba(255,255,255,.4)'; for (let d = 0; d < 3; d++) { c.beginPath(); c.arc(x + 11 + d * 10, y + 9, 3, 0, 7); c.fill(); }
    c.fillStyle = 'rgba(255,255,255,.17)';
    if (i === 1) { for (let r = 0; r < 2; r++) for (let q = 0; q < 4; q++) { c.beginPath(); c.roundRect(x + 11 + q * 32, y + 28 + r * 34, 26, 26, 5); c.fill(); } }
    else if (i === 2) { [20, 34, 26, 48, 40, 54].forEach((b, q) => c.fillRect(x + 14 + q * 21, y + h - 10 - b, 14, b)); }
    else for (let r = 0; r * 11 < h - 40; r++) { c.beginPath(); c.roundRect(x + 11, y + 28 + r * 11, (w - 24) * [.8, .55, .95, .4, .7][(r + i) % 5], 4, 2); c.fill(); }
  });
  c.fillStyle = 'rgba(255,255,255,.13)'; c.beginPath(); c.roundRect(120, SOL, 400, 42, 12); c.fill();
  c.fillStyle = 'rgba(255,255,255,.07)'; c.fillRect(0, SOL, W, 1);
  ['#e8e8ea', '#8b8b96', '#c5c5cc', '#5d5d68', '#f4f4f4', '#757581', '#a9a9b2', '#d8d8dd', '#676772', '#92929c'].forEach((f, i) => { c.fillStyle = f; c.beginPath(); c.roundRect(131 + i * 38.4, SOL + 7, 28, 28, 7); c.fill(); });
}
function paint(cv, s) {
  const c = cv.getContext('2d'), k = cv.width / W;
  c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(back, 0, 0, cv.width, cv.height); c.setTransform(k, 0, 0, k, 0, 0);
  spots.forEach(([x, y], i) => { if (s.got & 1 << i) return; const b = y - 4 + Math.sin(s.t * 3 + i) * 2.5; c.fillStyle = '#fff'; c.beginPath(); for (let q = 0; q < 8; q++) { const r = q % 2 ? 3 : 8.5, a = q * Math.PI / 4 - Math.PI / 2; c.lineTo(x + Math.cos(a) * r, b + Math.sin(a) * r); } c.fill(); });
  const hit = clamp(1 - (s.t - s.l) / .16, 0, 1), won = s.t - s.win < 1.4;
  if (s.g) { c.fillStyle = 'rgba(0,0,0,.45)'; c.beginPath(); c.ellipse(s.x, s.y + 16, 16, 2.6, 0, 0, 7); c.fill(); }
  mascot(c, s.x, s.y - 1 + hit * 2, 34, { t: s.t, look: s.g && Math.abs(s.v) < 12 ? 0 : s.f, walk: s.g && Math.abs(s.v) > 25, air: !s.g || won, squash: hit * .13 });
}

/* Commandes : elles aussi voyagent, donc elles arrivent un peu plus tard. */
function press(x, a) {
  if (x === held.x && a === held.a) return;
  held = { x, a };
  if (x || a) human = clock + 1e6; else human = clock;
  sent.push({ t: clock + delay / 3000, k: held });
  $('#stick').style.setProperty('--x', x); $('#jump').classList.toggle('on', a);
}
const src = { key: { x: 0, a: false }, hand: { x: 0, a: false }, pad: { x: 0, a: false } };
const join = () => press(clamp(src.key.x + src.hand.x + src.pad.x, -1, 1), src.key.a || src.hand.a || src.pad.a);

const stage = $('#stage'), down = new Set();
const keys = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'j', Space: 'j', KeyW: 'j' };
const readKeys = () => { src.key = { x: (down.has('r') ? 1 : 0) - (down.has('l') ? 1 : 0), a: down.has('j') }; join(); };
stage.addEventListener('keydown', e => { const k = keys[e.code]; if (!k || e.metaKey || e.ctrlKey) return; e.preventDefault(); down.add(k); readKeys(); });
stage.addEventListener('keyup', e => { const k = keys[e.code]; if (k) { down.delete(k); readKeys(); } });
stage.addEventListener('blur', () => { down.clear(); readKeys(); });
const stick = $('#stick'), jump = $('#jump');
const steer = e => { const r = stick.getBoundingClientRect(), ring = r.height * .44, mid = r.left + r.width * .05 + ring / 2; let v = clamp((e.clientX - mid) / (ring * .4), -1, 1); src.hand.x = Math.abs(v) < .15 ? 0 : v; join(); };
stick.addEventListener('pointerdown', e => { e.preventDefault(); stage.focus({ preventScroll: true }); stick.setPointerCapture(e.pointerId); steer(e); });
stick.addEventListener('pointermove', e => { if (stick.hasPointerCapture(e.pointerId)) steer(e); });
for (const n of ['pointerup', 'pointercancel']) { stick.addEventListener(n, () => { src.hand.x = 0; join(); }); jump.addEventListener(n, () => { src.hand.a = false; join(); }); }
jump.addEventListener('pointerdown', e => { e.preventDefault(); stage.focus({ preventScroll: true }); jump.setPointerCapture(e.pointerId); src.hand.a = true; join(); });
stage.addEventListener('contextmenu', e => e.preventDefault());

const lags = [...root.querySelectorAll('.lag button')];
const pick = b => { lags.forEach(o => { o.setAttribute('aria-checked', o === b); o.tabIndex = o === b ? 0 : -1; }); delay = +b.dataset.ms; $('#ms').textContent = delay; onDelay(delay); };
lags.forEach((b, i) => { b.onclick = () => pick(b); b.onkeydown = e => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); const n = lags[(i + d + 3) % 3]; pick(n); n.focus(); } }; });
pick(lags[0]);


/* Boucle : elle dort quand la démo n'est pas à l'écran. */
let raf = 0, last = 0, rest = 0, seenOn = false;
new IntersectionObserver(([e]) => { seenOn = e.isIntersecting; if (seenOn && !raf) { last = 0; raf = requestAnimationFrame(loop); } }).observe(stage);
tick(1 / 120);
function loop(now) {
  raf = seenOn ? requestAnimationFrame(loop) : 0;
  rest += last ? Math.min(.05, (now - last) / 1000) : 0; last = now;
  for (; rest >= 1 / 120; rest -= 1 / 120) tick(1 / 120);
  onMove(p.vx / 190, !p.ground);
  paint($('#mac'), past[past.length - 1]); paint($('#phone'), at(clock - delay / 1000));
}
}
