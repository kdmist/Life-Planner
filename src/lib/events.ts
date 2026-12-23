import { daysBetween, toDate } from '#lib/dates.ts';
import type { Hue } from '#lib/planner.ts';

export type Repeat = 'none' | 'daily' | 'weekly' | 'monthly';

export type PlannerEvent = {
	id: string;
	title: string;
	/** First (or only) day, YYYY-MM-DD */
	date: string;
	/** Minutes after midnight; null means all day */
	start: number | null;
	end: number | null;
	hue: Hue;
	repeat: Repeat;
	/** Last day a repeating event may fall on */
	until?: string;
	/** Days taken out of a repeating event */
	skip?: string[];
	notes?: string;
};

export type EventDraft = Omit<PlannerEvent, 'id' | 'skip'>;

/** One event on one day: a repeating event has many of these. */
export type Occurrence = { event: PlannerEvent; day: string };

export type Scope = 'one' | 'all';

export function occursOn(event: PlannerEvent, day: string) {
	if (day === event.date) return !event.skip?.includes(day);
	if (event.repeat === 'none' || day < event.date) return false;
	if (event.until && day > event.until) return false;
	if (event.skip?.includes(day)) return false;
	if (event.repeat === 'daily') return true;
	if (event.repeat === 'weekly') return daysBetween(event.date, day) % 7 === 0;
	// Monthly on the 31st falls on the last day of shorter months.
	const d = toDate(day);
	const lastDay = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
	return d.getDate() === Math.min(toDate(event.date).getDate(), lastDay);
}

export const occurrencesOn = (events: PlannerEvent[], day: string): Occurrence[] =>
	events
		.filter((event) => occursOn(event, day))
		.sort((a, b) => (a.start ?? -1) - (b.start ?? -1) || a.title.localeCompare(b.title))
		.map((event) => ({ event, day }));

/** Side-by-side columns for events that overlap in time. */
export function layoutDay<T extends { start: number; end: number }>(items: T[]) {
	const sorted = [...items].sort((a, b) => a.start - b.start || b.end - a.end);
	const placed: { item: T; column: number; columns: number }[] = [];
	let group: typeof placed = [];
	let groupEnd = -1;

	const closeGroup = () => {
		const columns = Math.max(0, ...group.map((p) => p.column + 1));
		for (const p of group) p.columns = columns;
		group = [];
	};

	for (const item of sorted) {
		if (item.start >= groupEnd) closeGroup();
		const busy = new Set(group.filter((p) => p.item.end > item.start).map((p) => p.column));
		let column = 0;
		while (busy.has(column)) column++;
		const entry = { item, column, columns: 1 };
		group.push(entry);
		placed.push(entry);
		groupEnd = Math.max(group.length === 1 ? -1 : groupEnd, item.end);
	}
	closeGroup();
	return placed;
}
