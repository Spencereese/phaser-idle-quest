import { GameState } from '../game/GameState';

/**
 * MobManager
 *
 * VISUAL RESPONSIBILITIES DEPRECATED for the strict spritesheet animation contract.
 *
 * The single current enemy ("the mob") is created, positioned, made interactive,
 * and fully animated (idle / hurt / death) inside GameScene using:
 *   - spritesheet load + this.anims.create + generateFrameNumbers
 *   - sprite.play('mob-xxx')
 *   - sprite.on('animationcomplete', ...)  ← required for returning to idle after hurt
 *     and for destroy/respawn after death completes.
 *
 * No tweens are used for mob hurt, death, or reactions.
 * No old JPGs or multi-mob lifetime/flee system.
 *
 * This class remains instantiated because GameScene still does `new MobManager(...)`
 * and other future systems (data-driven mob types, waves, items on kill, etc.) can
 * live here later without changing the GameState shape or the hero animation code.
 *
 * For the current contract the methods are intentionally minimal / no-op for visuals.
 */
export class MobManager {
  private _scene: Phaser.Scene;
  private gameState: GameState;

  // The liveMobs array and all the old tween-based multi-mob code has been removed.
  // GameScene owns `currentMob` (singular) and does the spawn / damage / death / respawn.

  constructor(scene: Phaser.Scene, gameState: GameState) {
    this._scene = scene;
    this.gameState = gameState;

    // Retained for future data-driven / multi-mob work. Touch to satisfy noUnused*.
    void this._scene; void this.gameState;
  }

  // Old multi-mob spawn/update/damage paths are gone.
  // The current mob is managed directly in GameScene.spawnMob + damageCurrentMob + onMobDeathComplete.
  // These stubs exist only so existing instantiation and any stray calls don't explode.

  spawnMob(_id?: string) {
    // No-op. GameScene creates the visual mob sprite + wires its animationcomplete handlers.
  }

  update() {
    // No-op. No more lifetime flee or multi-mob management.
  }

  getLiveMobs() {
    return []; // GameScene does not use this anymore for targeting.
  }

  damageMob(_mobData: any, _amount: number) {
    // No-op for the old shape. Real damage goes through GameScene.damageCurrentMob.
  }
}