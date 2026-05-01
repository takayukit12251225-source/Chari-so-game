import { W, H, GROUND_Y } from './constants.js';

// ─── Background ──────────────────────────────────────────────────────────────

export function drawBackground(ctx) {
  // Sky gradient
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  sky.addColorStop(0, '#42A5F5');
  sky.addColorStop(1, '#B3E5FC');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, GROUND_Y);

  // Sun
  ctx.fillStyle = '#FFF9C4'; ctx.beginPath(); ctx.arc(W-80, 55, 36, 0, Math.PI*2); ctx.fill();
  ctx.fillStyle = '#FFF176'; ctx.beginPath(); ctx.arc(W-80, 55, 28, 0, Math.PI*2); ctx.fill();

  // Abyss below ground line
  const abyss = ctx.createLinearGradient(0, GROUND_Y, 0, H);
  abyss.addColorStop(0, '#1A237E');
  abyss.addColorStop(1, '#00000A');
  ctx.fillStyle = abyss;
  ctx.fillRect(0, GROUND_Y, W, H - GROUND_Y);
}

// ─── Clouds ───────────────────────────────────────────────────────────────────

export function drawClouds(ctx, clouds) {
  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  for (const c of clouds) {
    ctx.beginPath();
    ctx.arc(c.x + c.w*0.25, c.y+14, 18, 0, Math.PI*2);
    ctx.arc(c.x + c.w*0.5,  c.y+6,  25, 0, Math.PI*2);
    ctx.arc(c.x + c.w*0.75, c.y+14, 18, 0, Math.PI*2);
    ctx.fill();
  }
}

// ─── Terrain ─────────────────────────────────────────────────────────────────

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {Array} terrain  - array of { x, w, groundY, isHole }
 * @param {boolean} flatOverride - when true, holes are filled and height is normalised
 */
export function drawTerrain(ctx, terrain, flatOverride = false) {
  for (const t of terrain) {
    if (t.isHole && !flatOverride) continue;

    const gY = flatOverride ? GROUND_Y : t.groundY;
    const isLarge = t.isLargeStep && !flatOverride;

    // Soil (darker brown for large steps)
    const soil = ctx.createLinearGradient(0, gY, 0, H);
    if (isLarge) {
      soil.addColorStop(0,   '#5D4037');
      soil.addColorStop(0.4, '#3E2723');
      soil.addColorStop(1,   '#1B5E20');
    } else {
      soil.addColorStop(0,   '#6D4C41');
      soil.addColorStop(0.4, '#4E342E');
      soil.addColorStop(1,   '#3E2723');
    }
    ctx.fillStyle = soil;
    ctx.fillRect(t.x, gY + 7, t.w, H - gY);

    // Grass strip (more reddish for large steps)
    const grassCol = isLarge ? '#558B2F' : '#66BB6A';
    ctx.fillStyle = grassCol; ctx.fillRect(t.x, gY,     t.w, 9);
    const grassHL = isLarge ? '#689F38' : '#81C784';
    ctx.fillStyle = grassHL; ctx.fillRect(t.x, gY,     t.w, 3);

    // Grass tufts (darker for large steps)
    ctx.fillStyle = isLarge ? '#33691E' : '#4CAF50';
    for (let gx = t.x + 6; gx < t.x + t.w - 4; gx += 13) {
      ctx.beginPath();
      ctx.moveTo(gx,   gY);
      ctx.lineTo(gx-3, gY-6);
      ctx.lineTo(gx+1, gY-3);
      ctx.lineTo(gx+4, gY-6);
      ctx.lineTo(gx+7, gY);
      ctx.fill();
    }
  }
}

// ─── Overlay screens ─────────────────────────────────────────────────────────

export function drawStartScreen(ctx, highScore) {
  // Dim backdrop
  ctx.fillStyle = 'rgba(0,0,0,0.60)';
  ctx.fillRect(0, 0, W, H);

  const cx = W / 2, cy = H / 2;

  // Center panel
  ctx.fillStyle = 'rgba(8,18,48,0.92)';
  ctx.beginPath(); ctx.roundRect(cx - 225, cy - 138, 450, 276, 18); ctx.fill();
  ctx.strokeStyle = '#FFD740'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(cx - 225, cy - 138, 450, 276, 18); ctx.stroke();

  ctx.textAlign = 'center';

  // Title
  ctx.shadowColor = '#FFD740'; ctx.shadowBlur = 14;
  ctx.fillStyle = '#FFD740'; ctx.font = 'bold 46px Arial';
  ctx.fillText('🚲  チャリゲー', cx, cy - 72);
  ctx.shadowBlur = 0;

  // Divider
  ctx.strokeStyle = 'rgba(255,215,64,0.25)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(cx - 185, cy - 48); ctx.lineTo(cx + 185, cy - 48); ctx.stroke();

  // "Press to start" — pulses using wall-clock time (no tick needed)
  const pulse = 0.6 + Math.sin(Date.now() * 0.004) * 0.4;
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#fff'; ctx.font = 'bold 20px Arial';
  ctx.fillText('スペース / タップ でスタート', cx, cy - 12);
  ctx.globalAlpha = 1;

  // Controls
  ctx.fillStyle = '#bbb'; ctx.font = '14px Arial';
  ctx.fillText('▲ ジャンプ（もう一度押すと 2段ジャンプ）', cx, cy + 20);

  // Item hints
  ctx.font = '13px Arial';
  // ctx.fillStyle = '#00E5FF';
  // ctx.fillText('⬜ FLAT … 5秒間、穴・段差が消える', cx, cy + 52);
  ctx.fillStyle = '#FFD740';
  ctx.fillText('★ 無敵 … 5秒間、障害物に当たっても安全', cx, cy + 52);

  // High score
  if (highScore > 0) {
    ctx.strokeStyle = 'rgba(255,215,64,0.2)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(cx - 185, cy + 96); ctx.lineTo(cx + 185, cy + 96); ctx.stroke();
    ctx.fillStyle = '#FFD740'; ctx.font = 'bold 15px Arial';
    ctx.fillText('ハイスコア: ' + highScore, cx, cy + 116);
  }
}

export function drawGameOverScreen(ctx, score, highScore) {
  // Dim backdrop
  ctx.fillStyle = 'rgba(0,0,0,0.68)';
  ctx.fillRect(0, 0, W, H);

  const cx       = W / 2, cy = H / 2;
  const newRecord = score > 0 && score >= highScore;

  // Center panel
  ctx.fillStyle = 'rgba(28,6,6,0.94)';
  ctx.beginPath(); ctx.roundRect(cx - 210, cy - 145, 420, 290, 18); ctx.fill();
  ctx.strokeStyle = newRecord ? '#69F0AE' : '#FF5252'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(cx - 210, cy - 145, 420, 290, 18); ctx.stroke();

  ctx.textAlign = 'center';

  // Title
  ctx.shadowColor = '#FF5252'; ctx.shadowBlur = 14;
  ctx.fillStyle = '#FF5252'; ctx.font = 'bold 48px Arial';
  ctx.fillText('GAME OVER', cx, cy - 80);
  ctx.shadowBlur = 0;

  // Divider
  ctx.strokeStyle = 'rgba(255,82,82,0.25)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(cx - 175, cy - 54); ctx.lineTo(cx + 175, cy - 54); ctx.stroke();

  // Score
  ctx.fillStyle = '#fff'; ctx.font = 'bold 30px Arial';
  ctx.fillText('スコア: ' + score, cx, cy - 14);

  // High score
  ctx.fillStyle = '#FFD740'; ctx.font = '20px Arial';
  ctx.fillText('ハイスコア: ' + highScore, cx, cy + 22);

  // New record badge
  if (newRecord) {
    ctx.shadowColor = '#69F0AE'; ctx.shadowBlur = 10;
    ctx.fillStyle = '#69F0AE'; ctx.font = 'bold 22px Arial';
    ctx.fillText('★ NEW RECORD! ★', cx, cy + 60);
    ctx.shadowBlur = 0;
  }

  // Divider
  const retryY = newRecord ? cy + 96 : cy + 74;
  ctx.strokeStyle = 'rgba(255,255,255,0.15)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(cx - 175, retryY - 16); ctx.lineTo(cx + 175, retryY - 16); ctx.stroke();

  // "Retry" — pulses
  const pulse = 0.6 + Math.sin(Date.now() * 0.004) * 0.4;
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#fff'; ctx.font = '18px Arial';
  ctx.fillText('スペース / タップ でリトライ', cx, retryY);
  ctx.globalAlpha = 1;
}

// ─── HUD ─────────────────────────────────────────────────────────────────────

export function drawHUD(ctx, { score, highScore, speed, flatTimer, invincTimer }) {
  // Score panel
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.beginPath(); ctx.roundRect(8, 8, 200, 58, 8); ctx.fill();

  ctx.fillStyle = '#fff'; ctx.font = 'bold 18px Arial'; ctx.textAlign = 'left';
  ctx.fillText('スコア: ' + score, 18, 32);
  ctx.fillStyle = '#FFD740'; ctx.font = 'bold 15px Arial';
  ctx.fillText('ハイスコア: ' + highScore, 18, 56);

  // Power-up bars
  let barY = 74;
  function bar(pct, col, label) {
    ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.beginPath(); ctx.roundRect(8, barY, 165, 14, 4); ctx.fill();
    ctx.fillStyle = col;               ctx.beginPath(); ctx.roundRect(8, barY, 165*pct, 14, 4); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 9px Arial'; ctx.textAlign = 'left';
    ctx.fillText(label, 14, barY + 10);
    barY += 18;
  }
  if (flatTimer   > 0) bar(flatTimer   / 300, '#00E5FF', '⬜ FLAT');
  if (invincTimer > 0) bar(invincTimer / 300, '#FFD740', '★ 無敵');

  // Speed indicator
  ctx.fillStyle = 'rgba(255,255,255,0.65)'; ctx.font = '12px Arial'; ctx.textAlign = 'right';
  ctx.fillText('SPD ' + speed.toFixed(1), W - 10, 22);
}
