// Boot and the one loop: the toolbar and the presets are plain DOM,
// the yard is the canvas. Input is read every frame, the world
// advances in fixed 1/60 s steps, and the renderer paints what is
// there. Challenges are checked once a second from the live state.
//
// ?seed=N fixes the yard. ?shot=start|play|end|phone (with &seed=N)
// stages that scene instead of running the loop, paints it twice and
// sets window.__shotReady for a screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld } from './physics.js';
import { PRESETS } from './presets.js';
import { createRenderer } from './render.js';
import { createInput } from './input.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : 20261129;
const random = createRandom(seed);
const canvas = document.getElementById('game');
const status = document.getElementById('status');
const overlay = document.getElementById('overlay');
const world = createWorld(random);
const renderer = createRenderer(canvas, random);

let tool = 'beam';
let material = 'wood';
let brush = 26;
let preview = null;
let dragStart = null;
let grabbed = -1;
let undoStack = [];
let bridgeHold = 0;
let challenge = { tower: false, bridge: false, break: false, car: false };

const $ = (id) => document.getElementById(id);
function announce(msg) { status.textContent = msg; }
function readBest() { try { return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0; } catch { return 0; } }
function saveBest(v) { try { window.localStorage.setItem(BEST_KEY, String(v)); } catch { /* storage off */ } }
let best = readBest();

function pushUndo() {
  undoStack.push(world.snapshot());
  if (undoStack.length > 20) undoStack.shift();
}
function setTool(next) {
  tool = next;
  document.querySelectorAll('.tool').forEach((b) => b.classList.toggle('active', b.dataset.tool === next));
  canvas.style.cursor = next === 'grab' ? 'grab' : next === 'erase' ? 'not-allowed' : 'crosshair';
  announce(`Tool: ${next}.`);
}
document.querySelectorAll('.tool').forEach((b) => b.addEventListener('click', () => setTool(b.dataset.tool)));
$('material').addEventListener('change', (e) => { material = e.target.value; });
$('brush').addEventListener('input', (e) => { brush = Number(e.target.value); });
document.querySelectorAll('[data-preset]').forEach((b) => b.addEventListener('click', () => {
  pushUndo();
  PRESETS[b.dataset.preset](world, random);
  hideOverlay();
  announce(`${b.textContent.trim()} built.`);
}));
function hideOverlay() { overlay.classList.add('hidden'); }
$('overlay-start').addEventListener('click', hideOverlay);
$('btn-play').addEventListener('click', () => {
  world.state.paused = !world.state.paused;
  $('btn-play').textContent = world.state.paused ? '▶ Play' : '⏸ Pause';
});
$('btn-step').addEventListener('click', () => { world.state.paused = true; $('btn-play').textContent = '▶ Play'; world.step(STEP); });
$('btn-drive').addEventListener('click', () => {
  world.state.driving = !world.state.driving;
  $('btn-drive').textContent = world.state.driving ? '🛑 Stop car' : '🚗 Drive car';
  if (world.state.driving && world.state.carStartX === null) {
    const car = world.points.find((p) => p.car);
    if (car) world.state.carStartX = car.x;
  }
});
$('btn-shake').addEventListener('click', () => { world.state.shake = 18; world.explode(640, 360, 500, 220); announce('Shake!'); });
$('btn-clear').addEventListener('click', () => { pushUndo(); world.clear(); announce('Yard cleared.'); });
$('gravity').addEventListener('input', (e) => {
  world.state.gravityScale = Number(e.target.value) / 100;
  $('gravity-val').textContent = `${e.target.value}%`;
});
$('wind').addEventListener('input', (e) => {
  world.state.wind = Number(e.target.value);
  $('wind-val').textContent = e.target.value;
});

function doPress(p) {
  pushUndo();
  hideOverlay();
  dragStart = p;
  if (tool === 'ball') { world.addBallPoint(p.x, p.y, 14 + brush * 0.35); preview = null; }
  else if (tool === 'wheel') { const i = world.addBallPoint(p.x, p.y, 20); if (i >= 0) world.points[i].wheel = true; }
  else if (tool === 'bomb') { world.explode(p.x, p.y, 130, 950); }
  else if (tool === 'erase') { world.eraseAt(p.x, p.y, brush + 14); }
  else if (tool === 'pin') {
    const i = world.nearPoint(p.x, p.y, 26);
    if (i >= 0) { world.points[i].pinned = !world.points[i].pinned; announce(world.points[i].pinned ? 'Joint pinned.' : 'Joint unpinned.'); }
  } else if (tool === 'grab') {
    grabbed = world.nearPoint(p.x, p.y, 40);
    if (grabbed >= 0) { world.points[grabbed].pinned = true; }
  }
}
function doDrag(start, p) {
  if (tool === 'beam' || tool === 'rope') preview = { kind: tool, x1: start.x, y1: start.y, x2: p.x, y2: p.y };
  else if (tool === 'box') preview = { kind: 'box', x1: Math.min(start.x, p.x), y1: Math.min(start.y, p.y), x2: Math.max(start.x, p.x), y2: Math.max(start.y, p.y) };
  else if (tool === 'bomb') preview = { kind: 'bomb', x1: start.x, y1: start.y, x2: p.x, y2: p.y };
  else if (tool === 'erase') world.eraseAt(p.x, p.y, brush + 14);
  else if (tool === 'grab' && grabbed >= 0) {
    const pt = world.points[grabbed];
    pt.x = p.x; pt.y = p.y; pt.px = p.x; pt.py = p.y;
  }
}
function doRelease(start, p) {
  if (tool === 'beam') world.addBeam(start.x, start.y, p.x, p.y, material);
  else if (tool === 'rope') world.addRope(start.x, start.y, p.x, p.y);
  else if (tool === 'box') {
    const w = Math.abs(p.x - start.x); const h = Math.abs(p.y - start.y);
    if (w > 24 && h > 24) world.addBox(Math.min(start.x, p.x), Math.min(start.y, p.y), Math.min(w, 220), Math.min(h, 220), material);
  }
  if (tool === 'grab' && grabbed >= 0) { world.points[grabbed].pinned = false; grabbed = -1; }
  preview = null; dragStart = null;
}
createInput(canvas, (x, y) => renderer.toLogical(x, y), {
  press: doPress, drag: doDrag, release: doRelease,
  hover: () => {},
  tool: setTool,
  pause: () => $('btn-play').click(),
  clear: () => $('btn-clear').click(),
  bombMode: () => setTool('bomb'),
  undo: () => { const s = undoStack.pop(); if (s) world.restore(s); },
  flipGravity: () => { world.state.gravityScale *= -1; $('gravity-val').textContent = `${Math.round(world.state.gravityScale * 100)}%`; },
});

function checkChallenges() {
  // Tower: any point higher than 400 px above the ground.
  const top = Math.min(...world.points.map((p) => p.y), 9999);
  if (!challenge.tower && top < 264) { challenge.tower = true; $('ch-tower').classList.add('done'); $('ch-tower').querySelector('span').textContent = '✓ done'; }
  // Bridge: three balls above y=430 and roughly still.
  const balls = world.points.filter((p) => p.ball && p.y < 460 && p.y > 360);
  if (balls.length >= 3) { bridgeHold += 1; if (bridgeHold > 5 && !challenge.bridge) { challenge.bridge = true; $('ch-bridge').classList.add('done'); $('ch-bridge').querySelector('span').textContent = '✓ done'; } }
  else bridgeHold = 0;
  if (!challenge.break && world.state.broken >= 20) { challenge.break = true; $('ch-break').classList.add('done'); $('ch-break').querySelector('span').textContent = '✓ done'; }
  if (!challenge.car && world.state.carTravel >= 600) { challenge.car = true; $('ch-car').classList.add('done'); $('ch-car').querySelector('span').textContent = '✓ done'; }
  if (world.state.broken > best) { best = world.state.broken; saveBest(best); }
}

let frames = 0; let fpsTime = performance.now(); let fps = 60;
function updateStats() {
  $('stat-parts').textContent = world.points.length;
  $('stat-sticks').textContent = world.sticks.filter((s) => !s.broken).length;
  $('stat-broken').textContent = world.state.broken;
  $('stat-fps').textContent = fps;
  $('stat-best').textContent = best;
}

function runShot(name) {
  const scene = stageShot(name, world, random);
  // Screenshots show the yard itself, not a panel over it: keep the
  // scene's title in the document title and in the status line instead.
  document.title = `${scene.title} — Tumble Yard`;
  announce(`${scene.title} ${scene.text}`);
  overlay.classList.add('hidden');
  if (world.state.broken > best) { best = world.state.broken; saveBest(best); }
  let painted = 0;
  function paint() {
    renderer.draw(world, null, world.state.time);
    updateStats();
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  PRESETS.tower(world, random, 1020);
  PRESETS.bridge(world, random);
  let accumulator = 0; let last = performance.now(); let challengeTimer = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, 0.25); last = now;
    frames += 1;
    if (now - fpsTime > 1000) { fps = frames; frames = 0; fpsTime = now; }
    if (!world.state.paused) {
      accumulator += dt;
      while (accumulator >= STEP) { world.step(STEP); accumulator -= STEP; }
    }
    challengeTimer += dt;
    if (challengeTimer > 1) { challengeTimer = 0; checkChallenges(); }
    renderer.draw(world, preview, world.state.time);
    updateStats();
  }
  announce('Tumble Yard. Drag to build, press Space to pause.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
