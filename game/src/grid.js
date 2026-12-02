// grid.js — the letter board: a 4x4 weave of tiles, seeded so a real word
// is always traceable, and refilled after every word with the anchor pinned.
import { randomWord, randomWordStartingWith } from "./words.js";

export const GRID_SIZE = 4;
export const CELL_COUNT = GRID_SIZE * GRID_SIZE;

// Letter frequencies for filler tiles: common letters show up more often,
// so the board keeps offering usable words instead of alphabet soup.
const LETTER_BAG =
  "EEEEEEEEAAAAAAAIIIIIIOOOOOOONNNNRRRRTTTTLLLLSSSSUUUUDDDDGGGGBBCCMMPPFFHHVVWWYYKJXQZ";

function pickLetter(random) {
  return LETTER_BAG[Math.floor(random() * LETTER_BAG.length)];
}

/** The 8 neighbours of a cell (index 0..15), inside the board. */
export function neighboursOf(index) {
  const row = Math.floor(index / GRID_SIZE);
  const col = index % GRID_SIZE;
  const out = [];
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue;
      const r = row + dr;
      const c = col + dc;
      if (r >= 0 && r < GRID_SIZE && c >= 0 && c < GRID_SIZE) out.push(r * GRID_SIZE + c);
    }
  }
  return out;
}

function randomWalk(random, length) {
  // A walk that never revisits a cell, so the seed word is traceable.
  for (let attempt = 0; attempt < 200; attempt++) {
    const start = Math.floor(random() * CELL_COUNT);
    const path = [start];
    while (path.length < length) {
      const open = neighboursOf(path[path.length - 1]).filter((i) => !path.includes(i));
      if (open.length === 0) break;
      path.push(open[Math.floor(random() * open.length)]);
    }
    if (path.length === length) return path;
  }
  // Fallback: a straight row, always traceable.
  const row = Math.floor(random() * GRID_SIZE);
  return Array.from({ length }, (_, k) => row * GRID_SIZE + k);
}

/**
 * Build a fresh board. A random wordbook word is laid along a walk so the
 * player always has at least one word to find; the rest is filler letters.
 * `pinned` keeps one cell (the anchor tile) fixed when refilling.
 */
export function buildGrid(random, pinned) {
  const seed = randomWord(random, 4 + Math.floor(random() * 3)); // 4-6 letters
  const path = randomWalk(random, seed.length);
  const cells = Array.from({ length: CELL_COUNT }, () => pickLetter(random));
  for (let i = 0; i < seed.length; i++) cells[path[i]] = seed[i].toUpperCase();
  if (pinned) cells[pinned.index] = pinned.letter;
  return { cells, seed };
}

/**
 * Refill every tile except the pinned anchor with fresh letters, then lay a
 * wordbook word starting on the anchor tile along a walk, so the chain can
 * always continue: the next word is never left to board luck.
 */
export function refillGrid(random, cells, pinned) {
  const next = cells.slice();
  for (let i = 0; i < CELL_COUNT; i++) {
    if (pinned && i === pinned.index) continue;
    next[i] = pickLetter(random);
  }
  if (pinned) {
    const seed = randomWordStartingWith(random, pinned.letter, 5);
    if (seed) {
      const walk = walkFrom(random, pinned.index, seed.length);
      for (let i = 0; i < seed.length; i++) next[walk[i]] = seed[i].toUpperCase();
    }
  }
  return next;
}

/** A walk of `length` cells starting at `start`, never revisiting a cell. */
function walkFrom(random, start, length) {
  for (let attempt = 0; attempt < 200; attempt++) {
    const path = [start];
    while (path.length < length) {
      const open = neighboursOf(path[path.length - 1]).filter((i) => !path.includes(i));
      if (open.length === 0) break;
      path.push(open[Math.floor(random() * open.length)]);
    }
    if (path.length === length) return path;
  }
  return [start];
}

/** The word spelled by a path of cell indexes, or "" when the path is empty. */
export function wordOfPath(cells, path) {
  return path.map((i) => cells[i]).join("").toLowerCase();
}
