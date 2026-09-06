# PLAN_R5.md - Round 5

## R4 leftovers (audit @ d5804ea)
- Mob art reuse: gnat/firefly/dragonfly/stagBeetle still tint mosquito; dedicated PNGs exist (1792 strips) but not wired.
- Ally strip sheets: roster first-frame crop only (no idle/attack anims). Assets are clean 4-frame strips (idle 0-1, attack 2-3).
- Offline modal polish + save version field still basic.
- Heavy clickers (3cps+) can prestige slightly under 12 min (pre-existing).
- Content pack counts already at target (8/4/6) - do NOT recount.

## Chosen R5 slice (ONE heavy)
**Offline modal polish + save version migration + ally idle/attack frame anims**

Highest leftover leverage with assets already on disk: welcome-back UX stops being a bare OK box, saves gain a versioned migrate path, and recruit allies finally breathe with the same idle/attack strip contract as the hero.

### Save version migration
- Add `version` to `GameStateData` (constant `SAVE_VERSION = 1`).
- `load()` merges defaults, then runs `migrateSave(fromVersion)` so old localStorage without `version` upgrades safely.
- Keep key `phaser-idle-quest-save`. Never wipe gold/allies/prestige on migrate.

### Offline modal polish
- Richer welcome-back panel (title, away time, big gold earned, GPS x mult breakdown, cap badge).
- Collect CTA with gold pulse; pause combat while open (existing `modalOpen`).
- Pass offline mult into modal copy so Deep Slumber meta is visible.

### Ally idle / attack frame anims
- Preload Pond-Hopper / Bullfrog / Poison-Frog as 4-frame spritesheets (448 / 448 / 550 frame widths).
- Create `{ally}-idle` (0-1 loop) and `{ally}-attack` (2-3 once) in `setupAnimations`.
- Roster uses sprites playing idle (drop setCrop first-frame hack).
- On ally hit: play attack anim then return to idle; keep distinct VFX overlays. Frog tongue (`spawnTongueLash`) untouched.

### Constraints
- Vite + Phaser3 + JSON/managers.
- Frog tongue identity untouched.
- localStorage key unchanged; migrate if adding fields.
- Do not recount content pack. Do not push.

## Why this over alternate (dedicated mob strips)
- Ally strips are confirmed 4-pose (visual audit) and already leftover from R2/R4.
- Offline + version is polish that protects future saves.
- Mob PNG wiring remains a clean next-round alternate (firefly/dragonfly/stag already on disk).

## Out of scope this round
- Dedicated mob PNG cuts / preload for tinted mosquito stand-ins.
- Prestige timing rebalance for 3cps under 12 min.
- Engine migrate, Steam/store, content pack recount.
