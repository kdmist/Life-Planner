// Types and the sample data a first-time visitor sees.
// Sample dates are worked out from today, so a demo never looks stale.

import { addDays, dateKey, startOfWeek, toDate, type WeekStart } from '#lib/dates.ts';
import type { PlannerEvent } from '#lib/events.ts';
import type { IconName } from '#lib/icons.ts';

export type Hue = 'purple' | 'blue' | 'green' | 'orange' | 'pink' | 'red' | 'teal';

export const hues: Hue[] = ['purple', 'blue', 'green', 'teal', 'orange', 'red', 'pink'];

export const nav: { label: string; icon: IconName; href: string }[] = [
	{ label: 'Home', icon: 'home', href: '/' },
	{ label: 'Tasks', icon: 'tasks', href: '/tasks' },
	{ label: 'Calendar', icon: 'calendar', href: '/calendar' },
	{ label: 'Habits', icon: 'leaf', href: '/habits' },
	{ label: 'Goals', icon: 'target', href: '/goals' },
	{ label: 'Journal', icon: 'book', href: '/journal' },
	{ label: 'Notes', icon: 'note', href: '/notes' },
	{ label: 'Focus', icon: 'clock', href: '/focus' },
	{ label: 'Settings', icon: 'settings', href: '/settings' },
];

/** 1 = low, 2 = medium, 3 = high; left out = none */
export type Priority = 1 | 2 | 3;

export const priorities: Record<Priority, { label: string; hue: Hue }> = {
	3: { label: 'High', hue: 'red' },
	2: { label: 'Medium', hue: 'orange' },
	1: { label: 'Low', hue: 'blue' },
};

export type Tag = { name: string; hue: Hue };

/** Always offered; tags a person adds disappear again once no task uses them. */
export const standardTags: Tag[] = [
	{ name: 'Work', hue: 'blue' },
	{ name: 'Health', hue: 'green' },
	{ name: 'Personal', hue: 'purple' },
	{ name: 'Finance', hue: 'orange' },
];

export type Task = {
	id: string;
	text: string;
	/** Name of one of PlannerData.tags */
	tag: string;
	/** Day it is due, YYYY-MM-DD; left out for "some day" */
	due?: string;
	priority?: Priority;
	notes?: string;
	/** Day it was ticked off */
	doneOn?: string;
	/** Hidden from Today's Focus with "Clear done" */
	cleared?: boolean;
};

export type TaskDraft = Pick<Task, 'text' | 'tag' | 'due' | 'priority' | 'notes'>;

export type Habit = {
	id: string;
	name: string;
	icon: IconName;
	hue: Hue;
	/** Weekdays it is planned for, 0 = Sunday */
	days: number[];
	/** Days it was done */
	done: string[];
};

export type HabitDraft = Pick<Habit, 'name' | 'icon' | 'hue' | 'days'>;

export const everyDay = [0, 1, 2, 3, 4, 5, 6];

export type Milestone = { id: string; text: string; done: boolean };

/** A long-term goal. Its progress is the share of milestones that are done. */
export type Goal = {
	id: string;
	title: string;
	/** One line on what it means */
	sub: string;
	icon: IconName;
	hue: Hue;
	due?: string;
	milestones: Milestone[];
};

export type GoalDraft = Omit<Goal, 'id'>;

export const progress = ({ milestones }: Pick<Goal, 'milestones'>) =>
	milestones.length
		? Math.round((milestones.filter((m) => m.done).length / milestones.length) * 100)
		: 0;

export type WeekGoal = {
	id: string;
	title: string;
	pct: number;
	hue: Hue;
	/** A day in the week it belongs to */
	week: string;
	/** Id of the long-term goal it helps with */
	goal?: string;
};

export type WeekGoalDraft = Omit<WeekGoal, 'id' | 'week'>;

export type Scene = 'dusk' | 'violet' | 'night' | 'dawn';
export const scenes: Scene[] = ['dusk', 'violet', 'night', 'dawn'];

export type Mood = 'great' | 'good' | 'okay' | 'hard';

/** `scene` is the picture an entry gets on the homepage. */
export const moods: Record<Mood, { label: string; icon: IconName; hue: Hue; scene: Scene }> = {
	great: { label: 'Great', icon: 'great', hue: 'green', scene: 'dawn' },
	good: { label: 'Good', icon: 'good', hue: 'blue', scene: 'violet' },
	okay: { label: 'Okay', icon: 'okay', hue: 'orange', scene: 'dusk' },
	hard: { label: 'Hard', icon: 'hard', hue: 'pink', scene: 'night' },
};

export type Entry = { id: string; date: string; title: string; text: string; mood?: Mood };

export type Note = {
	id: string;
	title: string;
	text: string;
	hue?: Hue;
	pinned?: boolean;
	/** When it was last changed, in milliseconds */
	updated: number;
};

/** Both can be saved without a title; lists then show the first line. */
export const headline = ({ title, text }: { title: string; text: string }) =>
	title.trim() || text.trim().split('\n')[0];

/** A finished stretch of focus. */
export type Session = {
	id: string;
	day: string;
	/** When it ended, in minutes after midnight */
	at: number;
	minutes: number;
	/** Name of the task at that time */
	task?: string;
};

export type TimerMode = 'focus' | 'break';

export type Timer = {
	mode: TimerMode;
	/** Chosen length of each */
	minutes: Record<TimerMode, number>;
	/** Id of the task to focus on */
	task?: string;
	/** Set once started: `endsAt` while it runs, `left` while it is paused (all in milliseconds) */
	run?: { id: string; length: number; endsAt?: number; left?: number };
};

export type Settings = {
	name: string;
	avatar?: Hue;
	/** Small picture as a data: URL */
	photo?: string;
	weekStart: WeekStart;
	sky: Scene;
};

/** What a person fills the planner with; the timer and settings are kept apart from it. */
export type Content = {
	events: PlannerEvent[];
	tasks: Task[];
	tags: Tag[];
	habits: Habit[];
	goals: Goal[];
	weekGoals: WeekGoal[];
	journal: Entry[];
	notes: Note[];
	sessions: Session[];
};

export type PlannerData = Content & { timer: Timer; settings: Settings };

// [weekday, title, start hour, length in hours, colour] for four weeks that then start over
const eventCycle: [number, string, number, number, Hue][][] = [
	[
		[0, 'Gym', 7, 1, 'green'],
		[1, 'Dentist', 15, 1, 'teal'],
		[2, 'Plan Week', 9, 1, 'purple'],
		[3, 'Deep Work', 9, 3, 'purple'],
		[3, 'Lunch with Amina', 13, 1, 'orange'],
		[4, 'Work', 10, 2, 'blue'],
		[5, 'Family Time', 18, 3, 'orange'],
	],
	[
		[0, 'Study', 9, 2, 'pink'],
		[2, 'Content', 16, 1.5, 'red'],
		[3, 'Reading', 20, 1, 'red'],
		[4, 'Work', 10, 2, 'blue'],
	],
	[
		[0, 'Gym', 7, 1, 'green'],
		[2, 'Work', 9, 3, 'purple'],
		[3, 'Project', 10, 2, 'blue'],
		[4, 'Family Time', 18, 2, 'orange'],
	],
	[
		[0, 'Study', 9, 2, 'pink'],
		[2, 'Client Call', 11, 1, 'blue'],
		[3, 'Work', 9, 3, 'purple'],
		[4, 'Reading', 20, 1, 'red'],
		[5, 'Edit Video', 16, 2, 'teal'],
	],
];

function sampleEvents(today: string): PlannerEvent[] {
	const sunday = startOfWeek(today);
	const singles = Array.from({ length: 17 }, (_, i) => i - 8).flatMap((week) =>
		eventCycle[(week + 8) % 4].map(([weekday, title, hour, hours, hue]): PlannerEvent => ({
			id: `sample-${week}-${weekday}-${hour}`,
			title,
			date: addDays(sunday, week * 7 + weekday),
			start: hour * 60,
			end: (hour + hours) * 60,
			hue,
			repeat: 'none',
		}))
	);
	const monthStart = today.slice(0, 8) + '01';
	return [
		...singles,
		{
			id: 'sample-meeting',
			title: 'Team Meeting',
			date: addDays(sunday, -55),
			start: 600,
			end: 660,
			hue: 'blue',
			repeat: 'weekly',
			notes: 'Share progress, blockers and the plan for the week.',
		},
		{
			id: 'sample-meditate',
			title: 'Meditate',
			date: addDays(sunday, -51),
			start: 420,
			end: 450,
			hue: 'teal',
			repeat: 'weekly',
		},
		{
			id: 'sample-rent',
			title: 'Pay rent',
			date: dateKey(new Date(toDate(monthStart).getFullYear(), toDate(monthStart).getMonth() - 2, 1)),
			start: null,
			end: null,
			hue: 'orange',
			repeat: 'monthly',
		},
	];
}

function sampleTasks(today: string): Task[] {
	// text, tag, due in days (null = some day), priority, done how many days ago
	const list: [string, string, number | null, Priority?, number?][] = [
		['Finish project proposal', 'Work', 0, 3, 0],
		['Workout & gym', 'Health', 0, 2, 0],
		['Send invoice to client', 'Finance', -1, 3],
		['Read 20 pages book', 'Personal', 0],
		['Plan next week', 'Personal', 0],
		['Pay electricity bill', 'Finance', 0, 2],
		['Prepare slides', 'Work', 1, 2],
		['Buy groceries', 'Personal', 3],
		['Book health check', 'Health', 5, 1],
		['Renew passport', 'Personal', 8, 3],
		['Review savings plan', 'Finance', 10],
		['Learn to cook biryani', 'Personal', null],
		['Reply to Amina', 'Work', -1, undefined, 1],
		['Morning run', 'Health', -1, undefined, 1],
		['Fix kitchen tap', 'Personal', -3, 1, 2],
		['Update portfolio', 'Work', -4, 2, 4],
	];
	return list.map(([text, tag, inDays, priority, doneAgo], i) => ({
		id: `sample-task-${i}`,
		text,
		tag,
		due: inDays === null ? undefined : addDays(today, inDays),
		priority,
		notes: text === 'Prepare slides' ? 'Ten slides at most. Start with the results.' : undefined,
		doneOn: doneAgo === undefined ? undefined : addDays(today, -doneAgo),
	}));
}

function sampleHabits(today: string): Habit[] {
	// Every `gap`-th day was missed.
	const list: [string, IconName, Hue, number][] = [
		['Workout', 'dumbbell', 'green', 7],
		['Read', 'bookOpen', 'purple', 9],
		['Meditate', 'lotus', 'blue', 5],
		['No Social Media', 'ban', 'pink', 4],
		['Drink Water', 'droplet', 'blue', 11],
	];
	return list.map(([name, icon, hue, gap], n) => ({
		id: `sample-habit-${n}`,
		name,
		icon,
		hue,
		days: everyDay,
		done: Array.from({ length: 75 }, (_, i) => i)
			.filter((i) => i % gap !== gap - 2)
			.map((i) => addDays(today, -i)),
	}));
}

function sampleGoals(today: string): Goal[] {
	// The end of this year, or of the next one once this year is nearly over
	const year = toDate(today).getFullYear() + (toDate(today).getMonth() >= 9 ? 1 : 0);
	// title, one line, icon, colour, due, milestones, how many of them are done
	const list: [string, string, IconName, Hue, string, string[], number][] = [
		[
			'Career Growth', 'Improve skills & get promoted', 'user', 'purple', '12-31',
			['Finish the TypeScript course', 'Lead one project', 'Give a talk to the team', 'Get feedback from my manager', 'Ask for the promotion'],
			4,
		],
		[
			'Health & Fitness', 'Stay fit and healthy', 'heart', 'green', '12-31',
			['Work out three times a week', 'Run 5 km without stopping', 'Sleep before 11 for a month', 'Run 10 km', 'Finish a half marathon'],
			3,
		],
		[
			'Financial Freedom', 'Save and invest', 'wallet', 'orange', '12-31',
			['Write down every expense', 'Pay off the credit card', 'Save three months of costs', 'Open an investment account', 'Invest every month'],
			2,
		],
		[
			'Personal Development', 'Read 20 books', 'gem', 'blue', '12-31',
			['Read 4 books', 'Read 8 books', 'Read 12 books', 'Read 16 books', 'Read 20 books'],
			1,
		],
	];
	return list.map(([title, sub, icon, hue, due, steps, done], n) => ({
		id: `sample-goal-${n}`,
		title,
		sub,
		icon,
		hue,
		due: `${year}-${due}`,
		milestones: steps.map((text, i) => ({ id: `sample-step-${n}-${i}`, text, done: i < done })),
	}));
}

function sampleWeekGoals(today: string): WeekGoal[] {
	// weeks ago, title, percent, colour, which long-term goal
	const list: [number, string, number, Hue, number][] = [
		[0, 'Finish project proposal', 80, 'purple', 0],
		[0, 'Workout 5 days', 60, 'green', 1],
		[0, 'Read 1 book', 40, 'blue', 3],
		[0, 'Save money', 20, 'orange', 2],
		[1, 'Outline the proposal', 100, 'purple', 0],
		[1, 'Workout 4 days', 100, 'green', 1],
		[1, 'Cook at home all week', 70, 'orange', 2],
	];
	return list.map(([weeksAgo, title, pct, hue, goal], i) => ({
		id: `sample-week-goal-${i}`,
		title,
		pct,
		hue,
		week: addDays(startOfWeek(today), 3 - weeksAgo * 7),
		goal: `sample-goal-${goal}`,
	}));
}

function sampleJournal(today: string): Entry[] {
	const list: [number, Mood, string, string][] = [
		[0, 'great', 'Gratitude', "Today I'm grateful for good health, great people, and new opportunities."],
		[1, 'good', 'Progress', 'Completed 3 tasks and stayed consistent with my habits.'],
		[2, 'okay', 'Reflection', 'Learned to be patient and trust the process.'],
		[4, 'hard', 'A slow day', 'Slept badly and nothing went to plan. Went for a walk in the evening, and that helped more than pushing on.'],
		[6, 'great', 'First 5 km', 'Ran the whole way without stopping! The last kilometre was tough, but the view from the hill made up for it.'],
		[9, 'good', 'Dinner with family', 'Everyone was there for once. We should do this every month.'],
		[13, 'okay', 'Saying no', 'Turned down an extra project. It felt uncomfortable, but my week finally has room to breathe.'],
		[18, 'good', 'New routine', 'Phone stays out of the bedroom from now on. Read 30 pages instead of scrolling.'],
		[25, 'great', 'Good news', 'The client loved the first draft.'],
	];
	return list.map(([daysAgo, mood, title, text]) => ({
		id: `sample-entry-${daysAgo}`,
		date: addDays(today, -daysAgo),
		title,
		text,
		mood,
	}));
}

function sampleNotes(today: string): Note[] {
	const list: [string, string, Hue?, boolean?][] = [
		['', 'Be consistent.', 'purple', true],
		['', 'Small steps create big changes.', undefined, true],
		['', 'Focus on what matters.', undefined, true],
		['', 'You got this! 💪', 'green', true],
		['Books to read', 'Atomic Habits\nDeep Work\nThe Psychology of Money\nEssentialism', 'blue'],
		['Gift ideas', 'Mum: a proper garden chair\nAmina: concert tickets\nDad: that history book he keeps mentioning', 'pink'],
		['Weekend trip', 'Leave early on Saturday, before the traffic.\n\nBring the good camera, water and a jacket. It gets cold up there.', 'teal'],
		['Questions for my manager', 'What would make the biggest difference this quarter?\nWhat should I stop doing?', 'orange'],
	];
	const noon = toDate(today).getTime() - 12 * 36e5;
	return list.map(([title, text, hue, pinned], i) => ({
		id: `sample-note-${i}`,
		title,
		text,
		hue,
		pinned,
		updated: noon - i * 20 * 36e5,
	}));
}

function sampleSessions(today: string): Session[] {
	// Minutes of focus per day, going back from today
	const days = [
		[45, 27], [50, 25], [25, 25, 25], [], [60], [45, 25], [25, 50, 25], [25], [50, 50], [],
		[25, 25], [60, 45], [45], [25, 25, 25], [], [50], [25, 45], [60, 25], [25, 25], [45, 45],
	];
	const tasks = ['Finish project proposal', 'Read 20 pages book', undefined];
	return days.flatMap((list, daysAgo) =>
		list.map((minutes, i) => ({
			id: `sample-session-${daysAgo}-${i}`,
			day: addDays(today, -daysAgo),
			at: 570 + i * 95,
			minutes,
			task: tasks[(daysAgo + i) % tasks.length],
		}))
	);
}

export const emptyContent = (): Content => ({
	events: [],
	tasks: [],
	tags: standardTags,
	habits: [],
	goals: [],
	weekGoals: [],
	journal: [],
	notes: [],
	sessions: [],
});

export const sampleContent = (today: string): Content => ({
	events: sampleEvents(today),
	tasks: sampleTasks(today),
	tags: standardTags,
	habits: sampleHabits(today),
	goals: sampleGoals(today),
	weekGoals: sampleWeekGoals(today),
	journal: sampleJournal(today),
	notes: sampleNotes(today),
	sessions: sampleSessions(today),
});

export const newTimer = (): Timer => ({ mode: 'focus', minutes: { focus: 25, break: 5 } });

export const defaultSettings: Settings = { name: '', weekStart: 0, sky: 'dusk' };
