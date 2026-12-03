// Canvas UI: title screen, HUD (speed, lap, position, times, nitro, minimap),
// countdown, pause overlay and results screen. No DOM text, all drawn.
import { W, H, LAPS, COLORS } from './config.js';
import { points } from './track.js';
import { displayLap } from './race.js';

const MONO = 'Consolas, "Courier New", monospace';
const DISPLAY = 'Arial, "Helvetica Neue", sans-serif';

function fmtTime(t) {
  if (t == null || !Number.isFinite(t)) return '--:--.--';
  const m = Math.floor(t / 60);
  const s = t - m * 60;
  return `${m}:${s.toFixed(2).padStart(5, '0')}`;
}

const trackBounds = (() => {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const p of points) {
    minX = Math.min(minX, p.x);
    minY = Math.min(minY, p.y);
    maxX = Math.max(maxX, p.x);
    maxY = Math.max(maxY, p.y);
  }
  return { minX, minY, w: maxX - minX, h: maxY - minY };
})();

function panel(ctx, x, y, w, h, r = 10) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = COLORS.panel;
  ctx.fill();
  ctx.strokeStyle = COLORS.panelEdge;
  ctx.lineWidth = 1;
  ctx.stroke();
}

function label(ctx, str, x, y, align = 'left', color = COLORS.dim, size = 12) {
  ctx.font = `700 ${size}px ${MONO}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.fillText(str, x, y);
}

function flagStrip(ctx, y, t, cell = 22) {
  const cols = Math.ceil(W / cell) + 1;
  for (let c = 0; c < cols; c++) {
    const wob = Math.sin(c * 0.42 + t * 2.2) * 5;
    for (let r = 0; r < 2; r++) {
      ctx.fillStyle = (c + r) % 2 === 0 ? '#e9edf2' : '#13161b';
      ctx.fillRect(c * cell, y + wob + r * cell, cell + 1, cell + 1);
    }
  }
}

export function drawMenu(ctx, t) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#0a0f0c');
  g.addColorStop(0.55, '#112016');
  g.addColorStop(1, '#0a0f0c');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.035)';
  ctx.lineWidth = 54;
  ctx.beginPath();
  ctx.arc(W * 0.87, H * 0.22, 270, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(W * 0.06, H * 0.96, 240, 0, Math.PI * 2);
  ctx.stroke();

  flagStrip(ctx, 88, t);
  flagStrip(ctx, 652, t + 1.3);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `italic 900 112px ${DISPLAY}`;
  ctx.fillStyle = 'rgba(230, 57, 70, 0.85)';
  ctx.fillText('APEX CIRCUIT', W / 2 + 5, 237);
  ctx.fillStyle = 'rgba(79, 227, 255, 0.45)';
  ctx.fillText('APEX CIRCUIT', W / 2 - 4, 228);
  ctx.fillStyle = COLORS.text;
  ctx.fillText('APEX CIRCUIT', W / 2, 232);

  ctx.font = `700 17px ${MONO}`;
  ctx.fillStyle = COLORS.accent;
  ctx.fillText('T O P - D O W N   C I R C U I T   R A C I N G', W / 2, 312);

  panel(ctx, W / 2 - 310, 352, 620, 158, 12);
  ctx.font = `600 17px ${MONO}`;
  ctx.fillStyle = COLORS.text;
  const lines = [
    'W / ↑  accelerate        S / ↓  brake · reverse',
    'A D / ← →  steer          SHIFT  nitro boost',
    'P  pause           M  mute          3 LAPS · 4 CARS',
  ];
  lines.forEach((line, i) => ctx.fillText(line, W / 2, 392 + i * 34));

  ctx.globalAlpha = 0.62 + 0.38 * Math.sin(t * 4.2);
  ctx.font = `800 30px ${MONO}`;
  ctx.fillStyle = COLORS.accent;
  ctx.fillText('PRESS ENTER', W / 2, 572);
  ctx.globalAlpha = 1;
  ctx.font = `500 15px ${MONO}`;
  ctx.fillStyle = COLORS.dim;
  ctx.fillText('or click to start', W / 2, 604);
}

function drawMinimap(ctx, race) {
  const x = W - 240;
  const y = 24;
  const w = 216;
  const h = 140;
  panel(ctx, x, y, w, h);
  label(ctx, 'TRACK', x + 14, y + 21);

  const pad = 16;
  const iw = w - pad * 2;
  const ih = h - pad - 26;
  const scale = Math.min(iw / trackBounds.w, ih / trackBounds.h);
  const ox = x + pad + (iw - trackBounds.w * scale) / 2 - trackBounds.minX * scale;
  const oy = y + 28 + (ih - trackBounds.h * scale) / 2 - trackBounds.minY * scale;

  ctx.beginPath();
  for (let i = 0; i < points.length; i++) {
    const px = ox + points[i].x * scale;
    const py = oy + points[i].y * scale;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
  ctx.lineWidth = 2;
  ctx.stroke();

  for (const car of race.cars) {
    ctx.beginPath();
    ctx.arc(ox + car.x * scale, oy + car.y * scale, car.isPlayer ? 4.5 : 3.2, 0, Math.PI * 2);
    ctx.fillStyle = car.color;
    ctx.fill();
    if (car.isPlayer) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }
}

export function drawHUD(ctx, race, t, muted) {
  const p = race.player;
  const lapTime = p.finished ? p.finishTime : race.time - p.lapStart;

  ctx.save();
  ctx.textBaseline = 'alphabetic';

  panel(ctx, 24, 24, 178, 96);
  label(ctx, 'LAP', 42, 49);
  ctx.font = `800 34px ${MONO}`;
  ctx.fillStyle = COLORS.text;
  ctx.textAlign = 'left';
  ctx.fillText(`${displayLap(p)}/${LAPS}`, 40, 90);
  if (muted) label(ctx, 'MUTED', 42, 142, 'left', COLORS.danger, 12);

  panel(ctx, 214, 24, 104, 96);
  label(ctx, 'POS', 266, 49, 'center');
  ctx.font = `800 38px ${MONO}`;
  ctx.fillStyle = race.playerPosition === 1 ? COLORS.accent : COLORS.text;
  ctx.textAlign = 'center';
  ctx.fillText(`P${race.playerPosition}`, 266, 92);

  panel(ctx, W / 2 - 125, 24, 250, 96);
  label(ctx, 'LAP TIME', W / 2, 49, 'center');
  ctx.font = `700 28px ${MONO}`;
  ctx.fillStyle = COLORS.text;
  ctx.fillText(fmtTime(lapTime), W / 2, 82);
  label(ctx, `TOTAL ${fmtTime(p.finished ? p.finishTime : race.time)}`, W / 2, 103, 'center', COLORS.dim, 12);

  drawMinimap(ctx, race);

  if (race.playerWrongWay) {
    ctx.globalAlpha = 0.55 + 0.45 * Math.sin(t * 9);
    ctx.font = `800 36px ${MONO}`;
    ctx.fillStyle = COLORS.danger;
    ctx.textAlign = 'center';
    ctx.fillText('WRONG WAY', W / 2, 186);
    ctx.globalAlpha = 1;
  }

  // Nitro bar, bottom left.
  const by = H - 64;
  label(ctx, 'NITRO', 28, by - 10, 'left');
  label(ctx, 'SHIFT', 328, by - 10, 'right');
  ctx.beginPath();
  ctx.roundRect(28, by, 300, 18, 9);
  ctx.fillStyle = 'rgba(4, 7, 10, 0.55)';
  ctx.fill();
  ctx.strokeStyle = COLORS.panelEdge;
  ctx.lineWidth = 1;
  ctx.stroke();
  const fillW = (300 - 6) * p.nitro;
  if (fillW > 4) {
    const grad = ctx.createLinearGradient(28, 0, 328, 0);
    grad.addColorStop(0, p.boosting ? '#d9fbff' : '#1b8ea8');
    grad.addColorStop(1, COLORS.nitro);
    ctx.beginPath();
    ctx.roundRect(31, by + 3, fillW, 12, 6);
    ctx.fillStyle = grad;
    ctx.fill();
  }

  // Speed, bottom right.
  panel(ctx, W - 280, H - 140, 256, 114);
  ctx.font = `800 60px ${MONO}`;
  ctx.fillStyle = p.boosting ? COLORS.nitro : COLORS.text;
  ctx.textAlign = 'right';
  ctx.fillText(String(Math.round(p.speedKmh)), W - 84, H - 62);
  ctx.font = `600 16px ${MONO}`;
  ctx.fillStyle = COLORS.dim;
  ctx.textAlign = 'left';
  ctx.fillText('km/h', W - 76, H - 62);

  label(ctx, 'P  PAUSE     M  MUTE', W / 2, H - 22, 'center', 'rgba(154, 164, 178, 0.7)', 11);
  ctx.restore();
}

export function drawCountdown(ctx, value) {
  const n = Math.ceil(value);
  const frac = value - Math.floor(value);
  const alpha = Math.min(1, 0.35 + frac * 1.2);
  const scale = 1 + 0.35 * frac;

  ctx.save();
  ctx.fillStyle = 'rgba(5, 8, 12, 0.22)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `700 20px ${MONO}`;
  ctx.fillStyle = COLORS.dim;
  ctx.fillText('GET READY', W / 2, H / 2 - 130);
  ctx.globalAlpha = alpha;
  ctx.translate(W / 2, H / 2 + 10);
  ctx.scale(scale, scale);
  ctx.font = `italic 900 150px ${DISPLAY}`;
  ctx.shadowColor = 'rgba(0, 0, 0, 0.65)';
  ctx.shadowBlur = 26;
  ctx.fillStyle = COLORS.text;
  ctx.fillText(String(n), 0, 0);
  ctx.restore();
}

export function drawGo(ctx, timer) {
  ctx.save();
  ctx.globalAlpha = Math.min(1, timer * 1.7);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.translate(W / 2, H / 2);
  const scale = 1 + (1 - timer) * 0.3;
  ctx.scale(scale, scale);
  ctx.font = `italic 900 132px ${DISPLAY}`;
  ctx.shadowColor = 'rgba(0, 0, 0, 0.65)';
  ctx.shadowBlur = 28;
  ctx.fillStyle = '#7dff9a';
  ctx.fillText('GO!', 0, 0);
  ctx.restore();
}

export function drawPaused(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(5, 8, 12, 0.62)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `italic 900 82px ${DISPLAY}`;
  ctx.fillStyle = COLORS.text;
  ctx.fillText('PAUSED', W / 2, H / 2 - 30);
  ctx.font = `600 18px ${MONO}`;
  ctx.fillStyle = COLORS.dim;
  ctx.fillText('PRESS P TO RESUME', W / 2, H / 2 + 46);
  ctx.restore();
}

function tableRow(ctx, y, pos, car, playerRow) {
  if (playerRow) {
    ctx.beginPath();
    ctx.roundRect(316, y - 26, 648, 38, 8);
    ctx.fillStyle = 'rgba(230, 57, 70, 0.14)';
    ctx.fill();
  }
  ctx.font = `700 20px ${MONO}`;
  ctx.textAlign = 'left';
  ctx.fillStyle = playerRow ? COLORS.accent : COLORS.dim;
  ctx.fillText(`P${pos}`, 344, y);

  ctx.beginPath();
  ctx.roundRect(402, y - 11, 11, 11, 3);
  ctx.fillStyle = car.color;
  ctx.fill();

  ctx.font = `700 19px ${MONO}`;
  ctx.fillStyle = playerRow ? COLORS.text : 'rgba(242, 245, 249, 0.75)';
  ctx.fillText(car.name, 424, y);

  ctx.textAlign = 'right';
  ctx.font = `600 18px ${MONO}`;
  ctx.fillStyle = car.finished ? COLORS.text : COLORS.dim;
  ctx.fillText(car.finished ? fmtTime(car.finishTime) : `LAP ${displayLap(car)}`, 936, y);
}

export function drawFinish(ctx, race, t) {
  const p = race.player;
  ctx.fillStyle = 'rgba(4, 7, 10, 0.74)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';

  if (t < 1.8) {
    ctx.textBaseline = 'middle';
    ctx.font = `italic 900 110px ${DISPLAY}`;
    ctx.fillStyle = COLORS.text;
    ctx.fillText('FINISH', W / 2, 258);
    ctx.font = `italic 900 148px ${DISPLAY}`;
    ctx.fillStyle = COLORS.accent;
    ctx.fillText(`P${race.playerPosition}`, W / 2, 404);
    ctx.font = `600 18px ${MONO}`;
    ctx.fillStyle = COLORS.dim;
    ctx.fillText('3 LAPS COMPLETE', W / 2, 494);
  } else {
    const x = (W - 700) / 2;
    const y = 86;
    panel(ctx, x, y, 700, 548, 14);
    ctx.textBaseline = 'alphabetic';

    ctx.font = `italic 900 42px ${DISPLAY}`;
    ctx.fillStyle = COLORS.text;
    ctx.fillText('RACE RESULTS', W / 2, 138);
    ctx.beginPath();
    ctx.roundRect(W / 2 - 70, 152, 140, 4, 2);
    ctx.fillStyle = COLORS.accent;
    ctx.fill();

    ctx.font = `700 22px ${MONO}`;
    ctx.fillStyle = COLORS.accent;
    ctx.fillText(`YOU FINISHED P${race.playerPosition}`, W / 2, 192);

    ctx.textAlign = 'left';
    label(ctx, 'POS', 344, 236, 'left', COLORS.dim, 11);
    label(ctx, 'DRIVER', 424, 236, 'left', COLORS.dim, 11);
    label(ctx, 'TIME', 936, 236, 'right', COLORS.dim, 11);

    race.standings.forEach((car, i) => {
      tableRow(ctx, 274 + i * 40, i + 1, car, car.isPlayer);
    });

    ctx.beginPath();
    ctx.moveTo(344, 436);
    ctx.lineTo(936, 436);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.lineWidth = 1;
    ctx.stroke();

    const best = p.lapTimes.length > 0 ? Math.min(...p.lapTimes) : null;
    ctx.textAlign = 'left';
    label(ctx, 'TOTAL', 360, 472, 'left', COLORS.dim, 12);
    ctx.font = `700 26px ${MONO}`;
    ctx.fillStyle = COLORS.text;
    ctx.fillText(fmtTime(p.finishTime), 360, 504);
    label(ctx, 'BEST LAP', 610, 472, 'left', COLORS.dim, 12);
    ctx.font = `700 26px ${MONO}`;
    ctx.fillStyle = COLORS.text;
    ctx.fillText(best == null ? '--:--.--' : fmtTime(best), 610, 504);
  }

  ctx.textAlign = 'center';
  ctx.globalAlpha = 0.62 + 0.38 * Math.sin(t * 4.4);
  ctx.font = `800 22px ${MONO}`;
  ctx.fillStyle = COLORS.accent;
  ctx.fillText('PRESS ENTER TO RESTART', W / 2, 580);
  ctx.globalAlpha = 1;
  ctx.font = `500 14px ${MONO}`;
  ctx.fillStyle = COLORS.dim;
  ctx.fillText('or click to race again', W / 2, 606);
}
