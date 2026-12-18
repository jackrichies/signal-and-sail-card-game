// SIGNAL & SAIL — the 37-card harbour deck.
// 4 suits x ranks 1-9 = 36 cards, plus 1 Storm Bell wild = 37.
// Every card carries two printed values: EBB = rank, FLOOD = 10 - rank,
// and a small cargo (crate) number the trick winner banks.

export const SUITS = [
  { id: "anchor", name: "ANCHOR", icon: "⚓", colour: "#0f5e63" },
  { id: "sail", name: "SAIL", icon: "⛵", colour: "#d64533" },
  { id: "lantern", name: "LANTERN", icon: "🏮", colour: "#c98a12" },
  { id: "shell", name: "SHELL", icon: "🐚", colour: "#7a4a9e" },
];

export const DECK_SIZE = 37;
export const HAND_SIZE = 9;
export const CLOSED_BERTHS = DECK_SIZE - HAND_SIZE * 2; // 19 undealt
export const CARGO_TARGET = 61;
export const HARBOURS = 3;
export const TRICKS_PER_HARBOUR = 9;

export function buildHarbourDeck() {
  const cards = [];
  SUITS.forEach((suit, suitIndex) => {
    for (let rank = 1; rank <= 9; rank += 1) {
      cards.push({
        id: suit.id + "-" + rank,
        suit: suit.id,
        suitName: suit.name,
        icon: suit.icon,
        colour: suit.colour,
        rank,
        ebbValue: rank,
        floodValue: 10 - rank,
        cargo: ((rank * 2 + suitIndex) % 5) + 1,
        wild: false,
      });
    }
  });
  cards.push({
    id: "storm-bell",
    suit: "storm",
    suitName: "STORM BELL",
    icon: "🔔",
    colour: "#243b53",
    rank: 0,
    ebbValue: 6,
    floodValue: 6,
    cargo: 5,
    wild: true,
  });
  return cards;
}

// Deterministic seeded RNG (mulberry32). No wall clock, no network:
// the same seed and the same inputs always replay the same match.
export function seededRandom(seed) {
  let state = (seed >>> 0) || 1;
  return function nextRandom() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffledDeck(seed) {
  const deck = buildHarbourDeck();
  const random = seededRandom(seed);
  for (let i = deck.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    const held = deck[i];
    deck[i] = deck[j];
    deck[j] = held;
  }
  return deck;
}

export function dealHarbour(seed, harbourNumber) {
  const deck = shuffledDeck(seed * 1000 + harbourNumber * 77 + 13);
  return {
    playerHand: deck.slice(0, HAND_SIZE),
    captainHand: deck.slice(HAND_SIZE, HAND_SIZE * 2),
    closedBerths: deck.slice(HAND_SIZE * 2),
  };
}
