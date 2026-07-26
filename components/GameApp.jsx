"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  BUILD_PADS,
  GameEngine,
  MAP_HEIGHT,
  MAP_WIDTH,
  TOTAL_WAVES,
  TOWER_TYPES,
} from "../lib/game-engine.mjs";
import { drawGame } from "../lib/draw-game.mjs";

const SHOP = [
  {
    type: "pulse",
    key: "1",
    name: "펄스",
    role: "빠른 단일 공격",
    icon: "P",
    detail: "가장 안정적인 전선의 기본 화력",
  },
  {
    type: "frost",
    key: "2",
    name: "빙결",
    role: "감속 제어",
    icon: "F",
    detail: "적의 진군 속도를 낮춰 공격 시간을 확보",
  },
  {
    type: "cannon",
    key: "3",
    name: "캐논",
    role: "범위 폭발",
    icon: "C",
    detail: "밀집한 적과 중장갑 병력에 강한 포격",
  },
  {
    type: "arc",
    key: "4",
    name: "아크",
    role: "연쇄 공격",
    icon: "A",
    detail: "가까운 적 사이로 전류를 연쇄 전도",
  },
];

const TARGET_MODES = [
  { value: "first", label: "선두" },
  { value: "strong", label: "강적" },
  { value: "last", label: "후미" },
];

const PAD_ZONES = [
  "입구 아래",
  "첫 번째 굴곡 안쪽",
  "첫 번째 굴곡 아래",
  "상단 중앙",
  "상단 능선",
  "중앙 우측",
  "중앙 하단",
  "하단 우측",
  "두 번째 굴곡 안쪽",
  "코어 아래",
  "코어 위",
  "중앙 길목",
];

const RESULT_MESSAGES = {
  "not-enough-gold": "에너지가 부족합니다.",
  occupied: "이미 방어 타워가 설치된 지점입니다.",
  "invalid-pad": "사용할 수 없는 건설 지점입니다.",
  "invalid-tower": "알 수 없는 타워입니다.",
  "max-level": "이미 최고 레벨입니다.",
  "wave-active": "현재 웨이브가 진행 중입니다.",
  terminal: "작전이 종료되었습니다. 새 작전을 시작하세요.",
};

let audioContext;

function playSynth(kind, enabled) {
  if (!enabled || typeof window === "undefined") return;
  try {
    const AudioApi = window.AudioContext || window.webkitAudioContext;
    if (!AudioApi) return;
    audioContext ??= new AudioApi();
    if (audioContext.state === "suspended") audioContext.resume();

    const now = audioContext.currentTime;
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    const settings = {
      build: [330, 0.08, "sine"],
      upgrade: [520, 0.12, "triangle"],
      wave: [220, 0.18, "sawtooth"],
      leak: [115, 0.16, "square"],
      victory: [660, 0.34, "triangle"],
      defeat: [82, 0.42, "sawtooth"],
      ui: [420, 0.06, "sine"],
    };
    const [frequency, duration, type] = settings[kind] ?? settings.ui;
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, now);
    if (kind === "victory") oscillator.frequency.exponentialRampToValueAtTime(990, now + duration);
    if (kind === "defeat") oscillator.frequency.exponentialRampToValueAtTime(48, now + duration);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.045, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    oscillator.connect(gain);
    gain.connect(audioContext.destination);
    oscillator.start(now);
    oscillator.stop(now + duration + 0.03);
  } catch {
    // Sound is an enhancement; gameplay continues if the browser blocks audio.
  }
}

function formatNumber(value) {
  return new Intl.NumberFormat("ko-KR").format(Math.round(value ?? 0));
}

function getPadAtPosition(x, y) {
  let match = null;
  let shortest = 34;
  for (const pad of BUILD_PADS) {
    const distance = Math.hypot(x - pad.x, y - pad.y);
    if (distance < shortest) {
      match = pad;
      shortest = distance;
    }
  }
  return match;
}

function towerName(type) {
  return SHOP.find((item) => item.type === type)?.name ?? type;
}

function eventMessage(event) {
  const messages = {
    "wave-start": `${event.wave} 웨이브가 시작되었습니다.`,
    "wave-complete": `${event.wave} 웨이브 방어 성공. 보너스 에너지를 획득했습니다.`,
    build: `${towerName(event.towerType ?? event.typeName)} 타워를 설치했습니다.`,
    upgrade: `타워를 레벨 ${event.level}로 강화했습니다.`,
    sell: "타워를 회수했습니다.",
    leak: `적이 코어에 도달했습니다. 생명 ${event.lives ?? ""}`,
    victory: "모든 침입 신호를 차단했습니다. 작전 성공!",
    defeat: "코어가 붕괴했습니다. 작전 실패.",
  };
  return event.message ?? messages[event.type] ?? "";
}

export default function GameApp() {
  const canvasRef = useRef(null);
  const frameRef = useRef(null);
  const engineRef = useRef(null);
  if (!engineRef.current) engineRef.current = new GameEngine();
  const engine = engineRef.current;

  const [game, setGame] = useState(() => engine.snapshot());
  const [pendingTowerType, setPendingTowerType] = useState(null);
  const [hoveredPadId, setHoveredPadId] = useState(null);
  const [announcement, setAnnouncement] = useState(
    "작전 준비 완료. 타워를 선택하고 건설 지점을 지정하세요.",
  );
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [compactLayout, setCompactLayout] = useState(false);
  const [bestScore, setBestScore] = useState(0);

  const pendingRef = useRef(pendingTowerType);
  const hoveredRef = useRef(hoveredPadId);
  const soundRef = useRef(soundEnabled);
  const reducedMotionRef = useRef(reducedMotion);
  const pauseActionRef = useRef(null);
  const endActionRef = useRef(null);
  const focusReturnRef = useRef(null);
  const mobileFirstPadRef = useRef(null);
  const isTerminal = game.status === "victory" || game.status === "defeat";

  useEffect(() => {
    pendingRef.current = pendingTowerType;
  }, [pendingTowerType]);

  useEffect(() => {
    hoveredRef.current = hoveredPadId;
  }, [hoveredPadId]);

  useEffect(() => {
    soundRef.current = soundEnabled;
  }, [soundEnabled]);

  useEffect(() => {
    reducedMotionRef.current = reducedMotion;
  }, [reducedMotion]);

  const syncGame = useCallback(() => {
    setGame(engine.snapshot());
  }, [engine]);

  const reportResult = useCallback(
    (result, successMessage) => {
      if (!result?.ok) {
        setAnnouncement(RESULT_MESSAGES[result?.reason] ?? "명령을 수행할 수 없습니다.");
        playSynth("leak", soundRef.current);
        return false;
      }
      if (successMessage) setAnnouncement(successMessage);
      syncGame();
      return true;
    },
    [syncGame],
  );

  const chooseTower = useCallback(
    (type) => {
      if (game.status === "victory" || game.status === "defeat") return;
      const nextType = pendingRef.current === type ? null : type;
      pendingRef.current = nextType;
      setPendingTowerType(nextType);
      engine.selectTower(null);
      setAnnouncement(
        nextType
          ? `${towerName(type)} 타워 선택. 빛나는 건설 지점을 지정하세요.`
          : `${towerName(type)} 타워 선택을 취소했습니다.`,
      );
      playSynth("ui", soundRef.current);
      syncGame();
      if (compactLayout && nextType) {
        window.requestAnimationFrame(() => mobileFirstPadRef.current?.focus());
      }
    },
    [compactLayout, engine, game.status, syncGame],
  );

  const handlePad = useCallback(
    (pad) => {
      const existing = engine.towers.find((tower) => tower.padId === pad.id);
      if (existing) {
        engine.selectTower(existing.id);
        setPendingTowerType(null);
        setAnnouncement(`${towerName(existing.type)} 타워를 선택했습니다.`);
        playSynth("ui", soundRef.current);
        syncGame();
        return;
      }

      if (!pendingRef.current) {
        setAnnouncement("먼저 오른쪽 방어 시스템에서 타워를 선택하세요.");
        return;
      }

      const chosen = pendingRef.current;
      const result = engine.buildTower(chosen, pad.id);
      if (
        reportResult(
          result,
          `${towerName(chosen)} 타워 설치 완료. 같은 종류를 계속 배치할 수 있습니다.`,
        )
      ) {
        playSynth("build", soundRef.current);
      }
    },
    [engine, reportResult, syncGame],
  );

  const startWave = useCallback(() => {
    const started = engine.startWave();
    if (!started) {
      setAnnouncement(
        engine.status === "wave" ? "이미 웨이브가 진행 중입니다." : "지금은 웨이브를 시작할 수 없습니다.",
      );
      return;
    }
    setPendingTowerType(null);
    setAnnouncement(`${engine.wave} 웨이브 출격. 방어선을 유지하세요.`);
    playSynth("wave", soundRef.current);
    syncGame();
  }, [engine, syncGame]);

  const togglePause = useCallback(() => {
    if (engine.status === "victory" || engine.status === "defeat") return;
    engine.togglePause();
    setAnnouncement(engine.paused ? "작전을 일시정지했습니다." : "작전을 재개했습니다.");
    playSynth("ui", soundRef.current);
    syncGame();
  }, [engine, syncGame]);

  const toggleSpeed = useCallback(() => {
    const nextSpeed = engine.speed === 1 ? 2 : 1;
    engine.setSpeed(nextSpeed);
    setAnnouncement(`${nextSpeed}배속으로 전환했습니다.`);
    playSynth("ui", soundRef.current);
    syncGame();
  }, [engine, syncGame]);

  const upgradeSelected = useCallback(() => {
    if (!engine.selectedTowerId) return;
    const result = engine.upgradeTower(engine.selectedTowerId);
    if (reportResult(result, `타워 레벨 ${result?.level ?? ""} 강화 완료.`)) {
      playSynth("upgrade", soundRef.current);
    }
  }, [engine, reportResult]);

  const sellSelected = useCallback(() => {
    if (!engine.selectedTowerId) return;
    const selected = engine.getTower(engine.selectedTowerId);
    const result = engine.sellTower(engine.selectedTowerId);
    if (reportResult(result, `${towerName(selected?.type)} 타워를 회수했습니다.`)) {
      setPendingTowerType(null);
      playSynth("ui", soundRef.current);
    }
  }, [engine, reportResult]);

  const setTargetMode = useCallback(
    (mode) => {
      if (!engine.selectedTowerId) return;
      const result = engine.setTargetMode(engine.selectedTowerId, mode);
      reportResult(result, `공격 우선순위를 ${TARGET_MODES.find((item) => item.value === mode)?.label}로 변경했습니다.`);
    },
    [engine, reportResult],
  );

  const resetGame = useCallback(() => {
    engine.reset();
    setPendingTowerType(null);
    setHoveredPadId(null);
    setAnnouncement("새 작전을 시작합니다. 타워를 배치하고 첫 웨이브를 호출하세요.");
    playSynth("wave", soundRef.current);
    syncGame();
  }, [engine, syncGame]);

  const cancelSelection = useCallback(() => {
    setPendingTowerType(null);
    engine.selectTower(null);
    setAnnouncement("선택을 취소했습니다.");
    syncGame();
  }, [engine, syncGame]);

  useEffect(() => {
    const storedSound = window.localStorage.getItem("neon-bastion-sound");
    const storedBest = Number(window.localStorage.getItem("neon-bastion-best") ?? 0);
    if (storedSound === "off") setSoundEnabled(false);
    if (Number.isFinite(storedBest)) setBestScore(storedBest);

    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const compactMedia = window.matchMedia("(max-width: 760px)");
    const updateMotion = () => setReducedMotion(media.matches);
    const updateLayout = () => setCompactLayout(compactMedia.matches);
    updateMotion();
    updateLayout();
    media.addEventListener?.("change", updateMotion);
    compactMedia.addEventListener?.("change", updateLayout);
    return () => {
      media.removeEventListener?.("change", updateMotion);
      compactMedia.removeEventListener?.("change", updateLayout);
    };
  }, []);

  useEffect(() => {
    if (game.status !== "victory" && game.status !== "defeat") return;
    if (game.score > bestScore) {
      setBestScore(game.score);
      window.localStorage.setItem("neon-bastion-best", String(game.score));
    }
  }, [bestScore, game.score, game.status]);

  useEffect(() => {
    const overlayOpen = game.paused || isTerminal;
    if (overlayOpen) {
      if (!focusReturnRef.current) focusReturnRef.current = document.activeElement;
      window.requestAnimationFrame(() => {
        if (isTerminal) endActionRef.current?.focus();
        else pauseActionRef.current?.focus();
      });
      return;
    }

    if (focusReturnRef.current instanceof HTMLElement) {
      const previous = focusReturnRef.current;
      focusReturnRef.current = null;
      window.requestAnimationFrame(() => previous.focus());
    }
  }, [game.paused, isTerminal]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const context = canvas.getContext("2d");
    if (!context) return undefined;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(MAP_WIDTH * dpr);
      canvas.height = Math.round(MAP_HEIGHT * dpr);
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawGame(
        context,
        engine,
        {
          pendingTowerType: pendingRef.current,
          hoveredPadId: hoveredRef.current,
          reducedMotion: reducedMotionRef.current,
        },
        performance.now() / 1000,
      );
    };

    resize();
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(canvas);

    let lastTime = performance.now();
    let lastSnapshot = 0;
    const frame = (now) => {
      const elapsed = Math.min(0.1, Math.max(0, (now - lastTime) / 1000));
      lastTime = now;
      engine.update(elapsed);
      drawGame(
        context,
        engine,
        {
          pendingTowerType: pendingRef.current,
          hoveredPadId: hoveredRef.current,
          reducedMotion: reducedMotionRef.current,
        },
        now / 1000,
      );

      const events = engine.drainEvents();
      if (events.length > 0) {
        const important = [...events].reverse().find((event) => eventMessage(event));
        if (important) setAnnouncement(eventMessage(important));
        for (const event of events) {
          if (event.type === "leak") playSynth("leak", soundRef.current);
          if (event.type === "wave-complete") playSynth("upgrade", soundRef.current);
          if (event.type === "victory") playSynth("victory", soundRef.current);
          if (event.type === "defeat") playSynth("defeat", soundRef.current);
        }
      }

      if (now - lastSnapshot > 110 || events.length > 0) {
        setGame(engine.snapshot());
        lastSnapshot = now;
      }
      frameRef.current = requestAnimationFrame(frame);
    };
    frameRef.current = requestAnimationFrame(frame);

    const pauseOnHide = () => {
      if (
        document.hidden &&
        !engine.paused &&
        engine.status !== "victory" &&
        engine.status !== "defeat"
      ) {
        engine.togglePause();
        setAnnouncement("화면을 벗어나 작전을 자동으로 일시정지했습니다.");
        setGame(engine.snapshot());
      }
      lastTime = performance.now();
    };
    document.addEventListener("visibilitychange", pauseOnHide);

    return () => {
      cancelAnimationFrame(frameRef.current);
      resizeObserver.disconnect();
      document.removeEventListener("visibilitychange", pauseOnHide);
    };
  }, [engine]);

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.repeat) return;
      if (event.code === "Escape") {
        event.preventDefault();
        cancelSelection();
        return;
      }
      const interactive = event.target.closest?.("button, input, select, textarea, [contenteditable]");
      if (interactive) return;
      const shopItem = SHOP.find((item) => event.code === `Digit${item.key}`);
      if (shopItem) {
        chooseTower(shopItem.type);
        return;
      }
      if (event.code === "Space") {
        event.preventDefault();
        startWave();
      } else if (event.code === "KeyP") {
        togglePause();
      } else if (event.code === "KeyF") {
        toggleSpeed();
      } else if (event.code === "KeyU") {
        upgradeSelected();
      } else if (event.code === "KeyS") {
        sellSelected();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    cancelSelection,
    chooseTower,
    sellSelected,
    startWave,
    togglePause,
    toggleSpeed,
    upgradeSelected,
  ]);

  const selectedTower = game.towers.find((tower) => tower.id === game.selectedTowerId) ?? null;
  const selectedConfig = selectedTower ? TOWER_TYPES[selectedTower.type] : null;
  const selectedMeta = selectedTower
    ? SHOP.find((item) => item.type === selectedTower.type)
    : null;
  const nextUpgradeCost =
    selectedTower && selectedTower.level < selectedTower.maxLevel
      ? selectedTower.upgradeCost
      : null;
  const sellValue = selectedTower?.sellValue ?? 0;
  const terminal = game.status === "victory" || game.status === "defeat";
  const nextWave = Math.min(TOTAL_WAVES, game.status === "wave" ? game.wave : game.wave + 1);
  const waveButtonText =
    game.status === "wave"
      ? `WAVE ${String(game.wave).padStart(2, "0")} 진행 중`
      : game.wave === 0
        ? "첫 웨이브 호출"
        : game.wave >= TOTAL_WAVES
          ? "모든 웨이브 완료"
          : `WAVE ${String(nextWave).padStart(2, "0")} 호출`;

  const occupiedByPad = useMemo(
    () => new Map(game.towers.map((tower) => [tower.padId, tower])),
    [game.towers],
  );
  const leadingEnemy = game.enemies.reduce(
    (leader, enemy) => (!leader || enemy.distance > leader.distance ? enemy : leader),
    null,
  );
  const leadingProgress = leadingEnemy
    ? Math.round((leadingEnemy.distance / game.pathLength) * 100)
    : 0;
  const battlefieldSummary =
    game.status === "wave"
      ? `현재 ${game.enemies.length}기의 적이 지도에 있고 ${game.pendingEnemies}기가 진입 대기 중입니다. 선두 적은 경로의 ${leadingProgress}% 지점에 있습니다. 설치된 타워는 ${game.towers.length}개입니다.`
      : `현재 적은 없습니다. ${BUILD_PADS.length}개 노드 중 ${game.towers.length}개에 타워가 설치되어 있습니다.`;

  const handleCanvasPointer = (event) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * MAP_WIDTH;
    const y = ((event.clientY - rect.top) / rect.height) * MAP_HEIGHT;
    const pad = getPadAtPosition(x, y);
    setHoveredPadId(pad?.id ?? null);
  };

  const toggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    soundRef.current = next;
    window.localStorage.setItem("neon-bastion-sound", next ? "on" : "off");
    if (next) playSynth("ui", true);
    setAnnouncement(next ? "효과음을 켰습니다." : "효과음을 껐습니다.");
  };

  return (
    <main className="app-shell">
      <div className="ambient ambient-one" aria-hidden="true" />
      <div className="ambient ambient-two" aria-hidden="true" />

      <header className="topbar">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">
            <span />
          </span>
          <div>
            <p className="eyebrow">TACTICAL DEFENSE / SECTOR 07</p>
            <h1>NEON BASTION</h1>
          </div>
        </div>

        <div className="top-actions">
          <div className="best-score" title="이 브라우저의 최고 점수">
            <span>BEST</span>
            <strong>{formatNumber(bestScore)}</strong>
          </div>
          <button
            className="icon-button"
            type="button"
            onClick={toggleSound}
            aria-label={soundEnabled ? "효과음 끄기" : "효과음 켜기"}
            aria-pressed={soundEnabled}
          >
            <span className={`sound-icon ${soundEnabled ? "is-on" : ""}`} aria-hidden="true" />
            <span>{soundEnabled ? "사운드 켜짐" : "사운드 꺼짐"}</span>
          </button>
        </div>
      </header>

      <section className="mission-strip" aria-label="작전 현황">
        <article className="metric">
          <span className="metric-icon life" aria-hidden="true" />
          <div>
            <span>CORE</span>
            <strong>{game.lives}</strong>
          </div>
          <small>생명력</small>
        </article>
        <article className="metric">
          <span className="metric-icon energy" aria-hidden="true" />
          <div>
            <span>ENERGY</span>
            <strong>{formatNumber(game.gold)}</strong>
          </div>
          <small>건설 자원</small>
        </article>
        <article className="metric">
          <span className="metric-icon wave" aria-hidden="true" />
          <div>
            <span>WAVE</span>
            <strong>
              {String(game.wave).padStart(2, "0")}
              <em>/ {TOTAL_WAVES}</em>
            </strong>
          </div>
          <small>{game.status === "wave" ? "교전 중" : "대기 중"}</small>
        </article>
        <article className="metric score">
          <span className="metric-icon signal" aria-hidden="true" />
          <div>
            <span>SCORE</span>
            <strong>{formatNumber(game.score)}</strong>
          </div>
          <small>차단 점수</small>
        </article>
      </section>

      <div className="status-toast" role="status" aria-live="polite" aria-atomic="true">
        <span className="status-dot live" aria-hidden="true" />
        <p>{announcement}</p>
        <small>LIVE COMMS</small>
      </div>

      <div className="game-layout">
        <section className="battle-card" aria-label="전장">
          <div className="battle-heading">
            <div>
              <span className={`status-dot ${game.status === "wave" && !game.paused ? "live" : ""}`} />
              <span>SECTOR MAP</span>
              <strong>{game.paused ? "PAUSED" : game.status === "wave" ? "LIVE" : "STANDBY"}</strong>
            </div>
            <p>
              방어 노드 {game.towers.length}/{BUILD_PADS.length}
            </p>
          </div>

          <div className="canvas-stage" onMouseLeave={() => setHoveredPadId(null)}>
            <p id="battlefield-summary" className="sr-only">
              {battlefieldSummary}
            </p>
            <canvas
              ref={canvasRef}
              className="game-canvas"
              role="img"
              aria-label="적이 붉은 포털에서 코어까지 이동하는 전장 지도. 지도 위의 포커스 가능한 건설 지점 버튼으로 타워를 배치할 수 있습니다."
              aria-describedby="battlefield-summary"
              onPointerMove={handleCanvasPointer}
              onPointerDown={(event) => {
                const rect = event.currentTarget.getBoundingClientRect();
                const x = ((event.clientX - rect.left) / rect.width) * MAP_WIDTH;
                const y = ((event.clientY - rect.top) / rect.height) * MAP_HEIGHT;
                const pad = getPadAtPosition(x, y);
                if (pad) handlePad(pad);
                else cancelSelection();
              }}
            />

            {BUILD_PADS.map((pad, index) => {
              const tower = occupiedByPad.get(pad.id);
              return (
                <button
                  key={pad.id}
                  type="button"
                  className={`pad-hit-target ${tower ? "occupied" : ""}`}
                  style={{
                    left: `${(pad.x / MAP_WIDTH) * 100}%`,
                    top: `${(pad.y / MAP_HEIGHT) * 100}%`,
                  }}
                  aria-label={
                    tower
                      ? `${PAD_ZONES[index]} 건설 지점 ${index + 1}, 레벨 ${tower.level} ${towerName(tower.type)} 타워 선택`
                      : `${PAD_ZONES[index]} 빈 건설 지점 ${index + 1}${pendingTowerType ? `에 ${towerName(pendingTowerType)} 타워 건설` : " 선택"}`
                  }
                  aria-hidden={compactLayout || undefined}
                  tabIndex={compactLayout ? -1 : 0}
                  disabled={terminal || game.paused}
                  onFocus={() => setHoveredPadId(pad.id)}
                  onBlur={() => setHoveredPadId(null)}
                  onPointerEnter={() => setHoveredPadId(pad.id)}
                  onPointerLeave={() => setHoveredPadId(null)}
                  onClick={() => handlePad(pad)}
                />
              );
            })}

            {pendingTowerType && !terminal && (
              <div className="placement-hint">
                <span className={`mini-glyph ${pendingTowerType}`} aria-hidden="true">
                  {SHOP.find((item) => item.type === pendingTowerType)?.icon}
                </span>
                <p>
                  <strong>{towerName(pendingTowerType)}</strong> 배치 모드
                  <small>원형 노드를 선택하세요 · ESC 취소</small>
                </p>
                <button
                  type="button"
                  onClick={cancelSelection}
                  aria-keyshortcuts="Escape"
                >
                  취소
                </button>
              </div>
            )}

            {game.paused && !terminal && (
              <div
                className="pause-overlay"
                role="dialog"
                aria-labelledby="pause-title"
              >
                <span aria-hidden="true" />
                <strong id="pause-title">작전 일시정지</strong>
                <button ref={pauseActionRef} type="button" onClick={togglePause}>
                  계속하기
                </button>
              </div>
            )}

            {terminal && (
              <div
                className={`end-overlay ${game.status}`}
                role="dialog"
                aria-labelledby="end-title"
                aria-describedby="end-summary"
              >
                <p>{game.status === "victory" ? "SECTOR SECURED" : "CORE OFFLINE"}</p>
                <h2 id="end-title">
                  {game.status === "victory" ? "성채 방어 성공" : "방어선 붕괴"}
                </h2>
                <div id="end-summary">
                  <span>
                    최종 점수 <strong>{formatNumber(game.score)}</strong>
                  </span>
                  <span>
                    도달 웨이브 <strong>{game.wave}</strong>
                  </span>
                </div>
                <button ref={endActionRef} type="button" onClick={resetGame}>
                  새 작전 시작
                </button>
              </div>
            )}
          </div>

          <div className="battle-controls">
            <button
              className="wave-button"
              type="button"
              onClick={startWave}
              disabled={game.status === "wave" || terminal || game.wave >= TOTAL_WAVES}
              aria-keyshortcuts="Space"
            >
              <span className="play-triangle" aria-hidden="true" />
              <span>
                <strong>{waveButtonText}</strong>
                <small>{game.status === "wave" ? "침입 신호 분석 중" : "Space 키로도 시작"}</small>
              </span>
            </button>
            <div className="control-group" aria-label="게임 속도와 일시정지">
              <button
                type="button"
                className={game.paused ? "active" : ""}
                onClick={togglePause}
                disabled={terminal}
                aria-pressed={game.paused}
                aria-keyshortcuts="P"
              >
                <span className="pause-symbol" aria-hidden="true" />
                {game.paused ? "재개" : "정지"}
              </button>
              <button
                type="button"
                onClick={toggleSpeed}
                disabled={terminal}
                aria-keyshortcuts="F"
              >
                <span className="speed-symbol" aria-hidden="true">
                  »»
                </span>
                {game.speed}×
              </button>
            </div>
          </div>
        </section>

        <aside className="command-panel" aria-label="방어 시스템과 타워 제어">
          <section className="panel-section shop-section">
            <div className="section-title">
              <div>
                <p>DEFENSE GRID</p>
                <h2>방어 시스템</h2>
              </div>
              <span>{game.gold} E</span>
            </div>

            <div className="tower-shop">
              {SHOP.map((item) => {
                const config = TOWER_TYPES[item.type];
                const selected = pendingTowerType === item.type;
                const affordable = game.gold >= config.cost;
                return (
                  <button
                    className={`tower-card ${item.type} ${selected ? "selected" : ""} ${!affordable ? "unaffordable" : ""}`}
                    type="button"
                    key={item.type}
                    onClick={() => chooseTower(item.type)}
                    aria-pressed={selected}
                    aria-keyshortcuts={item.key}
                    aria-label={`${item.name} 타워, ${item.role}, 비용 ${config.cost} 에너지${affordable ? "" : ", 현재 에너지 부족"}`}
                    disabled={terminal}
                  >
                    <span className="keycap">{item.key}</span>
                    <span className="tower-glyph" aria-hidden="true">
                      <i>{item.icon}</i>
                    </span>
                    <span className="tower-copy">
                      <strong>{item.name}</strong>
                      <small className={!affordable ? "warning" : ""}>
                        {affordable ? item.role : "에너지 부족"}
                      </small>
                    </span>
                    <span className="tower-price">
                      <em>{config.cost}</em>
                      <small>E</small>
                    </span>
                  </button>
                );
              })}
            </div>

            {compactLayout && pendingTowerType && (
              <div className="mobile-pad-tray" aria-label="모바일 건설 지점">
                <div className="mobile-pad-heading">
                  <span>BUILD NODES</span>
                  <strong>{towerName(pendingTowerType)} 배치 지점</strong>
                  <small>지도 위치 설명을 확인하고 노드를 선택하세요.</small>
                </div>
                <div className="mobile-pad-grid">
                  {BUILD_PADS.map((pad, index) => {
                    const tower = occupiedByPad.get(pad.id);
                    return (
                      <button
                        ref={index === 0 ? mobileFirstPadRef : null}
                        key={pad.id}
                        type="button"
                        className={tower ? "occupied" : ""}
                        onClick={() => handlePad(pad)}
                        disabled={terminal || game.paused}
                        aria-label={
                          tower
                            ? `${PAD_ZONES[index]} 노드, 레벨 ${tower.level} ${towerName(tower.type)} 타워 선택`
                            : `${PAD_ZONES[index]} 빈 노드에 ${towerName(pendingTowerType)} 타워 건설`
                        }
                      >
                        <span>N{String(index + 1).padStart(2, "0")}</span>
                        <small>{tower ? towerName(tower.type) : PAD_ZONES[index]}</small>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </section>

          <section className="panel-section detail-section">
            {selectedTower ? (
              <>
                <div className="selected-header">
                  <span className={`large-glyph ${selectedTower.type}`} aria-hidden="true">
                    {selectedMeta.icon}
                  </span>
                  <div>
                    <p>SELECTED UNIT</p>
                    <h2>{selectedMeta.name} 타워</h2>
                    <span>LEVEL {selectedTower.level}</span>
                  </div>
                  <button
                    type="button"
                    className="close-button"
                    onClick={cancelSelection}
                    aria-label="타워 선택 취소"
                    aria-keyshortcuts="Escape"
                  >
                    ×
                  </button>
                </div>

                <p className="tower-description">{selectedMeta.detail}</p>

                <div className="tower-stats">
                  <div>
                    <span>화력</span>
                    <strong>{Math.round(selectedTower.damage)}</strong>
                  </div>
                  <div>
                    <span>사거리</span>
                    <strong>{Math.round(selectedTower.range)}</strong>
                  </div>
                  <div>
                    <span>공격속도</span>
                    <strong>{selectedTower.fireRate?.toFixed?.(1) ?? "—"}/s</strong>
                  </div>
                </div>

                <div className="targeting">
                  <span>공격 우선순위</span>
                  <div>
                    {TARGET_MODES.map((mode) => (
                      <button
                        key={mode.value}
                        type="button"
                        className={selectedTower.targetMode === mode.value ? "active" : ""}
                        onClick={() => setTargetMode(mode.value)}
                        aria-pressed={selectedTower.targetMode === mode.value}
                        disabled={terminal}
                      >
                        {mode.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="tower-actions">
                  <button
                    className="upgrade-button"
                    type="button"
                    onClick={upgradeSelected}
                    disabled={terminal || selectedTower.level >= 3 || game.gold < nextUpgradeCost}
                    aria-keyshortcuts="U"
                  >
                    <span>
                      <strong>{selectedTower.level >= 3 ? "최고 레벨" : "타워 강화"}</strong>
                      <small>{selectedTower.level >= 3 ? "MAX" : "U 키"}</small>
                    </span>
                    {nextUpgradeCost != null && <em>{nextUpgradeCost} E</em>}
                  </button>
                  <button
                    className="sell-button"
                    type="button"
                    onClick={sellSelected}
                    disabled={terminal}
                    aria-keyshortcuts="S"
                  >
                    회수 <span>{sellValue} E</span>
                  </button>
                </div>
              </>
            ) : (
              <div className="briefing">
                <p>MISSION BRIEF</p>
                <h2>빛의 길목을 사수하세요</h2>
                <p>
                  붉은 포털에서 유입되는 침입 신호가 오른쪽 코어에 도달하기 전에 모두 차단해야 합니다.
                </p>
                <ol>
                  <li>
                    <span>01</span>
                    <div>
                      <strong>타워 선택</strong>
                      <small>역할이 다른 네 가지 방어 시스템</small>
                    </div>
                  </li>
                  <li>
                    <span>02</span>
                    <div>
                      <strong>노드에 배치</strong>
                      <small>사거리가 길목을 넓게 덮도록 설계</small>
                    </div>
                  </li>
                  <li>
                    <span>03</span>
                    <div>
                      <strong>웨이브 호출</strong>
                      <small>처치 보상으로 강화와 확장</small>
                    </div>
                  </li>
                </ol>
                <div className="intel-note">
                  <span aria-hidden="true">i</span>
                  <p>
                    <strong>전술 정보</strong>
                    빙결로 적을 모은 뒤 캐논으로 공격하면 효율적입니다.
                  </p>
                </div>
              </div>
            )}
          </section>
        </aside>
      </div>

      <footer className="footer">
        <p>
          <span className="status-dot live" />
          OFFLINE READY · 외부 자산 없이 브라우저에서 실행
        </p>
        <p>
          <kbd>1—4</kbd> 타워 선택 <kbd>P</kbd> 정지 <kbd>F</kbd> 속도 <kbd>ESC</kbd> 취소
        </p>
      </footer>
    </main>
  );
}
