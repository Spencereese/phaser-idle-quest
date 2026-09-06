# PLAN_R9.md

## R8 leftovers (audit @ 10fa8d5)
- Roster still > prior 6-mob target (intentional)
- `public/assets/sprites/mobs/archive/*.jpg` still unused
- Idle first prestige still far past Active band (~52.6 min vs Active ~12.9)

## Round 9 slice
**Idle prestige pacing toward Active band** (without breaking click softcap)

Why this over archive JPG wiring: archive JPGs remain superseded by dedicated PNGs. Idle-first prestige at ~53 min was the largest remaining economy feel gap after R8's heavy-clicker softcap.

### Approach
- Buff idle-leaning knobs: faster hero tongue cadence, stronger/cheaper Swamp Drip GPS, stronger Pond Hopper
- Retune click softcap earlier/stricter so Active 2cps stays in 12-15 and Active 3cps stays >=12 after the idle buffs

### Constraints
- Keep frog tongue, save key `phaser-idle-quest-save`, prestigeMinLifetimeGold 50000
- tsc + vite build green; commit; no push
