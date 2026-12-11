/**
 * Certificate streak ladder — reproduces the official rules from
 * https://www.interactup.in/app.js (verified 7 Dec 2026):
 *   Newcomer → Bronze 2 → Bronze 1 → Silver 2 → Silver 1 → Gold 2 → Gold 1 (max)
 *   - A win promotes one level (or holds at Gold 1) and adds 1 to the streak.
 *   - A loss resets the streak to 0 but never removes a level ("pauses on loss").
 *     After a loss the next win *reclaims* (defends) the current level instead of promoting.
 *   - Reset returns to Newcomer.
 */
export const LEVELS = [
  { name: "Bronze 2", tier: "bronze" },
  { name: "Bronze 1", tier: "bronze" },
  { name: "Silver 2", tier: "silver" },
  { name: "Silver 1", tier: "silver" },
  { name: "Gold 2", tier: "gold" },
  { name: "Gold 1", tier: "gold" },
] as const;

export interface StreakState {
  level: number; // -1 = Newcomer
  streak: number;
  needsReclaim: boolean;
  log: { type: "win" | "loss" | "reclaim" | "max" | "reset"; text: string; at: number }[];
}

export const INITIAL: StreakState = { level: -1, streak: 0, needsReclaim: false, log: [] };

export const levelName = (i: number) => (i < 0 ? "Newcomer" : LEVELS[i].name);

export function win(s: StreakState): StreakState {
  const at = Date.now();
  if (s.needsReclaim) {
    return {
      ...s,
      needsReclaim: false,
      streak: 1,
      log: [...s.log, { type: "reclaim", text: `Rank reclaimed — you defended ${levelName(s.level)}. Streak 1.`, at }],
    };
  }
  const streak = s.streak + 1;
  if (s.level < LEVELS.length - 1) {
    const level = s.level + 1;
    return { ...s, level, streak, log: [...s.log, { type: "win", text: `Promoted to ${levelName(level)}. Streak ${streak}.`, at }] };
  }
  return { ...s, streak, log: [...s.log, { type: "max", text: `Holding the maximum level, Gold 1. Streak ${streak}.`, at }] };
}

export function lose(s: StreakState): StreakState {
  const at = Date.now();
  if (s.level >= 0) {
    return {
      ...s,
      streak: 0,
      needsReclaim: true,
      log: [...s.log, { type: "loss", text: `Loss — streak reset, level ${levelName(s.level)} kept. Win next to reclaim it.`, at }],
    };
  }
  return { ...s, streak: 0, log: [...s.log, { type: "loss", text: "Loss — you stay at Newcomer. Keep preparing.", at }] };
}

export function reset(): StreakState {
  return { ...INITIAL, log: [{ type: "reset", text: "Simulator reset to Newcomer.", at: Date.now() }] };
}
