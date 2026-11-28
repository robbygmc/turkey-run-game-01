// Gobble Dash boot: wires input, world, renderer and sound into the
// title → run → end state machine, and poses screenshot scenes on request.
import { World } from './world.js';
import { Renderer } from './render.js';
import { Input } from './input.js';
import { SoundBank } from './audio.js';

const canvas = document.getElementById('game');
const world = new World();
const renderer = new Renderer(canvas);
const input = new Input(canvas);
const sound = new SoundBank();

let screen = 'title'; // 'title' | 'play' | 'paused' | 'end'
let last = performance.now();
let shotMode = null;

const shotMatch = /shot=(title|play|kitchen|end)/.exec(window.location.hash);
if (shotMatch) {
  shotMode = shotMatch[1];
  if (shotMode === 'title') {
    world.poseForShot('title');
    screen = 'title';
  } else if (shotMode === 'end') {
    world.poseForShot('end');
    screen = 'end';
  } else {
    world.poseForShot(shotMode);
    screen = 'play';
  }
}

function startRun() {
  world.reset((Math.random() * 1e9) >>> 0);
  screen = 'play';
  sound.ensure();
  sound.gobble();
}

function handleEvents() {
  for (const kind of world.events) {
    if (kind === 'jump') sound.jump();
    else if (kind === 'flap') sound.flap();
    else if (kind === 'corn') sound.corn();
    else if (kind === 'golden') sound.golden();
    else if (kind === 'hit') sound.hit();
    else if (kind === 'nearMiss') sound.nearMiss();
    else if (kind === 'surge') sound.gobble();
    else if (kind === 'caught') sound.caught();
    else if (kind === 'escaped') sound.escaped();
  }
  world.events.length = 0;
}

function buttonHit(frame, cx, cy, w, h) {
  return frame.clicked && Math.abs(frame.pointerX - cx) <= w / 2 && Math.abs(frame.pointerY - cy) <= h / 2;
}

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const controls = input.poll();
  if (controls.mute) sound.toggleMute();

  if (screen === 'title') {
    if (controls.confirm || controls.jump || buttonHit(controls, 830, 548, 300, 68)) startRun();
  } else if (screen === 'play') {
    if (controls.pause) screen = 'paused';
    else {
      world.update(dt, controls);
      handleEvents();
      sound.music(dt, true);
      if (world.outcome) screen = 'end';
    }
  } else if (screen === 'paused') {
    if (controls.pause || controls.confirm) screen = 'play';
  } else if (screen === 'end') {
    if (controls.confirm || buttonHit(controls, 990, 535, 300, 68)) startRun();
  }

  renderer.draw(world, screen, now / 1000);
  if (!shotMode) requestAnimationFrame(frame);
}

if (shotMode) {
  renderer.draw(world, screen, 3.25);
} else {
  requestAnimationFrame(frame);
}
