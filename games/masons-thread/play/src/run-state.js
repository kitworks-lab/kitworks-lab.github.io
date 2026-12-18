import { TILE, TUNING, WINGS } from './config.js';
import { computeShortestPath, generateWingMaze, idxOf } from './maze-gen.js';
import { stepMechanics } from './mechanics.js';
import { createPlayer, stepPlayer } from './player.js';
import { createToolsState, stepToolEffects } from './tools.js';
import { computeScentField, createVisibilityState, revealArea, revealAroundPlayer } from './visibility.js';

export function computeRunGrade({ steps, parSteps, wrongTurns, oil }) {
  let score = 100;
  if (steps > parSteps) {
    score -= Math.min(34, (steps - parSteps) * 1.4);
  } else {
    score += Math.min(10, (parSteps - steps) * 0.6);
  }
  score -= wrongTurns * 9;
  if (oil >= 55) score += 8;
  else if (oil < 20) score -= 12;

  if (score >= 90) return 'S';
  if (score >= 76) return 'A';
  if (score >= 60) return 'B';
  return 'C';
}

export function formatClock(seconds) {
  const safe = Math.max(0, seconds);
  const mins = Math.floor(safe / 60);
  const secs = Math.floor(safe % 60);
  const tenths = Math.floor((safe * 10) % 10);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${tenths}`;
}

export class MazeRunEngine {
  constructor(audio = null) {
    this.audio = audio;
    this.mode = 'title'; // 'title' | 'playing' | 'wingClear' | 'oilOut' | 'expeditionComplete'
    this.wingIndex = 0;
    this.unlockedWings = WINGS.length; // All 5 wings selectable on expedition card for instant playtesting
    this.bestGrades = new Map();
    this.elapsed = 0;
    this.animClock = 0;
    this.steps = 0;
    this.wrongTurns = 0;
    this.shortcutsBreached = 0;
    this.oil = TUNING.oilMax;
    this.keysHeld = new Set();
    this.unlockedGates = new Set();
    this.turnstilePhase = 0;
    this.turnstilePulse = 0;
    this.turnstileToggles = 0;
    this.wrongTurnFlash = 0;
    this.screenShake = 0;
    this.gustSoundCooldown = 0;
    this.activePocketId = -1;
    this.activePocketMaxDepth = 0;
    this.penalizedPockets = new Set();
    this.lanternRadius = TUNING.lanternBaseRadius;
    this.grade = 'A';
    this.confetti = [];
    this.ambientMotes = [];
    this.finishAnim = 0;
    this.cameraX = 0;
    this.cameraY = 0;
    this.cameraZoom = 1;
    this.cameraLocked = false;

    this.loadWing(0, false);
  }

  loadWing(index, startPlaying = true) {
    const safeIdx = Math.max(0, Math.min(WINGS.length - 1, index));
    this.wingIndex = safeIdx;
    this.maze = generateWingMaze(safeIdx);
    this.vis = createVisibilityState(this.maze);
    this.tools = createToolsState(this.maze.config.breachCharges);
    this.player = createPlayer(this.maze.startX, this.maze.startY);
    this.player.tileIdx = idxOf(this.maze.cols, this.maze.startX, this.maze.startY);

    this.elapsed = 0;
    this.steps = 0;
    this.wrongTurns = 0;
    this.shortcutsBreached = 0;
    this.oil = TUNING.oilMax;
    this.keysHeld = new Set();
    this.unlockedGates = new Set();
    this.turnstilePhase = 0;
    this.turnstilePulse = 0;
    this.turnstileToggles = 0;
    this.wrongTurnFlash = 0;
    this.screenShake = 0;
    this.activePocketId = -1;
    this.activePocketMaxDepth = 0;
    this.penalizedPockets = new Set();
    this.confetti = [];
    this.finishAnim = 0;
    this.cameraZoom = 1;
    this.cameraLocked = false;

    computeScentField(this.maze, this.vis, this);
    this.lanternRadius = revealAroundPlayer(this.maze, this.vis, this.player.x, this.player.y, this);
    this.cameraX = this.player.x;
    this.cameraY = this.player.y;
    this.seedAmbientMotes();

    this.mode = startPlaying ? 'playing' : 'title';
    if (!startPlaying) {
      this.revealTitlePreview(55);
    }
  }

  revealTitlePreview(targetPct = 55) {
    const { maze, vis } = this;
    const { dist } = computeShortestPath(maze, maze.startIdx, -1, {
      fullField: true,
      allowTile: (t) => t !== TILE.WALL && t !== TILE.CRACKED,
    });
    const ordered = [];
    for (let i = 0; i < dist.length; i++) {
      if (dist[i] >= 0) ordered.push({ i, d: dist[i] });
    }
    ordered.sort((a, b) => a.d - b.d);
    for (const item of ordered) {
      if (vis.explorationPct >= targetPct) break;
      revealArea(maze, vis, item.i % maze.cols, Math.floor(item.i / maze.cols), 1.6);
    }
    for (let i = 0; i < vis.explored.length; i++) {
      if (vis.explored[i]) vis.visible[i] = Math.max(vis.visible[i], 0.64);
    }
    this.cameraX = maze.cols * 0.5;
    this.cameraY = maze.rows * 0.5;
  }

  seedAmbientMotes() {
    this.ambientMotes = [];
    const { cols, rows } = this.maze;
    for (let i = 0; i < 42; i++) {
      this.ambientMotes.push({
        x: 1 + ((i * 7.31) % (cols - 2)),
        y: 1 + ((i * 4.97) % (rows - 2)),
        phase: i * 0.7,
        size: 1.5 + (i % 3) * 0.7,
      });
    }
  }

  startWing(index = this.wingIndex) {
    this.loadWing(index, true);
  }

  retryWing() {
    this.loadWing(this.wingIndex, true);
  }

  nextWing() {
    if (this.wingIndex + 1 < WINGS.length) {
      this.loadWing(this.wingIndex + 1, true);
    } else {
      this.loadWing(0, true);
    }
  }

  completeWing() {
    if (this.mode === 'wingClear' || this.mode === 'expeditionComplete') return;
    this.grade = computeRunGrade({
      steps: this.steps,
      parSteps: this.maze.parSteps,
      wrongTurns: this.wrongTurns,
      oil: this.oil,
    });
    const prev = this.bestGrades.get(this.wingIndex);
    const rank = { S: 4, A: 3, B: 2, C: 1 };
    if (!prev || rank[this.grade] > rank[prev]) {
      this.bestGrades.set(this.wingIndex, this.grade);
    }
    this.mode = this.wingIndex === WINGS.length - 1 ? 'expeditionComplete' : 'wingClear';
    this.finishAnim = 0.01;
    this.spawnVictoryConfetti();
    if (this.audio) this.audio.playVictory();
  }

  spawnVictoryConfetti() {
    this.confetti = [];
    const ex = this.maze.exitX + 0.5;
    const ey = this.maze.exitY + 0.5;
    const colors = ['#ffb938', '#fff1bc', '#e6482e', '#1db3a2', '#f4ecd8'];
    for (let i = 0; i < 48; i++) {
      const ang = (i / 48) * Math.PI * 2 + (i % 3) * 0.14;
      const spd = 1.1 + (i % 7) * 0.45;
      this.confetti.push({
        x: ex,
        y: ey,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        rot: i * 0.4,
        vrot: (i % 2 === 0 ? 1 : -1) * (3 + (i % 4)),
        w: 0.11 + (i % 3) * 0.03,
        h: 0.06 + (i % 2) * 0.03,
        color: colors[i % colors.length],
        age: 0,
        life: 3.5 + (i % 4) * 0.6,
      });
    }
  }

  triggerOilOut() {
    if (this.mode !== 'playing') return;
    this.oil = 0;
    this.mode = 'oilOut';
    if (this.audio) this.audio.playOilOut();
  }

  step(dt, input = {}) {
    const safeDt = Math.min(0.05, Math.max(0, dt));
    this.animClock += safeDt;

    if (this.screenShake > 0) {
      this.screenShake = Math.max(0, this.screenShake - safeDt * 1.8);
    }

    if (this.mode === 'playing') {
      this.elapsed += safeDt;
      stepPlayer(this, input, safeDt);
      stepMechanics(this, safeDt);
      stepToolEffects(this, safeDt);

      // Base lantern oil drain + sprint drain
      const drainScale = this.maze.config.oilDrainScale;
      let drain = TUNING.oilBaseDrainPerSec * drainScale;
      if (this.player.sprinting) drain += TUNING.oilSprintExtraPerSec;
      this.oil = Math.max(0, this.oil - drain * safeDt);

      this.lanternRadius = revealAroundPlayer(this.maze, this.vis, this.player.x, this.player.y, this);

      if (this.oil <= 0.001 && this.mode === 'playing') {
        this.triggerOilOut();
      }
    } else if (this.mode === 'wingClear' || this.mode === 'expeditionComplete') {
      this.finishAnim += safeDt;
      stepToolEffects(this, safeDt);
      for (const c of this.confetti) {
        c.age += safeDt;
        c.x += c.vx * safeDt;
        c.y += c.vy * safeDt;
        c.vx *= Math.pow(0.28, safeDt);
        c.vy *= Math.pow(0.28, safeDt);
        c.rot += c.vrot * safeDt;
      }
    } else {
      stepToolEffects(this, safeDt);
    }

    // Smooth camera tracking with slight look-ahead in facing direction
    if (!this.cameraLocked && this.mode !== 'title') {
      const leadX = this.mode === 'playing' ? Math.cos(this.player.facing) * 0.55 : 0;
      const leadY = this.mode === 'playing' ? Math.sin(this.player.facing) * 0.45 : 0;
      const tx = this.player.x + leadX;
      const ty = this.player.y + leadY;
      const lerp = 1 - Math.pow(0.0015, safeDt);
      this.cameraX += (tx - this.cameraX) * lerp;
      this.cameraY += (ty - this.cameraY) * lerp;
    }
  }

  getSummary() {
    const exitDist = this.vis.exitDist[this.player.tileIdx];
    return {
      mode: this.mode,
      wingIndex: this.wingIndex,
      wingRoman: this.maze.config.roman,
      wingName: this.maze.config.name,
      elapsed: this.elapsed,
      clock: formatClock(this.elapsed),
      steps: this.steps,
      parSteps: this.maze.parSteps,
      wrongTurns: this.wrongTurns,
      shortcutsBreached: this.shortcutsBreached,
      oil: Math.round(this.oil),
      explorationPct: this.vis.explorationPct,
      breachCharges: this.tools.breachCharges,
      maxBreachCharges: this.tools.maxBreachCharges,
      pingCooldown: this.tools.pingCooldown,
      keysHeld: [...this.keysHeld],
      turnstilePhase: this.turnstilePhase,
      grade: this.grade,
      stepsToExit: exitDist >= 0 ? exitDist : 0,
    };
  }
}
