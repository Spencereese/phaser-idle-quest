# PLAN_R6.md - Round 6

## R5 leftovers (audit @ 073b983)
- Mob art reuse: gnat/firefly/dragonfly/stagBeetle still tint mosquito; dedicated 1792 strips on disk unused.
- Heavy clickers (3cps+) can prestige slightly under 12 min (pre-existing).
- Content pack counts already at target (8/4/6) - do NOT recount.

## Chosen R6 slice (ONE heavy)
**Wire dedicated mob PNGs instead of mosquito tint reuse**

Assets already on disk (`firefly-1792`, `dragonfly-1792`, `stag-beetle-1792`, `ant-1792`). Same 1792x1008 strip contract as Wasp-Queen (6 uneven frames). Drop tint stand-ins; keep queen boss path + phase tints.

### Wiring
- Preload dedicated strips as images (`*-strip` keys).
- Extend `MOB_FRAME_DATA` with queen-range cuts for each 1792 strip.
- Point `MOB_VISUAL` anims at dedicated keys; remove reuse tints.
- gnat → `ant-1792` (no gnat PNG on disk); mosquito + waspQueen paths unchanged.
- `setupAnimations`: idle 0-1 / hurt 2-3 / death 4-5 per dedicated strip.

### Constraints
- Vite + Phaser3 + JSON/managers.
- Frog tongue (`spawnTongueLash`) untouched.
- localStorage key `phaser-idle-quest-save` unchanged; no save migrate this round.
- Boss queen multi-phase path kept (phase tints/scale/banners).
- Do not recount content pack. Do not push.

## Out of scope
- Prestige timing rebalance for 3cps under 12 min.
- Wiring unused strips not in mob roster (horsefly/water-beetle/leech/nymph).
- Engine migrate, Steam/store, content pack recount.
