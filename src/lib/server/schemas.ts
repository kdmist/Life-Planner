import * as v from 'valibot';
import type { PlannerEvent } from '#lib/events.ts';
import { icons, type IconName } from '#lib/icons.ts';
import {
	hues,
	moods,
	scenes,
	type Entry,
	type Goal,
	type Habit,
	type Mood,
	type Note,
	type Session,
	type Settings,
	type Tag,
	type Task,
	type WeekGoal
} from '#lib/planner.ts';
import type { Kind } from '#lib/sync-types.ts';

// Postgres refuses half an emoji and the zero character, so those are taken out.
const text = v.pipe(
	v.string(),
	v.transform((s) => s.toWellFormed().replaceAll('\0', ''))
);
const id = v.pipe(v.string(), v.regex(/^[\w-]{1,60}$/));
const day = v.pipe(v.string(), v.isoDate());
const flag = v.optional(v.boolean());
const hue = v.picklist(hues);
const icon = v.picklist(Object.keys(icons) as IconName[]);
const between = (min: number, max: number) => v.pipe(v.number(), v.minValue(min), v.maxValue(max));
const minutesOfDay = between(0, 24 * 60);

/** What each kind of item may hold. Anything else in it is dropped. */
export const schemas = {
	event: v.object({
		title: text,
		date: day,
		start: v.nullable(minutesOfDay),
		end: v.nullable(minutesOfDay),
		hue,
		repeat: v.picklist(['none', 'daily', 'weekly', 'monthly']),
		until: v.optional(day),
		skip: v.optional(v.array(day)),
		notes: v.optional(text)
	}) satisfies Holds<Omit<PlannerEvent, 'id'>>,
	task: v.object({
		text,
		tag: text,
		due: v.optional(day),
		priority: v.optional(v.picklist([1, 2, 3])),
		notes: v.optional(text),
		doneOn: v.optional(day),
		cleared: flag
	}) satisfies Holds<Omit<Task, 'id'>>,
	tag: v.object({ hue }) satisfies Holds<Omit<Tag, 'name'>>,
	habit: v.object({
		name: text,
		icon,
		hue,
		days: v.pipe(v.array(v.pipe(between(0, 6), v.integer())), v.maxLength(7))
	}) satisfies Holds<Omit<Habit, 'id' | 'done'>>,
	habitDay: v.object({}),
	goal: v.object({
		title: text,
		sub: text,
		icon,
		hue,
		due: v.optional(day),
		milestones: v.array(v.object({ id, text, done: v.boolean() }))
	}) satisfies Holds<Omit<Goal, 'id'>>,
	weekGoal: v.object({
		title: text,
		pct: between(0, 100),
		hue,
		week: day,
		goal: v.optional(id)
	}) satisfies Holds<Omit<WeekGoal, 'id'>>,
	entry: v.object({
		date: day,
		title: text,
		text,
		mood: v.optional(v.picklist(Object.keys(moods) as Mood[]))
	}) satisfies Holds<Omit<Entry, 'id'>>,
	note: v.object({
		title: text,
		text,
		hue: v.optional(hue),
		pinned: flag,
		updated: v.number()
	}) satisfies Holds<Omit<Note, 'id'>>,
	session: v.object({
		day,
		at: minutesOfDay,
		minutes: between(0, 24 * 60),
		task: v.optional(text)
	}) satisfies Holds<Omit<Session, 'id'>>,
	settings: v.object({
		name: text,
		avatar: v.optional(hue),
		// Only a picture made by the app itself, never an address on another site
		photo: v.optional(v.pipe(v.string(), v.regex(/^data:image\/(webp|png|jpeg);base64,[\w+/=]+$/))),
		weekStart: v.picklist([0, 1]),
		sky: v.picklist(scenes)
	}) satisfies Holds<Settings>
} satisfies Record<Kind, v.GenericSchema<object>>;

/** A schema with exactly the fields of T: forgetting one here would lose it on the server. */
type Holds<T> = v.GenericSchema<unknown, T> & { entries: Record<keyof T, unknown> };

const ids: Partial<Record<Kind, v.GenericSchema<string>>> = {
	tag: v.pipe(v.string(), v.minLength(1), v.maxLength(60), v.check((s) => s.isWellFormed() && !s.includes('\0'))),
	habitDay: v.pipe(v.string(), v.regex(/^[\w-]{1,60}:\d{4}-\d\d-\d\d$/)),
	settings: v.literal('settings')
};

export const isId = (kind: Kind, value: string) => v.is(ids[kind] ?? id, value);
