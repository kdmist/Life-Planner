import { expect, test } from 'vitest';
import { applyItems, diff, ownItems, sortById, toItems, type Syncable } from '#lib/items.ts';
import { defaultSettings, emptyContent, sampleContent } from '#lib/planner.ts';

const sample = (): Syncable =>
	structuredClone({ ...sampleContent('2026-12-23'), settings: { ...defaultSettings } });
const empty = (): Syncable =>
	structuredClone({ ...emptyContent(), settings: { ...defaultSettings } });
const plain = (data: Syncable) => JSON.parse(JSON.stringify(data));

test('a planner turned into items and back is the same', () => {
	const data = empty();
	applyItems(data, diff(new Map(), toItems(sample())));
	expect(plain(data)).toEqual(plain(sample()));
});

test('blank notes are not items', () => {
	const data = empty();
	data.notes.push({ id: 'a', title: ' ', text: '', updated: 1 });
	expect([...toItems(data).keys()]).toEqual(['settings|settings']);
});

test('updates in place and removes fields that are gone', () => {
	const data = sample();
	const task = data.tasks[0];
	applyItems(data, [{ kind: 'task', id: task.id, data: { text: 'New', tag: 'Work' } }]);
	expect(data.tasks[0]).toBe(task);
	expect(task).toEqual({ id: task.id, text: 'New', tag: 'Work' });
});

test('days of a habit survive an edit of that habit, and days of an unknown one are ignored', () => {
	const data = empty();
	const habit = { name: 'Run', icon: 'leaf', hue: 'green', days: [1] };
	applyItems(data, [
		{ kind: 'habitDay', id: 'h1:2026-12-01', data: {} },
		{ kind: 'habitDay', id: 'other:2026-12-01', data: {} },
		{ kind: 'habit', id: 'h1', data: habit }
	]);
	applyItems(data, [{ kind: 'habit', id: 'h1', data: { ...habit, name: 'Walk' } }]);
	expect(data.habits).toEqual([{ id: 'h1', ...habit, name: 'Walk', done: ['2026-12-01'] }]);
});

test('finds what a person added themselves', () => {
	const data = sample();
	data.tags.push({ name: 'Garden', hue: 'teal' }, { name: 'Demo only', hue: 'red' });
	data.tasks[0].tag = 'Demo only';
	data.tasks.push({ id: 'mine', text: 'Water plants', tag: 'Garden' });
	data.weekGoals.push({ id: 'w', title: 'x', pct: 0, hue: 'red', week: '2026-12-23', goal: 'sample-goal-0' });
	expect(ownItems(data).map((i) => i.id).sort()).toEqual(['Garden', 'mine', 'w']);
	expect(ownItems(data).find((i) => i.id === 'w')!.data).not.toHaveProperty('goal');
	expect(ownItems(sample())).toEqual([]);
});

test('sorting keeps the standard tags first', () => {
	const data = empty();
	data.tags = [{ name: 'Zoo', hue: 'red' }, ...data.tags, { name: 'Art', hue: 'red' }];
	sortById(data);
	expect(data.tags.map((t) => t.name)).toEqual(['Work', 'Health', 'Personal', 'Finance', 'Art', 'Zoo']);
});
