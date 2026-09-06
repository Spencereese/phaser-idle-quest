import { GameState } from '../game/GameState';

export interface UpgradeDef {
  id: string;
  name: string;
  baseCost: number;
  costGrowth: number;
  effectType: string;
  effectValue: number;
  desc: string;
}

export class UpgradeManager {
  private gameState: GameState;
  private defs: UpgradeDef[] = [];

  constructor(_scene: Phaser.Scene, gameState: GameState) {
    this.gameState = gameState;
  }

  loadDefs(defs: UpgradeDef[]) {
    this.defs = defs || [];
  }

  getDefs(): UpgradeDef[] {
    return this.defs;
  }

  getLevel(id: string): number {
    return this.gameState.data.upgrades[id] || 0;
  }

  getCost(id: string): number {
    const def = this.defs.find(d => d.id === id);
    if (!def) return 999999;
    const level = this.getLevel(id);
    return Math.floor(def.baseCost * Math.pow(def.costGrowth, level));
  }

  canBuy(id: string): boolean {
    return this.gameState.data.gold >= this.getCost(id);
  }

  buy(id: string): boolean {
    if (!this.canBuy(id)) return false;
    const cost = this.getCost(id);
    this.gameState.data.gold -= cost;
    this.gameState.data.upgrades[id] = this.getLevel(id) + 1;
    this.gameState.touchSave();
    return true;
  }

  private sumEffect(effectType: string): number {
    let total = 0;
    for (const def of this.defs) {
      if (def.effectType === effectType) {
        total += this.getLevel(def.id) * def.effectValue;
      }
    }
    return total;
  }

  getClickMultiplier(metaClickBonus = 0): number {
    return 1 + this.sumEffect('clickMult') + metaClickBonus;
  }

  getGoldPerSec(metaIdleBonus = 0): number {
    return this.sumEffect('goldPerSec') + metaIdleBonus;
  }

  getAllyDamageMultiplier(): number {
    return 1 + this.sumEffect('allyDamageMult');
  }

  getSpawnRateBonus(): number {
    return this.sumEffect('spawnRate');
  }

  getCritChance(cap = 0.4): number {
    return Math.min(cap, this.sumEffect('critChance'));
  }

  getOfflineRateBonus(metaOfflineBonus = 0): number {
    return 1 + this.sumEffect('offlineRate') + metaOfflineBonus;
  }

  getTonguePower(): number {
    return this.sumEffect('tonguePower');
  }

  getKillGoldMultiplier(): number {
    return 1 + this.sumEffect('killGoldMult');
  }
}
