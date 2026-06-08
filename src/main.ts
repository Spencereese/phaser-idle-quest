import Phaser from 'phaser';

// Import the clean scene structure (Boot -> Preload -> Game) as specified in the plan.
// This gives a proper Phaser 3 lifecycle for an expandable idle/incremental game.
import { BootScene } from './scenes/BootScene';
import { PreloadScene } from './scenes/PreloadScene';
import { GameScene } from './scenes/GameScene';

/**
 * Phaser Game configuration.
 * - AUTO: WebGL if available, fallback Canvas (good for broad compatibility in idle tab games).
 * - Parent targets the container in index.html.
 * - Scale FIT + CENTER for responsive play (important for different window sizes when leaving tab open).
 * - No physics by default (we'll use manual timers/tweens for ally attacks and mob lifetime; keeps it lightweight for idle).
 *
 * All scenes are listed so Phaser knows the order and can transition between them.
 * See individual scene files for heavy comments on their responsibilities.
 */
const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  width: 800,
  height: 600,
  parent: 'game-container',
  backgroundColor: '#1a1a2e',
  scene: [BootScene, PreloadScene, GameScene],
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  // Future: add physics: { default: 'arcade' } when we want sprite bodies for more advanced mob movement.
};

new Phaser.Game(config);