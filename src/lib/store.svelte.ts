import { browser } from '$app/env';
import {
	addDays,
	dateKey,
	daysBetween,
	formatDay,
	formatMinutes,
	relativeDay,
	sameWeek,
	startOfWeek
} from '#lib/dates.ts';
import { occurrencesOn, type EventDraft, type Occurrence, type Scope } from '#lib/events.ts';
import { isPlanned } from '#lib/habits.ts';
import {
	applyItems,
	diff,
	isBlank,
	keyOf,
	ownItems,
	restoreTags,
	sortById,
	toItems,
	type Items,
	type Key
} from '#lib/items.ts';
import {
	defaultSettings,
	emptyContent,
	everyDay,
	newTimer,
	sampleBudgets,
	sampleContent,
	standardTags,
	type Budget,
	type BudgetDraft,
	type Content,
	type Debt,
	type DebtDraft,
	type Goal,
	type GoalDraft,
	type Habit,
	type HabitDraft,
	type Investment,
	type InvestmentDraft,
	type Milestone,
	type PlannerData,
	type Outcome,
	type Parked,
	type Plan,
	type PlanDraft,
	type Review,
	type ReviewDraft,
	type Saving,
	type SavingDraft,
	type Session,
	type Study,
	type StudyDraft,
	type Tag,
	type Task,
	type TaskDraft,
	type TimerMode,
	type Topic,
	type Transaction,
	type TransactionDraft,
	type WeekGoal,
	type WeekGoalDraft
} from '#lib/planner.ts';
import type { Item } from '#lib/sync-types.ts';
import { flushSync } from 'svelte';

const KEY = 'life-planner:v1';
/** Who is signed in on this browser */
const ACCOUNT_KEY = 'life-planner:account';

export type Account = {
	id: string;
	name: string;
	email: string;
	/** Still has to be asked whether to add what was in this browser */
	ask?: boolean;
	/** First sign-in ever, not synced yet */
	isNew?: boolean;
};

/** What this browser knows about syncing, saved together with the planner. */
type SyncState = {
	/** The last change seen from the server */
	rev: number;
	/** Items changed here and not sent yet, with the time they were changed */
	unsent: Record<Key, number>;
};

const keyFor = (account: Account | null) => (account ? `${KEY}:${account.id}` : KEY);

let lastTime = 0;
/** The time in milliseconds, but never the same one twice */
const uniqueTime = () => (lastTime = Math.max(Date.now(), lastTime + 1));

/** Starts with the time, so sorting by id gives the order in which things were added. */
export const newId = () => uniqueTime().toString(36) + Math.random().toString(36).slice(2, 8);

/** Highest priority first; tasks that are equal keep their order. */
export const byPriority = (a: Task, b: Task) => (b.priority ?? 0) - (a.priority ?? 0);

function read(key: string) {
	try {
		return JSON.parse(localStorage.getItem(key) ?? 'null');
	} catch {
		return null; // Storage is blocked, or what was saved is not readable.
	}
}

/** A planner without an account starts with the demo; an account starts empty. */
function load(today: string, account: Account | null): PlannerData & { sync: SyncState } {
	const saved = read(keyFor(account));
	const data = {
		...(account ? emptyContent() : sampleContent(today)),
		timer: newTimer(),
		settings: defaultSettings,
		sync: { rev: 0, unsent: {} },
		...saved
	};
	upgrade(data, today, !saved || !('budgets' in saved));
	return data;
}

/** Fills in what earlier versions did not save yet. */
function upgrade(data: PlannerData, today: string, firstMoney: boolean) {
	data.settings = { ...defaultSettings, ...data.settings };
	// Finances and study came later: a planner saved before has none of these lists.
	const lists = ['transactions', 'budgets', 'debts', 'savings', 'investments', 'studies', 'plans', 'reviews'] as const;
	for (const list of lists) data[list] ??= [];
	// Spending categories to start with, so the first expense has somewhere to go.
	if (firstMoney && !data.budgets.length) data.budgets = sampleBudgets();
	data.habits = data.habits.map((h) => ({ ...h, id: h.id ?? newId(), days: h.days ?? everyDay }));
	data.weekGoals = data.weekGoals.map((g) => ({
		...g,
		id: g.id ?? newId(),
		week: g.week ?? today
	}));
	data.notes = data.notes.map((n: string | Content['notes'][number], i) =>
		typeof n === 'string' ? { id: newId(), title: '', text: n, updated: Date.now() - i } : n
	);
}

/** Everything a person filled in, without the notes and entries that are still blank. */
const contentOf = ({ timer: _timer, settings: _settings, ...content }: PlannerData): Content => ({
	...content,
	journal: content.journal.filter((e) => !isBlank(e)),
	notes: content.notes.filter((n) => !isBlank(n))
});

let audio: AudioContext | undefined;

/** Two soft notes when the timer ends. */
function chime() {
	if (audio?.state !== 'running') return;
	for (const [i, pitch] of [660, 880].entries()) {
		const at = audio.currentTime + i * 0.25;
		const note = audio.createOscillator();
		const volume = audio.createGain();
		note.frequency.value = pitch;
		volume.gain.setValueAtTime(0.2, at);
		volume.gain.exponentialRampToValueAtTime(0.001, at + 0.8);
		note.connect(volume).connect(audio.destination);
		note.start(at);
		note.stop(at + 0.8);
	}
}

const split = ({ sync, ...data }: PlannerData & { sync: SyncState }) => ({ data, sync });

class Planner {
	now = $state.raw(new Date());
	today = $derived(dateKey(this.now));

	account = $state.raw<Account | null>(read(ACCOUNT_KEY));

	#loaded = load(dateKey(new Date()), this.account);
	data = $state<PlannerData>(split(this.#loaded).data);
	sync = $state.raw<SyncState>(this.#loaded.sync);

	/** Set by the part that syncs: something was changed that has to be sent */
	onunsent = () => {};

	/** The time in milliseconds, kept up to date while the timer runs */
	clock = $state.raw(Date.now());

	toast = $state.raw<{ message: string; undo?: () => void } | null>(null);
	#toastTimer: ReturnType<typeof setTimeout> | undefined;

	/** Due today or late, plus what was ticked off today. Most important first. */
	focus = $derived(
		this.data.tasks
			.filter((t) => (t.doneOn ? t.doneOn === this.today && !t.cleared : this.isDue(t)))
			.sort(byPriority)
	);

	weekStart = $derived(this.data.settings.weekStart);

	/** Pinned first, then the ones changed last. */
	notes = $derived(
		this.data.notes.toSorted(
			(a, b) => Number(!!b.pinned) - Number(!!a.pinned) || b.updated - a.updated
		)
	);

	/** Newest first, also within a day */
	journal = $derived(
		this.data.journal.toReversed().sort((a, b) => b.date.localeCompare(a.date))
	);

	/** Milliseconds left on the timer */
	timeLeft = $derived.by(() => {
		const { mode, minutes, run } = this.data.timer;
		if (!run) return minutes[mode] * 60_000;
		return Math.max(0, run.endsAt ? run.endsAt - this.clock : (run.left ?? 0));
	});

	/** The sample data as it was loaded, to tell whether anything was changed. */
	#sample = JSON.stringify(sampleContent(dateKey(new Date())));

	/** The items as they were at the last save, to find what was changed since. */
	#items: Items = toItems(this.data);
	/** What was saved last */
	#json = this.#serialize();
	#warned = false;

	constructor() {
		if (!browser) return;
		setInterval(() => (this.now = new Date()), 20_000);
		setInterval(() => this.#tick(), 500);

		// Another tab changed something, signed in or signed out: show it here too.
		addEventListener('storage', (e) => {
			if (e.key === ACCOUNT_KEY) this.#open(read(ACCOUNT_KEY));
			else if (e.key === keyFor(this.account)) this.refresh();
		});

		$effect.root(() => {
			$effect(() => this.#save());
		});
	}

	/** Saves the planner, if anything changed, and remembers what has to be sent. */
	#save() {
		if (this.account) {
			const items = toItems(this.data);
			const changed = diff(this.#items, items);
			this.#items = items;
			if (changed.length) {
				const at = uniqueTime();
				const times = Object.fromEntries(changed.map((item) => [keyOf(item), at]));
				this.sync = { ...this.sync, unsent: { ...this.sync.unsent, ...times } };
				this.onunsent();
			}
		}
		const json = this.#serialize();
		if (json === this.#json) return;
		this.#json = json;
		try {
			localStorage.setItem(keyFor(this.account), json);
			this.#warned = false;
		} catch {
			// Keep working in memory, but say so.
			if (this.#warned) return;
			this.#warned = true;
			this.#notify({
				message: 'This browser has no room left. New changes are lost when you close this tab.'
			});
		}
	}

	#serialize() {
		const { timer, settings } = this.data;
		const content = contentOf(this.data);
		if (this.account) return JSON.stringify({ ...content, timer, settings, sync: this.sync });
		// Untouched sample data is not saved, so it keeps moving along with today's date.
		const untouched = JSON.stringify(content) === this.#sample;
		return JSON.stringify({ ...(untouched ? {} : content), timer, settings });
	}

	/** Shows the planner of an account, or the one without an account. */
	#open(account: Account | null) {
		this.account = account;
		const { data, sync } = split(load(this.today, account));
		this.data = data;
		this.sync = sync;
		this.#items = toItems(this.data);
		this.#json = this.#serialize();
	}

	/** Takes over what another tab saved, if that is newer than what is shown here. */
	refresh() {
		flushSync();
		let saved: string | null = null;
		try {
			saved = localStorage.getItem(keyFor(this.account));
		} catch {
			return;
		}
		if (saved !== null && saved !== this.#json) this.#open(this.account);
	}

	#setAccount(account: Account | null) {
		this.account = account;
		try {
			if (account) localStorage.setItem(ACCOUNT_KEY, JSON.stringify(account));
			else localStorage.removeItem(ACCOUNT_KEY);
		} catch {
			// Then the person has to sign in again next time.
		}
	}

	signIn({ id, name, email }: Pick<Account, 'id' | 'name' | 'email'>) {
		flushSync();
		const before = this.account;
		// Someone else was signed in here: only keep their planner when it still has to be sent.
		if (before && before.id !== id && !Object.keys(this.sync.unsent).length) {
			localStorage.removeItem(keyFor(before));
		}
		const same = before?.id === id;
		this.#setAccount(
			same ? { ...before, name, email } : { id, name, email, ask: this.browserItems().length > 0, isNew: true }
		);
		if (!same) this.#open(this.account);
	}

	/** Takes the account's planner out of this browser. */
	signOut() {
		if (!this.account) return;
		flushSync();
		localStorage.removeItem(keyFor(this.account));
		this.#setAccount(null);
		this.toast = null;
		this.#open(null);
	}

	/** What was added to the planner of this browser before signing in */
	browserItems(withDemo = false) {
		const saved = read(KEY);
		// Without content, nothing in the demo was touched.
		return saved?.tasks ? ownItems(load(this.today, null), withDemo) : [];
	}

	/** Answers whether to add what was in this browser to the account. */
	addBrowserItems(answer: 'add' | 'add-with-demo' | 'leave') {
		if (!this.account) return;
		if (answer !== 'leave') {
			const items = this.browserItems(answer === 'add-with-demo').filter(
				(item) => !this.#items.has(keyOf(item))
			);
			applyItems(this.data, items);
			restoreTags(this.data);
			sortById(this.data);
			const { timer, settings } = load(this.today, null);
			localStorage.setItem(KEY, JSON.stringify({ timer, settings }));
			this.#notify({ message: 'Added to your account' });
		}
		this.#setAccount({ ...this.account, ask: false });
	}

	/** Puts in what the server sent. `sent` are the items that were on their way to it. */
	receive(items: Item[], sent: SyncState['unsent'], refused: Key[], rev: number) {
		flushSync();
		const unsent = { ...this.sync.unsent };
		// Changed again in the meantime: that is newer than what the server knows.
		const fresh = items.filter((item) => {
			const key = keyOf(item);
			return !(key in unsent) || unsent[key] === sent[key];
		});
		for (const key of Object.keys(sent) as Key[]) {
			if (unsent[key] === sent[key] && !refused.includes(key)) delete unsent[key];
		}
		if (fresh.length) {
			applyItems(this.data, fresh);
			restoreTags(this.data);
			sortById(this.data);
			this.#items = toItems(this.data);
		}
		this.sync = { rev, unsent };
		if (this.account?.isNew) this.#welcome(rev);
		this.#save();
	}

	/** After the first sync: an account that never had anything takes over this browser's settings. */
	#welcome(rev: number) {
		const { isNew: _isNew, ...account } = this.account!;
		this.#setAccount(account);
		if (rev) return;
		const { settings } = load(this.today, null);
		this.data.settings = {
			...settings,
			name: settings.name || (account.name.split(' ')[0] ?? '').slice(0, 40)
		};
	}

	/** The saved version of something opened earlier. If it was deleted elsewhere, saving brings it back. */
	#current<T extends { id: string }>(list: T[], item: T): T {
		const found = list.find((entry) => entry.id === item.id);
		if (found) return found;
		list.push($state.snapshot(item) as T);
		return list.at(-1)!;
	}

	eventsOn(day: string) {
		return occurrencesOn(this.data.events, day);
	}

	tasksDue(day: string) {
		return this.data.tasks.filter((t) => t.due === day);
	}

	isDue = (task: Task) => !!task.due && task.due <= this.today;
	isLate = (task: Task) => !task.doneOn && !!task.due && task.due < this.today;

	tagHue(name: string) {
		return this.data.tags.find((t) => t.name === name)?.hue ?? 'purple';
	}

	/** `newTag` is a tag typed in the form that does not exist yet. */
	addTask(draft: TaskDraft, newTag?: Tag) {
		const id = newId();
		this.#change(`Added “${draft.text}”`, () => {
			if (newTag) this.data.tags.push(newTag);
			this.data.tasks.push({ ...draft, id });
		});
		return id;
	}

	editTask(task: Task, draft: TaskDraft, newTag?: Tag) {
		this.#change('Task saved', () => {
			if (newTag) this.data.tags.push(newTag);
			Object.assign(this.#current(this.data.tasks, task), draft);
			this.#dropUnusedTags();
		});
	}

	toggleTask(task: Task) {
		this.#change(task.doneOn ? `“${task.text}” is open again` : `Done: “${task.text}”`, () => {
			task.doneOn = task.doneOn ? undefined : this.today;
			task.cleared = false;
		});
	}

	deleteTasks(tasks: Task[]) {
		const ids = new Set(tasks.map((t) => t.id));
		const what = tasks.length === 1 ? `“${tasks[0].text}”` : `${tasks.length} tasks`;
		this.#change(`Deleted ${what}`, () => {
			this.data.tasks = this.data.tasks.filter((t) => !ids.has(t.id));
			this.#dropUnusedTags();
		});
	}

	moveTasks(tasks: Task[], due: string) {
		const what = tasks.length === 1 ? `“${tasks[0].text}”` : `${tasks.length} tasks`;
		this.#change(`Moved ${what} to ${relativeDay(due, this.today).toLowerCase()}`, () => {
			for (const task of tasks) task.due = due;
		});
	}

	#dropUnusedTags() {
		const used = new Set(this.data.tasks.map((t) => t.tag));
		this.data.tags = this.data.tags.filter(
			(tag) => used.has(tag.name) || standardTags.some((s) => s.name === tag.name)
		);
	}

	addEvent(draft: EventDraft) {
		this.#change(`Added “${draft.title}”`, () => {
			this.data.events.push({ ...draft, id: newId() });
		});
	}

	/** Save an edited event: just the day that was opened, or the whole series. */
	editEvent({ event: opened, day }: Occurrence, draft: EventDraft, scope: Scope, message = 'Event saved') {
		this.#change(message, () => {
			const event = this.#current(this.data.events, opened);
			if (event.repeat !== 'none' && scope === 'one') {
				event.skip = [...(event.skip ?? []), day];
				this.data.events.push({ ...draft, id: newId(), repeat: 'none', until: undefined });
				return;
			}
			const shift = daysBetween(day, draft.date);
			const skip = event.skip?.map((d) => addDays(d, shift));
			// A series that stops repeating stays on the day that was opened.
			const date = draft.repeat === 'none' ? draft.date : addDays(event.date, shift);
			Object.assign(event, draft, { date, skip });
		});
	}

	/** Drag and drop. Moving one day of a repeating event leaves the others alone. */
	moveEvent(occurrence: Occurrence, date: string, start: number | null, end: number | null) {
		const { event, day } = occurrence;
		if (date === day && start === event.start && end === event.end) return;
		const { id: _id, skip: _skip, ...draft } = $state.snapshot(event);
		const only = event.repeat === 'none' ? '' : ' (only this one)';
		const where = formatDay(date, { weekday: 'short', day: 'numeric', month: 'short' });
		this.editEvent(
			occurrence,
			{ ...draft, date, start, end },
			'one',
			date === day ? `Time changed${only}` : `Moved to ${where}${only}`
		);
	}

	deleteEvent({ event, day }: Occurrence, scope: Scope) {
		this.#change(`Deleted “${event.title}”`, () => {
			if (event.repeat !== 'none' && scope === 'one') event.skip = [...(event.skip ?? []), day];
			else this.data.events = this.data.events.filter((e) => e.id !== event.id);
		});
	}

	addHabit(draft: HabitDraft) {
		this.#change(`Added “${draft.name}”`, () => {
			this.data.habits.push({ ...draft, id: newId(), done: [] });
		});
	}

	editHabit(habit: Habit, draft: HabitDraft) {
		this.#change('Habit saved', () =>
			Object.assign(this.#current(this.data.habits, habit), draft)
		);
	}

	deleteHabit(habit: Habit) {
		this.#change(`Deleted “${habit.name}”`, () => {
			this.data.habits = this.data.habits.filter((h) => h.id !== habit.id);
		});
	}

	/** No message for this one: a second click already undoes it. */
	toggleHabit(habit: Habit, day: string) {
		habit.done = habit.done.includes(day)
			? habit.done.filter((d) => d !== day)
			: [...habit.done, day];
	}

	habitsOn(day: string) {
		return this.data.habits.filter((h) => isPlanned(h, day));
	}

	addGoal(draft: GoalDraft) {
		this.#change(`Added “${draft.title}”`, () => {
			this.data.goals.push({ ...draft, id: newId() });
		});
	}

	editGoal(goal: Goal, draft: GoalDraft) {
		this.#change('Goal saved', () =>
			Object.assign(this.#current(this.data.goals, goal), draft)
		);
	}

	deleteGoal(goal: Goal) {
		this.#change(`Deleted “${goal.title}”`, () => {
			this.data.goals = this.data.goals.filter((g) => g.id !== goal.id);
			for (const g of this.data.weekGoals) if (g.goal === goal.id) g.goal = undefined;
		});
	}

	addMilestone(goal: Goal, text: string, phase?: string) {
		this.#change(`Added “${text}”`, () => {
			goal.milestones.push({ id: newId(), text, done: false, ...(phase && { phase }) });
		});
	}

	// Plans

	/** The plan that today falls in; otherwise the next one to start, otherwise the last one. */
	plan = $derived.by(() => {
		const { plans } = this.data;
		const today = this.today;
		return (
			plans.find((p) => p.start <= today && today <= p.end) ??
			plans.filter((p) => p.start > today).sort((a, b) => a.start.localeCompare(b.start))[0] ??
			plans.toSorted((a, b) => b.end.localeCompare(a.end))[0] ??
			null
		);
	});

	goalsOf(plan: Plan) {
		return this.data.goals.filter((g) => g.plan === plan.id);
	}

	addPlan(draft: PlanDraft) {
		const id = newId();
		this.#change(`Added “${draft.title}”`, () => {
			this.data.plans.push({ ...draft, id, outcomes: [], parked: [] });
		});
		return id;
	}

	editPlan(plan: Plan, draft: PlanDraft) {
		this.#change('Plan saved', () => Object.assign(this.#current(this.data.plans, plan), draft));
	}

	/** The goals stay, on their own again. */
	deletePlan(plan: Plan) {
		this.#change(`Deleted “${plan.title}”`, () => {
			this.data.plans = this.data.plans.filter((p) => p.id !== plan.id);
			for (const goal of this.data.goals) if (goal.plan === plan.id) goal.plan = undefined;
		});
	}

	addOutcome(plan: Plan, text: string) {
		this.#change(`Added “${text}”`, () => {
			plan.outcomes.push({ id: newId(), text, done: false });
		});
	}

	editOutcome(plan: Plan, outcome: Outcome, text: string) {
		this.#change('Outcome saved', () => {
			outcome.text = text;
		});
	}

	toggleOutcome(outcome: Outcome) {
		const { done, text } = outcome;
		this.#change(done ? `“${text}” is open again` : `Reached “${text}”`, () => {
			outcome.done = !done;
		});
	}

	removeOutcome(plan: Plan, outcome: Outcome) {
		this.#change(`Removed “${outcome.text}”`, () => {
			plan.outcomes = plan.outcomes.filter((o) => o.id !== outcome.id);
		});
	}

	addParked(plan: Plan, text: string) {
		this.#change(`Parked “${text}”`, () => {
			plan.parked.push({ id: newId(), text });
		});
	}

	removeParked(plan: Plan, item: Parked) {
		this.#change(`Removed “${item.text}”`, () => {
			plan.parked = plan.parked.filter((p) => p.id !== item.id);
		});
	}

	// Weekly reviews

	reviewOf(day: string) {
		return this.data.reviews.find((r) => sameWeek(r.week, day, this.weekStart));
	}

	/** Saves the review of the week `day` is in, making it if there is none yet. */
	saveReview(day: string, draft: ReviewDraft) {
		const found = this.reviewOf(day);
		// Halfway through the week, so it stays in this week whichever day weeks start on.
		const week = addDays(startOfWeek(day, this.weekStart), 3);
		this.#change('Review saved', () => {
			if (found) Object.assign(this.#current(this.data.reviews, found), draft);
			else this.data.reviews.push({ ...draft, id: newId(), week });
		});
	}

	deleteReview(review: Review) {
		this.#change('Review deleted', () => {
			this.data.reviews = this.data.reviews.filter((r) => r.id !== review.id);
		});
	}

	toggleMilestone(milestone: Milestone) {
		const { done, text } = milestone;
		this.#change(done ? `“${text}” is open again` : `Reached “${text}”`, () => {
			milestone.done = !done;
		});
	}

	/** Goals for the week that `day` is in. */
	weekGoalsOf(day: string) {
		return this.data.weekGoals.filter((g) => sameWeek(g.week, day, this.weekStart));
	}

	addWeekGoals(drafts: WeekGoalDraft[], day: string) {
		const what = drafts.length === 1 ? `“${drafts[0].title}”` : `${drafts.length} goals`;
		// Halfway through the week, so it stays in this week whichever day weeks start on.
		const week = addDays(startOfWeek(day, this.weekStart), 3);
		this.#change(`Added ${what}`, () => {
			this.data.weekGoals.push(...drafts.map((draft) => ({ ...draft, id: newId(), week })));
		});
	}

	editWeekGoal(goal: WeekGoal, draft: WeekGoalDraft) {
		this.#change('Goal saved', () =>
			Object.assign(this.#current(this.data.weekGoals, goal), draft)
		);
	}

	/** 10% further; a finished goal starts over. */
	stepWeekGoal(goal: WeekGoal) {
		goal.pct = goal.pct >= 100 ? 0 : Math.min(100, goal.pct + 10);
	}

	deleteWeekGoal(goal: WeekGoal) {
		this.#change(`Deleted “${goal.title}”`, () => {
			this.data.weekGoals = this.data.weekGoals.filter((g) => g.id !== goal.id);
		});
	}

	// Notes and journal entries are saved while typing, so a new one starts out blank.

	addNote(text = '', pinned = false) {
		const id = newId();
		this.data.notes.push({ id, title: '', text, pinned, updated: Date.now() });
		return id;
	}

	addEntry(date: string) {
		const id = newId();
		this.data.journal.push({ id, date, title: '', text: '' });
		return id;
	}

	deleteNote(id: string) {
		this.#change('Note deleted', () => {
			this.data.notes = this.data.notes.filter((n) => n.id !== id);
		});
	}

	deleteEntry(id: string) {
		this.#change('Entry deleted', () => {
			this.data.journal = this.data.journal.filter((e) => e.id !== id);
		});
	}

	/** Forget notes and entries that were opened but never written. */
	dropBlank(keep?: string) {
		const { notes, journal } = this.data;
		const drop = (item: { id: string; title: string; text: string }) =>
			item.id !== keep && isBlank(item);
		if (notes.some(drop)) this.data.notes = notes.filter((n) => !drop(n));
		if (journal.some(drop)) this.data.journal = journal.filter((e) => !drop(e));
	}

	// Finances

	/** Newest first, then by the order they were added */
	transactions = $derived(
		this.data.transactions.toSorted((a, b) => b.date.localeCompare(a.date) || (a.id < b.id ? 1 : -1))
	);

	budgetOf(id?: string) {
		return this.data.budgets.find((b) => b.id === id);
	}

	addTransaction(draft: TransactionDraft) {
		const id = newId();
		this.#change(`Logged “${draft.title}”`, () => {
			this.data.transactions.push({ ...draft, id });
		});
		return id;
	}

	editTransaction(transaction: Transaction, draft: TransactionDraft) {
		this.#change('Saved', () =>
			Object.assign(this.#current(this.data.transactions, transaction), draft)
		);
	}

	deleteTransaction(transaction: Transaction) {
		this.#change(`Deleted “${transaction.title}”`, () => {
			this.data.transactions = this.data.transactions.filter((t) => t.id !== transaction.id);
		});
	}

	addBudget(draft: BudgetDraft) {
		const id = newId();
		this.#change(`Added “${draft.name}”`, () => {
			this.data.budgets.push({ ...draft, id });
		});
		return id;
	}

	editBudget(budget: Budget, draft: BudgetDraft) {
		this.#change('Budget saved', () => Object.assign(this.#current(this.data.budgets, budget), draft));
	}

	/** Expenses in the category stay, without a category. */
	deleteBudget(budget: Budget) {
		this.#change(`Deleted “${budget.name}”`, () => {
			this.data.budgets = this.data.budgets.filter((b) => b.id !== budget.id);
			for (const t of this.data.transactions) if (t.category === budget.id) t.category = undefined;
		});
	}

	addDebt(draft: DebtDraft) {
		const id = newId();
		this.#change(`Added “${draft.person}”`, () => {
			this.data.debts.push({ ...draft, id });
		});
		return id;
	}

	editDebt(debt: Debt, draft: DebtDraft) {
		this.#change('Debt saved', () => Object.assign(this.#current(this.data.debts, debt), draft));
	}

	toggleDebt(debt: Debt) {
		this.#change(debt.settled ? `“${debt.person}” is open again` : `Settled “${debt.person}”`, () => {
			debt.settled = !debt.settled;
			if (debt.settled) debt.paid = debt.total;
		});
	}

	deleteDebt(debt: Debt) {
		this.#change(`Deleted “${debt.person}”`, () => {
			this.data.debts = this.data.debts.filter((d) => d.id !== debt.id);
		});
	}

	addSaving(draft: SavingDraft) {
		const id = newId();
		this.#change(`Added “${draft.title}”`, () => {
			this.data.savings.push({ ...draft, id });
		});
		return id;
	}

	editSaving(saving: Saving, draft: SavingDraft) {
		this.#change('Saved', () => Object.assign(this.#current(this.data.savings, saving), draft));
	}

	deleteSaving(saving: Saving) {
		this.#change(`Deleted “${saving.title}”`, () => {
			this.data.savings = this.data.savings.filter((s) => s.id !== saving.id);
		});
	}

	addInvestment(draft: InvestmentDraft) {
		const id = newId();
		this.#change(`Added “${draft.title}”`, () => {
			this.data.investments.push({ ...draft, id });
		});
		return id;
	}

	editInvestment(investment: Investment, draft: InvestmentDraft) {
		this.#change('Saved', () =>
			Object.assign(this.#current(this.data.investments, investment), draft)
		);
	}

	deleteInvestment(investment: Investment) {
		this.#change(`Deleted “${investment.title}”`, () => {
			this.data.investments = this.data.investments.filter((i) => i.id !== investment.id);
		});
	}

	// Study

	addStudy(draft: StudyDraft) {
		const id = newId();
		this.#change(`Added “${draft.area}”`, () => {
			this.data.studies.push({ ...draft, id });
		});
		return id;
	}

	editStudy(study: Study, draft: StudyDraft) {
		this.#change('Saved', () => Object.assign(this.#current(this.data.studies, study), draft));
	}

	deleteStudy(study: Study) {
		this.#change(`Deleted “${study.area}”`, () => {
			this.data.studies = this.data.studies.filter((s) => s.id !== study.id);
		});
	}

	addTopic(study: Study, text: string) {
		this.#change(`Added “${text}”`, () => {
			study.topics.push({ id: newId(), text, done: false });
			if (study.status === 'planned') study.status = 'studying';
		});
	}

	/** Ticking a topic also notes that the area was studied today. */
	toggleTopic(study: Study, topic: Topic) {
		const { done, text } = topic;
		this.#change(done ? `“${text}” is open again` : `Done: “${text}”`, () => {
			topic.done = !done;
			if (!done) {
				study.lastStudied = this.today;
				if (study.status === 'planned') study.status = 'studying';
			}
			if (study.topics.every((t) => t.done)) study.status = 'done';
			else if (study.status === 'done') study.status = 'studying';
		});
	}

	studiedToday(study: Study) {
		this.#change(`Studied ${study.area} today`, () => {
			study.lastStudied = this.today;
			if (study.status === 'planned') study.status = 'studying';
		});
	}

	focusMinutes(days: string[]) {
		return this.data.sessions
			.filter((s) => days.includes(s.day))
			.reduce((sum, s) => sum + s.minutes, 0);
	}

	deleteSession(session: Session) {
		this.#change('Session deleted', () => {
			this.data.sessions = this.data.sessions.filter((s) => s.id !== session.id);
		});
	}

	startTimer() {
		// Browsers only allow sound that was set up during a click.
		audio ??= new AudioContext();
		void audio.resume();
		const { timer } = this.data;
		const left = this.timeLeft;
		this.clock = Date.now();
		timer.run = {
			id: timer.run?.id ?? newId(),
			length: timer.run?.length ?? left,
			endsAt: this.clock + left
		};
	}

	pauseTimer() {
		const { run } = this.data.timer;
		if (!run?.endsAt) return;
		run.left = Math.max(0, run.endsAt - Date.now());
		run.endsAt = undefined;
	}

	/** Back to the start, without saving anything. */
	resetTimer(mode: TimerMode = this.data.timer.mode) {
		this.data.timer.run = undefined;
		this.data.timer.mode = mode;
	}

	/** Ends the timer now. Focus time so far is saved, and it is time for the other mode. */
	finishTimer() {
		const { timer, sessions, tasks } = this.data;
		const { run, mode, task } = timer;
		if (!run) return;
		const now = Date.now();
		const end = run.endsAt ? Math.min(now, run.endsAt) : now;
		const left = run.endsAt ? run.endsAt - end : (run.left ?? 0);
		const minutes = Math.round((run.length - left) / 60_000);
		this.resetTimer(mode === 'focus' ? 'break' : 'focus');

		if (mode === 'break') this.#notify({ message: 'Break over. Ready for the next round?' });
		else if (!minutes) this.#notify({ message: 'Less than a minute, so nothing was saved' });
		// Another tab may have saved this one already.
		else if (!sessions.some((s) => s.id === run.id)) {
			const at = new Date(end);
			this.#change(`${formatMinutes(minutes)} of focus saved. Time for a break!`, () => {
				sessions.push({
					id: run.id,
					day: dateKey(at),
					at: at.getHours() * 60 + at.getMinutes(),
					minutes,
					task: tasks.find((t) => t.id === task)?.text
				});
			});
		}
	}

	#tick() {
		const endsAt = this.data.timer.run?.endsAt;
		if (!endsAt) return;
		this.clock = Date.now();
		if (this.clock < endsAt) return;
		this.finishTimer();
		chime();
	}

	/** Back to the sample data, which then follows today's date again. */
	loadSample() {
		this.#replace('The demo data is back', sampleContent(this.today));
	}

	/** Everything a person has here, as the text of a file */
	exported() {
		const { settings } = this.data;
		return JSON.stringify(
			{ app: 'life-planner', version: 1, exportedOn: this.today, ...contentOf(this.data), settings },
			null,
			'\t'
		);
	}

	clearAll() {
		this.#replace('Everything is cleared', emptyContent());
	}

	#replace(message: string, content: Content) {
		this.resetTimer('focus');
		this.data.timer.task = undefined;
		this.#sample = JSON.stringify(sampleContent(this.today));
		this.#change(message, () => Object.assign(this.data, content));
	}

	#change(message: string, action: () => void) {
		const before = toItems(this.data);
		const order = this.#order();
		action();
		// Undo puts back only the items this changed, so whatever arrives in the meantime stays.
		const undo = diff(toItems(this.data), before).filter((item) => item.kind !== 'settings');
		this.#notify({
			message,
			undo: () => {
				applyItems(this.data, undo);
				this.#reorder(order);
				this.toast = null;
			}
		});
	}

	/** Where everything is in its list, for Undo */
	#order() {
		const { timer: _timer, settings: _settings, tags, ...lists } = this.data;
		return {
			tags: tags.map((tag) => tag.name),
			...Object.fromEntries(
				Object.entries(lists).map(([list, entries]) => [list, entries.map((e) => e.id)])
			)
		} as Record<keyof Content, string[]>;
	}

	#reorder(order: Record<keyof Content, string[]>) {
		for (const [list, ids] of Object.entries(order) as [keyof Content, string[]][]) {
			const place = new Map(ids.map((id, i) => [id, i]));
			const at = (entry: { id?: string; name?: string }) =>
				place.get((list === 'tags' ? entry.name : entry.id)!) ?? Infinity;
			const entries = this.data[list] as { id: string }[];
			const sorted = entries.toSorted((a, b) => (at(a) === at(b) ? 0 : at(a) - at(b)));
			if (sorted.some((entry, i) => entry !== entries[i])) {
				Object.assign(this.data, { [list]: sorted });
			}
		}
	}

	#notify(toast: NonNullable<Planner['toast']>) {
		clearTimeout(this.#toastTimer);
		this.toast = toast;
		this.#toastTimer = setTimeout(() => (this.toast = null), 7000);
	}
}

export const planner = new Planner();
