// chain.js — the weave: one rule that makes the game, and its scoring.
// After a word is accepted, its last letter becomes the ANCHOR. The next
// word must start on the glowing anchor tile, so every word is chained to
// the one before it. Each link in the chain raises the multiplier.
export const MAX_MULTIPLIER = 5;

/** Points for a word: its length times the chain multiplier. */
export function scoreWord(wordLength, chainLength) {
  const multiplier = Math.min(Math.max(chainLength, 1), MAX_MULTIPLIER);
  return { points: wordLength * multiplier, multiplier };
}

/**
 * Why a traced path cannot be accepted, or null when it can.
 * `anchorIndex` is null before the first word of a round.
 */
export function rejectReason(word, path, anchorIndex, isWordFn) {
  if (path.length < 3) return "too short — weave at least 3 letters";
  if (anchorIndex !== null && path[0] !== anchorIndex) {
    return "start on the glowing anchor tile";
  }
  if (!isWordFn(word)) return `"${word.toUpperCase()}" is not in the wordbook`;
  return null;
}
