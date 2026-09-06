# PLAN_R10.md

## R9 leftovers (audit @ 1be7c44)
- Roster still > prior 6-mob target (intentional)
- `public/assets/sprites/mobs/archive/*.jpg` still unused
- Idle first prestige still slower than Active band (~27 vs ~12.6)

## Round 10 slice
**Idle-only GPS prestige pacing** toward Active band (~15–18 min idle)

Why idle-only income (not shared GPS/hero buffs): shared idle buffs pull Active under the 12 min floor once Idle enters 15–18. Softcap alone cannot hold Active when shared sources dominate. An idle GPS multiplier (CPS ≤ threshold) speeds Idle without moving Active 2cps/3cps.

### Approach
- Add `idleGpsMult` / `idleCpsThreshold` to balance.json
- Apply in GameScene `computeGoldPerSec` via rolling recent CPS
- Mirror in prestigeSim; keep click softcap + shared knobs at R9 values

### Constraints
- Keep frog tongue, save key `phaser-idle-quest-save`, prestigeMinLifetimeGold 50000
- Active 2cps stay 12–15; Active 3cps stay ≥12
- tsc + vite build green; commit; no push
