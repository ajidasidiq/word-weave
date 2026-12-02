// render.js — everything the player sees: the board, the HUD, the panels
// and the overlays. Pure DOM, so every letter stays sharp in a screenshot.
import { GRID_SIZE } from "./grid.js";

const TILE_LABELS = ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "K", "L", "M", "N", "O", "P"];

/** Build the static shell once; updates below only touch what changed. */
export function buildShell(root, handlers) {
  root.innerHTML = `
    <header class="top">
      <div>
        <h1>Word Weave</h1>
        <p class="tag">Chain words by their anchor letter — every word starts where the last one ended.</p>
      </div>
      <div class="hud">
        <div class="stat"><span class="stat-label">Score</span><span class="stat-value" id="hud-score">0</span></div>
        <div class="stat"><span class="stat-label">Chain</span><span class="stat-value" id="hud-chain">×1</span></div>
        <div class="stat"><span class="stat-label">Time</span><span class="stat-value" id="hud-time">1:30</span></div>
        <div class="stat"><span class="stat-label">Words</span><span class="stat-value" id="hud-words">0</span></div>
      </div>
    </header>
    <main class="table">
      <section class="board-side">
        <div class="anchor-line" id="anchor-line">First word: weave any word of 3+ letters.</div>
        <div class="board" id="board"></div>
        <div class="wordbar">
          <div class="current-word" id="current-word"><span class="placeholder">trace a word…</span></div>
          <button class="btn primary" id="btn-submit">Weave it ⏎</button>
          <button class="btn" id="btn-clear">Clear ⎋</button>
        </div>
        <div class="feedback" id="feedback">Click tiles or type letters — neighbours only.</div>
      </section>
      <aside class="side">
        <div class="panel twist">
          <h2>The twist: the anchor</h2>
          <p>When a word lands, its <b>last letter</b> becomes the <span class="anchor-word">anchor</span>. Your next word must <b>start on the glowing anchor tile</b>. The board reshuffles around it, the chain grows, and the multiplier climbs to ×5.</p>
        </div>
        <div class="panel">
          <h2>Woven words</h2>
          <ol class="found" id="found-list"><li class="empty">Nothing woven yet.</li></ol>
        </div>
        <div class="panel controls">
          <h2>Controls</h2>
          <p><b>Mouse:</b> click neighbour tiles to weave · click the last tile to unpick</p>
          <p><b>Keyboard:</b> type letters · <b>Enter</b> weave · <b>Backspace</b> unpick · <b>Esc</b> clear</p>
          <button class="btn" id="btn-howto">How to play</button>
        </div>
      </aside>
    </main>
    <div class="overlay" id="overlay-howto" hidden>
      <div class="card">
        <h2>How to play Word Weave</h2>
        <p class="lede">One round, 90 seconds, one rule that changes everything: <b>every word starts where the last one ended.</b></p>
        <ol class="rules">
          <li><b>Weave a word.</b> Click neighbour tiles (or type letters) to trace a word of 3+ letters, then press <b>Enter</b>. Longer words score more.</li>
          <li><b>Meet the anchor.</b> The word's last letter becomes the glowing <span class="anchor-word">anchor</span> tile — it stays pinned while the rest of the board reshuffles.</li>
          <li><b>Chain on.</b> Your next word must <b>start on the anchor tile</b>. Each chained word raises the multiplier, up to ×5. A wrong word breaks the chain back to ×1.</li>
          <li><b>Beat the clock.</b> 90 seconds. Most points wins the round — weave again to beat your best.</li>
        </ol>
        <p class="controls-line"><b>Controls:</b> mouse — click tiles · keyboard — type letters, Enter to weave, Backspace to unpick, Esc to clear.</p>
        <button class="btn primary big" id="btn-start">Start weaving</button>
      </div>
    </div>
    <div class="overlay" id="overlay-end" hidden>
      <div class="card">
        <h2>Round over!</h2>
        <p class="final-score"><span id="end-score">0</span> points</p>
        <p class="final-line" id="end-line"></p>
        <ol class="found" id="end-words"></ol>
        <button class="btn primary big" id="btn-again">Weave again</button>
      </div>
    </div>`;

  const board = root.querySelector("#board");
  for (let i = 0; i < GRID_SIZE * GRID_SIZE; i++) {
    const tile = document.createElement("button");
    tile.className = "tile";
    tile.type = "button";
    tile.dataset.index = String(i);
    tile.setAttribute("aria-label", `tile ${TILE_LABELS[i]}`);
    tile.addEventListener("click", () => handlers.onTileClick(i));
    board.appendChild(tile);
  }
  root.querySelector("#btn-submit").addEventListener("click", handlers.submit);
  root.querySelector("#btn-clear").addEventListener("click", () => handlers.clearPath());
  root.querySelector("#btn-howto").addEventListener("click", handlers.showHowTo);
  root.querySelector("#btn-start").addEventListener("click", handlers.startRound);
  root.querySelector("#btn-again").addEventListener("click", handlers.startRound);
  return root;
}

/** Paint the board tiles from the state: letters, path order, anchor glow. */
export function paintBoard(state) {
  const tiles = document.querySelectorAll("#board .tile");
  tiles.forEach((tile, i) => {
    tile.textContent = state.cells[i];
    tile.classList.toggle("anchor", state.anchorIndex === i);
    const inPath = state.path.indexOf(i);
    tile.classList.toggle("in-path", inPath !== -1);
    tile.classList.toggle("tail", inPath === state.path.length - 1 && inPath !== -1);
    if (inPath !== -1) tile.dataset.step = String(inPath + 1);
    else delete tile.dataset.step;
  });
  const anchorLine = document.querySelector("#anchor-line");
  if (state.anchorIndex === null) {
    anchorLine.textContent = "First word: weave any word of 3+ letters.";
  } else {
    anchorLine.innerHTML = `Anchor: <b>${state.cells[state.anchorIndex]}</b> — your next word starts on the glowing tile. Chain ×${Math.min(Math.max(state.chain, 1), 5)}.`;
  }
}

/** Paint the HUD numbers and the current word bar. */
export function paintHud(state) {
  document.querySelector("#hud-score").textContent = String(state.score);
  document.querySelector("#hud-chain").textContent = `×${Math.min(Math.max(state.chain, 1), 5)}`;
  const seconds = Math.max(0, Math.ceil(state.timeLeftMs / 1000));
  const timeEl = document.querySelector("#hud-time");
  timeEl.textContent = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  timeEl.classList.toggle("low", seconds <= 10);
  document.querySelector("#hud-words").textContent = String(state.found.length);
  const wordEl = document.querySelector("#current-word");
  if (state.path.length === 0) {
    wordEl.innerHTML = '<span class="placeholder">trace a word…</span>';
  } else {
    wordEl.textContent = state.path.map((i) => state.cells[i]).join("");
  }
  const found = document.querySelector("#found-list");
  found.innerHTML = state.found.length === 0
    ? '<li class="empty">Nothing woven yet.</li>'
    : state.found.map((f) => `<li><b>${f.word.toUpperCase()}</b> <span>+${f.points} · ×${f.multiplier}</span></li>`).join("");
}

/** One line of readable feedback under the board: reward or reason. */
export function paintFeedback(message, kind) {
  const el = document.querySelector("#feedback");
  el.textContent = message;
  el.dataset.kind = kind || "";
}

/** Show one overlay screen, hide the other. */
export function paintOverlays(screen) {
  document.querySelector("#overlay-howto").hidden = screen !== "howto";
  document.querySelector("#overlay-end").hidden = screen !== "end";
}

/** Fill the round-end card with the final tally. */
export function paintEnd(state) {
  document.querySelector("#end-score").textContent = String(state.score);
  document.querySelector("#end-line").textContent =
    `${state.found.length} word${state.found.length === 1 ? "" : "s"} woven · best chain ${state.bestChain} · longest word ${state.longestWord ? state.longestWord.toUpperCase() : "—"}`;
  document.querySelector("#end-words").innerHTML = state.found.length === 0
    ? '<li class="empty">No words this round — weave again!</li>'
    : state.found.map((f) => `<li><b>${f.word.toUpperCase()}</b> <span>+${f.points} · ×${f.multiplier}</span></li>`).join("");
}
