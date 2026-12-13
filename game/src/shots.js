// Deterministic screenshot staging: ?shot=cover|fight|caught|shop puts the
// real game into rich mid-day states so the maker's screenshots show water,
// line, a fish on the end of it, counted catches, the basket log, orders
// and the Lantern Shop exactly as a player sees them.
import { speciesById } from "./config.js";
import { burst, depthToY } from "./state.js";

function bankCatch(game, species, kg, value, time, spotName) {
  game.basket.unshift({ species, name: speciesById(species).name, kg, value, rarity: speciesById(species).rarity, time, spot: spotName });
  game.dayWorth += value;
  game.totalCaught++;
}

function richDay(game) {
  game.day = 2;
  game.coins = 186;
  game.gear = { rod: 1, line: 1, reel: 1, lantern: 1 };
  game.baitStock = { worm: Infinity, grub: 6, berry: 5, spoon: 4 };
  bankCatch(game, "perch", 0.7, 4, "Dawn", "Reed Shallows");
  bankCatch(game, "carp", 3.1, 25, "Dawn", "Reed Shallows");
  bankCatch(game, "dace", 0.4, 3, "Morning", "Reed Shallows");
  bankCatch(game, "bass", 2.2, 24, "Morning", "Mistfall Pool");
  bankCatch(game, "trout", 1.8, 28, "Noon", "Mistfall Pool");
  bankCatch(game, "carp", 2.6, 21, "Golden Hour", "Reed Shallows");
  game.orders = [
    { species: "carp", count: 2, bonus: 45, from: "Mira the baker", got: 2, done: true },
    { species: "catfish", count: 1, bonus: 90, from: "Lantern keeper Jo", got: 0, done: false },
    { species: "trout", count: 2, bonus: 70, from: "the Mistfall inn", got: 1, done: false },
  ];
  game.dayWorth += 45; // Mira's completed order bonus
}

function hookFish(game, speciesId, x, depth, tension, distance, staminaFrac) {
  const sp = speciesById(speciesId);
  const fish = { sp, x, depth, dir: 1, speed: 0, phase: 2.1, kg: 5.4, interest: 0, hooked: true };
  game.fish = game.fish.filter((f) => f.sp.id !== speciesId);
  game.fish.push(fish);
  game.fight = {
    fish, kg: 5.4, distance, tension,
    stamina: (55 + sp.strength * 65) * staminaFrac, maxStamina: 55 + sp.strength * 65,
    runDir: 1, runTimer: 2, slackTime: 0, redTime: 0, clickAt: 0, leaps: 1,
  };
  game.lure = { x: x + 40 * sp.size, y: depthToY(depth), tx: x, t: 1, dur: 1, depth, jig: 0 };
  game.phase = "fight";
  game.lean = 1;
}

export function applyShot(game, shot) {
  if (!["cover", "fight", "caught", "shop"].includes(shot)) return false;
  richDay(game);
  game.timeMs = 42000;

  if (shot === "cover") {
    // Golden hour at Lantern Deep: a Lantern Catfish on the line, tension
    // in the green, six fish already counted in the basket log.
    game.spotIndex = 1; game.baitIndex = 1;
    game.castsUsed = 10; game.castsLeft = 5;
    hookFish(game, "catfish", 618, 0.52, 57, 58, 0.45);
    burst(game, 618, 222, "#dff4ff", 18);
    game.message = "HOOKED! Lantern Catfish!";
    game.messageUntil = game.timeMs + 999999;
    game.ticker = "Hold to reel and tire it. Ease off in the red, lean into its run, never let the line go slack.";
  } else if (shot === "fight") {
    // Dusk, deep water: a Moon Koi runs right, tension kissing the orange.
    game.spotIndex = 1; game.baitIndex = 2;
    game.castsUsed = 13; game.castsLeft = 2;
    hookFish(game, "koi", 688, 0.68, 74, 74, 0.62);
    burst(game, 688, 222, "#ffd968", 14);
    game.message = "Moon Koi running right — ease off!";
    game.messageUntil = game.timeMs + 999999;
    game.ticker = "A rare Moon Koi at dusk on Berry Paste. Red snaps the line — feather the reel.";
  } else if (shot === "caught") {
    // The catch card: a Reed Pike just landed, log and day worth updated.
    game.spotIndex = 0; game.baitIndex = 3;
    game.castsUsed = 10; game.castsLeft = 5;
    bankCatch(game, "pike", 4.3, 58, "Golden Hour", "Reed Shallows");
    game.coins += 58;
    game.lastCatch = game.basket[0];
    game.phase = "caught";
    game.catchCardUntil = game.timeMs + 999999;
    burst(game, 220, 150, "#ffd968", 26);
    game.message = "";
    game.messageUntil = game.timeMs + 999999;
    game.ticker = "Reed Pike (4.3 kg, uncommon) in the basket for 58c. Catch #7 — the day is paying.";
  } else if (shot === "shop") {
    // Dusk at the falls, lure soaking deep, shop + log + orders all live.
    game.spotIndex = 2; game.baitIndex = 3;
    game.castsUsed = 12; game.castsLeft = 3;
    game.phase = "waiting";
    game.lure = { x: 700, y: depthToY(0.55), tx: 700, t: 1, dur: 1, depth: 0.55, jig: 0 };
    game.message = "Mistfall Pool at dusk";
    game.messageUntil = game.timeMs + 999999;
    game.ticker = "Basket day worth counts every fish and order bonus. Gear carries to tomorrow; bait is spent per cast.";
  }
  game.frozen = true;
  return true;
}
