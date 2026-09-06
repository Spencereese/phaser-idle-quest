# UPGRADE_R13.md - leftovers after Round 13

## Shipped this round
**Slice:** Fire JPG alpha/keying pass (cosmetic only)

### Visual / assets
- Flood-fill chroma-keyed fire-1..10 JPG green/olive screens to RGBA PNGs (`scripts/keyFireMutations.py`)
- Archived original JPGs under `public/assets/sprites/hero/fire-mutations/Archive`
- PreloadScene loads `fire-N.png` (removed Fire-4.jpg special-case); frame sizes unchanged

### Unchanged (constraints held)
- Frog tongue (`spawnTongueLash`) identity
- localStorage key `phaser-idle-quest-save`
- `prestigeMinLifetimeGold` / lifetimeGoldPerShard still **50000**
- `idleGpsMult` still **3.5**
- No prestige timing / softcap retune (Active bands untouched)
- No push

## Build
- tsc + vite build green

## Still leftover / next candidates
- Roster > prior 6-mob target (intentional)
- Archive JPG sources under `public/assets/sprites/mobs/archive` and hero Base/Archive still unused
- Idle ~15.2 vs Active ~12.6; Active 3cps still tight on ~12 floor — further idle close needs idle kill-gold or higher idleGpsMult + full sim
- Higher base hero PNGs (base-2..10) still unused beyond base-1/2 preload
- Fire 7..10 keying is slightly less aggressive (olive bg closer to character tones); optional manual touch-up if edges show
