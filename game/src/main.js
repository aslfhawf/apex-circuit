// Boot: canvas, pre-rendered world, input, camera, screen state machine and the
// requestAnimationFrame loop. States: MENU / COUNTDOWN / RACING / PAUSED / FINISH.
import { W, H, COLORS, PHYSICS } from './config.js';
import { Race } from './race.js';
import { drawTrack } from './track.js';
import * as ui from './ui.js';
import * as sound from './sound.js';

const MENU = 'MENU';
const COUNTDOWN = 'COUNTDOWN';
const RACING = 'RACING';
const PAUSED = 'PAUSED';
const FINISH = 'FINISH';
const MARGIN = 120;

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

// Pre-render the static world (track + grass) with enough margin for the camera pan.
const world = document.createElement('canvas');
world.width = W + MARGIN * 2;
world.height = H + MARGIN * 2;
const wctx = world.getContext('2d');
for (let y = 0; y < world.height; y += 64) {
  wctx.fillStyle = Math.floor(y / 64) % 2 === 0 ? COLORS.grass : COLORS.grassAlt;
  wctx.fillRect(0, y, world.width, 64);
}
wctx.save();
wctx.translate(MARGIN, MARGIN);
drawTrack(wctx);
wctx.restore();

let state = MENU;
let race = new Race();
let countdown = 0;
let cdStep = 3;
let goTimer = 0;
let finishHold = 0;
let menuTime = 0;
let muted = false;
let last = performance.now();
const cam = { x: W / 2, y: H / 2 };
const keys = new Set();

function inputState() {
  return {
    accel: keys.has('KeyW') || keys.has('ArrowUp'),
    brake: keys.has('KeyS') || keys.has('ArrowDown'),
    steer:
      (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) -
      (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0),
    nitro: keys.has('ShiftLeft') || keys.has('ShiftRight'),
  };
}

function startRace() {
  sound.unlock();
  race = new Race();
  state = COUNTDOWN;
  countdown = 3;
  cdStep = 3;
  goTimer = 0;
  finishHold = 0;
  cam.x = Math.max(550, Math.min(730, race.player.x));
  cam.y = Math.max(300, Math.min(420, race.player.y));
  sound.stopEngine();
  sound.beep(560, 0.1, 'square', 0.07);
}

function setPaused(paused) {
  if (paused) {
    state = PAUSED;
    sound.stopEngine();
  } else {
    state = RACING;
  }
}

addEventListener('keydown', (e) => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'ShiftLeft', 'ShiftRight'].includes(e.code)) {
    e.preventDefault();
  }
  if (e.repeat) return;
  sound.unlock();
  keys.add(e.code);
  if (e.code === 'Enter') {
    if (state === MENU || state === FINISH) startRace();
  } else if (e.code === 'KeyP') {
    if (state === RACING) setPaused(true);
    else if (state === PAUSED) setPaused(false);
  } else if (e.code === 'KeyM') {
    muted = sound.toggleMute();
  }
});

addEventListener('keyup', (e) => keys.delete(e.code));

canvas.addEventListener('pointerdown', () => {
  sound.unlock();
  if (state === MENU || state === FINISH) startRace();
  else if (state === PAUSED) setPaused(false);
});

addEventListener('blur', () => {
  keys.clear();
  if (state === RACING) setPaused(true);
});

function fit() {
  const scale = Math.min(innerWidth / W, innerHeight / H);
  canvas.style.width = `${Math.floor(W * scale)}px`;
  canvas.style.height = `${Math.floor(H * scale)}px`;
}
addEventListener('resize', fit);
fit();

function update(dt) {
  if (state === COUNTDOWN) {
    countdown -= dt;
    const step = Math.ceil(countdown);
    if (step !== cdStep) {
      cdStep = step;
      if (step > 0) sound.beep(560, 0.1, 'square', 0.07);
    }
    if (countdown <= 0) {
      state = RACING;
      goTimer = 1;
      sound.beep(990, 0.3, 'square', 0.09);
      sound.startEngine();
    }
  } else if (state === RACING) {
    if (goTimer > 0) goTimer = Math.max(0, goTimer - dt);
    race.update(dt, inputState());
    sound.updateEngine(race.player.speedAbs / PHYSICS.nitroSpeed, true);
    if (race.raceOver) {
      state = FINISH;
      finishHold = 0;
      sound.stopEngine();
      sound.jingle();
    }
  } else if (state === FINISH) {
    finishHold += dt;
  }

  if (state === COUNTDOWN || state === RACING || state === FINISH) {
    const p = race.player;
    const k = 1 - Math.exp(-3.5 * dt);
    cam.x += (Math.max(550, Math.min(730, p.x)) - cam.x) * k;
    cam.y += (Math.max(300, Math.min(420, p.y)) - cam.y) * k;
  }
}

function render() {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = COLORS.grass;
  ctx.fillRect(0, 0, W, H);

  if (state === MENU) {
    ui.drawMenu(ctx, menuTime);
    return;
  }

  const sx = W / 2 - MARGIN - cam.x;
  const sy = H / 2 - MARGIN - cam.y;
  ctx.drawImage(world, sx, sy);

  ctx.save();
  ctx.translate(sx + MARGIN, sy + MARGIN);
  const cars = race.cars.slice().sort((a, b) => a.y - b.y);
  for (const car of cars) car.draw(ctx);
  ctx.restore();

  if (state !== FINISH) ui.drawHUD(ctx, race, menuTime, muted);
  if (state === COUNTDOWN) ui.drawCountdown(ctx, countdown);
  if (state === RACING && goTimer > 0) ui.drawGo(ctx, goTimer);
  if (state === PAUSED) ui.drawPaused(ctx);
  if (state === FINISH) ui.drawFinish(ctx, race, finishHold);
}

function frame(now) {
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
  last = now;
  menuTime += dt;
  update(dt);
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
