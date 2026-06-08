import { GameState } from '../game/GameState';
import { MobManager } from './MobManager';
import { FloatingTextManager } from './FloatingTextManager';

/**
 * AllyManager
 *
 * VISUAL RESPONSIBILITIES DEPRECATED for the strict spritesheet animation contract.
 *
 * The single "hero" (player character) and the current "mob" are now created and animated
 * entirely inside GameScene using:
 *   - this.load.spritesheet
 *   - this.anims.create + this.anims.generateFrameNumbers
 *   - sprite.play(...)
 *   - sprite.on('animationcomplete', ...) for returning to idle after attack/hurt/death
 *   - this.time.addEvent({ delay: 3000, ... }) for the hero auto-attack
 *
 * No tweens are used as the main animation system for the hero or mob.
 * No old JPGs (zephyrribbit, trobble, crow, etc.) are used for hero or mob.
 *
 * This class is kept instantiated (GameScene still creates it) so that any future
 * "recruitable allies / extra party members" system can be re-introduced here without
 * touching GameState or the rest of the managers. For now the methods below are no-ops
 * or minimal data hooks.
 *
 * When you want multiple animated attackers again:
 *   - Load additional spritesheets in PreloadScene
 *   - Add entries in allies.json
 *   - Re-implement addAlly() to spawn extra sprites that also respect the same
 *     animationcomplete + play(idle) rules.
 */
export class AllyManager {
  private gameState: GameState;
  private _scene: Phaser.Scene; // kept for future use
  private _mobManager: MobManager; // kept for future use
  private _floatingManager: FloatingTextManager; // kept for future use

  constructor(scene: Phaser.Scene, gameState: GameState, mobManager: MobManager, floatingManager: FloatingTextManager) {
    this._scene = scene;
    this.gameState = gameState;
    this._mobManager = mobManager;
    this._floatingManager = floatingManager;

    // Retained only for future expansion (recruitable allies as additional spritesheets).
    // Touch them so strict noUnused* checks are happy.
    void this._scene; void this._mobManager; void this._floatingManager;

    // The hero is created in GameScene (createHero + setupAnimations) using the exact
    // spritesheet + animationcomplete contract the user specified.
    // Nothing is spawned here anymore.
    console.log('[AllyManager] Visuals disabled (hero + current mob now live in GameScene with pure spritesheet anims).');
  }

  // Called from the old update path — now a no-op. Hero auto-attack timer lives in GameScene.
  updateAttacks(_deltaSeconds: number) {
    // Intentionally empty. The 3-second hero attack + damage is handled by the time event
    // + animationcomplete in GameScene so we follow the "no tweens for main character anim" rule.
  }

  addAlly(id: string) {
    this.gameState.data.allies[id] = (this.gameState.data.allies[id] || 0) + 1;
    // Future: when adding recruitable allies as extra spritesheets, spawn them here
    // and give them their own idle/attack anims + animationcomplete handlers.
    console.log('[AllyManager] ally count recorded (visual spawn disabled for current contract):', id);
  }

  resetAllies() {
    this.gameState.data.allies = { frog: 1 }; // keep the data shape for saves
    // Any previously spawned extra ally sprites would be cleaned here in a future implementation.
  }
}