import { GameState } from '../game/GameState';

export class UpgradeManager {
  private _gameState: GameState;

  constructor(_scene: Phaser.Scene, gameState: GameState) {
    this._gameState = gameState;
  }

  canBuy(_id: string): boolean {
    return this._gameState.data.gold >= 10;
  }

  buy(id: string) {
    if (!this.canBuy(id)) return;
    // NOTE: For the starter buttons the caller (GameScene) already deducts the visible cost.
    // Real version: manager should own prices from JSON and deduct here.
    this._gameState.data.upgrades[id] = (this._gameState.data.upgrades[id] || 0) + 1;
    this.applyEffect(id);
    this._gameState.touchSave();
    console.log('[UpgradeManager] bought', id);
  }

  private applyEffect(_id: string) {
    // keep parameter to satisfy strict unused rules in stubs
  }

  getClickMultiplier(): number {
    return 1 + (this._gameState.data.upgrades['clickPower'] || 0) * 0.2;
  }
}