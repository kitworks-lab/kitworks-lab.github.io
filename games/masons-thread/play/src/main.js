import { KEY_TYPE, TILE, WINGS } from './config.js';
import { MazeAudio } from './audio.js';
import { AutomapRenderer } from './automap.js';
import { setMouseWalkTarget } from './player.js';
import { MazeRenderer } from './renderer.js';
import { MazeRunEngine } from './run-state.js';
import { applyShotPreset, installDebugBridge } from './shots.js';
import { createMazeTextures } from './textures.js';
import { findAdjacentCrackedWall, toggleChalkMark, triggerResonancePing, useChiselBreach } from './tools.js';

const $ = (id) => document.getElementById(id);

function fitCanvas(canvas, minW, minH) {
  const r = canvas.parentElement.getBoundingClientRect();
  const w = Math.max(minW, Math.floor(r.width));
  const h = Math.max(minH, Math.floor(r.height));
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
}

function boot() {
  const mazeCanvas = $('maze-canvas');
  const mapCanvas = $('map-canvas');
  if (!mazeCanvas || !mapCanvas) return;

  const audio = new MazeAudio();
  const textures = createMazeTextures();
  const engine = new MazeRunEngine(audio);
  const mazeRenderer = new MazeRenderer(mazeCanvas, textures);
  const automapRenderer = new AutomapRenderer(mapCanvas, textures);

  const els = {
    wingPill: $('hud-wing'),
    clock: $('hud-clock'),
    steps: $('hud-steps'),
    wrong: $('hud-wrong'),
    oilVal: $('hud-oil-val'),
    oilFill: $('hud-oil-fill'),
    oilWrap: $('hud-oil-wrap'),
    mapPct: $('hud-map-pct'),
    folioSub: $('folio-wing-sub'),
    folioBarFill: $('folio-map-fill'),
    folioBarLabel: $('folio-map-label'),
    btnPing: $('btn-ping'),
    pingMeta: $('ping-meta'),
    btnBreach: $('btn-breach'),
    breachMeta: $('breach-meta'),
    btnChalk: $('btn-chalk'),
    keySlots: $('key-slots'),
    btnRetry: $('btn-retry'),
    btnSound: $('btn-sound'),
    titleOverlay: $('title-overlay'),
    wingPicker: $('wing-picker'),
    btnStart: $('btn-start'),
    ledgerOverlay: $('ledger-overlay'),
    ledgerTitle: $('ledger-title'),
    ledgerGrade: $('ledger-grade'),
    ledgerStats: $('ledger-stats'),
    btnNextWing: $('btn-next-wing'),
    btnReplayWing: $('btn-replay-wing'),
    oilOverlay: $('oil-overlay'),
    oilOutDesc: $('oil-out-desc'),
    btnOilRetry: $('btn-oil-retry'),
  };

  const keysDown = new Set();
  let hoverTile = null;
  let selectedTitleWing = 0;

  const resizeCanvases = () => {
    fitCanvas(mazeCanvas, 480, 360);
    fitCanvas(mapCanvas, 220, 220);
  };

  function pointerToWorld(e) {
    const r = mazeCanvas.getBoundingClientRect();
    const sx = (e.clientX - r.left) * (mazeCanvas.width / r.width);
    const sy = (e.clientY - r.top) * (mazeCanvas.height / r.height);
    const { wx, wy } = mazeRenderer.screenToWorld(sx, sy);
    return { wx, wy, tx: Math.floor(wx), ty: Math.floor(wy) };
  }

  function buildWingPicker() {
    if (!els.wingPicker) return;
    els.wingPicker.innerHTML = '';
    for (const w of WINGS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `wing-btn${w.id === selectedTitleWing ? ' active' : ''}`;
      const best = engine.bestGrades.get(w.id);
      btn.innerHTML = `<span class="wing-roman">WING ${w.roman}</span><span class="wing-title">${w.name}</span><span class="wing-sub">${w.subtitle}${best ? ` · ★ ${best}` : ''}</span>`;
      btn.addEventListener('click', () => {
        selectedTitleWing = w.id;
        engine.loadWing(w.id, false);
        buildWingPicker();
        syncHud();
        renderNow();
      });
      els.wingPicker.appendChild(btn);
    }
  }

  function syncHud() {
    const s = engine.getSummary();
    els.wingPill.textContent = `WING ${s.wingRoman} · ${s.wingName.toUpperCase()}`;
    els.clock.textContent = s.clock;
    els.steps.textContent = `${s.steps} / PAR ${s.parSteps}`;
    els.wrong.textContent = `${s.wrongTurns}`;
    els.oilVal.textContent = `${s.oil}%`;
    els.oilFill.style.width = `${Math.max(0, Math.min(100, s.oil))}%`;
    els.oilWrap.classList.toggle('low', s.oil <= 25);
    els.mapPct.textContent = `${s.explorationPct}%`;

    els.folioSub.textContent = `WING ${s.wingRoman} · ${s.wingName}`;
    els.folioBarFill.style.width = `${s.explorationPct}%`;
    els.folioBarLabel.textContent = `MAP ${s.explorationPct}%`;

    const pingReady = s.pingCooldown <= 0.05;
    els.btnPing.classList.toggle('cooling', !pingReady);
    els.pingMeta.textContent = pingReady ? 'READY' : `${s.pingCooldown.toFixed(1)}s`;

    const nearCracked = Boolean(findAdjacentCrackedWall(engine.maze, engine.player));
    els.btnBreach.classList.toggle('highlight', nearCracked && s.breachCharges > 0);
    els.btnBreach.classList.toggle('empty', s.breachCharges <= 0);
    els.breachMeta.textContent = `×${s.breachCharges}`;

    const badges = [];
    for (const [kType, cls, label] of [[KEY_TYPE.TURQ, 'turq', 'TURQ'], [KEY_TYPE.AMBER, 'amber', 'AMBER']]) {
      if (!engine.maze.config.keys.includes(kType)) continue;
      const held = engine.keysHeld.has(kType);
      const used = engine.unlockedGates.has(kType);
      badges.push(`<span class="key-pill ${cls}${held || used ? ' owned' : ''}">${used ? `✓ ${label}` : (held ? `🔑 ${label}` : `○ ${label}`)}</span>`);
    }
    if (engine.maze.turnstiles.length > 0) {
      badges.push(`<span class="key-pill brass owned">⚙ SET ${engine.turnstilePhase === 1 ? 'A' : 'B'}</span>`);
    }
    els.keySlots.innerHTML = badges.join('');

    const isClear = engine.mode === 'wingClear' || engine.mode === 'expeditionComplete';
    els.titleOverlay.classList.toggle('hidden', engine.mode !== 'title');
    els.ledgerOverlay.classList.toggle('hidden', !isClear);
    els.oilOverlay.classList.toggle('hidden', engine.mode !== 'oilOut');

    if (isClear) {
      els.ledgerTitle.textContent = engine.mode === 'expeditionComplete'
        ? 'GRAND EXPEDITION COMPLETE'
        : `WING ${s.wingRoman} CLEARED · ${s.wingName.toUpperCase()}`;
      els.ledgerGrade.textContent = s.grade;
      const rows = [
        ['TIME', s.clock],
        ['STEPS / PAR', `${s.steps} / ${s.parSteps}`],
        ['WRONG TURNS', s.wrongTurns],
        ['SHORTCUTS', s.shortcutsBreached],
        ['MAP INKED', `${s.explorationPct}%`],
        ['OIL LEFT', `${s.oil}%`],
      ];
      els.ledgerStats.innerHTML = rows.map(([k, v]) => `<div class="stat-box"><span>${k}</span><strong>${v}</strong></div>`).join('');
      els.btnNextWing.textContent = engine.mode === 'expeditionComplete' ? 'NEW EXPEDITION →' : 'NEXT WING →';
    } else if (engine.mode === 'oilOut') {
      els.oilOutDesc.textContent = `0% OIL REMAINING · ${s.stepsToExit} STEPS FROM THE EXIT SEAL`;
    }
  }

  function renderNow() {
    mazeRenderer.render(engine, hoverTile);
    automapRenderer.render(engine);
  }

  function toggleMute() {
    els.btnSound.textContent = audio.toggleMute() ? '🔇 Muted' : '🔊 Sound';
  }

  function runAction(fn) {
    fn();
    syncHud();
  }

  function readInput() {
    return {
      up: keysDown.has('KeyW') || keysDown.has('ArrowUp'),
      down: keysDown.has('KeyS') || keysDown.has('ArrowDown'),
      left: keysDown.has('KeyA') || keysDown.has('ArrowLeft'),
      right: keysDown.has('KeyD') || keysDown.has('ArrowRight'),
      sprint: keysDown.has('ShiftLeft') || keysDown.has('ShiftRight'),
    };
  }

  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    keysDown.add(e.code);

    const confirm = e.code === 'Space' || e.code === 'Enter';
    if (engine.mode === 'title') {
      if (confirm) runAction(() => engine.startWing(selectedTitleWing));
      return;
    }
    if (engine.mode === 'wingClear' || engine.mode === 'expeditionComplete') {
      if (confirm) runAction(() => engine.nextWing());
      else if (e.code === 'KeyR') runAction(() => engine.retryWing());
      return;
    }
    if (engine.mode === 'oilOut') {
      if (confirm || e.code === 'KeyR') runAction(() => engine.retryWing());
      return;
    }

    if (e.code === 'Digit1' || e.code === 'Space') runAction(() => triggerResonancePing(engine));
    else if (e.code === 'Digit2' || e.code === 'KeyE') runAction(() => useChiselBreach(engine));
    else if (e.code === 'Digit3' || e.code === 'KeyQ') {
      runAction(() => toggleChalkMark(engine, Math.floor(engine.player.x), Math.floor(engine.player.y)));
    } else if (e.code === 'KeyR') runAction(() => engine.retryWing());
    else if (e.code === 'KeyM') toggleMute();
  });

  window.addEventListener('keyup', (e) => keysDown.delete(e.code));

  mazeCanvas.addEventListener('mousemove', (e) => {
    if (engine.mode !== 'playing') return;
    const { wx, wy, tx, ty } = pointerToWorld(e);
    if (tx >= 0 && ty >= 0 && tx < engine.maze.cols && ty < engine.maze.rows) {
      hoverTile = { x: tx, y: ty };
      engine.player.aimAngle = Math.atan2(wy - engine.player.y, wx - engine.player.x);
    } else {
      hoverTile = null;
    }
  });

  mazeCanvas.addEventListener('mouseleave', () => {
    hoverTile = null;
    engine.player.aimAngle = null;
  });

  mazeCanvas.addEventListener('click', (e) => {
    if (engine.mode !== 'playing') return;
    const { tx, ty } = pointerToWorld(e);
    if (tx < 0 || ty < 0 || tx >= engine.maze.cols || ty >= engine.maze.rows) return;
    const idx = ty * engine.maze.cols + tx;
    const dist = Math.abs(tx - Math.floor(engine.player.x)) + Math.abs(ty - Math.floor(engine.player.y));
    if (engine.maze.tiles[idx] === TILE.CRACKED && dist === 1) {
      runAction(() => useChiselBreach(engine, idx));
      return;
    }
    setMouseWalkTarget(engine, tx, ty);
  });

  mazeCanvas.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    if (engine.mode !== 'playing') return;
    const { tx, ty } = pointerToWorld(e);
    runAction(() => toggleChalkMark(engine, tx, ty));
  });

  const playingAction = (fn) => () => { if (engine.mode === 'playing') runAction(fn); };
  els.btnPing.addEventListener('click', playingAction(() => triggerResonancePing(engine)));
  els.btnBreach.addEventListener('click', playingAction(() => useChiselBreach(engine)));
  els.btnChalk.addEventListener('click', playingAction(() => toggleChalkMark(engine, Math.floor(engine.player.x), Math.floor(engine.player.y))));
  els.btnRetry.addEventListener('click', () => runAction(() => engine.retryWing()));
  els.btnSound.addEventListener('click', toggleMute);
  els.btnStart.addEventListener('click', () => runAction(() => engine.startWing(selectedTitleWing)));
  els.btnNextWing.addEventListener('click', () => runAction(() => engine.nextWing()));
  els.btnReplayWing.addEventListener('click', () => runAction(() => engine.retryWing()));
  els.btnOilRetry.addEventListener('click', () => runAction(() => engine.retryWing()));

  window.addEventListener('resize', () => { resizeCanvases(); renderNow(); });

  resizeCanvases();
  buildWingPicker();
  installDebugBridge(engine, renderNow, syncHud);

  const shot = new URLSearchParams(window.location.search).get('shot');
  if (shot && applyShotPreset(engine, shot)) {
    syncHud();
    renderNow();
    window.__SHOT_READY = true;
    return;
  }

  syncHud();
  renderNow();
  let lastTs = performance.now();
  let hudAccum = 0;

  function frame(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
    lastTs = now;
    engine.step(dt, readInput());
    renderNow();
    hudAccum += dt;
    if (hudAccum >= 0.08) {
      hudAccum = 0;
      syncHud();
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

boot();
