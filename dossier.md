# Dawnwater — a fishing day

A complete single-player fishing game in the browser. You fish from a dock at
first light: aim at a patch of water, charge the cast, wait out the nibbles,
hook on the plunge, then fight the fish in on a tension meter — hold to reel,
ease off on surges, and don't let the line go slack or snap. Every catch is
weighed, priced and entered in your log; coins buy better rods, stronger
line, rarer bait and new spots. Each cast moves the clock, and at dusk the
day is tallied. Earn 2,500 coins in total to become Master Angler, then keep
hunting the legendary Moonfish and the Leviathan.

## How it plays

- **Aim** with the mouse or ← →. The ring marks the target; shallows, mid
  water and deep water hold different fish.
- **Hold** mouse / touch / Space to charge, **release** to cast. Releasing
  in the golden band (72–86% power) is a perfect cast: the bait lands on the
  ring and fish bite sooner and rarer.
- **Wait** for the bobber. Small dips are nibbles; when it plunges and `!`
  flashes, click or press Space inside the hook window (shorter for rarer
  fish).
- **Reel** by holding; release to ease off. Tension must stay in the green:
  above it the line is near snapping (and snaps at the line's capacity),
  below it for 1.6 s and the fish spits the hook. Fish surge periodically,
  drain stamina while held in the green, and come in fast once tired.
- **Day cycle** 06:00–20:00; casts and fights advance the clock. Dawn and
  dusk ("golden hours") improve rare-fish odds. Dusk shows the day summary.

## Content

- 14 species across 5 rarity tiers (Common → Legendary), each with its own
  weight range, coin value, fight strength, stamina, preferred depth and
  hand-drawn parametric artwork (stripes, spots, rainbow flank, koi patches,
  sturgeon plates, glowing moonfish dots, catfish whiskers).
- 3 spots — Millpond (free), River Bend (350 coins), Deep Lake (900 coins) —
  each with its own species table, palette and sky.
- Shop: 4 rod tiers (cast reach + reel speed), 4 line tiers (tension
  capacity), 3 baits (worm, spinner lure, glow bait) with bite-speed and
  rarity effects, spot unlocks.
- Catch log: collection grid with best weights, today's catches, all-time
  totals; catch card with species art, weight, length and value; new-species,
  personal-best and trophy callouts.
- Canvas scene with a time-of-day sun arc, dawn/dusk skies, sun glitter on
  the water, fish shadows that gather under the bobber, splash particles,
  ripples, a bending rod and a sagging line. Tiny WebAudio synth for casts,
  splashes, bites, reel clicks, snaps and fanfares. Progress persists in
  localStorage. Fully offline, zero external assets.

## Controls

Mouse/touch or Space: cast, hook, reel. ←/→ aim. 1–3 spots, B shop, L log,
H help, M sound, Esc closes panels, Enter confirms cards.

## How it was tested

- Headless Chromium play-through: started the game, aimed, charged and
  released a cast, waited for the bite, hooked, and reeled with a
  tension-aware hold/release driver until the fish was landed and the catch
  card showed; asserted zero console errors and that coins/log updated.
- Grader simulation: `node main.ts` run from a different working directory
  with `MAKEFUN_OUTPUT_DIR` pointing at a fresh empty directory; verified the
  output holds `game/{index.html,style.css,game.js}`, 4 screenshots (each
  ≤ 262,144 bytes), `dossier.md` and `dossier.json`.
- Dossier byte-equality: `buildDossier` from `vendor/makefun-game.ts` re-run
  on the simulated output in a separate Node invocation and compared
  byte-for-byte with the written `dossier.json`.
- Determinism: two grader simulations into two empty directories produced
  byte-identical trees.
- Screenshots captured from the running game in headless Chromium at
  1440×900 and visually inspected.
