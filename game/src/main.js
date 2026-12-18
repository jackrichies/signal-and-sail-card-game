// SIGNAL & SAIL — table, screens and match flow.
// 37 harbour cards, 9 tide levels, 3 harbours, first to 61 cargo.
// Systems on the table: TIDE GAUGE (the one twist variable), CARGO
// LEDGER, HARBOUR CONTRACTS and CAPTAIN'S INTENT. Fully offline,
// deterministic from the seed: same seed + same picks = same match.

import { SUITS, CARGO_TARGET, HARBOURS, TRICKS_PER_HARBOUR, CLOSED_BERTHS, dealHarbour } from "./deck.js";
import { createTideGauge, advanceTideGauge, tidePhase, tideForecast, effectiveValue, resolveTrick } from "./tide-gauge.js";
import { createCargoLedger, createHarbourContracts, bankTrick, contractsClaimed, matchWinner } from "./cargo-ledger.js";
import { captainFollowCard, captainLeadCard, captainsIntent } from "./captain-ai.js";

const params = new URLSearchParams(location.search);
const seed = Number(params.get("seed") || 37);
const shot = params.get("shot") || "";

const el = (id) => document.getElementById(id);
let muted = false;
let audio = null;

function blip(freq) {
  if (muted) return;
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.06, audio.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.14);
    osc.connect(gain).connect(audio.destination);
    osc.start();
    osc.stop(audio.currentTime + 0.15);
  } catch (err) { /* sound is optional garnish */ }
}

const game = {
  harbour: 1,
  trick: 1,
  gauge: createTideGauge(3, 1),
  ledger: createCargoLedger(),
  contracts: createHarbourContracts(),
  playerHand: [],
  captainHand: [],
  leader: "player",
  leadCard: null,
  followCard: null,
  lastResult: null,
  message: "",
  log: [],
  busy: false,
  over: false,
  harbourStart: { player: 0, captain: 0 },
};

function startHarbour(harbourNumber) {
  const dealt = dealHarbour(seed, harbourNumber);
  game.harbour = harbourNumber;
  game.trick = 1;
  game.playerHand = dealt.playerHand;
  game.captainHand = dealt.captainHand;
  game.leader = harbourNumber % 2 === 1 ? "player" : "captain";
  game.leadCard = null;
  game.followCard = null;
  game.lastResult = null;
  game.harbourStart = { player: game.ledger.playerCargo, captain: game.ledger.captainCargo };
  game.message = "Harbour " + harbourNumber + " of " + HARBOURS + " — " +
    (game.leader === "player" ? "you lead. Pick a card!" : "the captain leads…");
  if (game.leader === "captain") captainLeads();
}

function startMatch() {
  game.ledger = createCargoLedger();
  game.contracts = createHarbourContracts();
  game.gauge = createTideGauge(3, 1);
  game.log = [];
  game.over = false;
  game.busy = false;
  el("title-screen").classList.remove("show");
  el("end-screen").classList.remove("show");
  startHarbour(1);
  render();
}

function captainLeads() {
  const card = captainLeadCard(game.captainHand, game.gauge.level);
  game.captainHand = game.captainHand.filter((c) => c.id !== card.id);
  game.leadCard = card;
  game.followCard = null;
  game.message = "Captain leads " + card.suitName + " " + (card.wild ? "🔔" : card.rank) +
    " — answer it! Follow suit for +2.";
}

function playerPlays(index) {
  if (game.busy || game.over) return;
  const card = game.playerHand[index];
  if (!card) return;
  game.playerHand = game.playerHand.filter((c) => c.id !== card.id);
  blip(520);
  if (game.leader === "player") {
    game.leadCard = card;
    game.followCard = null;
    game.busy = true;
    game.message = "You lead " + card.suitName + " " + (card.wild ? "🔔" : card.rank) + "…";
    render();
    setTimeout(() => {
      const answer = captainFollowCard(game.captainHand, card, game.gauge.level);
      game.captainHand = game.captainHand.filter((c) => c.id !== answer.id);
      game.followCard = answer;
      finishTrick();
    }, shot ? 0 : 700);
  } else {
    game.followCard = card;
    finishTrick();
  }
}

function finishTrick() {
  const result = resolveTrick(game.leadCard, game.followCard, game.gauge.level);
  const winnerSide = result.winner === "leader" ? game.leader
    : (game.leader === "player" ? "captain" : "player");
  const winningCard = result.winner === "leader" ? game.leadCard : game.followCard;
  const banked = bankTrick(game.ledger, game.contracts, winnerSide, winningCard, result.cargoBanked);
  game.lastResult = { ...result, winnerSide };
  const who = winnerSide === "player" ? "YOU" : "CAPTAIN";
  game.message = who + " take the trick " + result.leadValue + "–" + result.followValue +
    " · <span class=\"float-cargo\">+" + result.cargoBanked + " CARGO 📦</span>" +
    (banked.contractPayout ? " · CONTRACT " + banked.contractSuit + " +" + banked.contractPayout + "!" : "");
  game.log.unshift("H" + game.harbour + "·T" + game.trick + " tide " + game.gauge.level + " " +
    tidePhase(game.gauge.level) + " · " + result.leadValue + "–" + result.followValue + " · " +
    who + " +" + result.cargoBanked);
  game.log = game.log.slice(0, 5);
  blip(winnerSide === "player" ? 880 : 240);
  render();
  game.busy = true;
  setTimeout(() => nextTrick(winnerSide), shot ? 0 : 1250);
}

function nextTrick(winnerSide) {
  game.busy = false;
  game.gauge = advanceTideGauge(game.gauge); // the gauge moves 1 step per trick
  game.leader = winnerSide;
  game.leadCard = null;
  game.followCard = null;
  game.lastResult = null;
  const early = matchWinner(game.ledger, game.harbour - 1);
  if (early) return endMatch(early);
  if (game.trick >= TRICKS_PER_HARBOUR) {
    game.ledger.harbourBreakdown.push({
      harbour: game.harbour,
      player: game.ledger.playerCargo - game.harbourStart.player,
      captain: game.ledger.captainCargo - game.harbourStart.captain,
    });
    const done = matchWinner(game.ledger, game.harbour);
    if (done) return endMatch(done);
    startHarbour(game.harbour + 1);
  } else {
    game.trick += 1;
    game.message = (winnerSide === "player" ? "You lead" : "Captain leads") +
      " · tide now " + game.gauge.level + " " + tidePhase(game.gauge.level) + ".";
    if (winnerSide === "captain") captainLeads();
  }
  render();
}

function endMatch(winnerSide) {
  game.over = true;
  while (game.ledger.harbourBreakdown.length < game.harbour) {
    game.ledger.harbourBreakdown.push({
      harbour: game.ledger.harbourBreakdown.length + 1,
      player: game.ledger.playerCargo - game.harbourStart.player,
      captain: game.ledger.captainCargo - game.harbourStart.captain,
    });
  }
  const won = winnerSide === "player";
  el("end-kicker").textContent = won ? "FIRST TO " + CARGO_TARGET + " — THE HARBOUR IS YOURS" : "THE CAPTAIN HOLDS THE HARBOUR";
  el("end-title").textContent = won ? "🏆 YOU WIN!" : "🌧 YOU LOSE";
  el("end-title").style.color = won ? "#0f5e63" : "#d64533";
  el("end-score").textContent = "YOU " + game.ledger.playerCargo + " — " + game.ledger.captainCargo + " CAPTAIN";
  el("end-table").innerHTML = "<table><tr><th>HARBOUR</th><th>YOU</th><th>CAPTAIN</th></tr>" +
    game.ledger.harbourBreakdown.map((row) =>
      "<tr><td>" + row.harbour + " of " + HARBOURS + "</td><td>+" + row.player + "</td><td>+" + row.captain + "</td></tr>").join("") +
    "</table>";
  const yours = contractsClaimed(game.contracts, "player");
  const theirs = contractsClaimed(game.contracts, "captain");
  el("end-stats").innerHTML =
    "Tricks won: YOU " + game.ledger.playerTricks + " — " + game.ledger.captainTricks + " CAPTAIN<br>" +
    "Contracts claimed (+8 each): YOU " + yours.length + (yours.length ? " (" + yours.join(", ") + ")" : "") +
    " · CAPTAIN " + theirs.length + (theirs.length ? " (" + theirs.join(", ") + ")" : "");
  el("end-screen").classList.add("show");
  el("status").textContent = el("end-title").textContent + " " + el("end-score").textContent;
  render();
}

// ---------- rendering ----------
function cardHtml(card, tideLevel, extraClass, keyNumber) {
  const phase = tidePhase(tideLevel);
  const ebbActive = phase === "EBB" || card.wild;
  const floodActive = phase === "FLOOD" || card.wild;
  return "<span class=\"suit-line\" style=\"color:" + card.colour + "\">" + card.suitName + "</span>" +
    "<span class=\"icon\">" + card.icon + "</span>" +
    "<span class=\"values\">" +
      "<span class=\"val" + (ebbActive && phase !== "SLACK" ? " active" : "") + "\"><span class=\"v-num\">" + card.ebbValue + "</span><br><span class=\"v-lab\">EBB</span></span>" +
      "<span class=\"val" + (floodActive && phase !== "SLACK" ? " active" : "") + "\"><span class=\"v-num\">" + card.floodValue + "</span><br><span class=\"v-lab\">FLOOD</span></span>" +
    "</span>" +
    "<span class=\"cargo\" title=\"cargo\">" + card.cargo + "</span>" +
    (keyNumber ? "<span class=\"key\">" + keyNumber + "</span>" : "");
}

function render() {
  const level = game.gauge.level;
  const phase = tidePhase(level);
  el("fill-player").style.width = Math.min(100, game.ledger.playerCargo / CARGO_TARGET * 100) + "%";
  el("fill-captain").style.width = Math.min(100, game.ledger.captainCargo / CARGO_TARGET * 100) + "%";
  el("num-player").textContent = game.ledger.playerCargo + "/" + CARGO_TARGET;
  el("num-captain").textContent = game.ledger.captainCargo + "/" + CARGO_TARGET;
  el("clock-harbour").textContent = "HARBOUR " + game.harbour + "/" + HARBOURS;
  el("clock-trick").textContent = "TRICK " + game.trick + "/" + TRICKS_PER_HARBOUR + " · " + CLOSED_BERTHS + " CLOSED BERTHS";

  el("tide-level").textContent = level;
  el("tide-phase").textContent = phase;
  el("tide-arrow").textContent = game.gauge.direction > 0 ? "▲ RISING TO FLOOD" : "▼ FALLING TO EBB";
  el("tide-scale").innerHTML = Array.from({ length: 9 }, (_, i) =>
    "<span class=\"" + (i + 1 === level ? "on" : "") + "\">" + (i + 1) + "</span>").join("");
  el("tide-forecast").innerHTML = "NEXT " + tideForecast(game.gauge).map((n) => "<b>" + n + "</b>").join("→");

  el("captain-hand").innerHTML = game.captainHand.map((card) =>
    "<div class=\"card mini\">" + cardHtml(card, level) + "</div>").join("");
  el("captain-count").textContent = game.captainHand.length + " CARDS";
  const canPlay = !game.busy && !game.over;
  el("player-hand").innerHTML = game.playerHand.map((card, i) =>
    "<button type=\"button\" class=\"card\" data-index=\"" + i + "\" " + (canPlay ? "" : "disabled") +
    " aria-label=\"Play " + card.suitName + " rank " + card.rank + ", ebb " + card.ebbValue +
    ", flood " + card.floodValue + ", cargo " + card.cargo + "\">" + cardHtml(card, level, "", i + 1) + "</button>").join("");
  el("player-count").textContent = game.playerHand.length + " CARDS";
  document.querySelectorAll("#player-hand .card").forEach((node) => {
    node.addEventListener("click", () => playerPlays(Number(node.dataset.index)));
  });

  const leadWho = game.leader === "player" ? "YOU LEAD" : "CAPTAIN LEADS";
  const followWho = game.leader === "player" ? "CAPTAIN ANSWERS" : "YOU ANSWER";
  el("lead-who").textContent = leadWho;
  el("follow-who").textContent = followWho;
  const leadClass = game.lastResult ? (game.lastResult.winner === "leader" ? "winner" : "loser") : "";
  const followClass = game.lastResult ? (game.lastResult.winner === "follower" ? "winner" : "loser") : "";
  el("lead-slot").innerHTML = game.leadCard
    ? "<div class=\"card played " + leadClass + "\">" + cardHtml(game.leadCard, level) + "</div>"
    : "<div class=\"empty-slot\">LEAD<br>CARD</div>";
  el("follow-slot").innerHTML = game.followCard
    ? "<div class=\"card played " + followClass + "\">" + cardHtml(game.followCard, level) + "</div>"
    : "<div class=\"empty-slot\">ANSWER<br>CARD</div>";
  el("message").innerHTML = game.message;
  el("status").textContent = game.message.replace(/<[^>]+>/g, "");

  el("contracts").innerHTML = SUITS.map((suit) => {
    const track = game.contracts[suit.id];
    const pips = [1, 2, 3].map((n) => {
      const cls = track.player >= n && track.captain < n ? "you"
        : track.captain >= n && track.player < n ? "cap"
        : track.player >= n && track.captain >= n ? "you" : "";
      const mark = cls === "you" ? "✓" : cls === "cap" ? "✕" : n;
      return "<span class=\"pip " + cls + "\">" + mark + "</span>";
    }).join("");
    const note = track.playerPaid ? "YOU CLAIMED +8 ✓"
      : track.captainPaid ? "CAPTAIN CLAIMED +8"
      : "YOU " + track.player + "/3 · CAP " + track.captain + "/3";
    return "<div class=\"contract\"><div class=\"c-head\"><span style=\"color:" + suit.colour + "\">" +
      suit.icon + " " + suit.name + "</span><span>+8</span></div><div class=\"pips\">" + pips +
      "</div><div class=\"c-note\">" + note + "</div></div>";
  }).join("");

  const intentLead = game.leader === "player" ? game.leadCard : null;
  const intent = captainsIntent(game.captainHand, intentLead, level);
  el("intent-suit").textContent = intent.icon ? intent.icon + " " + intent.suitName : "—";
  el("intent-band").textContent = intent.band;
  el("intent-note").textContent = "Captain " + intent.note + " · tide " + level + " " + phase +
    " · cheapest winning answer, or dumps low cargo.";

  el("trick-log").innerHTML = game.log.length
    ? game.log.map((line) => "<div class=\"log-line\">" + line + "</div>").join("")
    : "<div class=\"log-line\">No tricks yet. First to 61 cargo takes the harbour.</div>";
  el("match-numbers").textContent = "Tricks won YOU " + game.ledger.playerTricks + "–" +
    game.ledger.captainTricks + " CAPTAIN · Contracts YOU " +
    contractsClaimed(game.contracts, "player").length + "–" +
    contractsClaimed(game.contracts, "captain").length + " CAPTAIN · Seed " + seed;
}

// ---------- staged screenshot states (deterministic, real game code) ----------
function stageCover() {
  startMatch();
  game.harbour = 2;
  game.trick = 5;
  game.gauge = createTideGauge(6, 1); // flood just turned: 1s are kings now
  game.ledger.playerCargo = 38;
  game.ledger.captainCargo = 34;
  game.ledger.playerTricks = 7;
  game.ledger.captainTricks = 6;
  game.contracts.anchor.player = 2;
  game.contracts.sail.captain = 2;
  game.contracts.lantern.player = 3;
  game.contracts.lantern.playerPaid = true;
  game.contracts.shell.captain = 1;
  game.contracts.shell.player = 1;
  const dealt = dealHarbour(seed, 2);
  game.playerHand = dealt.playerHand.slice(0, 8);
  game.captainHand = dealt.captainHand.slice(0, 8);
  game.leader = "player";
  game.leadCard = dealt.playerHand[8];
  game.followCard = dealt.captainHand[8];
  const result = resolveTrick(game.leadCard, game.followCard, game.gauge.level);
  game.lastResult = { ...result, winnerSide: result.winner === "leader" ? "player" : "captain" };
  game.message = (game.lastResult.winnerSide === "player" ? "YOU" : "CAPTAIN") +
    " take the trick " + result.leadValue + "–" + result.followValue +
    " · <span class=\"float-cargo\">+" + result.cargoBanked + " CARGO 📦</span> · FLOOD: 1s are kings, 9s sink!";
  game.log = ["H2·T4 tide 5 SLACK · 5–7 · CAPTAIN +6", "H2·T3 tide 4 EBB · 9–3 · YOU +8",
    "H2·T2 tide 3 EBB · 2–8 · CAPTAIN +5", "H2·T1 tide 2 EBB · 7–7 · YOU +7"];
  game.busy = true;
  render();
}

function stageEnd(won) {
  startMatch();
  game.harbour = 3;
  game.ledger.playerCargo = won ? 64 : 47;
  game.ledger.captainCargo = won ? 44 : 62;
  game.ledger.playerTricks = won ? 15 : 10;
  game.ledger.captainTricks = won ? 9 : 14;
  game.contracts.anchor.player = 3; game.contracts.anchor.playerPaid = true;
  game.contracts.sail.captain = 3; game.contracts.sail.captainPaid = true;
  if (won) { game.contracts.shell.player = 3; game.contracts.shell.playerPaid = true; }
  game.ledger.harbourBreakdown = won
    ? [{ harbour: 1, player: 24, captain: 15 }, { harbour: 2, player: 19, captain: 17 }, { harbour: 3, player: 21, captain: 12 }]
    : [{ harbour: 1, player: 16, captain: 23 }, { harbour: 2, player: 18, captain: 20 }, { harbour: 3, player: 13, captain: 19 }];
  endMatch(won ? "player" : "captain");
}

// ---------- input ----------
el("start-btn").addEventListener("click", () => { blip(660); startMatch(); });
el("again-btn").addEventListener("click", startMatch);
el("restart-btn").addEventListener("click", startMatch);
el("mute-btn").addEventListener("click", () => {
  muted = !muted;
  el("mute-btn").textContent = muted ? "SOUND OFF (M)" : "SOUND ON (M)";
});
document.addEventListener("keydown", (event) => {
  if (event.key >= "1" && event.key <= "9") playerPlays(Number(event.key) - 1);
  else if (event.key === "m" || event.key === "M") el("mute-btn").click();
  else if (event.key === "r" || event.key === "R") startMatch();
  else if (event.key === "Enter" && el("title-screen").classList.contains("show")) startMatch();
});

if (shot === "cover") stageCover();
else if (shot === "win") stageEnd(true);
else if (shot === "loss") stageEnd(false);
else {
  startMatch();
  el("title-screen").classList.add("show");
  render();
}
