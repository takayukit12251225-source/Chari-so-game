import { CHAR_X, CHAR_W, CHAR_H } from './constants.js';

let obstacles = [];

export function resetObstacles() { obstacles = []; }

/**
 * Spawn an obstacle at (x, groundY).
 * Returns the obstacle object so the caller can place an item above it.
 */
export function spawnObstacle(x, groundY) {
  const type = Math.random() < 0.55 ? 'rock' : 'cactus';
  const ow   = type === 'rock' ? 30 + Math.random() * 20 : 22;
  const oh   = type === 'rock' ? 26 + Math.random() * 18 : 40 + Math.random() * 30;
  const obs  = { x, y: groundY - oh, w: ow, h: oh, type };
  obstacles.push(obs);
  return obs;
}

export function updateObstacles(speed) {
  for (const o of obstacles) o.x -= speed;
  obstacles = obstacles.filter(o => o.x + o.w > -20);
}

/** Returns true if the player (top at cy, fixed CHAR_X) overlaps any obstacle. */
export function checkCollision(cy) {
  for (const o of obstacles) {
    if (CHAR_X + 10         < o.x + o.w - 4 &&
        CHAR_X + CHAR_W - 10 > o.x + 4        &&
        cy + 10             < o.y + o.h       &&
        cy + CHAR_H - 8     > o.y + 4) {
      return true;
    }
  }
  return false;
}

export function drawObstacles(ctx) {
  for (const o of obstacles) {
    o.type === 'rock' ? _drawRock(ctx, o) : _drawCactus(ctx, o);
  }
}

// ─── Rock ─────────────────────────────────────────────────────────────────────
function _drawRock(ctx, o) {
  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath();
  ctx.ellipse(o.x + o.w/2, o.y + o.h + 2, o.w/2, 5, 0, 0, Math.PI*2);
  ctx.fill();

  // Body
  ctx.fillStyle = '#78909C';
  ctx.beginPath();
  ctx.moveTo(o.x + o.w*0.1,  o.y + o.h);
  ctx.quadraticCurveTo(o.x - 4,        o.y + o.h*0.5,  o.x + o.w*0.15, o.y + o.h*0.12);
  ctx.quadraticCurveTo(o.x + o.w*0.5,  o.y - 4,         o.x + o.w*0.85, o.y + o.h*0.12);
  ctx.quadraticCurveTo(o.x + o.w + 4,  o.y + o.h*0.5,  o.x + o.w*0.9,  o.y + o.h);
  ctx.closePath();
  ctx.fill();

  // Highlight
  ctx.fillStyle = '#90A4AE';
  ctx.beginPath();
  ctx.ellipse(o.x + o.w*0.35, o.y + o.h*0.3, o.w*0.18, o.h*0.13, -0.3, 0, Math.PI*2);
  ctx.fill();
}

// ─── Cactus ───────────────────────────────────────────────────────────────────
function _drawCactus(ctx, o) {
  const cx = o.x + o.w / 2;
  const ay = o.y + o.h * 0.38; // arm height

  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.15)';
  ctx.beginPath();
  ctx.ellipse(cx, o.y + o.h + 2, o.w * 0.7, 4, 0, 0, Math.PI*2);
  ctx.fill();

  ctx.fillStyle = '#388E3C';

  // Main stem
  ctx.beginPath(); ctx.roundRect(cx - 6, o.y, 12, o.h, 4); ctx.fill();

  // Left arm
  ctx.beginPath(); ctx.roundRect(o.x,           ay - 7,  cx - o.x - 6,        9,  3); ctx.fill();
  ctx.beginPath(); ctx.roundRect(o.x,           ay - 26, 9,                   26,  3); ctx.fill();

  // Right arm
  ctx.beginPath(); ctx.roundRect(cx + 6,        ay - 7,  o.x + o.w - cx - 6,  9,  3); ctx.fill();
  ctx.beginPath(); ctx.roundRect(o.x + o.w - 9, ay - 26, 9,                   26,  3); ctx.fill();

  // Highlight on stem
  ctx.fillStyle = '#43A047';
  ctx.beginPath(); ctx.roundRect(cx - 3, o.y + 4, 5, o.h * 0.55, 2); ctx.fill();
}
