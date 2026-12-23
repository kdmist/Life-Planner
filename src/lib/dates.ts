// Days are passed around as local "YYYY-MM-DD" keys: easy to compare, sort and save.

const pad = (n: number) => String(n).padStart(2, '0');

export const dateKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export function toDate(key: string) {
	const [y, m, d] = key.split('-').map(Number);
	return new Date(y, m - 1, d);
}

export function addDays(key: string, n: number) {
	const d = toDate(key);
	d.setDate(d.getDate() + n);
	return dateKey(d);
}

/** Whole days from a to b. Rounded because a day can be 23 or 25 hours long. */
export const daysBetween = (a: string, b: string) =>
	Math.round((toDate(b).getTime() - toDate(a).getTime()) / 864e5);

/** First day of the week: 0 = Sunday, 1 = Monday */
export type WeekStart = 0 | 1;

export const startOfWeek = (key: string, first: WeekStart = 0) =>
	addDays(key, -((toDate(key).getDay() - first + 7) % 7));

export const weekOf = (key: string, first: WeekStart = 0) =>
	Array.from({ length: 7 }, (_, i) => addDays(startOfWeek(key, first), i));

export const sameWeek = (a: string, b: string, first: WeekStart) =>
	startOfWeek(a, first) === startOfWeek(b, first);

/** "14 – 20 Dec 2026" */
export function formatWeek(key: string, first: WeekStart) {
	const start = startOfWeek(key, first);
	const end = addDays(start, 6);
	const from = formatDay(start, {
		day: 'numeric',
		month: sameMonth(start, end) ? undefined : 'short'
	});
	return `${from} – ${formatDay(end, { day: 'numeric', month: 'short', year: 'numeric' })}`;
}

/** Every day of the month that `key` is in. */
export const daysOfMonth = (key: string) => {
	const d = toDate(key);
	return Array.from({ length: new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate() }, (_, i) =>
		dateKey(new Date(d.getFullYear(), d.getMonth(), i + 1))
	);
};

/** Every day shown on a month page, padded to full weeks. */
export function monthGrid(key: string, weekStart: WeekStart = 0) {
	const d = toDate(key);
	const first = new Date(d.getFullYear(), d.getMonth(), 1);
	const length = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
	const cells = Math.ceil((((first.getDay() - weekStart + 7) % 7) + length) / 7) * 7;
	const start = startOfWeek(dateKey(first), weekStart);
	return Array.from({ length: cells }, (_, i) => addDays(start, i));
}

/** The month `step` months away: today if it is in there, otherwise the 1st. */
export function shiftMonth(key: string, step: number, today: string) {
	const d = toDate(key);
	const first = dateKey(new Date(d.getFullYear(), d.getMonth() + step, 1));
	return sameMonth(first, today) ? today : first;
}

export const sameMonth = (a: string, b: string) => a.slice(0, 7) === b.slice(0, 7);

const names = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** Short weekday names in the order the week runs. */
export const weekdays = (first: WeekStart) => [...names.slice(first), ...names.slice(0, first)];

export const formatDay = (key: string, options: Intl.DateTimeFormatOptions) =>
	toDate(key).toLocaleDateString('en-GB', options);

/** Minutes after midnight → "9:30 AM" */
export function formatTime(minutes: number) {
	const h = Math.floor(minutes / 60) % 24;
	return `${h % 12 || 12}:${pad(minutes % 60)} ${h < 12 ? 'AM' : 'PM'}`;
}

/** 72 → "1h 12m" */
export function formatMinutes(minutes: number) {
	const h = Math.floor(minutes / 60);
	return [h && `${h}h`, (minutes % 60 || !h) && `${minutes % 60}m`].filter(Boolean).join(' ');
}

/** Milliseconds → "24:59" */
export function formatCountdown(ms: number) {
	const seconds = Math.ceil(ms / 1000);
	return `${pad(Math.floor(seconds / 60))}:${pad(seconds % 60)}`;
}

/** Minutes ↔ the "HH:MM" that <input type="time"> uses. */
export const toTimeInput = (minutes: number) =>
	`${pad(Math.floor(minutes / 60) % 24)}:${pad(minutes % 60)}`;

export function fromTimeInput(value: string) {
	const [h, m] = value.split(':').map(Number);
	return h * 60 + m;
}

/** "Today", "Tomorrow", "Friday" within the coming week, otherwise "Fri 8 Jan" (with the year if it differs). */
export function relativeDay(key: string, today: string) {
	const n = daysBetween(today, key);
	if (n === 0) return 'Today';
	if (n === 1) return 'Tomorrow';
	if (n === -1) return 'Yesterday';
	if (n > 1 && n < 7) return formatDay(key, { weekday: 'long' });
	return formatDay(key, {
		weekday: 'short',
		day: 'numeric',
		month: 'short',
		year: key.slice(0, 4) === today.slice(0, 4) || Math.abs(n) < 60 ? undefined : 'numeric'
	});
}
