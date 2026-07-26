import test from "node:test";
import assert from "node:assert/strict";

import {
  BUILD_PADS,
  ENEMY_TYPES,
  MAP_HEIGHT,
  MAP_WIDTH,
  PATH,
  PATH_LENGTH,
  TOTAL_WAVES,
  TOWER_TYPES,
  GameEngine,
  createWave,
  pointAlongPath,
} from "../lib/game-engine.mjs";

test("map constants and path interpolation are stable and clamped", () => {
  assert.equal(MAP_WIDTH, 960);
  assert.equal(MAP_HEIGHT, 560);
  assert.ok(PATH.length >= 2);
  assert.ok(BUILD_PADS.length >= 8);

  assert.deepEqual(pointAlongPath(-100), {
    x: PATH[0].x,
    y: PATH[0].y,
    angle: 0,
    segment: 0,
    progress: 0,
    distance: 0,
    totalDistance: PATH_LENGTH,
  });

  const firstMidpoint = pointAlongPath(80);
  assert.equal(firstMidpoint.x, 80);
  assert.equal(firstMidpoint.y, 100);
  assert.equal(firstMidpoint.progress, 0.5);

  const turn = pointAlongPath(160 + 75);
  assert.equal(turn.x, 160);
  assert.equal(turn.y, 175);
  assert.equal(turn.segment, 1);

  const end = pointAlongPath(PATH_LENGTH + 10_000);
  assert.equal(end.x, PATH.at(-1).x);
  assert.equal(end.y, PATH.at(-1).y);
  assert.equal(end.distance, PATH_LENGTH);
});

test("wave manifests are deterministic and introduce special enemies", () => {
  assert.equal(TOTAL_WAVES, 10);
  assert.deepEqual(createWave(7), createWave(7));
  assert.deepEqual(createWave(0), []);
  assert.deepEqual(createWave(TOTAL_WAVES + 1), []);

  assert.ok(createWave(2).some((entry) => entry.type === "runner"));
  assert.ok(createWave(4).some((entry) => entry.type === "tank"));
  assert.ok(createWave(5).some((entry) => entry.type === "shield"));
  assert.equal(
    createWave(10).filter((entry) => entry.type === "boss").length,
    1,
  );

  for (let wave = 1; wave <= TOTAL_WAVES; wave += 1) {
    const manifest = createWave(wave);
    assert.ok(manifest.length > 0);
    assert.equal(manifest[0].spawnAt, 0);
    assert.ok(
      manifest.every(
        (entry, index) =>
          ENEMY_TYPES[entry.type] &&
          entry.hp > 0 &&
          entry.spawnAt >= (manifest[index - 1]?.spawnAt ?? 0),
      ),
    );
  }
});

test("building, upgrading, targeting, selecting, and selling preserve economy", () => {
  const engine = new GameEngine();
  const startingGold = engine.state.gold;
  const padId = BUILD_PADS[0].id;
  const buildCost = TOWER_TYPES.pulse.cost;

  const built = engine.buildTower("pulse", padId);
  assert.equal(built.ok, true);
  assert.equal(engine.state.gold, startingGold - buildCost);
  assert.equal(engine.state.towers.length, 1);
  assert.equal(engine.getTower(built.id)?.level, 1);

  assert.equal(engine.selectTower(built.id), true);
  assert.equal(engine.state.selectedTowerId, built.id);
  assert.equal(engine.setTargetMode(built.id, "strong").ok, true);
  assert.equal(engine.getTower(built.id).targetMode, "strong");

  const firstUpgradeCost = TOWER_TYPES.pulse.upgradeCosts[0];
  const oldDamage = engine.getTower(built.id).damage;
  const upgraded = engine.upgradeTower(built.id);
  assert.equal(upgraded.ok, true);
  assert.equal(engine.getTower(built.id).level, 2);
  assert.ok(engine.getTower(built.id).damage > oldDamage);
  assert.equal(
    engine.state.gold,
    startingGold - buildCost - firstUpgradeCost,
  );

  const spent = buildCost + firstUpgradeCost;
  const sold = engine.sellTower(built.id);
  assert.equal(sold.ok, true);
  assert.equal(sold.refund, Math.floor(spent * 0.7));
  assert.equal(engine.state.towers.length, 0);
  assert.equal(engine.state.selectedTowerId, null);
  assert.equal(
    engine.state.gold,
    startingGold - spent + Math.floor(spent * 0.7),
  );
});

test("invalid and unaffordable placement is rejected without mutating state", () => {
  const engine = new GameEngine();
  const padId = BUILD_PADS[1].id;
  const initial = engine.snapshot();

  assert.equal(engine.buildTower("missing", padId).reason, "invalid-tower");
  assert.equal(
    engine.buildTower("pulse", "not-a-pad").reason,
    "invalid-pad",
  );
  assert.equal(engine.state.gold, initial.gold);
  assert.equal(engine.state.towers.length, 0);

  const first = engine.buildTower("pulse", padId);
  assert.equal(first.ok, true);
  const afterBuildGold = engine.state.gold;
  assert.equal(
    engine.buildTower("frost", padId).reason,
    "occupied",
  );
  assert.equal(engine.state.gold, afterBuildGold);
  assert.equal(engine.state.towers.length, 1);

  const broke = new GameEngine({ startingGold: 0 });
  assert.equal(
    broke.buildTower("cannon", BUILD_PADS[2].id).reason,
    "not-enough-gold",
  );
  assert.equal(broke.state.gold, 0);
  assert.equal(broke.state.towers.length, 0);
});

test("shield damage is absorbed before health and kill rewards are one-time", () => {
  const engine = new GameEngine();
  engine.state.wave = 4;
  assert.equal(engine.startWave(), true);

  const enemy = engine.state.enemies[0];
  assert.equal(enemy.type, "shield");
  const originalHp = enemy.hp;
  const originalShield = enemy.shield;
  const goldBefore = engine.state.gold;
  const scoreBefore = engine.state.score;

  const shieldHit = engine.damageEnemy(enemy.id, 40);
  assert.equal(shieldHit.ok, true);
  assert.equal(shieldHit.absorbed, 40);
  assert.equal(shieldHit.hpDamage, 0);
  assert.equal(enemy.shield, originalShield - 40);
  assert.equal(enemy.hp, originalHp);

  const lethal = engine.damageEnemy(enemy.id, originalHp + originalShield);
  assert.equal(lethal.killed, true);
  assert.equal(engine.state.gold, goldBefore + enemy.reward);
  assert.ok(engine.state.score > scoreBefore);
  const scoreAfterKill = engine.state.score;

  const duplicate = engine.damageEnemy(enemy.id, 10_000);
  assert.equal(duplicate.killed, false);
  assert.equal(engine.state.gold, goldBefore + enemy.reward);
  assert.equal(engine.state.score, scoreAfterKill);
});

test("frost slows, cannon splashes, and arc fire chains in live combat", () => {
  const simulate = (towerType, seconds) => {
    const engine = new GameEngine();
    assert.equal(
      engine.buildTower(towerType, BUILD_PADS[0].id).ok,
      true,
    );
    assert.equal(engine.startWave(), true);
    for (let elapsed = 0; elapsed < seconds; elapsed += 0.05) {
      engine.update(0.05);
    }
    return engine;
  };

  const frost = simulate("frost", 0.45);
  assert.ok(frost.state.enemies[0].slowTimer > 0);
  assert.ok(frost.state.enemies[0].slowMultiplier < 1);

  const cannon = simulate("cannon", 2.2);
  assert.ok(
    cannon
      .drainEvents()
      .filter((event) => event.type === "enemyDamaged")
      .some((event) => event.enemyId === "enemy-2"),
  );

  const arc = simulate("arc", 1.3);
  const secondEnemy = arc.state.enemies.find(
    (enemy) => enemy.id === "enemy-2",
  );
  assert.ok(secondEnemy);
  assert.ok(secondEnemy.hp < secondEnemy.maxHp);
});

test("wave start, pause, event draining, speed, and reset are coherent", () => {
  const engine = new GameEngine();
  assert.equal(engine.state.status, "planning");
  assert.equal(engine.state.wave, 0);

  assert.equal(engine.startWave(), true);
  assert.equal(engine.startWave(), false);
  assert.equal(engine.state.status, "wave");
  assert.equal(engine.state.wave, 1);
  assert.equal(engine.state.enemies.length, 1);

  const firstEnemy = engine.state.enemies[0];
  const distanceBeforePause = firstEnemy.distance;
  assert.equal(engine.togglePause(), true);
  engine.update(0.2);
  assert.equal(firstEnemy.distance, distanceBeforePause);
  assert.equal(engine.togglePause(), false);

  assert.equal(engine.setSpeed(2), 2);
  engine.update(0.1);
  assert.ok(firstEnemy.distance > distanceBeforePause);
  const distanceBeforeClamp = firstEnemy.distance;
  engine.setSpeed(1);
  engine.update(99);
  assert.ok(
    firstEnemy.distance - distanceBeforeClamp <= firstEnemy.speed * 0.25 + 1e-6,
  );
  assert.equal(engine.setSpeed(99), false);
  assert.equal(engine.state.speed, 1);

  const events = engine.drainEvents();
  assert.ok(events.some((event) => event.type === "wave-start"));
  assert.deepEqual(engine.drainEvents(), []);

  const resetSnapshot = engine.reset();
  assert.equal(resetSnapshot.status, "planning");
  assert.equal(resetSnapshot.wave, 0);
  assert.equal(resetSnapshot.gold, 500);
  assert.equal(resetSnapshot.lives, 20);
  assert.equal(resetSnapshot.paused, false);
  assert.equal(resetSnapshot.speed, 1);
  assert.equal(resetSnapshot.score, 0);
  assert.deepEqual(resetSnapshot.towers, []);
  assert.deepEqual(resetSnapshot.enemies, []);
  assert.deepEqual(engine.drainEvents(), []);
});

test("unopposed enemies cause one terminal defeat and stop the simulation", () => {
  const engine = new GameEngine({ startingLives: 1 });
  assert.equal(engine.startWave(), true);

  for (let steps = 0; steps < 2_000 && engine.status === "wave"; steps += 1) {
    engine.update(0.05);
  }

  assert.equal(engine.status, "defeat");
  assert.equal(engine.lives, 0);
  const terminalEvents = engine
    .drainEvents()
    .filter((event) => event.type === "defeat");
  assert.equal(terminalEvents.length, 1);

  const terminalSnapshot = engine.snapshot();
  engine.update(10);
  assert.deepEqual(engine.snapshot(), terminalSnapshot);
});

test("clearing all ten manifests produces one victory state", () => {
  const engine = new GameEngine();

  for (let wave = 1; wave <= TOTAL_WAVES; wave += 1) {
    assert.equal(engine.startWave(), true);
    for (let steps = 0; steps < 4_000 && engine.status === "wave"; steps += 1) {
      engine.update(0.05);
      for (const enemy of [...engine.enemies]) {
        engine.damageEnemy(enemy.id, Number.MAX_SAFE_INTEGER);
      }
    }
    assert.equal(engine.wave, wave);
    assert.equal(
      engine.status,
      wave === TOTAL_WAVES ? "victory" : "planning",
    );
  }

  const terminalEvents = engine
    .drainEvents()
    .filter((event) => event.type === "victory");
  assert.equal(terminalEvents.length, 1);
  assert.equal(engine.startWave(), false);
});
