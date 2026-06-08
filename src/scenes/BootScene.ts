import Phaser from 'phaser';

/**
 * BootScene - first scene in the clean structure.
 * Handles resize and any engine init, then goes to Preload.
 */
export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'Boot' });
  }

  init() {
    this.scale.on('resize', this.handleResize, this);
    this.registry.set('gameVersion', '0.1.0-phaser-starter');
    console.log('[BootScene] ready');
  }

  create() {
    this.scene.start('Preload');
  }

  private handleResize(gameSize: Phaser.Structs.Size) {
    console.log('[BootScene] resized', gameSize.width, gameSize.height);
  }
}