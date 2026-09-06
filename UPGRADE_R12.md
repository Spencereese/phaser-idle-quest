# UPGRADE_R12.md - leftovers after Round 12

## Shipped this round
**Slice:** Fire-mutation / unused UI art VFX polish (cosmetic only)

### Visual / VFX
- Preload fire-1..10 with correct frame sizes (448x1008 for 1-6; 612x816 for 7-10); fixed prior fire-1 540x1000 mismatch
- Cosmetic hero sheet swap from tonguePower + metaClick + prestige mult -> `hero-fire-N` (no economy change)
- Fire ember sparks + orange tongue accent when fire form active; pink frog tongue identity kept
- Wired unused UI item icons into upgrade/meta shop buttons
- Gold HUD uses frog-coin; prestige HUD uses crystal-currency

### Unchanged (constraints held)
- Frog tongue (`spawnTongueLash`) identity
- localStorage key `phaser-idle-quest-save`
- `prestigeMinLifetimeGold` / `lifetimeGoldPerShard` still **50000**
- No prestige timing / idleGpsMult / softcap retune (Active bands untouched)
- No push

## Build
- tsc + vite build green

## Still leftover / next candidates
- Roster > prior 6-mob target (intentional)
- Archive JPG sources under `public/assets/sprites/mobs/archive` and hero Base/Archive still unused
- Idle ~15.2 vs Active ~12.6; Active 3cps still tight on ~12 floor — further idle close needs idle kill-gold or higher idleGpsMult + full sim
- Higher base hero PNGs (base-2..10) still unused beyond base-1/2 preload
- Fire JPG backgrounds (no alpha) may need PNG cut/keying pass for cleaner edges
