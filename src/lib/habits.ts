import { addDays, toDate } from '#lib/dates.ts';
import type { Habit } from '#lib/planner.ts';

export const isPlanned = (habit: Pick<Habit, 'days'>, day: string) =>
	habit.days.includes(toDate(day).getDay());

/** The first day it was done; the days before that do not count as missed. */
const firstDay = (habit: Habit) => habit.done.reduce((a, b) => (a < b ? a : b), '9999');

/**
 * Planned days done in a row, now and at best. Days it is not planned for are passed
 * over, and today only counts once it is done.
 */
export function streaks(habit: Habit, today: string) {
	const done = new Set(habit.done);
	let current = 0;
	let best = 0;
	for (let day = firstDay(habit); day <= today; day = addDays(day, 1)) {
		if (!isPlanned(habit, day)) continue;
		if (done.has(day)) best = Math.max(best, ++current);
		else if (day !== today) current = 0;
	}
	return { current, best };
}

/** How many of the planned `days` were done. Today only counts once it is done. */
export function tally(habit: Habit, days: string[], today: string) {
	const done = new Set(habit.done);
	const first = firstDay(habit);
	const planned = days.filter(
		(d) => isPlanned(habit, d) && d >= first && (d < today || (d === today && done.has(d)))
	);
	return { done: planned.filter((d) => done.has(d)).length, planned: planned.length };
}

export const percent = ({ done, planned }: { done: number; planned: number }) =>
	planned ? Math.round((done / planned) * 100) : 0;
