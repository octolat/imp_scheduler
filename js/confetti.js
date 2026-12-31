// A short burst of confetti, for when an activity is planned.
import { MEMBER_COLORS } from "./config.js";
import { element } from "./dom.js";

const PIECES = 70;
const LASTS_MS = 1600;
const between = (low, high) => low + Math.random() * (high - low);

export function celebrate() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const layer = element("div", "confetti");
  layer.setAttribute("aria-hidden", "true");
  document.body.append(layer);

  for (let index = 0; index < PIECES; index++) {
    const piece = element("span");
    piece.style.background = MEMBER_COLORS[index % MEMBER_COLORS.length].value;
    layer.append(piece);
    const x = between(-0.45, 0.45) * window.innerWidth;
    const up = -between(0.15, 0.5) * window.innerHeight;
    const spin = between(-720, 720);
    piece.animate([
      { transform: "translate(0, 0) scale(0.4)", opacity: 1, easing: "cubic-bezier(0.15, 0.8, 0.4, 1)" },
      { transform: `translate(${x * 0.8}px, ${up}px) rotate(${spin / 2}deg)`, opacity: 1, offset: 0.35, easing: "ease-in" },
      { transform: `translate(${x}px, ${window.innerHeight * 0.5}px) rotate(${spin}deg)`, opacity: 0 },
    ], { duration: between(0.75, 1) * LASTS_MS, fill: "forwards" });
  }
  setTimeout(() => layer.remove(), LASTS_MS);
}
