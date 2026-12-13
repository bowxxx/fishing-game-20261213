// Lantern Reach rendering: layered dawn sky, three spot backdrops, a
// cross-section lake so water, line, fish and lure all read in one frame,
// the fisher with a bending rod, tension meter, and the catch card.
import { W, H, WATER_Y, DOCK_X, SPOTS, speciesById } from "./config.js";
import { spot, timeOfDay, bait, depthToY, ROD_TIP } from "./state.js";
import { clamp, lerp } from "./random.js";

function grad(ctx, x0, y0, x1, y1, stops) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const [t, c] of stops) g.addColorStop(t, c);
  return g;
}
function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function text(ctx, s, x, y, size, color, align = "left", weight = "bold") {
  ctx.font = `${weight} ${size}px Georgia, serif`;
  ctx.textAlign = align; ctx.fillStyle = color;
  ctx.fillText(s, x, y);
}

function drawSky(ctx, game) {
  const t = timeOfDay(game);
  ctx.fillStyle = grad(ctx, 0, 0, 0, WATER_Y, [[0, t.sky[0]], [0.62, t.sky[1]], [1, t.sky[2]]]);
  ctx.fillRect(0, 0, W, WATER_Y + 2);
  // Sun (or low dusk disc) travelling the sky as casts burn the day.
  const sx = 180 + t.sun * 620, sy = 168 - Math.sin(t.sun * Math.PI) * 118;
  const glow = ctx.createRadialGradient(sx, sy, 4, sx, sy, 120);
  glow.addColorStop(0, t.glow + "dd"); glow.addColorStop(1, t.glow + "00");
  ctx.fillStyle = glow; ctx.fillRect(sx - 130, sy - 130, 260, 260);
  ctx.fillStyle = "#fff7dd";
  ctx.beginPath(); ctx.arc(sx, sy, 26, 0, Math.PI * 2); ctx.fill();
  // Clouds drift with the clock.
  ctx.fillStyle = "#ffffff55";
  for (let i = 0; i < 6; i++) {
    const cx = ((i * 173 + game.timeMs / 90) % (W + 220)) - 110;
    const cy = 30 + (i % 3) * 34;
    for (const [ox, oy, r] of [[0, 0, 26], [30, 5, 19], [-30, 6, 18], [8, -9, 17]]) {
      ctx.beginPath(); ctx.ellipse(cx + ox, cy + oy, r * 1.7, r * 0.62, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
  // Far mountains, then a pine ridge.
  ctx.fillStyle = "#35506eaa";
  ctx.beginPath(); ctx.moveTo(0, WATER_Y);
  for (const [x, y] of [[0, 150], [140, 84], [270, 142], [420, 70], [560, 138], [700, 92], [830, 146], [920, 110], [920, WATER_Y]]) ctx.lineTo(x, y);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#1d3a34";
  ctx.beginPath(); ctx.moveTo(0, WATER_Y);
  for (let x = 0; x <= W; x += 46) ctx.lineTo(x, WATER_Y - 26 - 22 * Math.abs(Math.sin(x * 0.021)));
  ctx.lineTo(W, WATER_Y); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#14291f";
  for (let x = 24; x < W; x += 54) {
    const h = 34 + 20 * Math.abs(Math.sin(x * 1.7));
    ctx.beginPath();
    ctx.moveTo(x, WATER_Y - h); ctx.lineTo(x + 11, WATER_Y - 8); ctx.lineTo(x - 11, WATER_Y - 8);
    ctx.closePath(); ctx.fill();
  }
}

function drawSpotDressing(ctx, game) {
  const id = spot(game).id;
  const sway = Math.sin(game.timeMs / 700);
  if (id === "falls") {
    // Mistfall: a white ribbon of water at the far shore, mist at its foot.
    const fx = 806;
    ctx.fillStyle = "#5a6a72";
    ctx.beginPath(); ctx.moveTo(fx - 66, WATER_Y); ctx.lineTo(fx - 30, 66); ctx.lineTo(fx + 74, 66); ctx.lineTo(fx + 96, WATER_Y); ctx.closePath(); ctx.fill();
    ctx.fillStyle = grad(ctx, fx, 66, fx, WATER_Y, [[0, "#eafcff"], [1, "#9fd8f2"]]);
    ctx.fillRect(fx - 16, 66, 44, WATER_Y - 66);
    ctx.fillStyle = "#ffffff88";
    for (let i = 0; i < 7; i++) {
      const mx = fx + 6 + Math.sin(game.timeMs / 500 + i) * 26;
      ctx.beginPath(); ctx.ellipse(mx, WATER_Y - 6 - (i % 3) * 9, 44, 13, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
  if (id === "deep") {
    // Lantern posts along the far shore, reflections trembling.
    for (const lx of [420, 590, 760]) {
      ctx.strokeStyle = "#2c2016"; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(lx, WATER_Y); ctx.lineTo(lx, WATER_Y - 74); ctx.stroke();
      const g = ctx.createRadialGradient(lx, WATER_Y - 84, 2, lx, WATER_Y - 84, 52);
      g.addColorStop(0, "#ffd968ee"); g.addColorStop(1, "#ffd96800");
      ctx.fillStyle = g; ctx.fillRect(lx - 54, WATER_Y - 138, 108, 108);
      ctx.fillStyle = "#ffe9a8"; rr(ctx, lx - 10, WATER_Y - 96, 20, 25, 5); ctx.fill();
      ctx.strokeStyle = "#7a4a1e"; ctx.lineWidth = 2; rr(ctx, lx - 10, WATER_Y - 96, 20, 25, 5); ctx.stroke();
      ctx.fillStyle = "#ffd96866";
      for (let i = 0; i < 5; i++) ctx.fillRect(lx - 12 + Math.sin(game.timeMs / 300 + i) * 5, WATER_Y + 8 + i * 13, 24, 3);
    }
  }
  // Reeds frame every spot; thickest in the shallows.
  const reedXs = id === "reeds"
    ? [286, 316, 350, 640, 676, 712, 848, 884]
    : [300, 872];
  ctx.lineWidth = 4; ctx.lineCap = "round";
  for (const x of reedXs) {
    for (let i = -2; i <= 2; i++) {
      ctx.strokeStyle = i % 2 ? "#3a7a44" : "#2c5f36";
      ctx.beginPath();
      ctx.moveTo(x + i * 7, WATER_Y + 26);
      ctx.quadraticCurveTo(x + i * 9 + sway * 4, WATER_Y - 34, x + i * 13 + sway * 8, WATER_Y - 66 - Math.abs(i) * -8);
      ctx.stroke();
    }
    ctx.fillStyle = "#7a4a2c";
    ctx.beginPath(); ctx.ellipse(x + sway * 8, WATER_Y - 62, 5, 13, 0, 0, Math.PI * 2); ctx.fill();
  }
}

function drawWater(ctx, game) {
  const t = timeOfDay(game);
  ctx.fillStyle = grad(ctx, 0, WATER_Y, 0, H, [
    [0, t.id === "dusk" ? "#1d3a5e" : "#2a7aa8"],
    [0.45, "#14506e"], [1, "#082a42"],
  ]);
  ctx.fillRect(0, WATER_Y, W, H - WATER_Y);
  // Light rays slanting into the deep.
  ctx.fillStyle = "#ffe9a812";
  for (let i = 0; i < 5; i++) {
    const x = 330 + i * 130 + Math.sin(game.timeMs / 1600 + i) * 14;
    ctx.beginPath();
    ctx.moveTo(x, WATER_Y); ctx.lineTo(x + 44, WATER_Y); ctx.lineTo(x + 110, H); ctx.lineTo(x + 30, H);
    ctx.closePath(); ctx.fill();
  }
  // Lake bed, rocks, weed.
  ctx.fillStyle = "#0a2f3a";
  ctx.beginPath(); ctx.moveTo(0, H);
  for (let x = 0; x <= W; x += 60) ctx.lineTo(x, H - 20 - 14 * Math.abs(Math.sin(x * 0.017 + 2)));
  ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#33566f";
  for (const [x, y, r] of [[380, 522, 30], [560, 534, 40], [730, 520, 26], [860, 536, 34], [300, 538, 22]]) {
    ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.55, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = "#2c7a5a"; ctx.lineWidth = 4; ctx.lineCap = "round";
  for (let x = 320; x < W - 20; x += 64) {
    const sway = Math.sin(game.timeMs / 600 + x) * 7;
    ctx.beginPath(); ctx.moveTo(x, H - 16);
    ctx.quadraticCurveTo(x + sway, H - 58, x + sway * 1.7, H - 92 - (x % 3) * 12);
    ctx.stroke();
  }
  // Bubbles rising.
  ctx.fillStyle = "#dff4ff77";
  for (let i = 0; i < 16; i++) {
    const bx = 300 + ((i * 97) % 580);
    const by = H - 24 - ((game.timeMs / 22 + i * 61) % (H - WATER_Y - 50));
    ctx.beginPath(); ctx.arc(bx, by, 2 + (i % 3), 0, Math.PI * 2); ctx.fill();
  }
  // Surface waves + sun glitter.
  ctx.strokeStyle = "#eafcffcc"; ctx.lineWidth = 2.4;
  ctx.beginPath();
  for (let x = 0; x <= W; x += 12) {
    const y = WATER_Y + Math.sin(x * 0.05 + game.timeMs / 260) * 2.6;
    x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.fillStyle = "#ffe9a855";
  for (let i = 0; i < 26; i++) {
    const x = 280 + ((i * 137 + Math.floor(game.timeMs / 140)) % 620);
    ctx.fillRect(x, WATER_Y + 6 + (i % 4) * 9, 16, 2.4);
  }
  // Depth ruler: the layers fish live in, readable at a glance.
  ctx.fillStyle = "#08152199"; rr(ctx, W - 96, WATER_Y + 16, 82, 150, 9); ctx.fill();
  text(ctx, "DEPTH", W - 55, WATER_Y + 36, 12, "#8fb4cc", "center");
  const layers = [["surface", 0.12], ["mid", 0.45], ["deep", 0.8], ["bed", 0.98]];
  ctx.strokeStyle = "#8fb4cc66"; ctx.lineWidth = 1;
  for (const [label, d] of layers) {
    const y = WATER_Y + 48 + d * 104;
    ctx.beginPath(); ctx.moveTo(W - 88, y); ctx.lineTo(W - 62, y); ctx.stroke();
    text(ctx, label, W - 58, y + 4, 11, "#cfe2ef");
  }
  if (game.lure && game.phase !== "casting") {
    const y = WATER_Y + 48 + game.lure.depth * 104;
    ctx.fillStyle = "#ffd968";
    ctx.beginPath(); ctx.moveTo(W - 92, y); ctx.lineTo(W - 82, y - 5); ctx.lineTo(W - 82, y + 5); ctx.closePath(); ctx.fill();
  }
}

export function drawFish(ctx, x, y, sp, dir, scale, phase, hooked = false) {
  const len = 64 * sp.size * scale, hgt = len * 0.42;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.rotate(Math.sin(phase) * (hooked ? 0.16 : 0.05));
  const wag = Math.sin(phase * 2.2) * len * 0.09;
  // Tail.
  ctx.fillStyle = sp.fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.38, 0);
  ctx.lineTo(-len * 0.62, -hgt * 0.62 + wag);
  ctx.lineTo(-len * 0.56, wag * 0.4);
  ctx.lineTo(-len * 0.62, hgt * 0.62 + wag);
  ctx.closePath(); ctx.fill();
  // Body.
  const g = ctx.createLinearGradient(0, -hgt / 2, 0, hgt / 2);
  g.addColorStop(0, sp.body); g.addColorStop(0.62, sp.body); g.addColorStop(1, sp.belly);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(len * 0.5, 0);
  ctx.quadraticCurveTo(len * 0.18, -hgt * 0.58, -len * 0.3, -hgt * 0.34);
  ctx.quadraticCurveTo(-len * 0.48, 0, -len * 0.3, hgt * 0.34);
  ctx.quadraticCurveTo(len * 0.18, hgt * 0.58, len * 0.5, 0);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "#00000033"; ctx.lineWidth = 1.4; ctx.stroke();
  // Dorsal + pectoral fins.
  ctx.fillStyle = sp.fin;
  ctx.beginPath();
  ctx.moveTo(len * 0.08, -hgt * 0.42);
  ctx.quadraticCurveTo(-len * 0.08, -hgt * 0.86, -len * 0.3, -hgt * 0.36);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.ellipse(len * 0.12, hgt * 0.3, len * 0.13, hgt * 0.2, 0.7 + Math.sin(phase * 3) * 0.25, 0, Math.PI * 2);
  ctx.fill();
  // Species pattern.
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(len * 0.5, 0);
  ctx.quadraticCurveTo(len * 0.18, -hgt * 0.58, -len * 0.3, -hgt * 0.34);
  ctx.quadraticCurveTo(-len * 0.48, 0, -len * 0.3, hgt * 0.34);
  ctx.quadraticCurveTo(len * 0.18, hgt * 0.58, len * 0.5, 0);
  ctx.closePath(); ctx.clip();
  if (sp.pattern === "bars") {
    ctx.fillStyle = "#1d3a1d66";
    for (let i = 0; i < 4; i++) ctx.fillRect(len * (0.22 - i * 0.17), -hgt / 2, len * 0.07, hgt);
  } else if (sp.pattern === "stripe") {
    ctx.fillStyle = "#123a2c88"; ctx.fillRect(-len / 2, -hgt * 0.1, len, hgt * 0.2);
  } else if (sp.pattern === "spots" || sp.pattern === "speckle") {
    ctx.fillStyle = sp.pattern === "spots" ? "#e8f2c8aa" : "#7a2c4a99";
    for (let i = 0; i < 14; i++) {
      const px = len * (0.34 - (i % 7) * 0.12), py = Math.sin(i * 2.7) * hgt * 0.3;
      ctx.beginPath(); ctx.arc(px, py, 2.6 * scale, 0, Math.PI * 2); ctx.fill();
    }
  } else if (sp.pattern === "scales") {
    ctx.strokeStyle = "#a86f1e77"; ctx.lineWidth = 1.6;
    for (let r = 0; r < 3; r++) for (let i = 0; i < 6; i++) {
      ctx.beginPath(); ctx.arc(len * (0.3 - i * 0.13), -hgt * 0.26 + r * hgt * 0.26, len * 0.075, 0, Math.PI); ctx.stroke();
    }
  } else if (sp.pattern === "koi") {
    ctx.fillStyle = "#e8763f";
    for (const [px, py, r] of [[0.26, -0.16, 0.16], [-0.04, 0.18, 0.2], [-0.3, -0.1, 0.13]]) {
      ctx.beginPath(); ctx.ellipse(len * px, hgt * py, len * r, hgt * r * 0.8, 0.4, 0, Math.PI * 2); ctx.fill();
    }
  } else if (sp.pattern === "armor") {
    ctx.fillStyle = "#d8d8de88";
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.moveTo(len * (0.36 - i * 0.14), -hgt * 0.3);
      ctx.lineTo(len * (0.3 - i * 0.14), 0);
      ctx.lineTo(len * (0.36 - i * 0.14), hgt * 0.3);
      ctx.closePath(); ctx.fill();
    }
  }
  ctx.restore();
  // Gill, eye, mouth.
  ctx.strokeStyle = "#00000044"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(len * 0.3, 0, hgt * 0.34, -1.1, 1.1); ctx.stroke();
  ctx.fillStyle = "#101418";
  ctx.beginPath(); ctx.arc(len * 0.36, -hgt * 0.13, Math.max(2.2, 3.4 * scale), 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#fff";
  ctx.beginPath(); ctx.arc(len * 0.375, -hgt * 0.17, 1.2 * scale, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#00000066"; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.arc(len * 0.47, hgt * 0.06, len * 0.05, 0.4, 2.2); ctx.stroke();
  if (sp.pattern === "whiskers") {
    ctx.strokeStyle = "#ffe9a8"; ctx.lineWidth = 2.4; ctx.lineCap = "round";
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(len * 0.46, hgt * 0.1 * s);
      ctx.quadraticCurveTo(len * 0.72, hgt * 0.3 * s + Math.sin(phase * 2) * 3, len * 0.86, hgt * 0.08 * s);
      ctx.stroke();
    }
    const g2 = ctx.createRadialGradient(len * 0.5, 0, 2, len * 0.5, 0, len * 0.55);
    g2.addColorStop(0, "#ffd96855"); g2.addColorStop(1, "#ffd96800");
    ctx.fillStyle = g2; ctx.fillRect(-len * 0.1, -len * 0.55, len * 1.2, len * 1.1);
  }
  ctx.restore();
}

function drawDockAndFisher(ctx, game) {
  // Dock planks + posts, a lantern, the basket.
  ctx.fillStyle = "#6a4a2c";
  ctx.fillRect(28, WATER_Y - 14, 196, 12);
  ctx.fillStyle = "#7d5836";
  for (let x = 34; x < 216; x += 26) ctx.fillRect(x, WATER_Y - 14, 3, 12);
  ctx.fillStyle = "#4a3220";
  for (const x of [52, 132, 204]) ctx.fillRect(x, WATER_Y - 4, 11, 64);
  // Basket with today's catch peeking out.
  ctx.fillStyle = "#a87a42";
  ctx.beginPath(); ctx.moveTo(52, WATER_Y - 14); ctx.lineTo(62, WATER_Y - 44); ctx.lineTo(104, WATER_Y - 44); ctx.lineTo(112, WATER_Y - 14); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "#7a5526"; ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(56 + i * 3, WATER_Y - 24 - i * 8); ctx.lineTo(110 - i * 3, WATER_Y - 24 - i * 8); ctx.stroke(); }
  if (game.basket.length) {
    const sp = speciesById(game.basket[0].species);
    drawFish(ctx, 82, WATER_Y - 48, sp, 1, 0.5, game.timeMs / 300);
  }
  text(ctx, `${game.basket.length} in basket`, 82, WATER_Y + 18, 12, "#ffe9a8", "center");
  // Lantern on the dock post.
  const lg = ctx.createRadialGradient(222, WATER_Y - 58, 2, 222, WATER_Y - 58, 58);
  lg.addColorStop(0, "#ffd968cc"); lg.addColorStop(1, "#ffd96800");
  ctx.fillStyle = lg; ctx.fillRect(162, WATER_Y - 118, 120, 120);
  ctx.strokeStyle = "#2c2016"; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(222, WATER_Y - 14); ctx.lineTo(222, WATER_Y - 44); ctx.stroke();
  ctx.fillStyle = "#ffe9a8"; rr(ctx, 212, WATER_Y - 70, 20, 26, 5); ctx.fill();
  ctx.strokeStyle = "#7a4a1e"; ctx.lineWidth = 2; rr(ctx, 212, WATER_Y - 70, 20, 26, 5); ctx.stroke();

  // Fisher: boots, waders, vest, hat; rod bends with charge / tension.
  const fx = DOCK_X, fy = WATER_Y - 14;
  const lean = game.phase === "fight" ? (game.fight ? game.lean * 6 : 0) : game.charging ? -game.charge * 7 : 0;
  ctx.strokeStyle = "#2c3a4a"; ctx.lineWidth = 10; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(fx - 4, fy - 46); ctx.lineTo(fx - 10, fy); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(fx + 8, fy - 46); ctx.lineTo(fx + 16, fy); ctx.stroke();
  ctx.fillStyle = "#20394d"; rr(ctx, fx - 16 + lean * 0.4, fy - 92, 34, 52, 10); ctx.fill();   // torso/vest
  ctx.fillStyle = "#c85a3a"; rr(ctx, fx - 16 + lean * 0.4, fy - 92, 34, 16, 8); ctx.fill();    // vest yoke
  ctx.fillStyle = "#e8b88a";
  ctx.beginPath(); ctx.arc(fx + 2 + lean * 0.7, fy - 106, 14, 0, Math.PI * 2); ctx.fill();     // head
  ctx.fillStyle = "#7a5526";
  ctx.beginPath(); ctx.ellipse(fx + 2 + lean * 0.7, fy - 116, 24, 7, 0, 0, Math.PI * 2); ctx.fill(); // hat brim
  ctx.beginPath(); ctx.ellipse(fx + 2 + lean * 0.7, fy - 124, 14, 10, 0, Math.PI, 0); ctx.fill();
  // Arms to the rod grip.
  const grip = { x: fx + 30 + lean, y: fy - 74 };
  ctx.strokeStyle = "#c85a3a"; ctx.lineWidth = 9;
  ctx.beginPath(); ctx.moveTo(fx + 12 + lean * 0.4, fy - 84); ctx.lineTo(grip.x, grip.y); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(fx + 8 + lean * 0.4, fy - 76); ctx.lineTo(grip.x + 14, grip.y - 6); ctx.stroke();
  // Rod: quadratic bend grows with charge and fight tension.
  const bend = game.phase === "fight" && game.fight
    ? game.fight.tension * 0.55
    : game.charging ? game.charge * 34 : 6;
  const tip = { x: ROD_TIP.x + lean, y: ROD_TIP.y + bend * 0.55 };
  ctx.strokeStyle = "#4a3220"; ctx.lineWidth = 4.5;
  ctx.beginPath(); ctx.moveTo(grip.x - 12, grip.y + 8);
  ctx.quadraticCurveTo(grip.x + 52, grip.y - 66 + bend * 0.3, tip.x, tip.y);
  ctx.stroke();
  ctx.fillStyle = "#c8d8e2";
  ctx.beginPath(); ctx.arc(grip.x + 8, grip.y + 4, 7, 0, Math.PI * 2); ctx.fill();            // reel
  ctx.strokeStyle = "#33566f"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(grip.x + 8, grip.y + 4, 7, 0, Math.PI * 2); ctx.stroke();
  return tip;
}

function drawLineAndLure(ctx, game, tip) {
  if (!game.lure) {
    // Idle: lure dangles from the tip, ready.
    if (game.phase === "aim") {
      const dx = tip.x + 26, dy = tip.y + 44 + Math.sin(game.timeMs / 500) * 4;
      ctx.strokeStyle = "#ffffffcc"; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(tip.x, tip.y); ctx.lineTo(dx, dy); ctx.stroke();
      drawLure(ctx, dx, dy, bait(game).id);
      // Aim arc preview while charging.
      if (game.charging) {
        const power = 0.25 + game.charge * 0.75;
        const reach = (330 + game.gear.rod * 70) * power;
        const tx = clamp(ROD_TIP.x + Math.cos(game.aimAngle) * reach * 1.55, 300, W - 36);
        ctx.strokeStyle = "#ffd968aa"; ctx.lineWidth = 2.4; ctx.setLineDash([7, 8]);
        ctx.beginPath();
        for (let i = 0; i <= 24; i++) {
          const t = i / 24;
          const x = lerp(tip.x, tx, t), y = lerp(tip.y, WATER_Y, t) - Math.sin(t * Math.PI) * 150;
          i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
        }
        ctx.stroke(); ctx.setLineDash([]);
        ctx.strokeStyle = "#ffd968"; ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.ellipse(tx, WATER_Y + 3, 22, 6, 0, 0, Math.PI * 2); ctx.stroke();
        // Power bar.
        ctx.fillStyle = "#081521cc"; rr(ctx, DOCK_X - 52, WATER_Y - 196, 150, 24, 8); ctx.fill();
        ctx.fillStyle = game.charge > 0.85 ? "#ff8a5c" : "#ffd968";
        rr(ctx, DOCK_X - 46, WATER_Y - 190, 138 * game.charge, 12, 6); ctx.fill();
        text(ctx, "CAST POWER", DOCK_X + 23, WATER_Y - 202, 12, "#ffe9a8", "center");
      }
    }
    return;
  }
  const l = game.lure;
  const taut = game.phase === "fight";
  for (const [style, width] of [["#08152188", taut ? 4.4 : 3.4], [taut && game.fight.tension > 78 ? "#ffb35c" : "#ffffff", taut ? 2.4 : 1.8]]) {
    ctx.strokeStyle = style; ctx.lineWidth = width;
    ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
    if (taut) ctx.lineTo(l.x, l.y);
    else ctx.quadraticCurveTo((tip.x + l.x) / 2, Math.min(tip.y, l.y) + 26, l.x, l.y);
    ctx.stroke();
  }
  if (game.phase === "waiting" || game.phase === "bite") {
    // Bobber at the surface, plunging on the bite.
    const dip = game.phase === "bite" ? 13 : Math.sin(game.timeMs / 380) * 2.4;
    ctx.fillStyle = "#e84a3a";
    ctx.beginPath(); ctx.arc(l.x, WATER_Y - 3 + dip, 8, Math.PI, 0); ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath(); ctx.arc(l.x, WATER_Y - 3 + dip, 8, 0, Math.PI); ctx.fill();
    ctx.strokeStyle = "#081521"; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(l.x, WATER_Y - 3 + dip, 8, 0, Math.PI * 2); ctx.stroke();
    if (game.phase === "bite") {
      text(ctx, "!", l.x, WATER_Y - 34, 44, "#ffd968", "center");
      ctx.strokeStyle = "#ffd968"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(l.x, WATER_Y + 4, 30 + Math.sin(game.timeMs / 90) * 6, 8, 0, 0, Math.PI * 2); ctx.stroke();
    }
  }
  drawLure(ctx, l.x, l.y, bait(game).id);
}

function drawLure(ctx, x, y, baitId) {
  if (baitId === "grub") {
    const g = ctx.createRadialGradient(x, y, 1, x, y, 26);
    g.addColorStop(0, "#b8ff9aee"); g.addColorStop(1, "#b8ff9a00");
    ctx.fillStyle = g; ctx.fillRect(x - 28, y - 28, 56, 56);
    ctx.fillStyle = "#d8ffb8";
    ctx.beginPath(); ctx.ellipse(x, y, 9, 5.5, 0.5, 0, Math.PI * 2); ctx.fill();
  } else if (baitId === "spoon") {
    ctx.fillStyle = "#e8f2f8";
    ctx.beginPath(); ctx.ellipse(x, y, 11, 5, 0.7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath(); ctx.ellipse(x - 3, y - 2, 4.5, 2, 0.7, 0, Math.PI * 2); ctx.fill();
  } else if (baitId === "berry") {
    ctx.fillStyle = "#a83a6a";
    ctx.beginPath(); ctx.arc(x, y, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#e88ab8";
    ctx.beginPath(); ctx.arc(x - 2.5, y - 2.5, 2.6, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.strokeStyle = "#e88a9a"; ctx.lineWidth = 4.4; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(x - 8, y);
    ctx.quadraticCurveTo(x - 2, y - 7, x + 3, y);
    ctx.quadraticCurveTo(x + 8, y + 7, x + 12, y - 2);
    ctx.stroke();
  }
  // Hook.
  ctx.strokeStyle = "#d8e2ea"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x + 4, y + 9, 5.5, -0.4, 2.4); ctx.stroke();
}

function drawFightHud(ctx, game) {
  if (game.phase !== "fight" || !game.fight) return;
  const ft = game.fight;
  const x = 300, y = 26, w = 470;
  ctx.fillStyle = "#081521dd"; rr(ctx, x - 14, y - 14, w + 28, 86, 13); ctx.fill();
  ctx.strokeStyle = "#3d637f"; ctx.lineWidth = 1.6; rr(ctx, x - 14, y - 14, w + 28, 86, 13); ctx.stroke();
  text(ctx, `LINE TENSION — ${ft.fish.sp.name}`, x, y + 8, 15, "#ffe9a8");
  const arrow = ft.runDir < 0 ? "◀ running left — lean A" : "running right — lean D ▶";
  text(ctx, arrow, x + w, y + 8, 14, "#ffb35c", "right");
  // Tension bar with slack / green / red zones.
  const greenTop = 68 + game.gear.line * 7;
  ctx.fillStyle = "#33566f"; rr(ctx, x, y + 16, w * 0.09, 20, 5); ctx.fill();
  ctx.fillStyle = "#3fae5a"; ctx.fillRect(x + w * 0.09, y + 16, w * (greenTop / 100 - 0.09), 20);
  ctx.fillStyle = "#e8763f"; ctx.fillRect(x + w * greenTop / 100, y + 16, w * (0.9 - greenTop / 100), 20);
  ctx.fillStyle = "#d83a2c"; ctx.fillRect(x + w * 0.9, y + 16, w * 0.1, 20);
  ctx.fillStyle = "#ffffff";
  const mx = x + w * ft.tension / 100;
  ctx.beginPath(); ctx.moveTo(mx, y + 12); ctx.lineTo(mx - 8, y + 2); ctx.lineTo(mx + 8, y + 2); ctx.closePath(); ctx.fill();
  ctx.fillRect(mx - 2, y + 14, 4, 24);
  text(ctx, "slack", x + 4, y + 52, 11, "#8fb4cc");
  text(ctx, "hold here", x + w * 0.34, y + 52, 11, "#9fe8b0");
  text(ctx, "SNAP!", x + w - 4, y + 52, 11, "#ff9a8a", "right");
  // Fish stamina + distance.
  text(ctx, "FISH TIRED", x, y + 68, 11, "#8fb4cc");
  ctx.fillStyle = "#33566f"; rr(ctx, x + 84, y + 58, 150, 11, 5); ctx.fill();
  ctx.fillStyle = "#ffd968"; rr(ctx, x + 84, y + 58, 150 * (1 - ft.stamina / ft.maxStamina), 11, 5); ctx.fill();
  text(ctx, `DISTANCE ${Math.round(ft.distance)}m`, x + w, y + 68, 13, "#cfe2ef", "right");
}

function drawCatchCard(ctx, game) {
  if (game.phase !== "caught" || !game.lastCatch) return;
  const c = game.lastCatch, sp = speciesById(c.species);
  const x = 300, y = 92, w = 440, h = 238;
  ctx.fillStyle = "#081521e8"; rr(ctx, x, y, w, h, 18); ctx.fill();
  ctx.strokeStyle = "#ffd968"; ctx.lineWidth = 2.6; rr(ctx, x, y, w, h, 18); ctx.stroke();
  text(ctx, "CAUGHT!", x + w / 2, y + 42, 34, "#ffd968", "center");
  drawFish(ctx, x + w / 2, y + 112, sp, 1, 1.9, game.timeMs / 260);
  text(ctx, `${c.name} · ${c.kg} kg · ${c.rarity}`, x + w / 2, y + 176, 23, "#f3ead8", "center");
  text(ctx, `+${c.value}c into the basket · catch #${game.totalCaught} · day worth ${game.dayWorth}c`,
    x + w / 2, y + 206, 16, "#9fe8b0", "center");
}

function drawOverlays(ctx, game) {
  if (game.phase === "dayend") {
    ctx.fillStyle = "#081521b8"; ctx.fillRect(0, 0, W, H);
    const x = 250, y = 120, w = 460, h = 300;
    ctx.fillStyle = "#0e2233f2"; rr(ctx, x, y, w, h, 18); ctx.fill();
    ctx.strokeStyle = "#ffd968"; ctx.lineWidth = 2.4; rr(ctx, x, y, w, h, 18); ctx.stroke();
    text(ctx, `DAY ${game.day} — THE BASKET`, x + w / 2, y + 48, 27, "#ffe9a8", "center");
    const rows = game.basket.slice(0, 6);
    rows.forEach((c, i) => {
      text(ctx, `${c.name} · ${c.kg} kg`, x + 44, y + 92 + i * 27, 17, "#e8f1f7");
      text(ctx, `${c.value}c`, x + w - 44, y + 92 + i * 27, 17, "#ffd968", "right");
    });
    if (!rows.length) text(ctx, "An empty basket — the lake keeps its secrets.", x + w / 2, y + 110, 16, "#8fb4cc", "center");
    text(ctx, `Day worth ${game.dayWorth}c · coins ${game.coins}c`, x + w / 2, y + h - 58, 20, "#9fe8b0", "center");
    text(ctx, "Press Enter for a new dawn", x + w / 2, y + h - 26, 16, "#cfe2ef", "center");
  }
  if (game.help) {
    ctx.fillStyle = "#081521c8"; ctx.fillRect(0, 0, W, H);
    const x = 210, y = 74, w = 540, h = 404;
    ctx.fillStyle = "#0e2233f5"; rr(ctx, x, y, w, h, 18); ctx.fill();
    ctx.strokeStyle = "#3d637f"; ctx.lineWidth = 2; rr(ctx, x, y, w, h, 18); ctx.stroke();
    text(ctx, "HOW TO FISH LANTERN REACH", x + w / 2, y + 44, 24, "#ffe9a8", "center");
    const lines = [
      "1. Pick a spot (1/2/3) and bait (Q). Species care about",
      "    spot, hour, bait and depth — read the spot tips.",
      "2. Mouse aims, hold charges, release casts. Far casts",
      "    reach deep water; short casts stay in the shallows.",
      "3. W/S sink or raise the lure through the layers.",
      "    Watch the bobber: click / Space the instant it plunges.",
      "4. The fight: HOLD to reel, release in the red, lean",
      "    A/D with the fish's run. Slack frees it, red snaps.",
      "5. Every catch is counted in the basket log. Fill the",
      "    day's orders for bonus coins, spend them in the",
      "    Lantern Shop on rods, line, reels, lanterns, bait.",
      "15 casts a day, dawn to dusk. Rare fish wake at dusk.",
    ];
    lines.forEach((s, i) => text(ctx, s, x + 42, y + 84 + i * 26, 16.5, "#e8f1f7", "left", "normal"));
    text(ctx, "H to close", x + w / 2, y + h - 22, 14, "#8fb4cc", "center");
  }
  if (game.paused && !game.frozen) {
    ctx.fillStyle = "#08152199"; ctx.fillRect(0, 0, W, H);
    text(ctx, "PAUSED — P to resume", W / 2, H / 2, 34, "#ffe9a8", "center");
  }
  // Spot + hour label, always readable.
  ctx.fillStyle = "#081521aa"; rr(ctx, 14, 12, 252, 46, 10); ctx.fill();
  text(ctx, `${spot(game).name}`, 26, 34, 17, "#ffe9a8");
  text(ctx, `${timeOfDay(game).name} · ${bait(game).name} · cast ${Math.min(15, game.castsUsed + (game.phase === "aim" ? 1 : 0))}/15`,
    26, 52, 12.5, "#cfe2ef", "left", "normal");
}

export function render(ctx, game) {
  ctx.save();
  if (game.shake > 0) {
    ctx.translate((Math.random() - 0.5) * game.shake, (Math.random() - 0.5) * game.shake);
  }
  drawSky(ctx, game);
  drawSpotDressing(ctx, game);
  drawWater(ctx, game);
  // Ambient fish under the surface.
  for (const f of game.fish) {
    if (f.hooked) continue;
    drawFish(ctx, f.x, depthToY(f.depth) + Math.sin(f.phase) * 4, f.sp, f.dir, 0.98, f.phase);
  }
  // Ripples.
  ctx.strokeStyle = "#eafcff99"; ctx.lineWidth = 2;
  for (const r of game.ripples) {
    ctx.globalAlpha = clamp(r.life, 0, 1);
    ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r, r.r * 0.24, 0, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  const tip = drawDockAndFisher(ctx, game);
  drawLineAndLure(ctx, game, tip);
  // The hooked fish, big and unmistakable, on the end of the line.
  if (game.fight) {
    const f = game.fight.fish;
    const leap = game.fight.tension > 72 ? Math.max(0, Math.sin(game.timeMs / 300)) * 26 : 0;
    drawFish(ctx, f.x, depthToY(f.depth) - leap, f.sp, f.dir, 1.38, f.phase, true);
  } else if (game.phase === "bite" && game.biteFish) {
    const f = game.biteFish;
    drawFish(ctx, f.x, depthToY(f.depth), f.sp, 1, 1.05, game.timeMs / 160, true);
  }
  // Particles.
  for (const p of game.particles) {
    ctx.globalAlpha = clamp(p.life / p.max, 0, 1);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  drawFightHud(ctx, game);
  drawCatchCard(ctx, game);
  drawOverlays(ctx, game);
  ctx.restore();
}

export { SPOTS };
