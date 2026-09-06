# PLAN_R13.md

## R12 leftovers (audit @ 19aeaaf)
- Roster > prior 6-mob target (intentional)
- Archive JPG sources under `public/assets/sprites/mobs/archive` and hero Base/Archive still unused
- Idle ~15.2 vs Active ~12.6; Active 3cps still tight — avoid balance retune
- Higher base hero PNGs (base-2..10) still unused beyond base-1/2 preload
- Fire JPG backgrounds (no alpha) needed PNG cut/keying pass for cleaner edges

## Round 13 slice
**Fire JPG alpha/keying pass** (cosmetic only; no prestige balance changes)

### Approach
- Flood-fill chroma key from border-sampled green/olive screens on fire-1..10 JPGs
- Write RGBA PNGs in place; archive original JPGs under `fire-mutations/Archive`
- Point PreloadScene at `fire-N.png` (drop Fire-4.jpg special-case)
- Keep frog tongue, save key, prestigeMinLifetimeGold 50000, idleGpsMult 3.5
- Do NOT wire base-2..10 this round (leftover)
- Do NOT change prestige timing / softcaps / Active pacing

### Constraints
- Keep frog tongue, save key `phaser-idle-quest-save`, prestigeMinLifetimeGold 50000, idleGpsMult 3.5
- tsc + vite build green; commit; no push
