// Keyboard + mouse for Lantern Reach. One hold button does cast, strike
// and reel depending on phase — the reading is in when, not which key.
import { ROD_TIP } from "./state.js";
import { clamp } from "./random.js";

export function makeInput(canvas, game, actions) {
  const input = { reel: false, lean: 0, up: false, down: false, mouseX: 640, mouseY: 180 };
  const keys = new Set();
  let mouseHeld = false;

  function sync() {
    input.lean = (keys.has("a") || keys.has("arrowleft") ? -1 : 0)
      + (keys.has("d") || keys.has("arrowright") ? 1 : 0);
    input.up = keys.has("w") || keys.has("arrowup");
    input.down = keys.has("s") || keys.has("arrowdown");
    input.reel = mouseHeld || keys.has(" ");
    game.lean = input.lean;
    game.reeling = input.reel;
  }

  function press() {
    if (game.phase === "aim") actions.startCharge();
    else if (game.phase === "bite" || game.phase === "waiting") actions.strike();
  }
  function release() {
    if (game.phase === "aim") actions.releaseCast();
  }

  canvas.addEventListener("mousemove", (e) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = (e.clientX - rect.left) * (canvas.width / rect.width);
    input.mouseY = (e.clientY - rect.top) * (canvas.height / rect.height);
    if (game.phase === "aim") {
      const dx = Math.max(60, input.mouseX - ROD_TIP.x);
      const dy = input.mouseY - ROD_TIP.y;
      game.aimAngle = clamp(Math.atan2(dy, dx), -1.15, -0.08);
    }
  });
  canvas.addEventListener("mousedown", (e) => { e.preventDefault(); mouseHeld = true; sync(); press(); });
  window.addEventListener("mouseup", () => { if (mouseHeld) { mouseHeld = false; sync(); release(); } });
  canvas.addEventListener("wheel", (e) => {
    e.preventDefault();
    if (game.lure && game.phase === "waiting") {
      game.lure.depth = clamp(game.lure.depth + Math.sign(e.deltaY) * 0.07, 0.03, 1);
    }
  }, { passive: false });

  window.addEventListener("keydown", (e) => {
    const k = e.key.toLowerCase();
    if ([" ", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(k)) e.preventDefault();
    if (e.repeat) return;
    keys.add(k); sync();
    if (k === " ") press();
    else if (k === "1" || k === "2" || k === "3") actions.changeSpot(Number(k) - 1);
    else if (k === "q") actions.changeBait(1);
    else if (k === "e") actions.changeBait(-1);
    else if (k === "r") actions.reelInEmpty();
    else if (k === "p") actions.togglePause();
    else if (k === "m") actions.toggleSound();
    else if (k === "h") actions.toggleHelp();
    else if (k === "enter") actions.nextDay();
  });
  window.addEventListener("keyup", (e) => {
    const k = e.key.toLowerCase();
    keys.delete(k); sync();
    if (k === " ") release();
  });

  return input;
}
