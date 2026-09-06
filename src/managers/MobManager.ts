import { GameState } from '../game/GameState';

export interface MobPhaseDef {
  id: string;
  /** Enter this phase when currentHp/maxHp is at or below this ratio (1 = fight start). */
  hpRatioFrom: number;
  name: string;
  banner: string;
  tint?: number;
  scaleMult?: number;
  damageTakenMult?: number;
}

export interface MobDef {
  id: string;
  name: string;
  hp: number;
  gold: number;
  weight: number;
  minLifetimeGold: number;
  isBoss: boolean;
  spriteKey?: string;
  bossEvery?: number;
  desc: string;
  phases?: MobPhaseDef[];
  killBanner?: string;
  killGoldMult?: number;
}

/**
 * MobManager — data-driven mob selection / scaling / boss phase helpers.
 * Visual spawn still owned by GameScene (spritesheet contract).
 */
export class MobManager {
  private gameState: GameState;
  private defs: MobDef[] = [];
  private killCount = 0;

  constructor(_scene: Phaser.Scene, gameState: GameState) {
    this.gameState = gameState;
  }

  loadDefs(defs: MobDef[]) {
    this.defs = defs || [];
  }

  getDefs(): MobDef[] {
    return this.defs;
  }

  getDef(id: string): MobDef | undefined {
    return this.defs.find(d => d.id === id);
  }

  getKillCount(): number {
    return this.killCount;
  }

  noteKill() {
    this.killCount += 1;
  }

  resetKillCount() {
    this.killCount = 0;
  }

  pickMob(forceBoss = false): MobDef {
    const lg = this.gameState.data.lifetimeGold;
    const bosses = this.defs.filter(d => d.isBoss);
    const bossEvery = bosses[0]?.bossEvery || 4;

    if (forceBoss || (this.killCount > 0 && this.killCount % bossEvery === 0)) {
      if (bosses.length) return bosses[0];
    }

    const pool = this.defs.filter(d => !d.isBoss && lg >= (d.minLifetimeGold || 0));
    const use = pool.length ? pool : this.defs.filter(d => !d.isBoss);
    if (!use.length) {
      return {
        id: 'gnat',
        name: 'Pond Gnat',
        hp: 10,
        gold: 4,
        weight: 1,
        minLifetimeGold: 0,
        isBoss: false,
        desc: 'fallback',
      };
    }

    const total = use.reduce((s, m) => s + Math.max(1, m.weight || 1), 0);
    let roll = Math.random() * total;
    for (const m of use) {
      roll -= Math.max(1, m.weight || 1);
      if (roll <= 0) return m;
    }
    return use[use.length - 1];
  }

  /** Scale HP/gold lightly with prestige multiplier for longer runs. */
  scaleStats(def: MobDef, prestigeMult: number): { hp: number; gold: number } {
    const scale = Math.sqrt(Math.max(1, prestigeMult));
    return {
      hp: Math.max(1, Math.floor(def.hp * scale)),
      gold: Math.max(1, Math.floor(def.gold * scale)),
    };
  }

  /** Sorted phases high→low by hpRatioFrom. Empty if no phases defined. */
  getPhases(def: MobDef): MobPhaseDef[] {
    if (!def.phases || !def.phases.length) return [];
    return [...def.phases].sort((a, b) => b.hpRatioFrom - a.hpRatioFrom);
  }

  /**
   * Deepest phase whose hpRatioFrom threshold the current ratio has reached.
   * Example: ratios [1, 0.66, 0.33] → full HP = 0, ≤0.66 = 1, ≤0.33 = 2.
   */
  resolvePhaseIndex(def: MobDef, hpRatio: number): number {
    const phases = this.getPhases(def);
    if (!phases.length) return 0;
    const r = Math.max(0, Math.min(1, hpRatio));
    let best = 0;
    for (let i = 0; i < phases.length; i++) {
      if (r <= phases[i].hpRatioFrom + 1e-9) best = i;
    }
    return best;
  }

  getPhase(def: MobDef, hpRatio: number): MobPhaseDef | null {
    const phases = this.getPhases(def);
    if (!phases.length) return null;
    return phases[this.resolvePhaseIndex(def, hpRatio)] || phases[0];
  }
}
