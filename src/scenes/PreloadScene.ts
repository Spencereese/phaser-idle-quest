import Phaser from 'phaser';

/**
 * PreloadScene
 * Shows a loading bar while we load assets and the data JSONs (upgrades, allies as animated attackers, mobs, prestige).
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

    // Data (kept for future expansion; not required for the core hero/mob spritesheet contract)
    this.load.json('upgrades', 'data/upgrades.json');
    this.load.json('allies', 'data/allies.json');
    this.load.json('mobs', 'data/mobs.json');
    this.load.json('prestige', 'data/prestige.json');

    // === Stage 1 (Murky Swamp) assets ===
    // Note: paths are relative to public/ folder (e.g. public/assets/...)
    this.load.image('bg-murky-swamp-1', '/assets/backgrounds/murky-swamp/stage-1.jpg');

    // Hero bases: each base-N (and fire versions) is a horizontal 4-frame strip.
    // For your 2160x1000 images with 540-wide cells (to give tongue room in attack frames):
    // Place vertical guides at exactly these positions (use View > New Guide... in Photopea for precision, one at a time):
    // 0, 540, 1080, 1620, 2160
    // Then position the 4 frog poses in the 4 cells:
    // - Idle cells (1st and 2nd): place frog with extra transparent space on the RIGHT within its cell.
    // - Attack cells (3rd and 4th, the ones with tongue): shift the frog BODY LEFT within its 540px cell so the full tongue extends to the RIGHT but stays INSIDE the cell's right boundary (before the next guide).
    // The tongue will "go outside the body box" but not outside the frame cell. Idle cells get the extra space on right (by design).
    // Export the whole strip as PNG with transparency. Code is set to frameWidth 540, frameHeight 1000.
    this.load.spritesheet('hero-base-1', '/assets/sprites/hero/Base/base-1.png', {
      frameWidth: 540,
      frameHeight: 1000
    });
    this.load.spritesheet('hero-base-2', '/assets/sprites/hero/Base/base-2.jpg', {
      frameWidth: 540,
      frameHeight: 1000
    });

    // Fire mutations - same 4-frame layout
    this.load.spritesheet('hero-fire-1', '/assets/sprites/hero/fire-mutations/fire-1.jpg', {
      frameWidth: 540,
      frameHeight: 1000
    });

    // Mobs: each file is one horizontal 6-frame sheet (0-1 idle, 2-3 hurt, 4-5 death)
    // mosquito uses exact custom frame cuts provided by user (non-uniform widths at 327,624,903,1183,1463)
    this.load.image('mosquito-strip', '/assets/sprites/mobs/mosquito-fixed.png');

    this.load.image('wasp-queen-strip', '/assets/sprites/mobs/Boss/Wasp-Queen.png');

    // Debug listeners for new Stage 1 assets + errors
    this.load.on('filecomplete', (key: string) => {
      if (['bg-murky-swamp-1', 'hero-base-1', 'mosquito-strip', 'wasp-queen-strip'].includes(key)) {
        console.log('[Preload] Loaded successfully:', key);
      }
    });
    this.load.on('loaderror', (file: any) => {
      console.error('[Preload] Load error for asset:', file.key, 'src:', file.src);
    });

    console.log('[PreloadScene] Loading Stage 1 assets: murky-swamp bg + hero-base + mosquito + wasp-queen (6-frame mobs)');
  }

  create() {
    console.log('[PreloadScene] done, starting Game');
    this.scene.start('Game');
  }
}
