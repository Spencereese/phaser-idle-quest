import { GameState } from '../game/GameState';

export interface MetaNodeDef {
  id: string;
  name: string;
  cost: number;
  effectType: string;
  effectValue: number;
  maxLevel: number;
  desc: string;
}

export interface BalanceConfig {
  prestigeMinLifetimeGold: number;
  lifetimeGoldPerShard: number;
  multPerShard: number;
  offlineCapSeconds: number;
  baseClickGold: number;
  baseHeroDamage: number;
  heroAttackIntervalMs: number;
  mobRespawnDelayMs: number;
  critMultiplier: number;
  critChanceCap: number;
  uiShowAdvancedLifetimeGold: number;
  clickSoftCapCps: number;
  clickSoftCapFactor: number;
  idleGpsMult: number;
  idleCpsThreshold: number;
}

export class PrestigeManager {
  private gameState: GameState;
  private balance: BalanceConfig;
  private metaDefs: MetaNodeDef[] = [];

  constructor(_scene: Phaser.Scene, gameState: GameState) {
    this.gameState = gameState;
    this.balance = {
      prestigeMinLifetimeGold: 50000,
      lifetimeGoldPerShard: 50000,
      multPerShard: 0.08,
      offlineCapSeconds: 28800,
      baseClickGold: 1,
      baseHeroDamage: 4,
      heroAttackIntervalMs: 2200,
      mobRespawnDelayMs: 600,
      critMultiplier: 2,
      critChanceCap: 0.4,
      uiShowAdvancedLifetimeGold: 5,
      clickSoftCapCps: 1.5,
      clickSoftCapFactor: 0.1,
      idleGpsMult: 3.5,
      idleCpsThreshold: 0.25,
    };
  }

  loadConfig(balance: Partial<BalanceConfig>, meta: MetaNodeDef[]) {
    this.balance = { ...this.balance, ...balance };
    this.metaDefs = meta || [];
  }

  getBalance(): BalanceConfig {
    return this.balance;
  }

  getMetaDefs(): MetaNodeDef[] {
    return this.metaDefs;
  }

  canPrestige(): boolean {
    return this.gameState.data.lifetimeGold >= this.balance.prestigeMinLifetimeGold;
  }

  previewShards(): number {
    if (!this.canPrestige()) return 0;
    return Math.max(
      1,
      Math.floor(this.gameState.data.lifetimeGold / this.balance.lifetimeGoldPerShard)
    );
  }

  prestige(): { shards: number; multiplier: number } | null {
    if (!this.canPrestige()) return null;
    const shards = this.previewShards();
    const mult =
      this.gameState.data.prestige.multiplier + shards * this.balance.multPerShard;
    this.gameState.resetForPrestige(shards, mult);
    return { shards, multiplier: mult };
  }

  getCurrentMultiplier(): number {
    return this.gameState.data.prestige.multiplier || 1;
  }

  /** 0..1 progress toward first-prestige lifetime gold gate. */
  getPrestigeProgress(): number {
    const need = Math.max(1, this.balance.prestigeMinLifetimeGold);
    return Math.max(0, Math.min(1, this.gameState.data.lifetimeGold / need));
  }

  getLifetimeTowardGate(): { current: number; need: number; remaining: number } {
    const need = this.balance.prestigeMinLifetimeGold;
    const current = this.gameState.data.lifetimeGold;
    return { current, need, remaining: Math.max(0, need - current) };
  }

  getMetaLevel(id: string): number {
    return this.gameState.data.prestige.meta[id] || 0;
  }

  getMetaCost(id: string): number {
    const def = this.metaDefs.find(d => d.id === id);
    if (!def) return 999;
    const level = this.getMetaLevel(id);
    return def.cost * (level + 1);
  }

  canBuyMeta(id: string): boolean {
    const def = this.metaDefs.find(d => d.id === id);
    if (!def) return false;
    if (this.getMetaLevel(id) >= def.maxLevel) return false;
    return this.gameState.data.prestige.shards >= this.getMetaCost(id);
  }

  buyMeta(id: string): boolean {
    if (!this.canBuyMeta(id)) return false;
    const cost = this.getMetaCost(id);
    this.gameState.data.prestige.shards -= cost;
    this.gameState.data.prestige.meta[id] = this.getMetaLevel(id) + 1;
    this.gameState.touchSave();
    return true;
  }

  getMetaBonus(effectType: string): number {
    let total = 0;
    for (const def of this.metaDefs) {
      if (def.effectType === effectType) {
        total += this.getMetaLevel(def.id) * def.effectValue;
      }
    }
    return total;
  }
}


