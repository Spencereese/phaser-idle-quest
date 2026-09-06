# UPGRADE_R11.md - leftovers after Round 11

## Shipped this round
**Slice:** Stronger idle-only GPS so Idle prestige lands ~15 min

### Balance / economy
- `idleGpsMult`: 2.7 -> **3.5** (GPS x when recent CPS <= threshold)
- `idleCpsThreshold` still **0.25**
- Shared knobs unchanged from R10 (`heroAttackIntervalMs` 2200, softcap 1.5/0.1, Swamp Drip, Pond Hopper)
- `prestigeMinLifetimeGold` / `lifetimeGoldPerShard` still **50000**
- PrestigeManager defaults + balance.json aligned (GameScene / prestigeSim already read mult)

### Why mult bump (not idle kill-gold / shared buffs)
Shared idle buffs that pull Idle to ~15 also risk Active under the 12 min floor. Idle kill-gold would need new wiring; idleGpsMult is already gated and Active-safe. Raising 2.7 -> 3.5 closes ~17.5 -> ~15.2 without moving Active 2cps/3cps.

### Sim results (seed sweep, after)
| Profile | seed 1 | 7 | 42 | 99 | 123 |
|---------|--------|---|----|----|-----|
| Idle | 15.22 | 15.28 | 15.24 | 15.25 | 15.21 |
| Active 2cps | 12.65 | 12.50 | 12.69 | 12.58 | 12.51 |
| Active 3cps | 12.09 | 12.03 | 12.06 | 12.04 | 12.26 |

- Before (R10 seed 42): Idle **17.52** / Active 2cps 12.69 / Active 3cps 12.06
- After: Idle ~**15.2** (near ~15 target); Active unchanged in band / >=12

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
- Idle ~15.2 still slightly above Active ~12.6 (further close needs idle kill-gold or higher idleGpsMult); Active 3cps headroom remains tight (~12.0 floor)
- Fire-mutation hero JPGs / unused UI item art still candidates for content/VFX polish
