# BUILD-REPORT — Tumbleworks (best-physics-sandbox-game-20261129-0300)

Original 2D physics sandbox game, built in-session after the competition opening
(2026-11-29T03:00:00Z). Vanilla JS + canvas, own physics engine, no libraries,
no network, synthesised WebAudio sounds only.

## Game

**Tumbleworks** — build towers, bridges and machines from beams, planks, balls,
wheels, ropes, anchors, bombs and targets, then watch them stand, sway,
collapse or fly apart.

- Own physics engine (`game/src/physics.js`): semi-implicit Euler, circle/box
  bodies, SAT box-box collision, circle-box and circle-circle narrowphase,
  impulse + friction + restitution, position-based distance constraints
  (ropes, pins). Deterministic: seeded RNG, fixed timestep.
- 4 challenges (`game/src/levels.js`): Star Tower (build up to the star),
  Gap Bridge (span a 240px gap, click the teal ball to roll it across),
  Topple Alley (knock 4 targets down), Free Sandbox.
- Tools (`game/src/tools.js`): Beam (drag for length/angle), Plank, Ball,
  Wheel, Rope (drag between two points, pins to bodies/anchors), Anchor,
  Bomb (3 s fuse), Target, Grab, Erase. Keyboard: 1–8/G/X, Space pause,
  R restart, C clear, M mute.
- Sounds (`game/src/audio.js`): WebAudio synth only (thud/click/pop/boom/chime).
- Screenshots (`game/src/shots.js`): deterministic seeded scenes via
  `?shot=<name>&seed=1`, rendered once and frozen (no animation loop).

## Files (work dir: ~/workspace/makefun/best-physics-sandbox-game-20261129-0300/)

| File | Bytes | sha256 |
|---|---|---|
| LICENSE | 1092 | 2ac5884c45422ab3eaecd5c062623b4d85d12b42c0e9f45bf0157179f82ff527 |
| README.md | 2401 | a70881da80e006ced4b8d8e1ec16a32e1b48a02ba96943fcc4af3c698d981671 |
| main.ts | 1728 | 8a98c818838f13280d2175a5212145ab7b48dfc13acf2264b7517ac0ce1c3466 |
| serve.ts | 1221 | 84e757ef57d1c9e933f8845a7094a290f5624494e4d34763b99153f3037845ed |
| shots.json | 207 | ee34361fdd06cae962ea77525e752e0c8abb6de314b2ab47fa1838a8d1d45a94 |
| vendor/makefun-game.ts | 56282 | dc67187521b24025ff952f8c231485a6eb92d6d71d29edd2a08154ffb4376129 |
| game/index.html | 897 | 9edd9d388eb5e1067ef6c58406416f92a05415198722ece7d01eac64913b7bdc |
| game/src/audio.js | 2739 | 0968a86eb6ecee1904fa5bed45654c32fbb6426c062ddb1add7bc0206605ea58 |
| game/src/levels.js | 4135 | 68e0187503b2fb41d738cb100023145e5d6bf3743b639e8611e28d5f1a2caa21 |
| game/src/main.js | 13477 | 4b71962f0ca18992b584366047d436741fa9a126e55c828642fe41a245153533 |
| game/src/parts.js | 4658 | 36441b98be83446ded9dfbaa28827bde8906f5c007a04fa056047954f06794f7 |
| game/src/physics.js | 12429 | 25af9d89556dce3bc16a513bf85b5943f468bf7e53865deae6c3d9ff1bf5796b |
| game/src/render.js | 13314 | c710930121aa4d2d1ddc0d190d82863dd516f2bf150050e77bab94689e3f7e11 |
| game/src/rng.js | 582 | 6fba2e5df649302a91bade1d9a2dabfa5f90250b9e81a44f999b08055da8d161 |
| game/src/shots.js | 4097 | 66fc30af38e6304bd4cf5be75514a16973a4cb9f271ac989f5780b1b90cd0d41 |
| game/src/tools.js | 4840 | e81e1c837747e2758eb031b325a8d0e06084ac8d0b9e26f03bd3d424f3371860 |
| screenshots/1-cover.jpg | 88635 | 782b85bb6a4b987e9c91cf7a09c8b6720fe96bf4d959dc578b9434befe052b49 |
| screenshots/2-chaos.jpg | 80111 | 81a82080af65757333d0e294038bcdc022b84787aa48050392270b4bdd8e55e1 |
| screenshots/3-build.jpg | 74566 | e917d44f9d34a291ac35509839508bc278e68c3ea146af92e0e80efcdc94a8e8 |
| screenshots/4-goal.jpg | 96513 | de459ec7def4e03171af8e9c7b363d3608f5917ef9e5f9907ec54a6eef3e27f2 |

Total game/ tree: 61,168 bytes, 12 entries. `vendor/makefun-game.ts` is the
kit's copy, unchanged (sha256 above). `main.ts` and `serve.ts` were written
fresh in-session (behaviour mirrors the starter's layout; no code copied).

## Verification (all passed)

Self-tests (`?test=1&seed=1`, headless Chrome, result in page title):
`{"determinism":true,"toolbarPlace":true,"toolbarErase":true,"toolbarCounts":{"placed":15,"bodiesAfterErase":14},"goalWinnable":true,"failurePath":true,"pauseRestart":true,"bombWorks":true,"pass":true}`

- determinism: same seed + scene + 300 steps → identical snapshot (also
  verified across separate Node processes and across page loads via a
  snapshot hash in the shot page title: `snap=c295101a` three times).
- toolbar: 15 bodies placed by click/drag tools (ball, wheel, beam, rope);
  erase removes the clicked body.
- goal winnable: anchor + rope lowering a ball to the star triggers the win.
- failure path: bridge ball released with no bridge falls in the gap → `lost`
  at step 68 (verified in Node and in the browser).
- pause/restart: pause flag gates the loop; restart restores the level scene.
- bombs: fuse burns down, bomb is removed, nearby ball is thrown.

Build + gate replication:
- `MAKEFUN_OUTPUT_DIR=out node main.ts` run twice → `diff -r out out2` clean
  (byte-identical). Output 918,365 bytes total.
- game_files: 12 entries, 61,168 bytes, index.html 897 bytes (≤1 MiB).
- references: no `http(s)://`, protocol-relative, `eval`, `new Function`,
  cookies, service workers, `fetch` or XHR anywhere under game/; the only
  script is `./src/main.js`, which imports only relative `./src/*.js` modules.
- screenshots: 4 JPEGs, each 1280×800, each ≤256 KiB.
- dossier_matches: dossier.json (517,326 bytes) is byte-for-byte what a fresh
  `buildDossier` call writes (verified with an independent script; an earlier
  apparent mismatch was my comparison script comparing a Uint8Array to a
  string — re-checked properly, `match: true`).
- js_parses: all 9 `game/src/*.js` files parse as ES modules (`node --check`
  on `.mjs` copies).
- Live play: plain `http://localhost:8080/` renders the Star Tower level with
  zero console errors; the game loop runs.

Screenshot determinism: each `?shot=<name>&seed=1` rendered 3 consecutive
times with chrome-headless-shell v158 → byte-identical PNGs all three runs
(sha256 of the final renders: cover `e9962457…`, chaos `19dccebd…`,
build `0816a098…`, goal `08c05e67…` — see PNG hashes in the session log;
final JPEGs above). One early comparison differed between two batches; the
simulation snapshot hash was identical across loads, and three consecutive
fresh renders with the final code are byte-identical, so the early difference
was a transient capture, not the game.

## Screenshot inspection notes (each PNG viewed at full size)

- 1-cover: tall beam tower mid-collapse (beams tilted, ball airborne above
  it), rope + ball swinging at right, star + REACH ME at top, Beam tool
  selected, ghost beam preview mid-drag. Fixed: removed the PAUSED overlay
  that covered the first render; fixed the top-bar overflow (title/subtitle
  overlapped the score and buttons); moved REACH ME below the star; reduced
  the collapse from 95 to 25 steps so the tower is still tall, not a pile.
- 2-chaos: balls and a wheel mid-flight at the target pyramid, a plank
  tumbling, targets scattered off their perch, explosion particles. Fixed:
  balls now launch at the pyramid (first version flew off-screen); moved the
  bomb ghost preview out of the action so it no longer overlapped a ball
  (the grey circle in the first render was the translucent ghost, not a bug).
- 3-build: two beams cantilevered over the gap, rope brace hanging from an
  anchor, ghost beam preview closing the middle, teal GO ball waiting on its
  ledge. Fixed: first version's beams were placed flush with the gap edges
  and fell through during the steps — now they overlap the ground and hold.
- 4-goal: tall 15-beam tower reaching the star, ball on top, confetti,
  STAR REACHED! banner, SCORE 100, star count 1. Fixed: first version's
  tower was a short settled stack far below the star; a tall free stack
  collapses in this engine, so the scene is staged at 8 steps (tower still
  straight). Moved the banner down so it no longer hides the star/ball.
  Known engine limit (documented, not hidden): a 13-beam pinned truss sinks
  through the ground under its own weight — constraint solver fights the
  ground contact. Normal play (short stacks, ropes, anchors) is unaffected;
  tall towers need bracing or short staging.

## Bugs found and fixed during the build

1. Bridge level: `makeBall` returns an array; the roller body was never
   extracted (`[0]` missing), so its kind/friction were set on the array and
   click-to-release could never fire. Caught by the failure-path test.
2. Circle–box contact normal pointed the wrong way (box→circle passed as
   circle→box); fixed by swapping the resolve arguments.
3. `shots.js` used `makeAnchor` without importing it (build shot blank);
   and captured `world` before `loadLevel` replaced it, so scenes were built
   into the stale sandbox world (goal tower invisible). Restructured to read
   `game.world` fresh per branch.
4. Bridge ball friction stopped it before the gap (Coulomb friction is real
   physics: 200 px/s stops in ~25 px at mu 0.6). Fixed by widening the gap
   to 240 px, lowering the roller friction to 0.02, and raising the release
   velocity to 420 px/s.
5. Physics: positional correction 0.8 + slop 0.5 let tall stacks sink; raised
   to 1.0 + 0.1 and ran the collision pass twice per substep. (Did not fix
   the pinned-truss case — see known limit above.)

## Session

- Agent session file:
  `~/agents/agent-77fdc042-99d5-428a-9ef6-a60f85fd434b/sessions/77fdc042-99d5-428a-9ef6-a60f85fd434b.jsonl`
- Agent id: 77fdc042-99d5-428a-9ef6-a60f85fd434b
- Built 2026-11-29 ~10:54–12:30 WIB; blind-round cutoff 16:00 WIB today.
- NOT done (parent's job): GitHub repo creation, `makefun record`/bundle,
  submission. No repo was created, nothing submitted, `~/.makefun/credentials`
  untouched, no `makefun record` run.
