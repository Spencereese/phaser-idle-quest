import Phaser from 'phaser';

/**
 * PreloadScene
 * Loading bar + data JSONs + Stage 1 Murky Swamp art + keyed fire PNGs + UI icons.
 */
export class PreloadScene extends Phaser.Scene {
  private progressBar!: Phaser.GameObjects.Graphics;
  private progressText!: Phaser.GameObjects.Text;

  constructor() {
    super({ key: 'Preload' });
  }

  preload() {
    const { width, height } = this.cameras.main;

    this.progressBar = this.add.graphics();
    this.progressText = this.add.text(width / 2, height / 2 - 20, 'Loading...', {
      fontSize: '18px',
      color: '#ffffff'
    }).setOrigin(0.5);

    this.load.on('progress', (value: number) => {
      this.progressBar.clear();
      this.progressBar.fillStyle(0x00ff00, 1);
      this.progressBar.fillRect(width / 2 - 150, height / 2, 300 * value, 20);
      this.progressText.setText('Loading... ' + Math.floor(value * 100) + '%');
    });

    this.load.on('complete', () => {
      this.progressBar.destroy();
      this.progressText.destroy();
    });

    this.load.json('upgrades', 'data/upgrades.json');
    this.load.json('allies', 'data/allies.json');
    this.load.json('mobs', 'data/mobs.json');
    this.load.json('prestige', 'data/prestige.json');
    this.load.json('balance', 'data/balance.json');

    this.load.image('bg-murky-swamp-1', '/assets/backgrounds/murky-swamp/stage-1.jpg');

    // Base hero progression (R14): base-1..2 = 2160x1000 (540x1000); base-3..6 = 2160x1008 (540x1008);
    // base-7..10 = 2600x816 (650x816). Filenames for 7..10 keep export suffixes.
    const baseSheets: { n: number; file: string; fw: number; fh: number }[] = [
      { n: 1, file: 'base-1.png', fw: 540, fh: 1000 },
      { n: 2, file: 'base-2.png', fw: 540, fh: 1000 },
      { n: 3, file: 'base-3.png', fw: 540, fh: 1008 },
      { n: 4, file: 'base-4.png', fw: 540, fh: 1008 },
      { n: 5, file: 'base-5.png', fw: 540, fh: 1008 },
      { n: 6, file: 'base-6.png', fw: 540, fh: 1008 },
      { n: 7, file: 'base-7-2600px.png', fw: 650, fh: 816 },
      { n: 8, file: 'base-8-2600px.png', fw: 650, fh: 816 },
      { n: 9, file: 'base-9-2600px.png', fw: 650, fh: 816 },
      { n: 10, file: 'base-10-2600.png', fw: 650, fh: 816 },
    ];
    for (const b of baseSheets) {
      this.load.spritesheet(`hero-base-${b.n}`, `/assets/sprites/hero/Base/${b.file}`, {
        frameWidth: b.fw,
        frameHeight: b.fh
      });
    }

    // Fire mutations (R13 keyed PNG): fire-1..6 are 1792x1008 (448x1008); fire-7..10 are 2448x816 (612x816).
    // JPG sources archived under fire-mutations/Archive after alpha/keying pass.
    const fireA = [1, 2, 3, 4, 5, 6];
    for (const n of fireA) {
      this.load.spritesheet(`hero-fire-${n}`, `/assets/sprites/hero/fire-mutations/fire-${n}.png`, {
        frameWidth: 448,
        frameHeight: 1008
      });
    }
    for (const n of [7, 8, 9, 10]) {
      this.load.spritesheet(`hero-fire-${n}`, `/assets/sprites/hero/fire-mutations/fire-${n}.png`, {
        frameWidth: 612,
        frameHeight: 816
      });
    }

    // Fixed: use mosquito.png (mosquito-fixed.png was missing)
    this.load.image('mosquito-strip', '/assets/sprites/mobs/mosquito.png');
    this.load.image('wasp-queen-strip', '/assets/sprites/mobs/Boss/Wasp-Queen.png');

    // Dedicated mob strips (1792x1008, same cut contract as Wasp-Queen)
    this.load.image('ant-strip', '/assets/sprites/mobs/ant-1792.png');
    this.load.image('firefly-strip', '/assets/sprites/mobs/firefly-1792.png');
    this.load.image('dragonfly-strip', '/assets/sprites/mobs/dragonfly-1792.png');
    this.load.image('stag-beetle-strip', '/assets/sprites/mobs/stag-beetle-1792.png');
    this.load.image('horsefly-strip', '/assets/sprites/mobs/horsefly-1792.png');
    this.load.image('water-beetle-strip', '/assets/sprites/mobs/water-beetle-1792.png');
    // 2160-wide strips (custom frame ranges in GameScene)
    this.load.image('leech-strip', '/assets/sprites/mobs/leech-2160.png');
    this.load.image('nymph-strip', '/assets/sprites/mobs/dragonfly-nymph-2160.png');

    // Recruit allies: 4-frame horizontal strips (idle 0-1, attack 2-3)
    this.load.spritesheet('ally-pond-hopper', '/assets/sprites/allies/Pond-Hopper.png', {
      frameWidth: 448,
      frameHeight: 1008
    });
    this.load.spritesheet('ally-bullfrog', '/assets/sprites/allies/Bullfrog.png', {
      frameWidth: 448,
      frameHeight: 1008
    });
    this.load.spritesheet('ally-poison-frog', '/assets/sprites/allies/Poison-Frog-2200px.png', {
      frameWidth: 550,
      frameHeight: 1008
    });

    // Unused UI item / currency art -> shop icons + HUD (R12 VFX polish)
    this.load.image('ui-barbed-tongue', '/assets/ui/items/Barbed%20Tongue.png');
    this.load.image('ui-long-tongue', '/assets/ui/items/Long-tongue.png');
    this.load.image('ui-thick-tongue', '/assets/ui/items/Thick-tongue.png');
    this.load.image('ui-tongue-scarf', '/assets/ui/items/Tongue-scarf.png');
    this.load.image('ui-frog-coin', '/assets/ui/items/frog-coin.png');
    this.load.image('ui-firefly-butt', '/assets/ui/items/firefly-butt.png');
    this.load.image('ui-poison-sack', '/assets/ui/items/Poison-sack.png');
    this.load.image('ui-spider-silk', '/assets/ui/items/Spider-Silk.png');
    this.load.image('ui-crystal', '/assets/ui/items/Crystal.png');
    this.load.image('ui-chitlin', '/assets/ui/items/chitlin.png');
    this.load.image('ui-crystal-currency', '/assets/ui/items/crystal-currency.png');
    this.load.image('ui-currency-a', '/assets/ui/currency/grok-98458e52-b7fd-4652-8802-0a705f73ff7c.png');
    this.load.image('ui-currency-b', '/assets/ui/currency/grok-a9c353a6-89d6-43dd-92bc-3d02080d0f78.png');

    this.load.on('loaderror', (file: any) => {
      console.error('[Preload] Load error for asset:', file.key, 'src:', file.src);
    });
  }

  create() {
    this.scene.start('Game');
  }
}
