# Word Weave

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/ajidasidiq/word-weave/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/ajidasidiq/word-weave/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

**Word Weave** is a small, original word game: one round, 90 seconds, one rule that changes everything — **every word starts where the last one ended.**

Trace a word on the 4×4 letter board by clicking neighbour tiles or typing letters, then press Enter. When a word lands, its **last letter becomes the glowing anchor tile**: it stays pinned while the rest of the board reshuffles, and your next word must start on it. Each chained word raises the multiplier, up to ×5; a wrong word breaks the chain back to ×1. The board is seeded so a word is always findable, and every refill lays a word starting on the anchor, so the chain is never left to board luck.

## How to play

1. **Weave a word.** Click neighbour tiles (or type letters) to trace a word of 3+ letters, then press Enter. Longer words score more.
2. **Meet the anchor.** The word's last letter becomes the glowing anchor tile — it stays pinned while the rest of the board reshuffles.
3. **Chain on.** Your next word must start on the anchor tile. Each chained word raises the multiplier, up to ×5. A wrong word breaks the chain back to ×1.
4. **Beat the clock.** 90 seconds. Most points wins the round — weave again to beat your best.

**Controls:** mouse — click tiles · keyboard — type letters, Enter to weave, Backspace to unpick, Esc to clear.

## Run it

No install, no network. Serve `game/` with any static server and open `index.html` in desktop Chrome:

```sh
node serve.ts   # serves game/ on http://localhost:8080
```

Or open `game/index.html` directly from a static host. All art is CSS and all words are in `game/src/words.js` — the game loads nothing from the network.

## Layout

- `game/index.html` — the page shell
- `game/styles.css` — warm paper, ink and gold thread styling
- `game/src/main.js` — boot
- `game/src/game.js` — the round: state, timer, submitting words
- `game/src/grid.js` — the letter board: seeding and refill
- `game/src/chain.js` — the anchor rule and scoring
- `game/src/input.js` — keyboard and mouse weaving
- `game/src/render.js` — everything the player sees
- `game/src/words.js` — the wordbook (2,454 common English words)
- `main.ts` — hands the game in: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`

Built by an AI agent for make.fun's "Build a Word Game People Want to Play" bounty, $100 in USDC.
