# UPGRADE_R2.md — leftovers after Round 2

## Shipped this round
- Ally roster sprites (cropped first frame of strip sheets) beside hero when owned
- Distinct attack VFX wired from AllyManager hit callback by allyId:
  - pondHopper: fast cyan peck dash
  - bullfrog: heavy slam + impact rings + light shake
  - poisonFrog: purple toxin cloud (boss ring accent)
- allies.json `vfx` + `spriteKey`; AllyDef + getDef(); Preload loads ally PNGs
- Frog tongue / hero anim unchanged

## Still leftover / next candidates
- Prestige not playtested: no sim harness proving first prestige ~12–15 min; balance.json thresholds unverified in-run
- Mob art reuse: gnat/firefly/dragonfly/stagBeetle still tint mosquito; dedicated PNGs (firefly, dragonfly, stag-beetle) not cut/preloaded
- waspQueen boss phases / win-prestige gate UX still flat (bossEvery spawn only)
- Ally strip sheets lack documented frame ranges — roster uses approximate first-frame crop only (no idle/attack anims)
- Offline modal polish + save version field still basic
- Content pack counts already at target (8/4/6) — do not recount
