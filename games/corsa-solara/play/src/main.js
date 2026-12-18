import { createRng, RACE_CONFIG } from './config.js';
import { CAR_CLASSES, drawCar25D } from './cars.js';
import { buildTrack, TRACK_DEFS } from './tracks.js';
import { createCarState, resolveCarCollisions, stepCarPhysics, updateGearAndRpm, updateStandings } from './physics.js';
import { buildRivalLineup, computeAiInput } from './ai.js';
import { ParticleSystem } from './particles.js';
import { AudioEngine } from './audio.js';
import { GameRenderer } from './renderer.js';
import { drawHud, formatTime } from './hud.js';
import { InputController } from './input.js';
import { buildShotScene } from './shots.js';

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');

const titleOverlay = document.getElementById('title-overlay');
const pauseOverlay = document.getElementById('pause-overlay');
const podiumOverlay = document.getElementById('podium-overlay');
const carGridEl = document.getElementById('car-grid');
const trackGridEl = document.getElementById('track-grid');
const startBtn = document.getElementById('start-race-btn');
const mouseSteerToggle = document.getElementById('mouse-steer-toggle');
const resumeBtn = document.getElementById('resume-btn');
const pauseRestartBtn = document.getElementById('pause-restart-btn');
const pauseMenuBtn = document.getElementById('pause-menu-btn');
const replayBtn = document.getElementById('replay-btn');
const nextTrackBtn = document.getElementById('next-track-btn');
const garageBtn = document.getElementById('garage-btn');
const muteChip = document.getElementById('mute-chip');

const app = {
  selectedCarId: CAR_CLASSES[0].id,
  selectedTrackId: TRACK_DEFS[0].id,
  mode: 'title', // 'title' | 'countdown' | 'racing' | 'paused' | 'finished' | 'shot'
  track: null,
  cars: [],
  playerCar: null,
  particles: null,
  renderer: null,
  audio: new AudioEngine(),
  rng: createRng(1001),
  raceTime: 0,
  timeSec: 0,
  countdown: {
    timer: 0,
    litLights: 0,
    holdDuration: 0.65,
    goBannerTimer: 0,
  },
  celebrating: false,
  accum: 0,
  lastTs: 0,
  viewW: 1280,
  viewH: 720,
};

const input = new InputController(canvas, {
  onRestart: () => {
    if (app.mode === 'racing' || app.mode === 'countdown' || app.mode === 'paused' || app.mode === 'finished') {
      startRace();
    }
  },
  onPause: () => {
    if (app.mode === 'racing') setMode('paused');
    else if (app.mode === 'paused') setMode('racing');
  },
  onMute: () => {
    const muted = app.audio.toggleMute();
    if (muteChip) muteChip.textContent = muted ? 'SOUND: OFF (M)' : 'SOUND: ON (M)';
  },
  onConfirm: () => {
    if (app.mode === 'title') startRace();
    else if (app.mode === 'finished') startRace();
  },
  onAnyInteraction: () => {
    app.audio.unlock();
  },
});

function resizeCanvas() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  app.viewW = Math.max(320, window.innerWidth);
  app.viewH = Math.max(240, window.innerHeight);
  canvas.width = Math.round(app.viewW * dpr);
  canvas.height = Math.round(app.viewH * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function setMode(nextMode) {
  app.mode = nextMode;
  titleOverlay.classList.toggle('hidden', nextMode !== 'title');
  pauseOverlay.classList.toggle('hidden', nextMode !== 'paused');
  podiumOverlay.classList.toggle('hidden', nextMode !== 'finished');
  if (nextMode !== 'racing' && nextMode !== 'countdown') {
    app.audio.updateCar(null, false);
  }
}

function populateSelectorUI() {
  carGridEl.innerHTML = '';
  for (const cls of CAR_CLASSES) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `choice-card car-card${cls.id === app.selectedCarId ? ' selected' : ''}`;
    btn.dataset.id = cls.id;
    btn.innerHTML = `
      <div class="car-preview-wrap"><canvas class="car-preview" width="96" height="44"></canvas></div>
      <div class="card-title">${cls.name}</div>
      <div class="card-sub">${cls.subtitle}</div>
      <div class="stat-bars">
        <div class="stat-row"><span>SPD</span><div class="bar"><i style="width:${cls.stats.speed}%"></i></div></div>
        <div class="stat-row"><span>ACC</span><div class="bar"><i style="width:${cls.stats.accel}%"></i></div></div>
        <div class="stat-row"><span>GRP</span><div class="bar"><i style="width:${cls.stats.handling}%"></i></div></div>
        <div class="stat-row"><span>DRF</span><div class="bar"><i style="width:${cls.stats.drift}%"></i></div></div>
      </div>
    `;
    // Render crisp live 2.5D miniature car silhouette inside the card
    const pCanvas = btn.querySelector('canvas');
    const pCtx = pCanvas.getContext('2d');
    drawCar25D(pCtx, { x: 48, y: 23, angle: -0.08, steerAngle: 0.12, braking: false, driftIntensity: 0, cls }, { scale: 1.38 });

    btn.addEventListener('click', () => {
      app.selectedCarId = cls.id;
      app.audio.unlock();
      updateSelectorHighlight();
    });
    carGridEl.appendChild(btn);
  }

  trackGridEl.innerHTML = '';
  for (const t of TRACK_DEFS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `choice-card track-card${t.id === app.selectedTrackId ? ' selected' : ''}`;
    btn.dataset.id = t.id;
    btn.innerHTML = `
      <div class="track-badge">${t.region}</div>
      <div class="card-title">${t.name}</div>
      <div class="card-desc">${t.description}</div>
    `;
    btn.addEventListener('click', () => {
      app.selectedTrackId = t.id;
      app.audio.unlock();
      updateSelectorHighlight();
      if (app.mode === 'title') loadAttractScene(t.id);
    });
    trackGridEl.appendChild(btn);
  }
}

function updateSelectorHighlight() {
  for (const el of carGridEl.querySelectorAll('.choice-card')) {
    el.classList.toggle('selected', el.dataset.id === app.selectedCarId);
  }
  for (const el of trackGridEl.querySelectorAll('.choice-card')) {
    el.classList.toggle('selected', el.dataset.id === app.selectedTrackId);
  }
}

function buildRaceGrid(track, playerClassId, isAttract = false) {
  const rivals = buildRivalLineup(playerClassId);
  const cars = [];
  for (let i = 0; i < RACE_CONFIG.fieldSize; i++) {
    if (!isAttract && i === 3) {
      cars.push(createCarState({
        id: 'player',
        name: 'You',
        classId: playerClassId,
        isPlayer: true,
        gridIndex: i,
        track,
      }));
    } else {
      const rIdx = !isAttract && i > 3 ? i - 1 : i % rivals.length;
      const r = rivals[rIdx];
      cars.push(createCarState({
        id: `ai-${i}`,
        name: r.name,
        classId: r.classId,
        bodyColor: r.bodyColor,
        secondaryColor: r.secondaryColor,
        isPlayer: false,
        gridIndex: i,
        track,
        aiProfile: { ...r },
      }));
    }
  }
  return cars;
}

function loadAttractScene(trackId) {
  const track = buildTrack(trackId);
  const cars = buildRaceGrid(track, app.selectedCarId, true);
  // Scatter demo cars smoothly along the seafront straight so the live backdrop is full of motion
  const n = track.samples.length;
  cars.forEach((c, idx) => {
    const sp = track.samples[(n - 24 + idx * 8) % n];
    const lat = (idx % 2 === 0 ? -1 : 1) * 20;
    c.x = sp.x + sp.nx * lat;
    c.y = sp.y + sp.ny * lat;
    c.angle = sp.angle;
    c.vx = sp.tx * 340;
    c.vy = sp.ty * 340;
    c.forwardSpeed = 340;
    c.speed = 340;
    c.trackIdx = (n - 24 + idx * 8) % n;
  });
  app.track = track;
  app.cars = cars;
  app.playerCar = cars[0];
  app.particles = new ParticleSystem(track.bounds);
  app.renderer = new GameRenderer(track);
  app.renderer.snapCamera(cars[0].x, cars[0].y, 0.92);
}

function startRace() {
  app.audio.unlock();
  app.rng = createRng((Date.now() & 0xffff) || 42);
  app.track = buildTrack(app.selectedTrackId);
  app.cars = buildRaceGrid(app.track, app.selectedCarId, false);
  app.playerCar = app.cars.find((c) => c.isPlayer);
  app.particles = new ParticleSystem(app.track.bounds);
  app.renderer = new GameRenderer(app.track);
  app.raceTime = 0;
  app.celebrating = false;
  app.countdown = {
    timer: 0,
    litLights: 0,
    holdDuration: RACE_CONFIG.launchHoldMin + app.rng() * (RACE_CONFIG.launchHoldMax - RACE_CONFIG.launchHoldMin),
    goBannerTimer: 0,
  };
  const f0 = app.track.samples[0];
  app.renderer.snapCamera(f0.x - f0.tx * 115, f0.y - f0.ty * 115, 0.98);
  setMode('countdown');
}

function populatePodiumCard(cars, playerCar, track) {
  const sorted = updateStandings(cars);
  const placeLabels = ['1ST PLACE', '2ND PLACE', '3RD PLACE', '4TH PLACE', '5TH PLACE', '6TH PLACE'];
  document.getElementById('podium-rank').textContent = placeLabels[playerCar.place - 1] || `P${playerCar.place}`;
  document.getElementById('podium-circuit').textContent = `${track.name} · ${playerCar.cls.name}`;
  document.getElementById('podium-total').textContent = formatTime(playerCar.finishTime || app.raceTime);
  document.getElementById('podium-best').textContent = formatTime(playerCar.bestLap);

  const listEl = document.getElementById('standings-list');
  listEl.innerHTML = '';
  for (const c of sorted) {
    const li = document.createElement('li');
    li.className = c.isPlayer ? 'standing-row is-player' : 'standing-row';
    const gap = c.place === 1 ? formatTime(c.finishTime || app.raceTime) : `+${Math.max(0.05, (c.finishTime || app.raceTime + c.place * 0.48) - (sorted[0].finishTime || app.raceTime)).toFixed(2)}s`;
    li.innerHTML = `
      <span class="st-pos">P${c.place}</span>
      <span class="st-dot" style="background:${c.bodyColor}"></span>
      <span class="st-name">${c.name} <small>${c.cls.name}</small></span>
      <span class="st-time">${gap}</span>
    `;
    listEl.appendChild(li);
  }
}

function stepSimulation(dt) {
  app.timeSec += dt;

  if (app.mode === 'title') {
    for (const c of app.cars) {
      const aiIn = computeAiInput(c, app.track, app.cars, null, dt);
      stepCarPhysics(c, aiIn, app.track, app.cars, app.timeSec, dt, app.particles, app.rng);
    }
    resolveCarCollisions(app.cars, app.particles, app.rng);
    app.particles.update(dt);
    app.renderer.updateCamera(app.cars[0], dt);
    return;
  }

  if (app.mode === 'countdown') {
    const cd = app.countdown;
    cd.timer += dt;
    const drv = input.getDrivingInput();
    app.playerCar.throttle = drv.throttle;
    for (const c of app.cars) {
      if (!c.isPlayer) c.throttle = cd.litLights >= 3 ? 0.78 : 0.35;
      updateGearAndRpm(c, dt, true);
      if (c.throttle > 0.5 && app.rng() < 0.22) {
        app.particles.spawnExhaustPuff(c, app.rng);
      }
    }
    app.particles.update(dt);
    app.audio.updateCar(app.playerCar, true);

    const lightsTarget = Math.min(RACE_CONFIG.countdownLights, Math.floor(cd.timer / RACE_CONFIG.countdownStepSec));
    if (lightsTarget > cd.litLights) {
      cd.litLights = lightsTarget;
      app.audio.playStartBeep(false);
    }

    const goAt = RACE_CONFIG.countdownLights * RACE_CONFIG.countdownStepSec + cd.holdDuration;
    if (cd.timer >= goAt) {
      // LIGHTS OUT! Award clean launch boost if player is holding throttle in rev zone
      if (app.playerCar.throttle > 0.5 && app.playerCar.rpm > 0.48) {
        app.playerCar.launchBoostTimer = RACE_CONFIG.launchBoostDuration;
        for (let k = 0; k < 6; k++) app.particles.spawnExhaustPuff(app.playerCar, app.rng);
      }
      cd.goBannerTimer = 1.65;
      app.audio.playStartBeep(true);
      setMode('racing');
    }
    app.renderer.updateCamera(app.playerCar, dt);
    return;
  }

  if (app.mode === 'racing' || app.mode === 'finished') {
    if (app.mode === 'racing') app.raceTime += dt;
    if (app.countdown.goBannerTimer > 0) {
      app.countdown.goBannerTimer = Math.max(0, app.countdown.goBannerTimer - dt);
    }

    const playerInput = app.mode === 'racing'
      ? input.getDrivingInput()
      : computeAiInput(app.playerCar, app.track, app.cars, app.playerCar, dt);

    for (const c of app.cars) {
      const inp = c.isPlayer ? playerInput : computeAiInput(c, app.track, app.cars, app.playerCar, dt);
      const ev = stepCarPhysics(c, inp, app.track, app.cars, app.raceTime, dt, app.particles, app.rng);
      if (c.isPlayer && app.mode === 'racing') {
        if (ev.barrierHit > 0) app.renderer.addShake(ev.barrierHit * 9.5);
        if (ev.kerbRumble > 0.35) app.renderer.addShake(ev.kerbRumble * 1.4);
        if (ev.gearChanged) app.audio.playGearPop();
        if (ev.lapCompleted && !ev.raceFinished) app.audio.playLapChime();
        if (ev.raceFinished) {
          app.celebrating = true;
          app.audio.playFinishFanfare();
          const f0 = app.track.samples[0];
          app.particles.spawnFinishConfetti(f0.x + f0.tx * 20, f0.y + f0.ty * 20, f0.angle, app.rng);
          populatePodiumCard(app.cars, app.playerCar, app.track);
          setMode('finished');
        }
      }
    }

    const bump = resolveCarCollisions(app.cars, app.particles, app.rng);
    if (bump > 0.15 && app.mode === 'racing') app.renderer.addShake(bump * 7.5);

    updateStandings(app.cars);
    app.particles.update(dt);
    app.audio.updateCar(app.playerCar, app.mode === 'racing');

    if (app.mode === 'finished') {
      const f0 = app.track.samples[0];
      app.renderer.updateCamera(app.playerCar, dt, { x: f0.x - 135, y: f0.y + 18, zoom: 0.98 });
    } else {
      app.renderer.updateCamera(app.playerCar, dt);
    }
  }
}

function renderFrame() {
  if (!app.renderer) return;
  app.renderer.render(ctx, app.viewW, app.viewH, {
    cars: app.cars,
    particles: app.particles,
    playerCar: app.playerCar,
    timeSec: app.timeSec,
    celebrating: app.celebrating,
  });

  if (app.mode !== 'title') {
    drawHud(ctx, app.viewW, app.viewH, {
      playerCar: app.playerCar,
      cars: app.cars,
      track: app.track,
      raceTime: app.raceTime,
      mode: app.mode === 'shot' ? app.shotHudMode : app.mode,
      countdown: app.countdown,
    });
  }
}

function frameLoop(ts) {
  if (!app.lastTs) app.lastTs = ts;
  const rawDt = Math.min(RACE_CONFIG.maxFrameDt, (ts - app.lastTs) / 1000);
  app.lastTs = ts;

  if (app.mode !== 'paused' && app.mode !== 'shot') {
    app.accum += rawDt;
    while (app.accum >= RACE_CONFIG.fixedDt) {
      stepSimulation(RACE_CONFIG.fixedDt);
      app.accum -= RACE_CONFIG.fixedDt;
    }
  }
  renderFrame();
  requestAnimationFrame(frameLoop);
}

function bindButtons() {
  startBtn.addEventListener('click', () => startRace());
  mouseSteerToggle.addEventListener('change', (e) => input.setMouseSteer(e.target.checked));
  resumeBtn.addEventListener('click', () => setMode('racing'));
  pauseRestartBtn.addEventListener('click', () => startRace());
  pauseMenuBtn.addEventListener('click', () => {
    loadAttractScene(app.selectedTrackId);
    setMode('title');
  });
  replayBtn.addEventListener('click', () => startRace());
  nextTrackBtn.addEventListener('click', () => {
    const idx = TRACK_DEFS.findIndex((t) => t.id === app.selectedTrackId);
    app.selectedTrackId = TRACK_DEFS[(idx + 1) % TRACK_DEFS.length].id;
    updateSelectorHighlight();
    startRace();
  });
  garageBtn.addEventListener('click', () => {
    loadAttractScene(app.selectedTrackId);
    setMode('title');
  });
  muteChip.addEventListener('click', () => {
    app.audio.unlock();
    const muted = app.audio.toggleMute();
    muteChip.textContent = muted ? 'SOUND: OFF (M)' : 'SOUND: ON (M)';
  });

  window.addEventListener('keydown', (e) => {
    if (app.mode !== 'title') return;
    const carIdx = CAR_CLASSES.findIndex((c) => c.id === app.selectedCarId);
    const trkIdx = TRACK_DEFS.findIndex((t) => t.id === app.selectedTrackId);
    if (e.code === 'ArrowRight' || e.code === 'KeyD') {
      app.selectedCarId = CAR_CLASSES[(carIdx + 1) % CAR_CLASSES.length].id;
      updateSelectorHighlight();
    } else if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
      app.selectedCarId = CAR_CLASSES[(carIdx - 1 + CAR_CLASSES.length) % CAR_CLASSES.length].id;
      updateSelectorHighlight();
    } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
      app.selectedTrackId = TRACK_DEFS[(trkIdx + 1) % TRACK_DEFS.length].id;
      updateSelectorHighlight();
      loadAttractScene(app.selectedTrackId);
    } else if (e.code === 'ArrowUp' || e.code === 'KeyW') {
      app.selectedTrackId = TRACK_DEFS[(trkIdx - 1 + TRACK_DEFS.length) % TRACK_DEFS.length].id;
      updateSelectorHighlight();
      loadAttractScene(app.selectedTrackId);
    } else if (e.key >= '1' && e.key <= '4') {
      app.selectedCarId = CAR_CLASSES[Number(e.key) - 1].id;
      updateSelectorHighlight();
    }
  });
}

function boot() {
  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);
  populateSelectorUI();
  bindButtons();

  const params = new URLSearchParams(window.location.search);
  const shotName = params.get('shot');
  if (shotName) {
    const seed = Number.parseInt(params.get('seed') || '42', 10) || 42;
    const scene = buildShotScene(shotName, seed);
    app.track = scene.track;
    app.cars = scene.cars;
    app.playerCar = scene.playerCar;
    app.particles = scene.particles;
    app.renderer = scene.renderer;
    app.raceTime = scene.raceTime;
    app.timeSec = scene.timeSec;
    app.celebrating = scene.celebrating;
    app.countdown = scene.countdown;
    app.shotHudMode = scene.mode;
    app.mode = 'shot';
    titleOverlay.classList.add('hidden');
    pauseOverlay.classList.add('hidden');
    if (scene.showPodium) {
      populatePodiumCard(scene.cars, scene.playerCar, scene.track);
      podiumOverlay.classList.remove('hidden');
    } else {
      podiumOverlay.classList.add('hidden');
    }
    renderFrame();
    window.__CORSA_READY__ = true;
    return;
  }

  loadAttractScene(app.selectedTrackId);
  setMode('title');
  requestAnimationFrame(frameLoop);
}

boot();
