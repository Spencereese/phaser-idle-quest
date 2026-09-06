import Phaser from 'phaser';

import { GameState } from '../game/GameState';
import { UpgradeManager } from '../managers/UpgradeManager';
import { AllyManager } from '../managers/AllyManager';
import { PrestigeManager } from '../managers/PrestigeManager';
import { MobManager } from '../managers/MobManager';
import { FloatingTextManager } from '../managers/FloatingTextManager';
import { formatNumber, formatDuration } from '../utils/formatNumber';

const MOB_FRAME_DATA: Record<string, { stripKey: string; height: number; ranges: number[][] }> = {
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

const MOB_VISUAL: Record<string, { anim: string; scale: number; tint?: number }> = {
  gnat: { anim: 'mosquito', scale: 0.28, tint: 0xaaddee },
  firefly: { anim: 'mosquito', scale: 0.32, tint: 0xffee66 },
  mosquito: { anim: 'mosquito', scale: 0.38 },
  dragonfly: { anim: 'mosquito', scale: 0.42, tint: 0x88ffaa },
  stagBeetle: { anim: 'mosquito', scale: 0.48, tint: 0xcc8866 },
  waspQueen: { anim: 'wasp-queen', scale: 0.42 },
};

const ALLY_VISUAL: Record<string, {
  texture: string;
  color: number;
  labelColor: string;
  label: string;
  scale: number;
  cropW: number;
  cropH: number;
  bobMs: number;
}> = {
  pondHopper: {
    texture: 'ally-pond-hopper',
    color: 0x66e0ff,
    labelColor: '#66e0ff',
    label: 'PECK',
    scale: 0.11,
    cropW: 298,
    cropH: 1008,
    bobMs: 380,
  },
  bullfrog: {
    texture: 'ally-bullfrog',
    color: 0xffaa44,
    labelColor: '#ffaa44',
    label: 'SLAM',
    scale: 0.12,
    cropW: 298,
    cropH: 1008,
    bobMs: 900,
  },
  poisonFrog: {
    texture: 'ally-poison-frog',
    color: 0xcc66ff,
    labelColor: '#cc66ff',
    label: 'TOXIN',
    scale: 0.1,
    cropW: 366,
    cropH: 1008,
    bobMs: 620,
  },
};

export class GameScene extends Phaser.Scene {
  private gameState!: GameState;
  private upgradeManager!: UpgradeManager;
  private allyManager!: AllyManager;
  private prestigeManager!: PrestigeManager;
  private mobManager!: MobManager;
  private floatingTextManager!: FloatingTextManager;

  private goldText!: Phaser.GameObjects.Text;
  private gpsText!: Phaser.GameObjects.Text;
  private prestigeHud!: Phaser.GameObjects.Text;
  private hero!: Phaser.GameObjects.Sprite;

  private currentMob: {
    sprite: Phaser.GameObjects.Sprite;
    hp: number;
    maxHp: number;
    goldValue: number;
    type: string;
    isBoss: boolean;
    defId: string;
  } | null = null;

  private panelContainer!: Phaser.GameObjects.Container;
  private panelMaskShape!: Phaser.GameObjects.Graphics;
  private panelScroll = 0;
  private panelContentH = 0;
  private panelViewH = 420;
  private modalOpen = false;
  private gpsAcc = 0;
  private allyRoster: Record<string, Phaser.GameObjects.Image> = {};
  private allyBadges: Record<string, Phaser.GameObjects.Text> = {};

  constructor() {
    super({ key: 'Game' });
  }

  create() {
    const { width, height } = this.cameras.main;

    this.gameState = new GameState();
    const loaded = this.gameState.load();

    this.floatingTextManager = new FloatingTextManager(this);
    this.upgradeManager = new UpgradeManager(this, this.gameState);
    this.mobManager = new MobManager(this, this.gameState);
    this.allyManager = new AllyManager(this, this.gameState, this.mobManager, this.floatingTextManager);
    this.prestigeManager = new PrestigeManager(this, this.gameState);

    const upgrades = (this.cache.json.get('upgrades') || []) as any[];
    const allies = (this.cache.json.get('allies') || []) as any[];
    const mobs = (this.cache.json.get('mobs') || []) as any[];
    const prestigeData = this.cache.json.get('prestige') || {};
    const balance = this.cache.json.get('balance') || {};

    this.upgradeManager.loadDefs(upgrades);
    this.allyManager.loadDefs(allies);
    this.mobManager.loadDefs(mobs);
    this.prestigeManager.loadConfig(balance, (prestigeData as any).meta || []);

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

    const bg = this.add.image(width / 2, height / 2, 'bg-murky-swamp-1');
    bg.setDisplaySize(width, height);
    bg.setAlpha(0.92);
    bg.setDepth(-20);
    this.add.rectangle(width / 2, height / 2, width, height, 0x0a1220, 0.22).setDepth(-15);

    // Touch-friendly click zone (passive gold)
    const clickZone = this.add.zone(width * 0.58, height * 0.52, 360, 340)
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });
    clickZone.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (this.modalOpen) return;
      this.onMainClick(pointer.x, pointer.y);
    });

    this.goldText = this.add.text(width - 16, 28, '0', {
      fontSize: '36px', color: '#ffdd66', fontStyle: 'bold', stroke: '#000000', strokeThickness: 4
    }).setOrigin(1, 0.5).setDepth(100);
    this.add.text(width - 16, 6, 'GOLD', {
      fontSize: '11px', color: '#ccaa55', fontStyle: 'bold'
    }).setOrigin(1, 0).setDepth(100);

    this.gpsText = this.add.text(width - 16, 52, '0/s', {
      fontSize: '12px', color: '#99ddaa'
    }).setOrigin(1, 0).setDepth(100);

    this.prestigeHud = this.add.text(16, 8, '', {
      fontSize: '12px', color: '#ffaaee', stroke: '#000', strokeThickness: 2
    }).setDepth(100);

    this.setupAnimations();
    this.createHero();
    this.spawnMob();
    this.refreshAllyRoster();

    this.allyManager.setHitCallback((allyId, damage, isCrit) => {
      this.spawnAllyAttackVfx(allyId, isCrit);
      this.damageCurrentMob(damage, false, isCrit);
    });

    const bal = this.prestigeManager.getBalance();
    if (this.gameState.data.lifetimeGold >= bal.uiShowAdvancedLifetimeGold) {
      this.createSidePanel(width, height);
      this.createPrestigeButton(width);
    } else {
      this.add.text(width * 0.5, height * 0.92, 'tap the enemy or wait for tongue attacks', {
        fontSize: '13px', color: '#aaccdd'
      }).setOrigin(0.5).setAlpha(0.4).setDepth(50);
      // Reveal panel once player earns a bit
      this.time.addEvent({
        delay: 1000,
        loop: true,
        callback: () => {
          if (!this.panelContainer && this.gameState.data.lifetimeGold >= bal.uiShowAdvancedLifetimeGold) {
            this.createSidePanel(width, height);
            this.createPrestigeButton(width);
          }
        }
      });
    }

    if (loaded) {
      const rawDelta = (Date.now() - this.gameState.data.lastSaveTime) / 1000;
      const cap = bal.offlineCapSeconds;
      const capped = Math.min(Math.max(0, rawDelta), cap);
      if (capped > 5) {
        const gps = this.computeGoldPerSec();
        const offlineMult = this.upgradeManager.getOfflineRateBonus(
          this.prestigeManager.getMetaBonus('offlineRate')
        );
        const earned = this.gameState.fastForward(capped, gps, offlineMult);
        this.showOfflineModal(capped, earned, rawDelta > cap);
      }
    }

    this.updateGoldDisplay();
    this.updatePrestigeHud();

    this.time.addEvent({
      delay: 15000,
      loop: true,
      callback: () => {
        this.gameState.touchSave();
        this.gameState.save();
      }
    });
  }

  update(_time: number, delta: number) {
    if (this.modalOpen) return;
    const dt = delta / 1000;
    const bal = this.prestigeManager.getBalance();
    const dmgMult =
      this.upgradeManager.getAllyDamageMultiplier() * this.prestigeManager.getCurrentMultiplier();
    const crit = this.upgradeManager.getCritChance(bal.critChanceCap);
    this.allyManager.updateAttacks(
      dt,
      dmgMult,
      crit,
      bal.critMultiplier,
      !!(this.currentMob && this.currentMob.isBoss)
    );

    const gps = this.computeGoldPerSec();
    if (gps > 0) {
      this.gpsAcc += gps * dt;
      if (this.gpsAcc >= 1) {
        const add = Math.floor(this.gpsAcc);
        this.gpsAcc -= add;
        this.gameState.data.gold += add;
        this.gameState.data.lifetimeGold += add;
        this.updateGoldDisplay();
      }
    }
  }

  private computeGoldPerSec(): number {
    const metaIdle = this.prestigeManager.getMetaBonus('goldPerSec');
    return (
      this.upgradeManager.getGoldPerSec(metaIdle) * this.prestigeManager.getCurrentMultiplier()
    );
  }

  private onMainClick(x: number, y: number) {
    const bal = this.prestigeManager.getBalance();
    const metaClick = this.prestigeManager.getMetaBonus('clickMult');
    const mult =
      this.upgradeManager.getClickMultiplier(metaClick) *
      this.prestigeManager.getCurrentMultiplier();
    let amount = Math.max(1, Math.floor(bal.baseClickGold * mult));
    const crit = this.upgradeManager.getCritChance(bal.critChanceCap);
    let isCrit = false;
    if (Math.random() < crit) {
      amount = Math.floor(amount * bal.critMultiplier);
      isCrit = true;
    }
    this.gameState.data.gold += amount;
    this.gameState.data.lifetimeGold += amount;
    this.gameState.touchSave();
    this.updateGoldDisplay();
    this.floatingTextManager.spawn(x, y, (isCrit ? 'CRIT +' : '+') + formatNumber(amount), isCrit ? '#ff66ff' : '#ffdd66');

    // Also chip the mob with tonguePower on area click
    const tongue = this.upgradeManager.getTonguePower();
    if (tongue > 0 && this.currentMob) {
      this.damageCurrentMob(tongue, true, false);
    }
  }

  private updateGoldDisplay() {
    this.goldText.setText(formatNumber(this.gameState.data.gold));
    if (this.gpsText) {
      this.gpsText.setText(formatNumber(this.computeGoldPerSec(), 1) + '/s');
    }
  }

  private updatePrestigeHud() {
    const p = this.gameState.data.prestige;
    this.prestigeHud.setText(
      'Shards ' + formatNumber(p.shards) + '  |  x' + p.multiplier.toFixed(2)
    );
  }

  private createPrestigeButton(width: number) {
    const prestigeBtn = this.add.text(width - 90, 78, 'PRESTIGE', {
      fontSize: '14px',
      color: '#ff88cc',
      backgroundColor: '#331133',
      padding: { x: 10, y: 5 }
    }).setOrigin(0.5).setInteractive({ useHandCursor: true }).setDepth(100);

    prestigeBtn.on('pointerdown', () => {
      if (this.modalOpen) return;
      if (!this.prestigeManager.canPrestige()) {
        const need = this.prestigeManager.getBalance().prestigeMinLifetimeGold;
        this.floatingTextManager.spawn(
          width - 90,
          105,
          'Need ' + formatNumber(need) + ' lifetime',
          '#ff6666'
        );
        return;
      }
      this.showPrestigeConfirm();
    });
  }

  private createSidePanel(screenWidth: number, screenHeight: number) {
    const panelX = screenWidth - 108;
    const panelY = 110;
    this.panelViewH = Math.min(420, screenHeight - 130);

    // Background
    const bg = this.add.graphics().setDepth(80);
    bg.fillStyle(0x101828, 0.82);
    bg.fillRoundedRect(panelX - 96, panelY - 8, 192, this.panelViewH + 16, 8);
    bg.lineStyle(2, 0x6688aa, 0.9);
    bg.strokeRoundedRect(panelX - 96, panelY - 8, 192, this.panelViewH + 16, 8);

    this.panelContainer = this.add.container(panelX, panelY).setDepth(90);

    this.panelMaskShape = this.add.graphics().setDepth(89);
    this.panelMaskShape.fillStyle(0xffffff);
    this.panelMaskShape.fillRect(panelX - 96, panelY, 192, this.panelViewH);
    const mask = this.panelMaskShape.createGeometryMask();
    this.panelContainer.setMask(mask);
    this.panelMaskShape.setVisible(false);

    this.rebuildPanelContent();

    // Scroll hit area
    const scrollZone = this.add.zone(panelX, panelY + this.panelViewH / 2, 192, this.panelViewH)
      .setInteractive()
      .setDepth(95);
    this.input.setDraggable(scrollZone as any);

    let lastY = 0;
    scrollZone.on('pointerdown', (p: Phaser.Input.Pointer) => { lastY = p.y; });
    scrollZone.on('pointermove', (p: Phaser.Input.Pointer) => {
      if (!p.isDown) return;
      const dy = p.y - lastY;
      lastY = p.y;
      this.scrollPanel(dy);
    });
    this.input.on('wheel', (_p: any, _gos: any, _dx: number, dy: number) => {
      this.scrollPanel(-dy * 0.35);
    });
  }

  private scrollPanel(dy: number) {
    if (!this.panelContainer) return;
    const maxScroll = Math.max(0, this.panelContentH - this.panelViewH);
    this.panelScroll = Phaser.Math.Clamp(this.panelScroll + dy, -maxScroll, 0);
    this.panelContainer.y = 110 + this.panelScroll;
  }

  private rebuildPanelContent() {
    if (!this.panelContainer) return;
    this.panelContainer.removeAll(true);
    let y = 8;

    const addHeader = (title: string) => {
      const t = this.add.text(0, y, title, { fontSize: '12px', color: '#88ccee', fontStyle: 'bold' }).setOrigin(0.5, 0);
      this.panelContainer.add(t);
      y += 22;
    };

    const addButton = (label: string, sub: string, onClick: () => void) => {
      const container = this.add.container(0, y + 18);
      const g = this.add.graphics();
      g.fillStyle(0x243044, 1);
      g.fillRoundedRect(-88, -18, 176, 36, 6);
      g.lineStyle(1, 0x7799bb, 1);
      g.strokeRoundedRect(-88, -18, 176, 36, 6);
      const l1 = this.add.text(0, -6, label, { fontSize: '11px', color: '#ffffff' }).setOrigin(0.5);
      const l2 = this.add.text(0, 10, sub, { fontSize: '10px', color: '#ffdd88' }).setOrigin(0.5);
      container.add([g, l1, l2]);
      container.setSize(176, 36);
      container.setInteractive(
        new Phaser.Geom.Rectangle(-88, -18, 176, 36),
        Phaser.Geom.Rectangle.Contains
      );
      container.on('pointerdown', () => {
        if (this.modalOpen) return;
        onClick();
        this.rebuildPanelContent();
        this.updateGoldDisplay();
        this.updatePrestigeHud();
      });
      this.panelContainer.add(container);
      y += 42;
    };

    addHeader('UPGRADES');
    for (const def of this.upgradeManager.getDefs()) {
      const lvl = this.upgradeManager.getLevel(def.id);
      const cost = this.upgradeManager.getCost(def.id);
      addButton(
        def.name + ' Lv' + lvl,
        formatNumber(cost) + 'g',
        () => {
          if (this.upgradeManager.buy(def.id)) {
            this.floatingTextManager.spawn(this.cameras.main.width - 108, 200, 'BOUGHT!', '#88ffaa');
          } else {
            this.floatingTextManager.spawn(this.cameras.main.width - 108, 200, 'Need gold', '#ff6666');
          }
        }
      );
    }

    addHeader('ALLIES');
    for (const def of this.allyManager.getDefs()) {
      const count = this.allyManager.getCount(def.id);
      if (def.baseCost <= 0) {
        const t = this.add.text(0, y, def.name + ' x' + count + ' (starter)', {
          fontSize: '11px', color: '#aaddaa'
        }).setOrigin(0.5, 0);
        this.panelContainer.add(t);
        y += 20;
        continue;
      }
      const unlock = def.unlockLifetimeGold || 0;
      if (this.gameState.data.lifetimeGold < unlock) {
        const t = this.add.text(0, y, def.name + ' (lock ' + formatNumber(unlock) + ')', {
          fontSize: '10px', color: '#778899'
        }).setOrigin(0.5, 0);
        this.panelContainer.add(t);
        y += 18;
        continue;
      }
      addButton(
        def.name + ' x' + count,
        formatNumber(this.allyManager.getCost(def.id)) + 'g · ' + def.attackSpeed.toFixed(1) + 's',
        () => {
          if (this.allyManager.buy(def.id)) {
            this.refreshAllyRoster();
            this.floatingTextManager.spawn(this.cameras.main.width - 108, 260, 'RECRUITED!', '#88ffaa');
          } else {
            this.floatingTextManager.spawn(this.cameras.main.width - 108, 260, 'Need gold', '#ff6666');
          }
        }
      );
    }

    addHeader('META (shards)');
    for (const def of this.prestigeManager.getMetaDefs()) {
      const lvl = this.prestigeManager.getMetaLevel(def.id);
      const cost = this.prestigeManager.getMetaCost(def.id);
      addButton(
        def.name + ' Lv' + lvl + '/' + def.maxLevel,
        cost + ' shards',
        () => {
          if (this.prestigeManager.buyMeta(def.id)) {
            this.floatingTextManager.spawn(this.cameras.main.width - 108, 320, 'META!', '#ff88ff');
          } else {
            this.floatingTextManager.spawn(this.cameras.main.width - 108, 320, 'Need shards', '#ff6666');
          }
        }
      );
    }

    this.panelContentH = y + 12;
    this.scrollPanel(0);
  }

  private showOfflineModal(seconds: number, earned: number, capped: boolean) {
    this.modalOpen = true;
    const { width, height } = this.cameras.main;
    const root = this.add.container(width / 2, height / 2).setDepth(200);
    const dim = this.add.rectangle(0, 0, width, height, 0x000000, 0.65).setInteractive();
    const box = this.add.rectangle(0, 0, 360, 180, 0x1a2438, 0.96).setStrokeStyle(2, 0x88aacc);
    const title = this.add.text(0, -60, 'Welcome back', { fontSize: '20px', color: '#ffffff' }).setOrigin(0.5);
    const body = this.add.text(0, -10,
      'You were away ' + formatDuration(seconds) + (capped ? ' (capped)' : '') +
      '\nearned ' + formatNumber(earned) + ' gold',
      { fontSize: '14px', color: '#ccddee', align: 'center' }
    ).setOrigin(0.5);
    const ok = this.add.text(0, 55, 'OK', {
      fontSize: '16px', color: '#88ffaa', backgroundColor: '#224433', padding: { x: 16, y: 6 }
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    root.add([dim, box, title, body, ok]);
    ok.on('pointerdown', () => {
      root.destroy(true);
      this.modalOpen = false;
      this.updateGoldDisplay();
    });
  }

  private showPrestigeConfirm() {
    this.modalOpen = true;
    const { width, height } = this.cameras.main;
    const shards = this.prestigeManager.previewShards();
    const nextMult =
      this.gameState.data.prestige.multiplier +
      shards * this.prestigeManager.getBalance().multPerShard;
    const root = this.add.container(width / 2, height / 2).setDepth(200);
    const dim = this.add.rectangle(0, 0, width, height, 0x000000, 0.65).setInteractive();
    const box = this.add.rectangle(0, 0, 380, 200, 0x2a1530, 0.96).setStrokeStyle(2, 0xff88cc);
    const title = this.add.text(0, -70, 'Prestige?', { fontSize: '22px', color: '#ff88cc' }).setOrigin(0.5);
    const body = this.add.text(0, -15,
      'Reset run for ' + shards + ' shards\nNew bonus multiplier x' + nextMult.toFixed(2),
      { fontSize: '14px', color: '#ffe0f0', align: 'center' }
    ).setOrigin(0.5);
    const yes = this.add.text(-60, 60, 'YES', {
      fontSize: '16px', color: '#88ffaa', backgroundColor: '#224433', padding: { x: 14, y: 6 }
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    const no = this.add.text(60, 60, 'NO', {
      fontSize: '16px', color: '#ffaaaa', backgroundColor: '#442222', padding: { x: 14, y: 6 }
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    root.add([dim, box, title, body, yes, no]);

    no.on('pointerdown', () => {
      root.destroy(true);
      this.modalOpen = false;
    });
    yes.on('pointerdown', () => {
      const result = this.prestigeManager.prestige();
      root.destroy(true);
      this.modalOpen = false;
      if (result) {
        this.allyManager.resetAllies();
        this.refreshAllyRoster();
        this.mobManager.resetKillCount();
        this.floatingTextManager.spawn(width / 2, height * 0.35, 'PRESTIGE +' + result.shards, '#ff88ff');
        this.floatingTextManager.spawn(width / 2, height * 0.42, 'x' + result.multiplier.toFixed(2), '#ffddff');
        if (this.currentMob?.sprite) this.currentMob.sprite.destroy();
        this.currentMob = null;
        this.spawnMob();
        if (this.panelContainer) this.rebuildPanelContent();
        this.updateGoldDisplay();
        this.updatePrestigeHud();
        this.gameState.save();
      }
    });
  }

  private setupAnimations() {
    this.anims.create({
      key: 'hero-idle',
      frames: this.anims.generateFrameNumbers('hero-base-1', { start: 0, end: 1 }),
      frameRate: 3,
      repeat: -1
    });
    this.anims.create({
      key: 'hero-attack',
      frames: this.anims.generateFrameNumbers('hero-base-1', { start: 2, end: 3 }),
      frameRate: 7,
      repeat: 0
    });
    this.anims.create({
      key: 'mosquito-idle',
      frames: this.anims.generateFrameNumbers('mosquito-strip', { start: 0, end: 1 }),
      frameRate: 4, repeat: -1
    });
    this.anims.create({
      key: 'mosquito-hurt',
      frames: this.anims.generateFrameNumbers('mosquito-strip', { start: 2, end: 3 }),
      frameRate: 6, repeat: 0
    });
    this.anims.create({
      key: 'mosquito-death',
      frames: this.anims.generateFrameNumbers('mosquito-strip', { start: 4, end: 5 }),
      frameRate: 5, repeat: 0
    });
    this.anims.create({
      key: 'wasp-queen-idle',
      frames: this.anims.generateFrameNumbers('wasp-queen-strip', { start: 0, end: 1 }),
      frameRate: 3, repeat: -1
    });
    this.anims.create({
      key: 'wasp-queen-hurt',
      frames: this.anims.generateFrameNumbers('wasp-queen-strip', { start: 2, end: 3 }),
      frameRate: 6, repeat: 0
    });
    this.anims.create({
      key: 'wasp-queen-death',
      frames: this.anims.generateFrameNumbers('wasp-queen-strip', { start: 4, end: 5 }),
      frameRate: 4, repeat: 0
    });
  }

  private createHero() {
    const bal = this.prestigeManager.getBalance();
    this.hero = this.add.sprite(155, 530, 'hero-base-1')
      .setScale(0.25)
      .setDepth(10)
      .setOrigin(0.5, 0.7)
      .play('hero-idle');

    this.hero.on('animationcomplete', (anim: Phaser.Animations.Animation) => {
      if (anim.key === 'hero-attack') {
        this.onHeroAttackComplete();
        if (this.hero && this.hero.active) this.hero.play('hero-idle');
      }
    });

    this.time.addEvent({
      delay: bal.heroAttackIntervalMs,
      loop: true,
      callback: () => {
        if (this.modalOpen) return;
        if (this.currentMob && this.currentMob.sprite && this.currentMob.sprite.active) {
          this.hero.play('hero-attack');
          this.spawnTongueLash();
        }
      }
    });
  }

  /** Show owned recruit allies beside the hero (frog stays the main hero sprite). */
  private refreshAllyRoster() {
    for (const id of Object.keys(this.allyRoster)) {
      const spr = this.allyRoster[id];
      if (spr && spr.active) spr.destroy();
      delete this.allyRoster[id];
    }
    for (const id of Object.keys(this.allyBadges)) {
      const b = this.allyBadges[id];
      if (b && b.active) b.destroy();
      delete this.allyBadges[id];
    }
    const order = ['pondHopper', 'bullfrog', 'poisonFrog'];
    let slot = 0;
    for (const id of order) {
      const count = this.allyManager.getCount(id);
      if (count <= 0) continue;
      const vis = ALLY_VISUAL[id];
      if (!vis || !this.textures.exists(vis.texture)) continue;
      const x = 48 + slot * 54;
      const y = 430;
      const img = this.add.image(x, y, vis.texture)
        .setCrop(0, 0, vis.cropW, vis.cropH)
        .setDisplaySize(Math.floor(vis.cropW * vis.scale), Math.floor(vis.cropH * vis.scale))
        .setOrigin(0.5, 1)
        .setDepth(9)
        .setTint(vis.color);
      const badge = this.add.text(x + 16, y - 8, 'x' + count, {
        fontSize: '10px', color: '#ffffff', stroke: '#000', strokeThickness: 2
      }).setOrigin(0.5).setDepth(10);
      this.tweens.add({
        targets: img,
        y: y - 6,
        duration: vis.bobMs,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
      this.allyRoster[id] = img;
      this.allyBadges[id] = badge;
      slot += 1;
    }
  }

  /** Distinct attack VFX per recruit ally. Frog tongue stays in spawnTongueLash. */
  private spawnAllyAttackVfx(allyId: string, isCrit: boolean) {
    if (!this.currentMob || !this.currentMob.sprite || !this.currentMob.sprite.active) return;
    const def = this.allyManager.getDef(allyId);
    const vis = ALLY_VISUAL[allyId];
    const vfx = (def && def.vfx) || 'peck';
    const color = vis ? vis.color : 0xffffff;
    const label = vis ? vis.label : 'HIT';
    const labelColor = vis ? vis.labelColor : '#ffffff';
    const tx = this.currentMob.sprite.x;
    const ty = this.currentMob.sprite.y;
    const from = this.allyRoster[allyId];
    const sx = from ? from.x : 80;
    const sy = from ? from.y - 40 : 400;

    if (from && from.active) {
      this.tweens.add({
        targets: from,
        scaleX: from.scaleX * 1.18,
        scaleY: from.scaleY * 1.18,
        duration: 70,
        yoyo: true,
      });
    }

    const g = this.add.graphics().setDepth(14);
    if (vfx === 'peck') {
      g.lineStyle(3, color, 0.95);
      g.beginPath();
      g.moveTo(sx, sy);
      g.lineTo(tx - 12, ty - 8);
      g.strokePath();
      g.fillStyle(color, 1);
      g.fillCircle(tx - 10, ty - 8, isCrit ? 7 : 4);
      this.tweens.add({
        targets: g, alpha: 0, duration: 110, onComplete: () => g.destroy()
      });
    } else if (vfx === 'slam') {
      g.lineStyle(8, color, 0.9);
      g.beginPath();
      g.moveTo(sx + 10, sy - 10);
      g.lineTo(tx, ty + 6);
      g.strokePath();
      g.lineStyle(4, 0xffeeaa, 0.85);
      g.strokeCircle(tx, ty, 18);
      g.strokeCircle(tx, ty, 32);
      this.cameras.main.shake(70, 0.004);
      this.tweens.add({
        targets: g, alpha: 0, duration: 220, onComplete: () => g.destroy()
      });
    } else if (vfx === 'poison') {
      g.fillStyle(color, 0.55);
      g.fillCircle(tx, ty - 6, isCrit ? 22 : 14);
      g.fillStyle(0x66ff99, 0.7);
      g.fillCircle(tx - 10, ty + 8, 5);
      g.fillCircle(tx + 8, ty + 14, 4);
      g.fillCircle(tx, ty + 20, 3);
      if (this.currentMob.isBoss) {
        g.lineStyle(2, 0xaa66ff, 0.9);
        g.strokeCircle(tx, ty, 40);
      }
      this.tweens.add({
        targets: g, alpha: 0, duration: 280, onComplete: () => g.destroy()
      });
    } else {
      g.destroy();
      return;
    }

    this.floatingTextManager.spawn(
      tx,
      ty - 48,
      label + (isCrit ? '!' : ''),
      labelColor
    );
  }
  private spawnTongueLash() {
    if (!this.currentMob || !this.currentMob.sprite || !this.currentMob.sprite.active) return;
    const mouthX = this.hero.x + 18;
    const mouthY = this.hero.y - 8;
    const targetX = this.currentMob.sprite.x - 20;
    const targetY = this.currentMob.sprite.y - 10;
    const tongue = this.add.graphics();
    tongue.setDepth(11);
    tongue.lineStyle(7, 0xf472b6, 0.95);
    tongue.beginPath();
    tongue.moveTo(mouthX, mouthY);
    tongue.lineTo(targetX, targetY);
    tongue.strokePath();
    tongue.fillStyle(0x1e2937, 1);
    tongue.fillCircle(targetX, targetY, 3.5);
    this.time.delayedCall(160, () => {
      if (tongue && tongue.active) {
        this.tweens.add({
          targets: tongue,
          alpha: 0,
          duration: 80,
          onComplete: () => tongue.destroy()
        });
      }
    });
  }

  private spawnMob(forceBoss = false) {
    const { width, height } = this.cameras.main;
    const def = this.mobManager.pickMob(forceBoss);
    const visual = MOB_VISUAL[def.id] || MOB_VISUAL.mosquito;
    const animBase = visual.anim;
    const stats = this.mobManager.scaleStats(def, this.prestigeManager.getCurrentMultiplier());

    const frameDataKey = animBase;
    const data = MOB_FRAME_DATA[frameDataKey];
    const textureKey = data ? data.stripKey : 'mosquito-strip';

    const sprite = this.add.sprite(width * 0.68, height * 0.56, textureKey)
      .setScale(visual.scale)
      .setDepth(12)
      .setInteractive({ useHandCursor: true })
      .setFrame(0)
      .play(animBase + '-idle');

    if (visual.tint) sprite.setTint(visual.tint);

    sprite.on('pointerdown', () => {
      if (this.modalOpen) return;
      const bal = this.prestigeManager.getBalance();
      const tongue = this.upgradeManager.getTonguePower();
      const base = bal.baseHeroDamage + tongue;
      const metaClick = this.prestigeManager.getMetaBonus('clickMult');
      const mult = this.upgradeManager.getClickMultiplier(metaClick);
      let dmg = Math.max(1, Math.floor(base * mult));
      let isCrit = false;
      const crit = this.upgradeManager.getCritChance(bal.critChanceCap);
      if (Math.random() < crit) {
        dmg = Math.floor(dmg * bal.critMultiplier);
        isCrit = true;
      }
      this.damageCurrentMob(dmg, true, isCrit);
    });

    sprite.on('animationcomplete', (anim: Phaser.Animations.Animation) => {
      if (!this.currentMob || this.currentMob.sprite !== sprite) return;
      if (anim.key === animBase + '-hurt') {
        if (this.currentMob.hp > 0 && sprite.active) sprite.play(animBase + '-idle');
      } else if (anim.key === animBase + '-death') {
        this.onMobDeathComplete();
      }
    });

    this.currentMob = {
      sprite,
      hp: stats.hp,
      maxHp: stats.hp,
      goldValue: stats.gold,
      type: animBase,
      isBoss: !!def.isBoss,
      defId: def.id,
    };
  }

  private onHeroAttackComplete() {
    if (!this.currentMob) return;
    const bal = this.prestigeManager.getBalance();
    const dmgMult = this.upgradeManager.getAllyDamageMultiplier();
    let damage = Math.max(
      1,
      Math.floor(bal.baseHeroDamage * dmgMult * this.prestigeManager.getCurrentMultiplier())
    );
    const crit = this.upgradeManager.getCritChance(bal.critChanceCap);
    let isCrit = false;
    if (Math.random() < crit) {
      damage = Math.floor(damage * bal.critMultiplier);
      isCrit = true;
    }
    this.damageCurrentMob(damage, false, isCrit);
  }

  private damageCurrentMob(amount: number, _fromClick = false, isCrit = false) {
    if (!this.currentMob || !this.currentMob.sprite || !this.currentMob.sprite.active) return;
    this.currentMob.hp -= amount;
    const s = this.currentMob.sprite;
    const type = this.currentMob.type;
    const hurtKey = type + '-hurt';
    const deathKey = type + '-death';

    this.floatingTextManager.spawn(
      s.x,
      s.y - 28,
      (isCrit ? 'CRIT ' : '') + String(amount),
      isCrit ? '#ff66ff' : '#ff5555'
    );

    if (this.currentMob.hp <= 0) {
      if (this.anims.exists(deathKey)) s.play(deathKey);
      else {
        s.destroy();
        this.onMobDeathComplete();
      }
    } else if (this.anims.exists(hurtKey)) {
      s.play(hurtKey);
    }
  }

  private onMobDeathComplete() {
    if (!this.currentMob) return;
    let gold = this.currentMob.goldValue || 5;
    gold = Math.floor(gold * this.upgradeManager.getKillGoldMultiplier() * this.prestigeManager.getCurrentMultiplier());
    this.gameState.data.gold += gold;
    this.gameState.data.lifetimeGold += gold;
    this.updateGoldDisplay();
    this.floatingTextManager.spawn(
      this.currentMob.sprite.x,
      this.currentMob.sprite.y - 50,
      '+' + formatNumber(gold),
      '#ffdd66'
    );

    const s = this.currentMob.sprite;
    if (s && s.active) s.destroy();
    const wasBoss = this.currentMob.isBoss;
    this.currentMob = null;
    this.mobManager.noteKill();

    const bal = this.prestigeManager.getBalance();
    const spawnBonus = this.upgradeManager.getSpawnRateBonus();
    const delay = Math.max(120, Math.floor(bal.mobRespawnDelayMs * (1 - Math.min(0.6, spawnBonus))));

    this.time.delayedCall(delay, () => {
      const forceBoss = wasBoss ? false : false;
      this.spawnMob(forceBoss);
      if (this.panelContainer) this.rebuildPanelContent();
    });
  }
}
