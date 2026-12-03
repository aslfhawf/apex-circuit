// Three AI drivers: follow the centerline with lookahead steering, slow for
// bends, and rubber-band around the player so the field stays close.
import { PHYSICS, TRACK_WIDTH } from './config.js';
import { Car } from './car.js';
import { nearest, pointAt } from './track.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function makeAI(spec, s) {
  const p = pointAt(s);
  const car = new Car(spec, p.x - p.ty * spec.lane, p.y + p.tx * spec.lane, Math.atan2(p.ty, p.tx));
  car.lane = spec.lane;
  car.speedFactor = spec.speedFactor;
  car.skill = spec.skill;
  return car;
}

export function driveAI(car, dt, playerProgress) {
  const speed = car.speedAbs;

  // Aim a little down the road, offset to the car's preferred lane.
  const aim = pointAt(car.s + 26 + speed * 0.16);
  const tx = aim.x - aim.ty * car.lane;
  const ty = aim.y + aim.tx * car.lane;
  let diff = Math.atan2(ty - car.y, tx - car.x) - car.heading;
  diff = Math.atan2(Math.sin(diff), Math.cos(diff));

  // How hard the road bends ahead: brake for it.
  const t0 = pointAt(car.s + 15);
  const t1 = pointAt(car.s + 145);
  let bend = Math.atan2(t1.ty, t1.tx) - Math.atan2(t0.ty, t0.tx);
  bend = Math.abs(Math.atan2(Math.sin(bend), Math.cos(bend)));
  const corner = Math.min(1, bend / 1.15 + Math.abs(diff) * 0.3);

  // Faster when behind the player, slower when far ahead.
  const rubber = clamp(1 + (playerProgress - car.progress) * 0.9, 0.86, 1.16);
  const target = PHYSICS.maxSpeed * car.speedFactor * rubber * (1 - 0.62 * corner);

  car.update(dt, {
    accel: speed < target,
    brake: speed > target * 1.12,
    steer: clamp(diff * 2.4, -1, 1) * car.skill,
    nitro: false,
  });

  // Safety net: the spec says they never go off track, so nudge them back in.
  const n = nearest(car.x, car.y);
  const limit = TRACK_WIDTH / 2 - 13;
  if (n.dist > limit) {
    const f = limit / n.dist;
    car.x = n.x + (car.x - n.x) * f;
    car.y = n.y + (car.y - n.y) * f;
  }
}
