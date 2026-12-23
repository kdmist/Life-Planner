<script lang="ts">
	import Card from './Card.svelte';
	import Icon from './Icon.svelte';
	import OpenLink from './OpenLink.svelte';
	import {
		addDays,
		formatDay,
		formatTime,
		monthGrid,
		sameMonth,
		shiftMonth,
		toDate,
		weekdays,
		weekOf
	} from '#lib/dates.ts';
	import type { PlannerEvent } from '#lib/events.ts';
	import { hue } from '#lib/hue.ts';
	import { openSection } from '#lib/open.ts';
	import { planner } from '#lib/store.svelte.ts';

	const views = ['Month', 'Week', 'Day'] as const;

	const arrow =
		'grid size-7 place-items-center rounded-lg text-muted hover:bg-over/8 hover:text-ink';

	let view = $state<(typeof views)[number]>('Month');
	let cursor = $state(planner.today);

	const days = $derived(view === 'Month' ? monthGrid(cursor, planner.weekStart) : weekOf(cursor, planner.weekStart));

	const title = $derived(
		formatDay(cursor, {
			day: view === 'Day' ? 'numeric' : undefined,
			month: 'long',
			year: 'numeric'
		})
	);

	const time = (event: PlannerEvent) => (event.start === null ? 'All day' : formatTime(event.start));

	function move(step: number) {
		if (view === 'Month') cursor = shiftMonth(cursor, step, planner.today);
		else cursor = addDays(cursor, step * (view === 'Week' ? 7 : 1));
	}
</script>

{#snippet chip(ev: PlannerEvent)}
	<div
		class="rounded-md border border-(--c)/40 bg-[color-mix(in_oklab,var(--c)_30%,var(--color-panel))] px-1 py-0.5 text-[10px] leading-snug @xl:px-2 @xl:py-1.5 @xl:text-[11px]"
		style={hue(ev.hue)}
	>
		<p
			class="truncate font-medium before:mr-1.5 before:hidden before:size-1.5 before:rounded-full before:bg-[color-mix(in_oklab,var(--c)_80%,var(--color-ink))] before:align-[1px] @xl:before:inline-block"
		>
			{ev.title}
		</p>
		<p class="hidden whitespace-nowrap text-ink/85 @xl:block">{time(ev)}</p>
	</div>
{/snippet}

<Card
	title="Calendar"
	icon="calendar"
	iconClass="text-accent"
	id="calendar"
	class="@container flex flex-col"
>
	{#snippet actions()}
		<div class="flex items-center">
			<button class={arrow} aria-label="Previous {view.toLowerCase()}" onclick={() => move(-1)}>
				<Icon name="chevronLeft" size={16} />
			</button>
			<span class="min-w-22 text-center text-[13px]" aria-live="polite">{title}</span>
			<button class={arrow} aria-label="Next {view.toLowerCase()}" onclick={() => move(1)}>
				<Icon name="chevronRight" size={16} />
			</button>
		</div>
		<div
			class="flex w-full rounded-[9px] border border-line bg-canvas p-[3px] sm:w-auto"
			role="group"
			aria-label="Calendar view"
		>
			{#each views as v (v)}
				<button
					class="flex-1 rounded-md px-3 py-1.5 text-[12.5px] text-soft hover:text-ink aria-pressed:bg-[#4f3fd6] aria-pressed:text-white"
					aria-pressed={view === v}
					onclick={() => (view = v)}
				>
					{v}
				</button>
			{/each}
		</div>
	{/snippet}

	{#if view === 'Day'}
		<ul class="grid gap-2.5 py-2">
			{#each planner.eventsOn(cursor) as { event: ev } (ev.id)}
				<li
					class="flex justify-between rounded-lg border border-(--c)/40 bg-[color-mix(in_oklab,var(--c)_30%,var(--color-panel))] px-4 py-3.5"
					style={hue(ev.hue)}
				>
					<span class="font-medium">{ev.title}</span>{time(ev)}
				</li>
			{:else}
				<li class="text-muted">Nothing planned. Enjoy the free day.</li>
			{/each}
		</ul>
	{:else}
		<div class="grid grid-cols-7 pb-2.5 text-center text-[12.5px] text-soft" aria-hidden="true">
			{#each weekdays(planner.weekStart) as w (w)}<span>{w}</span>{/each}
		</div>
		<div
			class={[
				'grid flex-1 grid-cols-7 border-t border-l border-hairline',
				view === 'Week'
					? 'auto-rows-[minmax(220px,1fr)]'
					: 'auto-rows-[minmax(68px,1fr)] @xl:auto-rows-[minmax(92px,1fr)]'
			]}
		>
			{#each days as d (d)}
				{const isToday = $derived(d === planner.today)}
				{const outside = $derived(view === 'Month' && !sameMonth(d, cursor))}
				{const list = $derived(planner.eventsOn(d))}
				{const shown = $derived(view === 'Month' ? list.slice(0, 1) : list)}
				<a
					href="/calendar"
					tabindex="-1"
					onclick={(e) => openSection(e, 'calendar', { date: d })}
					class={[
						'min-w-0 space-y-1 border-r border-b border-hairline p-1 hover:bg-over/4 @xl:p-1.5',
						isToday && 'bg-purple/15'
					]}
				>
					<div class="flex items-center justify-between">
						<time
							class={[
								'grid size-6 place-items-center rounded-full text-[12.5px] font-medium',
								isToday && 'bg-[#6b4df0] text-white',
								outside && 'text-dim'
							]}
							datetime={d}
							aria-current={isToday ? 'date' : undefined}
						>
							{toDate(d).getDate()}
						</time>
						{#if list.length > shown.length}
							<span class="text-[10.5px] text-muted">+{list.length - shown.length}</span>
						{/if}
					</div>
					{#each shown as { event: ev } (ev.id)}
						{@render chip(ev)}
					{/each}
				</a>
			{/each}
		</div>
	{/if}

	{#snippet footer()}<OpenLink section="calendar" label="Open calendar" date={cursor} />{/snippet}
</Card>
