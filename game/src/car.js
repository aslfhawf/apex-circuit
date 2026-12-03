// Car: arcade top-down physics (velocity vector + grip), nitro, grass penalty,
// lap/progress data used by the race, and a canvas silhouette per car.
import { PHYSICS, TRACK_WIDTH, W, H } from './config.js';
import { distanceToTrack } from './track.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

const DIMS = [
  [40, 19], // player: sleek coupe
  [43, 18], // blue: long pointy nose
  [37, 20], // yellow: wedge
  [39, 21], // green: notchback
];

export class Car {
  constructor(spec, x, y, heading) {
    this.name = spec.name;
    this.color = spec.color;
    this.stripe = Boolean(spec.stripe);
    this.shape = spec.shape || 0;
    this.isPlayer = Boolean(spec.isPlayer);

    this.x = x;
    this.y = y;
    this.heading = heading;
    this.vx = 0;
    this.vy = 0;
    this.speedAbs = 0;
    this.drift = 0;
    this.boosting = false;
    this.nitro = 1;
    this.offTrack = false;

    // Race bookkeeping, owned by race.js but initialised here.
    this.s = 0;
    this.progress = 0;
    this.lapCount = -1;
    this.lapTimes = [];
    this.lapStart = 0;
    this.finished = false;
    this.finishTime = null;
    this.tx = 1;
    this.ty = 0;
  }

  get speedKmh() {
    return this.speedAbs * PHYSICS.kmhScale;
  }

  update(dt, input) {
    const cos = Math.cos(this.heading);
    const sin = Math.sin(this.heading);
    let forward = this.vx * cos + this.vy * sin;
    let lateral = -this.vx * sin + this.vy * cos;

    const dist = distanceToTrack(this.x, this.y);
    this.offTrack = dist > TRACK_WIDTH / 2 - 5;

    // Nitro tank: drains while boosting, trickles back otherwise.
    const wantsNitro = Boolean(input.nitro && this.nitro > 0.02);
    this.boosting = wantsNitro && forward > 10;
    if (this.boosting) this.nitro = Math.max(0, this.nitro - PHYSICS.nitroDrain * dt);
    else this.nitro = Math.min(1, this.nitro + PHYSICS.nitroRefill * dt);

    let cap = this.boosting ? PHYSICS.nitroSpeed : PHYSICS.maxSpeed;
    if (this.offTrack) cap *= PHYSICS.offTrackSpeed;

    if (input.accel) forward += PHYSICS.accel * dt * (this.offTrack ? 0.7 : 1);
    if (input.brake) {
      forward -= (forward > 4 ? PHYSICS.brake : PHYSICS.accel * 0.6) * dt;
    }

    const drag = this.offTrack ? PHYSICS.offDrag : input.accel || input.brake ? 0.25 : PHYSICS.coastDrag;
    forward -= forward * drag * dt;
    if (!input.accel && !input.brake) {
      forward -= Math.sign(forward) * Math.min(Math.abs(forward), 30 * dt);
    }
    forward = clamp(forward, -PHYSICS.reverseMax, cap);

    // Steering gets stronger with speed, then eases off near top speed.
    const ratio = Math.min(1, Math.abs(forward) / PHYSICS.maxSpeed);
    const bite = Math.min(1, Math.abs(forward) / 110) * (1 - 0.28 * ratio);
    const steer = clamp(input.steer || 0, -1, 1);
    this.heading += steer * PHYSICS.steerRate * bite * dt * (forward < -5 ? -1 : 1);

    // Lateral grip realigns the velocity with the nose; grass is slippery.
    const grip = this.offTrack ? PHYSICS.gripGrass : PHYSICS.gripRoad;
    lateral *= Math.exp(-grip * dt);
    this.vx = cos * forward - sin * lateral;
    this.vy = sin * forward + cos * lateral;

    this.x = clamp(this.x + this.vx * dt, 24, W - 24);
    this.y = clamp(this.y + this.vy * dt, 24, H - 24);
    this.speedAbs = Math.hypot(this.vx, this.vy);

    // Body leans into the turn for the drift look.
    const driftTarget = steer * Math.min(1, Math.abs(forward) / 220) * 0.28;
    this.drift += (driftTarget - this.drift) * (1 - Math.exp(-7 * dt));
  }

  bodyPath(ctx, L, Wd) {
    ctx.beginPath();
    if (this.shape === 1) {
      ctx.moveTo(L * 0.56, 0);
      ctx.lineTo(L * 0.18, -Wd * 0.48);
      ctx.quadraticCurveTo(-L * 0.3, -Wd * 0.52, -L * 0.48, -Wd * 0.35);
      ctx.quadraticCurveTo(-L * 0.54, 0, -L * 0.48, Wd * 0.35);
      ctx.quadraticCurveTo(-L * 0.3, Wd * 0.52, L * 0.18, Wd * 0.48);
      ctx.closePath();
    } else if (this.shape === 2) {
      ctx.moveTo(L * 0.5, 0);
      ctx.lineTo(L * 0.2, -Wd * 0.55);
      ctx.lineTo(-L * 0.36, -Wd * 0.55);
      ctx.lineTo(-L * 0.48, -Wd * 0.25);
      ctx.lineTo(-L * 0.48, Wd * 0.25);
      ctx.lineTo(-L * 0.36, Wd * 0.55);
      ctx.lineTo(L * 0.2, Wd * 0.55);
      ctx.closePath();
    } else if (this.shape === 3) {
      ctx.moveTo(L * 0.5, 0);
      ctx.quadraticCurveTo(L * 0.28, -Wd * 0.5, -L * 0.05, -Wd * 0.52);
      ctx.lineTo(-L * 0.3, -Wd * 0.52);
      ctx.quadraticCurveTo(-L * 0.52, -Wd * 0.4, -L * 0.5, 0);
      ctx.quadraticCurveTo(-L * 0.52, Wd * 0.4, -L * 0.3, Wd * 0.52);
      ctx.lineTo(-L * 0.05, Wd * 0.52);
      ctx.quadraticCurveTo(L * 0.28, Wd * 0.5, L * 0.5, 0);
    } else {
      ctx.moveTo(L * 0.5, 0);
      ctx.quadraticCurveTo(L * 0.3, -Wd * 0.5, -L * 0.16, -Wd * 0.5);
      ctx.quadraticCurveTo(-L * 0.48, -Wd * 0.42, -L * 0.5, 0);
      ctx.quadraticCurveTo(-L * 0.48, Wd * 0.42, -L * 0.16, Wd * 0.5);
      ctx.quadraticCurveTo(L * 0.3, Wd * 0.5, L * 0.5, 0);
    }
  }

  draw(ctx) {
    const [L, Wd] = DIMS[this.shape] || DIMS[0];
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.heading + this.drift);

    ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
    ctx.beginPath();
    ctx.ellipse(-1, 3, L * 0.56, Wd * 0.65, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#0e1116';
    const ww = L * 0.2;
    const wh = Wd * 0.3;
    for (const [wx, wy] of [
      [L * 0.26, -Wd * 0.52],
      [L * 0.26, Wd * 0.52],
      [-L * 0.28, -Wd * 0.52],
      [-L * 0.28, Wd * 0.52],
    ]) {
      ctx.beginPath();
      ctx.roundRect(wx - ww / 2, wy - wh / 2, ww, wh, 2);
      ctx.fill();
    }

    ctx.fillStyle = this.color;
    this.bodyPath(ctx, L, Wd);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.4)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    if (this.stripe) {
      ctx.fillStyle = 'rgba(245, 247, 250, 0.92)';
      ctx.fillRect(-L * 0.34, -Wd * 0.11, L * 0.78, Wd * 0.22);
    }
    if (this.shape === 1) {
      ctx.fillStyle = '#0e1116';
      ctx.fillRect(-L * 0.55, -Wd * 0.52, L * 0.09, Wd * 1.04);
    } else if (this.shape === 2) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
      ctx.fillRect(-L * 0.4, -Wd * 0.55, L * 0.18, Wd * 1.1);
    } else if (this.shape === 3) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
      ctx.fillRect(-L * 0.44, -Wd * 0.48, L * 0.1, Wd * 0.96);
    }

    ctx.fillStyle = 'rgba(12, 18, 26, 0.85)';
    ctx.beginPath();
    ctx.roundRect(-L * 0.02, -Wd * 0.3, L * 0.24, Wd * 0.6, 3);
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
    ctx.fillRect(L * 0.4, -Wd * 0.34, L * 0.06, Wd * 0.16);
    ctx.fillRect(L * 0.4, Wd * 0.18, L * 0.06, Wd * 0.16);

    ctx.restore();
  }
}
