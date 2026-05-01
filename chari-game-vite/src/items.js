import { CHAR_X, CHAR_W, CHAR_H } from './constants.js';

let items = [];

export function resetItems() { items = []; }

export function spawnItem(x, y, type) {
  items.push({ x, y, type, angle: 0, bob: Math.random() * Math.PI * 2 });
}

export function updateItems(speed) {
  for (const it of items) {
    it.x    -= speed;
    it.angle += 0.045;
  }
  items = items.filter(it => it.x > -60);
}

/**
 * Checks if the player (top at cy) overlaps any item.
 * Returns 'flat' | 'invincible' | null and removes the picked-up item.
 */
export function checkPickup(cy) {
  for (let i = items.length - 1; i >= 0; i--) {
    const it = items[i];
    if (it.x > CHAR_X - 5     && it.x < CHAR_X + CHAR_W &&
        it.y > cy - 10         && it.y < cy + CHAR_H + 10) {
      const { type } = it;
      items.splice(i, 1);
      return type;
    }
  }
  return null;
}

export function drawItems(ctx) {
  for (const it of items) {
    const yb    = it.y + Math.sin(it.angle * 2 + it.bob) * 5; // bobbing
    const isFlat = it.type === 'flat';
    const col    = isFlat ? '#00E5FF' : '#FFD740';
    const col2   = isFlat ? '#B2EBF2' : '#FFF9C4';
    const label  = isFlat ? 'FLAT'    : '無敵';

    ctx.shadowColor = col; ctx.shadowBlur = 14;
    _drawStar(ctx, it.x, yb, 15, col,  it.angle);
    _drawStar(ctx, it.x, yb, 12, col2, it.angle + 0.3);
    ctx.shadowBlur = 0;

    ctx.fillStyle = col2;
    ctx.font = 'bold 9px Arial'; ctx.textAlign = 'center';
    ctx.fillText(label, it.x, yb + 27);
  }
}

// ─── Star helper ──────────────────────────────────────────────────────────────
function _drawStar(ctx, x, y, r, col, angle) {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(angle);
  ctx.fillStyle = col;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = i * Math.PI / 5 - Math.PI / 2;
    const d = i % 2 === 0 ? r : r * 0.42;
    i === 0 ? ctx.moveTo(Math.cos(a)*d, Math.sin(a)*d)
            : ctx.lineTo(Math.cos(a)*d, Math.sin(a)*d);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}
