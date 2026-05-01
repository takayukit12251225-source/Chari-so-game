import { W, H, GROUND_Y, BASE_SPD, SPD_DELTA, ITEM_DUR } from './constants.js';
import { resetPlayer, tryJump, updatePlayer, drawPlayer, getPlayerY } from './player.js';
import { drawBackground, drawClouds, drawTerrain, drawStartScreen, drawGameOverScreen, drawHUD } from './renderer.js';
import { resetObstacles, spawnObstacle, updateObstacles, checkCollision, drawObstacles } from './obstacles.js';
import { resetItems, spawnItem, updateItems, checkPickup, drawItems } from './items.js';
import { resetScore, incrementScore, getScore, getHighScore, saveHighScore } from './score.js';
import { initAudio, playBGM, stopBGM, sfxJump, sfxCollect, sfxGameOver } from './audio.js';

// ─── Canvas setup ─────────────────────────────────────────────────────────────
const canvas = document.getElementById('game-canvas');
const ctx    = canvas.getContext('2d');
canvas.width  = W;
canvas.height = H;

// roundRect polyfill
if (!CanvasRenderingContext2D.prototype.roundRect) {
  CanvasRenderingContext2D.prototype.roundRect = function(x,y,w,h,r){
    this.beginPath();
    this.moveTo(x+r,y); this.lineTo(x+w-r,y); this.quadraticCurveTo(x+w,y,x+w,y+r);
    this.lineTo(x+w,y+h-r); this.quadraticCurveTo(x+w,y+h,x+w-r,y+h);
    this.lineTo(x+r,y+h); this.quadraticCurveTo(x,y+h,x,y+h-r);
    this.lineTo(x,y+r); this.quadraticCurveTo(x,y,x+r,y);
    this.closePath(); return this;
  };
}

function resize() {
  const r  = W / H;
  let sw = window.innerWidth, sh = window.innerHeight;
  if (sw / sh > r) sw = sh * r; else sh = sw / r;
  canvas.style.width  = sw + 'px';
  canvas.style.height = sh + 'px';
}
resize();
window.addEventListener('resize', resize);

// ─── Game state ───────────────────────────────────────────────────────────────
let state    = 'start';
let speed    = BASE_SPD;
let tick     = 0;
let terrain  = [];
let clouds   = [];
let nextX    = 0;
let lastHole = false;

// Power-up state
let flatActive   = false, flatTimer   = 0;
let invincActive = false, invincTimer = 0;
let blinkTick    = 0,     blinkOn     = true;

// ─── Cloud helpers ────────────────────────────────────────────────────────────
function addCloud(x) {
  clouds.push({
    x,
    y:   20  + Math.random() * 100,
    w:   70  + Math.random() * 70,
    spd: 0.3 + Math.random() * 0.4,
  });
}

// ─── Terrain + obstacle + item generation ────────────────────────────────────
function genChunk() {
  let w = 90 + Math.random() * 130;
  let groundY = GROUND_Y;
  let isHole  = false;
  let isLargeStep = false;

  // Difficulty scales with speed: more obstacles/holes as player progresses
  const speedFactor = 1 + Math.max(0, speed - BASE_SPD) / (BASE_SPD * 3);

  if (!lastHole) {
    const r = Math.random();
    const holeProb = 0.15 * speedFactor;
    const stepProb = 0.15 * speedFactor;
    const largeStepProb = stepProb * 0.5; // half as frequent as normal steps

    if (r < holeProb) {
      isHole = true;
      w = 140 + Math.random() * 80; // deep hole — requires jump
    } else if (r < holeProb + largeStepProb) {
      // Large step: 70-90px height (requires 2-jump, barely passable)
      groundY = GROUND_Y - (70 + Math.random() * 20);
      isLargeStep = true;
    } else if (r < holeProb + stepProb) {
      // Normal step: 30-45px height (requires jump to climb)
      groundY = GROUND_Y - (30 + Math.random() * 15);
      isLargeStep = false;
    }
  }
  lastHole = isHole;
  terrain.push({ x: nextX, w, groundY, isHole, isLargeStep });

  // Obstacle (25% chance, more likely at higher speeds, suppressed while FLAT)
  const obsProb = 0.25 * speedFactor;
  if (!isHole && !flatActive && Math.random() < obsProb) {
    const ox  = nextX + 18 + Math.random() * 30;
    const obs = spawnObstacle(ox, groundY);
    // Item above obstacle (20% chance, always invincible now)
    if (Math.random() < 0.20) {
      spawnItem(obs.x + obs.w / 2, obs.y - 55, 'invincible');
    }
  }
  // Standalone item on open ground (4% chance, always invincible)
  if (!isHole && Math.random() < 0.04) {
    spawnItem(nextX + w / 2, groundY - 115, 'invincible');
  }

  nextX += w;
}

// ─── Game lifecycle ───────────────────────────────────────────────────────────
function startGame() {
  state        = 'playing';
  tick         = 0;
  speed        = BASE_SPD;
  lastHole     = false;
  flatActive   = false; flatTimer   = 0;
  invincActive = false; invincTimer = 0;
  blinkTick    = 0;     blinkOn     = true;

  resetScore();
  resetObstacles();
  resetItems();
  resetPlayer();

  // Flat safe zone for the first ~5 seconds, then varied terrain
  terrain = [{ x: 0, w: W * 1.5, groundY: GROUND_Y, isHole: false }];
  nextX   = W * 1.5;
  while (nextX < W + 600) genChunk();

  clouds = [];
  for (let i = 0; i < 6; i++) addCloud(Math.random() * W);

  playBGM();
}

function endGame() {
  state = 'gameover';
  saveHighScore();
  stopBGM();
  sfxGameOver();
}

// ─── Update ──────────────────────────────────────────────────────────────────
function update() {
  if (state !== 'playing') return;

  tick++;
  speed = BASE_SPD + tick * SPD_DELTA; // always increases — never slows down
  incrementScore();

  // Scroll terrain
  for (const t of terrain) t.x -= speed;
  terrain = terrain.filter(t => t.x + t.w > -20);

  // Scroll clouds
  for (let i = clouds.length - 1; i >= 0; i--) {
    clouds[i].x -= clouds[i].spd;
    if (clouds[i].x + clouds[i].w < 0) { clouds.splice(i, 1); addCloud(W + 20); }
  }

  // Generate more terrain/obstacles/items as world extends
  const last = terrain[terrain.length - 1];
  if (last) nextX = last.x + last.w;
  while (nextX < W + 600) genChunk();

  // Scroll obstacles and items
  updateObstacles(speed);
  updateItems(speed);

  // Power-up timers (count down each frame)
  if (flatActive   && --flatTimer   <= 0) flatActive   = false;
  if (invincActive && --invincTimer <= 0) invincActive = false;

  // Player physics — flatActive removes holes from consideration
  const result = updatePlayer(terrain, flatActive);
  if (result === 'fell') { endGame(); return; }

  // Item pickup
  const picked = checkPickup(getPlayerY());
  if (picked === 'flat')       { flatActive   = true; flatTimer   = ITEM_DUR; sfxCollect(); resetObstacles(); }
  if (picked === 'invincible') { invincActive = true; invincTimer = ITEM_DUR; sfxCollect(); }

  // Obstacle collision (skipped while invincible)
  if (!invincActive && checkCollision(getPlayerY())) { endGame(); return; }

  // Blink every 5 frames when invincible
  blinkTick++;
  blinkOn = invincActive ? Math.floor(blinkTick / 5) % 2 === 0 : true;
}

// ─── Draw ────────────────────────────────────────────────────────────────────
function draw() {
  ctx.clearRect(0, 0, W, H);

  drawBackground(ctx);
  drawClouds(ctx, clouds);
  drawTerrain(ctx, terrain, flatActive);   // flatActive fills holes + normalises height
  drawObstacles(ctx);
  drawItems(ctx);
  drawPlayer(ctx, blinkOn ? 1 : 0.15);    // 0.15 = near-invisible blink frame

  drawHUD(ctx, {
    score:      getScore(),
    highScore:  getHighScore(),
    speed,
    flatTimer,
    invincTimer,
  });

  if (state === 'start')    drawStartScreen(ctx, getHighScore());
  if (state === 'gameover') drawGameOverScreen(ctx, getScore(), getHighScore());
}

// ─── Main loop ───────────────────────────────────────────────────────────────
function loop() {
  try { update(); draw(); } catch (e) { console.error('game error:', e); }
  requestAnimationFrame(loop);
}

// ─── Input ───────────────────────────────────────────────────────────────────
function onInput() {
  initAudio(); // Web Audio API requires a user gesture before creating AudioContext
  if (state === 'start' || state === 'gameover') { startGame(); return; }
  if (state === 'playing' && tryJump()) sfxJump();
}

document.addEventListener('keydown', e => {
  if (e.code === 'Space') { e.preventDefault(); onInput(); }
});
canvas.addEventListener('touchstart', e => { e.preventDefault(); onInput(); }, { passive: false });
canvas.addEventListener('mousedown', () => onInput());

// ─── Entry point ─────────────────────────────────────────────────────────────
export function initGame() {
  terrain = [{ x: 0, w: W * 3, groundY: GROUND_Y, isHole: false }];
  nextX   = W * 3;
  clouds  = [];
  for (let i = 0; i < 6; i++) addCloud(Math.random() * W);
  loop();
}
