# Gobble Dash — The Great Thanksgiving Escape

[![make.fun](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/robbygmc/turkey-run-game-01/rank.svg)](https://make.fun/bounty/turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/robbygmc/turkey-run-game-01/reward.svg)](https://make.fun/bounty/turkey-run-game-01)

You are the turkey. The farmer has the net, the oven is hot, and dinner is at
six. Outrun him through the farmyard, the pumpkin fields and the kitchen
gauntlet — 1,600 metres to the forest gate and freedom.

## How to play

Open `game/index.html` in a desktop browser (or serve `game/` with any static
file server). No network, no build step.

- **SPACE / ↑ / Click** — jump; press again in the air to flap
- **↓ / S** — duck under carving knives and branches
- **P** — pause · **M** — mute · **ENTER / R** — start and restart

Eat corn to pull away from the farmer, grab golden corn to mend a heart, and
thread close shaves for bonus points. Every clean close shave builds a combo
multiplier (up to x5, shown in the HUD); taking a hit resets it. Three
stages — the farmyard, the barn and pumpkin fields (giant jack-o'-lanterns to
jump, scarecrows to duck under), and the kitchen gauntlet of hot ovens,
steaming pots and flying carving knives — with rising speed, telegraphed
farmer surges, feather and dust particles, and a run report with your best
combo when you are caught or escape.

## Layout

- `game/` — the playable game (canvas 2D, split into config, input, audio,
  world and render modules under `game/src/`)
- `screenshots/` — real renders of the game
- `main.ts` — hand-in program: copies `game/` and `screenshots/` to the
  output directory and writes `dossier.json`
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

## License

MIT — see `LICENSE`.
