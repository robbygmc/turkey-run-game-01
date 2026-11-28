// World simulation: turkey physics, obstacle spawning, the chasing farmer,
// pickups, scoring and stage progression. Pure state, no drawing.
import { VIEW, TURKEY, RUN, FARMER, STAGES, OBSTACLES, STAGE_OBSTACLES, SCORE, COMBO } from './config.js';

// Small deterministic RNG so screenshot scenes and runs stay reproducible.
export function makeRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export class World {
  constructor(seed = 20261129) {
    this.reset(seed);
  }

  reset(seed = 20261129) {
    this.rng = makeRng(seed);
    this.time = 0;
    this.distance = 0;
    this.score = 0;
    this.cornEaten = 0;
    this.hearts = 3;
    this.speed = RUN.startSpeed;
    this.stageIndex = 0;
    this.stageBanner = 0;
    this.farmerGap = FARMER.startGap;
    this.surgeTimer = 8;
    this.surgeLeft = 0;
    this.invulnerable = 0;
    this.shake = 0;
    this.flash = 0;
    this.outcome = null; // 'caught' | 'escaped'
    this.events = [];
    this.popups = [];
    this.combo = 0;
    this.bestCombo = 0;
    this.particles = [];
    this.dustIn = 0;
    this.turkey = {
      x: TURKEY.x, y: VIEW.groundY - TURKEY.height, vy: 0,
      grounded: true, ducking: false, flapsLeft: 1, runPhase: 0, dead: false,
    };
    this.obstacles = [];
    this.pickups = [];
    this.spawnIn = 520;
    this.cornIn = 900;
  }

  stage() { return STAGES[this.stageIndex]; }

  emit(kind) { this.events.push(kind); }

  popup(text, x, y, color) {
    this.popups.push({ text, x, y, color: color || '#fff3c4', life: 1.1 });
  }

  // Current near-miss score multiplier (x1 when no combo is running).
  comboMultiplier() {
    return Math.min(COMBO.maxMultiplier, Math.max(1, this.combo));
  }

  spawnParticles(kind, x, y, n, spread = 90) {
    for (let i = 0; i < n && this.particles.length < 240; i++) {
      const a = this.rng() * Math.PI * 2;
      const v = spread * (0.35 + this.rng() * 0.85);
      this.particles.push({
        kind, x, y,
        vx: Math.cos(a) * v - this.speed * 0.22,
        vy: Math.sin(a) * v * 0.6 - 46,
        life: 0.55 + this.rng() * 0.75,
        maxLife: 1.3,
        size: 4 + this.rng() * 7,
        seed: this.rng() * 10,
      });
    }
  }

  updateParticles(dt) {
    for (const p of this.particles) {
      p.life -= dt;
      if (p.kind === 'feather') {
        p.vy = Math.min(46, p.vy + 130 * dt);
        p.vx *= 1 - 1.6 * dt;
        p.x += (p.vx + Math.sin(this.time * 7 + p.seed) * 26) * dt;
        p.y += p.vy * dt;
      } else if (p.kind === 'steam') {
        p.vy -= 26 * dt;
        p.x += (p.vx * 0.3 + Math.sin(this.time * 3 + p.seed) * 12) * dt;
        p.y += p.vy * dt;
        p.size += 9 * dt;
      } else if (p.kind === 'confetti') {
        p.vy = Math.min(120, p.vy + 150 * dt);
        p.x += (p.vx + Math.sin(this.time * 6 + p.seed) * 34) * dt;
        p.y += p.vy * dt;
      } else { // dust, sparkle
        p.vx *= 1 - 2.2 * dt;
        p.vy = p.kind === 'dust' ? p.vy - 12 * dt : p.vy + 40 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }
    }
    this.particles = this.particles.filter((p) => p.life > 0);
  }

  turkeyBox() {
    const t = this.turkey;
    const h = t.ducking && t.grounded ? TURKEY.duckHeight : TURKEY.height;
    return { x: t.x + 10, y: VIEW.groundY - h + (t.grounded ? 0 : (t.y - (VIEW.groundY - TURKEY.height))), w: TURKEY.width - 18, h: h - 6, top: t.y };
  }

  obstacleBox(o) {
    const spec = OBSTACLES[o.kind];
    if (o.kind === 'branch') return { x: o.x, y: VIEW.groundY - 132, w: spec.width, h: spec.height };
    if (o.kind === 'scarecrow') return { x: o.x, y: VIEW.groundY - 136, w: spec.width, h: 54 };
    if (o.kind === 'knife') return { x: o.x, y: o.y, w: spec.width, h: spec.height };
    if (o.kind === 'puddle') return { x: o.x, y: VIEW.groundY - 10, w: spec.width, h: 12 };
    return { x: o.x, y: VIEW.groundY - spec.height, w: spec.width, h: spec.height };
  }

  spawnObstacle() {
    const kinds = STAGE_OBSTACLES[this.stageIndex];
    const kind = kinds[Math.floor(this.rng() * kinds.length)];
    const o = { kind, x: VIEW.width + 140, y: 0, passed: false, hitDone: false, wobble: this.rng() * 6 };
    if (kind === 'knife') o.y = VIEW.groundY - 128;
    this.obstacles.push(o);
    // Spacing grows with speed so late-game sequences stay jumpable:
    // at full speed a jump covers ~730 px, so gaps must clear that.
    const minGap = 330 + (this.speed - RUN.startSpeed) * 0.65;
    const base = 560 - this.stageIndex * 40 + (this.speed - RUN.startSpeed) * 0.3;
    this.spawnIn = Math.max(minGap, base) + this.rng() * 320;
  }

  spawnCorn() {
    const golden = this.rng() < 0.12;
    const arc = this.rng() < 0.5;
    const n = golden ? 1 : 3 + Math.floor(this.rng() * 3);
    for (let i = 0; i < n; i++) {
      const lift = arc ? Math.sin((i / Math.max(1, n - 1)) * Math.PI) * 150 : 46;
      this.pickups.push({ x: VIEW.width + 160 + i * 64, y: VIEW.groundY - 60 - lift, golden, taken: false, bob: this.rng() * 6 });
    }
    this.cornIn = 700 + this.rng() * 900;
  }

  update(dt, input) {
    if (this.outcome) { this.updateParticles(dt); return; }
    this.time += dt;
    const t = this.turkey;

    // Speed and distance.
    this.speed = Math.min(RUN.maxSpeed, this.speed + RUN.accelPerSecond * dt);
    const meters = (this.speed * dt) / RUN.pixelsPerMeter;
    this.distance += meters;
    this.score += meters * SCORE.meter;

    // Stage progression.
    const nextStage = STAGES.reduce((acc, s, i) => (this.distance >= s.from ? i : acc), 0);
    if (nextStage !== this.stageIndex) {
      this.stageIndex = nextStage;
      this.stageBanner = 2.6;
      this.emit('gobble');
    }
    if (this.stageBanner > 0) this.stageBanner -= dt;

    // Turkey physics.
    t.ducking = input.duck && t.grounded;
    if (input.jump) {
      if (t.grounded) {
        t.vy = TURKEY.jumpVelocity;
        t.grounded = false;
        t.flapsLeft = 1;
        this.emit('jump');
        this.spawnParticles('dust', t.x + 30, VIEW.groundY - 6, 5, 70);
      } else if (t.flapsLeft > 0) {
        t.vy = TURKEY.flapVelocity;
        t.flapsLeft--;
        this.emit('flap');
        this.spawnParticles('feather', t.x + 34, t.y + 46, 6, 80);
      }
    }
    if (!t.grounded) {
      t.vy = Math.min(TURKEY.maxFall, t.vy + TURKEY.gravity * dt * (input.duck ? 1.7 : 1));
      t.y += t.vy * dt;
      if (t.y >= VIEW.groundY - TURKEY.height) {
        t.y = VIEW.groundY - TURKEY.height;
        t.vy = 0;
        t.grounded = true;
        this.spawnParticles('dust', t.x + 40, VIEW.groundY - 6, 6, 80);
      }
    }
    t.runPhase += dt * (t.grounded ? this.speed / 46 : 4);
    // Dust kicked up while sprinting on the ground.
    if (t.grounded) {
      this.dustIn -= dt;
      if (this.dustIn <= 0) {
        this.dustIn = 0.14;
        this.spawnParticles('dust', t.x + 8, VIEW.groundY - 5, 1, 26);
      }
    }

    // Farmer pressure: slow creep plus telegraphed surges.
    this.surgeTimer -= dt;
    if (this.surgeTimer <= 0 && this.surgeLeft <= 0) {
      this.surgeLeft = FARMER.surgeTime;
      this.surgeTimer = FARMER.surgeEvery[0] + this.rng() * (FARMER.surgeEvery[1] - FARMER.surgeEvery[0]);
      this.emit('surge');
      this.popup('SPOTTED!', 210, 210, '#ff9d5c');
    }
    let pressure = FARMER.creepPerSecond + this.stageIndex * 2.5;
    if (this.surgeLeft > 0) { pressure += FARMER.surgeSpeed; this.surgeLeft -= dt; }
    this.farmerGap = Math.min(FARMER.maxGap, this.farmerGap - pressure * dt);
    if (this.farmerGap <= 0) {
      this.outcome = 'caught';
      t.dead = true;
      this.emit('caught');
      return;
    }

    // Spawning and scrolling.
    this.spawnIn -= this.speed * dt;
    if (this.spawnIn <= 0) this.spawnObstacle();
    this.cornIn -= this.speed * dt;
    if (this.cornIn <= 0) this.spawnCorn();

    const box = this.turkeyBox();
    const turkeyTop = t.grounded ? VIEW.groundY - (t.ducking ? TURKEY.duckHeight : TURKEY.height) : t.y;
    const turkeyRect = { x: t.x + 12, y: turkeyTop + 8, w: TURKEY.width - 24, h: (t.grounded ? (t.ducking ? TURKEY.duckHeight : TURKEY.height) : TURKEY.height) - 14 };

    for (const o of this.obstacles) {
      o.x -= this.speed * dt * (o.kind === 'knife' ? 1.35 : 1);
      if (o.kind === 'oven' || o.kind === 'pots') {
        o.steamIn = (o.steamIn || 0) - dt;
        if (o.steamIn <= 0) {
          o.steamIn = 0.22;
          this.spawnParticles('steam', o.x + (o.kind === 'oven' ? 60 : 46), VIEW.groundY - (o.kind === 'oven' ? 130 : 100), 1, 14);
        }
      }
      const ob = this.obstacleBox(o);
      const overlap = turkeyRect.x < ob.x + ob.w && turkeyRect.x + turkeyRect.w > ob.x &&
        turkeyRect.y < ob.y + ob.h && turkeyRect.y + turkeyRect.h > ob.y;
      if (overlap && !o.hitDone && this.invulnerable <= 0) {
        o.hitDone = true;
        this.onHit(o);
      }
      if (!o.passed && ob.x + ob.w < turkeyRect.x) {
        o.passed = true;
        if (!o.hitDone) {
          const clearance = Math.abs((turkeyRect.y + turkeyRect.h) - ob.y);
          if (clearance < 90 || o.kind === 'knife' || o.kind === 'branch' || o.kind === 'scarecrow') {
            this.combo++;
            this.bestCombo = Math.max(this.bestCombo, this.combo);
            const mult = this.comboMultiplier();
            const gain = SCORE.nearMiss * mult;
            this.score += gain;
            this.popup(mult > 1 ? `Close shave! +${gain} · COMBO x${mult}` : `Close shave! +${gain}`, t.x + 40, turkeyTop - 26, '#b8f0a0');
            this.emit('nearMiss');
            this.spawnParticles('sparkle', t.x + 60, turkeyTop + 20, 5, 60);
          }
        }
      }
    }
    this.obstacles = this.obstacles.filter((o) => o.x > -260);

    for (const p of this.pickups) {
      p.x -= this.speed * dt;
      if (!p.taken && Math.abs(p.x - (t.x + 46)) < 58 && Math.abs(p.y - (turkeyTop + 44)) < 66) {
        p.taken = true;
        this.cornEaten++;
        if (p.golden) {
          this.score += SCORE.goldenCorn;
          this.hearts = Math.min(3, this.hearts + 1);
          this.farmerGap = Math.min(FARMER.maxGap, this.farmerGap + 90);
          this.popup('Golden corn! +150', p.x, p.y - 30, '#ffd94d');
          this.emit('golden');
          this.spawnParticles('sparkle', p.x, p.y, 10, 90);
        } else {
          this.score += SCORE.corn;
          this.farmerGap = Math.min(FARMER.maxGap, this.farmerGap + FARMER.cornBonus);
          this.popup('+25', p.x, p.y - 24, '#ffe98a');
          this.emit('corn');
          this.spawnParticles('sparkle', p.x, p.y, 4, 55);
        }
      }
    }
    this.pickups = this.pickups.filter((p) => !p.taken && p.x > -80);

    if (this.invulnerable > 0) this.invulnerable -= dt;
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 2.4);
    if (this.flash > 0) this.flash = Math.max(0, this.flash - dt * 1.8);
    for (const p of this.popups) { p.y -= 42 * dt; p.life -= dt; }
    this.popups = this.popups.filter((p) => p.life > 0);
    this.updateParticles(dt);

    if (this.distance >= RUN.goalMeters) {
      this.outcome = 'escaped';
      this.emit('escaped');
      this.spawnParticles('confetti', this.turkey.x + 60, this.turkey.y, 26, 170);
      this.spawnParticles('feather', this.turkey.x + 40, this.turkey.y + 40, 8, 110);
    }
  }

  onHit(obstacle) {
    this.hearts--;
    this.combo = 0;
    this.invulnerable = 1.4;
    this.shake = 1;
    this.flash = 1;
    this.farmerGap -= FARMER.stumbleCost;
    this.emit('hit');
    this.spawnParticles('feather', this.turkey.x + 46, this.turkey.y + 40, 10, 130);
    this.popup(obstacle.kind === 'puddle' ? 'SPLASH! Slowed!' : 'OUCH!', this.turkey.x + 30, this.turkey.y - 20, '#ff8a7a');
    if (this.hearts <= 0 || this.farmerGap <= 0) {
      this.outcome = 'caught';
      this.turkey.dead = true;
      this.emit('caught');
    }
  }

  // Deterministic scenes for screenshots: real game state, posed mid-action.
  poseForShot(kind) {
    this.reset(777);
    if (kind === 'play') {
      this.distance = 210; this.score = 486; this.cornEaten = 7;
      this.farmerGap = 185; this.speed = 560;
      this.combo = 3; this.bestCombo = 3;
      this.turkey.y = VIEW.groundY - TURKEY.height - 120;
      this.turkey.grounded = false; this.turkey.vy = -260;
      this.obstacles.push({ kind: 'fence', x: 470, y: 0, passed: false, hitDone: false, wobble: 1 });
      this.obstacles.push({ kind: 'knife', x: 745, y: VIEW.groundY - 128, passed: false, hitDone: false, wobble: 2 });
      this.obstacles.push({ kind: 'hay', x: 965, y: 0, passed: false, hitDone: false, wobble: 3 });
      this.obstacles.push({ kind: 'puddle', x: 1120, y: 0, passed: false, hitDone: false, wobble: 4 });
      for (let i = 0; i < 5; i++) this.pickups.push({ x: 580 + i * 64, y: VIEW.groundY - 200 - Math.sin(i / 4 * Math.PI) * 70, golden: i === 4, taken: false, bob: i });
      this.popup('Close shave! +30 · COMBO x3', 380, 318, '#b8f0a0');
      this.spawnParticles('feather', 322, 432, 7, 70);
      this.spawnParticles('dust', 282, VIEW.groundY - 6, 4, 40);
      this.spawnParticles('sparkle', 836, 372, 6, 60);
    } else if (kind === 'title') {
      // Stage 2 pumpkin fields behind the title panel: sunset, scarecrow,
      // pumpkins, and the chase posed left of the panel.
      this.distance = 640; this.score = 940; this.cornEaten = 12;
      this.stageIndex = 1; this.farmerGap = 150; this.speed = 620;
      this.turkey.runPhase = 1.2;
      this.obstacles.push({ kind: 'pumpkin', x: 1150, y: 0, passed: false, hitDone: false, wobble: 1 });
      for (let i = 0; i < 3; i++) this.pickups.push({ x: 470 + i * 64, y: VIEW.groundY - 92, golden: false, taken: false, bob: i });
      this.spawnParticles('dust', 290, VIEW.groundY - 6, 3, 36);
    } else if (kind === 'kitchen') {
      this.distance = 1180; this.score = 1890; this.cornEaten = 21;
      this.stageIndex = 2; this.farmerGap = 150; this.speed = 760;
      this.combo = 2; this.bestCombo = 4;
      this.turkey.ducking = true; this.turkey.grounded = true;
      this.obstacles.push({ kind: 'knife', x: 325, y: VIEW.groundY - 128, passed: false, hitDone: false, wobble: 2 });
      this.obstacles.push({ kind: 'oven', x: 560, y: 0, passed: false, hitDone: false, wobble: 1 });
      this.obstacles.push({ kind: 'pots', x: 905, y: 0, passed: false, hitDone: false, wobble: 3 });
      this.obstacles.push({ kind: 'pin', x: 1120, y: 0, passed: false, hitDone: false, wobble: 4 });
      for (let i = 0; i < 3; i++) this.pickups.push({ x: 720 + i * 64, y: VIEW.groundY - 120, golden: false, taken: false, bob: i });
      this.popup('SPOTTED!', 150, 335, '#ff9d5c');
      this.popup('Close shave! +20 · COMBO x2', 470, 415, '#b8f0a0');
      this.spawnParticles('steam', 620, VIEW.groundY - 132, 5, 16);
      this.spawnParticles('steam', 950, VIEW.groundY - 102, 4, 16);
      this.spawnParticles('feather', 332, 542, 4, 50);
    } else if (kind === 'end') {
      this.distance = RUN.goalMeters; this.score = 3240; this.cornEaten = 34;
      this.hearts = 2; this.combo = 4; this.bestCombo = 5;
      this.farmerGap = FARMER.maxGap;
      this.outcome = 'escaped';
      this.spawnParticles('confetti', 372, 420, 14, 150);
      this.spawnParticles('feather', 344, 516, 5, 80);
    }
  }
}
