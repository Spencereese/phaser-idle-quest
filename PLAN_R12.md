# PLAN_R12.md

## R11 leftovers (audit @ e749058)
- Roster >6 intentional
- Archive JPGs unused
- Idle ~15.2 vs Active ~12.6 (Active 3cps tight — avoid balance changes that break Active)
- Fire-mutation / unused UI art for VFX polish

## Round 12 slice
**Fire-mutation hero visuals + unused UI art VFX polish** (cosmetic only; no prestige retune)

### Approach
- Preload fire-1..10 with correct frame sizes; wire UI item/currency icons
- Cosmetic hero sheet swap: tonguePower + metaClick + prestige mult -> fire tier
- Shop/meta panel icons; gold/shard HUD icons
- Fire ember polish on tongue tip when fire form active (pink tongue identity kept)
- Do NOT change idleGpsMult / prestigeMinLifetimeGold / softcap / Active pacing

### Constraints
- Keep frog tongue, save key `phaser-idle-quest-save`, prestigeMinLifetimeGold 50000
- tsc + vite build green; commit; no push
