<script lang="ts">
	import Checkbox from '../Checkbox.svelte';
	import Icon from '../Icon.svelte';
	import { addDays, formatDay, formatTime } from '#lib/dates.ts';
	import type { Occurrence } from '#lib/events.ts';
	import { hue } from '#lib/hue.ts';
	import { planner } from '#lib/store.svelte.ts';

	let {
		day,
		onopen,
		oncreate
	}: { day: string; onopen: (occurrence: Occurrence) => void; oncreate: () => void } = $props();

	const events = $derived(planner.eventsOn(day));
	const tasks = $derived(planner.tasksDue(day));
	const nearby = $derived(
		{
			[planner.today]: 'Today',
			[addDays(planner.today, 1)]: 'Tomorrow',
			[addDays(planner.today, -1)]: 'Yesterday'
		}[day]
	);
</script>

<div class="p-4.5">
	<p class="h-4.5 text-xs text-[#a9a4e8]">{nearby}</p>
	<h3 class="text-base font-semibold">
		{formatDay(day, { weekday: 'long', day: 'numeric', month: 'long' })}
	</h3>

	<ul class="mt-4 space-y-2">
		{#each events as occurrence (occurrence.event.id)}
			{const event = $derived(occurrence.event)}
			<li style={hue(event.hue)}>
				<button
					class="flex w-full gap-3 rounded-lg border border-line bg-raised p-3 text-left hover:border-(--c)/60"
					onclick={() => onopen(occurrence)}
				>
					<span class="w-1 shrink-0 rounded-full bg-(--c)"></span>
					<span class="min-w-0 flex-1">
						<span class="flex items-center justify-between gap-2 text-[13px] font-medium">
							<span class="wrap-anywhere">{event.title}</span>
							{#if event.repeat !== 'none'}
								<span class="text-muted" title="Repeats {event.repeat}">
									<Icon name="repeat" size={13} />
								</span>
							{/if}
						</span>
						<span class="mt-0.5 block text-xs text-soft">
							{#if event.start === null || event.end === null}
								All day
							{:else}
								{formatTime(event.start)} – {formatTime(event.end)}
							{/if}
						</span>
						{#if event.notes}
							<span class="mt-1.5 line-clamp-2 text-xs text-muted">{event.notes}</span>
						{/if}
					</span>
				</button>
			</li>
		{:else}
			<li class="text-[13px] text-muted">No events. Enjoy the free day.</li>
		{/each}
	</ul>

	<button
		class="mt-2.5 flex h-9 items-center gap-2.5 rounded-md pr-2.5 pl-0.5 text-[13px] text-[#a9a4e8] hover:text-white"
		onclick={oncreate}
	>
		<Icon name="plus" size={14} />Add event
	</button>

	{#if tasks.length}
		<h4 class="mt-4 border-t border-hairline pt-4 text-[13px] font-semibold">Tasks due</h4>
		<ul class="mt-1.5 text-[13px]">
			{#each tasks as task (task.id)}
				<li>
					<Checkbox checked={!!task.doneOn} onchange={() => planner.toggleTask(task)}>
						{task.text}
					</Checkbox>
				</li>
			{/each}
		</ul>
	{/if}
</div>
