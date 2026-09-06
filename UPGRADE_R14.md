# UPGRADE_R14.md - leftovers after Round 14

## Shipped this round
**Slice:** Wire base-2..10 hero art (cosmetic only)

### Visual / assets
- Preload `hero-base-1..10` with correct frame sizes:
  - base-1..2: 540x1000 (2160x1000)
  - base-3..6: 540x1008 (2160x1008)
  - base-7..10: 650x816 (2600x816; export suffixes kept)
- Pre-prestige ladder: tonguePower climbs `hero-base-N` (score 0 -> base-1)
- After meta/prestige: existing `hero-fire-N` path unchanged
- `heroScaleForSheet`: base-7..10 use 0.22 (match fire-7..10)

### Unchanged (constraints held)
- Frog tongue (`spawnTongueLash`) identity
- localStorage key `phaser-idle-quest-save`
- `prestigeMinLifetimeGold` / lifetimeGoldPerShard still **50000**
- `idleGpsMult` still **3.5**
- No prestige timing / softcap / Active band retune
- No push

## Build
- tsc + vite build green

## Still leftover / next candidates
- Roster > prior 6-mob target (intentional)
- Archive JPG sources under `public/assets/sprites/mobs/archive` and hero `Base/Archive` still unused
- Idle ~15.2 vs Active ~12.6; Active 3cps still tight on ~12 floor — further idle close needs idle kill-gold or higher idleGpsMult + full sim (avoid balance this round)
- Fire 7..10 keying optional manual touch-up if edges show
