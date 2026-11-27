// Merpati Express — bootstrap: size the canvas and start the game.
// One file, one job: it reads the optional ?shot= scene from the address bar,
// fits the canvas to the window, and hands over to the game loop.

import { VIEW } from './config.js';
import { startGame } from './game.js';

const canvas = document.getElementById('game');
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');

function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
  canvas.style.width = `${Math.floor(VIEW.width * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW.height * scale)}px`;
}

canvas.width = VIEW.width;
canvas.height = VIEW.height;
fitCanvas();
window.addEventListener('resize', fitCanvas);

startGame(canvas, shot);
