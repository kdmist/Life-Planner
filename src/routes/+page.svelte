<script lang="ts">
	import Calendar from '#lib/components/Calendar.svelte';
	import GoalsOverview from '#lib/components/GoalsOverview.svelte';
	import HabitsTracker from '#lib/components/HabitsTracker.svelte';
	import Hero, { type SearchItem } from '#lib/components/Hero.svelte';
	import Journal from '#lib/components/Journal.svelte';
	import MoneyCard from '#lib/components/MoneyCard.svelte';
	import MotivationalCard from '#lib/components/MotivationalCard.svelte';
	import QuickNotes from '#lib/components/QuickNotes.svelte';
	import QuoteCard from '#lib/components/QuoteCard.svelte';
	import Sidebar from '#lib/components/Sidebar.svelte';
	import StatCard from '#lib/components/StatCard.svelte';
	import StudyOverview from '#lib/components/StudyOverview.svelte';
	import TodaysFocus from '#lib/components/TodaysFocus.svelte';
	import WeekGoals from '#lib/components/WeekGoals.svelte';
	import { page } from '$app/state';
	import TopBar from '#lib/components/TopBar.svelte';
	import Toast from '#lib/components/Toast.svelte';
	import { addDays, formatCountdown, formatDay, formatMinutes, weekOf } from '#lib/dates.ts';
	import { headline } from '#lib/planner.ts';
	import { planner } from '#lib/store.svelte.ts';

	const data = $derived(planner.data);
	const doneToday = $derived(data.tasks.filter((t) => t.doneOn === planner.today).length);
	const habits = $derived(planner.habitsOn(planner.today));
	const habitsDone = $derived(habits.filter((h) => h.done.includes(planner.today)).length);
	const milestones = $derived(data.goals.flatMap((g) => g.milestones));
	const reached = $derived(milestones.filter((m) => m.done).length);

	const focusWeek = $derived(planner.focusMinutes(weekOf(planner.today, planner.weekStart)));
	const focusNote = $derived.by(() => {
		const { mode, run } = data.timer;
		if (!run) return `${formatMinutes(planner.focusMinutes([planner.today]))} today`;
		return `${mode === 'focus' ? 'Focus' : 'Break'} ${formatCountdown(planner.timeLeft)}${run.endsAt ? '' : ', paused'}`;
	});

	const found = (
		section: SearchItem['section'],
		kind: string,
		item: string,
		label: string
	): SearchItem => ({ section, kind, label, target: { item } });

	/** Each different event once, on the next day it happens. */
	const upcoming = $derived.by(() => {
		const next = new Map<string, string>();
		for (let i = 0; i < 60; i++) {
			const day = addDays(planner.today, i);
			for (const { event } of planner.eventsOn(day)) {
				if (!next.has(event.title)) next.set(event.title, day);
			}
		}
		return [...next];
	});

	const searchItems = $derived<SearchItem[]>([
		...data.tasks.map(({ id, text }) => found('tasks', 'Task', id, text)),
		...data.habits.map(({ id, name }) => found('habits', 'Habit', id, name)),
		...data.goals.map(({ id, title }) => found('goals', 'Goal', id, title)),
		...planner
			.weekGoalsOf(planner.today)
			.map(({ id, title }) => found('goals', 'Weekly goal', id, title)),
		...planner.notes.map((note) => found('notes', 'Note', note.id, headline(note))),
		...planner.journal.map((entry) => found('journal', 'Journal', entry.id, headline(entry))),
		...data.studies.map(({ id, area }) => found('study', 'Study', id, area)),
		...data.budgets.map(({ id, name }) => found('finances', 'Budget', id, name)),
		...data.debts.map(({ id, person }) => found('finances', 'Debt', id, person)),
		...data.savings.map(({ id, title }) => found('finances', 'Saving', id, title)),
		...data.investments.map(({ id, title }) => found('finances', 'Investment', id, title)),
		...planner.transactions.slice(0, 60).map(({ id, title }) => found('finances', 'Expense', id, title)),
		...upcoming.map(([label, date]) => ({
			label,
			kind: formatDay(date, { weekday: 'short', day: 'numeric', month: 'short' }),
			section: 'calendar' as const,
			target: { date }
		}))
	]);
</script>

<svelte:head>
	<title>Life Planner</title>
	<meta name="description" content="A dark life planner dashboard: tasks, habits, goals, journal." />
</svelte:head>

<div class="mx-auto max-w-370">
	<TopBar />
	<div class="grid grid-cols-1 lg:grid-cols-[196px_minmax(0,1fr)] xl:grid-cols-[236px_minmax(0,1fr)]">
		<Sidebar />
		<div class="min-w-0">
			<Hero items={searchItems} />
			<div class="grid grid-cols-1 gap-3.5 px-3.5 pt-3.5">
				<div class="grid grid-cols-2 gap-3.5 md:grid-cols-4">
					<StatCard
						label="Total Tasks"
						value={String(data.tasks.filter((t) => !t.doneOn).length + doneToday)}
						icon="clipboard"
						badge="clipboard"
						color="purple"
						delta="{doneToday} completed today"
					/>
					<StatCard
						label="Habits Done"
						value="{habitsDone}/{habits.length}"
						icon="shield"
						badge="refresh"
						color="green"
						delta="{habitsDone} ticked today"
					/>
					<StatCard
						label="Goals Progress"
						value="{reached}/{milestones.length}"
						icon="tasks"
						badge="target"
						color="blue"
						progress={milestones.length ? Math.round((reached / milestones.length) * 100) : 0}
					/>
					<StatCard
						label="Focus Time"
						value={formatMinutes(focusWeek)}
						icon="rocket"
						badge="clock"
						color="orange"
						delta={focusNote}
						section="focus"
					/>
				</div>
				<div class="grid grid-cols-1 gap-3.5 lg:grid-cols-[minmax(0,1fr)_300px] xl:grid-cols-[minmax(0,1fr)_348px]">
					<Calendar />
					<div class="flex min-w-0 flex-col gap-3.5 *:last:flex-1">
						<TodaysFocus />
						<QuickNotes />
					</div>
				</div>
			</div>
		</div>
	</div>

	<div class="grid grid-cols-1 gap-3.5 p-3.5 lg:grid-cols-[minmax(0,1fr)_300px] xl:grid-cols-[minmax(0,1fr)_348px]">
		<div class="grid grid-cols-1 min-w-0 gap-3.5 md:grid-cols-2">
			<HabitsTracker />
			<GoalsOverview />
			<MoneyCard />
			<StudyOverview />
			<div
				class="grid grid-cols-1 gap-3.5 md:col-span-2 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]"
			>
				<Journal />
				<QuoteCard />
			</div>
		</div>
		<div class="flex min-w-0 flex-col gap-3.5 *:last:flex-1">
			<MotivationalCard />
			<WeekGoals />
		</div>
	</div>
</div>

<!-- An open window shows the message itself. -->
{#if !page.state.section}
	<div class="fixed inset-x-0 bottom-0 z-50"><Toast /></div>
{/if}
