/**
 * Headless prestige economy sim for phaser-idle-quest.
 * Mirrors GameScene + managers (hero tongue, allies, GPS, clicks, mobs).
 * Usage: node scripts/prestigeSim.mjs [--clicks=2] [--seed=1] [--maxMin=40] [--json]
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const dataDir = path.join(root, 'public', 'data');

function loadJson(name) {
  const raw = fs.readFileSync(path.join(dataDir, name), 'utf8').replace(/^\uFEFF/, '');
  return JSON.parse(raw);
}

function parseArgs(argv) {
  const out = { clicks: 2, seed: 42, maxMin: 45, json: false, ticksPerSec: 20 };
  for (const a of argv) {
    if (a === '--json') out.json = true;
    else if (a.startsWith('--clicks=')) out.clicks = Number(a.slice(9));
    else if (a.startsWith('--seed=')) out.seed = Number(a.slice(7));
    else if (a.startsWith('--maxMin=')) out.maxMin = Number(a.slice(9));
    else if (a.startsWith('--ticks=')) out.ticksPerSec = Number(a.slice(8));
  }
  return out;
}


/** Mirror src/utils/clickSoftCap.ts */
function clickIncomeScale(cps, capCps, factor) {
  if (!(cps > 0) || !(capCps > 0) || cps <= capCps) return 1;
  const f = Math.max(0, Math.min(1, factor));
  const effective = capCps + (cps - capCps) * f;
  return Math.max(0.05, effective / cps);
}
/** Mulberry32 */
function makeRng(seed) {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

function createSim(opts) {
  const balance = loadJson('balance.json');
  const upgrades = loadJson('upgrades.json');
  const allies = loadJson('allies.json');
  const mobs = loadJson('mobs.json');
  const prestigeMeta = loadJson('prestige.json').meta || [];
  const clicksPerSec = opts.clicks;
  const rng = makeRng(opts.seed);

  const state = {
    gold: 0,
    lifetimeGold: 0,
    upgrades: {},
    allies: { frog: 1 },
    prestige: { shards: 0, multiplier: 1, meta: {} },
  };

  const upgradeLevel = (id) => state.upgrades[id] || 0;
  const allyCount = (id) => state.allies[id] || 0;

  const sumUpgrade = (effectType) => {
    let total = 0;
    for (const d of upgrades) {
      if (d.effectType === effectType) total += upgradeLevel(d.id) * d.effectValue;
    }
    return total;
  };

  const metaBonus = (effectType) => {
    let total = 0;
    for (const d of prestigeMeta) {
      if (d.effectType === effectType) {
        total += (state.prestige.meta[d.id] || 0) * d.effectValue;
      }
    }
    return total;
  };

  const getClickMult = () =>
    1 + sumUpgrade('clickMult') + metaBonus('clickMult');
  const getGps = () => {
    const base = (sumUpgrade('goldPerSec') + metaBonus('goldPerSec')) * state.prestige.multiplier;
    const thr = balance.idleCpsThreshold ?? 0.25;
    const mult = balance.idleGpsMult ?? 1;
    // Idle-only GPS bonus (mirrors GameScene computeGoldPerSec).
    if (clicksPerSec <= thr && mult > 1) return base * mult;
    return base;
  };
  const getAllyDmgMult = () => 1 + sumUpgrade('allyDamageMult');
  const getSpawnBonus = () => sumUpgrade('spawnRate');
  const getCrit = () => Math.min(balance.critChanceCap, sumUpgrade('critChance'));
  const getTongue = () => sumUpgrade('tonguePower');
  const getKillGoldMult = () => 1 + sumUpgrade('killGoldMult');
  const prestigeMult = () => state.prestige.multiplier;

  const upgradeCost = (id) => {
    const d = upgrades.find((u) => u.id === id);
    if (!d) return 1e12;
    return Math.floor(d.baseCost * Math.pow(d.costGrowth, upgradeLevel(id)));
  };
  const allyCost = (id) => {
    const d = allies.find((a) => a.id === id);
    if (!d || d.baseCost <= 0) return 1e12;
    return Math.floor(d.baseCost * Math.pow(1.45, allyCount(id)));
  };

  let killCount = 0;
  let current = null;
  let respawnTimer = 0;
  let heroTimer = 0;
  const allyTimers = {};
  for (const a of allies) allyTimers[a.id] = 0;
  let gpsAcc = 0;
  let clickAcc = 0;
  let kills = 0;
  let bosses = 0;
  let buys = 0;
  const milestones = [];

  function scaleStats(def) {
    const scale = Math.sqrt(Math.max(1, prestigeMult()));
    return {
      hp: Math.max(1, Math.floor(def.hp * scale)),
      gold: Math.max(1, Math.floor(def.gold * scale)),
    };
  }

  function pickMob() {
    const bossesDefs = mobs.filter((d) => d.isBoss);
    const bossEvery = bossesDefs[0]?.bossEvery || 4;
    if (killCount > 0 && killCount % bossEvery === 0 && bossesDefs.length) {
      return bossesDefs[0];
    }
    const lg = state.lifetimeGold;
    const pool = mobs.filter((d) => !d.isBoss && lg >= (d.minLifetimeGold || 0));
    const use = pool.length ? pool : mobs.filter((d) => !d.isBoss);
    const total = use.reduce((s, m) => s + Math.max(1, m.weight || 1), 0);
    let roll = rng() * total;
    for (const m of use) {
      roll -= Math.max(1, m.weight || 1);
      if (roll <= 0) return m;
    }
    return use[use.length - 1];
  }

  function spawnMob() {
    const def = pickMob();
    const stats = scaleStats(def);
    current = {
      def,
      hp: stats.hp,
      maxHp: stats.hp,
      goldValue: stats.gold,
      isBoss: !!def.isBoss,
    };
  }

  function awardKill() {
    if (!current) return;
    let gold = current.goldValue;
    gold = Math.floor(gold * getKillGoldMult() * prestigeMult());
    state.gold += gold;
    state.lifetimeGold += gold;
    kills += 1;
    if (current.isBoss) bosses += 1;
    killCount += 1;
    current = null;
    const delayMs = Math.max(
      120,
      Math.floor(balance.mobRespawnDelayMs * (1 - Math.min(0.6, getSpawnBonus())))
    );
    respawnTimer = delayMs / 1000;
  }

  function damageMob(amount) {
    if (!current) return;
    current.hp -= amount;
    if (current.hp <= 0) awardKill();
  }

  function tryCrit(base) {
    if (rng() < getCrit()) return Math.floor(base * balance.critMultiplier);
    return base;
  }

  function heroHit() {
    if (!current) return;
    const dmgMult = getAllyDmgMult();
    let damage = Math.max(
      1,
      Math.floor(balance.baseHeroDamage * dmgMult * prestigeMult())
    );
    damage = Math.max(1, tryCrit(damage));
    damageMob(damage);
  }

  function allyHits(dt) {
    for (const def of allies) {
      if (def.id === 'frog') continue; // frog identity = hero tongue in GameScene
      const count = allyCount(def.id);
      if (count <= 0) continue;
      const cadence = Math.max(0.35, def.attackSpeed);
      allyTimers[def.id] += dt;
      while (allyTimers[def.id] >= cadence) {
        allyTimers[def.id] -= cadence;
        if (!current) break;
        let dmg = def.baseAttack * count * getAllyDmgMult() * prestigeMult();
        if (current.isBoss && def.bossBonus) dmg *= 1 + def.bossBonus;
        if (rng() < getCrit()) dmg *= balance.critMultiplier;
        dmg = Math.max(1, Math.floor(dmg));
        damageMob(dmg);
      }
    }
  }

  function doClick() {
    const softScale = clickIncomeScale(
      clicksPerSec,
      balance.clickSoftCapCps ?? 2,
      balance.clickSoftCapFactor ?? 1
    );
    // Click gold (area click)
    const mult = getClickMult() * prestigeMult();
    let amount = Math.max(1, Math.floor(balance.baseClickGold * mult * softScale));
    amount = Math.max(1, tryCrit(amount));
    state.gold += amount;
    state.lifetimeGold += amount;

    // Mob click uses baseHeroDamage + tongue * clickMult (GameScene pointerdown on mob)
    if (current) {
      const tongue = getTongue();
      const base = balance.baseHeroDamage + tongue;
      let dmg = Math.max(1, Math.floor(base * getClickMult() * softScale));
      dmg = Math.max(1, tryCrit(dmg));
      damageMob(dmg);
    } else {
      // Area click tongue chip only when tonguePower > 0
      const tongue = getTongue();
      if (tongue > 0 && current) damageMob(Math.max(1, Math.floor(tongue * softScale)));
    }
  }

  /** Greedy: buy cheapest affordable upgrade/ally with positive combat/econ value. */
  function buyPriority() {
    const candidates = [];
    for (const u of upgrades) {
      // Prefer combat/income early; offlineRate is lower priority for first prestige
      const cost = upgradeCost(u.id);
      if (cost > state.gold) continue;
      let score = cost;
      if (u.effectType === 'offlineRate') score *= 3; // deprioritize
      candidates.push({ kind: 'upgrade', id: u.id, cost, score });
    }
    for (const a of allies) {
      if (a.baseCost <= 0) continue;
      const unlock = a.unlockLifetimeGold || 0;
      if (state.lifetimeGold < unlock) continue;
      const cost = allyCost(a.id);
      if (cost > state.gold) continue;
      // Prefer allies slightly (score = cost * 0.9)
      candidates.push({ kind: 'ally', id: a.id, cost, score: cost * 0.9 });
    }
    if (!candidates.length) return false;
    candidates.sort((a, b) => a.score - b.score);
    const pick = candidates[0];
    state.gold -= pick.cost;
    if (pick.kind === 'upgrade') {
      state.upgrades[pick.id] = upgradeLevel(pick.id) + 1;
    } else {
      state.allies[pick.id] = allyCount(pick.id) + 1;
    }
    buys += 1;
    return true;
  }

  function maybeMilestone(t, label) {
    milestones.push({
      t: Math.round(t * 10) / 10,
      label,
      gold: Math.floor(state.gold),
      lg: Math.floor(state.lifetimeGold),
      kills,
      bosses,
      buys,
      upgrades: { ...state.upgrades },
      allies: { ...state.allies },
      gps: Math.round(getGps() * 100) / 100,
    });
  }

  spawnMob();

  const dt = 1 / opts.ticksPerSec;
  const maxT = opts.maxMin * 60;
  let t = 0;
  let prestigeAt = null;
  const lgTargets = [100, 500, 1000, 2500, 5000, 7500, 10000, 15000, 20000, 30000];
  let nextLgIdx = 0;

  while (t < maxT) {
    // Respawn
    if (!current) {
      respawnTimer -= dt;
      if (respawnTimer <= 0) spawnMob();
    }

    // Hero tongue cadence
    heroTimer += dt;
    const heroInterval = balance.heroAttackIntervalMs / 1000;
    while (heroTimer >= heroInterval) {
      heroTimer -= heroInterval;
      heroHit();
    }

    allyHits(dt);

    // GPS
    const gps = getGps();
    if (gps > 0) {
      gpsAcc += gps * dt;
      if (gpsAcc >= 1) {
        const add = Math.floor(gpsAcc);
        gpsAcc -= add;
        state.gold += add;
        state.lifetimeGold += add;
      }
    }

    // Clicks
    if (clicksPerSec > 0) {
      clickAcc += clicksPerSec * dt;
      while (clickAcc >= 1) {
        clickAcc -= 1;
        doClick();
      }
    }

    // Buy as often as affordable (up to a few per tick)
    for (let i = 0; i < 4; i++) {
      if (!buyPriority()) break;
    }

    t += dt;

    while (nextLgIdx < lgTargets.length && state.lifetimeGold >= lgTargets[nextLgIdx]) {
      maybeMilestone(t, `LG>=${lgTargets[nextLgIdx]}`);
      nextLgIdx += 1;
    }

    if (
      prestigeAt === null &&
      state.lifetimeGold >= balance.prestigeMinLifetimeGold
    ) {
      prestigeAt = t;
      maybeMilestone(t, 'PRESTIGE_READY');
      break;
    }
  }

  const shards =
    prestigeAt !== null
      ? Math.max(1, Math.floor(state.lifetimeGold / balance.lifetimeGoldPerShard))
      : 0;

  return {
    profile: clicksPerSec > 0 ? `active_${clicksPerSec}cps` : 'idle',
    seed: opts.seed,
    prestigeMinLifetimeGold: balance.prestigeMinLifetimeGold,
    lifetimeGoldPerShard: balance.lifetimeGoldPerShard,
    prestigeAtSec: prestigeAt,
    prestigeAtMin: prestigeAt !== null ? Math.round((prestigeAt / 60) * 100) / 100 : null,
    shardsPreview: shards,
    final: {
      gold: Math.floor(state.gold),
      lifetimeGold: Math.floor(state.lifetimeGold),
      kills,
      bosses,
      buys,
      upgrades: { ...state.upgrades },
      allies: { ...state.allies },
      gps: Math.round(getGps() * 100) / 100,
    },
    milestones,
    balanceSnapshot: {
      prestigeMinLifetimeGold: balance.prestigeMinLifetimeGold,
      lifetimeGoldPerShard: balance.lifetimeGoldPerShard,
      multPerShard: balance.multPerShard,
      baseClickGold: balance.baseClickGold,
      baseHeroDamage: balance.baseHeroDamage,
      heroAttackIntervalMs: balance.heroAttackIntervalMs,
      mobRespawnDelayMs: balance.mobRespawnDelayMs,
    },
  };
}

function formatReport(r) {
  const lines = [];
  lines.push(`Profile: ${r.profile}  seed=${r.seed}`);
  lines.push(
    `Threshold: LG>=${r.prestigeMinLifetimeGold}  shardDiv=${r.lifetimeGoldPerShard}`
  );
  if (r.prestigeAtMin !== null) {
    lines.push(
      `FIRST PRESTIGE: ${r.prestigeAtMin} min (${Math.round(r.prestigeAtSec)}s)  shards≈${r.shardsPreview}`
    );
  } else {
    lines.push(`FIRST PRESTIGE: NOT REACHED within run`);
  }
  lines.push(
    `End: LG=${r.final.lifetimeGold} gold=${r.final.gold} kills=${r.final.kills} bosses=${r.final.bosses} buys=${r.final.buys} gps=${r.final.gps}`
  );
  lines.push(`Upgrades: ${JSON.stringify(r.final.upgrades)}`);
  lines.push(`Allies: ${JSON.stringify(r.final.allies)}`);
  lines.push('Milestones:');
  for (const m of r.milestones) {
    lines.push(
      `  t=${m.t}s (${(m.t / 60).toFixed(2)}m) ${m.label} LG=${m.lg} gold=${m.gold} kills=${m.kills}`
    );
  }
  return lines.join('\n');
}

const args = parseArgs(process.argv.slice(2));
const profiles = [
  { ...args, clicks: args.clicks },
  { ...args, clicks: 0 },
  { ...args, clicks: 1 },
  { ...args, clicks: 3 },
];

// Deduplicate by clicks
const seen = new Set();
const unique = [];
for (const p of profiles) {
  if (seen.has(p.clicks)) continue;
  seen.add(p.clicks);
  unique.push(p);
}

const results = unique.map((p) => createSim(p));
if (args.json) {
  console.log(JSON.stringify(results, null, 2));
} else {
  for (const r of results) {
    console.log(formatReport(r));
    console.log('---');
  }
}


