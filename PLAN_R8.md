# PLAN_R8.md

## R7 leftovers (audit @ 80876ce)
- Heavy clickers (3cps+) can prestige slightly under ~12 min (pre-existing)
- Roster > prior 6-mob target (intentional)
- `public/assets/sprites/mobs/archive/*.jpg` still unused

## Round 8 slice
**Prestige timing polish for heavy clickers via click-income softcap**

Why this over archive JPG wiring: archive JPGs are superseded by dedicated PNGs already wired in R6/R7. Softcap closes the long-standing 3cps under-12 gate without raising the Active 2cps threshold out of 12-15.

### Constraints
- Keep frog tongue, save key `phaser-idle-quest-save`, prestigeMin 50000 band
- tsc + vite build green; commit; no push
