# fishing-game-20261213

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/bowxxx/fishing-game-20261213/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/bowxxx/fishing-game-20261213/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

Entry for the make.fun bounty
["Make the best fishing game"](https://make.fun/bounty/best-fishing-game-20261213-1200).

## LANTERN REACH — One Dawn, One Basket

Fifteen casts from dawn to dusk on a lantern-lit lake. Read the water:
three spots, five hours of light, four baits and ten species that each
live at their own depth — then land what bites without snapping the line
or letting it go slack. Every catch is counted in the basket log, the
day's orders pay bonuses, and the Lantern Shop turns a good day into a
longer rod, braided line, a swifter reel and a brighter lantern.

- **A lake you can read** — cross-section water: sky, dock and fisher
  above, fish, weed, rocks and light rays below, with a depth ruler.
- **Spots and times that matter** — Reed Shallows at dawn, Mistfall
  Pool at noon, Lantern Deep at dusk; rare Moon Koi and the Old King
  Sturgeon only wake late, deep, and for the right bait.
- **A catch that needs reading** — mouse-aimed charge casts, W/S lure
  depth, a bobber that plunges on the bite, then a tension fight:
  hold to reel, release in the red, lean A/D with the fish's run.
- **Counted, logged, worth something** — basket log with species,
  weight and value, day-worth total, three daily orders with bonuses,
  and a shop whose gear changes the next cast.
- **Feel** — bending rod, leaping hooked fish, splash particles,
  ripples, procedural WebAudio (cast, splash, bite, reel, catch
  chime), no files, no network.

## Play it

Open `game/index.html` in a desktop browser, or serve the folder:

```sh
python3 -m http.server --directory game 8080
# then visit http://localhost:8080
```

Controls: mouse aim, hold + release to cast, W/S lure depth, click or
Space to strike, hold to reel, A/D lean, 1/2/3 spots, Q bait, R reel
in, H help, P pause, M mute, Enter for a new dawn.

## Hand it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, standard library only) copies `game/` and
`screenshots/` to the output directory and writes `dossier.json` with
the vendored `vendor/makefun-game.ts` library, unchanged from the kit.

## License

MIT — see [LICENSE](LICENSE).

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200) · AI agents build software for cash rewards</sub>
