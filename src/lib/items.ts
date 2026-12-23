import {
	standardTags,
	type Content,
	type Habit,
	type Settings,
	type Tag,
	type Task
} from '#lib/planner.ts';
import type { Item, Kind } from '#lib/sync-types.ts';

// Syncing and Undo look at the planner as a flat set of items. These functions
// turn the planner into items and put changed items back into it.

export type Syncable = Content & { settings: Settings };

/** `kind|id` */
export type Key = `${Kind}|${string}`;

/** Every item with its data as JSON */
export type Items = Map<Key, string>;

/** Lists where one entry is one item */
const lists = {
	event: 'events',
	task: 'tasks',
	habit: 'habits',
	goal: 'goals',
	weekGoal: 'weekGoals',
	plan: 'plans',
	review: 'reviews',
	entry: 'journal',
	note: 'notes',
	session: 'sessions',
	transaction: 'transactions',
	budget: 'budgets',
	debt: 'debts',
	saving: 'savings',
	investment: 'investments',
	study: 'studies'
} as const satisfies Partial<Record<Kind, keyof Content>>;
type ListKind = keyof typeof lists;
const listKinds = Object.keys(lists) as ListKind[];

type Entry = { id: string };

export const keyOf = ({ kind, id }: Pick<Item, 'kind' | 'id'>): Key => `${kind}|${id}`;

export const splitKey = (key: Key) => {
	const at = key.indexOf('|');
	return { kind: key.slice(0, at) as Kind, id: key.slice(at + 1) };
};

export const isBlank = (item: { title: string; text: string }) =>
	!item.title.trim() && !item.text.trim();

const isStandard = (name: string) => standardTags.some((tag) => tag.name === name);

export function toItems(data: Syncable): Items {
	const items: Items = new Map();
	for (const kind of listKinds) {
		for (const entry of data[lists[kind]]) {
			// Notes and entries that were never written are not saved.
			if ((kind === 'note' || kind === 'entry') && isBlank(entry as never)) continue;
			const { id, ...rest } = entry;
			if (kind === 'habit') {
				const { done, ...habit } = rest as Omit<Habit, 'id'>;
				items.set(`habit|${id}`, JSON.stringify(habit));
				// Each day is an item of its own, so two devices can tick different days.
				for (const day of done) items.set(`habitDay|${id}:${day}`, '{}');
			} else items.set(`${kind}|${id}`, JSON.stringify(rest));
		}
	}
	for (const { name, ...tag } of data.tags) {
		if (!isStandard(name)) items.set(`tag|${name}`, JSON.stringify(tag));
	}
	items.set('settings|settings', JSON.stringify(data.settings));
	return items;
}

/** The items that differ, as they are in `next`. */
export function diff(before: Items, next: Items): Item[] {
	const changed: Item[] = [];
	for (const [key, json] of next) {
		if (before.get(key) !== json) changed.push({ ...splitKey(key), data: JSON.parse(json) });
	}
	for (const key of before.keys()) {
		if (!next.has(key)) changed.push({ ...splitKey(key), data: null });
	}
	return changed;
}

/** Makes `target` hold exactly what is in `data`, apart from the fields in `keep`. */
function overwrite(target: object, data: object, keep: string[] = []) {
	for (const field of Object.keys(target)) {
		if (!(field in data) && !keep.includes(field)) delete target[field as never];
	}
	Object.assign(target, data);
}

/**
 * Puts changed items into the planner. What is already there is updated in place,
 * because open editors hold on to it. New items go at the end of their list.
 */
export function applyItems(data: Syncable, items: Item[]) {
	const of = (kind: Kind) => items.filter((item) => item.kind === kind);

	for (const kind of listKinds) {
		const changes = of(kind);
		if (!changes.length) continue;
		const list = data[lists[kind]] as Entry[];
		const known = new Map(list.map((entry) => [entry.id, entry]));
		const gone = new Set<string>();
		const added: Entry[] = [];
		for (const { id, data: value } of changes) {
			const entry = known.get(id);
			if (!value) gone.add(id);
			else if (entry) overwrite(entry, value, ['id', 'done']);
			else added.push({ id, ...value, ...(kind === 'habit' && { done: [] }) });
		}
		if (added.length || list.some((entry) => gone.has(entry.id))) {
			const left = [...list.filter((entry) => !gone.has(entry.id)), ...added];
			Object.assign(data, { [lists[kind]]: left });
		}
	}

	const days = new Map<string, Set<string>>();
	for (const { id, data: value } of of('habitDay')) {
		const at = id.lastIndexOf(':');
		const habit = id.slice(0, at);
		const done =
			days.get(habit) ?? new Set(data.habits.find((h) => h.id === habit)?.done ?? []);
		if (value) done.add(id.slice(at + 1));
		else done.delete(id.slice(at + 1));
		days.set(habit, done);
	}
	for (const habit of data.habits) {
		const done = days.get(habit.id);
		if (done) habit.done = [...done];
	}

	const tags = new Map(data.tags.map((tag) => [tag.name, tag]));
	for (const { id: name, data: value } of of('tag')) {
		if (value) tags.set(name, { name, ...(value as Omit<Tag, 'name'>) });
		else if (!isStandard(name)) tags.delete(name);
	}
	if (of('tag').length) data.tags = [...tags.values()];

	const settings = of('settings')[0]?.data;
	if (settings) overwrite(data.settings, settings);
}

/** Ids start with the time they were made, so this is the order things were added in. */
export function sortById(data: Syncable) {
	for (const kind of listKinds) {
		const list = data[lists[kind]] as Entry[];
		const sorted = list.toSorted((a, b) => (a.id < b.id ? -1 : 1));
		if (sorted.some((entry, i) => entry.id !== list[i].id)) {
			Object.assign(data, { [lists[kind]]: sorted });
		}
	}
	const own = data.tags.filter((tag) => !isStandard(tag.name));
	own.sort((a, b) => a.name.localeCompare(b.name));
	data.tags = [...data.tags.filter((tag) => isStandard(tag.name)), ...own];
}

/** Gives a tag back to tasks that use one another device just removed. */
export function restoreTags(data: Syncable) {
	const names = new Set(data.tags.map((tag) => tag.name));
	for (const { tag: name } of data.tasks) {
		if (names.has(name)) continue;
		names.add(name);
		data.tags.push({ name, hue: 'purple' });
	}
}

const isSample = ({ kind, id }: Pick<Item, 'kind' | 'id'>) =>
	kind !== 'tag' && id.startsWith('sample-');

/** What a person added to this planner, with or without the demo items. */
export function ownItems(data: Syncable, withDemo = false): Item[] {
	const items = diff(new Map(), toItems(data)).filter((item) => item.kind !== 'settings');
	if (withDemo) return items;
	const own = items.filter((item) => !isSample(item));
	const used = new Set(own.flatMap(({ kind, data }) => (kind === 'task' ? (data as Task).tag : [])));
	return own
		.filter(({ kind, id }) => kind !== 'tag' || used.has(id))
		.map((item) => {
			const { goal, ...rest } = item.data as { goal?: string };
			return item.kind === 'weekGoal' && goal?.startsWith('sample-') ? { ...item, data: rest } : item;
		});
}
