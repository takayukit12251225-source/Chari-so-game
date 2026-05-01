const HS_KEY = 'bikeHS';

let score     = 0;
let highScore = parseInt(localStorage.getItem(HS_KEY) || '0');

export function resetScore()     { score = 0; }
export function incrementScore() { score++; }
export function getScore()       { return score; }
export function getHighScore()   { return highScore; }

export function saveHighScore() {
  if (score > highScore) {
    highScore = score;
    localStorage.setItem(HS_KEY, highScore);
  }
}
