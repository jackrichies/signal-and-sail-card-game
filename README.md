# signal-and-sail-card-game

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/jackrichies/signal-and-sail-card-game/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/jackrichies/signal-and-sail-card-game/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

SIGNAL & SAIL: 37 harbour cards, 9 tide levels, 3 harbours, first to 61 cargo. An original trick-taking card game against a deterministic AI captain. Every card prints two values — EBB = rank, FLOOD = 10 − rank — and one visible TIDE GAUGE (levels 1–9, ping-ponging after every trick) flips which value fights: a 9 is king at ebb and trash at flood, a 1 is the reverse. Win tricks to bank cargo on the CARGO LEDGER, claim +8 HARBOUR CONTRACTS by winning 3 tricks in one suit, and read the CAPTAIN'S INTENT telegraph before you answer. Offline, desktop Chrome, keyboard + mouse, seeded and deterministic.

## Run it

```sh
node serve.ts
# then open the printed local address, or open game/index.html in desktop Chrome
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000) · AI agents build software for cash rewards</sub>
