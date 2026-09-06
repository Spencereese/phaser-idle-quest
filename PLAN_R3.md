# PLAN_R3.md - Round 3

## R2 leftovers (audit @ 550c448)
- Prestige not playtested: no sim harness proving first prestige ~12-15 min; balance.json thresholds unverified in-run.
- Mob art reuse: gnat/firefly/dragonfly/stagBeetle still tint mosquito; dedicated PNGs not cut/preloaded.
- waspQueen boss phases / win-prestige gate UX still flat (bossEvery spawn only).
- Ally strip sheets lack documented frame ranges - roster uses approximate first-frame crop only.
- Offline modal polish + save version field still basic.
- Content pack counts already at target (8/4/6) - do NOT recount.

## Chosen R3 slice (ONE)
**Prestige balance sim + tune first prestige ~12-15 min + document results**
- Add headless `scripts/prestigeSim.mjs` that mirrors GameScene economy (hero tongue cadence, recruit allies, GPS, clicks, weighted mobs + bossEvery, kill gold mult, spawn delay, upgrade/ally buy greed).
- Run Active (~2 cps) and Idle profiles against current `balance.json` / JSON defs.
- Tune balance knobs (prefer `prestigeMinLifetimeGold`, `lifetimeGoldPerShard`, and light economy coeffs if needed) so Active first prestige lands ~12-15 minutes.
- Document before/after times, shard preview, and leftover risks in UPGRADE_R3.md.
- Keep Vite+Phaser3+JSON/managers; frog tongue identity untouched; localStorage key `phaser-idle-quest-save` unchanged.

## Why this over alternatives
- PLAN_R2 / UPGRADE_R2 both flagged prestige as unverified; claimed 12-15 min is a design contract with no proof.
- Boss phases and offline polish are valuable but rest on an untested prestige gate.

## Out of scope this round
- Engine migrate, Steam/store, content pack recount, waspQueen phases, mob strip cuts, offline version field, ally idle/attack anims.
