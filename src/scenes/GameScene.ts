import Phaser from 'phaser';

import { GameState } from '../game/GameState';
import { UpgradeManager } from '../managers/UpgradeManager';
import { AllyManager } from '../managers/AllyManager';
import { PrestigeManager } from '../managers/PrestigeManager';
import { MobManager } from '../managers/MobManager';
import { FloatingTextManager } from '../managers/FloatingTextManager';

// Central data for mob frame rects. Add new mobs here when user provides measurements.
// For auto-sizing from proportions: give total W x H for the strip, we can scale the wasp template (which looks good).
// Or provide exact ranges like for mosquito.
// ranges: [[left, right], ...] for each of the 6 frames. height per mob (usually 912 or 1008).
const MOB_FRAME_DATA = {
  mosquito: {
    stripKey: 'mosquito-strip',
    height: 912,
    ranges: [[68,374], [442,726], [783,1060], [1129,1418], [1481,1769], [1842,2104]]
  },
  'wasp-queen': {
    stripKey: 'wasp-queen-strip',
    height: 1008,
    ranges: [[0,327], [327,624], [624,903], [903,1183], [1183,1463], [1463,1792]]
  }
};

/**
 * GameScene - the main scene with the full starter idle loop.
 * Uses the managers for a modular, expandable architecture.
 * Floating numbers on clicks and upgrade buys (the requested polish).
 * Animated allies (the 'workers') that attack mobs.
 */
export class GameScene extends Phaser.Scene {
  private gameState!: GameState;
  private upgradeManager!: UpgradeManager;
  private allyManager!: AllyManager;
  private prestigeManager!: PrestigeManager;
  private mobManager!: MobManager;
  private floatingTextManager!: FloatingTextManager;

  private goldText!: Phaser.GameObjects.Text;

  // === Core of the strict spritesheet animation contract ===
  // Single player character (hero) + single active enemy (the "current mob").
  // All character animation is driven exclusively by this.anims.create + generateFrameNumbers
  // and sprite.on('animationcomplete') handlers. No tweens for hero attack or mob reactions.
  private hero!: Phaser.GameObjects.Sprite;

  // The one mob the hero auto-attacks and that the player can click.
  // When it dies (after its death anim completes) we respawn a fresh one.
  private currentMob: {
    sprite: Phaser.GameObjects.Sprite;
    hp: number;
    maxHp: number;
    goldValue: number;
    type?: string;
  } | null = null;

  // Simple counter so Wasp Queen (boss) shows up periodically in stage 1-3
  private bossSpawnCounter: number = 0;

  constructor() {
    super({ key: 'Game' });
  }

  create() {
    const { width, height } = this.cameras.main;

    this.gameState = new GameState();
    const loaded = this.gameState.load();
    if (loaded) {
      const delta = (Date.now() - this.gameState.data.lastSaveTime) / 1000;
      if (delta > 5) this.gameState.fastForward(delta);
    }

    this.floatingTextManager = new FloatingTextManager(this);
    this.upgradeManager = new UpgradeManager(this, this.gameState);
    // Managers are still instantiated for gold, upgrades, prestige, floating, and future expansion.
    // Their old visual responsibilities (AllyManager frog + multi MobManager bugs + all tweens) have been removed
    // per the strict spritesheet + animationcomplete contract. See cleanup in the manager files.
    this.mobManager = new MobManager(this, this.gameState);
    this.allyManager = new AllyManager(this, this.gameState, this.mobManager, this.floatingTextManager);
    // allyManager is kept (instantiated) for future recruitable allies. Touch to satisfy strict unused check.
    void this.allyManager;
    this.prestigeManager = new PrestigeManager(this, this.gameState);

    // Register frames for all defined mobs (using the module-level MOB_FRAME_DATA)
    Object.keys(MOB_FRAME_DATA).forEach(type => {
      const data = MOB_FRAME_DATA[type];
      if (this.textures.exists(data.stripKey)) {
        const tex = this.textures.get(data.stripKey);
        data.ranges.forEach((range, i) => {
          const x = range[0];
          const w = range[1] - range[0];
          tex.add(i, 0, x, 0, w, data.height);
        });
      }
    });

    // Stage 1 - Murky Swamp background (artist-provided)
    const bg = this.add.image(width / 2, height / 2, 'bg-murky-swamp-1');
    bg.setDisplaySize(width, height);
    bg.setAlpha(0.92);
    bg.setDepth(-20);

    this.add.rectangle(width / 2, height / 2, width, height, 0x0a1220, 0.22).setDepth(-15);

    // Invisible click zone on the right side for passive gold income (separate from clicking the mob itself).
    // Kept for the existing "help the hero" income loop. No label, no box.
    const clickZone = this.add.zone(width * 0.62, height * 0.52, 340, 320)
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });

    clickZone.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      this.onMainClick(pointer.x, pointer.y);
    });

    // Large gold counter top-right (preserved from previous requests).
    this.goldText = this.add.text(width - 30, 32, '0', {
      fontSize: '42px',
      color: '#ffdd66',
      fontStyle: 'bold',
      stroke: '#000000',
      strokeThickness: 4
    }).setOrigin(1, 0.5).setDepth(100);

    this.add.text(width - 30, 8, 'GOLD', {
      fontSize: '12px',
      color: '#ccaa55',
      fontStyle: 'bold',
      letterSpacing: 1
    }).setOrigin(1, 0).setDepth(100);

    // === HERO + MOB SETUP (Stage 1 Murky Swamp art) ===
    // Hero: using artist "Base/base-1" (large painted hero pose for stage 1).
    // We support a couple extra base images for light pose variation on attack.
    // Mob: mosquito (6-frame: 1-2 idle, 3-4 hit, 5-6 death) + Wasp Queen as boss.
    this.setupAnimations();
    this.createHero();
    this.spawnMob(); // starts with mosquito; queen appears as boss periodically

    // === MINIMAL HUD (preserved) ===
    const showAdvancedUI = this.gameState.data.lifetimeGold > 8;

    if (showAdvancedUI) {
      this.createUpgradeButtons(width, height);

      const prestigeBtn = this.add.text(width - 120, 70, 'PRESTIGE', {
        fontSize: '16px',
        color: '#ff88cc',
        backgroundColor: '#331133',
        padding: { x: 10, y: 4 }
      }).setOrigin(0.5).setInteractive({ useHandCursor: true }).setDepth(100);

      prestigeBtn.on('pointerdown', () => {
        if (this.prestigeManager.canPrestige()) {
          this.prestigeManager.prestige();
          this.floatingTextManager.spawn(width - 120, 95, 'PRESTIGE!', '#ff88ff');
          this.updateGoldDisplay();
          // After prestige we still want a mob present
          if (!this.currentMob) this.spawnMob();
        } else {
          this.floatingTextManager.spawn(width - 120, 95, 'Need more lifetime gold', '#ff6666');
        }
      });
    }

    if (!showAdvancedUI) {
      this.add.text(width * 0.5, height * 0.92, 'click the enemy or wait for the hero to attack', {
        fontSize: '13px',
        color: '#aaccdd'
      }).setOrigin(0.5).setAlpha(0.35).setDepth(50);
    }

    this.updateGoldDisplay();

    // Periodic save (unchanged)
    this.time.addEvent({
      delay: 15000,
      loop: true,
      callback: () => {
        this.gameState.touchSave();
        this.gameState.save();
      }
    });

    console.log('[GameScene] Ready - hero (frog) and mob using runtime canvas drawing in the whimsical watercolor style (no file assets for characters).');
  }

  update(_time: number, _delta: number) {
    // The hero auto-attack is driven by a time.addEvent (exact 3s as required).
    // Mob lifetime/flee logic has been removed; a mob only leaves when its death animation completes.
    // We keep a very light update in case other managers need delta in the future.
  }

  private onMainClick(x: number, y: number) {
    // Passive gold from clicking the general area (separate mechanic from clicking the mob sprite for damage).
    const mult = this.upgradeManager.getClickMultiplier();
    const amount = Math.max(1, Math.floor(1 * mult));
    this.gameState.data.gold += amount;
    this.gameState.data.lifetimeGold += amount;
    this.gameState.touchSave();
    this.updateGoldDisplay();
    this.floatingTextManager.spawn(x, y, '+' + amount, '#ffdd66');
  }

  private createUpgradeButtons(screenWidth: number, _screenHeight: number) {
    const startY = 120;
    // The "allyDamage" label is legacy; treat as hero power for now. Easy to relabel or data-drive later.
    const upgrades = [
      { id: 'clickPower', name: 'Stronger Clicks', cost: 10 },
      { id: 'heroDamage', name: 'Hero Power', cost: 25 },
    ];

    upgrades.forEach((upg, i) => {
      const btnY = startY + i * 44;
      const btnX = screenWidth - 100;
      const container = this.add.container(btnX, btnY);

      const bg = this.add.graphics()
        .fillStyle(0x334455)
        .fillRoundedRect(-80, -18, 160, 36, 6)
        .lineStyle(2, 0x88aaff)
        .strokeRoundedRect(-80, -18, 160, 36, 6);

      const label = this.add.text(0, -4, upg.name, { fontSize: '13px', color: '#fff' }).setOrigin(0.5);
      const cost = this.add.text(0, 12, 'Cost: ' + upg.cost, { fontSize: '11px', color: '#ffdd88' }).setOrigin(0.5);

      container.add([bg, label, cost]);
      container.setSize(160, 36);
      container.setInteractive({ useHandCursor: true });

      container.on('pointerdown', () => {
        if (this.gameState.data.gold >= upg.cost) {
          this.gameState.data.gold -= upg.cost;
          this.upgradeManager.buy(upg.id);
          this.updateGoldDisplay();
          this.floatingTextManager.spawn(container.x, container.y - 22, 'BOUGHT!', '#88ffaa');
        } else {
          this.floatingTextManager.spawn(container.x, container.y - 22, 'Need gold', '#ff6666');
        }
      });

      container.on('pointerover', () => container.setScale(1.05));
      container.on('pointerout', () => container.setScale(1.0));
    });
  }

  private updateGoldDisplay() {
    this.goldText.setText(String(Math.floor(this.gameState.data.gold)));
  }

  // ============================================================
  // STRICT SPRITESHEET + ANIMATIONCOMPLETE CONTRACT (the core)
  // ============================================================

  /**
   * Stage 1 animations (Murky Swamp)
   * Hero uses large painted "base" images (no traditional small frames yet).
   * Mobs now use the artist's 6-frame layout: 0-1 idle, 2-3 hurt, 4-5 death.
   */
  private setupAnimations() {
    // === Hero (4-frame sequences from your base-N sheets) ===
    // Using base-1 for now. We can switch texture + re-create anims for mutations later.
    this.anims.create({
      key: 'hero-idle',
      frames: this.anims.generateFrameNumbers('hero-base-1', { start: 0, end: 1 }),
      frameRate: 3,   // slowed by half
      repeat: -1
    });
    this.anims.create({
      key: 'hero-attack',
      frames: this.anims.generateFrameNumbers('hero-base-1', { start: 2, end: 3 }),
      frameRate: 7,   // slowed by half
      repeat: 0
    });

    // Mosquito (regular stage 1 mob) - your 6-frame layout
    this.anims.create({
      key: 'mosquito-idle',
      frames: this.anims.generateFrameNumbers('mosquito-strip', { start: 0, end: 1 }),
      frameRate: 4,   // slowed by half (from 7)
      repeat: -1
    });
    this.anims.create({
      key: 'mosquito-hurt',
      frames: this.anims.generateFrameNumbers('mosquito-strip', { start: 2, end: 3 }),
      frameRate: 6,   // slowed by half
      repeat: 0
    });
    this.anims.create({
      key: 'mosquito-death',
      frames: this.anims.generateFrameNumbers('mosquito-strip', { start: 4, end: 5 }),
      frameRate: 5,   // slowed by half (from 9)
      repeat: 0
    });

    // Wasp Queen (boss)
    this.anims.create({
      key: 'wasp-queen-idle',
      frames: this.anims.generateFrameNumbers('wasp-queen-strip', { start: 0, end: 1 }),
      frameRate: 3,   // slowed by half
      repeat: -1
    });
    this.anims.create({
      key: 'wasp-queen-hurt',
      frames: this.anims.generateFrameNumbers('wasp-queen-strip', { start: 2, end: 3 }),
      frameRate: 6,   // slowed by half (from 11)
      repeat: 0
    });
    this.anims.create({
      key: 'wasp-queen-death',
      frames: this.anims.generateFrameNumbers('wasp-queen-strip', { start: 4, end: 5 }),
      frameRate: 4,   // slowed by half (from 8)
      repeat: 0
    });
  }

  /**
   * Hero using your 4-frame sequences from base-N.jpg files.
   * Each base is loaded as a spritesheet. We use the standard idle (0-1) / attack (2-3) contract.
   */
  private createHero() {
    const x = 155;
    const y = 530;
    // These frames are quite tall (1000px). Scale will need visual tuning.
    const spriteScale = 0.25;

    this.hero = this.add.sprite(x, y, 'hero-base-1')
      .setScale(spriteScale)
      .setDepth(10)
      .setOrigin(0.5, 0.7)
      .play('hero-idle');

    // Animation complete listener for attack → back to idle + damage
    this.hero.on('animationcomplete', (anim: Phaser.Animations.Animation) => {
      if (anim.key === 'hero-attack') {
        this.onHeroAttackComplete();
        if (this.hero && this.hero.active) {
          this.hero.play('hero-idle');
        }
      }
    });

    // 3-second auto attack timer
    this.time.addEvent({
      delay: 3000,
      loop: true,
      callback: () => {
        if (this.currentMob && this.currentMob.sprite && this.currentMob.sprite.active) {
          this.hero.play('hero-attack');
          this.spawnTongueLash();
        }
      }
    });
  }

  /**
   * Quick visual tongue lash that shoots from the frog's mouth toward the current mob.
   * This guarantees the tongue can "reach outside the box" and look satisfying even if
   * the spritesheet crop for the attack frame is still a bit conservative.
   * It is a temporary Graphics object that lives only for the duration of the attack anim.
   */
  private spawnTongueLash() {
    if (!this.currentMob || !this.currentMob.sprite || !this.currentMob.sprite.active) return;

    const mouthX = this.hero.x + 18;   // approximate mouth offset after scale + origin bias
    const mouthY = this.hero.y - 8;

    const targetX = this.currentMob.sprite.x - 20; // land near the left side of the mob
    const targetY = this.currentMob.sprite.y - 10;

    const tongue = this.add.graphics();
    tongue.setDepth(11);

    // Draw the extended tongue (thick pink + a little highlight)
    tongue.lineStyle(7, 0xf472b6, 0.95);
    tongue.beginPath();
    tongue.moveTo(mouthX, mouthY);
    tongue.lineTo(targetX, targetY);
    tongue.strokePath();

    // Small fly or tip detail
    tongue.fillStyle(0x1e2937, 1);
    tongue.fillCircle(targetX, targetY, 3.5);

    // Subtle motion/whisker lines
    tongue.lineStyle(1.5, 0xfb7185, 0.35);
    tongue.beginPath();
    tongue.moveTo(mouthX + 12, mouthY - 6);
    tongue.lineTo(targetX - 8, targetY - 10);
    tongue.strokePath();

    // Retract + cleanup shortly after (attack anim is fast ~0.14s)
    this.time.delayedCall(160, () => {
      if (tongue && tongue.active) {
        // quick shrink tween feel via alpha + scale around the mouth
        this.tweens.add({
          targets: tongue,
          alpha: 0,
          duration: 80,
          onComplete: () => tongue.destroy()
        });
      }
    });
  }

  /**
   * Spawn / respawn the current mob (Stage 1: Mosquito regular / Wasp Queen boss).
   * Uses the artist's 6-frame sheets (0-1 idle, 2-3 hurt, 4-5 death).
   */
  private spawnMob(forceBoss = false) {
    const { width, height } = this.cameras.main;

    const isBoss = forceBoss || (this.bossSpawnCounter > 0 && this.bossSpawnCounter % 3 === 0);
    const mobKey = isBoss ? 'wasp-queen' : 'mosquito';
    const mobName = isBoss ? 'Wasp Queen' : 'Mosquito';

    // Scale tuned for the large painted mob sheets
    const spriteScale = isBoss ? 0.42 : 0.38;
    const x = width * 0.68;
    const y = height * 0.56;

    const data = MOB_FRAME_DATA[mobKey];
    const textureKey = data ? data.stripKey : mobKey;
    const sprite = this.add.sprite(x, y, textureKey)
      .setScale(spriteScale)
      .setDepth(12)
      .setInteractive({ useHandCursor: true })
      .setFrame(0)
      .play(`${mobKey}-idle`);

    // Click to damage
    sprite.on('pointerdown', () => {
      this.damageCurrentMob(4, true);
    });

    // Animation complete handling for the 6-frame contract
    sprite.on('animationcomplete', (anim: Phaser.Animations.Animation) => {
      if (!this.currentMob || this.currentMob.sprite !== sprite) return;

      const hurtKey = `${mobKey}-hurt`;
      const deathKey = `${mobKey}-death`;
      const idleKey = `${mobKey}-idle`;

      if (anim.key === hurtKey) {
        if (this.currentMob.hp > 0 && sprite.active) {
          sprite.play(idleKey);
        }
      } else if (anim.key === deathKey) {
        this.onMobDeathComplete();
      }
    });

    // Base stats (overridden for boss)
    let hp = 22;
    let gold = 7;
    if (isBoss) {
      hp = 48;
      gold = 22;
    }

    this.currentMob = {
      sprite,
      hp,
      maxHp: hp,
      goldValue: gold,
      type: mobKey
    };

    console.log(`[GameScene] Spawned ${mobName} (type=${mobKey})`);
  }

  private onHeroAttackComplete() {
    if (!this.currentMob) return;
    const damage = this.currentMob.type === 'wasp-queen' ? 5 : 4;
    this.damageCurrentMob(damage, false);
  }

  /**
   * Damage the current mob (hero auto-attack or player click).
   * Uses the correct hurt/death animation keys based on mob type (6-frame contract).
   */
  private damageCurrentMob(amount: number, _fromClick = false) {
    if (!this.currentMob || !this.currentMob.sprite || !this.currentMob.sprite.active) return;

    this.currentMob.hp -= amount;

    const s = this.currentMob.sprite;
    const type = this.currentMob.type || 'mosquito';
    const hurtKey = `${type}-hurt`;
    const deathKey = `${type}-death`;

    this.floatingTextManager.spawn(s.x, s.y - 28, String(amount), '#ff5555');

    if (this.currentMob.hp <= 0) {
      if (this.anims.exists(deathKey)) {
        s.play(deathKey);
      } else {
        // fallback for safety
        s.destroy();
        this.onMobDeathComplete();
      }
    } else {
      if (this.anims.exists(hurtKey)) {
        s.play(hurtKey);
      }
    }
  }

  private onMobDeathComplete() {
    if (!this.currentMob) return;

    const gold = this.currentMob.goldValue || 5;
    this.gameState.data.gold += gold;
    this.gameState.data.lifetimeGold += gold;
    this.updateGoldDisplay();

    const s = this.currentMob.sprite;
    if (s && s.active) s.destroy();

    const wasBoss = this.currentMob.type === 'wasp-queen';

    this.currentMob = null;

    // Boss counter for Wasp Queen appearances (stage 1-3 boss feel)
    this.bossSpawnCounter = (this.bossSpawnCounter || 0) + 1;

    // Respawn. Occasionally force a Wasp Queen as the "boss"
    const forceBoss = wasBoss ? false : (this.bossSpawnCounter % 3 === 0);
    this.spawnMob(forceBoss);
  }

  // Legacy procedural generators removed (real artist assets for Stage 1 Murky Swamp are wired in Preload + GameScene).
}