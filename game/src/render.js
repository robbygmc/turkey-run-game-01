// Canvas renderer: autumn farmyard, barn fields and the kitchen gauntlet,
// plus the turkey, the farmer, obstacles, HUD and every screen.
import { VIEW, TURKEY, RUN, FARMER } from './config.js';

const W = VIEW.width;
const H = VIEW.height;
const GY = VIEW.groundY;

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
  }

  draw(world, screen, time) {
    const ctx = this.ctx;
    ctx.save();
    if (world.shake > 0) {
      const s = world.shake * 10;
      ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
    }
    this.drawBackdrop(world, time);
    this.drawGround(world);
    for (const p of world.pickups) this.drawCorn(p, time);
    for (const o of world.obstacles) this.drawObstacle(o, time);
    this.drawFarmer(world, time);
    this.drawTurkey(world, time);
    this.drawPopups(world);
    ctx.restore();
    if (world.flash > 0) {
      ctx.fillStyle = `rgba(220,40,30,${world.flash * 0.28})`;
      ctx.fillRect(0, 0, W, H);
    }
    if (screen === 'title') this.drawTitle(world, time);
    else if (screen === 'end') this.drawEnd(world);
    else {
      this.drawHud(world);
      if (screen === 'paused') this.drawPaused();
      if (world.stageBanner > 0 && screen === 'play') this.drawStageBanner(world);
    }
  }

  drawBackdrop(world, time) {
    const ctx = this.ctx;
    const stage = world.stage();
    const grad = ctx.createLinearGradient(0, 0, 0, GY);
    grad.addColorStop(0, stage.sky[0]);
    grad.addColorStop(1, stage.sky[1]);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, GY);
    const scroll = world.distance * 46;
    if (world.stageIndex === 2) {
      this.drawKitchenBackdrop(scroll);
      return;
    }
    // Sun and clouds.
    ctx.fillStyle = '#fff2b8';
    ctx.beginPath(); ctx.arc(1120, 104, 52, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 5; i++) {
      const cx = ((i * 340 - scroll * 0.08) % (W + 240) + W + 240) % (W + 240) - 120;
      const cy = 70 + (i % 3) * 44;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 74, 22, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 44, cy + 6, 52, 17, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Rolling hills.
    ctx.fillStyle = world.stageIndex === 0 ? '#c97e3f' : '#b96a35';
    ctx.beginPath();
    ctx.moveTo(0, GY);
    for (let x = 0; x <= W; x += 40) {
      ctx.lineTo(x, GY - 90 - Math.sin((x + scroll * 0.25) * 0.008) * 42);
    }
    ctx.lineTo(W, GY);
    ctx.closePath(); ctx.fill();
    // Trees and barn silhouettes.
    for (let i = 0; i < 6; i++) {
      const tx = ((i * 260 - scroll * 0.45) % (W + 200) + W + 200) % (W + 200) - 100;
      this.drawTree(tx, GY - 6, 0.8 + (i % 3) * 0.18);
    }
    const barnX = ((900 - scroll * 0.45) % (W + 520) + W + 520) % (W + 520) - 260;
    this.drawBarn(barnX, GY - 4);
    if (world.stageIndex === 1) {
      for (let i = 0; i < 7; i++) {
        const px = ((i * 210 - scroll * 0.7) % (W + 160) + W + 160) % (W + 160) - 80;
        this.drawPumpkin(px, GY - 4, 20 + (i % 3) * 6);
      }
    }
  }

  drawKitchenBackdrop(scroll) {
    const ctx = this.ctx;
    ctx.fillStyle = '#f3e2c8';
    ctx.fillRect(0, 0, W, GY);
    ctx.strokeStyle = 'rgba(190,160,120,0.5)';
    ctx.lineWidth = 2;
    for (let x = 0; x < W; x += 80) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 300); ctx.stroke(); }
    for (let y = 0; y < 300; y += 60) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    // Hanging pans and knives on a rail.
    ctx.fillStyle = '#8a6a44';
    ctx.fillRect(0, 66, W, 10);
    for (let i = 0; i < 8; i++) {
      const hx = ((i * 190 - scroll * 0.4) % (W + 200) + W + 200) % (W + 200) - 100;
      ctx.strokeStyle = '#6b5436';
      ctx.beginPath(); ctx.moveTo(hx, 76); ctx.lineTo(hx, 104); ctx.stroke();
      if (i % 2 === 0) {
        ctx.fillStyle = '#5b6068';
        ctx.beginPath(); ctx.arc(hx, 140, 30, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#79808a';
        ctx.beginPath(); ctx.arc(hx - 6, 132, 18, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.fillStyle = '#c8ccd2';
        ctx.beginPath();
        ctx.moveTo(hx - 8, 104); ctx.lineTo(hx + 10, 104); ctx.lineTo(hx + 2, 168); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#4a3421';
        ctx.fillRect(hx - 6, 92, 12, 14);
      }
    }
    // Counter line.
    ctx.fillStyle = '#a5713f';
    ctx.fillRect(0, 300, W, 16);
    ctx.fillStyle = '#8a5a2e';
    ctx.fillRect(0, 316, W, GY - 316);
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    for (let x = 0; x < W; x += 160) ctx.fillRect(x, 316, 4, GY - 316);
  }

  drawTree(x, baseY, s) {
    const ctx = this.ctx;
    ctx.fillStyle = '#6e4525';
    ctx.fillRect(x - 7 * s, baseY - 74 * s, 14 * s, 74 * s);
    const colors = ['#d97b2f', '#c85a26', '#e8a33d'];
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = colors[i];
      ctx.beginPath();
      ctx.arc(x + (i - 1) * 26 * s, baseY - (96 + (i === 1 ? 22 : 0)) * s, 34 * s, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawBarn(x, baseY) {
    const ctx = this.ctx;
    ctx.fillStyle = '#a83c2a';
    ctx.fillRect(x, baseY - 150, 190, 150);
    ctx.fillStyle = '#7e2a1d';
    ctx.beginPath();
    ctx.moveTo(x - 14, baseY - 150); ctx.lineTo(x + 95, baseY - 212); ctx.lineTo(x + 204, baseY - 150);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f3e2c8';
    ctx.fillRect(x + 70, baseY - 92, 52, 92);
    ctx.strokeStyle = '#7e2a1d'; ctx.lineWidth = 5;
    ctx.strokeRect(x + 70, baseY - 92, 52, 92);
    ctx.beginPath();
    ctx.moveTo(x + 70, baseY - 92); ctx.lineTo(x + 122, baseY);
    ctx.moveTo(x + 122, baseY - 92); ctx.lineTo(x + 70, baseY);
    ctx.stroke();
  }

  drawPumpkin(x, baseY, r) {
    const ctx = this.ctx;
    ctx.fillStyle = '#e07b24';
    ctx.beginPath(); ctx.ellipse(x, baseY - r * 0.7, r, r * 0.72, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#b85a14'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(x, baseY - r * 0.7, r * 0.45, r * 0.7, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#4a7a2e';
    ctx.fillRect(x - 3, baseY - r * 1.55, 6, 10);
  }

  drawGround(world) {
    const ctx = this.ctx;
    const stage = world.stage();
    ctx.fillStyle = stage.ground;
    ctx.fillRect(0, GY, W, H - GY);
    ctx.fillStyle = stage.groundDark;
    ctx.fillRect(0, GY, W, 10);
    const scroll = world.distance * 46;
    if (world.stageIndex === 2) {
      ctx.fillStyle = 'rgba(70,64,58,0.35)';
      for (let x = -((scroll) % 120); x < W; x += 120) ctx.fillRect(x, GY + 10, 60, H - GY - 10);
    } else {
      ctx.fillStyle = 'rgba(0,0,0,0.16)';
      for (let x = -((scroll) % 90); x < W; x += 90) ctx.fillRect(x, GY + 26, 34, 6);
      ctx.fillStyle = '#d9a441';
      for (let x = -((scroll * 1.0) % 170); x < W; x += 170) {
        ctx.beginPath(); ctx.ellipse(x + 30, GY + 12, 14, 5, 0.4, 0, Math.PI * 2); ctx.fill();
      }
    }
    // Escape gate marker near the goal.
    const remain = RUN.goalMeters - world.distance;
    if (remain < 40) {
      const gx = TURKEY.x + remain * RUN.pixelsPerMeter;
      ctx.fillStyle = '#3f6b2f';
      ctx.fillRect(gx, GY - 190, 12, 190);
      ctx.fillRect(gx + 130, GY - 190, 12, 190);
      ctx.fillStyle = '#ffd94d';
      ctx.font = 'bold 26px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('FREEDOM!', gx + 71, GY - 204);
    }
  }

  drawCorn(p, time) {
    const ctx = this.ctx;
    const bob = Math.sin(time * 4 + p.bob) * 5;
    ctx.save();
    ctx.translate(p.x, p.y + bob);
    ctx.rotate(-0.5);
    ctx.fillStyle = p.golden ? '#ffd94d' : '#f7c948';
    ctx.beginPath(); ctx.ellipse(0, 0, 11, 20, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = p.golden ? '#e8a33d' : '#de911d';
    for (let r = -2; r <= 2; r++) for (let c = -1; c <= 1; c++) ctx.fillRect(c * 7 - 2, r * 7 - 2, 4, 4);
    ctx.fillStyle = '#5da244';
    ctx.beginPath();
    ctx.moveTo(-8, 14); ctx.lineTo(-20, 30); ctx.lineTo(-2, 24); ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(8, 14); ctx.lineTo(20, 30); ctx.lineTo(2, 24); ctx.closePath(); ctx.fill();
    ctx.restore();
    if (p.golden) {
      ctx.fillStyle = 'rgba(255,217,77,0.35)';
      ctx.beginPath(); ctx.arc(p.x, p.y + bob, 30, 0, Math.PI * 2); ctx.fill();
    }
  }

  drawObstacle(o, time) {
    const ctx = this.ctx;
    if (o.kind === 'fence') {
      ctx.fillStyle = '#8a5a33';
      for (let i = 0; i < 3; i++) ctx.fillRect(o.x + i * 30, GY - 74, 12, 74);
      ctx.fillRect(o.x - 4, GY - 62, 92, 10);
      ctx.fillRect(o.x - 4, GY - 30, 92, 10);
      ctx.fillStyle = '#a5713f';
      for (let i = 0; i < 3; i++) ctx.fillRect(o.x + i * 30, GY - 80, 12, 8);
    } else if (o.kind === 'hay') {
      ctx.fillStyle = '#e8c24a';
      ctx.beginPath(); ctx.ellipse(o.x + 48, GY - 32, 48, 32, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#c79a26'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.ellipse(o.x + 48, GY - 32, 30, 20, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(o.x + 48, GY - 32, 14, 9, 0, 0, Math.PI * 2); ctx.stroke();
    } else if (o.kind === 'puddle') {
      ctx.fillStyle = '#5b8fd6';
      ctx.beginPath(); ctx.ellipse(o.x + 75, GY + 4, 75, 11, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.beginPath(); ctx.ellipse(o.x + 50, GY + 1, 26, 4, 0, 0, Math.PI * 2); ctx.fill();
    } else if (o.kind === 'branch') {
      ctx.strokeStyle = '#6e4525'; ctx.lineWidth = 14; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(o.x - 10, GY - 128); ctx.lineTo(o.x + 140, GY - 106); ctx.stroke();
      ctx.fillStyle = '#d97b2f';
      for (let i = 0; i < 5; i++) {
        ctx.beginPath();
        ctx.ellipse(o.x + 14 + i * 28, GY - 122 + (i % 2) * 10, 15, 9, 0.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.lineCap = 'butt';
    } else if (o.kind === 'knife') {
      const wob = Math.sin(time * 18 + o.wobble) * 3;
      ctx.save();
      ctx.translate(o.x + 46, o.y + 13 + wob);
      ctx.rotate(Math.PI + Math.sin(time * 10 + o.wobble) * 0.06);
      ctx.fillStyle = '#d7dce2';
      ctx.beginPath();
      ctx.moveTo(-46, 0); ctx.lineTo(14, -11); ctx.lineTo(14, 11); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#4a3421';
      roundRect(ctx, 14, -7, 34, 14, 6); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.fillRect(-34, -3, 30, 3);
      ctx.restore();
    } else if (o.kind === 'oven') {
      ctx.fillStyle = '#3c4048';
      roundRect(ctx, o.x, GY - 118, 120, 118, 8); ctx.fill();
      ctx.fillStyle = '#23262c';
      roundRect(ctx, o.x + 14, GY - 96, 92, 62, 6); ctx.fill();
      const flame = 0.7 + Math.sin(time * 11 + o.wobble) * 0.3;
      ctx.fillStyle = `rgba(255,${120 + Math.floor(flame * 60)},30,0.95)`;
      ctx.beginPath(); ctx.ellipse(o.x + 60, GY - 52, 34 * flame, 18 * flame, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffd94d';
      ctx.beginPath(); ctx.ellipse(o.x + 60, GY - 48, 16 * flame, 9 * flame, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#c8ccd2';
      for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(o.x + 24 + i * 24, GY - 108, 6, 0, Math.PI * 2); ctx.fill(); }
      ctx.fillStyle = '#ff9d5c';
      ctx.font = 'bold 15px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('HOT!', o.x + 60, GY - 124);
    } else if (o.kind === 'pots') {
      ctx.fillStyle = '#79808a';
      roundRect(ctx, o.x + 8, GY - 44, 76, 44, 6); ctx.fill();
      ctx.fillStyle = '#5b6068';
      roundRect(ctx, o.x + 18, GY - 76, 56, 34, 6); ctx.fill();
      ctx.fillStyle = '#454a52';
      roundRect(ctx, o.x + 28, GY - 92, 36, 18, 5); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.fillRect(o.x + 16, GY - 38, 8, 30);
    } else if (o.kind === 'pin') {
      ctx.fillStyle = '#d9b06a';
      roundRect(ctx, o.x + 16, GY - 38, 78, 26, 12); ctx.fill();
      ctx.fillStyle = '#a5713f';
      roundRect(ctx, o.x, GY - 32, 18, 12, 6); ctx.fill();
      roundRect(ctx, o.x + 92, GY - 32, 18, 12, 6); ctx.fill();
    }
  }

  drawTurkey(world, time) {
    const ctx = this.ctx;
    const t = world.turkey;
    const blink = world.invulnerable > 0 && Math.floor(time * 14) % 2 === 0;
    if (blink) ctx.globalAlpha = 0.45;
    const ducking = t.ducking && t.grounded;
    const cx = t.x + 46;
    const baseY = t.grounded ? GY : t.y + TURKEY.height;
    const bodyY = baseY - (ducking ? 34 : 52);
    ctx.save();
    ctx.translate(cx, bodyY);
    if (t.dead) ctx.rotate(-0.5);
    // Tail fan.
    const fanColors = ['#8a4b21', '#a85a26', '#c97e3f', '#a85a26', '#8a4b21'];
    for (let i = 0; i < 5; i++) {
      ctx.save();
      ctx.rotate(-0.9 + i * 0.32);
      ctx.fillStyle = fanColors[i];
      ctx.beginPath(); ctx.ellipse(-38, -14, 13, 34, 0.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#5f3b20';
      ctx.beginPath(); ctx.ellipse(-44, -38, 7, 12, 0.5, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    // Body.
    ctx.fillStyle = '#9c5a2e';
    ctx.beginPath(); ctx.ellipse(0, 0, 44, ducking ? 26 : 32, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#b06a34';
    ctx.beginPath(); ctx.ellipse(4, 4, 32, ducking ? 18 : 22, 0, 0, Math.PI * 2); ctx.fill();
    // Wing: flaps in the air, tucked on the ground.
    ctx.fillStyle = '#7e4520';
    ctx.save();
    ctx.translate(-2, -2);
    ctx.rotate(t.grounded ? 0.25 : -0.7 + Math.sin(time * 26) * 0.5);
    ctx.beginPath(); ctx.ellipse(-8, 8, 26, 12, 0.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    // Neck and head.
    const headX = ducking ? 34 : 30;
    const headY = ducking ? -16 : -40;
    ctx.strokeStyle = '#7e8fb0'; ctx.lineWidth = 13; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(22, -8); ctx.lineTo(headX, headY + 8); ctx.stroke();
    ctx.fillStyle = '#8fa3c4';
    ctx.beginPath(); ctx.arc(headX + 6, headY, 14, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f7b733';
    ctx.beginPath();
    ctx.moveTo(headX + 16, headY - 2); ctx.lineTo(headX + 32, headY + 3); ctx.lineTo(headX + 15, headY + 7);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#d64541';
    ctx.beginPath(); ctx.ellipse(headX + 12, headY + 13, 5, 9, 0.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1d1d1d';
    ctx.beginPath(); ctx.arc(headX + 9, headY - 3, 3.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(headX + 10, headY - 4, 1.2, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    // Legs with a run cycle.
    ctx.strokeStyle = '#e08a2e'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    const legY = baseY - (ducking ? 14 : 22);
    if (t.grounded && !t.dead) {
      const a = Math.sin(t.runPhase) * 16;
      ctx.beginPath(); ctx.moveTo(cx - 6, legY); ctx.lineTo(cx - 6 + a, GY - 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx + 12, legY); ctx.lineTo(cx + 12 - a, GY - 2); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.moveTo(cx - 6, legY); ctx.lineTo(cx - 14, legY + 20); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx + 12, legY); ctx.lineTo(cx + 6, legY + 20); ctx.stroke();
    }
    ctx.lineCap = 'butt';
    // Dust puffs kicked up while sprinting on the ground.
    if (t.grounded && !t.dead) {
      ctx.fillStyle = 'rgba(230,205,160,0.55)';
      for (let i = 0; i < 3; i++) {
        const px = cx - 34 - i * 20 - (Math.sin(t.runPhase * 2 + i) * 4);
        const pr = 7 + i * 3 + Math.sin(time * 9 + i * 2) * 2;
        ctx.beginPath(); ctx.ellipse(px, GY - 6, pr, pr * 0.45, 0, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  drawFarmer(world, time) {
    const ctx = this.ctx;
    const fx = TURKEY.x - world.farmerGap - 60;
    if (fx < -220) return;
    const run = Math.sin(world.time * 11) * 14;
    const bob = Math.abs(Math.sin(world.time * 11)) * 6;
    ctx.save();
    ctx.translate(fx, GY - bob);
    // Legs.
    ctx.strokeStyle = '#3a5a8c'; ctx.lineWidth = 11; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, -62); ctx.lineTo(run, -4); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -62); ctx.lineTo(-run, -4); ctx.stroke();
    // Boots.
    ctx.fillStyle = '#4a3421';
    ctx.fillRect(run - 4, -10, 20, 8);
    ctx.fillRect(-run - 4, -10, 20, 8);
    // Overalls and shirt.
    ctx.fillStyle = '#3a5a8c';
    roundRect(ctx, -17, -118, 36, 62, 8); ctx.fill();
    ctx.fillStyle = '#c8433c';
    roundRect(ctx, -19, -152, 40, 40, 8); ctx.fill();
    // Arm reaching with a net.
    ctx.strokeStyle = '#c8433c'; ctx.lineWidth = 10;
    ctx.beginPath(); ctx.moveTo(14, -140); ctx.lineTo(52, -112); ctx.stroke();
    ctx.strokeStyle = '#8a5a33'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(50, -114); ctx.lineTo(104, -140); ctx.stroke();
    ctx.strokeStyle = 'rgba(240,240,240,0.9)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(118, -142, 26, 20, 0.4, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(100, -152); ctx.lineTo(136, -132);
    ctx.moveTo(100, -132); ctx.lineTo(136, -152);
    ctx.stroke();
    // Head and hat.
    ctx.fillStyle = '#f2c79b';
    ctx.beginPath(); ctx.arc(2, -168, 17, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e8c24a';
    ctx.fillRect(-22, -184, 50, 8);
    roundRect(ctx, -12, -200, 30, 18, 6); ctx.fill();
    ctx.fillStyle = '#1d1d1d';
    ctx.beginPath(); ctx.arc(9, -170, 2.6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#1d1d1d'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(3, -176); ctx.lineTo(14, -173); ctx.stroke();
    ctx.beginPath(); ctx.arc(8, -158, 6, 0.2, Math.PI - 0.6); ctx.stroke();
    ctx.restore();
    ctx.lineCap = 'butt';
  }

  drawPopups(world) {
    const ctx = this.ctx;
    ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.textAlign = 'center';
    for (const p of world.popups) {
      ctx.globalAlpha = Math.min(1, p.life * 1.6);
      ctx.fillStyle = 'rgba(60,30,10,0.55)';
      ctx.fillText(p.text, p.x + 2, p.y + 2);
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, p.x, p.y);
    }
    ctx.globalAlpha = 1;
  }

  drawHud(world) {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(43,24,10,0.55)';
    roundRect(ctx, 16, 14, 430, 96, 14); ctx.fill();
    ctx.textAlign = 'left';
    ctx.fillStyle = '#fff3c4';
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.fillText(`Score ${Math.floor(world.score)}`, 34, 52);
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillText(`${Math.floor(world.distance)} m / ${RUN.goalMeters} m`, 34, 84);
    // Hearts.
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = i < world.hearts ? '#e64545' : 'rgba(255,255,255,0.25)';
      const hx = 330 + i * 38;
      ctx.beginPath();
      ctx.moveTo(hx, 44);
      ctx.bezierCurveTo(hx - 16, 26, hx - 4, 16, hx, 28);
      ctx.bezierCurveTo(hx + 4, 16, hx + 16, 26, hx, 44);
      ctx.fill();
    }
    ctx.fillStyle = '#ffe98a';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText(`Corn × ${world.cornEaten}`, 322, 84);
    // Escape progress.
    ctx.fillStyle = 'rgba(43,24,10,0.55)';
    roundRect(ctx, 470, 14, 470, 44, 12); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    roundRect(ctx, 484, 30, 340, 12, 6); ctx.fill();
    ctx.fillStyle = '#8be06a';
    roundRect(ctx, 484, 30, Math.min(340, 340 * world.distance / RUN.goalMeters), 12, 6); ctx.fill();
    ctx.fillStyle = '#fff3c4';
    ctx.font = 'bold 19px system-ui, sans-serif';
    ctx.fillText('ESCAPE', 840, 43);
    // Farmer proximity.
    const danger = 1 - world.farmerGap / FARMER.maxGap;
    ctx.fillStyle = 'rgba(43,24,10,0.55)';
    roundRect(ctx, 470, 66, 470, 44, 12); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    roundRect(ctx, 484, 82, 340, 12, 6); ctx.fill();
    ctx.fillStyle = danger > 0.72 ? '#ff5c4d' : '#ffb36b';
    roundRect(ctx, 484, 82, 340 * danger, 12, 6); ctx.fill();
    ctx.fillStyle = '#fff3c4';
    ctx.fillText('FARMER', 840, 95);
    if (danger > 0.72 && Math.floor(world.time * 3) % 2 === 0) {
      ctx.fillStyle = '#ff5c4d';
      ctx.font = 'bold 30px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('HE IS RIGHT BEHIND YOU!', W / 2, 150);
    }
    ctx.fillStyle = 'rgba(43,24,10,0.55)';
    roundRect(ctx, 964, 14, 300, 44, 12); ctx.fill();
    ctx.fillStyle = '#fff3c4';
    ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(world.stage().name, 1114, 43);
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255,243,196,0.8)';
    ctx.fillText('SPACE jump ×2 · ↓ duck · P pause · M mute', W / 2, H - 14);
  }

  drawStageBanner(world) {
    const ctx = this.ctx;
    ctx.globalAlpha = Math.min(1, world.stageBanner);
    ctx.fillStyle = 'rgba(43,24,10,0.6)';
    roundRect(ctx, W / 2 - 320, 210, 640, 92, 18); ctx.fill();
    ctx.fillStyle = '#ffd94d';
    ctx.font = 'bold 40px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(world.stage().name, W / 2, 268);
    ctx.globalAlpha = 1;
  }

  drawPaused() {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(20,10,5,0.55)';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#fff3c4';
    ctx.font = 'bold 54px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED', W / 2, H / 2 - 10);
    ctx.font = '24px system-ui, sans-serif';
    ctx.fillText('Press P to keep running', W / 2, H / 2 + 36);
  }

  drawTitle(world, time) {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(43,24,10,0.35)';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#5f3b20';
    ctx.font = 'bold 92px system-ui, sans-serif';
    ctx.fillText('GOBBLE DASH', W / 2 + 4, 164);
    ctx.fillStyle = '#ffd94d';
    ctx.fillText('GOBBLE DASH', W / 2, 158);
    ctx.fillStyle = '#fff3c4';
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.fillText('The Great Thanksgiving Escape', W / 2, 206);
    ctx.font = '23px system-ui, sans-serif';
    ctx.fillText('You are the turkey. The farmer has the net, the oven is hot,', W / 2, 252);
    ctx.fillText('and dinner is at six. Run 1,600 m to the forest gate!', W / 2, 284);
    ctx.fillStyle = 'rgba(43,24,10,0.72)';
    roundRect(ctx, W / 2 - 330, 318, 660, 168, 18); ctx.fill();
    ctx.fillStyle = '#fff3c4';
    ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.fillText('HOW TO RUN', W / 2, 354);
    ctx.font = '22px system-ui, sans-serif';
    ctx.fillText('SPACE / ↑ / Click — jump, again in the air to flap', W / 2, 392);
    ctx.fillText('↓ / S — duck under knives and branches', W / 2, 424);
    ctx.fillText('Eat corn to pull away · golden corn mends a heart', W / 2, 456);
    const pulse = 1 + Math.sin(time * 4) * 0.04;
    ctx.save();
    ctx.translate(W / 2, 548);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = '#e64545';
    roundRect(ctx, -150, -34, 300, 68, 16); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 32px system-ui, sans-serif';
    ctx.fillText('▶  START RUN', 0, 11);
    ctx.restore();
    ctx.fillStyle = 'rgba(255,243,196,0.85)';
    ctx.font = '19px system-ui, sans-serif';
    ctx.fillText('or press ENTER · P pauses · M mutes', W / 2, 616);
  }

  drawEnd(world) {
    const ctx = this.ctx;
    const escaped = world.outcome === 'escaped';
    ctx.fillStyle = escaped ? 'rgba(30,60,20,0.45)' : 'rgba(60,15,10,0.5)';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.fillStyle = escaped ? '#b8f0a0' : '#ff9d5c';
    ctx.font = 'bold 84px system-ui, sans-serif';
    ctx.fillText(escaped ? 'YOU ESCAPED!' : 'CAUGHT!', W / 2, 190);
    ctx.fillStyle = '#fff3c4';
    ctx.font = '27px system-ui, sans-serif';
    ctx.fillText(escaped
      ? 'The forest gate slams shut. Thanksgiving is cancelled — for you.'
      : 'The farmer grins. Somewhere, an oven preheats…', W / 2, 238);
    ctx.fillStyle = 'rgba(43,24,10,0.75)';
    roundRect(ctx, W / 2 - 280, 278, 560, 196, 18); ctx.fill();
    ctx.fillStyle = '#ffd94d';
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.fillText('RUN REPORT', W / 2, 322);
    ctx.fillStyle = '#fff3c4';
    ctx.font = '25px system-ui, sans-serif';
    ctx.fillText(`Distance  ${Math.floor(world.distance)} m`, W / 2, 366);
    ctx.fillText(`Corn eaten  ${world.cornEaten}`, W / 2, 404);
    ctx.fillText(`Final score  ${Math.floor(world.score)}`, W / 2, 442);
    ctx.fillStyle = '#e64545';
    roundRect(ctx, W / 2 - 150, 512, 300, 68, 16); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.fillText('↻  RUN AGAIN', W / 2, 556);
    ctx.fillStyle = 'rgba(255,243,196,0.85)';
    ctx.font = '19px system-ui, sans-serif';
    ctx.fillText('or press ENTER / R', W / 2, 616);
  }
}
