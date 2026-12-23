<script lang="ts">
	import Icon from '../Icon.svelte';
	import { formatDay, formatTime, monthGrid, sameMonth, toDate, weekdays } from '#lib/dates.ts';
	import { startDrag } from '#lib/drag.ts';
	import type { Occurrence } from '#lib/events.ts';
	import { hue } from '#lib/hue.ts';
	import { planner } from '#lib/store.svelte.ts';

	let {
		month,
		selected,
		onselect,
		onopen,
		oncreate
	}: {
		/** Any day in the month to show */
		month: string;
		selected: string;
		onselect: (day: string) => void;
		onopen: (occurrence: Occurrence) => void;
		oncreate: (day: string) => void;
	} = $props();

	const ROWS = 3;

	let grid = $state<HTMLElement>();
	let drag = $state.raw<{ occurrence: Occurrence; over: string; x: number; y: number } | null>(
		null
	);

	function dragStart(e: PointerEvent, occurrence: Occurrence) {
		const { event, day } = occurrence;
		startDrag(e, {
			move(ev) {
				const box = grid!.getBoundingClientRect();
				const cell = document
					.elementsFromPoint(ev.clientX, ev.clientY)
					.find((el): el is HTMLElement => el instanceof HTMLElement && !!el.dataset.day);
				drag = {
					occurrence,
					over: cell?.dataset.day ?? day,
					x: ev.clientX - box.left,
					y: ev.clientY - box.top
				};
			},
			end(commit) {
				if (commit && drag) planner.moveEvent(occurrence, drag.over, event.start, event.end);
				drag = null;
			}
		});
	}
</script>

<div class="grid grid-cols-7 py-2 text-center text-xs text-soft" aria-hidden="true">
	{#each weekdays(planner.weekStart) as w (w)}<span>{w}</span>{/each}
</div>

<div
	bind:this={grid}
	class="relative grid flex-1 auto-rows-[minmax(56px,1fr)] grid-cols-7 border-t border-hairline select-none @4xl:auto-rows-[minmax(116px,1fr)]"
>
	{#each monthGrid(month, planner.weekStart) as day (day)}
		{const events = $derived(planner.eventsOn(day))}
		{const tasks = $derived(planner.tasksDue(day))}
		{const total = $derived(events.length + tasks.length)}
		{const room = $derived(total > ROWS ? ROWS - 1 : ROWS)}
		<div
			data-day={day}
			class={[
				'group relative min-w-0 border-r border-b border-hairline p-1 nth-[7n]:border-r-0 @4xl:p-1.5',
				day === selected && 'bg-over/5',
				drag?.over === day && 'bg-purple/20'
			]}
		>
			<button
				class="absolute inset-0 -outline-offset-2"
				aria-label="{formatDay(day, { weekday: 'long', day: 'numeric', month: 'long' })}, {total} {total ===
				1
					? 'item'
					: 'items'}"
				aria-pressed={day === selected}
				onclick={() => onselect(day)}
				ondblclick={() => oncreate(day)}
			></button>

			<div class="pointer-events-none relative flex items-center justify-between">
				<time
					class={[
						'grid size-6.5 place-items-center rounded-full text-[12.5px] font-medium',
						day === planner.today
							? 'bg-[#6b4df0] text-white'
							: !sameMonth(day, month) && 'text-dim'
					]}
					datetime={day}
				>
					{toDate(day).getDate()}
				</time>
				<button
					class="pointer-events-auto hidden size-6 place-items-center rounded-md text-soft opacity-0 group-hover:opacity-100 hover:bg-over/10 hover:text-ink focus-visible:opacity-100 @4xl:grid"
					aria-label="Add event on {formatDay(day, { day: 'numeric', month: 'long' })}"
					onclick={() => oncreate(day)}
				>
					<Icon name="plus" size={14} />
				</button>
			</div>

			<!-- Narrow: dots. Wide: titles that open and drag. -->
			<div class="pointer-events-none relative mt-1 flex justify-center gap-1 @4xl:hidden">
				{#each events.slice(0, 4) as { event } (event.id)}
					<span class="size-1.5 rounded-full bg-(--c)" style={hue(event.hue)}></span>
				{/each}
			</div>
			<div class="pointer-events-none relative mt-1 hidden space-y-1 @4xl:block">
				{#each events.slice(0, room) as occurrence (occurrence.event.id)}
					{const event = $derived(occurrence.event)}
					<button
						class={[
							'pointer-events-auto flex h-5.5 w-full items-center gap-1.5 rounded-[5px] px-1.5 text-left text-[11.5px] hover:brightness-125',
							event.start === null
								? 'bg-(--c)/70 text-white'
								: 'bg-[color-mix(in_oklab,var(--c)_26%,var(--color-panel))]',
							drag?.occurrence.event.id === event.id &&
								drag.occurrence.day === day &&
								'opacity-40'
						]}
						style={hue(event.hue)}
						title="{event.title}, {event.start === null ? 'all day' : formatTime(event.start)}"
						onpointerdown={(e) => dragStart(e, occurrence)}
						onclick={() => onopen(occurrence)}
					>
						{#if event.start !== null}
							<span class="size-1.5 shrink-0 rounded-full bg-[color-mix(in_oklab,var(--c)_80%,var(--color-ink))]"
							></span>
						{/if}
						<span class="min-w-0 flex-1 truncate font-medium">{event.title}</span>
						{#if event.start !== null}
							<span class="hidden text-[10.5px] text-soft @min-[1500px]:block">
								{formatTime(event.start)}
							</span>
						{/if}
					</button>
				{/each}
				{#each tasks.slice(0, Math.max(0, room - events.length)) as task (task.id)}
					<button
						class="pointer-events-auto flex h-5.5 w-full items-center gap-1.5 rounded-[5px] border border-line px-1.5 text-left text-[11.5px] text-soft hover:text-ink"
						title="Task due: {task.text}"
						onclick={() => onselect(day)}
					>
						<Icon name="tasks" size={11} stroke={2.2} />
						<span class={['truncate', task.doneOn && 'text-muted line-through']}>{task.text}</span>
					</button>
				{/each}
				{#if total > room}
					<button
						class="pointer-events-auto block rounded px-1.5 text-[11px] text-muted hover:text-ink"
						onclick={() => onselect(day)}
					>
						+{total - room} more
					</button>
				{/if}
			</div>
		</div>
	{/each}

	{#if drag}
		<div
			class="pointer-events-none absolute z-20 max-w-45 truncate rounded-md bg-[color-mix(in_oklab,var(--c)_65%,var(--color-panel))] px-2.5 py-1.5 text-xs font-medium shadow-xl shadow-black/60"
			style="{hue(drag.occurrence.event.hue)}; left: {drag.x + 10}px; top: {drag.y + 8}px"
		>
			{drag.occurrence.event.title}
		</div>
	{/if}
</div>
