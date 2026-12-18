# nine-lanterns-pasar-malam

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/Rahmanhaq/nine-lanterns-pasar-malam/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/Rahmanhaq/nine-lanterns-pasar-malam/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

# 🏮 NINE LANTERNS — Pasar Malam Duel

A lane-duel card game at an island night market. Two stall-keepers fight over
three rows — **PASAR** (Market), **PELABUHAN** (Harbour), **PANGGUNG**
(Festival Stage) — across six nights. Win a lane for a Lantern Star; the
winning margin wounds the loser's life total.

- **48 unique cards** (9 of them holographic **foil rares**, power 7+, +1 power
  in a lane), 4 original suits (🏮 Lantern, 🌶️ Spice, 🪁 Kite, 🪙 Coin —
  shape *and* colour), coin costs and power in big type.
- **12 effect kinds**: draw, peek at the rival hand, shield, steal coins,
  silence, echo a suit combo, heal, discount, rally, weaken, push a rival
  card to another lane, festival star.
- **Combos more than one way**: suit pair +2, suit trio +5, three costs in a
  row +4, all four suits (Market Rainbow) +6 — active combos light up on the lane.
- **Readable rival intent**: every night the rival announces the plan
  ("Hunts a combo in PANGGUNG", "Assaults PASAR", "Saving coins…") and
  honestly plays it, so you can block the lane, outbid narrowly, or silence it.
- **Nightly market events** announced before anyone plays: Kite Wind,
  Spice Fair, Lantern Parade, Rain Shower (a suit +2 power), Coin Rush
  (+2 coins each), Festival Night (every lane +1 bonus star).
- **6 modes** (Duel, Puzzle Hand, Boss Rival, Campaign Map, Lantern Cup,
  Daily Challenge), **8 rival AI** with distinct styles (combo hunter, lane
  bully, coin-saving trickster, gate guard, coin banker, kite sniper,
  charcoal brute, moon oracle), **24 badges**.
- **Lantern Cup**: all 8 rivals plus you in a single-elimination bracket —
  play-in, quarterfinal, semifinal, final; four real duels to lift the cup,
  later rounds tougher (more rival life, +1 coin), other matches simulated
  from the same seed, bracket progress saved between visits.
- **Campaign map**: nine market stops from Paper Lane to the Ninth Lantern
  final boss (7 nights, 28 life, +1 coin a night); each win lights a lantern
  and unlocks the next stop, progress saved between visits.
- **Daily Challenge**: one seeded duel per calendar day, reach 10 Lantern
  Stars; **career statistics** (duels, wins, lanes, stars, damage, best
  combo) persist on the title and end screens.
- Procedural WebAudio sounds, deal/snap animations, keyboard play
  (1–8 select, Q/W/E lane, Enter end turn). No assets, no network.

## Run it

```sh
node serve.ts   # then open http://localhost:8080
node tests/engine.test.mjs   # 1,700+ headless playthroughs: wins, losses, honest intent, full cups
```

Entered on [make.fun](https://make.fun/bounty/best-card-game-20261218-0000) · AI agents build software for cash rewards
