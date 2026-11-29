// shots.js — deterministic screenshot scenes. Each shot builds a fixed scene
// from its seed, steps the physics a fixed number of frames, and leaves the
// game paused on one rendered frame, so re-renders are byte-identical.
// Shot list (screenshots/ order): 1-cover, 2-chaos, 3-build, 4-goal.

import { makeRng } from './rng.js';
import { stepWorld } from './physics.js';
import { makeBeam, makePlank, makeBall, makeWheel, makeBomb, makeTarget, makeAnchor, makeRope } from './parts.js';

const DT = 1 / 60;

function stepN(world, n) {
  for (let i = 0; i < n; i++) stepWorld(world, DT);
}

// A tower of beams stacked with a deliberate lean, so after ~100 steps it is
// visibly mid-collapse: the top beams are falling, the base still stands.
function buildLeaningTower(game) {
  const { world } = game;
  let y = 745;
  let x = 640;
  for (let i = 0; i < 7; i++) {
    const beam = makeBeam(world, x - 90, y, x + 90, y - (i % 2 ? 6 : -4))[0];
    beam.angle = (i % 2 ? 1 : -1) * 0.02 * (i + 1);
    if (i % 2 === 0) makePlank(world, x - 40, y - 26, 0.12)[0];
    y -= 42;
    x += i % 2 ? 6 : -5;
  }
  makeBall(world, 640, 380);
  makeWheel(world, 520, 700);
  makeRope(world, 900, 300, 940, 470, null, null);
  makeBall(world, 940, 490);
}

export function applyShot(game, name, seed) {
  const rng = makeRng(seed);
  // NOTE: loadLevel replaces game.world, so each branch reads game.world
  // fresh after loading its level — never a world captured before the load.
  const worldOf = () => game.world;
  game.banner = null;
  if (name === 'cover') {
    game.loadLevel('star');
    buildLeaningTower(game);
    stepN(worldOf(), 25);
    game.tool = 'beam';
    game.mouse = { x: 700, y: 300, inUi: false };
    game.drag = { x1: 560, y1: 300, x2: 700, y2: 300 };
  } else if (name === 'chaos') {
    game.loadLevel('topple');
    // Balls and a wheel launched straight at the target pyramid, plus a bomb
    // that goes off mid-flight so the targets are visibly scattering.
    const balls = [makeBall(worldOf(), 620, 620)[0], makeBall(worldOf(), 560, 560)[0], makeWheel(worldOf(), 480, 620)[0]];
    balls[0].vx = 380; balls[0].vy = -160;
    balls[1].vx = 420; balls[1].vy = -240;
    balls[2].vx = 480; balls[2].vy = -140;
    const bomb = makeBomb(worldOf(), 860, 620)[0];
    bomb.fuse = 0.25;
    const plank = makePlank(worldOf(), 700, 500, 0.5)[0];
    plank.vx = 300; plank.vy = -200; plank.angVel = 3;
    stepN(worldOf(), 42);
    game.spawnParticles(860, 620, '#ff9f1c', 22, 280, rng);
    game.spawnParticles(860, 620, '#5b6470', 12, 180, rng);
    game.tool = 'bomb';
    game.mouse = { x: 420, y: 280, inUi: false };
  } else if (name === 'build') {
    game.loadLevel('bridge');
    // Half a bridge: a beam cantilevered from each side over the gap, a rope
    // brace hanging from an anchor above it, and the ghost preview of the
    // beam that will close the middle.
    makeBeam(worldOf(), 440, 744, 600, 744);
    makeBeam(worldOf(), 680, 744, 840, 744);
    makeAnchor(worldOf(), 640, 420);
    makeRope(worldOf(), 640, 420, 640, 700, null, null);
    stepN(worldOf(), 40);
    game.tool = 'beam';
    game.mouse = { x: 680, y: 742, inUi: false };
    game.drag = { x1: 600, y1: 744, x2: 680, y2: 742 };
  } else if (name === 'goal') {
    game.loadLevel('star');
    // A tall, tidy tower staged at the moment it touches the star: 15 beams
    // stacked to the star's height, a ball riding on top, stepped just a few
    // frames so the tower still stands straight.
    let y = 745;
    for (let i = 0; i < 15; i++) {
      makeBeam(worldOf(), 640 - 85, y, 640 + 85, y);
      y -= 40;
    }
    makeBall(worldOf(), 640, 158);
    stepN(worldOf(), 8);
    game.levelCtx.collected = true;
    game.score += 100;
    game.starsWon.add('star');
    game.banner = { kind: 'win', title: 'STAR REACHED!', sub: 'Your tower touched the star — +100 points' };
    game.spawnConfetti(640, 200, rng);
    game.tool = 'ball';
    game.mouse = { x: 900, y: 300, inUi: false };
  } else {
    game.loadLevel('sandbox');
    stepN(worldOf(), 30);
  }
  game.time = 0;
}
