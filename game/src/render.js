// render.js — draws everything Tumbleworks shows: sky, ground, parts with
// material texture, ropes, particles, the toolbar, and the HUD. All drawing
// is canvas 2D; the screenshot scenes render through this same code path.

import { VIEW_W, VIEW_H, TOP_H, LEFT_W, toolButtons, topButtons, levelTabs } from './tools.js';
import { PART_DEFS } from './parts.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawStar(ctx, x, y, r, color, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const ang = (i * Math.PI) / 5 - Math.PI / 2;
    const rad = i % 2 === 0 ? r : r * 0.45;
    const px = x + Math.cos(ang) * rad;
    const py = y + Math.sin(ang) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawBody(ctx, b, time) {
  if (b.hidden) return;
  ctx.save();
  ctx.translate(b.x, b.y);
  if (b.shape === 'box') ctx.rotate(b.angle);
  const shade = (base, dark) => {
    const g = ctx.createLinearGradient(0, -20, 0, 20);
    g.addColorStop(0, base);
    g.addColorStop(1, dark);
    return g;
  };
  if (b.shape === 'circle') {
    if (b.kind === 'ball' || b.kind === 'roller') {
      ctx.fillStyle = shade(b.color, '#7a1f1f');
      ctx.beginPath(); ctx.arc(0, 0, b.r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.beginPath(); ctx.arc(-b.r * 0.35, -b.r * 0.4, b.r * 0.28, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      if (b.kind === 'roller') ctx.fillText('GO', 0, 1);
    } else if (b.kind === 'wheel') {
      ctx.fillStyle = '#2e3d55';
      ctx.beginPath(); ctx.arc(0, 0, b.r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = b.color;
      ctx.beginPath(); ctx.arc(0, 0, b.r - 5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#dfe8f5'; ctx.lineWidth = 3;
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3 + (b.angle || 0);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * (b.r - 6), Math.sin(a) * (b.r - 6));
        ctx.stroke();
      }
      ctx.fillStyle = '#2e3d55';
      ctx.beginPath(); ctx.arc(0, 0, 6, 0, Math.PI * 2); ctx.fill();
    } else if (b.kind === 'bomb') {
      ctx.fillStyle = '#2b2f36';
      ctx.beginPath(); ctx.arc(0, 0, b.r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#565d6b'; ctx.lineWidth = 2; ctx.stroke();
      ctx.strokeStyle = '#8a6d4b'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(0, -b.r); ctx.quadraticCurveTo(6, -b.r - 8, 10, -b.r - 6); ctx.stroke();
      const spark = 2 + Math.sin(time * 18) * 1.5;
      ctx.fillStyle = '#ffb703';
      ctx.beginPath(); ctx.arc(10, -b.r - 6, Math.max(1, spark), 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('3s', 0, 1);
    } else if (b.kind === 'anchor') {
      ctx.fillStyle = '#5b6470';
      ctx.beginPath(); ctx.arc(0, 0, b.r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#e8ecf1'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#e8ecf1';
      ctx.beginPath(); ctx.arc(0, 0, 2.5, 0, Math.PI * 2); ctx.fill();
    } else if (b.kind === 'rope') {
      ctx.fillStyle = '#6d543a';
      ctx.beginPath(); ctx.arc(0, 0, b.r, 0, Math.PI * 2); ctx.fill();
    }
  } else {
    const w = b.hw * 2;
    const h = b.hh * 2;
    if (b.kind === 'beam' || b.kind === 'plank') {
      ctx.fillStyle = shade(b.color, '#8a5a22');
      roundRect(ctx, -b.hw, -b.hh, w, h, 4);
      ctx.fill();
      ctx.strokeStyle = 'rgba(90,50,10,0.6)'; ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-b.hw + 6, -2); ctx.lineTo(b.hw - 6, -2);
      ctx.moveTo(-b.hw + 6, 3); ctx.lineTo(b.hw - 6, 3);
      ctx.stroke();
      ctx.fillStyle = 'rgba(60,30,5,0.8)';
      ctx.beginPath(); ctx.arc(-b.hw + 7, 0, 2, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(b.hw - 7, 0, 2, 0, Math.PI * 2); ctx.fill();
    } else if (b.kind === 'target') {
      ctx.fillStyle = '#f2b705';
      roundRect(ctx, -b.hw, -b.hh, w, h, 3);
      ctx.fill();
      ctx.strokeStyle = '#c1272d'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#c1272d';
      ctx.beginPath(); ctx.arc(0, 0, 3, 0, Math.PI * 2); ctx.fill();
    } else if (b.kind === 'ground') {
      ctx.fillStyle = '#5d7a4e';
      ctx.fillRect(-b.hw, -b.hh, w, b.hh + 10);
      ctx.fillStyle = '#6a8f5a';
      ctx.fillRect(-b.hw, -b.hh + 8, w, h - 8);
      ctx.fillStyle = '#4c6440';
      for (let x = -b.hw + 12; x < b.hw; x += 26) {
        ctx.fillRect(x, -b.hh + 14, 4, 8);
        ctx.fillRect(x + 8, -b.hh + 22, 3, 6);
      }
    }
  }
  ctx.restore();
}

function drawSky(ctx, clouds, time) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  g.addColorStop(0, '#7ec8e3');
  g.addColorStop(0.55, '#a8d8ea');
  g.addColorStop(1, '#e8f3d8');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Sun.
  ctx.fillStyle = '#ffd23f';
  ctx.beginPath(); ctx.arc(1150, 110, 42, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,210,63,0.5)'; ctx.lineWidth = 10;
  ctx.beginPath(); ctx.arc(1150, 110, 52, 0, Math.PI * 2); ctx.stroke();
  // Clouds drift slowly; in screenshot mode time is frozen.
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (const c of clouds) {
    const x = ((c.x + time * c.speed) % (VIEW_W + 260)) - 130;
    ctx.beginPath();
    ctx.ellipse(x, c.y, 52, 18, 0, 0, Math.PI * 2);
    ctx.ellipse(x + 34, c.y + 4, 38, 14, 0, 0, Math.PI * 2);
    ctx.ellipse(x - 36, c.y + 5, 32, 12, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Distant hills.
  ctx.fillStyle = 'rgba(106,143,90,0.45)';
  ctx.beginPath();
  ctx.moveTo(0, 772);
  ctx.quadraticCurveTo(320, 640, 640, 760);
  ctx.quadraticCurveTo(960, 660, 1280, 750);
  ctx.lineTo(1280, 800); ctx.lineTo(0, 800);
  ctx.closePath(); ctx.fill();
}

function drawToolbar(ctx, state) {
  const { tool, level, score, stars, paused, soundOn, mouse, drag } = state;
  // Top bar.
  ctx.fillStyle = '#22303e';
  ctx.fillRect(0, 0, VIEW_W, TOP_H);
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 20px sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText('TUMBLEWORKS', 14, TOP_H / 2);
  ctx.fillStyle = '#9fb3c8';
  ctx.font = '11px sans-serif';
  ctx.fillText('physics sandbox', 192, TOP_H / 2 + 1);
  // Level tabs.
  let tx = 300;
  for (const tab of levelTabs()) {
    const w = 104;
    const active = tab.id === level.id;
    ctx.fillStyle = active ? '#ffd23f' : '#33465a';
    roundRect(ctx, tx, 10, w, 34, 6); ctx.fill();
    ctx.fillStyle = active ? '#22303e' : '#dbe7f3';
    ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(tab.label, tx + w / 2, 28);
    tab.x = tx; tab.y = 10; tab.w = w; tab.h = 34;
    tx += w + 6;
  }
  // Score + stars.
  ctx.fillStyle = '#dbe7f3';
  ctx.font = 'bold 15px sans-serif'; ctx.textAlign = 'left';
  ctx.fillText(`SCORE ${score}`, tx + 6, 28);
  drawStar(ctx, tx + 118, 27, 12, stars > 0 ? '#ffd23f' : '#5a6b7d');
  ctx.fillStyle = '#dbe7f3';
  ctx.fillText(`${stars}`, tx + 136, 28);
  // Top-right buttons.
  let bx = VIEW_W - 12;
  for (const b of topButtons()) {
    bx -= b.w;
    b.x = bx; b.y = 10; b.h = 34;
    const label = b.id === 'pause' ? (paused ? 'RESUME' : 'PAUSE') : b.id === 'sound' ? (soundOn ? 'SOUND' : 'MUTED') : b.label;
    ctx.fillStyle = '#33465a';
    roundRect(ctx, bx, 10, b.w, 34, 6); ctx.fill();
    ctx.fillStyle = '#dbe7f3';
    ctx.font = 'bold 12px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(label, bx + b.w / 2, 28);
    bx -= 8;
  }
  // Left panel.
  ctx.fillStyle = 'rgba(34,48,62,0.92)';
  ctx.fillRect(0, TOP_H, LEFT_W, VIEW_H - TOP_H);
  ctx.fillStyle = '#9fb3c8';
  ctx.font = 'bold 12px sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('BUILD TOOLS', 12, TOP_H + 22);
  for (const b of toolButtons()) {
    const active = b.id === tool;
    ctx.fillStyle = active ? b.color : '#33465a';
    roundRect(ctx, b.x, b.y, b.w, b.h, 8); ctx.fill();
    if (active) {
      ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 3;
      roundRect(ctx, b.x, b.y, b.w, b.h, 8); ctx.stroke();
    }
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 15px sans-serif'; ctx.textAlign = 'left';
    ctx.fillText(b.label, b.x + 12, b.y + 21);
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.font = '11px sans-serif';
    ctx.fillText(`[${b.key}]`, b.x + b.w - 34, b.y + 21);
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.font = '10px sans-serif';
    ctx.fillText(PART_DEFS[b.id].name === b.label ? '' : '', b.x + 12, b.y + 40);
  }
  // Hint line at the bottom of the panel.
  ctx.fillStyle = '#9fb3c8';
  ctx.font = '11px sans-serif';
  const hint = PART_DEFS[tool] ? PART_DEFS[tool].hint : '';
  wrapText(ctx, hint, 12, VIEW_H - 66, LEFT_W - 24, 14);
  ctx.fillStyle = '#5a6b7d';
  ctx.font = '10px sans-serif';
  ctx.fillText('Space pause · R restart', 12, VIEW_H - 14);
  // Ghost preview for drag tools.
  if (drag && (tool === 'beam' || tool === 'rope')) {
    ctx.save();
    ctx.strokeStyle = tool === 'beam' ? '#c98a3d' : '#8a6d4b';
    ctx.lineWidth = tool === 'beam' ? 12 : 4;
    ctx.globalAlpha = 0.65;
    ctx.beginPath(); ctx.moveTo(drag.x1, drag.y1); ctx.lineTo(mouse.x, mouse.y); ctx.stroke();
    ctx.restore();
  } else if (mouse && !mouse.inUi && (tool === 'ball' || tool === 'wheel' || tool === 'bomb' || tool === 'anchor' || tool === 'target' || tool === 'plank')) {
    ctx.save();
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = PART_DEFS[tool].color;
    const r = tool === 'wheel' ? 23 : tool === 'bomb' ? 14 : tool === 'anchor' ? 8 : tool === 'target' ? 14 : tool === 'plank' ? 10 : 17;
    ctx.beginPath(); ctx.arc(mouse.x, mouse.y, r, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
}

function wrapText(ctx, text, x, y, maxW, lineH) {
  const words = text.split(' ');
  let line = '';
  let cy = y;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, cy);
      line = word;
      cy += lineH;
    } else line = test;
  }
  if (line) ctx.fillText(line, x, cy);
}

export function render(ctx, state) {
  const { world, clouds, time, level, levelCtx, banner, paused } = state;
  drawSky(ctx, clouds, time);
  // Ropes as lines between constrained beads.
  ctx.save();
  ctx.strokeStyle = '#6d543a';
  ctx.lineWidth = 3;
  for (const c of world.constraints) {
    if (c.a.kind !== 'rope' && c.b.kind !== 'rope') continue;
    ctx.beginPath();
    ctx.moveTo(c.a.x, c.a.y);
    ctx.lineTo(c.b.x, c.b.y);
    ctx.stroke();
  }
  ctx.restore();
  // Bodies.
  for (const b of world.bodies) drawBody(ctx, b, time);
  // Star goal marker.
  if (levelCtx && levelCtx.starX !== undefined) {
    const collected = levelCtx.collected;
    const pulse = collected ? 0 : 1 + Math.sin(time * 3) * 0.12;
    drawStar(ctx, levelCtx.starX, levelCtx.starY, 26 * pulse, collected ? '#9fb3c8' : '#ffd23f', collected ? 0.5 : 1);
    if (!collected) {
      ctx.fillStyle = '#7a5b00';
      ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('REACH ME', levelCtx.starX, levelCtx.starY + 44);
    }
  }
  // Particles.
  for (const p of world.particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    ctx.restore();
  }
  // Level hint + goal line under the top bar.
  ctx.fillStyle = 'rgba(34,48,62,0.75)';
  roundRect(ctx, LEFT_W + 12, TOP_H + 10, 560, 30, 8); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 14px sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText(`${level.name} — ${level.short}`, LEFT_W + 24, TOP_H + 26);
  // Banner (win / lose / info), kept clear of the star at the top.
  if (banner) {
    ctx.fillStyle = banner.kind === 'win' ? 'rgba(46,125,50,0.92)' : banner.kind === 'lose' ? 'rgba(155,34,38,0.92)' : 'rgba(34,48,62,0.92)';
    roundRect(ctx, VIEW_W / 2 - 260, 216, 520, 64, 12); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 26px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(banner.title, VIEW_W / 2, 244);
    ctx.font = '14px sans-serif';
    ctx.fillText(banner.sub, VIEW_W / 2, 268);
  }
  if (paused) {
    ctx.fillStyle = 'rgba(10,16,24,0.45)';
    ctx.fillRect(0, TOP_H, VIEW_W, VIEW_H - TOP_H);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 34px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('PAUSED', VIEW_W / 2, VIEW_H / 2 - 10);
    ctx.font = '15px sans-serif';
    ctx.fillText('Space to resume · R to restart the level', VIEW_W / 2, VIEW_H / 2 + 22);
  }
  drawToolbar(ctx, state);
}
