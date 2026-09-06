# PLAN_R14.md

## R13 leftovers (audit @ 4d40974)
- Roster > prior 6-mob target (intentional)
- Archive JPG sources under mobs/archive and hero Base/Archive still unused
- Idle ~15.2 vs Active ~12.6 — avoid balance retune this round
- Higher base hero PNGs (base-2..10) still unused beyond base-1/2 preload
- Fire 7..10 edges optional touch-up

## Chosen slice (cosmetic)
Wire base-2..10 art into the hero visual ladder:
- Preload base-1..10 with correct frame sizes / export filenames
- Pre-prestige: climb hero-base-N from tonguePower
- After meta/prestige: keep existing hero-fire-N path
- Scale base-7..10 like fire-7..10 (0.22)

## Constraints (hold)
- Frog tongue identity (spawnTongueLash)
- Save key phaser-idle-quest-save
- prestigeMinLifetimeGold / lifetimeGoldPerShard 50000
- idleGpsMult 3.5
- No prestige timing / Active band retune
- No push

## Verify
- tsc + vite build green
