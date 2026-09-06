# PLAN_R11.md

## R10 leftovers (audit @ 1d2919a)
- Roster still > prior 6-mob target (intentional)
- `public/assets/sprites/mobs/archive/*.jpg` still unused
- Idle first prestige still above Active band (~17.5 vs ~12.6)

## Round 11 slice
**Stronger idle-only GPS** to land Idle prestige near ~15 min without touching Active

Why bump `idleGpsMult` only: Active 3cps already sits on the ~12 floor; shared buffs / kill-gold would pull Active under. Idle-only GPS (CPS <= threshold) speeds Idle while leaving Active 2cps/3cps on R10 times.

### Approach
- Raise `idleGpsMult` 2.7 -> **3.5** in balance.json + PrestigeManager defaults
- Keep `idleCpsThreshold` 0.25; shared knobs / softcap unchanged
- Seed-sweep prestigeSim (Idle / 2cps / 3cps)

### Constraints
- Keep frog tongue, save key `phaser-idle-quest-save`, prestigeMinLifetimeGold 50000
- Active 2cps stay 12-15; Active 3cps stay >=12
- tsc + vite build green; commit; no push
