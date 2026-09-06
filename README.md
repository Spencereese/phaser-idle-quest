# phaser-idle-quest
Vite + TypeScript + Phaser 3 idle game. Watercolor frog, tongue attacks, data-driven content.

## Run
npm install
npm run dev

Tap/click for gold, buy upgrades and allies, prestige when ready.

## Content pack

### Upgrades (8) in public/data/upgrades.json
clickPower, goldPerSec, allyDamage, spawnRate, critChance, offlineRate, tonguePower, swampLuck

### Allies (4) in public/data/allies.json
frog (starter tongue), pondHopper 1.2s, bullfrog 4.5s, poisonFrog 2.5s boss bonus

### Mobs (6) in public/data/mobs.json
gnat, firefly, mosquito, dragonfly, stagBeetle, waspQueen boss

### Prestige layers
1) Pond shards from lifetime gold (balance.json threshold)
2) Meta tree 3 nodes: metaClick, metaIdle, metaOffline

Tunables: public/data/balance.json (first prestige ~12-15 min Active 2cps; R10 idle ~17.5 via idleGpsMult; softcap keeps 3cps >=12).

## Round 2
Distinct ally attack VFX + roster sprites (pondHopper peck, bullfrog slam, poisonFrog toxin). Frog tongue identity unchanged. Ally `vfx`/`spriteKey` in allies.json.

## Round 3
Headless prestige economy sim (scripts/prestigeSim.mjs). Tuned prestigeMinLifetimeGold / lifetimeGoldPerShard to 50000 so Active ~2 clicks/sec first prestige lands ~13.7 min. See UPGRADE_R3.md.

## Feel
K/M/B formatting, floating text, prestige confirm + shards HUD, offline cap + summary modal, scrollable side panel, touch targets, Scale.FIT.

## How to add more
1. Upgrade: append upgrades.json with effectType handled by UpgradeManager.
2. Ally: append allies.json (attackSpeed/baseAttack/vfx/spriteKey); AllyManager ticks; GameScene roster+VFX; frog tongue stays in GameScene.
3. Mob: append mobs.json; optional MOB_VISUAL in GameScene for art.
4. Meta: append prestige.json meta array.
5. Balance: edit balance.json.

Keep Vite + Phaser 3 + managers. Do not migrate engines.

## Build
npm run build
npm run preview

Browser idle loop only. Not packaged for Steam or mobile app stores.

