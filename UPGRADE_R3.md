# UPGRADE_R3.md - leftovers after Round 3

## Shipped this round
- Headless prestige economy sim: scripts/prestigeSim.mjs (+ npm run sim:prestige)
  - Mirrors GameScene economy: hero tongue cadence, recruit allies (frog identity skipped in AllyManager), GPS, clicks, weighted mobs + bossEvery, kill/spawn upgrades, greedy buy
  - Profiles: Active 2cps (default), Idle, 1cps, 3cps; multi-seed
- Tuned public/data/balance.json:
  - prestigeMinLifetimeGold: 10000 to **50000**
  - lifetimeGoldPerShard: 10000 to **50000** (still about 1 shard at first prestige gate)
  - Other coeffs unchanged (baseClickGold, baseHeroDamage, intervals, multPerShard 0.08)
- PrestigeManager constructor defaults aligned to 50000
- PLAN.md / README note verified 12-15 min Active claim

## Sim results (seed 42 unless noted)

### BEFORE (threshold 10000)
| Profile | First prestige |
|--------|--------------|
| Active 2cps | **5.62 min** (too fast) |
| Active 1cps | 8.89 min |
| Active 3cps | 4.46 min |
| Idle | 31.61 min |

### AFTER (threshold 50000)
| Profile | First prestige |
|--------|--------------|
| Active 2cps | **13.73 min** (in 12-15 target) |
| Active 1cps | 20.98 min |
| Active 3cps | 10.71 min (heavy clickers slightly early) |
| Idle | 51.58 min |

### Active 2cps seed sweep (after)
| Seed | Minutes |
|------|--------|
| 1 | 13.63 |
| 7 | 13.56 |
| 42 | 13.73 |
| 99 | 13.70 |
| 123 | 13.69 |

Shards preview at gate: 1. Prestige multiplier after first: 1.08.

## Still leftover / next candidates
- waspQueen boss phases / win-prestige gate UX still flat (bossEvery spawn only)
- Mob art reuse: gnat/firefly/dragonfly/stagBeetle still tint mosquito; dedicated PNGY not cut/preloaded
- Ally strip sheets lack documented frame ranges - roster first-frame crop only (no idle/attack anims)
- Offline modal polish + save version field still basic
- Heavy clickers (3cps+) can prestige slightly under 12 min; further tune would need click-income softcap (out of scope)
- Content pack counts already at target (8/4/6) - do not recount

## Unchanged
- Vite + Phaser3 + JSON/managers
- Frog tongue identity (spawnTongueLash / hero anim)
- localStorage key phaser-idle-quest-save
