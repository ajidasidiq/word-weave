// game.js — the round itself: state, timer, submitting words, and the
// screenshot states the maker uses to show the game (?shot=howto|play|end).
import { GRID_SIZE, CELL_COUNT, buildGrid, refillGrid, wordOfPath } from "./grid.js";
import { isWord } from "./words.js";
import { scoreWord, rejectReason, MAX_MULTIPLIER } from "./chain.js";
import { createInput } from "./input.js";
import { buildShell, paintBoard, paintHud, paintFeedback, paintOverlays, paintEnd } from "./render.js";

export const ROUND_MS = 90_000;

/** Small seeded RNG so a screenshot state renders the same every time. */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function freshState(random) {
  const { cells } = buildGrid(random, null);
  return {
    screen: "howto",
    cells,
    path: [],
    anchorIndex: null,
    chain: 0,
    bestChain: 0,
    score: 0,
    found: [],
    longestWord: "",
    timeLeftMs: ROUND_MS,
    timer: null,
    random,
  };
}

export function createGame(root, query) {
  const seed = Number(query.get("seed") || "1") || 1;
  const state = freshState(mulberry32(seed));
  const shot = query.get("shot");

  function paint() {
    paintBoard(state);
    paintHud(state);
    paintOverlays(state.screen);
    if (state.screen === "end") paintEnd(state);
  }

  function stopTimer() {
    if (state.timer !== null) {
      clearInterval(state.timer);
      state.timer = null;
    }
  }

  function tick() {
    state.timeLeftMs -= 250;
    if (state.timeLeftMs <= 0) {
      state.timeLeftMs = 0;
      endRound();
      return;
    }
    paintHud(state);
  }

  function startRound() {
    stopTimer();
    const { cells } = buildGrid(state.random, null);
    state.cells = cells;
    state.path = [];
    state.anchorIndex = null;
    state.chain = 0;
    state.score = 0;
    state.found = [];
    state.longestWord = "";
    state.timeLeftMs = ROUND_MS;
    state.screen = "play";
    paintFeedback("Weave any word of 3+ letters to open the chain.");
    paint();
    state.timer = setInterval(tick, 250);
  }

  function endRound() {
    stopTimer();
    state.screen = "end";
    state.path = [];
    paint();
  }

  function submit() {
    if (state.screen !== "play") return;
    const word = wordOfPath(state.cells, state.path);
    const reason = rejectReason(word, state.path, state.anchorIndex, isWord);
    if (reason) {
      paintFeedback(reason, "bad");
      state.chain = 0;
      state.path = [];
      paint();
      return;
    }
    const chainLength = state.chain + 1;
    const { points, multiplier } = scoreWord(word.length, chainLength);
    state.score += points;
    state.chain = chainLength;
    state.bestChain = Math.max(state.bestChain, chainLength);
    if (word.length > state.longestWord.length) state.longestWord = word;
    state.found.push({ word, points, multiplier });
    const anchorLetter = state.cells[state.path[state.path.length - 1]];
    const anchorIndex = state.path[state.path.length - 1];
    state.cells = refillGrid(state.random, state.cells, { index: anchorIndex, letter: anchorLetter });
    state.anchorIndex = anchorIndex;
    state.path = [];
    paintFeedback(
      `${word.toUpperCase()} +${points} · chain ×${multiplier}${multiplier === MAX_MULTIPLIER ? " — maxed!" : ""} — next word starts on ${anchorLetter}.`,
      "good",
    );
    paint();
  }

  const input = createInput({
    path: () => state.path,
    setPath: (p) => { state.path = p; paint(); },
    cells: () => state.cells,
    anchorIndex: () => state.anchorIndex,
    screen: () => state.screen,
    submit,
    flash: (msg) => paintFeedback(msg, "bad"),
  });

  buildShell(root, {
    onTileClick: (i) => { if (state.screen === "play") input.onTileClick(i); },
    submit,
    clearPath: () => { state.path = []; paint(); },
    showHowTo: () => { state.screen = "howto"; paint(); },
    startRound,
  });
  document.addEventListener("keydown", input.onKey);

  // Screenshot states: real renders of the game's own screens, seeded.
  if (shot === "howto" || shot === "start") {
    state.screen = "howto";
    paint();
  } else if (shot === "play") {
    demoMidRound(state);
    paint();
  } else if (shot === "end") {
    demoEndRound(state);
    paint();
  } else {
    paint();
  }

  // Exposed for playtesting in a real browser: read-only state snapshot.
  window.__wordWeave = {
    state: () => ({
      screen: state.screen,
      score: state.score,
      chain: state.chain,
      found: state.found.map((f) => f.word),
      cells: state.cells.slice(),
      path: state.path.map((i) => state.cells[i]).join(""),
      anchor: state.anchorIndex === null ? null : state.cells[state.anchorIndex],
      anchorIndex: state.anchorIndex,
      timeLeftMs: state.timeLeftMs,
    }),
    startRound,
    submit,
  };
  return state;
}

/** A mid-round table, built the way real play builds it: chained words in. */
function demoMidRound(state) {
  const random = state.random;
  // Board seeded so the traced word TREE sits on a walk from the anchor.
  const { cells } = buildGrid(random, null);
  // Lay TREE along a walk starting at cell 5 (row 1, col 1).
  const walk = [5, 6, 10, 11];
  "TREE".split("").forEach((ch, k) => { cells[walk[k]] = ch; });
  state.cells = cells;
  state.anchorIndex = 5; // the T of TREE is the anchor tile
  state.path = walk.slice(0, 3); // T-R-E traced so far
  state.chain = 3;
  state.bestChain = 3;
  state.score = 25;
  state.found = [
    { word: "weave", points: 5, multiplier: 1 },
    { word: "earn", points: 8, multiplier: 2 },
    { word: "nest", points: 12, multiplier: 3 },
  ];
  state.longestWord = "weave";
  state.timeLeftMs = 47_000;
  state.screen = "play";
  paintFeedback("T R E… one more letter — weave TREE to keep the chain ×4.");
}

/** A finished round, as the end screen shows it. */
function demoEndRound(state) {
  state.score = 84;
  state.chain = 0;
  state.bestChain = 5;
  state.longestWord = "garden";
  state.found = [
    { word: "garden", points: 6, multiplier: 1 },
    { word: "nest", points: 8, multiplier: 2 },
    { word: "tiger", points: 15, multiplier: 3 },
    { word: "river", points: 20, multiplier: 4 },
    { word: "reason", points: 30, multiplier: 5 },
    { word: "noble", points: 5, multiplier: 1 },
  ];
  state.timeLeftMs = 0;
  state.screen = "end";
  paintFeedback("Round over — weave again to beat 84.");
}
