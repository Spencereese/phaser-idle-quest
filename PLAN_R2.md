# PLAN_R2.md — Round 2

## R1 leftovers (audit @ f25e247)
- Ally sprites exist (Pond-Hopper, Bullfrog, Poison-Frog) but AllyManager hits are data-only; GameScene `setHitCallback` voids `allyId` — no roster art, no distinct attack VFX. Cadences differ in JSON but feel identical.
- Mob art reuse: gnat/firefly/dragonfly/stagBeetle tint mosquito strip; firefly/dragonfly/stag PNGs not preloaded.
- Prestige threshold/shard math not playtested; no sim harness for ~12–15 min claim.
- waspQueen is a flat boss spawn (bossEvery 4) — no phase HP gates / win-prestige UX.
- Offline modal is basic; save migration is OK but no version field.
- Content pack counts (8/4/6) already shipped in R1 — do NOT redo.

## Chosen R2 slice (ONE)
**Distinct ally attack VFX + roster wiring in GameScene**
- Preload recruit ally images; show small roster sprites beside the hero when owned.
- Wire hit callback by `allyId` to cadence-matched VFX (peck / slam / poison) so pondHopper, bullfrog, poisonFrog feel different.
- Keep frog tongue identity exclusively in GameScene (`spawnTongueLash` / hero anim).
- Extend allies.json + AllyDef with optional `vfx` (data-driven); no content-count changes.

## Why this over alternatives
- Highest player-facing leverage with assets already on disk.
- Prestige sim and boss phases are valuable but leave allies still feeling like one generic DPS tick.
- Offline/save polish is lower drama than "4 allies feel the same."

## Out of scope this round
- Engine migrate, Steam/store, content pack recount, prestige sim harness, boss phases, full mob strip cuts.

## Status
Implemented in R2 commit (ally VFX + roster). See UPGRADE_R2.md for leftovers.

