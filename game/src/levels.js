// levels.js — the challenges that give Tumbleworks goals beyond free play.
// Each level builds its static scene, states its goal, and checks it every
// frame. A level is won when its goal test passes, lost when its fail test
// passes; both are reported with a banner and a sound.

import { makeGround, makeStar, makeTarget, makeBall, makePlank } from './parts.js';

export const LEVELS = [
  {
    id: 'star',
    name: 'Star Tower',
    short: 'Build a tower tall enough to touch the star',
    par: 'Reach the star',
    build(world) {
      makeGround(world, 640, 772, 640, 28);
      makeGround(world, 180, 700, 130, 14);
      makeGround(world, 1100, 700, 130, 14);
      const star = makeStar(world, 640, 130);
      return { star, starX: 640, starY: 130, collected: false };
    },
    checkGoal(world, ctx) {
      if (ctx.collected) return 'won';
      for (const b of world.bodies) {
        if (b.invMass === 0 || b.kind === 'star' || b.hidden) continue;
        const d = Math.hypot(b.x - ctx.starX, b.y - ctx.starY);
        if (d < 46) { ctx.collected = true; return 'won'; }
      }
      return 'playing';
    },
    failTest() { return 'playing'; },
    hint: 'Stack beams and planks from the ground — the star is 620px up. Anchors + ropes hold tall towers together.',
  },
  {
    id: 'bridge',
    name: 'Gap Bridge',
    short: 'Bridge the gap so the ball rolls across',
    par: 'Get the ball across',
    build(world) {
      makeGround(world, 260, 772, 260, 28);
      makeGround(world, 1020, 772, 260, 28);
      makeGround(world, 180, 560, 130, 12);
      const ball = makeBall(world, 180, 500)[0];
      ball.color = '#4ecdc4';
      ball.kind = 'roller';
      ball.restitution = 0.4;
      ball.friction = 0.02;
      return { ball, released: false, crossed: false };
    },
    checkGoal(world, ctx) {
      if (!ctx.released) return 'playing';
      if (ctx.ball.y > 900) return 'lost';
      if (ctx.ball.x > 900 && ctx.ball.y < 760) { ctx.crossed = true; return 'won'; }
      return 'playing';
    },
    failTest(world, ctx) {
      if (ctx.released && ctx.ball.y > 860) return 'lost';
      return 'playing';
    },
    hint: 'Build a bridge across the 240px gap, then click the teal ball to roll it across. A sagging bridge drops the ball — brace it with ropes.',
  },
  {
    id: 'topple',
    name: 'Topple Alley',
    short: 'Knock 4 targets off their perch',
    par: 'Knock down 4 targets',
    build(world, rng) {
      makeGround(world, 640, 772, 640, 28);
      makeGround(world, 980, 700, 200, 14);
      const targets = [];
      // A pyramid of target blocks on the right-hand perch.
      const rows = [[980, 668], [952, 668], [1008, 668], [966, 640], [994, 640], [980, 612]];
      for (const [x, y] of rows) targets.push(makeTarget(world, x, y)[0]);
      // A few starter planks on the left.
      makePlank(world, 200, 740, 0.1);
      makePlank(world, 260, 740, -0.08);
      return { targets, start: targets.map((t) => ({ x: t.x, y: t.y })), knocked: 0 };
    },
    checkGoal(world, ctx) {
      let knocked = 0;
      ctx.targets.forEach((t, i) => {
        const s = ctx.start[i];
        if (Math.hypot(t.x - s.x, t.y - s.y) > 70 || Math.abs(t.angle) > 0.9) knocked++;
      });
      ctx.knocked = knocked;
      if (knocked >= 4) return 'won';
      return 'playing';
    },
    failTest() { return 'playing'; },
    hint: 'Roll wheels, drop bombs, or swing a wrecking ball on a rope — 4 targets must fall or tip.',
  },
  {
    id: 'sandbox',
    name: 'Free Sandbox',
    short: 'No goal — just build, break and play',
    par: 'Free play',
    build(world) {
      makeGround(world, 640, 772, 640, 28);
      makeGround(world, 200, 640, 110, 12);
      makeGround(world, 1080, 640, 110, 12);
      makePlank(world, 640, 740, 0.05);
      makeBall(world, 560, 700);
      return {};
    },
    checkGoal() { return 'playing'; },
    failTest() { return 'playing'; },
    hint: 'Every tool is unlocked. Build a tower, a bridge, a catapult — then blow it up.',
  },
];

export function levelById(id) {
  return LEVELS.find((l) => l.id === id) ?? LEVELS[0];
}
