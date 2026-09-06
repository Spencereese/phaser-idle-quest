# UPGRADE_R6.md - leftovers after Round 6

## Shipped this round
**Slice:** Wire dedicated mob PNGs (drop mosquito tint reuse)

### Dedicated mob strips
- Preload `ant-1792`, `firefly-1792`, `dragonfly-1792`, `stag-beetle-1792` as `*-strip` images.
- Shared `MOB_STRIP_1792_RANGES` (same 6-frame cuts as Wasp-Queen / 1792x1008).
- `MOB_FRAME_DATA` + `MOB_VISUAL` point gnat/firefly/dragonfly/stagBeetle at dedicated anims (no tint stand-ins).
- gnat uses ant art (no gnat PNG on disk). mosquito strip path unchanged.
- `setupAnimations` loops all roster strips: idle 0-1 / hurt 2-3 / death 4-5.

### Unchanged (constraints held)
- Wasp Queen boss path + multi-phase tint/scale/banners
- Frog tongue (`spawnTongueLash` / hero attack)
- localStorage key `phaser-idle-quest-save` (no migrate this round)
- Vite + Phaser3 + JSON/managers
- Content pack counts not recounted
- No push

## Build
- `tsc` + `vite build` green

## Still leftover / next candidates
- Unused on-disk mob strips not in roster: horsefly / water-beetle / leech / dragonfly-nymph
- Heavy clickers (3cps+) can prestige slightly under 12 min (pre-existing)
- Content pack counts already at target (8/4/6) - do not recount
