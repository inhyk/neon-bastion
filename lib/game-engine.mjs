export const MAP_WIDTH = 960;
export const MAP_HEIGHT = 560;
export const TOTAL_WAVES = 10;

export const PATH = Object.freeze([
  Object.freeze({ x: 0, y: 100 }),
  Object.freeze({ x: 160, y: 100 }),
  Object.freeze({ x: 160, y: 250 }),
  Object.freeze({ x: 340, y: 250 }),
  Object.freeze({ x: 340, y: 100 }),
  Object.freeze({ x: 560, y: 100 }),
  Object.freeze({ x: 560, y: 400 }),
  Object.freeze({ x: 760, y: 400 }),
  Object.freeze({ x: 760, y: 220 }),
  Object.freeze({ x: 960, y: 220 }),
]);

export const BUILD_PADS = Object.freeze([
  Object.freeze({ id: "pad-1", x: 78, y: 182 }),
  Object.freeze({ id: "pad-2", x: 245, y: 174 }),
  Object.freeze({ id: "pad-3", x: 255, y: 334 }),
  Object.freeze({ id: "pad-4", x: 420, y: 178 }),
  Object.freeze({ id: "pad-5", x: 462, y: 45 }),
  Object.freeze({ id: "pad-6", x: 650, y: 158 }),
  Object.freeze({ id: "pad-7", x: 474, y: 335 }),
  Object.freeze({ id: "pad-8", x: 650, y: 485 }),
  Object.freeze({ id: "pad-9", x: 700, y: 315 }),
  Object.freeze({ id: "pad-10", x: 842, y: 330 }),
  Object.freeze({ id: "pad-11", x: 850, y: 148 }),
  Object.freeze({ id: "pad-12", x: 642, y: 285 }),
]);

export const TOWER_TYPES = Object.freeze({
  pulse: Object.freeze({
    type: "pulse",
    name: "Pulse",
    description: "Fast, reliable single-target fire.",
    cost: 90,
    maxLevel: 3,
    upgradeCosts: Object.freeze([63, 90]),
    damage: 20,
    damageScale: 1.55,
    range: 145,
    rangePerLevel: 10,
    fireRate: 2.2,
    projectileSpeed: 620,
    color: "#4de8ff",
    accent: "#d8fbff",
  }),
  frost: Object.freeze({
    type: "frost",
    name: "Frost",
    description: "Chilling bolts slow enemies they hit.",
    cost: 120,
    maxLevel: 3,
    upgradeCosts: Object.freeze([84, 120]),
    damage: 10,
    damageScale: 1.55,
    range: 138,
    rangePerLevel: 10,
    fireRate: 1.05,
    projectileSpeed: 470,
    slowMultiplier: 0.52,
    slowDuration: 1.8,
    color: "#8ba7ff",
    accent: "#e0e6ff",
  }),
  cannon: Object.freeze({
    type: "cannon",
    name: "Cannon",
    description: "Heavy shells damage enemies in an area.",
    cost: 165,
    maxLevel: 3,
    upgradeCosts: Object.freeze([116, 165]),
    damage: 58,
    damageScale: 1.55,
    range: 165,
    rangePerLevel: 12,
    fireRate: 0.62,
    projectileSpeed: 350,
    splashRadius: 60,
    color: "#ff9b4a",
    accent: "#ffe1bd",
  }),
  arc: Object.freeze({
    type: "arc",
    name: "Arc",
    description: "Lightning jumps between nearby enemies.",
    cost: 190,
    maxLevel: 3,
    upgradeCosts: Object.freeze([133, 190]),
    damage: 30,
    damageScale: 1.55,
    range: 155,
    rangePerLevel: 11,
    fireRate: 0.9,
    projectileSpeed: 0,
    chainCount: 3,
    chainRange: 112,
    chainFalloff: 0.72,
    color: "#c875ff",
    accent: "#f0d7ff",
  }),
});

export const ENEMY_TYPES = Object.freeze({
  grunt: Object.freeze({
    type: "grunt",
    name: "Drone",
    hp: 72,
    shield: 0,
    speed: 58,
    reward: 12,
    leakDamage: 1,
    radius: 12,
    color: "#ff557d",
  }),
  basic: Object.freeze({
    type: "basic",
    name: "Drone",
    hp: 72,
    shield: 0,
    speed: 58,
    reward: 12,
    leakDamage: 1,
    radius: 12,
    color: "#ff557d",
  }),
  runner: Object.freeze({
    type: "runner",
    name: "Runner",
    hp: 48,
    shield: 0,
    speed: 104,
    reward: 13,
    leakDamage: 1,
    radius: 10,
    color: "#ffd15c",
  }),
  tank: Object.freeze({
    type: "tank",
    name: "Tank",
    hp: 280,
    shield: 0,
    speed: 37,
    reward: 29,
    leakDamage: 2,
    radius: 17,
    color: "#ff875f",
  }),
  shield: Object.freeze({
    type: "shield",
    name: "Aegis",
    hp: 135,
    shield: 110,
    speed: 48,
    reward: 24,
    leakDamage: 1,
    radius: 14,
    color: "#58d7ff",
  }),
  boss: Object.freeze({
    type: "boss",
    name: "Overlord",
    hp: 1800,
    shield: 400,
    speed: 31,
    reward: 200,
    leakDamage: 5,
    radius: 24,
    color: "#d44fff",
  }),
});

const PATH_SEGMENTS = [];
let pathLength = 0;

for (let index = 0; index < PATH.length - 1; index += 1) {
  const from = PATH[index];
  const to = PATH[index + 1];
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const length = Math.hypot(dx, dy);
  PATH_SEGMENTS.push({
    from,
    to,
    dx,
    dy,
    length,
    start: pathLength,
    end: pathLength + length,
  });
  pathLength += length;
}

export const PATH_LENGTH = pathLength;

/**
 * Returns a clamped point on the route for a distance measured in pixels.
 */
export function pointAlongPath(distance) {
  const convertedDistance = Number(distance);
  const numericDistance =
    convertedDistance === Number.POSITIVE_INFINITY
      ? PATH_LENGTH
      : Number.isFinite(convertedDistance)
        ? convertedDistance
        : 0;
  const clampedDistance = Math.max(0, Math.min(PATH_LENGTH, numericDistance));

  for (let index = 0; index < PATH_SEGMENTS.length; index += 1) {
    const segment = PATH_SEGMENTS[index];
    if (clampedDistance <= segment.end || index === PATH_SEGMENTS.length - 1) {
      const localDistance = clampedDistance - segment.start;
      const progress =
        segment.length === 0
          ? 0
          : Math.max(0, Math.min(1, localDistance / segment.length));
      return {
        x: segment.from.x + segment.dx * progress,
        y: segment.from.y + segment.dy * progress,
        angle: Math.atan2(segment.dy, segment.dx),
        segment: index,
        progress,
        distance: clampedDistance,
        totalDistance: PATH_LENGTH,
      };
    }
  }

  const end = PATH[PATH.length - 1];
  return {
    x: end.x,
    y: end.y,
    angle: 0,
    segment: PATH_SEGMENTS.length - 1,
    progress: 1,
    distance: PATH_LENGTH,
    totalDistance: PATH_LENGTH,
  };
}

function repeated(type, count) {
  return Array.from({ length: count }, () => type);
}

const WAVE_PATTERNS = Object.freeze([
  Object.freeze(repeated("grunt", 8)),
  Object.freeze([
    ...repeated("grunt", 4),
    "runner",
    ...repeated("grunt", 3),
    "runner",
    ...repeated("grunt", 2),
    "runner",
  ]),
  Object.freeze([
    ...repeated("runner", 2),
    ...repeated("grunt", 4),
    "runner",
    ...repeated("grunt", 3),
    ...repeated("runner", 3),
    "grunt",
  ]),
  Object.freeze([
    "tank",
    ...repeated("grunt", 3),
    ...repeated("runner", 2),
    "tank",
    ...repeated("grunt", 4),
    ...repeated("runner", 3),
    "tank",
    "grunt",
  ]),
  Object.freeze([
    "shield",
    ...repeated("grunt", 3),
    ...repeated("runner", 3),
    "tank",
    "shield",
    ...repeated("grunt", 3),
    ...repeated("runner", 3),
    "tank",
    "shield",
    "grunt",
  ]),
  Object.freeze([
    "tank",
    "shield",
    ...repeated("runner", 4),
    ...repeated("grunt", 3),
    "tank",
    "shield",
    ...repeated("runner", 3),
    ...repeated("grunt", 2),
    "tank",
    "shield",
    ...repeated("runner", 2),
  ]),
  Object.freeze([
    "shield",
    ...repeated("runner", 3),
    "tank",
    ...repeated("grunt", 3),
    "shield",
    ...repeated("runner", 4),
    "tank",
    ...repeated("grunt", 2),
    "shield",
    ...repeated("runner", 3),
    ...repeated("tank", 2),
  ]),
  Object.freeze([
    ...repeated("runner", 3),
    "shield",
    "tank",
    ...repeated("runner", 3),
    ...repeated("shield", 2),
    ...repeated("tank", 2),
    ...repeated("grunt", 3),
    ...repeated("runner", 4),
    ...repeated("shield", 2),
    ...repeated("tank", 2),
  ]),
  Object.freeze([
    "tank",
    "shield",
    ...repeated("runner", 4),
    ...repeated("tank", 2),
    ...repeated("shield", 2),
    ...repeated("grunt", 3),
    ...repeated("runner", 4),
    ...repeated("tank", 3),
    ...repeated("shield", 3),
    ...repeated("runner", 3),
  ]),
  Object.freeze([
    "shield",
    ...repeated("runner", 3),
    ...repeated("tank", 2),
    ...repeated("shield", 2),
    ...repeated("grunt", 3),
    ...repeated("runner", 4),
    ...repeated("tank", 3),
    ...repeated("shield", 3),
    ...repeated("runner", 4),
    ...repeated("tank", 2),
    "boss",
  ]),
]);

const SPAWN_SPACING = Object.freeze({
  basic: 0.76,
  grunt: 0.76,
  runner: 0.52,
  tank: 1.05,
  shield: 0.9,
  boss: 1.8,
});

function rounded(value, places = 3) {
  const factor = 10 ** places;
  return Math.round(value * factor) / factor;
}

/**
 * Produces a fresh, deterministic spawn manifest for a 1-based wave number.
 */
export function createWave(wave) {
  const waveNumber = Number(wave);
  if (
    !Number.isInteger(waveNumber) ||
    waveNumber < 1 ||
    waveNumber > TOTAL_WAVES
  ) {
    return [];
  }

  const pattern = WAVE_PATTERNS[waveNumber - 1];
  const hpScale = 1 + (waveNumber - 1) * 0.18;
  const speedScale = 1 + Math.min(0.15, (waveNumber - 1) * 0.018);
  const rewardScale = 1 + (waveNumber - 1) * 0.045;
  let spawnAt = 0;

  return pattern.map((type, index) => {
    const base = ENEMY_TYPES[type];
    const delay = index === 0 ? 0 : SPAWN_SPACING[type];
    spawnAt += delay;
    const hp = Math.round(base.hp * hpScale);
    const shield = Math.round(base.shield * hpScale);

    return {
      index,
      type,
      delay,
      spawnAt: rounded(spawnAt),
      hp,
      maxHp: hp,
      shield,
      maxShield: shield,
      speed: rounded(base.speed * speedScale),
      reward: Math.round(base.reward * rewardScale),
      leakDamage: base.leakDamage,
      radius: base.radius,
      color: base.color,
    };
  });
}

const DEFAULT_GOLD = 500;
const DEFAULT_LIVES = 20;
const MAX_FRAME_DT = 0.25;
const MAX_SUBSTEP = 1 / 60;
const SELL_REFUND_RATE = 0.7;
const VALID_TARGET_MODES = new Set([
  "first",
  "last",
  "strong",
  "weak",
  "nearest",
]);

const TARGET_MODE_ALIASES = Object.freeze({
  strongest: "strong",
  weakest: "weak",
  close: "nearest",
  closest: "nearest",
});

function cloneData(value) {
  return JSON.parse(JSON.stringify(value));
}

function distanceSquared(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return dx * dx + dy * dy;
}

function compareIds(a, b) {
  return String(a.id).localeCompare(String(b.id), undefined, {
    numeric: true,
  });
}

function towerStats(config, level) {
  const levelIndex = level - 1;
  const damageMultiplier = 1 + levelIndex * 0.55;
  const rangeMultiplier = 1 + levelIndex * 0.07;
  const fireRateMultiplier = 1 + levelIndex * 0.12;

  return {
    damage: rounded(config.damage * damageMultiplier),
    range: rounded(config.range * rangeMultiplier),
    fireRate: rounded(config.fireRate * fireRateMultiplier),
    fireInterval: rounded(1 / (config.fireRate * fireRateMultiplier), 6),
    projectileSpeed: config.projectileSpeed,
    splashRadius: config.splashRadius
      ? rounded(config.splashRadius * (1 + levelIndex * 0.1))
      : 0,
    slowMultiplier: config.slowMultiplier
      ? Math.max(0.3, rounded(config.slowMultiplier - levelIndex * 0.06))
      : 1,
    slowDuration: config.slowDuration
      ? rounded(config.slowDuration * (1 + levelIndex * 0.16))
      : 0,
    chainCount: config.chainCount
      ? config.chainCount + Math.floor((level - 1 + 1) / 2)
      : 0,
    chainRange: config.chainRange
      ? rounded(config.chainRange * (1 + levelIndex * 0.08))
      : 0,
    chainFalloff: config.chainFalloff ?? 1,
  };
}

function actionResult(ok, payload = {}) {
  return { ok, ...payload };
}

export class GameEngine {
  constructor(options = {}) {
    this.options = {
      startingGold:
        Number.isFinite(options.startingGold) && options.startingGold >= 0
          ? Math.floor(options.startingGold)
          : DEFAULT_GOLD,
      startingLives:
        Number.isFinite(options.startingLives) && options.startingLives > 0
          ? Math.floor(options.startingLives)
          : DEFAULT_LIVES,
    };
    this.reset();
  }

  reset() {
    this.state = {
      gold: this.options.startingGold,
      lives: this.options.startingLives,
      wave: 0,
      status: "planning",
      speed: 1,
      paused: false,
      towers: [],
      enemies: [],
      projectiles: [],
      effects: [],
      selectedTowerId: null,
      score: 0,
      time: 0,
    };

    this._events = [];
    this._spawnQueue = [];
    this._spawnIndex = 0;
    this._waveElapsed = 0;
    this._waveResolved = false;
    this._waveTotal = 0;
    this._nextTowerId = 1;
    this._nextEnemyId = 1;
    this._nextProjectileId = 1;
    this._nextEffectId = 1;
    return this.snapshot();
  }

  get gold() {
    return this.state.gold;
  }

  get lives() {
    return this.state.lives;
  }

  get wave() {
    return this.state.wave;
  }

  get status() {
    return this.state.status;
  }

  get speed() {
    return this.state.speed;
  }

  get paused() {
    return this.state.paused;
  }

  get towers() {
    return this.state.towers;
  }

  get enemies() {
    return this.state.enemies;
  }

  get projectiles() {
    return this.state.projectiles;
  }

  get effects() {
    return this.state.effects;
  }

  get selectedTowerId() {
    return this.state.selectedTowerId;
  }

  get score() {
    return this.state.score;
  }

  get spawnQueue() {
    return this._spawnQueue.slice(this._spawnIndex);
  }

  snapshot() {
    return cloneData({
      ...this.state,
      pendingEnemies: Math.max(0, this._waveTotal - this._spawnIndex),
      waveTotal: this._waveTotal,
      spawnedEnemies: this._spawnIndex,
      pathLength: PATH_LENGTH,
    });
  }

  startWave() {
    if (
      this.state.status !== "planning" ||
      this.state.wave >= TOTAL_WAVES
    ) {
      return false;
    }

    this.state.wave += 1;
    this.state.status = "wave";
    this.state.paused = false;
    this._spawnQueue = createWave(this.state.wave);
    this._spawnIndex = 0;
    this._waveElapsed = 0;
    this._waveResolved = false;
    this._waveTotal = this._spawnQueue.length;
    this._emit("wave-start", {
      wave: this.state.wave,
      totalEnemies: this._waveTotal,
    });
    this._spawnDueEnemies();
    return true;
  }

  update(dt) {
    const numericDt = Number(dt);
    if (
      !Number.isFinite(numericDt) ||
      numericDt <= 0 ||
      this.state.paused ||
      this.state.status === "victory" ||
      this.state.status === "defeat"
    ) {
      return this.state;
    }

    const clampedDt = Math.min(numericDt, MAX_FRAME_DT);
    let remaining = clampedDt * this.state.speed;

    while (remaining > 1e-8) {
      const step = Math.min(MAX_SUBSTEP, remaining);
      this._step(step);
      remaining -= step;
      if (this.state.status === "defeat") {
        break;
      }
    }

    return this.state;
  }

  buildTower(type, padId) {
    const config = TOWER_TYPES[type];
    if (!config) {
      return this._reject("build", "invalid-tower", { type, padId });
    }
    if (this.state.status === "victory" || this.state.status === "defeat") {
      return this._reject("build", "terminal", { type, padId });
    }

    const pad = BUILD_PADS.find((candidate) => candidate.id === padId);
    if (!pad) {
      return this._reject("build", "invalid-pad", { type, padId });
    }
    if (this.state.towers.some((tower) => tower.padId === pad.id)) {
      return this._reject("build", "occupied", { type, padId });
    }
    if (this.state.gold < config.cost) {
      return this._reject("build", "not-enough-gold", {
        type,
        padId,
        required: config.cost,
      });
    }

    const stats = towerStats(config, 1);
    const tower = {
      id: `tower-${this._nextTowerId}`,
      type,
      name: config.name,
      padId: pad.id,
      x: pad.x,
      y: pad.y,
      level: 1,
      maxLevel: config.maxLevel,
      targetMode: "first",
      cooldown: 0,
      spent: config.cost,
      sellValue: Math.floor(config.cost * SELL_REFUND_RATE),
      upgradeCost: config.upgradeCosts[0] ?? null,
      color: config.color,
      accent: config.accent,
      ...stats,
    };
    this._nextTowerId += 1;
    this.state.gold -= config.cost;
    this.state.towers.push(tower);
    this._emit("build", {
      towerId: tower.id,
      towerType: tower.type,
      padId: tower.padId,
      cost: config.cost,
    });

    return actionResult(true, { tower: cloneData(tower), ...cloneData(tower) });
  }

  getTower(id) {
    return this.state.towers.find((tower) => tower.id === id) ?? null;
  }

  upgradeTower(id) {
    const tower = this.getTower(id);
    if (!tower) {
      return this._reject("upgrade", "tower-not-found", { towerId: id });
    }
    if (this.state.status === "victory" || this.state.status === "defeat") {
      return this._reject("upgrade", "terminal", { towerId: id });
    }

    const config = TOWER_TYPES[tower.type];
    if (tower.level >= config.maxLevel) {
      return this._reject("upgrade", "max-level", { towerId: id });
    }

    const cost = config.upgradeCosts[tower.level - 1];
    if (this.state.gold < cost) {
      return this._reject("upgrade", "not-enough-gold", {
        towerId: id,
        required: cost,
      });
    }

    this.state.gold -= cost;
    tower.level += 1;
    tower.spent += cost;
    Object.assign(tower, towerStats(config, tower.level));
    tower.sellValue = Math.floor(tower.spent * SELL_REFUND_RATE);
    tower.upgradeCost = config.upgradeCosts[tower.level - 1] ?? null;
    tower.cooldown = Math.min(tower.cooldown, tower.fireInterval);
    this._emit("upgrade", {
      towerId: tower.id,
      level: tower.level,
      cost,
    });

    return actionResult(true, {
      tower: cloneData(tower),
      cost,
      ...cloneData(tower),
    });
  }

  sellTower(id) {
    const towerIndex = this.state.towers.findIndex((tower) => tower.id === id);
    if (towerIndex < 0) {
      return this._reject("sell", "tower-not-found", { towerId: id });
    }
    if (this.state.status === "victory" || this.state.status === "defeat") {
      return this._reject("sell", "terminal", { towerId: id });
    }

    const [tower] = this.state.towers.splice(towerIndex, 1);
    const refund = Math.floor(tower.spent * SELL_REFUND_RATE);
    this.state.gold += refund;
    this.state.projectiles = this.state.projectiles.filter(
      (projectile) => projectile.sourceTowerId !== tower.id,
    );
    if (this.state.selectedTowerId === tower.id) {
      this.state.selectedTowerId = null;
    }
    this._emit("sell", {
      towerId: tower.id,
      padId: tower.padId,
      refund,
    });

    return actionResult(true, {
      tower: cloneData(tower),
      refund,
      ...cloneData(tower),
    });
  }

  setTargetMode(id, mode) {
    const tower = this.getTower(id);
    if (!tower) {
      return this._reject("target", "tower-not-found", { towerId: id });
    }

    const normalizedMode =
      TARGET_MODE_ALIASES[String(mode).toLowerCase()] ??
      String(mode).toLowerCase();
    if (!VALID_TARGET_MODES.has(normalizedMode)) {
      return this._reject("target", "invalid-target-mode", {
        towerId: id,
        mode,
      });
    }

    tower.targetMode = normalizedMode;
    this._emit("targetModeChanged", {
      towerId: tower.id,
      mode: normalizedMode,
    });
    return actionResult(true, { towerId: tower.id, mode: normalizedMode });
  }

  togglePause() {
    if (this.state.status === "victory" || this.state.status === "defeat") {
      return this.state.paused;
    }
    this.state.paused = !this.state.paused;
    this._emit("pauseChanged", { paused: this.state.paused });
    return this.state.paused;
  }

  setSpeed(speed) {
    const numericSpeed = Number(speed);
    if (!Number.isFinite(numericSpeed) || numericSpeed < 0.5 || numericSpeed > 4) {
      return false;
    }
    this.state.speed = numericSpeed;
    this._emit("speedChanged", { speed: numericSpeed });
    return numericSpeed;
  }

  selectTower(id) {
    if (id === null) {
      this.state.selectedTowerId = null;
      return true;
    }
    if (!this.getTower(id)) {
      return false;
    }
    this.state.selectedTowerId = id;
    return true;
  }

  drainEvents() {
    const events = cloneData(this._events);
    this._events.length = 0;
    return events;
  }

  /**
   * Applies direct damage for tests, debug controls, and non-projectile hazards.
   */
  damageEnemy(enemyId, amount, source = {}) {
    const enemy = this.state.enemies.find(
      (candidate) => candidate.id === enemyId,
    );
    if (!enemy) {
      return actionResult(false, { reason: "enemy-not-found" });
    }
    return actionResult(true, this._applyDamage(enemy, amount, source));
  }

  _step(dt) {
    this.state.time += dt;
    this._updateEffects(dt);

    if (this.state.status !== "wave") {
      return;
    }

    this._waveElapsed += dt;
    this._spawnDueEnemies();
    this._moveEnemies(dt);

    if (this.state.status === "defeat") {
      return;
    }

    this._updateTowers(dt);
    this._updateProjectiles(dt);
    this.state.enemies = this.state.enemies.filter((enemy) => enemy.alive);
    this.state.projectiles = this.state.projectiles.filter(
      (projectile) => projectile.alive,
    );

    if (
      this._spawnIndex >= this._spawnQueue.length &&
      this.state.enemies.length === 0
    ) {
      this._resolveWave();
    }
  }

  _spawnDueEnemies() {
    while (
      this._spawnIndex < this._spawnQueue.length &&
      this._spawnQueue[this._spawnIndex].spawnAt <=
        this._waveElapsed + 1e-8
    ) {
      const manifest = this._spawnQueue[this._spawnIndex];
      this._spawnEnemy(manifest);
      this._spawnIndex += 1;
    }
  }

  _spawnEnemy(manifest) {
    const start = pointAlongPath(0);
    const enemy = {
      id: `enemy-${this._nextEnemyId}`,
      type: manifest.type,
      x: start.x,
      y: start.y,
      angle: start.angle,
      distance: 0,
      hp: manifest.hp,
      maxHp: manifest.maxHp,
      shield: manifest.shield,
      maxShield: manifest.maxShield,
      speed: manifest.speed,
      reward: manifest.reward,
      leakDamage: manifest.leakDamage,
      radius: manifest.radius,
      color: manifest.color,
      slowMultiplier: 1,
      slowTimer: 0,
      alive: true,
      rewardGranted: false,
    };
    this._nextEnemyId += 1;
    this.state.enemies.push(enemy);
    this._emit("enemySpawned", {
      enemyId: enemy.id,
      enemyType: enemy.type,
      wave: this.state.wave,
    });
    return enemy;
  }

  _moveEnemies(dt) {
    for (const enemy of this.state.enemies) {
      if (!enemy.alive) {
        continue;
      }

      const movementMultiplier =
        enemy.slowTimer > 0 ? enemy.slowMultiplier : 1;
      enemy.distance += enemy.speed * movementMultiplier * dt;
      enemy.slowTimer = Math.max(0, enemy.slowTimer - dt);
      if (enemy.slowTimer === 0) {
        enemy.slowMultiplier = 1;
      }

      if (enemy.distance >= PATH_LENGTH) {
        enemy.distance = PATH_LENGTH;
        const end = pointAlongPath(PATH_LENGTH);
        enemy.x = end.x;
        enemy.y = end.y;
        enemy.angle = end.angle;
        enemy.alive = false;
        this.state.lives = Math.max(0, this.state.lives - enemy.leakDamage);
        this._emit("leak", {
          enemyId: enemy.id,
          enemyType: enemy.type,
          damage: enemy.leakDamage,
          lives: this.state.lives,
        });
        if (this.state.lives <= 0) {
          this.state.enemies = this.state.enemies.filter(
            (candidate) => candidate.alive,
          );
          this._defeat();
          return;
        }
        continue;
      }

      const point = pointAlongPath(enemy.distance);
      enemy.x = point.x;
      enemy.y = point.y;
      enemy.angle = point.angle;
    }
  }

  _updateTowers(dt) {
    for (const tower of this.state.towers) {
      tower.cooldown = Math.max(-MAX_SUBSTEP, tower.cooldown - dt);
      if (tower.cooldown > 0) {
        continue;
      }

      const target = this._acquireTarget(tower);
      if (!target) {
        tower.cooldown = 0;
        continue;
      }

      this._fireTower(tower, target);
      tower.cooldown = tower.fireInterval;
    }
  }

  _acquireTarget(tower) {
    const rangeSquared = tower.range * tower.range;
    const candidates = this.state.enemies.filter(
      (enemy) =>
        enemy.alive && distanceSquared(tower, enemy) <= rangeSquared,
    );
    if (candidates.length === 0) {
      return null;
    }

    candidates.sort((a, b) => {
      switch (tower.targetMode) {
        case "last":
          return a.distance - b.distance || compareIds(a, b);
        case "strong":
          return (
            b.hp + b.shield - (a.hp + a.shield) ||
            b.distance - a.distance ||
            compareIds(a, b)
          );
        case "weak":
          return (
            a.hp + a.shield - (b.hp + b.shield) ||
            b.distance - a.distance ||
            compareIds(a, b)
          );
        case "nearest":
          return (
            distanceSquared(tower, a) - distanceSquared(tower, b) ||
            compareIds(a, b)
          );
        case "first":
        default:
          return b.distance - a.distance || compareIds(a, b);
      }
    });

    return candidates[0];
  }

  _fireTower(tower, target) {
    tower.aimAngle = Math.atan2(target.y - tower.y, target.x - tower.x);
    this._emit("towerFired", {
      towerId: tower.id,
      towerType: tower.type,
      targetId: target.id,
    });

    if (tower.type === "arc") {
      this._fireArcTower(tower, target);
      return;
    }

    const config = TOWER_TYPES[tower.type];
    this.state.projectiles.push({
      id: `projectile-${this._nextProjectileId}`,
      type: tower.type,
      sourceTowerId: tower.id,
      targetId: target.id,
      x: tower.x,
      y: tower.y,
      damage: tower.damage,
      speed: tower.projectileSpeed,
      splashRadius: tower.splashRadius,
      slowMultiplier: tower.slowMultiplier,
      slowDuration: tower.slowDuration,
      color: config.accent,
      radius: tower.type === "cannon" ? 5 : 3,
      ttl: 4,
      alive: true,
    });
    this._nextProjectileId += 1;
  }

  _fireArcTower(tower, firstTarget) {
    const targets = [firstTarget];
    let previous = firstTarget;

    while (targets.length < tower.chainCount) {
      const maxDistanceSquared = tower.chainRange * tower.chainRange;
      const next = this.state.enemies
        .filter(
          (enemy) =>
            enemy.alive &&
            !targets.includes(enemy) &&
            distanceSquared(previous, enemy) <= maxDistanceSquared,
        )
        .sort(
          (a, b) =>
            distanceSquared(previous, a) - distanceSquared(previous, b) ||
            b.distance - a.distance ||
            compareIds(a, b),
        )[0];

      if (!next) {
        break;
      }
      targets.push(next);
      previous = next;
    }

    const points = [];
    targets.forEach((enemy, index) => {
      const damage = tower.damage * tower.chainFalloff ** index;
      this._applyDamage(enemy, damage, {
        towerId: tower.id,
        towerType: tower.type,
      });
      points.push({ x: enemy.x, y: enemy.y });
    });
    this._addEffect("arc", {
      x: tower.x,
      y: tower.y,
      points,
      color: TOWER_TYPES.arc.accent,
      ttl: 0.18,
    });
  }

  _updateProjectiles(dt) {
    for (const projectile of this.state.projectiles) {
      if (!projectile.alive) {
        continue;
      }

      projectile.ttl -= dt;
      const target = this.state.enemies.find(
        (enemy) => enemy.id === projectile.targetId && enemy.alive,
      );
      if (!target || projectile.ttl <= 0) {
        projectile.alive = false;
        continue;
      }

      const dx = target.x - projectile.x;
      const dy = target.y - projectile.y;
      const distance = Math.hypot(dx, dy);
      const travelDistance = projectile.speed * dt;

      if (distance <= travelDistance + target.radius) {
        projectile.x = target.x;
        projectile.y = target.y;
        projectile.alive = false;
        this._impactProjectile(projectile, target);
        continue;
      }

      if (distance > 0) {
        projectile.x += (dx / distance) * travelDistance;
        projectile.y += (dy / distance) * travelDistance;
      }
    }
  }

  _impactProjectile(projectile, target) {
    const source = {
      towerId: projectile.sourceTowerId,
      towerType: projectile.type,
    };

    if (projectile.type === "cannon") {
      const radiusSquared = projectile.splashRadius ** 2;
      const targets = this.state.enemies.filter(
        (enemy) =>
          enemy.alive && distanceSquared(target, enemy) <= radiusSquared,
      );
      for (const enemy of targets) {
        this._applyDamage(enemy, projectile.damage, source);
      }
      this._addEffect("blast", {
        x: target.x,
        y: target.y,
        radius: projectile.splashRadius,
        color: TOWER_TYPES.cannon.accent,
        ttl: 0.28,
      });
      return;
    }

    this._applyDamage(target, projectile.damage, source);
    if (projectile.type === "frost" && target.alive) {
      this._applySlow(
        target,
        projectile.slowMultiplier,
        projectile.slowDuration,
      );
    }
    this._addEffect("impact", {
      x: target.x,
      y: target.y,
      radius: projectile.type === "frost" ? 14 : 9,
      color:
        projectile.type === "frost"
          ? TOWER_TYPES.frost.accent
          : TOWER_TYPES.pulse.accent,
      ttl: 0.16,
    });
  }

  _applyDamage(enemy, amount, source = {}) {
    if (!enemy.alive || !Number.isFinite(Number(amount)) || amount <= 0) {
      return {
        applied: 0,
        absorbed: 0,
        hpDamage: 0,
        killed: false,
      };
    }

    let remaining = Number(amount);
    const absorbed = Math.min(enemy.shield, remaining);
    enemy.shield = Math.max(0, enemy.shield - absorbed);
    remaining -= absorbed;
    const hpDamage = Math.min(enemy.hp, remaining);
    enemy.hp = Math.max(0, enemy.hp - hpDamage);
    const applied = absorbed + hpDamage;

    if (absorbed > 0) {
      this._addEffect("shield", {
        x: enemy.x,
        y: enemy.y,
        radius: enemy.radius + 7,
        color: "#8ce9ff",
        ttl: 0.18,
      });
    }

    let killed = false;
    if (enemy.hp <= 0) {
      killed = this._killEnemy(enemy, source);
    }

    this._emit("enemyDamaged", {
      enemyId: enemy.id,
      amount: rounded(applied),
      absorbed: rounded(absorbed),
      hpDamage: rounded(hpDamage),
      hp: rounded(enemy.hp),
      shield: rounded(enemy.shield),
      killed,
      ...source,
    });

    return {
      applied: rounded(applied),
      absorbed: rounded(absorbed),
      hpDamage: rounded(hpDamage),
      killed,
    };
  }

  _applySlow(enemy, multiplier, duration) {
    if (!enemy.alive || multiplier >= 1 || duration <= 0) {
      return;
    }
    enemy.slowMultiplier = Math.min(enemy.slowMultiplier, multiplier);
    enemy.slowTimer = Math.max(enemy.slowTimer, duration);
    this._emit("enemySlowed", {
      enemyId: enemy.id,
      multiplier: enemy.slowMultiplier,
      duration: enemy.slowTimer,
    });
  }

  _killEnemy(enemy, source) {
    if (!enemy.alive) {
      return false;
    }
    enemy.alive = false;
    enemy.hp = 0;
    let reward = 0;
    if (!enemy.rewardGranted) {
      enemy.rewardGranted = true;
      reward = enemy.reward;
      this.state.gold += reward;
      this.state.score += Math.round(
        100 + this.state.wave * 12 + enemy.maxHp + enemy.maxShield,
      );
    }
    this._addEffect("destroy", {
      x: enemy.x,
      y: enemy.y,
      radius: enemy.radius * 1.8,
      color: enemy.color,
      ttl: 0.34,
    });
    this._emit("enemyDestroyed", {
      enemyId: enemy.id,
      enemyType: enemy.type,
      reward,
      ...source,
    });
    return true;
  }

  _resolveWave() {
    if (this._waveResolved || this.state.status !== "wave") {
      return;
    }
    this._waveResolved = true;
    const bonus = 25 + this.state.wave * 8;
    this.state.gold += bonus;
    this.state.score += this.state.wave * 500 + this.state.lives * 10;
    this.state.projectiles = [];

    if (this.state.wave >= TOTAL_WAVES) {
      this.state.status = "victory";
      this.state.paused = false;
      this._emit("victory", {
        wave: this.state.wave,
        bonus,
        gold: this.state.gold,
        lives: this.state.lives,
      });
      return;
    }

    this.state.status = "planning";
    this._emit("wave-complete", {
      wave: this.state.wave,
      bonus,
      gold: this.state.gold,
      lives: this.state.lives,
    });
  }

  _defeat() {
    if (this.state.status === "defeat") {
      return;
    }
    this.state.status = "defeat";
    this.state.paused = false;
    this._spawnQueue = [];
    this._spawnIndex = 0;
    this._waveTotal = 0;
    this.state.projectiles = [];
    this._emit("defeat", { wave: this.state.wave, gold: this.state.gold });
  }

  _updateEffects(dt) {
    for (const effect of this.state.effects) {
      effect.ttl -= dt;
      effect.age += dt;
    }
    this.state.effects = this.state.effects.filter(
      (effect) => effect.ttl > 0,
    );
  }

  _addEffect(type, details) {
    const ttl = details.ttl ?? 0.2;
    this.state.effects.push({
      id: `effect-${this._nextEffectId}`,
      type,
      ...details,
      ttl,
      age: 0,
      duration: ttl,
      maxTtl: ttl,
    });
    this._nextEffectId += 1;
  }

  _emit(type, details = {}) {
    this._events.push({
      type,
      time: rounded(this.state.time),
      ...details,
    });
  }

  _reject(action, reason, details = {}) {
    this._emit("actionRejected", { action, reason, ...details });
    return actionResult(false, { reason, ...details });
  }
}
