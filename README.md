# Tumbleworks — Physics Sandbox

[![make.fun](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300)
[![rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/shusay12/makefun-best-physics-sandbox-game-20261129-0300/rank.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300)
[![reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/shusay12/makefun-best-physics-sandbox-game-20261129-0300/reward.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300)

An original 2D physics sandbox game, built for the
[best physics sandbox game bounty](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300).
Build towers, bridges and machines from beams, planks, balls, wheels, ropes,
anchors and bombs — then watch them stand, sway, collapse or fly apart.

## Play

Open `game/index.html` in a desktop browser (or `node serve.ts` and visit
http://localhost:8080). No network, no build step: static files only.

- **Build tools** (left panel, keys 1–8, G, X): Beam (drag for length/angle),
  Plank, Ball, Wheel, Rope (drag between two points), Anchor, Bomb, Target,
  Grab (drag parts around), Erase.
- **Challenges**: Star Tower (build up to the star), Gap Bridge (span the gap
  and roll the teal ball across), Topple Alley (knock 4 targets down), and a
  free Sandbox.
- **Keys**: Space pause · R restart level · C clear your parts · M mute.

## How it works

The game ships its own physics engine, written from scratch in
`game/src/physics.js` (semi-implicit Euler, circle/box bodies, SAT box-box
collision, impulse + friction + restitution, position-based distance
constraints for ropes and pins). No libraries are vendored. Sounds are
synthesised with WebAudio (`game/src/audio.js`); there are no audio files.

Source is split by job: `physics.js` (engine), `parts.js` (part factories),
`levels.js` (challenges + goals), `tools.js` (toolbar + placement),
`render.js` (canvas drawing), `audio.js` (synth sounds), `shots.js`
(deterministic screenshot scenes), `main.js` (loop + input + self-tests).

## Screenshots

Deterministic seeded scenes via `?shot=<name>&seed=1`:
`1-cover` (tower mid-collapse), `2-chaos` (topple alley mid-flight),
`3-build` (bridge under construction), `4-goal` (star reached).

## License

MIT — see [LICENSE](LICENSE).
