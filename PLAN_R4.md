# PLAN_R4.md - Round 4

## R3 leftovers (audit @ a9d0dbf)
- waspQueen boss phases / win-prestige gate UX still flat (bossEvery spawn only; no HP bar, no phase transitions, prestige is a quiet button + lifetime float).
- Mob art reuse: gnat/firefly/dragonfly/stagBeetle still tint mosquito; dedicated PNGs not cut/preloaded.
- Ally strip sheets lack documented frame ranges - roster first-frame crop only (no idle/attack anims).
- Offline modal polish + save version field still basic.
- Content pack counts already at target (8/4/6) - do NOT recount.

## Chosen R4 slice (ONE heavy)
**Wasp Queen multi-phase boss fight + clear win / prestige gate UX**

Biggest feel upgrade on the R3 leftover list: the stage boss becomes a readable three-phase encounter, and the prestige gate stops being a hidden threshold.

### Boss fight
- Data-drive `phases[]` on `waspQueen` in `public/data/mobs.json` (hp ratio thresholds, banner copy, tint, scaleMult, damageTakenMult).
- Raise boss HP/gold slightly so phases have room (still scaled by prestige mult via existing `scaleStats`).
- GameScene: boss HP bar with phase markers, phase banners + camera punch on threshold cross, damage mitigation per phase, QUEEN DOWN! flourish + gold pulse on kill.
- MobManager: helpers to resolve phase from HP ratio; kill counter / pickMob `bossEvery` unchanged.

### Win / prestige gate UX
- Lifetime-gold progress bar toward `prestigeMinLifetimeGold` (once advanced UI is up).
- Prestige button pulses / recolors when `canPrestige()`; one-shot "POND ASCENSION READY" banner the first time the gate opens in a session.
- Confirm modal reframed as Ascend (shards preview, next mult, clear reset warning) — still the same `PrestigeManager.prestige()` path.
- Tiny HUD hint when a queen dies and gate is not yet open (progress %).

### Constraints
- Keep Vite + Phaser3 + JSON/managers.
- Frog tongue identity (`spawnTongueLash` / hero attack) untouched.
- localStorage key `phaser-idle-quest-save` unchanged; no required new save fields (session-only gate announce flag).
- Do not recount content pack. Do not push.

## Why this over alternatives
- Offline modal + save version is polish; boss phases + gate UX is the largest combat/meta feel gap left after R3's prestige timing proof.
- Mob art / ally anims need asset pipeline work; phases reuse existing wasp-queen strip.

## Out of scope this round
- Dedicated mob PNG cuts / preload.
- Ally idle/attack frame anims.
- Offline modal rewrite + save `version` migration.
- Engine migrate, Steam/store, content pack recount.
