// Race rules: grid, 3 laps, lap/total timing, progress ranking, wrong-way
// detection and the final classification.
import { AI_SPECS, LAPS, PLAYER_SPEC, TRACK_WIDTH } from './config.js';
import { Car } from './car.js';
import { driveAI, makeAI } from './ai.js';
import { LENGTH, nearest, pointAt } from './track.js';

export class Race {
  constructor() {
    this.reset();
  }

  reset() {
    this.time = 0;
    this.raceOver = false;
    this.results = null;
    this.playerWrongWay = false;

    const start = pointAt(LENGTH - 30);
    this.player = new Car(PLAYER_SPEC, start.x, start.y, Math.atan2(start.ty, start.tx));
    this.player.lapCount = -1;

    this.ais = AI_SPECS.map((spec, i) => {
      const car = makeAI(spec, LENGTH - (82 + i * 52));
      car.lapCount = -1;
      return car;
    });
    this.cars = [this.player, ...this.ais];

    for (const car of this.cars) {
      const n = nearest(car.x, car.y);
      car.s = n.s;
      car.tx = n.tx;
      car.ty = n.ty;
      car.progress = car.lapCount + car.s / LENGTH;
    }
    this._rank();
  }

  _rank() {
    this.standings = [...this.cars].sort((a, b) => {
      if (a.finished && b.finished) return a.finishTime - b.finishTime;
      if (a.finished) return -1;
      if (b.finished) return 1;
      return b.progress - a.progress;
    });
    this.playerPosition = this.standings.indexOf(this.player) + 1;
  }

  update(dt, input) {
    if (this.raceOver) return;
    this.time += dt;

    // Arc distance before this frame's movement (used for line crossings).
    for (const car of this.cars) car.s = nearest(car.x, car.y).s;

    this.player.update(dt, input);
    for (const ai of this.ais) driveAI(ai, dt, this.player.progress);

    for (const car of this.cars) {
      const prev = car.s;
      const n = nearest(car.x, car.y);
      const onRoad = n.dist < TRACK_WIDTH / 2 + 2;
      car.s = n.s;
      car.tx = n.tx;
      car.ty = n.ty;

      if (onRoad && prev > LENGTH * 0.6 && n.s < LENGTH * 0.4) {
        if (car.lapCount < 0) {
          // Rolling over the line off the grid starts lap 1; it is not a lap.
          car.lapCount = 0;
          car.lapStart = this.time;
        } else if (!car.finished) {
          car.lapCount += 1;
          car.lapTimes.push(this.time - car.lapStart);
          car.lapStart = this.time;
          if (car.lapCount >= LAPS) {
            car.finished = true;
            car.finishTime = this.time;
            if (car.isPlayer) this.raceOver = true;
          }
        }
      } else if (onRoad && prev < LENGTH * 0.4 && n.s > LENGTH * 0.6) {
        // Reversed back over the line: give the lap back.
        car.lapCount = Math.max(-1, car.lapCount - 1);
      }
      car.progress = car.lapCount + n.s / LENGTH;
    }

    this._rank();
    if (this.raceOver && !this.results) this.results = this.standings;

    const p = this.player;
    const along = p.vx * p.tx + p.vy * p.ty;
    this.playerWrongWay = !p.offTrack && p.speedAbs > 55 && along < -0.35 * p.speedAbs;
  }
}

/** Lap shown to the player, 1-based and capped at the race distance. */
export function displayLap(car) {
  return Math.min(LAPS, Math.max(1, car.lapCount + 1));
}
