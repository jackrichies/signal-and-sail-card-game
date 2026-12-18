// THE TIDE GAUGE — the one visible state variable that drives the twist.
// Levels 1-9, ping-ponging one step after every trick.
// Tide 1-4 = EBB (ebb values count), 5 = SLACK, 6-9 = FLOOD (flood values count).
// A 9 is king at ebb and trash at flood; a 1 is the exact reverse.

export const TIDE_MIN = 1;
export const TIDE_MAX = 9;
export const SLACK_LEVEL = 5;
export const FOLLOW_SUIT_BONUS = 2;
export const STORM_BELL_VALUE = 6;

export function tidePhase(level) {
  if (level < SLACK_LEVEL) return "EBB";
  if (level > SLACK_LEVEL) return "FLOOD";
  return "SLACK";
}

export function createTideGauge(startLevel = 3, startDirection = 1) {
  return { level: startLevel, direction: startDirection };
}

export function advanceTideGauge(gauge) {
  let { level, direction } = gauge;
  level += direction;
  if (level >= TIDE_MAX) { level = TIDE_MAX; direction = -1; }
  if (level <= TIDE_MIN) { level = TIDE_MIN; direction = 1; }
  return { level, direction };
}

// The next three tide levels, shown as the forecast strip so the player
// can time extreme cards (1s and 9s) before the tide turns.
export function tideForecast(gauge, steps = 3) {
  const levels = [];
  let cursor = { level: gauge.level, direction: gauge.direction };
  for (let i = 0; i < steps; i += 1) {
    cursor = advanceTideGauge(cursor);
    levels.push(cursor.level);
  }
  return levels;
}

// A card's fighting value at the current tide. At SLACK every ordinary
// card counts 5, so the follow-suit bonus and the Storm Bell decide.
export function effectiveValue(card, tideLevel) {
  if (card.wild) return STORM_BELL_VALUE;
  const phase = tidePhase(tideLevel);
  if (phase === "EBB") return card.ebbValue;
  if (phase === "FLOOD") return card.floodValue;
  return 5;
}

// Resolve one trick. The follower scores +2 for answering in the led suit
// (the Storm Bell never earns it). Ties go to the leader: the harbour holds.
export function resolveTrick(leadCard, followCard, tideLevel) {
  const leadValue = effectiveValue(leadCard, tideLevel);
  let followValue = effectiveValue(followCard, tideLevel);
  const followedSuit = !followCard.wild && !leadCard.wild && followCard.suit === leadCard.suit;
  if (followedSuit) followValue += FOLLOW_SUIT_BONUS;
  return {
    leadValue,
    followValue,
    followedSuit,
    winner: followValue > leadValue ? "follower" : "leader",
    cargoBanked: leadCard.cargo + followCard.cargo,
  };
}
