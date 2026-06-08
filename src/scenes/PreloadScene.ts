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

    // Background (optional neutral playfield).
    this.load.image('bg-pond', '/assets/whispering-glade.jpg');

    // High-quality painted hero spritesheet source (the whimsical watercolor style).
    // We load it as a plain image, then in GameScene we crop the four frog poses into a clean
    // spritesheet (wider cells so the tongue can extend). This gives real painted art + proper
    // transparency while the animation/3s timer/clicks code stays exactly the same.
    this.load.image('heroSheet', 'assets/hero.png');

    // Mob is still the runtime placeholder for now.
    // Future: this.load.spritesheet('mob', 'assets/mob.png', { frameWidth: 64, frameHeight: 64 });

    // Debug listeners (only bg-pond is file-loaded for the background).
    this.load.on('filecomplete', (key: string) => {
      if (['bg-pond'].includes(key)) {
        console.log('Loaded texture successfully:', key);
      }
    });
    this.load.on('loaderror', (file: any) => {
      console.error('Load error for asset:', file.key, 'src:', file.src);
    });

    console.log('[PreloadScene] loading data + background + high-quality painted hero sheet (mob still runtime)');
  }

  create() {
    console.log('[PreloadScene] done, starting Game');
    this.scene.start('Game');
  }
}