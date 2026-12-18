// CARGO LEDGER + HARBOUR CONTRACTS — the two scoring systems.
// First side to 61 cargo wins the match at once. Otherwise the higher
// cargo after harbour 3 wins, and a tie is a loss: the captain holds
// the harbour. A contract pays +8 cargo the first time a side wins
// 3 tricks in one suit, once per suit per side per match.

import { SUITS, CARGO_TARGET, HARBOURS } from "./deck.js";

export const CONTRACT_TRICKS_NEEDED = 3;
export const CONTRACT_PAYOUT = 8;

export function createCargoLedger() {
  return {
    playerCargo: 0,
    captainCargo: 0,
    playerTricks: 0,
    captainTricks: 0,
    harbourBreakdown: [],
  };
}

export function createHarbourContracts() {
  const tracks = {};
  for (const suit of SUITS) {
    tracks[suit.id] = { player: 0, captain: 0, playerPaid: false, captainPaid: false };
  }
  return tracks;
}

// Bank a won trick. Returns any contract payout earned by the winning
// card's suit so the table can announce it with floating numbers.
export function bankTrick(ledger, contracts, winnerSide, winningCard, cargoBanked) {
  let contractPayout = 0;
  let contractSuit = null;
  if (winnerSide === "player") {
    ledger.playerCargo += cargoBanked;
    ledger.playerTricks += 1;
  } else {
    ledger.captainCargo += cargoBanked;
    ledger.captainTricks += 1;
  }
  if (!winningCard.wild) {
    const track = contracts[winningCard.suit];
    track[winnerSide] += 1;
    const paidFlag = winnerSide === "player" ? "playerPaid" : "captainPaid";
    if (track[winnerSide] >= CONTRACT_TRICKS_NEEDED && !track[paidFlag]) {
      track[paidFlag] = true;
      contractPayout = CONTRACT_PAYOUT;
      contractSuit = winningCard.suitName;
      if (winnerSide === "player") ledger.playerCargo += CONTRACT_PAYOUT;
      else ledger.captainCargo += CONTRACT_PAYOUT;
    }
  }
  return { contractPayout, contractSuit };
}

export function contractsClaimed(contracts, side) {
  const paidFlag = side === "player" ? "playerPaid" : "captainPaid";
  return SUITS.filter((suit) => contracts[suit.id][paidFlag]).map((suit) => suit.name);
}

// "player" | "captain" | null (match still running).
export function matchWinner(ledger, harboursFinished) {
  if (ledger.playerCargo >= CARGO_TARGET) return "player";
  if (ledger.captainCargo >= CARGO_TARGET) return "captain";
  if (harboursFinished >= HARBOURS) {
    return ledger.playerCargo > ledger.captainCargo ? "player" : "captain";
  }
  return null;
}
