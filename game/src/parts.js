// parts.js — factories for every placeable part in Tumbleworks.
// Each factory adds bodies (and rope constraints) to the world and returns
// the bodies it made. Materials carry their own friction and bounce.

import { addBody, addConstraint, addPin } from './physics.js';

export const PART_DEFS = {
  beam:   { name: 'Beam',   key: '1', color: '#c98a3d', hint: 'Drag to set length + angle' },
  plank:  { name: 'Plank',  key: '2', color: '#d9a55a', hint: 'Click to drop a plank' },
  ball:   { name: 'Ball',   key: '3', color: '#e05252', hint: 'Click to drop a bouncy ball' },
  wheel:  { name: 'Wheel',  key: '4', color: '#4a6fa5', hint: 'Click to drop a rolling wheel' },
  rope:   { name: 'Rope',   key: '5', color: '#8a6d4b', hint: 'Drag between two points' },
  anchor: { name: 'Anchor', key: '6', color: '#5b6470', hint: 'Click to pin a spot in the sky' },
  bomb:   { name: 'Bomb',   key: '7', color: '#2b2f36', hint: 'Click to plant a bomb (3 s fuse)' },
  target: { name: 'Target', key: '8', color: '#f2b705', hint: 'Click to stack a target block' },
  grab:   { name: 'Grab',   key: 'G', color: '#7fb069', hint: 'Drag parts around' },
  erase:  { name: 'Erase',  key: 'X', color: '#9b2226', hint: 'Click a part to remove it' },
};

export function makeBeam(world, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.max(40, Math.min(260, Math.hypot(dx, dy)));
  const angle = Math.atan2(dy, dx);
  const cx = (x1 + x2) / 2;
  const cy = (y1 + y2) / 2;
  return [addBody(world, {
    shape: 'box', x: cx, y: cy, hw: len / 2, hh: 7, angle,
    kind: 'beam', color: '#c98a3d', density: 1.4, friction: 0.7, restitution: 0.05,
  })];
}

export function makePlank(world, x, y, angle = 0) {
  return [addBody(world, {
    shape: 'box', x, y, hw: 46, hh: 6, angle,
    kind: 'plank', color: '#d9a55a', density: 1.2, friction: 0.7, restitution: 0.05,
  })];
}

export function makeBall(world, x, y) {
  return [addBody(world, {
    shape: 'circle', x, y, r: 17,
    kind: 'ball', color: '#e05252', density: 1.1, friction: 0.4, restitution: 0.72,
  })];
}

export function makeWheel(world, x, y) {
  return [addBody(world, {
    shape: 'circle', x, y, r: 23,
    kind: 'wheel', color: '#4a6fa5', density: 1.6, friction: 0.25, restitution: 0.3,
  })];
}

export function makeAnchor(world, x, y) {
  return [addBody(world, {
    shape: 'circle', x, y, r: 8, static: true,
    kind: 'anchor', color: '#5b6470', density: 1, friction: 0.8, restitution: 0.1,
  })];
}

export function makeBomb(world, x, y) {
  return [addBody(world, {
    shape: 'circle', x, y, r: 14, fuse: 3,
    kind: 'bomb', color: '#2b2f36', density: 1.3, friction: 0.5, restitution: 0.2,
  })];
}

export function makeTarget(world, x, y) {
  return [addBody(world, {
    shape: 'box', x, y, hw: 14, hh: 14, angle: 0,
    kind: 'target', color: '#f2b705', density: 1.0, friction: 0.6, restitution: 0.1,
  })];
}

// A rope is a chain of small beads joined by distance constraints. Dragging
// from a body (or an anchor) pins the first bead to it; the far end hangs
// free unless it lands on another body or anchor, where it pins too.
export function makeRope(world, x1, y1, x2, y2, pinA, pinB) {
  const len = Math.hypot(x2 - x1, y2 - y1);
  const beads = Math.max(3, Math.min(14, Math.round(len / 16)));
  const made = [];
  let prev = null;
  for (let i = 0; i < beads; i++) {
    const t = i / (beads - 1);
    const bead = addBody(world, {
      shape: 'circle', x: x1 + (x2 - x1) * t, y: y1 + (y2 - y1) * t, r: 4.5,
      kind: 'rope', color: '#8a6d4b', density: 0.35, friction: 0.5, restitution: 0.05,
    });
    made.push(bead);
    if (prev) addConstraint(world, { a: prev, b: bead, ax: 0, ay: 0, bx: 0, by: 0, rest: 16, stiffness: 1 });
    prev = bead;
  }
  if (pinA) addConstraint(world, { a: pinA.body, b: made[0], ax: pinA.lx, ay: pinA.ly, bx: 0, by: 0, rest: 6, stiffness: 1 });
  else addPin(world, made[0], 0, 0, x1, y1);
  if (pinB) addConstraint(world, { a: pinB.body, b: made[beads - 1], ax: pinB.lx, ay: pinB.ly, bx: 0, by: 0, rest: 6, stiffness: 1 });
  else addPin(world, made[beads - 1], 0, 0, x2, y2);
  return made;
}

// Static ground platform (a solid block the player builds on).
export function makeGround(world, x, y, hw, hh, kind = 'ground') {
  return addBody(world, {
    shape: 'box', x, y, hw, hh, angle: 0, static: true,
    kind, color: '#6a8f5a', density: 1, friction: 0.9, restitution: 0.05,
  });
}

export function makeStar(world, x, y) {
  return addBody(world, {
    shape: 'circle', x, y, r: 22, static: true,
    kind: 'star', color: '#ffd23f', density: 1, friction: 0, restitution: 0, hidden: true,
  });
}
