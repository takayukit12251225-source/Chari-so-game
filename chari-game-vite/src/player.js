import {
  CHAR_X, CHAR_W, CHAR_H,
  H, GROUND_Y, GRAVITY, JUMP_VEL, JUMP2_VEL,
} from './constants.js';

// ─── State ──────────────────────────────────────────────────────────────────
let cy       = GROUND_Y - CHAR_H; // top-left Y of character bounding box
let cvy      = 0;                  // vertical velocity
let jumps    = 0;                  // 0=on ground, 1=first jump, 2=double jumped
let onGround = true;
let animTick = 0;                  // local tick for wheel/leg animation

// ─── Public API ──────────────────────────────────────────────────────────────

export function resetPlayer() {
  cy       = GROUND_Y - CHAR_H;
  cvy      = 0;
  jumps    = 0;
  onGround = true;
  animTick = 0;
}

/** Returns true if a jump was consumed (caller can play sfx). */
export function tryJump() {
  if (jumps >= 2) return false;
  cvy      = jumps === 0 ? JUMP_VEL : JUMP2_VEL;
  onGround = false;
  jumps++;
  return true;
}

/**
 * Update physics.
 * Returns 'fell' if the player has fallen off screen, null otherwise.
 */
/**
 * @param {Array}   terrain
 * @param {boolean} flatActive - when true, treat ground as flat GROUND_Y (no holes)
 */
export function updatePlayer(terrain, flatActive = false) {
  animTick++;
  cvy += GRAVITY;
  cy  += cvy;

  const flatChunk = { groundY: GROUND_Y, isHole: false };
  const lChunk = flatActive ? flatChunk : _getChunk(terrain, CHAR_X + 4);
  const rChunk = flatActive ? flatChunk : _getChunk(terrain, CHAR_X + CHAR_W - 6);
  const lHole  = !lChunk || lChunk.isHole;
  const rHole  = !rChunk || rChunk.isHole;

  // Step collision: only block when stepping UP, allow stepping DOWN
  if (!flatActive && onGround && lChunk && rChunk && !lHole && !rHole) {
    const lHeight = lChunk.groundY;
    const rHeight = rChunk.groundY;
    // Only collide when right (forward) is higher = stepping up (lower Y value)
    if (rHeight < lHeight) {
      const stepUp = lHeight - rHeight;
      if (stepUp > 35) return 'fell'; // too steep to climb
    }
  }

  if (lHole && rHole) {
    onGround = false;
    return cy > GROUND_Y + 70 ? 'fell' : null;
  }

  const groundY = lHole ? rChunk.groundY : lChunk.groundY;
  const top     = groundY - CHAR_H;

  if (cy >= top && cvy >= 0) {
    cy       = top;
    cvy      = 0;
    onGround = true;
    jumps    = 0;
  } else {
    onGround = false;
  }
  return null;
}

export function drawPlayer(ctx, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  _drawBike(ctx);
  ctx.restore();
}

export function getPlayerY()      { return cy; }
export function isPlayerOnGround() { return onGround; }

// ─── Terrain helper ──────────────────────────────────────────────────────────

function _getChunk(terrain, x) {
  for (const t of terrain) {
    if (x >= t.x && x < t.x + t.w) return t;
  }
  return null;
}

// ─── Drawing ─────────────────────────────────────────────────────────────────

function _drawBike(ctx) {
  const bx  = CHAR_X - 12;       // bike frame left edge
  const by  = cy + CHAR_H;        // wheel Y (ground contact level)
  const rot = animTick * 0.16;    // wheel rotation angle

  _drawWheel(ctx, bx + 8,  by - 13, rot); // rear wheel
  _drawWheel(ctx, bx + 46, by - 13, rot); // front wheel

  // ── Frame ──
  ctx.strokeStyle = '#E53935';
  ctx.lineWidth   = 3;
  [
    [bx+8,  by-13, bx+46, by-13], // bottom tube
    [bx+12, by-13, bx+22, by-36], // seat tube
    [bx+22, by-36, bx+38, by-32], // top tube
    [bx+38, by-32, bx+46, by-13], // down tube
    [bx+8,  by-13, bx+24, by-22], // chain stay
  ].forEach(([x1,y1,x2,y2]) => {
    ctx.beginPath(); ctx.moveTo(x1,y1); ctx.lineTo(x2,y2); ctx.stroke();
  });

  // Seat post
  ctx.beginPath(); ctx.moveTo(bx+22, by-36); ctx.lineTo(bx+19, by-44); ctx.stroke();
  // Handlebar post
  ctx.beginPath(); ctx.moveTo(bx+38, by-32); ctx.lineTo(bx+40, by-46); ctx.stroke();

  // Seat
  ctx.fillStyle = '#4A148C';
  ctx.beginPath(); ctx.roundRect(bx+10, by-48, 22, 6, 3); ctx.fill();

  // Handlebar
  ctx.strokeStyle = '#333'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(bx+35, by-46); ctx.lineTo(bx+46, by-42); ctx.stroke();

  // ── Animated crank ──
  const crankCX = bx + 24, crankCY = by - 22;
  const crankR  = 11;
  const la      = animTick * 0.13;
  ctx.strokeStyle = '#555'; ctx.lineWidth = 2;
  for (let s = 0; s < 2; s++) {
    const sa = la + s * Math.PI;
    ctx.beginPath();
    ctx.moveTo(crankCX, crankCY);
    ctx.lineTo(crankCX + Math.cos(sa) * crankR, crankCY + Math.sin(sa) * crankR);
    ctx.stroke();
  }
  ctx.fillStyle = '#333';
  for (let s = 0; s < 2; s++) {
    const sa = la + s * Math.PI;
    const px = crankCX + Math.cos(sa) * crankR;
    const py = crankCY + Math.sin(sa) * crankR;
    ctx.beginPath(); ctx.roundRect(px - 5, py - 2, 10, 4, 1); ctx.fill();
  }

  // ── Rider ──

  // IK legs — back leg drawn first (s=1), front leg on top (s=0)
  const hipX = bx + 20, hipY = by - 40;
  const L1 = 22, L2 = 19;
  ctx.lineCap = 'round';
  for (let s = 1; s >= 0; s--) {
    const pa  = la + s * Math.PI;
    const px  = crankCX + Math.cos(pa) * crankR;
    const py  = crankCY + Math.sin(pa) * crankR;
    const ddx = px - hipX, ddy = py - hipY;
    const dist  = Math.max(Math.hypot(ddx, ddy), 0.5);
    const d     = Math.min(dist, L1 + L2 - 0.5);
    const cosA  = Math.max(-1, Math.min(1, (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d)));
    const alpha = Math.acos(cosA);
    const kAngle = Math.atan2(ddy, ddx) - alpha;  // knee bends forward
    const kx = hipX + Math.cos(kAngle) * L1;
    const ky = hipY + Math.sin(kAngle) * L1;
    ctx.strokeStyle = s === 0 ? '#1565C0' : '#1E4D99';
    ctx.lineWidth   = s === 0 ? 5 : 4;
    ctx.beginPath(); ctx.moveTo(hipX, hipY); ctx.lineTo(kx, ky); ctx.lineTo(px, py); ctx.stroke();
  }

  // Torso
  ctx.strokeStyle = '#1E88E5'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(bx+20, by-38); ctx.lineTo(bx+33, by-56); ctx.stroke();

  // Arms
  ctx.strokeStyle = '#1976D2'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(bx+33, by-53); ctx.lineTo(bx+41, by-44); ctx.stroke();

  // ── Helmet + cute anime face ──
  const hx = bx + 35, hy = by - 66;
  // Helmet body
  ctx.fillStyle = '#FDD835'; ctx.beginPath(); ctx.arc(hx, hy, 11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#F9A825'; ctx.beginPath(); ctx.arc(hx, hy, 11, Math.PI, 0); ctx.fill();
  // Face skin covers lower helmet
  ctx.fillStyle = '#FFCCBC'; ctx.beginPath(); ctx.arc(hx, hy + 3, 8, 0, Math.PI * 2); ctx.fill();
  // Brim + stripe re-drawn on top of skin
  ctx.fillStyle = '#FDD835'; ctx.fillRect(hx - 12, hy, 24, 5);
  ctx.fillStyle = '#E53935'; ctx.fillRect(hx - 10, hy - 1, 20, 4);
  // Big anime eyes (drawn below brim)
  const eyeY = hy + 6;
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.ellipse(hx + 3.5, eyeY, 3.2, 4.2, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(hx - 3.5, eyeY, 3.2, 4.2, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#3F51B5';
  ctx.beginPath(); ctx.ellipse(hx + 3.5, eyeY + 0.5, 2.1, 3.0, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(hx - 3.5, eyeY + 0.5, 2.1, 3.0, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#111';
  ctx.beginPath(); ctx.arc(hx + 3.7, eyeY + 0.8, 1.2, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(hx - 3.3, eyeY + 0.8, 1.2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(hx + 2.6, eyeY - 1.3, 1.0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(hx - 4.4, eyeY - 1.3, 1.0, 0, Math.PI * 2); ctx.fill();
  // Rosy cheeks
  ctx.fillStyle = 'rgba(255,100,100,0.35)';
  ctx.beginPath(); ctx.ellipse(hx + 6.5, hy + 8, 2.5, 1.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(hx - 6.5, hy + 8, 2.5, 1.5, 0, 0, Math.PI * 2); ctx.fill();
  // Smile
  ctx.strokeStyle = '#c07070'; ctx.lineWidth = 1.2; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(hx, hy + 7, 2.8, 0.2, Math.PI - 0.2); ctx.stroke();
}

function _drawWheel(ctx, wx, wy, rot) {
  ctx.strokeStyle = '#212121'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(wx, wy, 16, 0, Math.PI*2); ctx.stroke();

  // Spokes
  ctx.strokeStyle = '#555'; ctx.lineWidth = 1.5;
  for (let i = 0; i < 6; i++) {
    const a = rot + i * Math.PI / 3;
    ctx.beginPath();
    ctx.moveTo(wx, wy);
    ctx.lineTo(wx + Math.cos(a)*14, wy + Math.sin(a)*14);
    ctx.stroke();
  }

  // Hub
  ctx.fillStyle = '#333'; ctx.beginPath(); ctx.arc(wx, wy, 3, 0, Math.PI*2); ctx.fill();
}
