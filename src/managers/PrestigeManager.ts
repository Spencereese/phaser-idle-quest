import { GameState } from '../game/GameState';

export class PrestigeManager {
  private gameState: GameState;

  constructor(_scene: Phaser.Scene, gameState: GameState) {
    this.gameState = gameState;
  }

  canPrestige(): boolean {
    return this.gameState.data.lifetimeGold >= 100;
  }

  prestige() {
    if (!this.canPrestige()) return;
    const shards = Math.floor(this.gameState.data.lifetimeGold / 100);
    const mult = this.gameState.data.prestige.multiplier + shards * 0.05;
    this.gameState.resetForPrestige(shards, mult);
    console.log('[PrestigeManager] Prestige performed');
  }

  getCurrentMultiplier(): number {
    return this.gameState.data.prestige.multiplier || 1;
  }
}