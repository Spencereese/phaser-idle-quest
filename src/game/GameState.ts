/**
 * GameState — single source of truth for persistent idle data.
 * Save key stays phaser-idle-quest-save. New fields migrate safely.
 */
export const SAVE_VERSION = 1;

export interface GameStateData {
  version: number;
  gold: number;
  lifetimeGold: number;
  upgrades: Record<string, number>;
  allies: Record<string, number>;
  prestige: {
    shards: number;
    multiplier: number;
    meta: Record<string, number>;
  };
  lastSaveTime: number;
  /** Lifetime gold earned while offline (informational; migrate-safe). */
  totalOfflineGold: number;
}

export class GameState {
  public data: GameStateData;

  constructor() {
    this.data = this.getDefaultState();
  }

  private getDefaultState(): GameStateData {
    return {
      version: SAVE_VERSION,
      gold: 0,
      lifetimeGold: 0,
      upgrades: {},
      allies: { frog: 1 },
      prestige: {
        shards: 0,
        multiplier: 1,
        meta: {},
      },
      lastSaveTime: Date.now(),
      totalOfflineGold: 0,
    };
  }

  touchSave() {
    this.data.lastSaveTime = Date.now();
  }

  /**
   * Prestige reset: keep shards/multiplier/meta, wipe run progress.
   */
  resetForPrestige(newShards: number, newMultiplier: number) {
    this.data.gold = 0;
    this.data.lifetimeGold = 0;
    this.data.upgrades = {};
    this.data.allies = { frog: 1 };
    this.data.prestige.shards += newShards;
    this.data.prestige.multiplier = newMultiplier;
    this.touchSave();
  }

  save() {
    try {
      this.data.version = SAVE_VERSION;
      localStorage.setItem('phaser-idle-quest-save', JSON.stringify(this.data));
    } catch (e) {
      console.warn('Save failed', e);
    }
  }

  /**
   * Upgrade older saves in place. Never wipes gold/allies/prestige.
   */
  private migrateSave(fromVersion: number) {
    let v = fromVersion;
    if (v < 1) {
      // Pre-version saves: add version + totalOfflineGold defaults already merged.
      v = 1;
    }
    this.data.version = Math.max(v, SAVE_VERSION);
    if (typeof this.data.totalOfflineGold !== 'number' || Number.isNaN(this.data.totalOfflineGold)) {
      this.data.totalOfflineGold = 0;
    }
  }

  load(): boolean {
    try {
      const raw = localStorage.getItem('phaser-idle-quest-save');
      if (!raw) return false;
      const parsed = JSON.parse(raw) as Partial<GameStateData> & { version?: number };
      if (typeof parsed.gold !== 'number') return false;
      const base = this.getDefaultState();
      const fromVersion =
        typeof parsed.version === 'number' && Number.isFinite(parsed.version) ? parsed.version : 0;
      this.data = {
        ...base,
        ...parsed,
        version: fromVersion,
        upgrades: { ...base.upgrades, ...(parsed.upgrades || {}) },
        allies: { ...base.allies, ...(parsed.allies || {}) },
        prestige: {
          ...base.prestige,
          ...(parsed.prestige || {}),
          meta: {
            ...base.prestige.meta,
            ...((parsed.prestige && parsed.prestige.meta) || {}),
          },
        },
        totalOfflineGold:
          typeof parsed.totalOfflineGold === 'number' ? parsed.totalOfflineGold : 0,
      };
      if (!this.data.allies.frog) this.data.allies.frog = 1;
      this.migrateSave(fromVersion);
      return true;
    } catch (e) {
      console.warn('Load failed or corrupted save', e);
    }
    return false;
  }

  /**
   * Offline fast-forward: apply gold/sec for capped seconds.
   * Returns gold earned (caller shows modal).
   */
  fastForward(seconds: number, goldPerSec: number, offlineMult = 1): number {
    const earned = Math.max(0, seconds) * Math.max(0, goldPerSec) * Math.max(0, offlineMult);
    this.data.gold += earned;
    this.data.lifetimeGold += earned;
    this.data.totalOfflineGold = (this.data.totalOfflineGold || 0) + earned;
    return earned;
  }
}
