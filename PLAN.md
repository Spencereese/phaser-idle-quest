# PLAN.md â€” phaser-idle-quest

## Audit summary
- Upgrades (2): clickPower, heroDamage; hardcoded UI; weak manager hooks.
- Allies (2 JSON): frog, knight; AllyManager visual NO-OP; hero tongue in GameScene.
- Mobs (4 JSON / 2 used): mosquito + wasp-queen only in scene.
- Prestige: LG>=100 too fast; no confirm; no bonus HUD; no meta tree.
- First boring minute: click/wait; little to buy; no passive GPS; no scroll panel.
- Bugs: missing mosquito-fixed.png and base-2.jpg preload paths; offline FF placeholder; no K/M/B.

## Target content
### Upgrades (8)
clickPower, goldPerSec, allyDamage, spawnRate, critChance, offlineRate, tonguePower, swampLuck
### Allies (4)
frog (3.0s), pondHopper (1.2s), bullfrog (4.5s), poisonFrog (2.5s vs boss bonus)
### Mobs (6)
gnat, firefly, mosquito, dragonfly, stagBeetle, waspQueen (boss)
### Prestige layers
1) shards from LG via balance threshold 2) meta tree: metaClick, metaIdle, metaOffline

## Balance (balance.json)
prestigeMinLifetimeGold 50000; lifetimeGoldPerShard 50000; offlineCapSeconds 28800; first prestige ~12-15 min (verified R3 sim).

## Feel
K/M/B; floats on ally+prestige; prestige confirm+HUD; offline summary modal; scroll panel; touch.

## Files
JSON data, formatNumber.ts, GameState migrate, managers, GameScene UI, Preload fixes, README.

## Out of scope
Engine migrate, Steam/store, replace frog identity.

## Slice order
JSON -> utils/state -> managers -> GameScene -> preload -> build -> README
