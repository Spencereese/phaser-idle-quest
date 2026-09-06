# UPGRADE_R4.md - leftovers after Round 4

## Shipped this round
**Slice:** Wasp Queen multi-phase boss fight + clear win / prestige gate UX

### Boss fight
- `public/data/mobs.json` waspQueen: HP 140->240, gold 80->110, `killGoldMult` 1.35, three `phases` (Swarm / Sting / Queen's Fury) with hpRatioFrom, banner, tint, scaleMult, damageTakenMult.
- `MobManager`: `MobPhaseDef`, `getPhases`, `resolvePhaseIndex`, `getPhase`, `getDef`.
- `GameScene`:
  - Boss HUD (name, HP fill, phase label, phase tick marks).
  - Phase transitions on HP thresholds (tint/scale tween, banner, flash/shake).
  - Damage mitigation via `damageTakenMult` per phase.
  - `QUEEN DOWN!` flourish + session queen count + gate % hint after kill.

### Win / prestige gate UX
- Lifetime-gold gate bar under PRESTIGE (`Gate current / need`).
- Button flips to pulsing **ASCEND!** when `canPrestige()`; one-shot **POND ASCENSION READY** banner.
- Confirm modal reframed **ASCEND THE POND** / **WIN THIS RUN** with shard + next mult + reset warning.
- `PrestigeManager.getPrestigeProgress()` + `getLifetimeTowardGate()`.

### Unchanged (constraints held)
- Vite + Phaser3 + JSON/managers
- Frog tongue identity (`spawnTongueLash` / hero attack)
- localStorage key `phaser-idle-quest-save` (no required new save fields)
- Content pack counts not recounted
- No push

## Build / timing check
- `tsc` + `vite build` green
- Prestige sim Active 2cps seed 42: **~13.6 min** first prestige (still in 12-15 target after boss HP bump)

## Still leftover / next candidates
- Mob art reuse: gnat/firefly/dragonfly/stagBeetle still tint mosquito; dedicated PNGs not cut/preloaded
- Ally strip sheets lack documented frame ranges - roster first-frame crop only (no idle/attack anims)
- Offline modal polish + save version field still basic
- Heavy clickers (3cps+) can prestige slightly under 12 min (pre-existing)
- Content pack counts already at target (8/4/6) - do not recount
