[![WORD ORBIT](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/competitions/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![Rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/arshamax16/word-game-v3-20261206/rank.svg)](https://make.fun/competitions/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![Reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/arshamax16/word-game-v3-20261206/reward.svg)](https://make.fun/competitions/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

# WORD ORBIT — a word-chain arcade game in 3D

Spell words from the letter asteroids orbiting your planet. The twist: **every
word must start with the last letter of the previous word**. Each accepted word
launches as a comet that pushes the incoming threat back and grows your chain
multiplier. Finish a 15-word chain across 3 stages to win — if the comet
reaches the planet first, you lose.

## How to play

- Click letter orbs (or type) to build a word in the bar. The big letter in the
  HUD is your anchor: after the first word, every word must start with it.
- Press **Enter** or the **Launch** button to submit. Words need 3+ letters,
  must start with the anchor, must use letters on the board, and must be real
  words. A wrong word shakes the bar, tells you exactly why, and the comet
  lurches closer.
- Each accepted word pushes the comet back, scores letter values × your chain
  multiplier, and deals a fresh tray — the anchor letter is always in it, so
  there is never a dead end. You get 3 manual tray refreshes per run.
- The comet gets faster every stage. Chain 15 words to win.

## Run it

Open `game/index.html` in a desktop browser (no network, no build step), or
serve the `game/` folder with any static server. `?shot=start|play|end&seed=N`
opens a deterministic scene for screenshots.
