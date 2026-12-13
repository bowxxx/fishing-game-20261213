// Lantern Reach entry point: wires simulation, rendering, input and the
// DOM panels (basket log, orders, Lantern Shop) into one offline page.
import { BAITS, GEAR, speciesById } from "./config.js";
import {
  newGame, update, spot, bait, timeOfDay, startCharge, releaseCast, strike,
  changeSpot, changeBait, reelInEmpty, buyShopItem, nextDay,
} from "./state.js";
import { render } from "./render.js";
import { makeInput } from "./input.js";
import { applyShot } from "./shots.js";
import { setMuted, isMuted } from "./audio.js";

const canvas = document.getElementById("board");
const ctx = canvas.getContext("2d");
const $ = (id) => document.getElementById(id);

const game = newGame(20261213);
const shot = new URLSearchParams(location.search).get("shot");
if (shot) applyShot(game, shot);

const input = makeInput(canvas, game, {
  startCharge: () => startCharge(game),
  releaseCast: () => releaseCast(game),
  strike: () => strike(game),
  changeSpot: (i) => changeSpot(game, i),
  changeBait: (d) => changeBait(game, d),
  reelInEmpty: () => reelInEmpty(game),
  togglePause: () => { game.paused = !game.paused; },
  toggleHelp: () => { game.help = !game.help; },
  toggleSound: () => { setMuted(!isMuted()); syncPanels(true); },
  nextDay: () => nextDay(game),
});

$("btn-spot").addEventListener("click", () => changeSpot(game, game.spotIndex + 1));
$("btn-bait").addEventListener("click", () => changeBait(game, 1));
$("btn-help").addEventListener("click", () => { game.help = !game.help; });
$("btn-pause").addEventListener("click", () => { game.paused = !game.paused; });
$("btn-sound").addEventListener("click", () => { setMuted(!isMuted()); syncPanels(true); });

function stockLabel(id) {
  const n = game.baitStock[id];
  return n === Infinity ? "×∞" : `×${n}`;
}

let lastPanelKey = "";
function syncPanels(force = false) {
  const key = JSON.stringify([
    game.day, game.castsLeft, game.castsUsed, game.coins, game.dayWorth,
    game.basket.length, game.spotIndex, game.baitIndex, game.gear,
    game.baitStock, game.orders.map((o) => [o.got, o.done]), game.ticker,
    game.phase, isMuted(),
  ]);
  if (!force && key === lastPanelKey) return;
  lastPanelKey = key;

  $("hud-day").textContent = String(game.day);
  $("hud-time").textContent = timeOfDay(game).name;
  $("hud-casts").textContent = String(game.castsLeft);
  $("hud-catch").textContent = `${game.basket.length} fish`;
  $("hud-worth").textContent = `${game.dayWorth}c`;
  $("hud-coins").textContent = `${game.coins}c`;
  $("spot-name").textContent = `${game.spotIndex + 1} · ${spot(game).name}`;
  $("spot-tip").textContent = spot(game).tip;
  $("bait-name").textContent = `Bait: ${bait(game).name} ${stockLabel(bait(game).id)}`;
  $("log-total").textContent = `day worth ${game.dayWorth}c`;
  $("shop-coins").textContent = `${game.coins}c`;
  $("ticker-text").textContent = game.ticker;
  $("btn-sound").textContent = isMuted() ? "Sound: off" : "Sound: on";

  const log = $("catch-log");
  log.innerHTML = "";
  if (!game.basket.length) {
    log.innerHTML = '<li class="empty">No fish yet — the basket is listening.</li>';
  }
  for (const c of game.basket.slice(0, 5)) {
    const li = document.createElement("li");
    li.innerHTML = `<span>${c.name} · ${c.kg} kg <small>(${c.time})</small></span><span class="val">+${c.value}c</span>`;
    log.appendChild(li);
  }
  if (game.basket.length > 5) {
    const li = document.createElement("li");
    li.innerHTML = `<span>…and ${game.basket.length - 5} more</span><span class="val">${game.dayWorth}c</span>`;
    log.appendChild(li);
  }

  const orders = $("order-list");
  orders.innerHTML = "";
  for (const o of game.orders) {
    const li = document.createElement("li");
    if (o.done) li.className = "done";
    li.innerHTML = `<span>${o.done ? "✓" : "○"} ${o.count}× ${speciesById(o.species).name} <small>for ${o.from}</small> (${o.got}/${o.count})</span><span class="val">+${o.bonus}c</span>`;
    orders.appendChild(li);
  }

  const shop = $("shop-list");
  shop.innerHTML = "";
  for (const g of GEAR) {
    const lvl = game.gear[g.id];
    const row = document.createElement("div");
    row.className = "shop-item";
    const price = lvl >= g.max ? null : g.prices[lvl];
    row.innerHTML = `<div class="what"><b>${g.name}</b> Lv${lvl}/${g.max}<small>${g.blurb}</small></div>`;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = price === null ? "MAX" : `${price}c`;
    btn.disabled = price === null || game.coins < price;
    btn.addEventListener("click", () => { buyShopItem(game, "gear", g.id); syncPanels(true); });
    row.appendChild(btn);
    shop.appendChild(row);
  }
  for (const b of BAITS) {
    if (b.price === 0) continue;
    const row = document.createElement("div");
    row.className = "shop-item";
    row.innerHTML = `<div class="what"><b>${b.name} ×3</b> <small>stock ${stockLabel(b.id)}</small><small>${b.blurb}</small></div>`;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = `${b.price}c`;
    btn.disabled = game.coins < b.price;
    btn.addEventListener("click", () => { buyShopItem(game, "bait", b.id); syncPanels(true); });
    row.appendChild(btn);
    shop.appendChild(row);
  }
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(game, dt, input);
  render(ctx, game);
  const bannerEl = $("banner");
  if (game.message && game.timeMs < game.messageUntil) {
    bannerEl.textContent = game.message;
    bannerEl.hidden = false;
  } else {
    bannerEl.hidden = true;
  }
  syncPanels();
  requestAnimationFrame(frame);
}
syncPanels(true);
render(ctx, game);
requestAnimationFrame(frame);
