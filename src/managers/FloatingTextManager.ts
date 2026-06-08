import Phaser from 'phaser';

/**
 * FloatingTextManager
 * 
 * The dedicated system for the "basic visual polish like floating numbers on click upgrade buttons".
 * 
 * Usage:
 *   this.floatingTextManager.spawn(x, y, '+12', '#ffdd88');
 * 
 * It creates a short-lived Phaser Text that tweens upward and fades out, then destroys itself.
 * This is cheap, readable, and exactly what players expect from a juicy clicker/idle game.
 * 
 * Why a manager?
 * - Avoids creating new tweens/texts everywhere (central place to tune feel: speed, distance, color, font).
 * - Easy to upgrade later (object pool, bitmap fonts, particles on big numbers, crit styling).
 * - Works great with the AllyManager (allies can spawn damage floats on the mobs they hit).
 * 
 * Expansion tips (commented as requested):
 * - Add a "crit" style parameter.
 * - Support different rise directions or slight x drift.
 * - Hook into a sound manager for "cha-ching" on gold floats.
 */
export class FloatingTextManager {
  private scene: Phaser.Scene;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  spawn(x: number, y: number, text: string, color: string = '#ffffff') {
    const t = this.scene.add.text(x, y, text, {
      fontSize: '17px',
      color,
      fontStyle: 'bold',
      stroke: '#000000',
      strokeThickness: 3,
    }).setOrigin(0.5).setDepth(30);

    // Float up + fade. Slightly quicker for damage pops so they don't linger over the JPG sprites.
    this.scene.tweens.add({
      targets: t,
      y: y - 42,
      alpha: 0,
      duration: 580,
      ease: 'Cubic.easeOut',
      onComplete: () => {
        t.destroy();
      }
    });
  }
}