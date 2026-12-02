// input.js — keyboard and mouse: type letters to trace, click tiles to
// weave, Enter to submit, Backspace to unpick, Escape to clear.
import { neighboursOf } from "./grid.js";

/**
 * Build the input handlers for one round. `api` is the game's live state
 * hooks: current path, board cells, anchor, and the actions to take.
 * Returns { onTileClick, onKey, canExtend }.
 */
export function createInput(api) {
  /** Can the path grow onto this cell: neighbour of the tail, unused. */
  function canExtend(index) {
    const path = api.path();
    if (path.length === 0) return api.anchorIndex() === null || index === api.anchorIndex();
    if (path.includes(index)) return false;
    return neighboursOf(path[path.length - 1]).includes(index);
  }

  /** Add a cell to the path when the weave allows it. */
  function extend(index) {
    if (!canExtend(index)) return false;
    api.setPath([...api.path(), index]);
    return true;
  }

  /** Click a tile: tap the tail to unpick it, tap a neighbour to weave it. */
  function onTileClick(index) {
    const path = api.path();
    if (path.length > 0 && path[path.length - 1] === index) {
      api.setPath(path.slice(0, -1));
      return;
    }
    extend(index);
  }

  /** Type a letter: weave the nearest matching neighbour tile. */
  function onLetter(letter) {
    const path = api.path();
    const cells = api.cells();
    const candidates = [];
    if (path.length === 0) {
      const starts = api.anchorIndex() === null ? [...cells.keys()] : [api.anchorIndex()];
      for (const i of starts) if (cells[i] === letter) candidates.push(i);
    } else {
      for (const i of neighboursOf(path[path.length - 1])) {
        if (!path.includes(i) && cells[i] === letter) candidates.push(i);
      }
    }
    if (candidates.length === 0) {
      api.flash(`no ${letter} next to the weave`);
      return;
    }
    extend(candidates[0]);
  }

  function onKey(event) {
    if (api.screen() !== "play") return;
    const key = event.key;
    if (/^[a-zA-Z]$/.test(key)) {
      onLetter(key.toUpperCase());
      event.preventDefault();
    } else if (key === "Enter") {
      api.submit();
      event.preventDefault();
    } else if (key === "Backspace") {
      const path = api.path();
      if (path.length > 0) api.setPath(path.slice(0, -1));
      event.preventDefault();
    } else if (key === "Escape") {
      api.setPath([]);
      event.preventDefault();
    }
  }

  return { onTileClick, onKey, canExtend };
}
