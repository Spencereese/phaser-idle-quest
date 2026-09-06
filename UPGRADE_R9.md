# UPGRADE_R9.md - leftovers after Round 9

## Shipped this round
**Slice:** Idle prestige pacing toward Active band (GPS + hero cadence + early ally + softcap retune)

### Balance / economy
- `heroAttackIntervalMs`: 3000 → **2200**
- `clickSoftCapCps`: 2 → **1.5**; `clickSoftCapFactor`: 0.2 → **0.1** (holds Active after idle buffs)
- Swamp Drip (`goldPerSec`): baseCost 40→**22**, effectValue 0.5→**1.15**
- Pond Hopper: baseCost 75→**55**, baseAttack 1→**2**
- `prestigeMinLifetimeGold` / `lifetimeGoldPerShard` still **50000**
- PrestigeManager constructor defaults aligned

### Sim results (seed sweep, after)
| Profile | seed 1 | 7 | 42 | 99 | 123 |
|---------|--------|---|----|----|-----|
| Idle | 26.63 | 26.84 | 26.87 | 27.07 | 26.74 |
| Active 2cps | 12.65 | 12.50 | 12.69 | 12.58 | 12.51 |
| Active 3cps | 12.09 | 12.03 | 12.06 | 12.04 | 12.26 |

- Before (seed 42): Idle **52.64** / Active 2cps 12.93 / Active 3cps 12.43
- After: Idle ~**27** (toward Active band); 2cps still in 12-15; 3cps still **>=12**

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
- Idle still slower than Active 12-15 band (~27 vs ~12.6) — further idle pull would need stronger softcap or idle-only income
