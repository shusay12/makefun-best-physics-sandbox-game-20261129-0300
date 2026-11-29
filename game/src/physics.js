// physics.js — Tumbleworks' own 2D rigid-body engine, written from scratch.
// Semi-implicit Euler integration, circle/box bodies, SAT box-box collision,
// circle-box and circle-circle narrowphase, impulse resolution with friction
// and restitution, and position-based distance constraints (ropes, pins).
// No external code: every line here is the game's own.

export function createWorld(options = {}) {
  return {
    gravity: options.gravity ?? 980,
    width: options.width ?? 1280,
    height: options.height ?? 800,
    bodies: [],
    constraints: [],
    particles: [],
    time: 0,
    stepCount: 0,
    onCollide: null,
    onExplode: null,
  };
}

let nextBodyId = 1;

export function addBody(world, body) {
  body.id = nextBodyId++;
  body.vx = body.vx ?? 0;
  body.vy = body.vy ?? 0;
  body.angle = body.angle ?? 0;
  body.angVel = body.angVel ?? 0;
  body.restitution = body.restitution ?? 0.2;
  body.friction = body.friction ?? 0.6;
  body.density = body.density ?? 1;
  body.alive = true;
  if (body.static) {
    body.invMass = 0;
    body.invInertia = 0;
  } else if (body.shape === 'circle') {
    body.mass = Math.PI * body.r * body.r * body.density * 0.001;
    body.invMass = 1 / body.mass;
    body.inertia = 0.5 * body.mass * body.r * body.r;
    body.invInertia = 1 / body.inertia;
  } else {
    const w = body.hw * 2;
    const h = body.hh * 2;
    body.mass = w * h * body.density * 0.001;
    body.invMass = 1 / body.mass;
    body.inertia = (body.mass * (w * w + h * h)) / 12;
    body.invInertia = 1 / body.inertia;
  }
  world.bodies.push(body);
  return body;
}

export function removeBody(world, body) {
  body.alive = false;
  world.bodies = world.bodies.filter((b) => b !== body);
  world.constraints = world.constraints.filter((c) => c.a !== body && c.b !== body);
}

export function addConstraint(world, constraint) {
  constraint.stiffness = constraint.stiffness ?? 1;
  world.constraints.push(constraint);
  return constraint;
}

// A pin holds one body point (or a world point) to a fixed spot.
export function addPin(world, body, localX, localY, worldX, worldY) {
  const anchor = addBody(world, {
    shape: 'circle', x: worldX, y: worldY, r: 2, static: true, kind: 'anchor', hidden: true,
  });
  return addConstraint(world, { a: body, b: anchor, ax: localX, ay: localY, bx: 0, by: 0, rest: 0 });
}

function bodyPoint(body, lx, ly) {
  if (body.shape === 'circle') return { x: body.x + lx, y: body.y + ly };
  const c = Math.cos(body.angle);
  const s = Math.sin(body.angle);
  return { x: body.x + lx * c - ly * s, y: body.y + lx * s + ly * c };
}

function boxCorners(body) {
  const c = Math.cos(body.angle);
  const s = Math.sin(body.angle);
  const out = [];
  for (const [lx, ly] of [[-body.hw, -body.hh], [body.hw, -body.hh], [body.hw, body.hh], [-body.hw, body.hh]]) {
    out.push({ x: body.x + lx * c - ly * s, y: body.y + lx * s + ly * c });
  }
  return out;
}

function project(corners, ax, ay) {
  let lo = Infinity;
  let hi = -Infinity;
  for (const p of corners) {
    const d = p.x * ax + p.y * ay;
    if (d < lo) lo = d;
    if (d > hi) hi = d;
  }
  return [lo, hi];
}

function applyImpulse(body, jx, jy, px, py) {
  if (body.invMass === 0) return;
  body.vx += jx * body.invMass;
  body.vy += jy * body.invMass;
  const rx = px - body.x;
  const ry = py - body.y;
  body.angVel += body.invInertia * (rx * jy - ry * jx);
}

// Positional + impulse resolution for one contact.
function resolveContact(world, a, b, nx, ny, penetration, px, py) {
  const rvx = b.vx - a.vx;
  const rvy = b.vy - a.vy;
  const vn = rvx * nx + rvy * ny;
  const invSum = a.invMass + b.invMass;
  if (invSum === 0) return;
  // Positional correction (split by inverse mass). Full correction with a
  // tiny slop, so tall stacks do not slowly sink through their supports.
  const percent = 1.0;
  const slop = 0.1;
  const corr = Math.max(penetration - slop, 0) * percent / invSum;
  a.x -= nx * corr * a.invMass;
  a.y -= ny * corr * a.invMass;
  b.x += nx * corr * b.invMass;
  b.y += ny * corr * b.invMass;
  // Restitution impulse, only when approaching.
  if (vn < 0) {
    const e = Math.min(a.restitution, b.restitution);
    const j = (-(1 + e) * vn) / invSum;
    applyImpulse(a, -nx * j, -ny * j, px, py);
    applyImpulse(b, nx * j, ny * j, px, py);
    const impact = Math.abs(vn);
    if (impact > 90 && world.onCollide) world.onCollide(a, b, impact, px, py);
    // Friction impulse.
    const tx = -ny;
    const ty = nx;
    const vt = rvx * tx + rvy * ty;
    const mu = Math.sqrt(a.friction * b.friction);
    const jt = Math.max(-mu * j, Math.min(mu * j, -vt / invSum));
    applyImpulse(a, -tx * jt, -ty * jt, px, py);
    applyImpulse(b, tx * jt, ty * jt, px, py);
  }
}

function collideCircleCircle(world, a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const distSq = dx * dx + dy * dy;
  const min = a.r + b.r;
  if (distSq >= min * min || distSq === 0) return;
  const dist = Math.sqrt(distSq);
  const nx = dx / dist;
  const ny = dy / dist;
  resolveContact(world, a, b, nx, ny, min - dist, (a.x + b.x) / 2, (a.y + b.y) / 2);
}

function collideCircleBox(world, circle, box) {
  const c = Math.cos(-box.angle);
  const s = Math.sin(-box.angle);
  const dx = circle.x - box.x;
  const dy = circle.y - box.y;
  const lx = dx * c - dy * s;
  const ly = dx * s + dy * c;
  const cx = Math.max(-box.hw, Math.min(box.hw, lx));
  const cy = Math.max(-box.hh, Math.min(box.hh, ly));
  const ddx = lx - cx;
  const ddy = ly - cy;
  const distSq = ddx * ddx + ddy * ddy;
  if (distSq >= circle.r * circle.r) return;
  let nx;
  let ny;
  let pen;
  let px;
  let py;
  if (distSq === 0) {
    // Circle centre inside the box: push out along the shallowest axis.
    const ox = box.hw - Math.abs(lx);
    const oy = box.hh - Math.abs(ly);
    const cc = Math.cos(box.angle);
    const ss = Math.sin(box.angle);
    if (ox < oy) {
      const sgn = lx >= 0 ? 1 : -1;
      nx = cc * sgn; ny = ss * sgn; pen = ox + circle.r;
    } else {
      const sgn = ly >= 0 ? 1 : -1;
      nx = -ss * sgn; ny = cc * sgn; pen = oy + circle.r;
    }
    px = circle.x; py = circle.y;
  } else {
    const dist = Math.sqrt(distSq);
    const cc = Math.cos(box.angle);
    const ss = Math.sin(box.angle);
    nx = (ddx * cc - ddy * ss) / dist;
    ny = (ddx * ss + ddy * cc) / dist;
    pen = circle.r - dist;
    px = box.x + cx * cc - cy * ss;
    py = box.y + cx * ss + cy * cc;
  }
  resolveContact(world, box, circle, nx, ny, pen, px, py);
}

function collideBoxBox(world, a, b) {
  const ca = boxCorners(a);
  const cb = boxCorners(b);
  const axes = [];
  for (const body of [a, b]) {
    const c = Math.cos(body.angle);
    const s = Math.sin(body.angle);
    axes.push([c, s], [-s, c]);
  }
  let minOverlap = Infinity;
  let bestAxis = null;
  for (const [ax, ay] of axes) {
    const [alo, ahi] = project(ca, ax, ay);
    const [blo, bhi] = project(cb, ax, ay);
    const overlap = Math.min(ahi, bhi) - Math.max(alo, blo);
    if (overlap <= 0) return;
    if (overlap < minOverlap) {
      minOverlap = overlap;
      bestAxis = [ax, ay];
    }
  }
  let [nx, ny] = bestAxis;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  if (dx * nx + dy * ny < 0) { nx = -nx; ny = -ny; }
  // Contact point: average of the deepest vertex of each box inside the other.
  let px = (a.x + b.x) / 2;
  let py = (a.y + b.y) / 2;
  let found = 0;
  let sx = 0;
  let sy = 0;
  for (const p of ca) {
    const rel = { x: p.x - b.x, y: p.y - b.y };
    const c = Math.cos(-b.angle);
    const s = Math.sin(-b.angle);
    const lx = rel.x * c - rel.y * s;
    const ly = rel.x * s + rel.y * c;
    if (Math.abs(lx) <= b.hw && Math.abs(ly) <= b.hh) { sx += p.x; sy += p.y; found++; }
  }
  for (const p of cb) {
    const rel = { x: p.x - a.x, y: p.y - a.y };
    const c = Math.cos(-a.angle);
    const s = Math.sin(-a.angle);
    const lx = rel.x * c - rel.y * s;
    const ly = rel.x * s + rel.y * c;
    if (Math.abs(lx) <= a.hw && Math.abs(ly) <= a.hh) { sx += p.x; sy += p.y; found++; }
  }
  if (found > 0) { px = sx / found; py = sy / found; }
  resolveContact(world, a, b, nx, ny, minOverlap, px, py);
}

function collidePair(world, a, b) {
  if (a.invMass === 0 && b.invMass === 0) return;
  if (a.shape === 'circle' && b.shape === 'circle') collideCircleCircle(world, a, b);
  else if (a.shape === 'circle' && b.shape === 'box') collideCircleBox(world, a, b);
  else if (a.shape === 'box' && b.shape === 'circle') collideCircleBox(world, b, a);
  else collideBoxBox(world, a, b);
}

function solveConstraint(world, c) {
  const pa = bodyPoint(c.a, c.ax, c.ay);
  const pb = bodyPoint(c.b, c.bx, c.by);
  let dx = pb.x - pa.x;
  let dy = pb.y - pa.y;
  const dist = Math.hypot(dx, dy);
  if (dist === 0) return;
  const diff = (dist - c.rest) / dist;
  const invSum = c.a.invMass + c.b.invMass;
  if (invSum === 0) return;
  const k = c.stiffness * 0.5;
  const ox = dx * diff * k;
  const oy = dy * diff * k;
  c.a.x += ox * (c.a.invMass / invSum);
  c.a.y += oy * (c.a.invMass / invSum);
  c.b.x -= ox * (c.b.invMass / invSum);
  c.b.y -= oy * (c.b.invMass / invSum);
}

export function explodeBomb(world, bomb, radius, power) {
  const victims = [];
  for (const body of world.bodies) {
    if (body === bomb || body.invMass === 0) continue;
    const dx = body.x - bomb.x;
    const dy = body.y - bomb.y;
    const d = Math.hypot(dx, dy);
    if (d < radius + (body.r ?? body.hw)) {
      const fall = 1 - d / (radius + 80);
      const f = power * Math.max(0.25, fall);
      const nx = d === 0 ? 0 : dx / d;
      const ny = d === 0 ? -1 : dy / d;
      body.vx += nx * f * body.invMass * 60;
      body.vy += ny * f * body.invMass * 60 - 120;
      body.angVel += (nx * 0.5 - 0.5) * 4;
      victims.push(body);
    }
  }
  if (world.onExplode) world.onExplode(bomb, victims);
  removeBody(world, bomb);
}

export function stepWorld(world, dt) {
  const sub = 2;
  const h = dt / sub;
  for (let s = 0; s < sub; s++) {
    for (const body of world.bodies) {
      if (body.invMass === 0) continue;
      body.vy += world.gravity * h;
      body.vx *= 0.9995;
      body.vy *= 0.9995;
      body.angVel *= 0.995;
      body.x += body.vx * h;
      body.y += body.vy * h;
      body.angle += body.angVel * h;
      // Gentle rest: stop bodies that are barely moving so towers settle.
      if (Math.abs(body.vx) < 1.5 && Math.abs(body.vy) < 1.5 && Math.abs(body.angVel) < 0.02) {
        body.vx = 0; body.vy = 0; body.angVel = 0;
      }
      // Bomb fuse burns down.
      if (body.kind === 'bomb' && body.fuse !== undefined) {
        body.fuse -= h;
        if (body.fuse <= 0) explodeBomb(world, body, 190, 26);
      }
    }
    const list = world.bodies;
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < list.length; i++) {
        for (let j = i + 1; j < list.length; j++) {
          const a = list[i];
          const b = list[j];
          // Cheap broadphase: skip pairs far apart.
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const reach = (a.r ?? Math.hypot(a.hw, a.hh)) + (b.r ?? Math.hypot(b.hw, b.hh));
          if (dx * dx + dy * dy > (reach + 4) * (reach + 4)) continue;
          collidePair(world, a, b);
        }
      }
    }
    for (let iter = 0; iter < 6; iter++) {
      for (const c of world.constraints) solveConstraint(world, c);
    }
    // World bounds: soft walls left/right/top, floor handled by ground bodies.
    for (const body of world.bodies) {
      if (body.invMass === 0) continue;
      const r = body.r ?? Math.hypot(body.hw, body.hh);
      if (body.x < r) { body.x = r; body.vx = Math.abs(body.vx) * 0.3; }
      if (body.x > world.width - r) { body.x = world.width - r; body.vx = -Math.abs(body.vx) * 0.3; }
      if (body.y < r) { body.y = r; body.vy = Math.abs(body.vy) * 0.3; }
      if (body.y > world.height + 200) {
        // Fell out of the world: respawn-safe removal for stray parts.
        body.y = world.height + 200;
        body.vy = 0; body.vx = 0;
      }
    }
  }
  world.time += dt;
  world.stepCount++;
}

// Deterministic snapshot of every dynamic body, for the determinism test.
// Body ids are left out: they come from a session-global counter.
export function worldSnapshot(world) {
  return world.bodies
    .filter((b) => b.invMass !== 0)
    .map((b) => `${b.x.toFixed(3)},${b.y.toFixed(3)},${b.angle.toFixed(4)}`)
    .join('|');
}
