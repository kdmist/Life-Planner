import { flushSync } from 'svelte';
import { keyOf, splitKey, toItems, type Key } from '#lib/items.ts';
import { planner } from '#lib/store.svelte.ts';
import {
	bytes,
	limits,
	type Change,
	type Item,
	type Refusal,
	type SyncRequest,
	type SyncResponse
} from '#lib/sync-types.ts';

/** Room for what a request holds besides its changes */
const BATCH_BYTES = limits.request - 500_000;
/** The browser only finishes requests of a closing tab when they are smaller than this. */
const KEEPALIVE_BYTES = 60_000;
const RETRY = [5_000, 30_000, 300_000];
const AFTER_CHANGE = 2_000;
/** Clicking back and forth between windows syncs no more often than this. */
const FOCUS_PAUSE = 10_000;

class SignedOut extends Error {}

class Sync {
	/** `expired` means the person has to sign in again. */
	status = $state.raw<'ok' | 'offline' | 'failed' | 'expired'>('ok');
	refused = $state.raw<Refusal[]>([]);

	/** One sentence for the person, or nothing while all is well */
	message = $derived.by(() => {
		if (!planner.account) return '';
		if (this.status === 'expired') return 'Sign in again to keep syncing.';
		if (this.status === 'offline')
			return 'Offline. Your changes are kept here and will sync later.';
		if (this.status === 'failed') return 'Couldn’t sync. Your changes are kept here.';
		const reasons = new Set(this.refused.map((r) => r.reason));
		if (reasons.has('full'))
			return 'Your account is full. New items stay on this device until you delete something.';
		if (reasons.has('too-large'))
			return 'Something you wrote is too long to sync. It stays on this device.';
		if (reasons.size) return 'Some changes can’t be synced. They stay on this device.';
		return '';
	});

	#timer: ReturnType<typeof setTimeout> | undefined;
	#failures = 0;
	#last = 0;
	#running: Promise<void> | undefined;
	#again = false;

	/**
	 * Syncs now, after changes, and whenever the person comes back to this tab. Never on a
	 * clock: a forgotten tab would keep the database awake and use up its free hours.
	 */
	start() {
		planner.onunsent = () => this.#later(AFTER_CHANGE);
		const run = () => void this.run();
		const visibility = () => {
			if (document.visibilityState === 'visible') run();
			else this.#leave();
		};
		// Two windows next to each other are both visible all the time.
		const focus = () => {
			if (Date.now() - this.#last > FOCUS_PAUSE) run();
		};
		addEventListener('online', run);
		addEventListener('focus', focus);
		document.addEventListener('visibilitychange', visibility);
		run();
		return () => {
			clearTimeout(this.#timer);
			planner.onunsent = () => {};
			removeEventListener('online', run);
			removeEventListener('focus', focus);
			document.removeEventListener('visibilitychange', visibility);
		};
	}

	/** Sends what changed here and fetches what changed elsewhere. */
	async run() {
		if (this.#running) {
			this.#again = true;
			return this.#running;
		}
		this.#running = this.#run().finally(() => (this.#running = undefined));
		await this.#running;
		if (this.#again) {
			this.#again = false;
			await this.run();
		}
	}

	async #run() {
		clearTimeout(this.#timer);
		if (!planner.account) return;
		this.#last = Date.now();
		// One tab at a time
		const lock = navigator.locks
			? (task: () => Promise<void>) => navigator.locks.request('life-planner-sync', task)
			: (task: () => Promise<void>) => task();
		try {
			await lock(() => this.#exchange());
			this.status = 'ok';
			this.#failures = 0;
		} catch (error) {
			if (error instanceof SignedOut) {
				this.status = 'expired';
				return;
			}
			this.status = navigator.onLine ? 'failed' : 'offline';
			const wait = RETRY[Math.min(this.#failures++, RETRY.length - 1)];
			if (Object.keys(planner.sync.unsent).length) this.#later(wait);
		}
	}

	#later(ms: number) {
		clearTimeout(this.#timer);
		this.#timer = setTimeout(() => {
			// Coming back to the tab syncs anyway.
			if (document.visibilityState === 'visible') void this.run();
		}, ms);
	}

	async #exchange() {
		planner.refresh();
		const { account } = planner;
		if (!account) return;
		const sent = { ...planner.sync.unsent };
		const { batches, refused } = this.#pack(sent);
		const received = new Map<Key, Item>();
		const base = planner.sync.rev;
		let since = base;
		let more = false;
		do {
			const response = await post({
				user: account.id,
				now: Date.now(),
				base,
				since,
				changes: batches.shift() ?? []
			});
			for (const item of response.changes) received.set(keyOf(item), item);
			refused.push(...response.refused);
			since = response.rev;
			more = response.more;
		} while (more || batches.length);

		if (planner.account?.id !== account.id) return; // Signed out in the meantime
		// All at once, because a habit can arrive after the days it was done.
		planner.receive([...received.values()], sent, refused.map(keyOf), since);
		this.refused = refused;
	}

	/** Divides the changed items over requests that are not too large. */
	#pack(unsent: Record<Key, number>) {
		flushSync();
		const items = toItems(planner.data);
		const batches: Change[][] = [];
		const refused: Refusal[] = [];
		let size = Infinity;
		for (const [key, editedAt] of Object.entries(unsent) as [Key, number][]) {
			const json = items.get(key);
			const item = splitKey(key);
			const length = json ? bytes(json) : 0;
			if (length > limits.item) {
				refused.push({ ...item, reason: 'too-large' });
				continue;
			}
			if (size + length > BATCH_BYTES || batches.at(-1)?.length === limits.changes) {
				batches.push([]);
				size = 0;
			}
			batches.at(-1)!.push({ ...item, data: json ? JSON.parse(json) : null, editedAt });
			// The names of the fields around it take some room as well.
			size += length + key.length + 60;
		}
		return { batches, refused };
	}

	/** The tab is hidden or closing: send what is left without waiting for the answer. */
	#leave() {
		const { account, sync } = planner;
		if (!account || this.status === 'expired') return;
		const [changes] = this.#pack(sync.unsent).batches;
		if (!changes) return;
		const { rev } = sync;
		const request = { user: account.id, now: Date.now(), base: rev, since: rev, changes };
		if (bytes(JSON.stringify(request)) < KEEPALIVE_BYTES) post(request, true).catch(() => {});
	}
}

async function post(request: SyncRequest, keepalive = false): Promise<SyncResponse> {
	const response = await fetch('/api/sync', {
		method: 'POST',
		headers: { 'content-type': 'application/json' },
		body: JSON.stringify(request),
		keepalive
	});
	if (response.status === 401) throw new SignedOut();
	if (!response.ok) throw new Error(`Sync: ${response.status}`);
	return response.json();
}

export const sync = new Sync();
