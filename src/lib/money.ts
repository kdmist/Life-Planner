import { daysOfMonth, sameMonth } from '#lib/dates.ts';
import type { Budget, Currency, Debt, Money, Transaction } from '#lib/planner.ts';

// Amounts are whole cents. These helpers add them up and show them.

export const toCents = (amount: number) => Math.round(amount * 100);
export const fromCents = (cents: Money) => cents / 100;

/** "Ksh 1,250" or "Ksh 12.50"; cents only when there are some. */
export function formatMoney(cents: Money, currency: Currency, options: { sign?: boolean } = {}) {
	const whole = cents % 100 === 0;
	const text = new Intl.NumberFormat('en-KE', {
		style: 'currency',
		currency,
		minimumFractionDigits: whole ? 0 : 2,
		maximumFractionDigits: whole ? 0 : 2
	}).format(Math.abs(cents) / 100);
	return (cents < 0 ? '-' : options.sign && cents > 0 ? '+' : '') + text;
}

/** Short form for tight spots: "12.5k" */
export function formatShort(cents: Money) {
	const n = Math.abs(cents) / 100;
	const text = n >= 1_000_000 ? `${(n / 1_000_000).toFixed(1)}M` : n >= 10_000 ? `${Math.round(n / 1000)}k` : n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(Math.round(n));
	return (cents < 0 ? '-' : '') + text;
}

export const sum = (list: { amount: Money }[]) => list.reduce((total, t) => total + t.amount, 0);

/** Transactions in the month that `day` is in */
export const inMonth = (transactions: Transaction[], day: string) =>
	transactions.filter((t) => sameMonth(t.date, day));

/** Spent on a category this month; all expenses when `category` is left out */
export const spent = (transactions: Transaction[], day: string, category?: string) =>
	sum(inMonth(transactions, day).filter((t) => t.flow === 'expense' && (!category || t.category === category)));

export const earned = (transactions: Transaction[], day: string) =>
	sum(inMonth(transactions, day).filter((t) => t.flow === 'income'));

/**
 * What can still be spent per day for the rest of the month: the budget limits that are set,
 * minus what went on those categories, divided over the days left (today included).
 */
export function allowance(transactions: Transaction[], budgets: Budget[], today: string) {
	const limited = budgets.filter((b) => b.limit !== undefined);
	if (!limited.length) return null;
	const left = limited.reduce((total, b) => total + b.limit! - spent(transactions, today, b.id), 0);
	const daysLeft = daysOfMonth(today).filter((d) => d >= today).length;
	// Whole units: nobody plans in cents
	return Math.max(0, Math.round(left / daysLeft / 100) * 100);
}

export const remaining = (debt: Debt) => Math.max(0, debt.total - debt.paid);

/** Money still to pay (owe) or to receive (owed), unsettled debts only */
export const owing = (debts: Debt[], direction: Debt['direction']) =>
	debts.filter((d) => d.direction === direction && !d.settled).reduce((t, d) => t + remaining(d), 0);

export const pct = (part: Money, whole: Money) =>
	whole > 0 ? Math.min(100, Math.round((part / whole) * 100)) : 0;

/** The month before or after, as a day key, keeping today when landing in its month */
export { shiftMonth } from '#lib/dates.ts';

/**
 * An amount as people type it: "1250", "1,250", "1,250.50" or "12,50" (a decimal comma), in cents.
 * Empty gives undefined; anything that is not a plain positive amount gives null.
 */
export function parseAmount(text: string): Money | null | undefined {
	let s = text.replace(/\s/g, '');
	if (!s) return undefined;
	// A comma followed by exactly three digits separates thousands; one that is left is a decimal comma.
	s = s.replace(/,(?=\d{3}(?!\d))/g, '').replace(',', '.');
	if (!/^\d+(\.\d{1,2})?$/.test(s)) return null;
	return toCents(Number(s));
}
