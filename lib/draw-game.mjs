import {
  BUILD_PADS,
  MAP_HEIGHT,
  MAP_WIDTH,
  PATH,
  TOWER_TYPES,
  pointAlongPath,
} from "./game-engine.mjs";

const TAU = Math.PI * 2;

const COLORS = {
  ink: "#06101d",
  panel: "#0c1b2c",
  line: "#19344a",
  cyan: "#55e6c1",
  cyanBright: "#a6ffe9",
  gold: "#ffd166",
  coral: "#ff6b7a",
  violet: "#a78bfa",
  frost: "#80d8ff",
  white: "#f4fbff",
};

const TOWER_COLORS = {
  pulse: "#55e6c1",
  frost: "#80d8ff",
  cannon: "#ffd166",
  arc: "#a78bfa",
};

const ENEMY_COLORS = {
  grunt: "#ff7a8a",
  runner: "#ffd166",
  tank: "#ff9f68",
  shield: "#7fe1ff",
  boss: "#d09cff",
};

function roundedRect(ctx, x, y, width, height, radius) {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + width, y, x + width, y + height, r);
  ctx.arcTo(x + width, y + height, x, y + height, r);
  ctx.arcTo(x, y + height, x, y, r);
  ctx.arcTo(x, y, x + width, y, r);
  ctx.closePath();
}

function polygon(ctx, x, y, radius, sides, rotation = 0) {
  ctx.beginPath();
  for (let i = 0; i < sides; i += 1) {
    const angle = rotation + (i / sides) * TAU;
    const px = x + Math.cos(angle) * radius;
    const py = y + Math.sin(angle) * radius;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function pathStroke(ctx) {
  ctx.beginPath();
  ctx.moveTo(PATH[0].x, PATH[0].y);
  for (let index = 1; index < PATH.length; index += 1) {
    ctx.lineTo(PATH[index].x, PATH[index].y);
  }
}

function seeded(index) {
  const value = Math.sin(index * 91.7 + 12.4) * 43758.5453;
  return value - Math.floor(value);
}

function drawBackdrop(ctx, time, reducedMotion) {
  const background = ctx.createLinearGradient(0, 0, MAP_WIDTH, MAP_HEIGHT);
  background.addColorStop(0, "#071522");
  background.addColorStop(0.52, "#0a1928");
  background.addColorStop(1, "#06111d");
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, MAP_WIDTH, MAP_HEIGHT);

  const glow = ctx.createRadialGradient(485, 280, 30, 485, 280, 520);
  glow.addColorStop(0, "rgba(43, 102, 120, .18)");
  glow.addColorStop(0.55, "rgba(20, 57, 81, .08)");
  glow.addColorStop(1, "rgba(0, 0, 0, .28)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, MAP_WIDTH, MAP_HEIGHT);

  ctx.save();
  ctx.globalAlpha = 0.18;
  ctx.strokeStyle = "#365268";
  ctx.lineWidth = 1;
  for (let x = 28; x < MAP_WIDTH; x += 40) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, MAP_HEIGHT);
    ctx.stroke();
  }
  for (let y = 20; y < MAP_HEIGHT; y += 40) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(MAP_WIDTH, y);
    ctx.stroke();
  }
  ctx.restore();

  const drift = reducedMotion ? 0 : time * 2.5;
  ctx.save();
  for (let i = 0; i < 42; i += 1) {
    const x = seeded(i) * MAP_WIDTH;
    const y = (seeded(i + 80) * MAP_HEIGHT + drift * (0.2 + seeded(i + 120))) % MAP_HEIGHT;
    const radius = 0.8 + seeded(i + 200) * 1.3;
    ctx.fillStyle = `rgba(156, 230, 238, ${0.12 + seeded(i + 300) * 0.22})`;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, TAU);
    ctx.fill();
  }
  ctx.restore();

  ctx.save();
  roundedRect(ctx, 11, 11, MAP_WIDTH - 22, MAP_HEIGHT - 22, 22);
  ctx.strokeStyle = "rgba(111, 216, 210, .15)";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

function drawRoute(ctx, time, reducedMotion) {
  ctx.save();
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.shadowColor = "rgba(0, 0, 0, .65)";
  ctx.shadowBlur = 18;
  pathStroke(ctx);
  ctx.strokeStyle = "#06101a";
  ctx.lineWidth = 78;
  ctx.stroke();

  ctx.shadowBlur = 0;
  pathStroke(ctx);
  const route = ctx.createLinearGradient(0, 0, MAP_WIDTH, MAP_HEIGHT);
  route.addColorStop(0, "#173348");
  route.addColorStop(0.5, "#183d4b");
  route.addColorStop(1, "#243449");
  ctx.strokeStyle = route;
  ctx.lineWidth = 62;
  ctx.stroke();

  pathStroke(ctx);
  ctx.strokeStyle = "rgba(118, 210, 208, .15)";
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 14]);
  ctx.lineDashOffset = reducedMotion ? 0 : -time * 20;
  ctx.stroke();
  ctx.setLineDash([]);

  const total = pointAlongPath(Number.POSITIVE_INFINITY).totalDistance;
  const movement = reducedMotion ? 0 : (time * 30) % 86;
  for (let distance = 46 + movement; distance < total - 28; distance += 86) {
    const point = pointAlongPath(distance);
    const next = pointAlongPath(Math.min(distance + 4, total));
    const angle = Math.atan2(next.y - point.y, next.x - point.x);
    ctx.save();
    ctx.translate(point.x, point.y);
    ctx.rotate(angle);
    ctx.strokeStyle = "rgba(115, 236, 214, .24)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-7, -6);
    ctx.lineTo(1, 0);
    ctx.lineTo(-7, 6);
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

function drawPortal(ctx, time, reducedMotion) {
  const pulse = reducedMotion ? 1 : 1 + Math.sin(time * 3.4) * 0.06;
  const start = PATH[0];
  ctx.save();
  ctx.translate(Math.max(22, start.x + 23), start.y);
  ctx.scale(pulse, pulse);
  ctx.shadowColor = COLORS.coral;
  ctx.shadowBlur = 20;
  ctx.strokeStyle = COLORS.coral;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, 25, -Math.PI / 2, Math.PI / 2);
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.fillStyle = "rgba(255, 107, 122, .22)";
  ctx.beginPath();
  ctx.arc(0, 0, 17, 0, TAU);
  ctx.fill();
  ctx.restore();
}

function drawCore(ctx, lives, time, reducedMotion) {
  const end = PATH[PATH.length - 1];
  const x = Math.min(MAP_WIDTH - 28, end.x - 20);
  const y = end.y;
  const health = Math.max(0, Math.min(1, lives / 20));
  const pulse = reducedMotion ? 0 : Math.sin(time * 2.8) * 2;

  ctx.save();
  ctx.translate(x, y);
  ctx.shadowColor = health > 0.3 ? COLORS.cyan : COLORS.coral;
  ctx.shadowBlur = 22 + pulse;
  polygon(ctx, 0, 0, 29, 6, Math.PI / 6);
  ctx.fillStyle = health > 0.3 ? "#123c48" : "#49212d";
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = health > 0.3 ? COLORS.cyan : COLORS.coral;
  ctx.stroke();
  ctx.shadowBlur = 0;
  polygon(ctx, 0, 0, 12, 6, Math.PI / 6);
  ctx.fillStyle = health > 0.3 ? COLORS.cyanBright : "#ff9aa6";
  ctx.fill();
  ctx.restore();
}

function drawRange(ctx, x, y, range, color, valid = true) {
  ctx.save();
  ctx.fillStyle = valid ? `${color}13` : "rgba(255, 107, 122, .07)";
  ctx.strokeStyle = valid ? `${color}99` : "rgba(255, 107, 122, .75)";
  ctx.lineWidth = 2;
  ctx.setLineDash([7, 7]);
  ctx.beginPath();
  ctx.arc(x, y, range, 0, TAU);
  ctx.fill();
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}

function drawPads(ctx, engine, ui, time, reducedMotion) {
  const occupiedPads = new Map(engine.towers.map((tower) => [tower.padId, tower]));
  const pending = ui.pendingTowerType ? TOWER_TYPES[ui.pendingTowerType] : null;
  const selectedTower = engine.towers.find((tower) => tower.id === engine.selectedTowerId);

  if (selectedTower) {
    const config = TOWER_TYPES[selectedTower.type];
    const range = config.range + (selectedTower.level - 1) * (config.rangePerLevel ?? 10);
    drawRange(ctx, selectedTower.x, selectedTower.y, range, TOWER_COLORS[selectedTower.type]);
  } else if (pending && ui.hoveredPadId != null) {
    const pad = BUILD_PADS.find((item) => item.id === ui.hoveredPadId);
    const isFree = pad && !occupiedPads.has(pad.id);
    if (pad) {
      drawRange(
        ctx,
        pad.x,
        pad.y,
        pending.range,
        TOWER_COLORS[ui.pendingTowerType],
        isFree && engine.gold >= pending.cost,
      );
    }
  }

  for (const pad of BUILD_PADS) {
    if (occupiedPads.has(pad.id)) continue;
    const hovered = pad.id === ui.hoveredPadId;
    const canBuild = pending && engine.gold >= pending.cost;
    const color = pending && !canBuild ? COLORS.coral : COLORS.cyan;
    const pulse = reducedMotion ? 0 : Math.sin(time * 2.5 + pad.id) * 2;

    ctx.save();
    ctx.translate(pad.x, pad.y);
    ctx.beginPath();
    ctx.arc(0, 0, hovered ? 25 + pulse : 21, 0, TAU);
    ctx.fillStyle = hovered ? `${color}24` : "rgba(73, 132, 151, .08)";
    ctx.fill();
    ctx.strokeStyle = pending ? `${color}b8` : "rgba(123, 188, 198, .38)";
    ctx.lineWidth = hovered ? 2.5 : 1.5;
    ctx.setLineDash(pending ? [] : [4, 5]);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.strokeStyle = pending ? `${color}aa` : "rgba(150, 211, 216, .28)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-6, 0);
    ctx.lineTo(6, 0);
    ctx.moveTo(0, -6);
    ctx.lineTo(0, 6);
    ctx.stroke();
    ctx.restore();
  }
}

function drawTowerBase(ctx, tower, color) {
  ctx.save();
  ctx.translate(tower.x, tower.y);
  ctx.shadowColor = color;
  ctx.shadowBlur = 12;
  ctx.fillStyle = "#071522";
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.5;
  polygon(ctx, 0, 0, 22, 6, Math.PI / 6);
  ctx.fill();
  ctx.stroke();
  ctx.shadowBlur = 0;

  ctx.strokeStyle = "rgba(235, 251, 255, .44)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 14, 0, TAU);
  ctx.stroke();
  ctx.restore();
}

function drawTower(ctx, tower) {
  const color = TOWER_COLORS[tower.type] ?? COLORS.cyan;
  drawTowerBase(ctx, tower, color);
  const angle = tower.aimAngle ?? -Math.PI / 2;

  ctx.save();
  ctx.translate(tower.x, tower.y);
  ctx.rotate(angle);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineCap = "round";

  if (tower.type === "pulse") {
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(21, 0);
    ctx.stroke();
    ctx.fillStyle = COLORS.cyanBright;
    ctx.beginPath();
    ctx.arc(3, 0, 7, 0, TAU);
    ctx.fill();
  } else if (tower.type === "frost") {
    ctx.rotate(-angle);
    ctx.shadowColor = color;
    ctx.shadowBlur = 10;
    polygon(ctx, 0, -2, 13, 4, Math.PI / 4);
    ctx.fill();
    ctx.fillStyle = "#e6fbff";
    polygon(ctx, 0, -2, 6, 4, Math.PI / 4);
    ctx.fill();
    ctx.shadowBlur = 0;
  } else if (tower.type === "cannon") {
    ctx.fillStyle = color;
    roundedRect(ctx, -3, -6, 28, 12, 5);
    ctx.fill();
    ctx.fillStyle = "#fff3bd";
    ctx.beginPath();
    ctx.arc(0, 0, 9, 0, TAU);
    ctx.fill();
  } else if (tower.type === "arc") {
    ctx.rotate(-angle);
    ctx.lineWidth = 3;
    for (const offset of [-7, 7]) {
      ctx.beginPath();
      ctx.arc(offset, -1, 5, 0, TAU);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(-3, -7);
    ctx.lineTo(2, -1);
    ctx.lineTo(-2, 4);
    ctx.lineTo(5, 10);
    ctx.stroke();
  }
  ctx.restore();

  ctx.save();
  ctx.fillStyle = color;
  for (let level = 0; level < tower.level; level += 1) {
    ctx.beginPath();
    ctx.arc(tower.x + (level - 1) * 7, tower.y + 29, 2.2, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

function drawEnemyBody(ctx, enemy, color) {
  const radius = enemy.radius ?? (enemy.type === "boss" ? 19 : enemy.type === "tank" ? 14 : 10);
  ctx.save();
  ctx.translate(enemy.x, enemy.y);
  ctx.shadowColor = color;
  ctx.shadowBlur = enemy.type === "boss" ? 14 : 7;
  ctx.fillStyle = "#111725";
  ctx.strokeStyle = color;
  ctx.lineWidth = enemy.type === "boss" ? 3.5 : 2.5;

  if (enemy.type === "runner") {
    polygon(ctx, 0, 0, radius + 1, 3, Math.PI / 2);
  } else if (enemy.type === "tank") {
    roundedRect(ctx, -radius, -radius, radius * 2, radius * 2, 4);
  } else if (enemy.type === "shield") {
    polygon(ctx, 0, 0, radius + 2, 6, Math.PI / 6);
  } else if (enemy.type === "boss") {
    polygon(ctx, 0, 0, radius + 2, 8, Math.PI / 8);
  } else {
    polygon(ctx, 0, 0, radius, 4, Math.PI / 4);
  }
  ctx.fill();
  ctx.stroke();
  ctx.shadowBlur = 0;

  ctx.fillStyle = color;
  if (enemy.type === "tank") {
    roundedRect(ctx, -6, -6, 12, 12, 3);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(3, radius * 0.34), 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

function drawEnemy(ctx, enemy, time, reducedMotion) {
  const color = ENEMY_COLORS[enemy.type] ?? COLORS.coral;
  drawEnemyBody(ctx, enemy, color);

  if (enemy.slowTimer > 0) {
    ctx.save();
    ctx.strokeStyle = "rgba(128, 216, 255, .82)";
    ctx.lineWidth = 2;
    ctx.setLineDash([3, 4]);
    ctx.lineDashOffset = reducedMotion ? 0 : -time * 8;
    ctx.beginPath();
    ctx.arc(enemy.x, enemy.y, (enemy.radius ?? 11) + 7, 0, TAU);
    ctx.stroke();
    ctx.restore();
  }

  const width = enemy.type === "boss" ? 42 : 30;
  const x = enemy.x - width / 2;
  const y = enemy.y - (enemy.radius ?? 11) - 12;
  const hpRatio = Math.max(0, enemy.hp / enemy.maxHp);
  ctx.save();
  roundedRect(ctx, x, y, width, 4, 2);
  ctx.fillStyle = "rgba(2, 8, 15, .8)";
  ctx.fill();
  roundedRect(ctx, x, y, width * hpRatio, 4, 2);
  ctx.fillStyle = hpRatio > 0.45 ? COLORS.cyan : COLORS.coral;
  ctx.fill();
  if (enemy.maxShield > 0 && enemy.shield > 0) {
    const shieldRatio = Math.max(0, enemy.shield / enemy.maxShield);
    roundedRect(ctx, x, y - 5, width * shieldRatio, 2, 1);
    ctx.fillStyle = COLORS.frost;
    ctx.fill();
  }
  ctx.restore();
}

function drawProjectiles(ctx, projectiles) {
  for (const projectile of projectiles) {
    const color = TOWER_COLORS[projectile.type] ?? COLORS.white;
    ctx.save();
    ctx.shadowColor = color;
    ctx.shadowBlur = projectile.type === "cannon" ? 9 : 13;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(
      projectile.x,
      projectile.y,
      projectile.type === "cannon" ? 5 : projectile.type === "frost" ? 3.5 : 3,
      0,
      TAU,
    );
    ctx.fill();
    ctx.restore();
  }
}

function drawEffects(ctx, effects) {
  for (const effect of effects) {
    const progress = effect.duration ? Math.min(1, effect.age / effect.duration) : 0;
    const alpha = 1 - progress;
    ctx.save();
    ctx.globalAlpha = Math.max(0, alpha);
    if (effect.type === "arc") {
      ctx.strokeStyle = COLORS.violet;
      ctx.lineWidth = 2.5;
      ctx.shadowColor = COLORS.violet;
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.moveTo(effect.x, effect.y);
      const points = effect.points ?? [];
      for (const point of points) ctx.lineTo(point.x, point.y);
      ctx.stroke();
    } else if (effect.type === "text") {
      ctx.fillStyle = effect.color ?? COLORS.gold;
      ctx.font = "700 13px ui-sans-serif, system-ui";
      ctx.textAlign = "center";
      ctx.fillText(effect.text ?? "", effect.x, effect.y - progress * 18);
    } else {
      ctx.strokeStyle = effect.color ?? COLORS.cyan;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(effect.x, effect.y, 5 + progress * (effect.radius ?? 24), 0, TAU);
      ctx.stroke();
    }
    ctx.restore();
  }
}

function drawWaveMarker(ctx, engine) {
  if (engine.status !== "wave" || engine.enemies.length === 0) return;
  const remaining = engine.enemies.length + (engine.spawnQueue?.length ?? 0);
  ctx.save();
  roundedRect(ctx, 22, 21, 126, 28, 14);
  ctx.fillStyle = "rgba(3, 12, 22, .76)";
  ctx.fill();
  ctx.strokeStyle = "rgba(85, 230, 193, .28)";
  ctx.stroke();
  ctx.fillStyle = COLORS.white;
  ctx.font = "700 12px ui-sans-serif, system-ui";
  ctx.textAlign = "left";
  ctx.fillText(`침입 신호  ${remaining}`, 37, 40);
  ctx.restore();
}

export function drawGame(ctx, engine, ui = {}, time = 0) {
  if (!ctx) return;
  ctx.save();
  ctx.clearRect(0, 0, MAP_WIDTH, MAP_HEIGHT);
  drawBackdrop(ctx, time, Boolean(ui.reducedMotion));
  drawRoute(ctx, time, Boolean(ui.reducedMotion));
  drawPortal(ctx, time, Boolean(ui.reducedMotion));
  drawCore(ctx, engine.lives, time, Boolean(ui.reducedMotion));
  drawPads(ctx, engine, ui, time, Boolean(ui.reducedMotion));

  for (const tower of engine.towers) drawTower(ctx, tower);
  drawProjectiles(ctx, engine.projectiles);
  for (const enemy of engine.enemies) drawEnemy(ctx, enemy, time, Boolean(ui.reducedMotion));
  drawEffects(ctx, engine.effects ?? []);
  drawWaveMarker(ctx, engine);
  ctx.restore();
}

