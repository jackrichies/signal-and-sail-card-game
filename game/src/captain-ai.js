// CAPTAIN'S INTENT + the deterministic captain AI.
// The captain is greedy and fully deterministic: following, it plays the
// cheapest card that still wins the trick; when it cannot win, it dumps
// its lowest-cargo card; leading, it plays a median-value card.
// CAPTAIN'S INTENT telegraphs the suit and strength band it will answer
// with, recomputed every turn from the same logic that picks the card,
// so the telegraph is always honest.

import { effectiveValue, resolveTrick } from "./tide-gauge.js";

function byValueThenCargo(tideLevel) {
  return (a, b) =>
    effectiveValue(a, tideLevel) - effectiveValue(b, tideLevel) || a.cargo - b.cargo;
}

export function captainFollowCard(hand, leadCard, tideLevel) {
  const winners = hand
    .filter((card) => resolveTrick(leadCard, card, tideLevel).winner === "follower")
    .sort(byValueThenCargo(tideLevel));
  if (winners.length > 0) return winners[0]; // cheapest winning answer
  const dump = [...hand].sort((a, b) => a.cargo - b.cargo || byValueThenCargo(tideLevel)(a, b));
  return dump[0]; // cannot win: shed the least cargo
}

export function captainLeadCard(hand, tideLevel) {
  const sorted = [...hand].sort(byValueThenCargo(tideLevel));
  return sorted[Math.floor(sorted.length / 2)]; // a median card
}

export function strengthBand(value) {
  if (value <= 3) return "LOW 1-3";
  if (value <= 6) return "MID 4-6";
  return "HIGH 7-9";
}

// What the HUD shows before the captain moves: the suit it favours and
// the strength band of the card it is about to answer or lead with.
export function captainsIntent(hand, leadCard, tideLevel) {
  if (hand.length === 0) return { suitName: "—", band: "—", note: "hand empty" };
  const planned = leadCard
    ? captainFollowCard(hand, leadCard, tideLevel)
    : captainLeadCard(hand, tideLevel);
  const value = effectiveValue(planned, tideLevel);
  return {
    suitName: planned.suitName,
    icon: planned.icon,
    band: strengthBand(value),
    note: leadCard ? "answers your lead" : "leads next trick",
  };
}
