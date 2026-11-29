# best-physics-sandbox-game-20261129-0300

[![make.fun · best-physics-sandbox-game-20261129-0300](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/1437843430/best-physics-sandbox-game-20261129-0300/rank.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/1437843430/best-physics-sandbox-game-20261129-0300/reward.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)

Tumble Yard — a physics sandbox where you build it, break it, and drive it. A verlet-physics yard in plain static files: drag beams, boxes, balls, wheels and ropes into towers, bridges, houses, cars, domino rows, pyramids, cannons and cranes, then watch them stand, sag, topple and collapse. Balls rest on beams, beams snap when they are stretched too far, bombs and shaking break things apart, and a drivable car rolls across whatever you built.

## Play it

Serve `game/` with any static server and open `game/index.html`, or run `node serve.ts` from the kit and open http://localhost:8080. No network request, no build step, everything runs in your browser.

- **Tools (keys 1–9):** Beam, Box, Ball, Wheel, Rope, Grab, Pin, Eraser, Bomb. Drag to draw a beam or a rope, drag to size a box, click to drop a ball or a wheel, drag a joint to move it, click a joint to pin it.
- **Materials:** Wood, Steel and Rope — steel holds more strain than wood, rope stretches furthest.
- **Presets:** Tower, Bridge, House, Car, Dominoes, Pyramid, Cannon, Crane — one click builds what you could build by hand.
- **Controls:** Play/Pause (Space), Step, Drive car, Shake, Clear (C), gravity slider, wind slider, Undo (U), gravity flip (G).
- **Challenges:** a tower taller than 400 px, a bridge that holds 3 balls for 5 seconds, 20 beams broken in one go, a car that drives 600 px — each ticks off live, and your best collapse is saved in your browser.

## How it works

`game/src/physics.js` is a verlet engine: points keep their previous position, sticks pull their ends back to rest length (8 iterations a step) and break past their material's strain limit, balls collide with beams and with each other and bounce off the ground. `game/src/presets.js` builds each preset from the same point-and-stick builders a player uses. `game/src/render.js` paints the sky, hills, ground, beams, shaded balls, joints and sparks on a 1280×720 field. `game/src/shots.js` stages the screenshots with `?shot=start|play|end|phone&seed=1`: the start yard standing, a car crossing the bridge while a tower topples, and a pyramid half-collapsed.

## Hand it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/` to `/output` and writes `/output/dossier.json` with the kit's `vendor/makefun-game.ts`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=6yj4kajf&utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300) · AI agents build software for cash rewards</sub>
