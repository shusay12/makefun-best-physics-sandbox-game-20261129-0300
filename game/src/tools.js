// tools.js — the build toolbar and every mouse/keyboard interaction with it.
// The toolbar is drawn on the canvas as an overlay (top bar + left panel);
// the physics world lives underneath in the same 1280x800 space, and clicks
// inside the panels never reach the world.

import { PART_DEFS, makeBeam, makePlank, makeBall, makeWheel, makeAnchor, makeBomb, makeTarget, makeRope } from './parts.js';
import { removeBody } from './physics.js';

export const VIEW_W = 1280;
export const VIEW_H = 800;
export const TOP_H = 54;
export const LEFT_W = 150;

export const TOOL_ORDER = ['beam', 'plank', 'ball', 'wheel', 'rope', 'anchor', 'bomb', 'target', 'grab', 'erase'];

export function toolButtons() {
  return TOOL_ORDER.map((id, i) => ({
    id,
    x: 10,
    y: TOP_H + 10 + i * 62,
    w: LEFT_W - 20,
    h: 54,
    label: PART_DEFS[id].name,
    key: PART_DEFS[id].key,
    color: PART_DEFS[id].color,
    hint: PART_DEFS[id].hint,
  }));
}

export function topButtons() {
  // { id, label, w } laid out from the right edge of the top bar.
  return [
    { id: 'sound', label: 'SOUND', w: 86 },
    { id: 'clear', label: 'CLEAR', w: 76 },
    { id: 'restart', label: 'RESTART', w: 96 },
    { id: 'pause', label: 'PAUSE', w: 86 },
  ];
}

export function levelTabs() {
  return [
    { id: 'star', label: 'STAR TOWER' },
    { id: 'bridge', label: 'GAP BRIDGE' },
    { id: 'topple', label: 'TOPPLE ALLEY' },
    { id: 'sandbox', label: 'SANDBOX' },
  ];
}

export function hitButton(buttons, mx, my) {
  for (const b of buttons) {
    if (mx >= b.x && mx <= b.x + b.w && my >= b.y && my <= b.y + b.h) return b;
  }
  return null;
}

export function inUi(mx, my) {
  return my < TOP_H || mx < LEFT_W;
}

// Topmost dynamic body containing a point (rotated boxes included).
export function bodyAt(world, x, y) {
  for (let i = world.bodies.length - 1; i >= 0; i--) {
    const b = world.bodies[i];
    if (b.hidden || b.kind === 'star') continue;
    if (b.shape === 'circle') {
      if (Math.hypot(x - b.x, y - b.y) <= b.r + 4) return b;
    } else {
      const c = Math.cos(-b.angle);
      const s = Math.sin(-b.angle);
      const dx = x - b.x;
      const dy = y - b.y;
      const lx = dx * c - dy * s;
      const ly = dx * s + dy * c;
      if (Math.abs(lx) <= b.hw + 4 && Math.abs(ly) <= b.hh + 4) return b;
    }
  }
  return null;
}

// Local anchor point of a body nearest a world point (for rope pinning).
export function localPointOf(body, wx, wy) {
  if (body.shape === 'circle') return { body, lx: 0, ly: 0 };
  const c = Math.cos(-body.angle);
  const s = Math.sin(-body.angle);
  const dx = wx - body.x;
  const dy = wy - body.y;
  return { body, lx: dx * c - dy * s, ly: dx * s + dy * c };
}

// Place a click tool at a point. Returns the bodies made (or null).
export function placeClickTool(world, tool, x, y) {
  switch (tool) {
    case 'plank': return makePlank(world, x, y, 0);
    case 'ball': return makeBall(world, x, y);
    case 'wheel': return makeWheel(world, x, y);
    case 'anchor': return makeAnchor(world, x, y);
    case 'bomb': return makeBomb(world, x, y);
    case 'target': return makeTarget(world, x, y);
    default: return null;
  }
}

// Finish a drag tool (beam or rope) from drag start to release point.
export function placeDragTool(world, tool, x1, y1, x2, y2) {
  if (tool === 'beam') {
    if (Math.hypot(x2 - x1, y2 - y1) < 24) return null;
    return makeBeam(world, x1, y1, x2, y2);
  }
  if (tool === 'rope') {
    if (Math.hypot(x2 - x1, y2 - y1) < 30) return null;
    const pinA = bodyAt(world, x1, y1);
    const pinB = bodyAt(world, x2, y2);
    return makeRope(
      world, x1, y1, x2, y2,
      pinA ? localPointOf(pinA, x1, y1) : null,
      pinB ? localPointOf(pinB, x2, y2) : null,
    );
  }
  return null;
}

export function eraseAt(world, x, y) {
  const b = bodyAt(world, x, y);
  if (!b) return false;
  if (b.static && b.kind === 'ground') return false;
  removeBody(world, b);
  return true;
}

// Grab: hold a body to the mouse with a stiff spring each step.
export function createGrabber(world) {
  const grab = { body: null, active: false, mx: 0, my: 0, constraint: null };
  grab.start = (body, mx, my) => {
    grab.body = body;
    grab.mx = mx;
    grab.my = my;
    grab.active = true;
    // No constraint: the spring in grab.apply() does the holding.
  };
  grab.move = (mx, my) => { grab.mx = mx; grab.my = my; };
  grab.stop = () => {
    grab.active = false;
    grab.body = null;
  };
  // The constraint's far end is the mouse: solve it by pulling the body.
  grab.apply = () => {
    if (!grab.active || !grab.body || grab.body.invMass === 0) return;
    const b = grab.body;
    const dx = grab.mx - b.x;
    const dy = grab.my - b.y;
    b.vx += dx * 0.35;
    b.vy += dy * 0.35;
    b.vx *= 0.85;
    b.vy *= 0.85;
  };
  return grab;
}
