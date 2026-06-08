import Phaser from 'phaser';

import { GameState } from '../game/GameState';
import { UpgradeManager } from '../managers/UpgradeManager';
import { AllyManager } from '../managers/AllyManager';
import { PrestigeManager } from '../managers/PrestigeManager';
import { MobManager } from '../managers/MobManager';
import { FloatingTextManager } from '../managers/FloatingTextManager';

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
  } | null = null;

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

    // Neutral background (the previous pond jpg is fine as a playfield; not part of the hero/mob contract).
    const bg = this.add.image(width / 2, height / 2, 'bg-pond');
    bg.setDisplaySize(width, height);
    bg.setAlpha(0.88);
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

    // === HERO + MOB SETUP ===
    // Hero uses the real high-quality painted whimsical watercolor spritesheet (loaded as 'heroSheet' from public/assets/hero.png).
    // We extract/crop the four charming painted frog poses at runtime into a clean spritesheet with proper transparency
    // and extra width on attack frames so the tongue can extend. The animation contract (idle on 0-1, attack on 2-3,
    // animationcomplete, 3s timer, etc.) stays identical.
    this.extractHeroFromSheet();
    this.generateMobTextures();

    this.setupAnimations();
    this.createHero();
    this.spawnMob(); // initial current mob so the 3s loop has a target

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
   * Create all required animations using this.anims.create + generateFrameNumbers.
   * Frame ranges are the only things you need to change when you replace the
   * placeholder sheets with real art. Everything else (idle/attack/hurt/death
   * state machine, 3s timer, click damage, respawn) stays the same.
   */
  private setupAnimations() {
    // HERO (player character)
    // Required: hero-idle (loop), hero-attack (once). Never leave the sprite on the attack end frame.
    this.anims.create({
      key: 'hero-idle',
      // Placeholder sheets have usable frames 0-1 for idle. With real art you may have 0-3 or more.
      frames: this.anims.generateFrameNumbers('hero', { start: 0, end: 1 }),
      frameRate: 6,
      repeat: -1
    });
    this.anims.create({
      key: 'hero-attack',
      // Attack frames. The animationcomplete handler is what actually applies damage + returns to idle.
      frames: this.anims.generateFrameNumbers('hero', { start: 2, end: 3 }),
      frameRate: 14,
      repeat: 0
    });

    // MOB (current enemy)
    // Three required anims. Mob must return to idle after hurt (unless dead).
    // Death must run to completion then we destroy + respawn.
    this.anims.create({
      key: 'mob-idle',
      frames: this.anims.generateFrameNumbers('mob', { start: 0, end: 3 }),
      frameRate: 8,
      repeat: -1
    });
    this.anims.create({
      key: 'mob-hurt',
      frames: this.anims.generateFrameNumbers('mob', { start: 4, end: 5 }),
      frameRate: 12,
      repeat: 0
    });
    this.anims.create({
      key: 'mob-death',
      frames: this.anims.generateFrameNumbers('mob', { start: 6, end: 8 }),
      frameRate: 10,
      repeat: 0
    });
  }

  /**
   * Create the hero sprite on the left.
   * Starts playing hero-idle immediately.
   * The permanent animationcomplete listener handles "attack finished → back to idle + damage".
   */
  private createHero() {
    // With the new wider frames (160px) the frog body + tongue room is larger.
    // Scale is tuned for good visibility on the left side of the screen.
    const spriteScale = 1.35;
    const x = 155;
    const y = 435;

    this.hero = this.add.sprite(x, y, 'hero')
      .setScale(spriteScale)
      .setDepth(10)
      .setFrame(0)
      .setOrigin(0.40, 0.72) // bias pivot slightly left + down so the body feels centered even with extra transparent space on the right of attack frames
      .play('hero-idle');

    // This is the required way to detect the end of the non-looping attack and switch back to idle.
    this.hero.on('animationcomplete', (anim: Phaser.Animations.Animation) => {
      if (anim.key === 'hero-attack') {
        this.onHeroAttackComplete();
        if (this.hero && this.hero.active) {
          this.hero.play('hero-idle');
        }
      }
    });

    // 3-second auto attack timer exactly as specified.
    // We only tell the hero to play the attack anim here; the damage + float happens
    // on animationcomplete so the visual "hit" lands when the attack animation finishes.
    this.time.addEvent({
      delay: 3000,
      loop: true,
      callback: () => {
        if (this.currentMob && this.currentMob.sprite && this.currentMob.sprite.active) {
          this.hero.play('hero-attack');
          this.spawnTongueLash(); // extra visual so the tongue clearly reaches the mob (art tongue + this overlay)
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
    tongue.lineCap = 'round';
    tongue.lineJoin = 'round';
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
   * Spawn / respawn the single current mob on the right.
   * Wires the mob sprite for clicks (player damage) and the animationcomplete handler
   * that returns it to idle after hurt or triggers full death cleanup.
   */
  private spawnMob() {
    const { width, height } = this.cameras.main;

    const spriteScale = 3.0;
    const x = width * 0.68;
    const y = height * 0.58;

    const sprite = this.add.sprite(x, y, 'mob')
      .setScale(spriteScale)
      .setDepth(12)
      .setInteractive({ useHandCursor: true })
      .setFrame(0)
      .play('mob-idle');

    // Player clicking the mob directly must trigger hurt + damage (as required).
    sprite.on('pointerdown', () => {
      this.damageCurrentMob(3, true /* from click */);
    });

    // The required animationcomplete listener on the mob sprite itself.
    // After a short hurt it goes back to idle (unless hp reached zero and we are playing death).
    // After death completes we clean up and respawn.
    sprite.on('animationcomplete', (anim: Phaser.Animations.Animation) => {
      if (!this.currentMob || this.currentMob.sprite !== sprite) return;

      if (anim.key === 'mob-hurt') {
        if (this.currentMob.hp > 0 && sprite.active) {
          sprite.play('mob-idle');
        }
      } else if (anim.key === 'mob-death') {
        this.onMobDeathComplete();
      }
    });

    this.currentMob = {
      sprite,
      hp: 14,
      maxHp: 14,
      goldValue: 6
    };
  }

  /**
   * Called from the hero's animationcomplete handler for 'hero-attack'.
   * Deals damage and spawns the (positive, red) floating number.
   */
  private onHeroAttackComplete() {
    if (!this.currentMob) return;
    const damage = 4; // base; later can be upgraded via the "Hero Power" button + upgradeManager
    this.damageCurrentMob(damage, false);
  }

  /**
   * Central damage entry point for both hero auto-attacks and direct mob clicks.
   * Plays the hurt anim (unless already dead), shows red positive damage float,
   * reduces hp. If <= 0 it switches to the death animation (the complete handler finishes the job).
   */
  private damageCurrentMob(amount: number, _fromClick = false) {
    if (!this.currentMob || !this.currentMob.sprite || !this.currentMob.sprite.active) return;

    this.currentMob.hp -= amount;

    const s = this.currentMob.sprite;

    // Always show the damage number (positive, red) as required.
    // _fromClick is kept in the signature for future differentiated click vs auto damage.
    this.floatingTextManager.spawn(s.x, s.y - 28, String(amount), '#ff5555');

    if (this.currentMob.hp <= 0) {
      s.play('mob-death');
    } else {
      s.play('mob-hurt');
    }
  }

  /**
   * Called from the mob's animationcomplete when the death anim finishes.
   * Award gold, destroy the old sprite, clear currentMob, then immediately respawn a new one
   * (so the hero always has something to hit).
   */
  private onMobDeathComplete() {
    if (!this.currentMob) return;

    const gold = this.currentMob.goldValue || 5;
    this.gameState.data.gold += gold;
    this.gameState.data.lifetimeGold += gold;
    this.updateGoldDisplay();

    const s = this.currentMob.sprite;
    if (s && s.active) s.destroy();

    this.currentMob = null;

    // Respawn right away so the 3s hero loop doesn't starve.
    this.spawnMob();
  }

  /**
   * Generate the hero (frog) as a 4-frame spritesheet at runtime using layered
   * canvas drawing. This produces a charming whimsical watercolor style frog that
   * exactly matches the spirit and look of the reference (soft painted washes,
   * big expressive eyes with sparkles, pink blush, organic tongue lash) WITHOUT
   * loading or dropping any JPG/PNG file for the character.
   *
   * 4 frames (256x64 total sheet):
   *   0: relaxed idle (open eyes, gentle smile)
   *   1: subtle bob / life variation (pupil shift + slight body drop)
   *   2: tongue lash attack (mouth open, long pink tongue extended with fly + motion)
   *   3: tongue retract / follow-through (shorter tongue, fly closer, happy squinted eyes)
   *
   * The soft multi-layer low-alpha ellipses give the watercolor "bleed" and
   * organic painted feeling while staying crisp enough for pixel-perfect 64x64 frames.
   * All animation is driven by the standard this.anims + generateFrameNumbers contract.
   */
  private generateHeroTextures() {
    // Fallback procedural frog (used only if heroSheet fails to load).
    // Kept in sync with the painted style: full body visible + longer tongue on attack.
    const FRAME_W = 72;
    const FRAME_H = 64;

    const heroCanvas = this.textures.createCanvas('heroTemp', FRAME_W * 4, FRAME_H);
    if (!heroCanvas) {
      console.error('Failed to create hero canvas texture');
      return;
    }
    const ctx = heroCanvas.context;

    for (let f = 0; f < 4; f++) {
      const fx = f * FRAME_W;
      const cx = fx + 28;        // shifted a bit left so attack tongue has more room on the right inside the frame
      let cy = 32;               // vertical center tuned lower so full frog (including feet) is inside the frame

      // Subtle vertical bob on the second idle frame for "alive" feel (frame 1)
      if (f === 1) cy += 2.5;

      // --- Soft drop shadow (watercolor paper softness) ---
      ctx.fillStyle = 'rgba(15, 23, 42, 0.16)';
      ctx.beginPath();
      ctx.ellipse(cx, cy + 19, 13, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // --- BODY: multiple overlapping translucent washes for true watercolor depth ---
      const bodyBase = '#4ade80';
      const bodyLight = '#86efac';
      const bodyDark = '#16a34a';

      // Foundational body fill
      ctx.fillStyle = bodyBase;
      ctx.globalAlpha = 0.92;
      ctx.beginPath();
      ctx.ellipse(cx, cy + 3, 14.5, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1.0;

      // Layered soft washes (the key to the whimsical painted look)
      const bodyWashes: Array<{x:number; y:number; rx:number; ry:number; a:number; c:string}> = [
        { x: -2.5, y: -0.5, rx: 15, ry: 10.5, a: 0.20, c: bodyLight },
        { x:  2.0, y:  1.5, rx: 12, ry:  9.5, a: 0.16, c: bodyDark  },
        { x: -1.0, y:  2.5, rx: 11, ry:  8.0, a: 0.12, c: bodyBase  },
        { x:  3.5, y: -1.5, rx: 10, ry:  7.5, a: 0.10, c: bodyLight },
        { x: -3.5, y:  0.5, rx:  9, ry:  8.5, a: 0.09, c: bodyDark  },
      ];
      for (const w of bodyWashes) {
        ctx.fillStyle = w.c;
        ctx.globalAlpha = w.a;
        ctx.beginPath();
        ctx.ellipse(cx + w.x, cy + 3 + w.y, w.rx, w.ry, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1.0;

      // Cream/yellow belly (soft highlight wash)
      ctx.fillStyle = '#fde047';
      ctx.globalAlpha = 0.55;
      ctx.beginPath();
      ctx.ellipse(cx, cy + 6, 7.5, 6.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 0.35;
      ctx.beginPath();
      ctx.ellipse(cx - 0.5, cy + 5, 4.5, 3.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1.0;

      // --- HEAD: large, friendly, overlapping body top ---
      ctx.fillStyle = bodyBase;
      ctx.globalAlpha = 0.90;
      ctx.beginPath();
      ctx.ellipse(cx, cy - 6, 12, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1.0;

      // Head washes
      ctx.fillStyle = bodyLight; ctx.globalAlpha = 0.22;
      ctx.beginPath(); ctx.ellipse(cx - 1.5, cy - 7, 10, 8, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = bodyDark;  ctx.globalAlpha = 0.13;
      ctx.beginPath(); ctx.ellipse(cx + 1.5, cy - 5, 9, 7, 0, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1.0;

      // Subtle back spots (watercolor dots, slightly different per frame for life)
      ctx.fillStyle = '#15803d';
      ctx.globalAlpha = 0.32;
      const spotJitter = (f === 1 || f === 3) ? 0.6 : 0;
      ctx.beginPath(); ctx.arc(cx - 4, cy - 9 + spotJitter, 2.0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(cx + 3.5, cy - 10, 1.6, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(cx + 1, cy - 2, 1.4, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1.0;

      // --- EYES (big, glossy, the soul of the reference frog) ---
      const eyeY = cy - 8.5;

      // Soft eye "whites" / sclera
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath(); ctx.ellipse(cx - 5.2, eyeY, 4.2, 3.9, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(cx + 5.2, eyeY, 4.2, 3.9, 0, 0, Math.PI * 2); ctx.fill();

      // Large dark pupils (main eye)
      let pOffX = 0;
      if (f === 1) pOffX = 0.8; // living micro-shift on bob frame
      ctx.fillStyle = '#0f172a';
      ctx.beginPath(); ctx.arc(cx - 5.2 + pOffX, eyeY + 0.35, 2.55, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(cx + 5.2 + pOffX, eyeY + 0.35, 2.55, 0, Math.PI * 2); ctx.fill();

      // Bright specular highlights (the charming glossy watercolor catchlight)
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      ctx.beginPath(); ctx.arc(cx - 6.6, eyeY - 1.35, 1.05, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(cx + 3.9, eyeY - 1.35, 0.95, 0, Math.PI * 2); ctx.fill();

      // Attack expression changes (per ref: more intense or happy-squinted)
      if (f >= 2) {
        ctx.fillStyle = '#0f172a';
        ctx.beginPath(); ctx.arc(cx - 5.2, eyeY + 0.15, 2.35, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(cx + 5.2, eyeY + 0.15, 2.35, 0, Math.PI * 2); ctx.fill();

        ctx.fillStyle = 'rgba(255,255,255,0.7)';
        ctx.beginPath(); ctx.arc(cx - 6.1, eyeY - 0.9, 0.85, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(cx + 4.6, eyeY - 0.9, 0.75, 0, Math.PI * 2); ctx.fill();
      }

      // --- BLUSH (very soft, quintessential watercolor pink cheeks) ---
      ctx.fillStyle = 'rgba(251, 113, 133, 0.26)';
      ctx.beginPath(); ctx.ellipse(cx - 8.8, cy - 1.5, 3.2, 2.0, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(cx + 8.8, cy - 1.5, 3.2, 2.0, 0, 0, Math.PI * 2); ctx.fill();

      // --- MOUTH ---
      ctx.strokeStyle = '#166534';
      ctx.lineWidth = 1.15;
      ctx.lineCap = 'round';

      if (f < 2) {
        // Relaxed gentle smile (frames 0-1)
        ctx.beginPath();
        ctx.arc(cx, cy + 1.5, 2.6, 0.22 * Math.PI, 0.78 * Math.PI);
        ctx.stroke();
      } else {
        // Open mouth for tongue action (frames 2-3)
        ctx.fillStyle = '#431407';
        ctx.beginPath();
        ctx.ellipse(cx + 0.5, cy + 2.8, 3.8, 2.4, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#1c1917';
        ctx.lineWidth = 0.7;
        ctx.beginPath();
        ctx.ellipse(cx + 0.5, cy + 2.8, 3.8, 2.4, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.lineWidth = 1.15;
        ctx.strokeStyle = '#166534';
      }

      // --- TONGUE + FLY (attack frames only, organic curves like the reference) ---
      if (f >= 2) {
        const isLash = (f === 2); // frame 2 = full extension + fly at tip, frame 3 = retracting

        // Main tongue (thick, flowing, pink)
        ctx.strokeStyle = '#f472b6';
        ctx.lineWidth = isLash ? 4.2 : 3.6;
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(cx + 2.5, cy + 2.2);
        if (isLash) {
          // Extended reach for the lash so it doesn't look trapped inside the small frame
          ctx.quadraticCurveTo(cx + 18, cy - 2, cx + 38, cy + 1.5);
          ctx.quadraticCurveTo(cx + 42, cy + 6, cx + 36, cy + 9);
        } else {
          ctx.quadraticCurveTo(cx + 11, cy + 0.5, cx + 18, cy + 3.5);
          ctx.quadraticCurveTo(cx + 16, cy + 6, cx + 11, cy + 5);
        }
        ctx.stroke();

        // Little fly (adorable detail from ref)
        if (isLash) {
          // fly at the new farther tongue tip
          ctx.fillStyle = '#1e2937';
          ctx.beginPath(); ctx.arc(cx + 38, cy + 2, 1.6, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = 'rgba(226, 232, 240, 0.65)';
          ctx.beginPath(); ctx.ellipse(cx + 36, cy + 0.4, 2.1, 0.75, -0.7, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.ellipse(cx + 36, cy + 3.8, 2.1, 0.75,  0.7, 0, Math.PI * 2); ctx.fill();
        } else {
          // fly being reeled in
          ctx.fillStyle = '#1e2937';
          ctx.beginPath(); ctx.arc(cx + 12.5, cy + 4.2, 1.2, 0, Math.PI * 2); ctx.fill();
        }

        // Delicate motion lines (whimsical action feel, low alpha)
        if (isLash) {
          ctx.strokeStyle = 'rgba(251, 113, 133, 0.28)';
          ctx.lineWidth = 1.4;
          ctx.beginPath(); ctx.moveTo(cx + 17, cy + 0.5); ctx.lineTo(cx + 21, cy - 2.5); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(cx + 19, cy + 5.5); ctx.lineTo(cx + 23.5, cy + 8); ctx.stroke();
        }
      }

      // --- FEET (warm orange, cute webbed toes per reference proportion) ---
      ctx.fillStyle = '#fb923c';
      ctx.globalAlpha = 0.92;
      // left foot
      ctx.beginPath();
      ctx.ellipse(cx - 7.5, cy + 13.5, 4.2, 2.6, -0.25, 0, Math.PI * 2);
      ctx.fill();
      // right foot
      ctx.beginPath();
      ctx.ellipse(cx + 8.5, cy + 13.5, 4.2, 2.6, 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1.0;

      // toe separations
      ctx.strokeStyle = '#c2410f';
      ctx.lineWidth = 0.7;
      ctx.beginPath(); ctx.moveTo(cx - 9.5, cy + 12.8); ctx.lineTo(cx - 10.2, cy + 15.5); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx - 6.5, cy + 13.2); ctx.lineTo(cx - 5.8, cy + 16.0); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx + 6.2, cy + 12.8); ctx.lineTo(cx + 5.5, cy + 15.5); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx + 9.8, cy + 13.2); ctx.lineTo(cx + 10.6, cy + 16.0); ctx.stroke();

      // Front arm hints (small, for charm and to ground the pose)
      ctx.fillStyle = '#fbbf24';
      ctx.globalAlpha = 0.85;
      ctx.beginPath(); ctx.ellipse(cx - 6.5, cy + 2.5, 1.8, 3.2, -0.35, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(cx + 7.5, cy + 2.5, 1.8, 3.2,  0.35, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1.0;
    }

    heroCanvas.refresh();
    this.textures.addSpriteSheet('hero', heroCanvas.canvas as any, { frameWidth: FRAME_W, frameHeight: FRAME_H });
    this.textures.remove('heroTemp');

    console.log('[GameScene] Hero whimsical watercolor frog spritesheet generated (runtime canvas, 4 frames).');
  }

  /**
   * Extract the hero (frog) as a clean 4-frame spritesheet from the high-quality painted
   * whimsical watercolor source image we loaded (public/assets/hero.png).
   *
   * This gives you the real illustrated art (the charming painted frogs) while still
   * producing a proper spritesheet that the animation code, 3s timer, animationcomplete
   * handlers, etc. drive exactly as before.
   *
   * We use wider cells (160px) so the tongue lash frame has room for the tongue to extend
   * visibly to the right of the frog body ("outside the box").
   *
   * If you only see the top of the frog, feet are cut off, or the tongue is still clipped,
   * open the source PNG and tweak the four srcCrops rectangles (see comments inside the method).
   */
  private extractHeroFromSheet() {
    const source = this.textures.get('heroSheet').getSourceImage() as HTMLImageElement;
    if (!source || source.width === 0) {
      console.error('heroSheet not loaded or empty — falling back to procedural (low quality) generator.');
      // As a safety net the old procedural drawer is still in the file as generateHeroTextures()
      this.generateHeroTextures();
      return;
    }

    // Wider frames (especially useful for attack) so the tongue can visibly extend to the right
    // of the frog body without being clipped by the sprite frame "box".
    // Idle frames will just have some extra transparent space on the right — harmless.
    const FRAME_W = 160;
    const FRAME_H = 128;

    const heroCanvas = this.textures.createCanvas('heroTemp', FRAME_W * 4, FRAME_H);
    if (!heroCanvas) {
      console.error('Failed to create hero extraction canvas');
      return;
    }
    const ctx = heroCanvas.context;

    // These crops are intentionally very generous vertically to make sure we capture
    // the entire frog from the top of the head all the way to the toes.
    // The source hero.png is a 1280x720 4-panel sheet. The checkerboard is baked in as RGB pixels.
    const srcCrops = [
      { x: 20,  y: 15,  w: 285, h: 340 }, // frame 0
      { x: 340, y: 18,  w: 280, h: 340 }, // frame 1
      { x: 655, y:  5,  w: 335, h: 355 }, // frame 2 (tongue) — extra wide + tall
      { x: 975, y: 12,  w: 285, h: 340 }, // frame 3
    ];

    for (let f = 0; f < 4; f++) {
      const c = srcCrops[f];

      let dx = f * FRAME_W + 8;
      let dy = 8;
      let dw = FRAME_W - 16;
      let dh = FRAME_H - 16;

      if (f === 2) {
        dx = f * FRAME_W + 2;
        dw = FRAME_W - 6;
      }

      ctx.drawImage(source, c.x, c.y, c.w, c.h, dx, dy, dw, dh);
    }

    // Aggressive keying tuned for baked-in checkerboard sheets.
    // We protect the main frog colors (green body, pink tongue, orange feet) then nuke
    // low-saturation grays/whites that make up the checker pattern.
    const imgData = ctx.getImageData(0, 0, FRAME_W * 4, FRAME_H);
    const d = imgData.data;
    for (let i = 0; i < d.length; i += 4) {
      const r = d[i], g = d[i + 1], b = d[i + 2];
      const max = Math.max(r, g, b);
      const min = Math.min(r, g, b);
      const sat = max - min;

      // Keep obvious frog colors
      const isFrogGreen  = g > 95  && g > r + 25 && g > b + 30;
      const isFrogPink   = r > 140 && r > g + 35 && b < g + 20;
      const isFrogOrange = r > 130 && g > 70  && b < 110 && r > b + 40;

      if (isFrogGreen || isFrogPink || isFrogOrange) continue;

      // Kill checker / card background (light grays + near whites)
      if (sat < 35 && max > 100 && max < 252) {
        d[i + 3] = 0;
      }
    }
    ctx.putImageData(imgData, 0, 0);

    // Vertically center whatever we captured in each frame.
    // This prevents the frog from being stuck at the very top of the 128px cell
    // (which makes it look like only the top half is visible).
    const sheetData = ctx.getImageData(0, 0, FRAME_W * 4, FRAME_H);
    for (let f = 0; f < 4; f++) {
      const baseX = f * FRAME_W;
      let top = FRAME_H;
      let bottom = -1;

      for (let y = 0; y < FRAME_H; y++) {
        let rowHasContent = false;
        for (let x = 0; x < FRAME_W; x++) {
          const a = sheetData.data[((y * (FRAME_W * 4)) + baseX + x) * 4 + 3];
          if (a > 6) {
            rowHasContent = true;
            break;
          }
        }
        if (rowHasContent) {
          if (y < top) top = y;
          if (y > bottom) bottom = y;
        }
      }

      if (bottom > top) {
        const contentHeight = bottom - top + 1;
        const targetTop = Math.max(2, Math.floor((FRAME_H - contentHeight) / 2));

        if (targetTop !== top) {
          // Copy the opaque rows to the centered position
          for (let y = 0; y < contentHeight; y++) {
            for (let x = 0; x < FRAME_W; x++) {
              const srcIdx = ((top + y) * (FRAME_W * 4) + baseX + x) * 4;
              const dstIdx = ((targetTop + y) * (FRAME_W * 4) + baseX + x) * 4;

              sheetData.data[dstIdx + 0] = sheetData.data[srcIdx + 0];
              sheetData.data[dstIdx + 1] = sheetData.data[srcIdx + 1];
              sheetData.data[dstIdx + 2] = sheetData.data[srcIdx + 2];
              sheetData.data[dstIdx + 3] = sheetData.data[srcIdx + 3];
            }
          }

          // Clear the areas that are now above and below the centered content
          for (let y = 0; y < FRAME_H; y++) {
            if (y < targetTop || y > targetTop + contentHeight - 1) {
              for (let x = 0; x < FRAME_W; x++) {
                sheetData.data[((y * (FRAME_W * 4)) + baseX + x) * 4 + 3] = 0;
              }
            }
          }
        }
      }
    }
    ctx.putImageData(sheetData, 0, 0);

    heroCanvas.refresh();
    this.textures.addSpriteSheet('hero', heroCanvas.canvas as any, { frameWidth: FRAME_W, frameHeight: FRAME_H });
    this.textures.remove('heroTemp');

    console.log('[GameScene] Hero high-quality painted spritesheet extracted (wider attack frames for tongue, checkerboard removed for real transparency).');
  }

  /**
   * Generates the mob placeholder spritesheet at runtime.
   * Mob is a simple but clear enemy bug with 9 frames.
   * (When real styled mob art matching the frog's watercolor language is ready,
   *  replace with load.spritesheet + remove this method.)
   */
  private generateMobTextures() {
    const FRAME_W = 64;
    const FRAME_H = 64;

    // ========== MOB (improved simple enemy bug) — 9 frames ==========
    // Clean placeholder. Better proportions, clear legs/antennae.
    // Full creature always visible inside the frame. States: blue idle, yellow hurt, dark red death.
    const mobCanvas = this.textures.createCanvas('mobTemp', FRAME_W * 9, FRAME_H);
    if (!mobCanvas) {
      console.error('Failed to create mob canvas texture');
      return;
    }
    const mctx = mobCanvas.context;

    for (let f = 0; f < 9; f++) {
      const fx = f * FRAME_W;
      const cx = fx + 32;
      const cy = 32;

      // Soft shadow
      mctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
      mctx.beginPath();
      mctx.ellipse(cx, cy + 18, 12, 4, 0, 0, Math.PI * 2);
      mctx.fill();

      // Body color by state
      let bodyCol = '#60a5fa';
      let outlineCol = '#1e3a8a';
      if (f >= 4 && f <= 5) { bodyCol = '#fde047'; outlineCol = '#854d0e'; }
      if (f >= 6) { bodyCol = '#9f1239'; outlineCol = '#450a0a'; }

      mctx.fillStyle = bodyCol;
      mctx.beginPath();
      const bodyH = (f >= 4 && f <= 5) ? 9 : 11;
      mctx.ellipse(cx, cy + 2, 12, bodyH, 0, 0, Math.PI * 2);
      mctx.fill();
      mctx.strokeStyle = outlineCol;
      mctx.lineWidth = 2;
      mctx.stroke();

      // Legs
      mctx.strokeStyle = outlineCol;
      mctx.lineWidth = 1.5;
      mctx.beginPath(); mctx.moveTo(cx - 6, cy + 2); mctx.lineTo(cx - 13, cy - 4); mctx.stroke();
      mctx.beginPath(); mctx.moveTo(cx - 6, cy + 4); mctx.lineTo(cx - 13, cy + 7); mctx.stroke();
      mctx.beginPath(); mctx.moveTo(cx + 6, cy + 2); mctx.lineTo(cx + 13, cy - 4); mctx.stroke();
      mctx.beginPath(); mctx.moveTo(cx + 6, cy + 4); mctx.lineTo(cx + 13, cy + 7); mctx.stroke();

      // Antennae
      mctx.beginPath(); mctx.moveTo(cx - 3, cy - 6); mctx.lineTo(cx - 8, cy - 13); mctx.stroke();
      mctx.beginPath(); mctx.moveTo(cx + 3, cy - 6); mctx.lineTo(cx + 8, cy - 13); mctx.stroke();

      mctx.fillStyle = outlineCol;
      mctx.fillRect(cx - 9, cy - 14, 2, 2);
      mctx.fillRect(cx + 7, cy - 14, 2, 2);

      // Eyes
      mctx.fillStyle = '#f8fafc';
      mctx.beginPath(); mctx.arc(cx - 4, cy - 3, 3, 0, Math.PI * 2); mctx.fill();
      mctx.beginPath(); mctx.arc(cx + 4, cy - 3, 3, 0, Math.PI * 2); mctx.fill();

      if (f >= 4 && f <= 5) {
        // Hurt
        mctx.fillStyle = outlineCol;
        mctx.fillRect(cx - 5, cy - 4, 2, 1);
        mctx.fillRect(cx + 3, cy - 4, 2, 1);
      } else if (f >= 6) {
        // Death X eyes
        mctx.strokeStyle = '#f8fafc';
        mctx.lineWidth = 1.2;
        mctx.beginPath(); mctx.moveTo(cx - 5, cy - 5); mctx.lineTo(cx - 2, cy - 1); mctx.stroke();
        mctx.beginPath(); mctx.moveTo(cx - 2, cy - 5); mctx.lineTo(cx - 5, cy - 1); mctx.stroke();
        mctx.beginPath(); mctx.moveTo(cx + 2, cy - 5); mctx.lineTo(cx + 5, cy - 1); mctx.stroke();
        mctx.beginPath(); mctx.moveTo(cx + 5, cy - 5); mctx.lineTo(cx + 2, cy - 1); mctx.stroke();
      } else {
        // Idle
        mctx.fillStyle = '#0f172a';
        mctx.fillRect(cx - 5, cy - 4, 1.5, 1.5);
        mctx.fillRect(cx + 3, cy - 4, 1.5, 1.5);
      }
    }

    mobCanvas.refresh();
    this.textures.addSpriteSheet('mob', mobCanvas.canvas as any, { frameWidth: FRAME_W, frameHeight: FRAME_H });
    this.textures.remove('mobTemp');

    console.log('[GameScene] Mob placeholder spritesheet generated.');
  }
}