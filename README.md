# phaser-idle-quest

Vite + TypeScript + Phaser 3 idle/incremental game starter.

## Run
cd phaser-idle-quest
npm install
npm run dev

Open the URL. Click the big left area for gold (you get floating numbers). Buy the upgrade buttons (more floating numbers on purchase). The animated allies on the left will attack the mobs. Prestige when you have enough lifetime gold.

## What you got (per the plan)
- Proper Vite + TS + Phaser 3 setup (BootScene, PreloadScene with loading bar + data, GameScene).
- Floating numbers on clicks and on upgrade purchases (the visual polish you asked for).
- Modular, heavily commented managers:
  - UpgradeManager (easy to add more upgrades via data)
  - AllyManager (the animated "workers" / characters that attack mobs)
  - PrestigeManager
  - MobManager (visual mobs that spawn and can be clicked)
  - FloatingTextManager
- GameState with save/load + basic offline fast-forward.
- Data-driven (public/data/*.json) so expansion is mostly editing JSON.
- Starter idle loop in the spirit of the previous project (clicks, upgrades, animated attacking allies, prestige, mobs, floats).

## How to expand (exactly as requested)
- More upgrades: edit public/data/upgrades.json + handle the effect in UpgradeManager + (optionally) the button list becomes dynamic.
- More workers/allies: add to allies.json. AllyManager spawns the animated character and makes it attack.
- More prestige layers: extend PrestigeManager + data.
- More mobs: add to mobs.json. MobManager handles spawning, lifetime, targeting by allies, player clicks for bonus.
- Everything is commented with "To add X..." notes.

The code is deliberately clean and modular so you can grow it without pain.

Build with `npm run build`. Preview with `npm run preview`.