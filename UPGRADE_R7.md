# UPGRADE_R7.md - leftovers after Round 7

## Shipped this round
**Slice:** Wire unused strips horsefly / water-beetle / leech / nymph into roster

### New mob tiers (mobs.json)
- horsefly (hp36/gold16 @140)
- waterBeetle (hp58/gold28 @400)
- leech (hp90/gold45 @900)
- nymph / Dragonfly Nymph (hp110/gold55 @1300)
- Existing weights nudged slightly so pool still favors early tiers
- waspQueen boss phases unchanged

### Visuals / preload
- Preload horsefly-1792, water-beetle-1792 (shared MOB_STRIP_1792_RANGES)
- Preload leech-2160, dragonfly-nymph-2160 with content-aware 6-frame ranges
- MOB_FRAME_DATA + MOB_VISUAL + setupAnimations cover all four
- MobManager remains JSON-driven (no code change)

### Unchanged (constraints held)
- Frog tongue (spawnTongueLash)
- localStorage key phaser-idle-quest-save
- Prestige balance / prestige.json
- No push

## Build
- tsc + vite build green

## Still leftover / next candidates
- Heavy clickers (3cps+) can prestige slightly under 12 min (pre-existing)
- Content pack counts now above prior 6-mob target (intentional roster expand)
- Archive JPG sources under public/assets/sprites/mobs/archive still unused