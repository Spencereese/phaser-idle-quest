import Phaser from 'phaser';

import { GameState } from '../game/GameState';
import { UpgradeManager } from '../managers/UpgradeManager';
import { AllyManager } from '../managers/AllyManager';
import { PrestigeManager } from '../managers/PrestigeManager';
import { MobManager } from '../managers/MobManager';
import type { MobDef, MobPhaseDef } from '../managers/MobManager';
import { FloatingTextManager } from '../managers/FloatingTextManager';
import { formatNumber, formatDuration } from '../utils/formatNumber';
import { clickIncomeScale } from '../utils/clickSoftCap';

/** Shared 1792x1008 strip cuts (matches Wasp-Queen). */
const MOB_STRIP_1792_RANGES: number[][] = [
  [0, 327], [327, 624], [624, 903], [903, 1183], [1183, 1463], [1463, 1792]
];

const MOB_FRAME_DATA: Record<string, { stripKey: string; height: number; ranges: number[][] }> = {
  mosquito: {
    stripKey: 'mosquito-strip',
    height: 912,
    ranges: [[68,374], [442,726], [783,1060], [1129,1418], [1481,1769], [1842,2104]]
  },
  'wasp-queen': {
    stripKey: 'wasp-queen-strip',
    height: 1008,
    ranges: MOB_STRIP_1792_RANGES
  },
  // Dedicated roster strips (no mosquito tint reuse). gnat uses ant art (no gnat PNG).
  gnat: {
    stripKey: 'ant-strip',
    height: 1008,
    ranges: MOB_STRIP_1792_RANGES
  },
  firefly: {
    stripKey: 'firefly-strip',
    height: 1008,
    ranges: MOB_STRIP_1792_RANGES
  },
  dragonfly: {
    stripKey: 'dragonfly-strip',
    height: 1008,
    ranges: MOB_STRIP_1792_RANGES
  },
  'stag-beetle': {
    stripKey: 'stag-beetle-strip',
    height: 1008,
    ranges: MOB_STRIP_1792_RANGES
  },
  horsefly: {
    stripKey: 'horsefly-strip',
    height: 1008,
    ranges: MOB_STRIP_1792_RANGES
  },
  'water-beetle': {
    stripKey: 'water-beetle-strip',
    height: 1008,
    ranges: MOB_STRIP_1792_RANGES
  },
  leech: {
    stripKey: 'leech-strip',
    height: 1000,
    ranges: [[0, 343], [343, 712], [712, 1057], [1057, 1409], [1409, 1783], [1783, 2160]]
  },
  nymph: {
    stripKey: 'nymph-strip',
    height: 1000,
    ranges: [[0, 304], [304, 678], [678, 1031], [1031, 1427], [1427, 1802], [1802, 2160]]
  }
};

const MOB_VISUAL: Record<string, { anim: string; scale: number; tint?: number }> = {
  gnat: { anim: 'gnat', scale: 0.28 },
  firefly: { anim: 'firefly', scale: 0.32 },
  mosquito: { anim: 'mosquito', scale: 0.38 },
  horsefly: { anim: 'horsefly', scale: 0.4 },
  dragonfly: { anim: 'dragonfly', scale: 0.42 },
  waterBeetle: { anim: 'water-beetle', scale: 0.45 },
  stagBeetle: { anim: 'stag-beetle', scale: 0.48 },
  leech: { anim: 'leech', scale: 0.44 },
  nymph: { anim: 'nymph', scale: 0.46 },
  waspQueen: { anim: 'wasp-queen', scale: 0.42 },
};

const ALLY_VISUAL: Record<string, {
  texture: string;
  idleKey: string;
  attackKey: string;
  color: number;
  labelColor: string;
  label: string;
  scale: number;
  bobMs: number;
}> = {
  pondHopper: {
    texture: 'ally-pond-hopper',
    idleKey: 'ally-pond-hopper-idle',
    attackKey: 'ally-pond-hopper-attack',
    color: 0x66e0ff,
    labelColor: '#66e0ff',
    label: 'PECK',
    scale: 0.11,
    bobMs: 380,
  },
  bullfrog: {
    texture: 'ally-bullfrog',
    idleKey: 'ally-bullfrog-idle',
    attackKey: 'ally-bullfrog-attack',
    color: 0xffaa44,
    labelColor: '#ffaa44',
    label: 'SLAM',
    scale: 0.12,
    bobMs: 900,
  },
  poisonFrog: {
    texture: 'ally-poison-frog',
    idleKey: 'ally-poison-frog-idle',
    attackKey: 'ally-poison-frog-attack',
    color: 0xcc66ff,
    labelColor: '#cc66ff',
    label: 'TOXIN',
    scale: 0.1,
    bobMs: 620,
  },
};

/** Shop / HUD icons from previously unused ui/items art (R12). */
const UPGRADE_ICON: Record<string, string> = {
  clickPower: 'ui-long-tongue',
  goldPerSec: 'ui-frog-coin',
  allyDamage: 'ui-poison-sack',
  spawnRate: 'ui-spider-silk',
  critChance: 'ui-tongue-scarf',
  offlineRate: 'ui-crystal',
  tonguePower: 'ui-barbed-tongue',
  swampLuck: 'ui-firefly-butt',
};

const META_ICON: Record<string, string> = {
  metaClick: 'ui-thick-tongue',
  metaIdle: 'ui-chitlin',
  metaOffline: 'ui-crystal-currency',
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
  private heroSheetKey = 'hero-base-1';


  private currentMob: {
    sprite: Phaser.GameObjects.Sprite;
    hp: number;
    maxHp: number;
    goldValue: number;
    type: string;
    isBoss: boolean;
    defId: string;
    name: string;
    phaseIndex: number;
    phases: MobPhaseDef[];
    baseScale: number;
    baseTint?: number;
    damageTakenMult: number;
    killBanner?: string;
    killGoldMult: number;
  } | null = null;

  private panelContainer!: Phaser.GameObjects.Container;
  private panelMaskShape!: Phaser.GameObjects.Graphics;
  private panelScroll = 0;
  private panelContentH = 0;
  private panelViewH = 420;
  private modalOpen = false;
  private gpsAcc = 0;
  private allyRoster: Record<string, Phaser.GameObjects.Sprite> = {};
  private allyBadges: Record<string, Phaser.GameObjects.Text> = {};
  private prestigeBtn: Phaser.GameObjects.Text | null = null;
  private prestigePulseTween: Phaser.Tweens.Tween | null = null;
  private prestigeReadyAnnounced = false;
  private gateBarBg: Phaser.GameObjects.Graphics | null = null;
  private gateBarFill: Phaser.GameObjects.Graphics | null = null;
  private gateBarLabel: Phaser.GameObjects.Text | null = null;
  private bossHudRoot: Phaser.GameObjects.Container | null = null;
  private bossHpFill: Phaser.GameObjects.Graphics | null = null;
  private bossNameText: Phaser.GameObjects.Text | null = null;
  private bossPhaseText: Phaser.GameObjects.Text | null = null;
  private bossHpLabel: Phaser.GameObjects.Text | null = null;
  private sessionQueenKills = 0;
  private recentClickTimes: number[] = [];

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
    if (this.textures.exists('ui-frog-coin')) {
      this.add.image(width - 150, 28, 'ui-frog-coin')
        .setDisplaySize(34, 34)
        .setDepth(100);
    }

    this.gpsText = this.add.text(width - 16, 52, '0/s', {
      fontSize: '12px', color: '#99ddaa'
    }).setOrigin(1, 0).setDepth(100);

    this.prestigeHud = this.add.text(48, 8, '', {
      fontSize: '12px', color: '#ffaaee', stroke: '#000', strokeThickness: 2
    }).setDepth(100);
    if (this.textures.exists('ui-crystal-currency')) {
      this.add.image(24, 16, 'ui-crystal-currency')
        .setDisplaySize(28, 28)
        .setDepth(100);
    }

    this.setupAnimations();
    this.createHero();
    this.refreshHeroVisual();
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
        this.showOfflineModal(capped, earned, rawDelta > cap, gps, offlineMult, cap);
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

    /** Rolling 1s click count used by softcap + idle GPS bonus. */
  private getRecentCps(): number {
    const now = this.time.now;
    this.recentClickTimes = this.recentClickTimes.filter((t) => now - t <= 1000);
    return this.recentClickTimes.length;
  }

  private computeGoldPerSec(): number {
    const metaIdle = this.prestigeManager.getMetaBonus('goldPerSec');
    let gps =
      this.upgradeManager.getGoldPerSec(metaIdle) * this.prestigeManager.getCurrentMultiplier();
    const bal = this.prestigeManager.getBalance();
    const thr = bal.idleCpsThreshold ?? 0.25;
    const mult = bal.idleGpsMult ?? 1;
    // Idle-only GPS: bonus when recent CPS at/below threshold (Active clickers excluded).
    if (mult > 1 && this.getRecentCps() <= thr) {
      gps *= mult;
    }
    return gps;
  }


    /** Rolling 1s CPS softcap for click gold/damage (heavy clicker polish). */
  private noteClickIncomeScale(): number {
    const bal = this.prestigeManager.getBalance();
    this.recentClickTimes.push(this.time.now);
    return clickIncomeScale(
      this.getRecentCps(),
      bal.clickSoftCapCps ?? 2,
      bal.clickSoftCapFactor ?? 1
    );
  }


  private onMainClick(x: number, y: number) {
    const bal = this.prestigeManager.getBalance();
    const softScale = this.noteClickIncomeScale();
    const metaClick = this.prestigeManager.getMetaBonus('clickMult');
    const mult =
      this.upgradeManager.getClickMultiplier(metaClick) *
      this.prestigeManager.getCurrentMultiplier();
    let amount = Math.max(1, Math.floor(bal.baseClickGold * mult * softScale));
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

    // Also chip the mob with tonguePower on area click (same softcap)\r
    const tongue = this.upgradeManager.getTonguePower();
    if (tongue > 0 && this.currentMob) {
      this.damageCurrentMob(Math.max(1, Math.floor(tongue * softScale)), true, false);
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
    this.prestigeBtn = this.add.text(width - 90, 78, 'PRESTIGE', {
      fontSize: '14px',
      color: '#ff88cc',
      backgroundColor: '#331133',
      padding: { x: 10, y: 5 }
    }).setOrigin(0.5).setInteractive({ useHandCursor: true }).setDepth(100);

    this.prestigeBtn.on('pointerdown', () => {
      if (this.modalOpen) return;
      if (!this.prestigeManager.canPrestige()) {
        const gate = this.prestigeManager.getLifetimeTowardGate();
        this.floatingTextManager.spawn(
          width - 90,
          105,
          'Ascend at ' + formatNumber(gate.need) + ' lifetime (' +
            Math.floor(this.prestigeManager.getPrestigeProgress() * 100) + '%)',
          '#ff6666'
        );
        return;
      }
      this.showPrestigeConfirm();
    });

    this.createPrestigeGateBar(width);
    this.updatePrestigeGateUi();
  }

  private createPrestigeGateBar(width: number) {
    const x = width - 180;
    const y = 100;
    this.gateBarBg = this.add.graphics().setDepth(99);
    this.gateBarBg.fillStyle(0x1a1020, 0.9);
    this.gateBarBg.fillRoundedRect(x, y, 160, 12, 4);
    this.gateBarBg.lineStyle(1, 0x8866aa, 0.9);
    this.gateBarBg.strokeRoundedRect(x, y, 160, 12, 4);

    this.gateBarFill = this.add.graphics().setDepth(100);
    this.gateBarLabel = this.add.text(width - 100, y + 18, '', {
      fontSize: '10px', color: '#ddaacc', stroke: '#000', strokeThickness: 2
    }).setOrigin(0.5, 0).setDepth(100);
  }

  private updatePrestigeGateUi() {
    if (!this.prestigeBtn && !this.gateBarFill) return;
    const ready = this.prestigeManager.canPrestige();
    const progress = this.prestigeManager.getPrestigeProgress();
    const gate = this.prestigeManager.getLifetimeTowardGate();

    if (this.gateBarFill && this.gateBarLabel) {
      const width = this.cameras.main.width;
      const x = width - 180;
      const y = 100;
      const w = Math.floor(156 * progress);
      this.gateBarFill.clear();
      this.gateBarFill.fillStyle(ready ? 0xff66cc : 0x88aaff, 1);
      if (w > 0) this.gateBarFill.fillRoundedRect(x + 2, y + 2, w, 8, 3);
      if (ready) {
        this.gateBarLabel.setText('ASCENSION READY - tap PRESTIGE');
        this.gateBarLabel.setColor('#ff99ee');
      } else {
        this.gateBarLabel.setText(
          'Gate ' + formatNumber(gate.current) + ' / ' + formatNumber(gate.need)
        );
        this.gateBarLabel.setColor('#ddaacc');
      }
    }

    if (this.prestigeBtn) {
      if (ready) {
        this.prestigeBtn.setText('ASCEND!');
        this.prestigeBtn.setColor('#ffffff');
        this.prestigeBtn.setBackgroundColor('#aa2288');
        if (!this.prestigePulseTween) {
          this.prestigePulseTween = this.tweens.add({
            targets: this.prestigeBtn,
            scaleX: 1.12,
            scaleY: 1.12,
            duration: 420,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut',
          });
        }
        if (!this.prestigeReadyAnnounced) {
          this.prestigeReadyAnnounced = true;
          this.showAscensionReadyBanner();
        }
      } else {
        this.prestigeBtn.setText('PRESTIGE');
        this.prestigeBtn.setColor('#ff88cc');
        this.prestigeBtn.setBackgroundColor('#331133');
        this.prestigeBtn.setScale(1);
        if (this.prestigePulseTween) {
          this.prestigePulseTween.stop();
          this.prestigePulseTween = null;
        }
      }
    }
  }

  private showAscensionReadyBanner() {
    const { width, height } = this.cameras.main;
    const banner = this.add.text(width / 2, height * 0.22, 'POND ASCENSION READY', {
      fontSize: '26px',
      color: '#ffddff',
      fontStyle: 'bold',
      stroke: '#660044',
      strokeThickness: 6,
      backgroundColor: '#4a1040',
      padding: { x: 16, y: 10 },
    }).setOrigin(0.5).setDepth(180).setAlpha(0);
    const sub = this.add.text(width / 2, height * 0.22 + 42, 'Win this run - claim Pond Shards', {
      fontSize: '14px', color: '#ffccee', stroke: '#000', strokeThickness: 3
    }).setOrigin(0.5).setDepth(180).setAlpha(0);
    this.tweens.add({
      targets: [banner, sub],
      alpha: 1,
      y: '-=12',
      duration: 350,
      yoyo: true,
      hold: 1400,
      onComplete: () => {
        banner.destroy();
        sub.destroy();
      },
    });
    this.cameras.main.flash(180, 255, 120, 200);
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

    const addButton = (label: string, sub: string, onClick: () => void, iconKey?: string) => {
      const container = this.add.container(0, y + 18);
      const g = this.add.graphics();
      g.fillStyle(0x243044, 1);
      g.fillRoundedRect(-88, -18, 176, 36, 6);
      g.lineStyle(1, 0x7799bb, 1);
      g.strokeRoundedRect(-88, -18, 176, 36, 6);
      const hasIcon = !!(iconKey && this.textures.exists(iconKey));
      const textX = hasIcon ? 10 : 0;
      const l1 = this.add.text(textX, -6, label, { fontSize: '11px', color: '#ffffff' }).setOrigin(0.5);
      const l2 = this.add.text(textX, 10, sub, { fontSize: '10px', color: '#ffdd88' }).setOrigin(0.5);
      const kids: Phaser.GameObjects.GameObject[] = [g, l1, l2];
      if (hasIcon && iconKey) {
        const icon = this.add.image(-68, 0, iconKey).setDisplaySize(26, 26);
        kids.push(icon);
      }
      container.add(kids);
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
            this.refreshHeroVisual();
            this.floatingTextManager.spawn(this.cameras.main.width - 108, 200, 'BOUGHT!', '#88ffaa');
          } else {
            this.floatingTextManager.spawn(this.cameras.main.width - 108, 200, 'Need gold', '#ff6666');
          }
        },
        UPGRADE_ICON[def.id]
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
        formatNumber(this.allyManager.getCost(def.id)) + 'g | ' + def.attackSpeed.toFixed(1) + 's',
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
            this.refreshHeroVisual();
            this.floatingTextManager.spawn(this.cameras.main.width - 108, 320, 'META!', '#ff88ff');
          } else {
            this.floatingTextManager.spawn(this.cameras.main.width - 108, 320, 'Need shards', '#ff6666');
          }
        },
        META_ICON[def.id]
      );
    }

    this.panelContentH = y + 12;
    this.scrollPanel(0);
  }

  private showOfflineModal(
    seconds: number,
    earned: number,
    wasCapped: boolean,
    gps: number,
    offlineMult: number,
    capSeconds: number
  ) {
    this.modalOpen = true;
    const { width, height } = this.cameras.main;
    const root = this.add.container(width / 2, height / 2).setDepth(200);
    const dim = this.add.rectangle(0, 0, width, height, 0x000000, 0.7).setInteractive();
    const box = this.add.rectangle(0, 0, 400, 250, 0x142238, 0.97).setStrokeStyle(3, 0x88ddff);
    const title = this.add.text(0, -98, 'POND DREAMS', {
      fontSize: '24px', color: '#88ddff', fontStyle: 'bold'
    }).setOrigin(0.5);
    const subtitle = this.add.text(0, -70, 'Welcome back, frog', {
      fontSize: '12px', color: '#aaccdd'
    }).setOrigin(0.5);
    const away = this.add.text(0, -42,
      'Away ' + formatDuration(seconds) + (wasCapped ? '  ·  CAP HIT' : ''),
      {
        fontSize: wasCapped ? '13px' : '14px',
        color: wasCapped ? '#ffcc66' : '#ccddee',
        fontStyle: wasCapped ? 'bold' : 'normal'
      }
    ).setOrigin(0.5);
    const goldBig = this.add.text(0, -2, '+' + formatNumber(earned), {
      fontSize: '32px', color: '#ffdd66', fontStyle: 'bold', stroke: '#000', strokeThickness: 4
    }).setOrigin(0.5);
    const goldLabel = this.add.text(0, 28, 'gold while you slept', {
      fontSize: '12px', color: '#ccaa55'
    }).setOrigin(0.5);
    const rateLine =
      formatNumber(gps) + '/s × ' + offlineMult.toFixed(2) + ' offline' +
      (wasCapped ? '\ncap ' + formatDuration(capSeconds) : '');
    const breakdown = this.add.text(0, 52, rateLine, {
      fontSize: '12px', color: '#99bbcc', align: 'center', lineSpacing: 2
    }).setOrigin(0.5);
    const ok = this.add.text(0, 96, 'COLLECT', {
      fontSize: '16px', color: '#102018', backgroundColor: '#88ffaa', padding: { x: 18, y: 8 }
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    root.add([dim, box, title, subtitle, away, goldBig, goldLabel, breakdown, ok]);

    this.tweens.add({
      targets: goldBig,
      scale: 1.08,
      duration: 420,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut'
    });

    ok.on('pointerdown', () => {
      root.destroy(true);
      this.modalOpen = false;
      this.updateGoldDisplay();
      this.floatingTextManager.spawn(width / 2, height * 0.36, '+' + formatNumber(earned) + ' gold', '#ffdd66');
      this.gameState.save();
    });
  }

  private showPrestigeConfirm() {
    this.modalOpen = true;
    const { width, height } = this.cameras.main;
    const shards = this.prestigeManager.previewShards();
    const nextMult =
      this.gameState.data.prestige.multiplier +
      shards * this.prestigeManager.getBalance().multPerShard;
    const gate = this.prestigeManager.getLifetimeTowardGate();
    const root = this.add.container(width / 2, height / 2).setDepth(200);
    const dim = this.add.rectangle(0, 0, width, height, 0x000000, 0.7).setInteractive();
    const box = this.add.rectangle(0, 0, 400, 240, 0x2a1530, 0.97).setStrokeStyle(3, 0xff88cc);
    const title = this.add.text(0, -88, 'ASCEND THE POND', {
      fontSize: '24px', color: '#ff88cc', fontStyle: 'bold'
    }).setOrigin(0.5);
    const badge = this.add.text(0, -58, 'WIN THIS RUN', {
      fontSize: '12px', color: '#221122', backgroundColor: '#88ffcc', padding: { x: 10, y: 3 }
    }).setOrigin(0.5);
    const body = this.add.text(0, -8,
      'Lifetime gold ' + formatNumber(gate.current) +
      '\nClaim ' + shards + ' Pond Shard' + (shards === 1 ? '' : 's') +
      '\nNew bonus multiplier x' + nextMult.toFixed(2) +
      '\n\nResets gold, upgrades, allies (meta kept)',
      { fontSize: '13px', color: '#ffe0f0', align: 'center', lineSpacing: 4 }
    ).setOrigin(0.5);
    const yes = this.add.text(-70, 82, 'ASCEND', {
      fontSize: '16px', color: '#221122', backgroundColor: '#88ffaa', padding: { x: 14, y: 7 }
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    const no = this.add.text(70, 82, 'KEEP RUN', {
      fontSize: '16px', color: '#ffdddd', backgroundColor: '#442222', padding: { x: 14, y: 7 }
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    root.add([dim, box, title, badge, body, yes, no]);

    no.on('pointerdown', () => {
      root.destroy(true);
      this.modalOpen = false;
    });
    yes.on('pointerdown', () => {
      const result = this.prestigeManager.prestige();
      root.destroy(true);
      this.modalOpen = false;
      if (result) {
        this.prestigeReadyAnnounced = false;
        this.sessionQueenKills = 0;
        this.allyManager.resetAllies();
        this.refreshAllyRoster();
        this.mobManager.resetKillCount();
        this.clearBossHud();
        this.floatingTextManager.spawn(width / 2, height * 0.32, 'ASCENDED +' + result.shards, '#ff88ff');
        this.floatingTextManager.spawn(width / 2, height * 0.39, 'x' + result.multiplier.toFixed(2), '#ffddff');
        this.refreshHeroVisual();
        if (this.currentMob?.sprite) this.currentMob.sprite.destroy();
        this.currentMob = null;
        this.spawnMob();
        if (this.panelContainer) this.rebuildPanelContent();
        this.updateGoldDisplay();
        this.updatePrestigeHud();
        this.updatePrestigeGateUi();
        this.gameState.save();
      }
    });
  }

  private setupAnimations() {
    this.ensureHeroAnims('hero-base-1');
    // Mob strips: idle 0-1, hurt 2-3, death 4-5 (frame ranges registered in create())
    const mobAnimSheets: { anim: string; strip: string; idleRate: number; deathRate: number }[] = [
      { anim: 'mosquito', strip: 'mosquito-strip', idleRate: 4, deathRate: 5 },
      { anim: 'wasp-queen', strip: 'wasp-queen-strip', idleRate: 3, deathRate: 4 },
      { anim: 'gnat', strip: 'ant-strip', idleRate: 4, deathRate: 5 },
      { anim: 'firefly', strip: 'firefly-strip', idleRate: 4, deathRate: 5 },
      { anim: 'dragonfly', strip: 'dragonfly-strip', idleRate: 4, deathRate: 5 },
      { anim: 'stag-beetle', strip: 'stag-beetle-strip', idleRate: 3, deathRate: 4 },
      { anim: 'horsefly', strip: 'horsefly-strip', idleRate: 4, deathRate: 5 },
      { anim: 'water-beetle', strip: 'water-beetle-strip', idleRate: 3, deathRate: 4 },
      { anim: 'leech', strip: 'leech-strip', idleRate: 3, deathRate: 4 },
      { anim: 'nymph', strip: 'nymph-strip', idleRate: 3, deathRate: 4 },
    ];
    for (const m of mobAnimSheets) {
      if (!this.textures.exists(m.strip)) continue;
      if (!this.anims.exists(m.anim + '-idle')) {
        this.anims.create({
          key: m.anim + '-idle',
          frames: this.anims.generateFrameNumbers(m.strip, { start: 0, end: 1 }),
          frameRate: m.idleRate, repeat: -1
        });
      }
      if (!this.anims.exists(m.anim + '-hurt')) {
        this.anims.create({
          key: m.anim + '-hurt',
          frames: this.anims.generateFrameNumbers(m.strip, { start: 2, end: 3 }),
          frameRate: 6, repeat: 0
        });
      }
      if (!this.anims.exists(m.anim + '-death')) {
        this.anims.create({
          key: m.anim + '-death',
          frames: this.anims.generateFrameNumbers(m.strip, { start: 4, end: 5 }),
          frameRate: m.deathRate, repeat: 0
        });
      }
    }

    // Recruit allies: 4-frame strips — idle 0-1, attack 2-3 (hero contract)
    const allySheets = [
      { key: 'ally-pond-hopper', idle: 4, attack: 8 },
      { key: 'ally-bullfrog', idle: 3, attack: 6 },
      { key: 'ally-poison-frog', idle: 3, attack: 7 },
    ];
    for (const a of allySheets) {
      if (!this.textures.exists(a.key)) continue;
      if (!this.anims.exists(a.key + '-idle')) {
        this.anims.create({
          key: a.key + '-idle',
          frames: this.anims.generateFrameNumbers(a.key, { start: 0, end: 1 }),
          frameRate: a.idle,
          repeat: -1
        });
      }
      if (!this.anims.exists(a.key + '-attack')) {
        this.anims.create({
          key: a.key + '-attack',
          frames: this.anims.generateFrameNumbers(a.key, { start: 2, end: 3 }),
          frameRate: a.attack,
          repeat: 0
        });
      }
    }
  }

  /** Cosmetic hero art: base-1..10 pre-prestige; fire-1..10 after meta/prestige (no balance change). */
  private resolveHeroSheetKey(): string {
    const tongue = this.upgradeManager.getLevel('tonguePower');
    const meta = this.prestigeManager.getMetaLevel('metaClick');
    const mult = this.gameState.data.prestige.multiplier;
    const score = tongue + meta + Math.max(0, Math.floor((mult - 1) * 3));
    const useFire = mult > 1 || meta > 0;
    if (useFire) {
      if (score <= 0) return 'hero-base-1';
      const tier = Math.min(10, Math.max(1, score));
      const key = 'hero-fire-' + tier;
      return this.textures.exists(key) ? key : 'hero-base-1';
    }
    // Pre-prestige: climb base ladder with tongue (score 0 -> base-1, 1 -> base-2, ...)
    const baseTier = Math.min(10, Math.max(1, score + 1));
    const baseKey = 'hero-base-' + baseTier;
    return this.textures.exists(baseKey) ? baseKey : 'hero-base-1';
  }

  private ensureHeroAnims(sheetKey: string) {
    if (this.anims.exists('hero-idle')) this.anims.remove('hero-idle');
    if (this.anims.exists('hero-attack')) this.anims.remove('hero-attack');
    if (!this.textures.exists(sheetKey)) sheetKey = 'hero-base-1';
    this.anims.create({
      key: 'hero-idle',
      frames: this.anims.generateFrameNumbers(sheetKey, { start: 0, end: 1 }),
      frameRate: 3,
      repeat: -1
    });
    this.anims.create({
      key: 'hero-attack',
      frames: this.anims.generateFrameNumbers(sheetKey, { start: 2, end: 3 }),
      frameRate: 7,
      repeat: 0
    });
  }

  private heroScaleForSheet(sheetKey: string): number {
    if (sheetKey.startsWith('hero-fire-')) {
      const n = Number(sheetKey.replace('hero-fire-', ''));
      if (n >= 7) return 0.22;
      return 0.3;
    }
    if (sheetKey.startsWith('hero-base-')) {
      const n = Number(sheetKey.replace('hero-base-', ''));
      // base-7..10 are 650x816 (same tall-wide contract as fire-7..10)
      if (n >= 7) return 0.22;
      return 0.25;
    }
    return 0.25;
  }

  /** Swap base <-> fire-mutation sheets; keep frog tongue attack identity. */
  private refreshHeroVisual() {
    if (!this.hero) return;
    const next = this.resolveHeroSheetKey();
    if (next === this.heroSheetKey && this.hero.texture.key === next) return;
    this.heroSheetKey = next;
    this.ensureHeroAnims(next);
    this.hero.setTexture(next);
    this.hero.setScale(this.heroScaleForSheet(next));
    if (this.hero.active) this.hero.play('hero-idle');
  }

  private createHero() {
    const bal = this.prestigeManager.getBalance();
    this.heroSheetKey = this.resolveHeroSheetKey();
    this.ensureHeroAnims(this.heroSheetKey);
    this.hero = this.add.sprite(155, 530, this.heroSheetKey)
      .setScale(this.heroScaleForSheet(this.heroSheetKey))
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
      const x = 48 + slot * 58;
      const y = 430;
      const spr = this.add.sprite(x, y, vis.texture, 0)
        .setScale(vis.scale)
        .setOrigin(0.5, 1)
        .setDepth(9)
        .setTint(vis.color);
      if (this.anims.exists(vis.idleKey)) {
        spr.play(vis.idleKey);
      }
      const badge = this.add.text(x + 18, y - 8, 'x' + count, {
        fontSize: '10px', color: '#ffffff', stroke: '#000', strokeThickness: 2
      }).setOrigin(0.5).setDepth(10);
      this.tweens.add({
        targets: spr,
        y: y - 6,
        duration: vis.bobMs,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
      this.allyRoster[id] = spr;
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
      if (vis && this.anims.exists(vis.attackKey)) {
        from.play(vis.attackKey, true);
        from.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => {
          if (from.active && vis && this.anims.exists(vis.idleKey)) {
            from.play(vis.idleKey);
          }
        });
      }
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
    // Frog tongue identity stays pink; fire form adds ember polish only.
    tongue.lineStyle(7, 0xf472b6, 0.95);
    tongue.beginPath();
    tongue.moveTo(mouthX, mouthY);
    tongue.lineTo(targetX, targetY);
    tongue.strokePath();
    tongue.fillStyle(0x1e2937, 1);
    tongue.fillCircle(targetX, targetY, 3.5);
    if (this.heroSheetKey.startsWith('hero-fire-')) {
      tongue.lineStyle(3, 0xff8a3d, 0.55);
      tongue.beginPath();
      tongue.moveTo(mouthX, mouthY + 2);
      tongue.lineTo(targetX, targetY + 2);
      tongue.strokePath();
      this.spawnFireEmbers(targetX, targetY);
    }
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

  private spawnFireEmbers(x: number, y: number) {
    const count = 5;
    for (let i = 0; i < count; i++) {
      const ox = (Math.random() - 0.5) * 18;
      const oy = (Math.random() - 0.5) * 14;
      const r = 2 + Math.random() * 3;
      const color = Math.random() > 0.45 ? 0xff6a1a : 0xffcc44;
      const spark = this.add.circle(x + ox, y + oy, r, color, 0.95).setDepth(12);
      this.tweens.add({
        targets: spark,
        y: y - 24 - Math.random() * 28,
        x: x + ox + (Math.random() - 0.5) * 20,
        alpha: 0,
        scale: 0.2,
        duration: 220 + Math.random() * 160,
        ease: 'Cubic.easeOut',
        onComplete: () => spark.destroy()
      });
    }
  }

  private spawnMob(forceBoss = false) {
    const { width, height } = this.cameras.main;
    const def = this.mobManager.pickMob(forceBoss);
    const visual = MOB_VISUAL[def.id] || MOB_VISUAL.mosquito;
    const animBase = visual.anim;
    const stats = this.mobManager.scaleStats(def, this.prestigeManager.getCurrentMultiplier());
    const phases = this.mobManager.getPhases(def);
    const phase0 = phases[0] || null;

    const frameDataKey = animBase;
    const data = MOB_FRAME_DATA[frameDataKey];
    const textureKey = data ? data.stripKey : 'mosquito-strip';

    const sprite = this.add.sprite(width * 0.68, height * 0.56, textureKey)
      .setScale(visual.scale * (phase0?.scaleMult || 1))
      .setDepth(12)
      .setInteractive({ useHandCursor: true })
      .setFrame(0)
      .play(animBase + '-idle');

    if (visual.tint) sprite.setTint(visual.tint);
    if (phase0?.tint != null) sprite.setTint(phase0.tint);

    sprite.on('pointerdown', () => {
      if (this.modalOpen) return;
      const bal = this.prestigeManager.getBalance();
      const softScale = this.noteClickIncomeScale();
      const tongue = this.upgradeManager.getTonguePower();
      const base = bal.baseHeroDamage + tongue;
      const metaClick = this.prestigeManager.getMetaBonus('clickMult');
      const mult = this.upgradeManager.getClickMultiplier(metaClick);
      let dmg = Math.max(1, Math.floor(base * mult * softScale));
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
      name: def.name,
      phaseIndex: 0,
      phases,
      baseScale: visual.scale,
      baseTint: visual.tint,
      damageTakenMult: phase0?.damageTakenMult ?? 1,
      killBanner: def.killBanner,
      killGoldMult: def.killGoldMult ?? 1,
    };

    if (def.isBoss) {
      this.ensureBossHud();
      this.updateBossHud();
      if (phase0) this.showPhaseBanner(phase0.banner, true);
      this.cameras.main.shake(90, 0.003);
    } else {
      this.clearBossHud();
    }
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
    const mitigated = Math.max(
      1,
      Math.floor(amount * (this.currentMob.damageTakenMult || 1))
    );
    this.currentMob.hp -= mitigated;
    const spt = this.currentMob.sprite;
    const type = this.currentMob.type;
    const hurtKey = type + '-hurt';
    const deathKey = type + '-death';

    this.floatingTextManager.spawn(
      spt.x,
      spt.y - 28,
      (isCrit ? 'CRIT ' : '') + String(mitigated),
      isCrit ? '#ff66ff' : '#ff5555'
    );

    if (this.currentMob.isBoss) {
      this.checkBossPhaseTransition();
      this.updateBossHud();
    }

    if (this.currentMob.hp <= 0) {
      if (this.anims.exists(deathKey)) spt.play(deathKey);
      else {
        spt.destroy();
        this.onMobDeathComplete();
      }
    } else if (this.anims.exists(hurtKey)) {
      spt.play(hurtKey);
    }
  }

  private onMobDeathComplete() {
    if (!this.currentMob) return;
    let gold = this.currentMob.goldValue || 5;
    gold = Math.floor(
      gold *
        this.upgradeManager.getKillGoldMultiplier() *
        this.prestigeManager.getCurrentMultiplier() *
        (this.currentMob.killGoldMult || 1)
    );
    this.gameState.data.gold += gold;
    this.gameState.data.lifetimeGold += gold;
    this.updateGoldDisplay();
    this.updatePrestigeGateUi();
    this.floatingTextManager.spawn(
      this.currentMob.sprite.x,
      this.currentMob.sprite.y - 50,
      '+' + formatNumber(gold),
      '#ffdd66'
    );

    const spt = this.currentMob.sprite;
    const wasBoss = this.currentMob.isBoss;
    const killBanner = this.currentMob.killBanner;
    if (spt && spt.active) spt.destroy();
    this.currentMob = null;
    this.mobManager.noteKill();
    this.clearBossHud();

    if (wasBoss) {
      this.sessionQueenKills += 1;
      this.showQueenDownFlourish(killBanner || 'QUEEN DOWN!', gold);
      if (!this.prestigeManager.canPrestige()) {
        const pct = Math.floor(this.prestigeManager.getPrestigeProgress() * 100);
        this.time.delayedCall(700, () => {
          const { width, height } = this.cameras.main;
          this.floatingTextManager.spawn(
            width / 2,
            height * 0.3,
            'Ascension gate ' + pct + '%',
            '#ffccee'
          );
        });
      }
    }

    const bal = this.prestigeManager.getBalance();
    const spawnBonus = this.upgradeManager.getSpawnRateBonus();
    const delay = Math.max(120, Math.floor(bal.mobRespawnDelayMs * (1 - Math.min(0.6, spawnBonus))));

    this.time.delayedCall(delay, () => {
      this.spawnMob(false);
      if (this.panelContainer) this.rebuildPanelContent();
      this.updatePrestigeGateUi();
    });
  }

  private ensureBossHud() {
    if (this.bossHudRoot) return;
    const { width } = this.cameras.main;
    const root = this.add.container(width * 0.68, 118).setDepth(110);
    const bg = this.add.graphics();
    bg.fillStyle(0x120818, 0.88);
    bg.fillRoundedRect(-140, -28, 280, 56, 8);
    bg.lineStyle(2, 0xffcc66, 0.95);
    bg.strokeRoundedRect(-140, -28, 280, 56, 8);

    const track = this.add.graphics();
    track.fillStyle(0x331122, 1);
    track.fillRoundedRect(-120, 4, 240, 14, 4);

    this.bossHpFill = this.add.graphics();
    this.bossNameText = this.add.text(0, -18, 'BOSS', {
      fontSize: '13px', color: '#ffeebb', fontStyle: 'bold', stroke: '#000', strokeThickness: 3
    }).setOrigin(0.5);
    this.bossPhaseText = this.add.text(0, 28, '', {
      fontSize: '11px', color: '#ffaa88', stroke: '#000', strokeThickness: 2
    }).setOrigin(0.5);
    this.bossHpLabel = this.add.text(0, 5, '', {
      fontSize: '10px', color: '#ffffff', stroke: '#000', strokeThickness: 2
    }).setOrigin(0.5);

    root.add([bg, track, this.bossHpFill, this.bossNameText, this.bossPhaseText, this.bossHpLabel]);
    this.bossHudRoot = root;
  }

  private updateBossHud() {
    if (!this.currentMob || !this.currentMob.isBoss) {
      this.clearBossHud();
      return;
    }
    this.ensureBossHud();
    if (!this.bossHpFill || !this.bossNameText || !this.bossPhaseText || !this.bossHpLabel) return;

    const ratio = Math.max(0, this.currentMob.hp / Math.max(1, this.currentMob.maxHp));
    const phase = this.currentMob.phases[this.currentMob.phaseIndex];
    this.bossHpFill.clear();
    const color = this.currentMob.phaseIndex >= 2 ? 0xff3355 : this.currentMob.phaseIndex === 1 ? 0xffaa33 : 0x66ee88;
    this.bossHpFill.fillStyle(color, 1);
    this.bossHpFill.fillRoundedRect(-120, 4, Math.max(2, Math.floor(240 * ratio)), 14, 4);

    // Phase threshold ticks
    for (const p of this.currentMob.phases) {
      if (p.hpRatioFrom >= 0.99) continue;
      const tx = -120 + Math.floor(240 * p.hpRatioFrom);
      this.bossHpFill.lineStyle(2, 0xffffff, 0.85);
      this.bossHpFill.beginPath();
      this.bossHpFill.moveTo(tx, 2);
      this.bossHpFill.lineTo(tx, 20);
      this.bossHpFill.strokePath();
    }

    this.bossNameText.setText(this.currentMob.name.toUpperCase());
    this.bossPhaseText.setText(
      phase
        ? 'Phase ' + (this.currentMob.phaseIndex + 1) + '/' + this.currentMob.phases.length + ' â€” ' + phase.name
        : 'BOSS'
    );
    this.bossHpLabel.setText(
      formatNumber(Math.max(0, this.currentMob.hp)) + ' / ' + formatNumber(this.currentMob.maxHp)
    );
  }

  private clearBossHud() {
    if (this.bossHudRoot) {
      this.bossHudRoot.destroy(true);
      this.bossHudRoot = null;
      this.bossHpFill = null;
      this.bossNameText = null;
      this.bossPhaseText = null;
      this.bossHpLabel = null;
    }
  }

  private checkBossPhaseTransition() {
    if (!this.currentMob || !this.currentMob.isBoss || !this.currentMob.phases.length) return;
    const ratio = this.currentMob.hp / Math.max(1, this.currentMob.maxHp);
    // Reconstruct a lightweight def for resolver
    const def = {
      id: this.currentMob.defId,
      name: this.currentMob.name,
      hp: this.currentMob.maxHp,
      gold: this.currentMob.goldValue,
      weight: 0,
      minLifetimeGold: 0,
      isBoss: true,
      desc: '',
      phases: this.currentMob.phases,
    } as MobDef;
    const nextIdx = this.mobManager.resolvePhaseIndex(def, ratio);
    if (nextIdx <= this.currentMob.phaseIndex) return;

    for (let i = this.currentMob.phaseIndex + 1; i <= nextIdx; i++) {
      const phase = this.currentMob.phases[i];
      if (!phase) continue;
      this.currentMob.phaseIndex = i;
      this.currentMob.damageTakenMult = phase.damageTakenMult ?? 1;
      this.applyBossPhaseVisuals(phase);
      this.showPhaseBanner(phase.banner, false);
      this.cameras.main.shake(120, 0.006);
      this.cameras.main.flash(120, 255, 180, 80);
    }
  }

  private applyBossPhaseVisuals(phase: MobPhaseDef) {
    if (!this.currentMob || !this.currentMob.sprite || !this.currentMob.sprite.active) return;
    const spr = this.currentMob.sprite;
    const scale = this.currentMob.baseScale * (phase.scaleMult || 1);
    this.tweens.add({
      targets: spr,
      scaleX: scale,
      scaleY: scale,
      duration: 220,
      ease: 'Back.easeOut',
    });
    if (phase.tint != null) spr.setTint(phase.tint);
    else if (this.currentMob.baseTint) spr.setTint(this.currentMob.baseTint);
    else spr.clearTint();
  }

  private showPhaseBanner(text: string, isIntro: boolean) {
    const { width, height } = this.cameras.main;
    const t = this.add.text(width / 2, height * 0.36, text, {
      fontSize: isIntro ? '22px' : '24px',
      color: isIntro ? '#ffeebb' : '#ff8866',
      fontStyle: 'bold',
      stroke: '#220000',
      strokeThickness: 5,
      backgroundColor: '#301018',
      padding: { x: 14, y: 8 },
    }).setOrigin(0.5).setDepth(170).setAlpha(0);
    this.tweens.add({
      targets: t,
      alpha: 1,
      y: height * 0.36 - 10,
      duration: 280,
      yoyo: true,
      hold: isIntro ? 900 : 700,
      onComplete: () => t.destroy(),
    });
  }

  private showQueenDownFlourish(banner: string, gold: number) {
    const { width, height } = this.cameras.main;
    const t = this.add.text(width / 2, height * 0.34, banner, {
      fontSize: '28px',
      color: '#88ffcc',
      fontStyle: 'bold',
      stroke: '#003322',
      strokeThickness: 6,
      backgroundColor: '#143328',
      padding: { x: 16, y: 10 },
    }).setOrigin(0.5).setDepth(175).setAlpha(0);
    const sub = this.add.text(width / 2, height * 0.34 + 40,
      'Queens down: ' + this.sessionQueenKills + ' | +' + formatNumber(gold) + 'g',
      { fontSize: '13px', color: '#cceeee', stroke: '#000', strokeThickness: 3 }
    ).setOrigin(0.5).setDepth(175).setAlpha(0);
    this.tweens.add({
      targets: [t, sub],
      alpha: 1,
      duration: 300,
      yoyo: true,
      hold: 1100,
      onComplete: () => {
        t.destroy();
        sub.destroy();
      },
    });
    this.cameras.main.flash(200, 120, 255, 180);
    this.cameras.main.shake(160, 0.008);
  }
}




