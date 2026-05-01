let audioCtx      = null;
let bgm           = null;
let bgmWasPlaying = false; // for page-visibility restore

// ─── Initialise (must be called from a user gesture) ─────────────────────────
export function initAudio() {
  if (audioCtx) return;
  audioCtx = new (window.AudioContext || window.webkitAudioContext)();

  // BASE_URL includes the Vite base path (e.g. /Chari-so-game/ on GitHub Pages)
  bgm = new Audio(import.meta.env.BASE_URL + 'bgm/Crank_and_Chain.mp3');
  bgm.loop    = true;
  bgm.volume  = 0.45;
  bgm.preload = 'auto';

  // iOS Safari requires play() to be called within the user gesture to unlock
  // the audio element. We play then immediately pause so it's ready for playBGM().
  const unlock = bgm.play();
  if (unlock) unlock.then(() => { bgm.pause(); bgm.currentTime = 0; }).catch(() => {});
}

// ─── BGM ─────────────────────────────────────────────────────────────────────
export function playBGM() {
  if (!bgm) return;
  bgm.currentTime = 0;
  bgm.play().catch(() => {}); // autoplay-policy safe
}

export function stopBGM() {
  if (!bgm) return;
  bgm.pause();
  bgm.currentTime = 0;
}

// ─── SFX (Web Audio API — no external files) ──────────────────────────────────

/**
 * Play a single tone burst on the audio timeline.
 * @param {number} freq       - Hz
 * @param {number} dur        - seconds
 * @param {number} startDelay - seconds from now (default 0)
 * @param {string} type       - OscillatorType (default 'sine')
 * @param {number} vol        - peak gain (default 0.28)
 */
function _tone(freq, dur, startDelay = 0, type = 'sine', vol = 0.28) {
  if (!audioCtx) return;
  try {
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const t    = audioCtx.currentTime + startDelay;
    const osc  = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.01);
  } catch (_) { /* silently ignore any audio error */ }
}

/** Two-tone ascending blip — played when the player jumps. */
export function sfxJump() {
  _tone(400, 0.07);
  _tone(620, 0.09, 0.05);
}

/** Cheerful rising chime — played when an item is collected. */
export function sfxCollect() {
  _tone(700,  0.07, 0,    'sine', 0.22);
  _tone(1050, 0.12, 0.05, 'sine', 0.22);
  _tone(1400, 0.10, 0.12, 'sine', 0.18);
}

/** Descending sawtooth crash — played on game-over. */
export function sfxGameOver() {
  if (!audioCtx) return;
  try {
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const now  = audioCtx.currentTime;
    const osc  = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(280, now);
    osc.frequency.exponentialRampToValueAtTime(70, now + 0.65);
    gain.gain.setValueAtTime(0.35, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.7);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.75);
  } catch (_) {}
}

// ─── Page-visibility: pause BGM when tab is hidden ───────────────────────────
document.addEventListener('visibilitychange', () => {
  if (!bgm) return;
  if (document.hidden) {
    bgmWasPlaying = !bgm.paused;
    bgm.pause();
  } else if (bgmWasPlaying) {
    bgm.play().catch(() => {});
  }
});

// Stop BGM cleanly when the tab is closed
window.addEventListener('beforeunload', stopBGM);
