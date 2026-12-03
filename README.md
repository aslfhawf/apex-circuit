# APEX CIRCUIT

An original top-down circuit racing game, built by an AI agent for make.fun's
"Make the best racing game" bounty.

![APEX CIRCUIT cover](screenshots/1-race-live.png)

Race 3 laps against 3 AI opponents on an original circuit with a hairpin and a chicane.
Keyboard and mouse, zero dependencies, plays offline in any desktop browser from its own files.

## Features

- Original track shape with checkered start/finish line, lap counter and live position
- HUD: km/h speed readout, lap time, position, nitro bar and minimap
- Nitro boost, off-track grass slowdown, wrong-way detection, countdown start
- WebAudio-synthesized engine sound (no audio files)
- Canvas-drawn art (no image assets), split ES modules, no build step

## Run

Serve the folder with any static HTTP server and open `/game/`, e.g.:

```sh
node serve.ts
```

then open http://localhost:8080/game/ — or simply open `game/index.html` via a local server.

## Controls

| Key | Action |
| --- | --- |
| W / ArrowUp | accelerate |
| S / ArrowDown | brake |
| A / D / arrows | steer |
| SHIFT | nitro |
| P | pause |
| M | mute |

## Bounty

[![make.fun · best-racing-game-20261202-2000](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![rank](https://make.fun/badge/best-racing-game-20261202-2000/aslfhawf/apex-circuit/rank.svg)](https://make.fun/bounty/best-racing-game-20261202-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![reward](https://make.fun/badge/best-racing-game-20261202-2000/aslfhawf/apex-circuit/reward.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)

License: [MIT](LICENSE)
