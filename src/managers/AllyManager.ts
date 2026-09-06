import { GameState } from '../game/GameState';
import { FloatingTextManager } from './FloatingTextManager';

export interface AllyDef {
  id: string;
  name: string;
  baseCost: number;
  baseAttack: number;
  attackSpeed: number;
  target: string;
  desc: string;
  unlockLifetimeGold?: number;
  bossBonus?: number;
  vfx?: string;
  spriteKey?: string;
}

export type AllyHitCallback = (
  allyId: string,
  damage: number,
  isCrit: boolean
) => void;

/**
 * AllyManager — recruitable allies with attack cadences.
 * Frog hero visuals stay in GameScene; this drives data-driven hit ticks
 * (including the starter frog count) and recruit purchases.
 */
export class AllyManager {
  private gameState: GameState;
  private floatingManager: FloatingTextManager;
  private defs: AllyDef[] = [];
  private timers: Record<string, number> = {};
  private onHit: AllyHitCallback | null = null;

  constructor(
    _scene: Phaser.Scene,
    gameState: GameState,
    _mobManager: unknown,
    floatingManager: FloatingTextManager
  ) {
    this.gameState = gameState;
    this.floatingManager = floatingManager;
    void this.floatingManager;
  }

  loadDefs(defs: AllyDef[]) {
    this.defs = defs || [];
    for (const d of this.defs) {
      if (this.timers[d.id] === undefined) this.timers[d.id] = 0;
    }
  }

  getDefs(): AllyDef[] {
    return this.defs;
  }

  getDef(id: string): AllyDef | undefined {
    return this.defs.find(d => d.id === id);
  }

  setHitCallback(cb: AllyHitCallback) {
    this.onHit = cb;
  }

  getCount(id: string): number {
    return this.gameState.data.allies[id] || 0;
  }

  getCost(id: string): number {
    const def = this.defs.find(d => d.id === id);
    if (!def) return 999999;
    if (def.baseCost <= 0) return 0;
    const owned = this.getCount(id);
    return Math.floor(def.baseCost * Math.pow(1.45, owned));
  }

  canBuy(id: string): boolean {
    const def = this.defs.find(d => d.id === id);
    if (!def || def.baseCost <= 0) return false;
    const unlock = def.unlockLifetimeGold || 0;
    if (this.gameState.data.lifetimeGold < unlock) return false;
    return this.gameState.data.gold >= this.getCost(id);
  }

  buy(id: string): boolean {
    if (!this.canBuy(id)) return false;
    const cost = this.getCost(id);
    this.gameState.data.gold -= cost;
    this.gameState.data.allies[id] = this.getCount(id) + 1;
    this.gameState.touchSave();
    return true;
  }

  addAlly(id: string) {
    this.gameState.data.allies[id] = this.getCount(id) + 1;
  }

  resetAllies() {
    this.gameState.data.allies = { frog: 1 };
    this.timers = {};
  }

  /**
   * Advance ally attack timers. Call from GameScene.update.
   * damageMult / critChance supplied by UpgradeManager + prestige.
   */
  updateAttacks(
    deltaSeconds: number,
    damageMult: number,
    critChance: number,
    critMult: number,
    currentIsBoss: boolean
  ) {
    if (!this.onHit) return;
    for (const def of this.defs) {
      // Starter frog damage/visual stays on GameScene tongue attack to preserve identity.
      if (def.id === 'frog') continue;
      const count = this.getCount(def.id);
      if (count <= 0) continue;
      const cadence = Math.max(0.35, def.attackSpeed);
      this.timers[def.id] = (this.timers[def.id] || 0) + deltaSeconds;
      while (this.timers[def.id] >= cadence) {
        this.timers[def.id] -= cadence;
        let dmg = def.baseAttack * count * damageMult;
        if (currentIsBoss && def.bossBonus) {
          dmg *= 1 + def.bossBonus;
        }
        const isCrit = Math.random() < critChance;
        if (isCrit) dmg *= critMult;
        dmg = Math.max(1, Math.floor(dmg));
        this.onHit(def.id, dmg, isCrit);
      }
    }
  }
}
