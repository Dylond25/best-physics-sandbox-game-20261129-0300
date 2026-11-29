# Tumbleworks — Physics Sandbox: Hold 12 Loads, 3 Challenges

![make.fun](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)
![rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/Dylond25/best-physics-sandbox-game-20261129-0300-repo/rank.svg)
![reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/Dylond25/best-physics-sandbox-game-20261129-0300-repo/reward.svg)

An original 2D physics sandbox game for the [make.fun best physics sandbox game bounty](https://make.fun/c/best-physics-sandbox-game-20261129-0300). Build with wood beams, steel beams, crates, balls, wheels, ropes and anchor pins; then break it all with bombs and gravity.

## Three challenges

1. **Bridge** — span the cliff gap and hold **12 loads** dropped one by one.
2. **Tower** — build past the gold line, **9 m** up, and hold it for 5 seconds.
3. **Launcher** — fling the ball onto the **target flag**.

## Play

```sh
node serve.ts
# open http://localhost:8080
```

Drag on the canvas to place beams, crates, balls, wheels and ropes. `Space` runs the load test, `R` resets, `1/2/3` switch challenges, `Del` erases the part under the cursor.

## How it works

A small verlet point-and-stick engine (`game/src/physics.js`) drives beams that sag, strain and snap, crates that tumble, wheels that roll and ropes that swing. The source is split one job per file: `config.js` (numbers), `physics.js` (engine), `parts.js` (factories), `levels.js` (challenges), `render.js` (canvas), `input.js` (mouse/keyboard), `audio.js` (synth blips), `shots.js` (deterministic screenshot scenes), `main.js` (game glue).

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```
