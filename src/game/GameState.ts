/**
 * GameState
 * 
 * The single source of truth for all persistent and run-time data in the idle game.
 * 
 * This is intentionally a plain, serializable object (or small class) so it is:
 * - Easy to save/load to localStorage
 * - Easy to reset on prestige while preserving perma bonuses
 * - Easy for managers to mutate in a controlled way
 * 
 * In a full implementation we would also handle version migration here.
 * 
 * For the Phaser version we keep numbers as native for the starter (easy to read).
 * Big-number upgrade path (break_eternity) is noted in comments.
 */
export interface GameStateData {
  gold: number;
  lifetimeGold: number;
  upgrades: Record<string, number>;   // id -> level
  allies: Record<string, number>;     // id -> count (the animated attacking "workers")
  prestige: {
    shards: number;
    multiplier: number;               // global bonus from prestige
  };
  lastSaveTime: number;
}

export class GameState {
  public data: GameStateData;

  constructor() {
    this.data = this.getDefaultState();
  }

  private getDefaultState(): GameStateData {
    return {
      gold: 0,
      lifetimeGold: 0,
      upgrades: {},
      allies: { frog: 1 },            // Start with the basic frog ally
      prestige: {
        shards: 0,
        multiplier: 1,
      },
      lastSaveTime: Date.now(),
    };
  }

  /** Call this after any important change so we can do offline math later. */
  touchSave() {
    this.data.lastSaveTime = Date.now();
  }

  /**
   * Prestige reset: keep the prestige multiplier/shards, wipe the current run.
   * This is the core "feel good" loop of the game.
   */
  resetForPrestige(newShards: number, newMultiplier: number) {
    this.data.gold = 0;
    this.data.lifetimeGold = 0; // usually we keep a separate "all-time" for future calc, but for starter this is fine
    this.data.upgrades = {};
    this.data.allies = { frog: 1 }; // always keep the starting frog

    this.data.prestige.shards += newShards;
    this.data.prestige.multiplier = newMultiplier;

    this.touchSave();
  }

  /**
   * Simple localStorage save/load.
   * In a real game you would also support export/import (JSON download/paste) like the old project.
   */
  save() {
    try {
      localStorage.setItem('phaser-idle-quest-save', JSON.stringify(this.data));
    } catch (e) {
      console.warn('Save failed', e);
    }
  }

  load(): boolean {
    try {
      const raw = localStorage.getItem('phaser-idle-quest-save');
      if (!raw) return false;

      const parsed = JSON.parse(raw) as GameStateData;
      // Very basic migration / validation for the starter
      if (typeof parsed.gold === 'number') {
        this.data = { ...this.getDefaultState(), ...parsed };
        return true;
      }
    } catch (e) {
      console.warn('Load failed or corrupted save', e);
    }
    return false;
  }

  /**
   * Fast-forward the state by X seconds (used for offline progress).
   * For a full implementation the AllyManager / prestige would use this.
   */
  fastForward(seconds: number) {
    // Placeholder: in the real version we would ask the managers "how much would you produce in this delta?"
    // and add gold / advance mob timers, etc.
    const productionGuess = seconds * 0.5 * (this.data.prestige.multiplier || 1);
    this.data.gold += productionGuess;
    this.data.lifetimeGold += productionGuess;
  }
}