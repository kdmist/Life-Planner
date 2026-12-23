export const kinds = [
	'event',
	'task',
	'tag',
	'habit',
	'habitDay',
	'goal',
	'weekGoal',
	'plan',
	'review',
	'entry',
	'note',
	'session',
	'transaction',
	'budget',
	'debt',
	'saving',
	'investment',
	'study',
	'settings'
] as const;
export type Kind = (typeof kinds)[number];

/** One thing a person saved; without `data` it was deleted. */
export type Item = { kind: Kind; id: string; data: object | null };

/** `editedAt` is the device's clock, in milliseconds. */
export type Change = Item & { editedAt: number };

export type RefusalReason = 'invalid' | 'too-large' | 'full';
export type Refusal = Pick<Item, 'kind' | 'id'> & { reason: RefusalReason };

export type SyncRequest = {
	/** Account this planner belongs to, so that it can never end up in another one */
	user: string;
	/** The device's clock, in milliseconds */
	now: number;
	/** The `rev` the changes were made on top of: what this device showed; 0 for a new device */
	base: number;
	/** Send everything after this `rev`. The same as `base`, or further when asking for more. */
	since: number;
	changes: Change[];
};

export type SyncResponse = {
	/** To send as `since` next time */
	rev: number;
	/** There is more: ask again straight away */
	more: boolean;
	changes: Item[];
	refused: Refusal[];
};

export const limits = {
	/** Largest single item, in bytes of JSON */
	item: 100_000,
	/** Largest request, in bytes. Vercel stops at 4.5 MB. */
	request: 3_000_000,
	/** Most changes in one request */
	changes: 500,
	/** Everything in one account, in bytes of JSON. Browsers keep about 5 MB. */
	account: 4_000_000
};

export const bytes = (value: string) => new TextEncoder().encode(value).length;
