// Lantern Reach simulation: cast, wait, bite, fight, land, sell, upgrade.
// Pure state + update; render.js draws it, input.js feeds it, main.js wires DOM.
import {
  W, H, WATER_Y, DOCK_X, CASTS_PER_DAY, TIMES, SPOTS, BAITS, SPECIES,
  GEAR, ORDER_POOL, speciesById, timeIndexForCasts,
} from "./config.js";
import { makeRng, clamp, lerp } from "./random.js";
import { sfx } from "./audio.js";

export const ROD_TIP = { x: DOCK_X + 92, y: WATER_Y - 96 };

export function depthToY(depth) { return WATER_Y + 26 + depth * (H - WATER_Y - 70); }
export function yToDepth(y) { return clamp((y - WATER_Y - 26) / (H - WATER_Y - 70), 0, 1); }

function makeAmbientFish(rng, spot, timeId) {
  const pool = SPECIES.filter((s) => s.spots.includes(spot.id));
  const fish = [];
  for (let i = 0; i < 9; i++) {
    const sp = pool[Math.floor(rng.next() * pool.length)];
    fish.push({
      sp, x: rng.range(300, W - 60), depth: rng.range(sp.depth[0], sp.depth[1]),
      dir: rng.chance(0.5) ? 1 : -1, speed: rng.range(9, 26),
      phase: rng.range(0, Math.PI * 2), kg: rng.range(sp.kg[0], sp.kg[1]),
      interest: 0, hooked: false,
    });
  }
  return fish;
}

export function newGame(seed = 20261213) {
  const rng = makeRng(seed);
  const game = {
    rng, seed, day: 1, coins: 25, castsUsed: 0, castsLeft: CASTS_PER_DAY,
    spotIndex: 0, baitIndex: 0,
    baitStock: { worm: Infinity, grub: 3, berry: 3, spoon: 2 },
    gear: { rod: 0, line: 0, reel: 0, lantern: 0 },
    phase: "aim",           // aim | casting | waiting | bite | fight | caught | dayend
    paused: false, help: false, frozen: false,
    aimAngle: -0.62, charge: 0, charging: false,
    lure: null, bobber: null, fish: [], particles: [], ripples: [],
    biteTimer: 0, biteFish: null, nibbleAt: 0, waitTime: 0,
    fight: null, lastCatch: null, catchCardUntil: 0,
    basket: [], dayWorth: 0, totalCaught: 0, bestKg: 0,
    orders: [], message: "", messageUntil: 0, ticker: "",
    timeMs: 0, shake: 0, lean: 0, reeling: false,
  };
  game.orders = pickOrders(game);
  game.fish = makeAmbientFish(rng, SPOTS[0], "dawn");
  setTicker(game, "Aim with the mouse, hold to charge the cast, release to throw. Fish bite at their own depth — watch the bobber, strike on the dip.");
  return game;
}

function pickOrders(game) {
  const pool = [...ORDER_POOL];
  const orders = [];
  for (let i = 0; i < 3 && pool.length; i++) {
    const idx = Math.floor(game.rng.next() * pool.length);
    const o = pool.splice(idx, 1)[0];
    orders.push({ ...o, got: 0, done: false });
  }
  return orders;
}

export function spot(game) { return SPOTS[game.spotIndex]; }
export function bait(game) { return BAITS[game.baitIndex]; }
export function timeOfDay(game) { return TIMES[timeIndexForCasts(game.castsUsed)]; }

export function setTicker(game, text) { game.ticker = text; }
export function banner(game, text, ms = 2200) {
  game.message = text; game.messageUntil = game.timeMs + ms;
}

export function changeSpot(game, index) {
  if (game.phase !== "aim") return;
  game.spotIndex = ((index % SPOTS.length) + SPOTS.length) % SPOTS.length;
  game.fish = makeAmbientFish(game.rng, spot(game), timeOfDay(game).id);
  setTicker(game, `${spot(game).name} — ${spot(game).tip}`);
}

export function changeBait(game, dir = 1) {
  if (game.phase !== "aim") return;
  for (let i = 0; i < BAITS.length; i++) {
    game.baitIndex = (game.baitIndex + dir + BAITS.length) % BAITS.length;
    if (game.baitStock[bait(game).id] > 0) break;
  }
  setTicker(game, `Bait: ${bait(game).name}. ${bait(game).blurb}`);
}

export function startCharge(game) {
  if (game.phase !== "aim" || game.castsLeft <= 0) return;
  game.charging = true; game.charge = 0;
}

export function releaseCast(game) {
  if (!game.charging) return;
  game.charging = false;
  if (game.phase !== "aim" || game.castsLeft <= 0) return;
  const power = 0.25 + game.charge * 0.75;
  const reach = (330 + game.gear.rod * 70) * power;
  const targetX = clamp(ROD_TIP.x + Math.cos(game.aimAngle) * reach * 1.55, 300, W - 36);
  game.lure = {
    x: ROD_TIP.x, y: ROD_TIP.y, tx: targetX, t: 0, dur: 0.55 + power * 0.5,
    depth: 0.12, jig: 0,
  };
  game.phase = "casting";
  game.castsLeft--; game.castsUsed++;
  const b = bait(game);
  if (game.baitStock[b.id] !== Infinity) game.baitStock[b.id]--;
  sfx.cast();
  setTicker(game, `Cast away with a ${b.name}… let it sink to where your fish live (W/S).`);
}

function splash(game, x, y, n = 16, color = "#dff4ff") {
  for (let i = 0; i < n; i++) {
    game.particles.push({
      x, y, vx: game.rng.range(-70, 70), vy: game.rng.range(-150, -30),
      life: game.rng.range(0.35, 0.8), max: 0.8, color, r: game.rng.range(1.5, 3.6), grav: 420,
    });
  }
  game.ripples.push({ x, y: WATER_Y + 3, r: 6, life: 1 });
}

export function burst(game, x, y, color, n = 22) {
  for (let i = 0; i < n; i++) {
    const a = game.rng.range(0, Math.PI * 2), v = game.rng.range(30, 170);
    game.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40,
      life: game.rng.range(0.4, 1.0), max: 1.0, color, r: game.rng.range(1.6, 4), grav: 190,
    });
  }
}

// Which fish, if any, wants this lure right now? Spot + hour + bait + depth.
export function biteCandidate(game) {
  const t = timeOfDay(game).id, s = spot(game).id, b = bait(game).id;
  const scored = [];
  for (const f of game.fish) {
    if (f.hooked) continue;
    const sp = f.sp;
    let score = 0;
    if (sp.spots.includes(s)) score += 2;
    if (sp.times.includes(t)) score += 2.4;
    if (sp.baits.includes(b)) score += 3;
    else score -= sp.rarity === "common" ? 1 : 3.2;   // picky fish ignore wrong bait
    const mid = (sp.depth[0] + sp.depth[1]) / 2;
    score += Math.max(0, 2.6 - Math.abs(game.lure.depth - mid) * 6);
    score += Math.max(0, 1.6 - Math.abs(f.x - game.lure.x) / 220);
    if (sp.rarity === "rare" || sp.rarity === "legendary") {
      score *= 0.42 + game.gear.lantern * 0.22 + (t === "dusk" ? 0.35 : 0);
    }
    scored.push({ fish: f, score });
  }
  // Weighted pick among the interested: the best-read lure usually wins,
  // but the lake still surprises you.
  const total = scored.reduce((sum, x) => sum + Math.pow(Math.max(0, x.score - 2.5), 2), 0);
  if (!total) return { fish: null, score: 0 };
  let roll = game.rng.next() * total;
  for (const x of scored) {
    roll -= Math.pow(Math.max(0, x.score - 2.5), 2);
    if (roll <= 0) return x;
  }
  return scored[scored.length - 1];
}

function beginBite(game) {
  const { fish, score } = biteCandidate(game);
  // Even a well-read lure is refused sometimes; a wrong depth/bait/hour
  // is refused most of the time. That refusal is the game teaching.
  const commitChance = clamp((score - 3.6) / 5.5, 0.04, 0.88);
  if (!fish || !game.rng.chance(commitChance)) {
    // A shy nibble: bobber dips, nothing commits. Reading depth/bait matters.
    game.nibbleAt = game.timeMs + game.rng.range(1400, 3200);
    sfx.nibble();
    game.ripples.push({ x: game.lure.x, y: WATER_Y + 3, r: 4, life: 0.8 });
    setTicker(game, "A nibble… but nothing commits. Try another depth, bait, spot or hour.");
    return;
  }
  game.phase = "bite";
  game.biteFish = fish;
  game.biteTimer = Math.max(0.55, 1.05 - fish.sp.strength * 0.28);
  fish.x = game.lure.x - 26; fish.depth = game.lure.depth; fish.dir = 1;
  sfx.bite();
  banner(game, "BITE! Strike now — click / Space!", 1100);
}

export function strike(game) {
  if (game.phase === "bite" && game.biteFish) {
    const f = game.biteFish;
    f.hooked = true;
    const kg = game.rng.range(f.sp.kg[0], f.sp.kg[1]);
    game.fight = {
      fish: f, kg, distance: clamp((f.x - DOCK_X) / 7.2, 38, 100),
      tension: 34, stamina: 55 + f.sp.strength * 65, maxStamina: 55 + f.sp.strength * 65,
      runDir: game.rng.chance(0.5) ? -1 : 1, runTimer: game.rng.range(1.2, 2.4),
      slackTime: 0, redTime: 0, clickAt: 0, leaps: 0,
    };
    game.phase = "fight";
    game.shake = 5;
    splash(game, f.x, WATER_Y, 20);
    sfx.hook();
    banner(game, `HOOKED! ${f.sp.name}!`, 2400);
    setTicker(game, "Hold to reel and tire it. Ease off in the red, lean into its run, never let the line go slack.");
  } else if (game.phase === "waiting") {
    // Striking at shadows: the lure jerks and the moment is lost.
    game.lure.depth = clamp(game.lure.depth - 0.12, 0.03, 1);
    game.nibbleAt = game.timeMs + game.rng.range(2200, 4200);
    splash(game, game.lure.x, WATER_Y, 7);
    setTicker(game, "Too soon — that was only a ripple. Wait for the bobber to plunge.");
  }
}

function endCast(game, text) {
  game.lure = null; game.biteFish = null; game.fight = null;
  game.fish = makeAmbientFish(game.rng, spot(game), timeOfDay(game).id);
  if (game.castsLeft <= 0) {
    game.phase = "dayend";
    banner(game, `Day ${game.day} done — basket worth ${game.dayWorth}c!`, 4000);
    setTicker(game, `The lanterns dim. Day ${game.day} basket: ${game.basket.length} fish worth ${game.dayWorth}c. Press Enter for a new dawn (coins and gear carry over).`);
  } else {
    game.phase = "aim";
    if (text) setTicker(game, text);
  }
}

export function reelInEmpty(game) {
  if (game.phase === "waiting" || game.phase === "bite") {
    endCast(game, "Reeled in empty. The cast still counted — make the next one read the water.");
  }
}

function landFish(game) {
  const { fish, kg } = game.fight;
  const sp = fish.sp;
  const value = Math.max(2, Math.round(kg * sp.value * 0.45 * (sp.rarity === "legendary" ? 1.6 : 1)));
  const entry = { species: sp.id, name: sp.name, kg: Math.round(kg * 10) / 10, value, rarity: sp.rarity, time: timeOfDay(game).name, spot: spot(game).name };
  game.basket.unshift(entry);
  game.dayWorth += value;
  game.coins += value;
  game.totalCaught++;
  game.bestKg = Math.max(game.bestKg, entry.kg);
  game.lastCatch = entry;
  game.phase = "caught";
  game.catchCardUntil = game.timeMs + 3400;
  game.lure = null;
  burst(game, DOCK_X + 70, WATER_Y - 70, "#ffd968", 30);
  splash(game, DOCK_X + 60, WATER_Y, 22);
  sfx.caught(sp.rarity === "rare" || sp.rarity === "legendary");
  // Orders pay their bonus the moment the basket satisfies them.
  for (const o of game.orders) {
    if (!o.done && o.species === sp.id) {
      o.got++;
      if (o.got >= o.count) {
        o.done = true; game.coins += o.bonus; game.dayWorth += o.bonus;
        sfx.order();
        setTicker(game, `Order complete for ${o.from}: +${o.bonus}c bonus! Basket day worth ${game.dayWorth}c.`);
      }
    }
  }
  if (!game.ticker.includes("Order complete")) {
    setTicker(game, `${sp.name} (${entry.kg} kg, ${sp.rarity}) in the basket for ${value}c. Catch #${game.totalCaught} — day worth ${game.dayWorth}c.`);
  }
}

export function buyShopItem(game, kind, id) {
  if (kind === "bait") {
    const b = BAITS.find((x) => x.id === id);
    if (!b || b.price === 0 || game.coins < b.price) { sfx.deny(); return false; }
    game.coins -= b.price; game.baitStock[id] += 3;
    sfx.coin();
    setTicker(game, `Bought 3× ${b.name} for ${b.price}c. ${b.blurb}`);
    return true;
  }
  const g = GEAR.find((x) => x.id === id);
  if (!g) return false;
  const lvl = game.gear[id];
  if (lvl >= g.max || game.coins < g.prices[lvl]) { sfx.deny(); return false; }
  game.coins -= g.prices[lvl]; game.gear[id]++;
  sfx.coin();
  setTicker(game, `${g.name} upgraded to level ${game.gear[id]}. ${g.blurb}.`);
  return true;
}

export function nextDay(game) {
  if (game.phase !== "dayend") return;
  game.day++; game.castsUsed = 0; game.castsLeft = CASTS_PER_DAY;
  game.basket = []; game.dayWorth = 0; game.orders = pickOrders(game);
  game.phase = "aim"; game.lastCatch = null;
  game.fish = makeAmbientFish(game.rng, spot(game), "dawn");
  banner(game, `Day ${game.day} — a new dawn on Lantern Reach`, 2600);
  setTicker(game, `Day ${game.day}. Fresh orders on the board, ${CASTS_PER_DAY} casts, gear and ${game.coins}c carried over.`);
}

export function update(game, dt, input) {
  if (game.paused || game.frozen) return;
  game.timeMs += dt * 1000;
  game.shake = Math.max(0, game.shake - dt * 14);

  // Ambient fish always swim; a hooked fish is driven by the fight.
  for (const f of game.fish) {
    if (f.hooked) continue;
    f.phase += dt * 3;
    f.x += f.dir * f.speed * dt;
    if (f.x > W - 46) f.dir = -1;
    if (f.x < 286) f.dir = 1;
    if (game.lure && (game.phase === "waiting" || game.phase === "bite")) {
      const dx = game.lure.x - f.x, dd = game.lure.depth - f.depth;
      if (Math.abs(dx) < 190 && Math.abs(dd) < 0.3) {
        f.x += Math.sign(dx) * dt * 16;
        f.depth += dd * dt * 0.55;
        f.dir = dx >= 0 ? 1 : -1;
      }
    }
  }
  for (const p of game.particles) {
    p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.grav * dt;
  }
  game.particles = game.particles.filter((p) => p.life > 0);
  for (const r of game.ripples) { r.r += dt * 46; r.life -= dt * 0.9; }
  game.ripples = game.ripples.filter((r) => r.life > 0);

  if (game.phase === "aim") {
    if (game.charging) game.charge = clamp(game.charge + dt * 0.85, 0, 1);
    return;
  }

  if (game.phase === "casting" && game.lure) {
    const l = game.lure;
    l.t += dt / l.dur;
    const t = clamp(l.t, 0, 1);
    l.x = lerp(ROD_TIP.x, l.tx, t);
    l.y = lerp(ROD_TIP.y, WATER_Y, t) - Math.sin(t * Math.PI) * 150;
    if (l.t >= 1) {
      l.y = WATER_Y; l.depth = 0.1;
      game.phase = "waiting"; game.waitTime = 0;
      game.nibbleAt = game.timeMs + game.rng.range(1800, 4200);
      splash(game, l.x, WATER_Y, 18);
      sfx.splash();
    }
    return;
  }

  if (game.phase === "waiting" && game.lure) {
    game.waitTime += dt;
    const l = game.lure;
    // W/S (or arrows) work the lure up and down through the layers.
    if (input.down) l.depth = clamp(l.depth + dt * 0.32, 0.03, spot(game).depth);
    if (input.up) l.depth = clamp(l.depth - dt * 0.32, 0.03, 1);
    l.jig = Math.sin(game.timeMs / 240) * 3;
    l.y = depthToY(l.depth) + l.jig;
    if (game.waitTime > 30) {
      endCast(game, "Thirty seconds of silence — the lake has moved on. Reel in sooner (R) or change spot, bait or depth.");
      return;
    }
    if (game.timeMs >= game.nibbleAt) beginBite(game);
    return;
  }

  if (game.phase === "bite") {
    game.biteTimer -= dt;
    if (game.lure) game.lure.y = depthToY(game.lure.depth) + 10;
    if (game.biteTimer <= 0) {
      sfx.escape();
      endCast(game, "It spat the hook! Strike the instant the bobber plunges and the BITE banner shows.");
    }
    return;
  }

  if (game.phase === "fight" && game.fight) {
    const ft = game.fight, f = ft.fish, sp = f.sp;
    ft.runTimer -= dt;
    if (ft.runTimer <= 0) {
      ft.runDir = game.rng.chance(0.5) ? -1 : 1;
      ft.runTimer = game.rng.range(1.1, 2.6);
      if (game.rng.chance(0.3)) { ft.leaps++; splash(game, f.x, WATER_Y, 14); }
    }
    const greenTop = 68 + game.gear.line * 7;      // braided line widens safety
    const leanMatch = input.lean === ft.runDir;
    const leanWrong = input.lean !== 0 && input.lean !== ft.runDir;
    if (input.reel) {
      const pull = (6.8 + game.gear.reel * 2.2) * (ft.stamina <= 0 ? 1.5 : 1);
      ft.distance -= pull * dt * (1.12 - sp.strength * 0.38);
      ft.tension += dt * (33 + sp.strength * 40) * (leanMatch ? 0.45 : leanWrong ? 1.5 : 1);
      ft.stamina -= dt * (7 + game.gear.reel * 1.6);
      if (game.timeMs > ft.clickAt) { sfx.reelClick(); ft.clickAt = game.timeMs + 90; }
    } else {
      ft.tension -= dt * 34;
      ft.distance += dt * (2.2 + sp.strength * 3.4) * (ft.stamina <= 0 ? 0.3 : 1);
      ft.stamina += dt * 2.2;
    }
    // A running fish loads the line; leaning with it unloads the rod.
    ft.tension += dt * sp.strength * 7 * (leanMatch ? -0.6 : 1);
    ft.tension = clamp(ft.tension, 0, 100);
    ft.stamina = clamp(ft.stamina, 0, ft.maxStamina);
    ft.distance = clamp(ft.distance, 0, 100);
    f.x = DOCK_X + 60 + ft.distance * 6.4 + ft.runDir * 14;
    f.depth = clamp(f.depth + Math.sin(game.timeMs / 420) * dt * 0.24, 0.06, 0.96);
    f.dir = ft.runDir;
    f.phase += dt * 9;
    if (game.lure) { game.lure.x = f.x + f.dir * 40 * sp.size; game.lure.y = depthToY(f.depth); game.lure.depth = f.depth; }

    if (ft.tension >= 99) ft.redTime += dt; else ft.redTime = Math.max(0, ft.redTime - dt * 2);
    if (ft.tension < 9) ft.slackTime += dt; else ft.slackTime = 0;
    if (ft.tension > greenTop && game.rng.chance(dt * 3)) sfx.strain();

    if (ft.redTime > 0.85) {
      sfx.snap(); game.shake = 8;
      endCast(game, `The line snapped! A ${sp.name} was too much for that tension. Release in the red, lean with the run.`);
      banner(game, "LINE SNAPPED!", 2200);
      return;
    }
    if (ft.slackTime > 1.6) {
      sfx.escape();
      endCast(game, `Slack line — the ${sp.name} shook free. Keep gentle pressure on at all times.`);
      banner(game, "IT SHOOK FREE…", 2200);
      return;
    }
    if (ft.distance <= 2) landFish(game);
    return;
  }

  if (game.phase === "caught") {
    if (game.timeMs >= game.catchCardUntil) {
      game.fish = makeAmbientFish(game.rng, spot(game), timeOfDay(game).id);
      if (game.castsLeft <= 0) {
        game.phase = "dayend";
        banner(game, `Day ${game.day} done — basket worth ${game.dayWorth}c!`, 4000);
        setTicker(game, `Day ${game.day} basket: ${game.basket.length} fish worth ${game.dayWorth}c. Press Enter for a new dawn.`);
      } else {
        game.phase = "aim";
      }
    }
  }
}

export { speciesById };
