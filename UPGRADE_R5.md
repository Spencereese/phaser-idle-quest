# UPGRADE_R5.md - leftovers after Round 5

## Shipped this round
**Slice:** Offline modal polish + save version migration + ally idle/attack frame anims

### Save version migration
- `GameState`: `SAVE_VERSION = 1`, `version` + `totalOfflineGold` on `GameStateData`.
- `load()` treats missing `version` as 0 and runs `migrateSave()` (defaults merge; never wipes gold/allies/prestige).
- `save()` always stamps current `SAVE_VERSION`. Key remains `phaser-idle-quest-save`.
- Offline `fastForward` accumulates `totalOfflineGold`.

### Offline modal polish
- Welcome-back reframed as **POND DREAMS** with away time, big gold pulse, GPS × offline mult breakdown, CAP HIT badge.
- Collect CTA; gold float on dismiss; save after collect.
- Combat stays paused via existing `modalOpen`.

### Ally idle / attack frame anims
- Preload Pond-Hopper / Bullfrog / Poison-Frog as 4-frame spritesheets (448 / 448 / 550).
- Anims: `{ally}-idle` (0-1 loop), `{ally}-attack` (2-3 once).
- Roster uses sprites playing idle (removed first-frame `setCrop` hack).
- On hit: play attack then return to idle; distinct VFX overlays kept.
- Frog tongue (`spawnTongueLash` / hero attack) untouched.

### Unchanged (constraints held)
- Vite + Phaser3 + JSON/managers
- localStorage key `phaser-idle-quest-save`
- Content pack counts not recounted
- No push

## Build
- `tsc` + `vite build` green

## Still leftover / next candidates
- Mob art reuse: gnat/firefly/dragonfly/stagBeetle still tint mosquito; dedicated PNGs on disk (`firefly-1792`, `dragonfly-1792`, `stag-beetle-1792`, etc.) not preloaded/wired
- Heavy clickers (3cps+) can prestige slightly under 12 min (pre-existing)
- Content pack counts already at target (8/4/6) - do not recount
