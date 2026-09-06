# UPGRADE_R10.md - leftovers after Round 10

## Shipped this round
**Slice:** Idle-only GPS prestige pacing toward Active band (~15–18 min)

### Balance / economy
- New `idleGpsMult`: **2.7** (GPS × when recent CPS ≤ threshold)
- New `idleCpsThreshold`: **0.25** (Idle / offline get bonus; Active 1cps+ excluded)
- Shared knobs unchanged from R9 (`heroAttackIntervalMs` 2200, softcap 1.5/0.1, Swamp Drip, Pond Hopper)
- `prestigeMinLifetimeGold` / `lifetimeGoldPerShard` still **50000**
- PrestigeManager defaults + GameScene `computeGoldPerSec` + prestigeSim getGps aligned

### Why idle-only (not stronger softcap / shared GPS)
Shared idle buffs that pull Idle into 15–18 also pull Active under the 12 min floor. Softcap alone cannot create Active headroom once shared sources dominate. Idle-only GPS leaves Active 2cps/3cps on R9 times.

### Sim results (seed sweep, after)
| Profile | seed 1 | 7 | 42 | 99 | 123 |
|---------|--------|---|----|----|-----|
| Idle | 17.43 | 17.42 | 17.52 | 17.49 | 17.41 |
| Active 2cps | 12.65 | 12.50 | 12.69 | 12.58 | 12.51 |
| Active 3cps | 12.09 | 12.03 | 12.06 | 12.04 | 12.26 |

- Before (R9 seed 42): Idle **26.87** / Active 2cps 12.69 / Active 3cps 12.06
- After: Idle ~**17.5** (in 15–18 target); Active unchanged in band / ≥12

### Unchanged (constraints held)
- Frog tongue (`spawnTongueLash`) identity
- localStorage key `phaser-idle-quest-save`
- `prestigeMinLifetimeGold` / `lifetimeGoldPerShard` still 50000
- No push

## Build
- tsc + vite build green

## Still leftover / next candidates
- Content pack counts above prior 6-mob target (intentional roster expand)
- Archive JPG sources under `public/assets/sprites/mobs/archive` still unused (superseded by wired PNGs)
- Idle ~17.5 still a bit above Active ~12.6 (further close would need stronger idleGpsMult or idle kill-gold); Active headroom remains tight if shared buffs return