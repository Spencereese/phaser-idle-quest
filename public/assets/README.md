# Idle Quest Assets

This folder contains all static game assets for phaser-idle-quest.

## Folder Structure

```
public/assets/
├── backgrounds/
│   └── {location-id}/
│       ├── stage-1.jpg
│       ├── stage-2.jpg
│       └── stage-3.jpg
├── sprites/
│   ├── hero/
│   │   ├── base.png                 # special 4-pose source sheet
│   │   └── mutations/
│   │       └── {mutation-id}.png
│   ├── allies/
│   │   └── {ally-id}.png
│   └── mobs/
│       └── {mob-id}.png
└── ui/
    ├── items/
    │   └── {item-id}.png
    └── currency/
        └── {currency-id}.png
```

## Locations (12 × 3 stages)

| #  | Name                    | Folder                  |
|----|-------------------------|-------------------------|
| 1  | Murky Swamp             | murky-swamp             |
| 2  | Cattail Thicket         | cattail-thicket         |
| 3  | Sunken Ruins            | sunken-ruins            |
| 4  | Blighted Fen            | blighted-fen            |
| 5  | Blooming Hollow         | blooming-hollow         |
| 6  | Shimmering Mire         | shimmering-mire         |
| 7  | The Veins               | the-veins               |
| 8  | Echoes of the Source    | echoes-of-the-source    |
| 9  | The Cradle              | the-cradle              |
| 10 | Canopy Crown            | canopy-crown            |
| 11 | Stormveil Layers        | stormveil-layers        |
| 12 | The Floating Bloom      | the-floating-bloom      |

Each location folder has `stage-1.jpg`, `stage-2.jpg`, `stage-3.jpg`.

**Recommended format:** `.jpg` (smaller files for full-screen backgrounds).

## Sprites (AI-generated + horizontal strips)

### Hero & Mutations (Base + Fire)
- Each `base-N.jpg` (and `fire-N.jpg`) is **one combined horizontal strip** containing exactly 4 frames of the character.
  - base-1, base-2, etc. = different progression/mutation levels of the base frog.
  - Fire versions = same layout but with fire effects.
- Code loads them as spritesheets and slices automatically (current assumption: 1792px wide → 448px per frame).
- Animation contract:
  - `hero-idle` (frames 0-1, looping)
  - `hero-attack` (frames 2-3, once)

**Best export format:**
- Keep all 4 frames together in one horizontal strip per file (exactly what you're doing).
- **PNG with transparent background** is strongly preferred.
- Keep the existing folder structure and naming (base-1, fire-1, etc.).

### Mobs
- Each mob file (mosquito.jpg, Wasp-Queen.jpg, etc.) is **one combined horizontal strip** with exactly 6 frames.
- Your layout: frames 0-1 idle, 2-3 hurt, 4-5 death.
- Loaded as spritesheets.

**Best export:**
- 6 frames horizontal in one file per mob.
- PNG + transparency is ideal.

### General Advice for Your Workflow
- Do **not** split the strips into individual frame files — the engine handles that.
- Focus effort on:
  1. Removing / replacing the background (clean character edges).
  2. Making sure frames are evenly spaced horizontally.
- Tools ranked for your situation (Mac + phone + AI art + horizontal strips):
  1. **Photopea** (photopea.com) — best balance right now.
  2. **Canva** — good if you want simple AI tools.
  3. **Photoleap** — fine for quick AI bg removal but painful file round-trips.
  4. **GIMP** — most powerful but steeper learning curve.

See the "Editing Tools Recommendation" section below for details.

### Backgrounds
- Already good. One JPG per `stage-N` inside each location folder.

## UI / Items / Currency
- Small icons, loaded as plain images.
- Use the same `id` as your data (items, upgrades, currencies, prestige, etc.).
- `ui/items/` for collectibles / shop / rewards.
- `ui/currency/` for gold, prestige shards, etc.

**Recommended format:** `.png` (transparency needed).

## Naming Rules (follow these for easy data-driven loading)
- All lowercase, **kebab-case**.
- Folder / filename base should match the `id` field in the corresponding JSON (`mobs.json`, `allies.json`, future `locations.json`, etc.).
- Example: mob id `"pond-gnat"` → `sprites/mobs/pond-gnat.png`
- Backgrounds: `backgrounds/murky-swamp/stage-2.jpg` (we can later map location + stage in data).

## Current State & Next Steps
- Placeholders (0-byte files) have been created for the expected names. **Replace them with your real artwork**.
- The game currently hardcodes or procedurally generates most visuals:
  - Background: `whispering-glade.jpg` (as `'bg-pond'`)
  - Hero: `hero.png` (special source sheet)
  - Mobs & allies: runtime generated
- After dropping real files, we will:
  1. Update `PreloadScene.ts` to load the new assets.
  2. Update `GameScene.ts` (and possibly managers) to use the new textures + respect the strict animationcomplete contract.
  3. Make loading data-driven (recommended: add `sprite` / `background` keys to the JSONs).

## Style Note
The existing hero art is whimsical painted watercolor style. Try to keep new character art (hero mutations, allies, mobs) in a compatible aesthetic for visual cohesion.

## Git
`.gitkeep` files exist only to keep empty category folders tracked in version control. Delete the `.gitkeep` once you add real files to that folder.

---

Happy painting! When you're ready, drop the files in and let me know — we can wire them into the game.
