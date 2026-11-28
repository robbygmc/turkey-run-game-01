// World simulation: turkey physics, obstacle spawning, the chasing farmer,
// pickups, scoring and stage progression. Pure state, no drawing.
import { VIEW, TURKEY, RUN, FARMER, STAGES, OBSTACLES, STAGE_OBSTACLES, SCORE } from './config.js';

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

  turkeyBox() {
    const t = this.turkey;
    const h = t.ducking && t.grounded ? TURKEY.duckHeight : TURKEY.height;
    return { x: t.x + 10, y: VIEW.groundY - h + (t.grounded ? 0 : (t.y - (VIEW.groundY - TURKEY.height))), w: TURKEY.width - 18, h: h - 6, top: t.y };
  }

  obstacleBox(o) {
    const spec = OBSTACLES[o.kind];
    if (o.kind === 'branch') return { x: o.x, y: VIEW.groundY - 132, w: spec.width, h: spec.height };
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
    const base = 560 - this.stageIndex * 60 - (this.speed - RUN.startSpeed) * 0.22;
    this.spawnIn = Math.max(330, base) + this.rng() * 320;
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
    if (this.outcome) return;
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
      } else if (t.flapsLeft > 0) {
        t.vy = TURKEY.flapVelocity;
        t.flapsLeft--;
        this.emit('flap');
      }
    }
    if (!t.grounded) {
      t.vy = Math.min(TURKEY.maxFall, t.vy + TURKEY.gravity * dt * (input.duck ? 1.7 : 1));
      t.y += t.vy * dt;
      if (t.y >= VIEW.groundY - TURKEY.height) {
        t.y = VIEW.groundY - TURKEY.height;
        t.vy = 0;
        t.grounded = true;
      }
    }
    t.runPhase += dt * (t.grounded ? this.speed / 46 : 4);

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
          if (clearance < 90 || o.kind === 'knife' || o.kind === 'branch') {
            this.score += SCORE.nearMiss;
            this.popup('Close shave! +10', t.x + 40, turkeyTop - 26, '#b8f0a0');
            this.emit('nearMiss');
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
        } else {
          this.score += SCORE.corn;
          this.farmerGap = Math.min(FARMER.maxGap, this.farmerGap + FARMER.cornBonus);
          this.popup('+25', p.x, p.y - 24, '#ffe98a');
          this.emit('corn');
        }
      }
    }
    this.pickups = this.pickups.filter((p) => !p.taken && p.x > -80);

    if (this.invulnerable > 0) this.invulnerable -= dt;
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 2.4);
    if (this.flash > 0) this.flash = Math.max(0, this.flash - dt * 1.8);
    for (const p of this.popups) { p.y -= 42 * dt; p.life -= dt; }
    this.popups = this.popups.filter((p) => p.life > 0);

    if (this.distance >= RUN.goalMeters) {
      this.outcome = 'escaped';
      this.emit('escaped');
    }
  }

  onHit(obstacle) {
    this.hearts--;
    this.invulnerable = 1.4;
    this.shake = 1;
    this.flash = 1;
    this.farmerGap -= FARMER.stumbleCost;
    this.emit('hit');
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
      this.turkey.y = VIEW.groundY - TURKEY.height - 120;
      this.turkey.grounded = false; this.turkey.vy = -200;
      this.obstacles.push({ kind: 'fence', x: 470, y: 0, passed: false, hitDone: false, wobble: 1 });
      this.obstacles.push({ kind: 'knife', x: 880, y: VIEW.groundY - 128, passed: false, hitDone: false, wobble: 2 });
      this.obstacles.push({ kind: 'hay', x: 1120, y: 0, passed: false, hitDone: false, wobble: 3 });
      for (let i = 0; i < 4; i++) this.pickups.push({ x: 640 + i * 64, y: VIEW.groundY - 190 - Math.sin(i / 3 * Math.PI) * 60, golden: i === 3, taken: false, bob: i });
      this.popup('Close shave! +10', 360, 330, '#b8f0a0');
    } else if (kind === 'kitchen') {
      this.distance = 1180; this.score = 1890; this.cornEaten = 21;
      this.stageIndex = 2; this.farmerGap = 165; this.speed = 760;
      this.turkey.ducking = true; this.turkey.grounded = true;
      this.obstacles.push({ kind: 'oven', x: 520, y: 0, passed: false, hitDone: false, wobble: 1 });
      this.obstacles.push({ kind: 'knife', x: 360, y: VIEW.groundY - 128, passed: false, hitDone: false, wobble: 2 });
      this.obstacles.push({ kind: 'pots', x: 940, y: 0, passed: false, hitDone: false, wobble: 3 });
      this.obstacles.push({ kind: 'pin', x: 1160, y: 0, passed: false, hitDone: false, wobble: 4 });
      for (let i = 0; i < 3; i++) this.pickups.push({ x: 720 + i * 64, y: VIEW.groundY - 120, golden: false, taken: false, bob: i });
      this.popup('SPOTTED!', 210, 210, '#ff9d5c');
    } else if (kind === 'end') {
      this.distance = RUN.goalMeters; this.score = 3240; this.cornEaten = 34;
      this.outcome = 'escaped';
    }
  }
}
