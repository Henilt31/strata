import type { State, Layer } from './reduce';
import { allTasks } from './roadmap';
import { strength } from './memory';
import { addDays, daysBetween, weekday, weekStart, type Day } from './dates';

/** Digging down through real geological time. */
export const EPOCHS = [
  'Holocene', 'Pleistocene', 'Pliocene', 'Miocene', 'Oligocene', 'Eocene', 'Paleocene', 'Cretaceous', 'Jurassic', 'Triassic',
  'Permian', 'Carboniferous', 'Devonian', 'Silurian', 'Ordovician', 'Cambrian', 'Ediacaran', 'Cryogenian', 'Tonian',
] as const;
export const epochFloor = (n: number) => Math.round(25 * n ** 1.4);

export function depth(metres: number) {
  let n = 0;
  while (n < EPOCHS.length - 1 && metres >= epochFloor(n + 1)) n++;
  const last = n === EPOCHS.length - 1;
  const from = epochFloor(n), to = epochFloor(n + 1);
  return { metres, index: n, epoch: EPOCHS[n]!, next: last ? null : EPOCHS[n + 1]!, to: last ? null : to, fraction: last ? 1 : (metres - from) / (to - from) };
}
