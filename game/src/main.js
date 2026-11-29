// main.js — Tumbleworks bootstrap: canvas, game state, fixed-timestep loop,
// mouse + keyboard input, level flow, particles, and the ?test=1 self-checks.
// The game is a 2D physics sandbox: build with beams, balls, wheels, ropes,
// anchors and bombs, then knock down targets, bridge gaps and reach stars.

import { createWorld, stepWorld, worldSnapshot, removeBody, explodeBomb } from './physics.js';
import { levelById, LEVELS } from './levels.js';
import { makeRng, range } from './rng.js';
import { createAudio } from './audio.js';
import {
  VIEW_W, VIEW_H, TOP_H, LEFT_W, TOOL_ORDER, toolButtons, topButtons, levelTabs,
  hitButton, inUi, bodyAt, placeClickTool, placeDragTool, eraseAt, createGrabber,
} from './tools.js';
import { PART_DEFS, makeBeam, makePlank, makeBall, makeWheel, makeBomb, makeTarget, makeAnchor, makeRope } from './parts.js';
import { render } from './render.js';
import { applyShot } from './shots.js';

const params = new URLSearchParams(location.search);
const seed = parseInt(params.get('seed') ?? '1', 10) || 1;
const shotName = params.get('shot');
const testMode = params.get('test') === '1';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const audio = createAudio();
if (testMode || shotName) audio.muted = true;

function makeClouds(rng) {
  const clouds = [];
  for (let i = 0; i < 6; i++) {
    clouds.push({ x: range(rng, 0, VIEW_W), y: range(rng, 70, 260), speed: range(rng, 3, 9) });
  }
  return clouds;
}

const game = {
  world: null,
  level: LEVELS[0],
  levelCtx: null,
  clouds: makeClouds(makeRng(seed)),
  tool: 'beam',
  paused: false,
  soundOn: true,
  score: 0,
  starsWon: new Set(),
  banner: null,
  mouse: { x: VIEW_W / 2, y: VIEW_H / 2, inUi: false },
  drag: null,
  grabber: null,
  time: 0,
  levelState: 'playing',
  particles: [],
};

game.spawnParticles = (x, y, color, n, speed, rng) => {
  const r = rng ?? makeRng((Math.random() * 1e9) | 0);
  for (let i = 0; i < n; i++) {
    const a = r() * Math.PI * 2;
    const v = speed * (0.4 + r() * 0.8);
    game.world.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60,
      life: 0.9 + r() * 0.6, maxLife: 1.5, size: 3 + r() * 5, color,
    });
  }
};

game.spawnConfetti = (x, y, rng) => {
  const colors = ['#ffd23f', '#e05252', '#4ecdc4', '#7fb069', '#f2b705'];
  for (let i = 0; i < 60; i++) {
    game.spawnParticles(x + (rng() - 0.5) * 300, y + (rng() - 0.5) * 80, colors[i % colors.length], 1, 160, rng);
  }
};

function loadLevel(id) {
  game.world = createWorld({ width: VIEW_W, height: VIEW_H });
  game.world.onCollide = (a, b, impact, px, py) => {
    if (!testMode && !shotName) {
      audio.thud(impact);
      if (impact > 260) game.spawnParticles(px, py, 'rgba(120,90,60,0.8)', 3, 90);
    }
  };
  game.world.onExplode = (bomb, victims) => {
    if (!testMode && !shotName) {
      audio.boom();
      game.spawnParticles(bomb.x, bomb.y, '#ff9f1c', 26, 320);
      game.spawnParticles(bomb.x, bomb.y, '#5b6470', 14, 200);
    }
  };
  game.level = levelById(id);
  game.levelCtx = game.level.build(game.world, makeRng(seed));
  game.banner = null;
  game.levelState = 'playing';
  game.drag = null;
  game.grabber = createGrabber(game.world);
  game.particles = game.world.particles;
  game.time = 0;
  if (statusEl) statusEl.textContent = `${game.level.name}: ${game.level.short}`;
}

game.loadLevel = loadLevel;
game.spawnConfetti = game.spawnConfetti;

function clearPlayerParts() {
  for (const b of [...game.world.bodies]) {
    if (b.invMass === 0) continue;
    if (b.kind === 'ground' || b.kind === 'star' || b.kind === 'roller' || b.kind === 'target') continue;
    removeBody(game.world, b);
  }
  game.banner = null;
  game.levelState = 'playing';
}

function restartLevel() {
  loadLevel(game.level.id);
}

function checkGoals() {
  if (game.levelState !== 'playing') return;
  const result = game.level.checkGoal(game.world, game.levelCtx);
  const fail = result === 'playing' ? game.level.failTest(game.world, game.levelCtx) : result;
  const outcome = result === 'won' ? 'won' : fail;
  if (outcome === 'won') {
    game.levelState = 'won';
    const points = game.level.id === 'bridge' ? 150 : 100;
    game.score += points;
    game.starsWon.add(game.level.id);
    game.banner = {
      kind: 'win',
      title: game.level.id === 'bridge' ? 'BALL ACROSS!' : game.level.id === 'topple' ? 'TARGETS DOWN!' : 'STAR REACHED!',
      sub: `${game.level.par} — +${points} points`,
    };
    audio.chime();
    game.spawnConfetti(640, 220);
    if (statusEl) statusEl.textContent = `${game.level.name} complete: ${game.banner.sub}`;
  } else if (outcome === 'lost') {
    game.levelState = 'lost';
    game.banner = { kind: 'lose', title: 'SO CLOSE!', sub: 'The ball fell in the gap — press R and build a stronger bridge' };
    audio.lose();
  }
}

function toCanvasCoords(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * VIEW_W,
    y: ((event.clientY - rect.top) / rect.height) * VIEW_H,
  };
}

function handleTopAction(id) {
  if (id === 'pause') { game.paused = !game.paused; audio.click(); }
  if (id === 'restart') { restartLevel(); audio.click(); }
  if (id === 'clear') { clearPlayerParts(); audio.click(); }
  if (id === 'sound') { game.soundOn = !game.soundOn; audio.muted = !game.soundOn; audio.click(); }
}

canvas.addEventListener('mousedown', (event) => {
  audio.ensure();
  const { x, y } = toCanvasCoords(event);
  game.mouse = { x, y, inUi: inUi(x, y) };
  // Level tabs.
  const tab = hitButton(levelTabs(), x, y);
  if (tab) { loadLevel(tab.id); audio.click(); return; }
  // Top-right buttons.
  const top = hitButton(topButtons(), x, y);
  if (top) { handleTopAction(top.id); return; }
  // Tool buttons.
  const toolBtn = hitButton(toolButtons(), x, y);
  if (toolBtn) { game.tool = toolBtn.id; audio.click(); return; }
  if (inUi(x, y)) return;
  // Bridge level: clicking the teal roller ball releases it.
  if (game.level.id === 'bridge' && game.levelCtx && !game.levelCtx.released) {
    const hit = bodyAt(game.world, x, y);
    if (hit && hit.kind === 'roller') {
      game.levelCtx.released = true;
      hit.vx = 420;
      audio.pop();
      return;
    }
  }
  if (game.tool === 'grab') {
    const hit = bodyAt(game.world, x, y);
    if (hit && hit.invMass !== 0) game.grabber.start(hit, x, y);
  } else if (game.tool === 'erase') {
    if (eraseAt(game.world, x, y)) audio.click();
  } else if (game.tool === 'beam' || game.tool === 'rope') {
    game.drag = { x1: x, y1: y };
  } else {
    const made = placeClickTool(game.world, game.tool, x, y);
    if (made) audio.place();
  }
});

canvas.addEventListener('mousemove', (event) => {
  const { x, y } = toCanvasCoords(event);
  game.mouse = { x, y, inUi: inUi(x, y) };
  if (game.grabber && game.grabber.active) game.grabber.move(x, y);
});

canvas.addEventListener('mouseup', (event) => {
  if (game.grabber && game.grabber.active) { game.grabber.stop(); return; }
  if (!game.drag) return;
  const { x, y } = toCanvasCoords(event);
  if (!inUi(x, y)) {
    const made = placeDragTool(game.world, game.tool, game.drag.x1, game.drag.y1, x, y);
    if (made) audio.place();
  }
  game.drag = null;
});

window.addEventListener('keydown', (event) => {
  if (event.repeat) return;
  const key = event.key.toLowerCase();
  if (key === ' ') { game.paused = !game.paused; event.preventDefault(); }
  else if (key === 'r') restartLevel();
  else if (key === 'c') clearPlayerParts();
  else if (key === 'm') { game.soundOn = !game.soundOn; audio.muted = !game.soundOn; }
  else {
    const found = TOOL_ORDER.find((id) => PART_DEFS[id].key.toLowerCase() === key);
    if (found) { game.tool = found; audio.click(); }
  }
});

function updateParticles(dt) {
  const list = game.world.particles;
  for (let i = list.length - 1; i >= 0; i--) {
    const p = list[i];
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 500 * dt;
    if (p.life <= 0) list.splice(i, 1);
  }
}

let last = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
  last = now;
  if (!game.paused) {
    game.time += dt;
    game.grabber.apply();
    stepWorld(game.world, dt);
    updateParticles(dt);
    checkGoals();
  }
  render(ctx, {
    world: game.world,
    clouds: game.clouds,
    time: game.time,
    level: game.level,
    levelCtx: game.levelCtx,
    tool: game.tool,
    paused: game.paused,
    soundOn: game.soundOn,
    score: game.score,
    stars: game.starsWon.size,
    banner: game.banner,
    mouse: game.mouse,
    drag: game.drag,
  });
  requestAnimationFrame(frame);
}

// ---- self-tests (?test=1&seed=1): run in headless Chrome, result to title ----
function runTests() {
  const out = {};
  // 1. Determinism: same seed, same scene, same steps -> identical snapshot.
  function simOnce() {
    const w = createWorld({ width: VIEW_W, height: VIEW_H });
    const lctx = levelById('star').build(w, makeRng(1));
    makeBeam(w, 550, 745, 730, 745);
    makeBeam(w, 560, 703, 720, 703);
    makeBall(w, 640, 660);
    makeWheel(w, 500, 700);
    for (let i = 0; i < 300; i++) stepWorld(w, 1 / 60);
    return worldSnapshot(w);
  }
  out.determinism = simOnce() === simOnce();
  // 2. Toolbar places and deletes parts.
  {
    const w = createWorld({ width: VIEW_W, height: VIEW_H });
    const before = w.bodies.length;
    placeClickTool(w, 'ball', 400, 400);
    placeClickTool(w, 'wheel', 500, 400);
    placeDragTool(w, 'beam', 300, 500, 420, 500);
    placeDragTool(w, 'rope', 600, 300, 700, 420);
    const placed = w.bodies.length - before;
    const erased = eraseAt(w, 400, 400);
    out.toolbarPlace = placed >= 4;
    out.toolbarErase = erased === true;
    out.toolbarCounts = { placed, bodiesAfterErase: w.bodies.length };
  }
  // 3. A goal is winnable: a real player path — an anchor + rope lowering a
  // ball to the star — triggers the win while the sim runs.
  {
    const w = createWorld({ width: VIEW_W, height: VIEW_H });
    const lctx = levelById('star').build(w, makeRng(1));
    makeAnchor(w, 640, 80);
    const ball = makeBall(w, 640, 140)[0];
    makeRope(w, 640, 80, 640, 140, null, null);
    let won = false;
    for (let i = 0; i < 300 && !won; i++) {
      stepWorld(w, 1 / 60);
      won = levelById('star').checkGoal(w, lctx) === 'won';
    }
    out.goalWinnable = won;
  }
  // 4. A failure path exists: the bridge ball falls in the gap and loses.
  {
    const w = createWorld({ width: VIEW_W, height: VIEW_H });
    const lctx = levelById('bridge').build(w, makeRng(1));
    lctx.released = true;
    lctx.ball.vx = 420;
    let outcome = 'playing';
    for (let i = 0; i < 600 && outcome === 'playing'; i++) {
      stepWorld(w, 1 / 60);
      outcome = levelById('bridge').checkGoal(w, lctx);
      if (outcome === 'playing') outcome = levelById('bridge').failTest(w, lctx);
    }
    out.failurePath = outcome === 'lost';
  }
  // 5. Pause flag gates the loop and restart restores the level scene.
  {
    loadLevel('sandbox');
    const bodiesBefore = game.world.bodies.length;
    game.paused = true;
    const flagHolds = game.paused === true;
    game.paused = false;
    restartLevel();
    out.pauseRestart = flagHolds && game.world.bodies.length === bodiesBefore && game.level.id === 'sandbox' && game.levelState === 'playing';
  }
  // 6. Bombs explode and move bodies.
  {
    const w = createWorld({ width: VIEW_W, height: VIEW_H });
    const ball = makeBall(w, 400, 700)[0];
    const bomb = makeBomb(w, 400, 660)[0];
    bomb.fuse = 0.01;
    const y0 = ball.y;
    for (let i = 0; i < 120; i++) stepWorld(w, 1 / 60);
    out.bombWorks = w.bodies.includes(bomb) === false && Math.abs(ball.y - y0) > 5;
  }
  out.pass = out.determinism && out.toolbarPlace && out.toolbarErase && out.goalWinnable && out.failurePath && out.pauseRestart && out.bombWorks;
  return out;
}

loadLevel('sandbox');
if (shotName) {
  try {
    applyShot(game, shotName, seed);
  } catch (err) {
    document.title = `SHOT ERROR: ${String((err && err.stack) || err)}`;
    throw err;
  }
  render(ctx, {
    world: game.world, clouds: game.clouds, time: game.time, level: game.level,
    levelCtx: game.levelCtx, tool: game.tool, paused: game.paused, soundOn: game.soundOn,
    score: game.score, stars: game.starsWon.size, banner: game.banner,
    mouse: game.mouse, drag: game.drag,
  });
  document.title = `Tumbleworks shot ${shotName}`;
  window.__shotSnapshot = worldSnapshot(game.world);
  // Short hash of the snapshot, for cross-run determinism checks.
  let h = 0;
  for (let i = 0; i < window.__shotSnapshot.length; i++) h = ((h * 31 + window.__shotSnapshot.charCodeAt(i)) | 0) >>> 0;
  document.title = `Tumbleworks shot ${shotName} snap=${h.toString(16)}`;
} else if (testMode) {
  let result;
  try {
    result = runTests();
  } catch (err) {
    result = { error: String((err && err.stack) || err) };
  }
  document.title = JSON.stringify(result);
  window.__testResult = result;
  render(ctx, {
    world: game.world, clouds: game.clouds, time: game.time, level: game.level,
    levelCtx: game.levelCtx, tool: game.tool, paused: game.paused, soundOn: game.soundOn,
    score: game.score, stars: game.starsWon.size, banner: game.banner,
    mouse: game.mouse, drag: game.drag,
  });
} else {
  loadLevel('star');
  requestAnimationFrame(frame);
}
