# UPGRADE_R8.md - leftovers after Round 8

## Shipped this round
**Slice:** Prestige timing polish for heavy clickers (3cps+) via click-income softcap

### Click softcap
- `public/data/balance.json`: `clickSoftCapCps: 2`, `clickSoftCapFactor: 0.2`
- Excess CPS above 2 contributes at 20% weight for click gold + click/tongue damage
- `src/utils/clickSoftCap.ts` + GameScene rolling 1s CPS window
- `scripts/prestigeSim.mjs` mirrors the same scale (steady-state profile CPS)

### Sim results (seed sweep, after)
| Profile | seed 1 | 7 | 42 | 99 | 123 |
|---------|--------|---|----|----|-----|
| Active 2cps | 12.91 | 13.11 | 12.93 | 12.98 | 12.86 |
| Active 3cps | 12.25 | 12.12 | 12.43 | 12.31 | 12.23 |

- Before (seed 42): 2cps 12.93 / 3cps **10.15** (under 12)
- After: 2cps unchanged in 12-15 band; 3cps now **>= 12** across seeds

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
- Idle first prestige still far past Active band (by design)
