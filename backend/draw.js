import { randomInt } from "node:crypto";

/**
 * Hat-style draw for one giver.
 *
 * @param {{id: string, drawn: boolean}[]} participants
 * @param {Set<string>} takenIds  ids already drawn by someone (as receivers)
 * @param {string} giverId
 * @returns {string} receiver id
 */
export function pickReceiver(participants, takenIds, giverId) {
  const pool = participants.filter((p) => p.id !== giverId && !takenIds.has(p.id));
  if (pool.length === 0) throw new Error("No one left in the hat");

  // If exactly one other person still has to draw and their name is still in
  // the hat, they must be picked now, otherwise they'd be left with themselves.
  const othersStillToDraw = participants.filter((p) => p.id !== giverId && !p.drawn);
  if (othersStillToDraw.length === 1) {
    const last = othersStillToDraw[0];
    if (!takenIds.has(last.id)) return last.id;
  }

  return pool[randomInt(pool.length)].id;
}
