<script lang="ts">
	import Icon from '../Icon.svelte';
	import SectionView from '../SectionView.svelte';
	import Tile from '../Tile.svelte';
	import HabitEditor from './HabitEditor.svelte';
	import HabitSummary from './HabitSummary.svelte';
	import { daysOfMonth, formatDay, sameMonth, shiftMonth, toDate } from '#lib/dates.ts';
	import { isPlanned, streaks } from '#lib/habits.ts';
	import { hue } from '#lib/hue.ts';
	import type { Habit } from '#lib/planner.ts';
	import { draft } from '#lib/draft.ts';
	import { planner } from '#lib/store.svelte.ts';
	import { iconButton, primaryButton } from '#lib/ui.ts';

	let {
		item,
		onclose
	}: {
		/** Id of a habit to open straight away */
		item?: string;
		onclose?: () => void;
	} = $props();

	type Editor = { habit?: Habit };
	// svelte-ignore state_referenced_locally
	const first = planner.data.habits.find((h) => h.id === item);
	let editor = $state.raw<Editor | null>(first ? { habit: first } : null);
	/** Any day in the month on screen */
	let month = $state(planner.today);

	const days = $derived(daysOfMonth(month));
	const thisMonth = $derived(sameMonth(month, planner.today));
	const close = () => (editor = null);
	/** Opens an item, or closes the panel, after asking when a form would lose what was typed. */
	const show = (next: Editor | null) => draft.leave(() => (editor = next));
	const create = () => show({});

	/** Where the month does not fit, start at today instead of the 1st. */
	const showToday = (el: HTMLElement) => {
		// A window is not on screen yet at this point, so wait until there are sizes to measure.
		const frame = requestAnimationFrame(() => {
			const today = el.querySelector<HTMLElement>('[aria-current]');
			if (today) el.scrollLeft = today.offsetLeft - el.clientWidth / 2;
		});
		return () => cancelAnimationFrame(frame);
	};
</script>

<SectionView
	title="Habits"
	icon="leaf"
	asideFirst
	editing={!!editor}
	back={editor ? close : undefined}
	oncreate={create}
	{onclose}
>
	{#snippet controls()}
		<div class="flex w-full @4xl:w-auto @4xl:flex-1">
			<div class="mr-auto flex items-center gap-1">
				<button
					class={iconButton}
					aria-label="Previous month"
					onclick={() => (month = shiftMonth(month, -1, planner.today))}
				>
					<Icon name="chevronLeft" />
				</button>
				<button
					class="{iconButton} disabled:pointer-events-none disabled:opacity-30"
					aria-label="Next month"
					disabled={thisMonth}
					onclick={() => (month = shiftMonth(month, 1, planner.today))}
				>
					<Icon name="chevronRight" />
				</button>
				<p class="ml-1.5 text-[15px] font-medium" aria-live="polite">
					{formatDay(month, { month: 'long', year: 'numeric' })}
				</p>
			</div>
			<button class={primaryButton} title="New habit (N)" onclick={create}>
				<Icon name="plus" size={15} stroke={2.2} />New habit
			</button>
		</div>
	{/snippet}

	{#snippet aside()}
		{#if editor}
			{#key editor}
				<HabitEditor
					habit={editor.habit}
					{days}
					onsave={(draft) => {
						if (editor?.habit) planner.editHabit(editor.habit, draft);
						else planner.addHabit(draft);
						close();
					}}
					ondelete={() => {
						if (editor?.habit) planner.deleteHabit(editor.habit);
						close();
					}}
					oncancel={close}
				/>
			{/key}
		{:else}
			<HabitSummary {month} {days} />
		{/if}
	{/snippet}

	{#if planner.data.habits.length}
		{#key month}
			<div class="relative overflow-x-auto" {@attach showToday}>
				<table class="w-full border-separate border-spacing-0 text-[13px]">
					<thead class="text-[10.5px] text-muted">
						<tr>
							<th
								scope="col"
								class="sticky left-0 z-10 border-b border-hairline bg-panel py-3 pl-4.5 text-left text-xs font-medium"
							>
								Habit
							</th>
							{#each days as day (day)}
								{const today = $derived(day === planner.today)}
								<th
									scope="col"
									class="border-b border-hairline py-3 font-normal last:pr-3"
									aria-current={today ? 'date' : undefined}
								>
									<span class="block">{formatDay(day, { weekday: 'narrow' })}</span>
									<span
										class={[
											'mx-auto mt-1 grid size-5.5 place-items-center rounded-full text-[11px]',
											today ? 'bg-[#6b4df0] font-semibold text-white' : 'text-soft'
										]}
									>
										{toDate(day).getDate()}
									</span>
								</th>
							{/each}
						</tr>
					</thead>
					<tbody>
						{#each planner.data.habits as habit (habit.id)}
							{const streak = $derived(streaks(habit, planner.today).current)}
							{const active = $derived(editor?.habit?.id === habit.id)}
							<tr style={hue(habit.hue)}>
								<th
									scope="row"
									class="sticky left-0 z-10 border-b border-hairline bg-panel text-left font-medium"
								>
									<button
										class={[
											'flex w-36 items-center gap-2.5 py-3 pr-2 pl-4.5 text-left -outline-offset-2 hover:bg-over/3 @xl:w-44',
											active && 'bg-purple/15'
										]}
										onclick={() => show({ habit })}
									>
										<Tile icon={habit.icon} color={habit.hue} />
										<span class="min-w-0">
											<span class="line-clamp-2 wrap-anywhere">{habit.name}</span>
											{#if streak > 1}
												<span class="mt-0.5 block text-[11px] font-normal text-muted">
													{streak} in a row
												</span>
											{/if}
										</span>
									</button>
								</th>
								{#each days as day (day)}
									{const done = $derived(habit.done.includes(day))}
									<td class="border-b border-hairline text-center last:pr-3">
										<button
											class="group inline-grid h-11 w-8 place-items-center disabled:cursor-default @4xl:w-5.5"
											aria-pressed={done}
											aria-label="{habit.name}, {formatDay(day, { day: 'numeric', month: 'long' })}"
											disabled={day > planner.today || (!done && !isPlanned(habit, day))}
											onclick={() => planner.toggleHabit(habit, day)}
										>
											{#if done || isPlanned(habit, day)}
												<span
													class="grid size-5 place-items-center rounded-md border-[1.5px] border-dim text-transparent group-disabled:opacity-40 group-enabled:group-hover:border-(--c) group-aria-pressed:border-(--c) group-aria-pressed:bg-(--c) group-aria-pressed:text-white"
												>
													<Icon name="check" size={12} stroke={3} />
												</span>
											{:else}
												<span class="size-1 rounded-full bg-dim/60" title="Not planned"></span>
											{/if}
										</button>
									</td>
								{/each}
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		{/key}
	{:else}
		<p class="px-4.5 py-14 text-center text-[13.5px] text-muted">
			No habits yet. Start with one small thing you can do every day.
		</p>
	{/if}
</SectionView>
