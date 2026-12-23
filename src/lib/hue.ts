import type { Hue } from '#lib/planner.ts';

/** Inline style that sets --c, so classes like bg-(--c) follow the item's colour. */
export const hue = (name: Hue) => `--c: var(--color-${name})`;
