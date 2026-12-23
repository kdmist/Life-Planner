<script lang="ts">
	import Icon from '../Icon.svelte';
	import {
		addDays,
		formatDay,
		formatMinutes,
		formatTime,
		formatWeek,
		relativeDay,
		sameWeek,
		weekOf
	} from '#lib/dates.ts';
	import { planner } from '#lib/store.svelte.ts';
	import { iconButton } from '#lib/ui.ts';

	/** The day whose sessions are listed; the chart shows its week */
	let day = $state(planner.today);

	const week = $derived(weekOf(day, planner.weekStart));
	const thisWeek = $derived(sameWeek(day, planner.today, planner.weekStart));
	const bars = $derived(week.map((d) => ({ day: d, minutes: planner.focusMinutes([d]) })));
	const total = $derived(bars.reduce((sum, b) => sum + b.minutes, 0));

	// Whole hours at the top of the chart, with two or three lines in between.
	const hours = $derived(Math.max(1, Math.ceil(Math.max(...bars.map((b) => b.minutes)) / 60)));
	const step = $derived(Math.ceil(hours / 3));
	const top = $derived(Math.ceil(hours / step) * step);
	const lines = $derived(Array.from({ length: top / step + 1 }, (_, i) => i * step));

	const sessions = $derived(
		planner.data.sessions.filter((s) => s.day === day).sort((a, b) => a.at - b.at)
	);

	function move(weeks: number) {
		const next = addDays(day, weeks * 7);
		day = next > planner.today ? planner.today : next;
	}
</script>

<div class="p-4.5">
	<div class="flex items-center">
		<div class="mr-auto">
			<h3 class="text-[13px] font-semibold">
				{thisWeek ? 'This week' : formatWeek(day, planner.weekStart)}
			</h3>
			<p class="mt-1 text-[27px] leading-tight font-bold tracking-tight">{formatMinutes(total)}</p>
		</div>
		<button class={iconButton} aria-label="Previous week" onclick={() => move(-1)}>
			<Icon name="chevronLeft" size={16} />
		</button>
		<button
			class="{iconButton} disabled:pointer-events-none disabled:opacity-30"
			aria-label="Next week"
			disabled={thisWeek}
			onclick={() => move(1)}
		>
			<Icon name="chevronRight" size={16} />
		</button>
	</div>

	<div class="mt-9 grid grid-cols-[1.5rem_1fr]">
		<div class="relative h-36 text-[10.5px] text-muted" aria-hidden="true">
			{#each lines as h (h)}
				<span class="absolute translate-y-1/2" style="bottom: {(h / top) * 100}%">{h}h</span>
			{/each}
		</div>
		<div class="relative h-36">
			{#each lines as h (h)}
				<div
					class={['absolute inset-x-0 border-t', h ? 'border-hairline' : 'border-line']}
					style="bottom: {(h / top) * 100}%"
				></div>
			{/each}
			<div class="absolute inset-0 grid grid-cols-7" role="group" aria-label="Focus per day">
				{#each bars as bar (bar.day)}
					<button
						class="group relative flex flex-col items-center justify-end disabled:pointer-events-none"
						aria-pressed={bar.day === day}
						aria-label="{formatDay(bar.day, { weekday: 'long' })}, {formatMinutes(bar.minutes)}"
						disabled={bar.day > planner.today}
						onclick={() => (day = bar.day)}
					>
						<span
							class="relative w-5 rounded-t-[4px] bg-orange/65 group-hover:bg-orange group-aria-pressed:bg-orange"
							style="height: {(bar.minutes / (top * 60)) * 100}%"
						>
							<span
								class="absolute bottom-full left-1/2 z-10 mb-1.5 hidden -translate-x-1/2 rounded-md bg-[#1a2030] px-1.5 py-0.5 text-[11px] whitespace-nowrap group-hover:block group-aria-pressed:block"
							>
								{formatMinutes(bar.minutes)}
							</span>
						</span>
					</button>
				{/each}
			</div>
		</div>
		<div class="col-start-2 mt-2 grid grid-cols-7 text-center text-[11px]" aria-hidden="true">
			{#each week as d (d)}
				<span class={d === day ? 'font-semibold text-ink' : 'text-muted'}>
					{formatDay(d, { weekday: 'short' })}
				</span>
			{/each}
		</div>
	</div>

	<h4 class="mt-6 border-t border-hairline pt-4 text-[13px] font-semibold">
		{relativeDay(day, planner.today)}
	</h4>
	<ul class="mt-1.5 divide-y divide-hairline text-[13px]">
		{#each sessions as session (session.id)}
			<li class="flex items-center gap-3 py-1.5">
				<span class="min-w-0 flex-1">
					<span class="block truncate">{session.task ?? 'Focus'}</span>
					<span class="text-xs text-muted">Until {formatTime(session.at)}</span>
				</span>
				{formatMinutes(session.minutes)}
				<button
					class={iconButton}
					aria-label="Delete this session"
					onclick={() => planner.deleteSession(session)}
				>
					<Icon name="trash" size={15} />
				</button>
			</li>
		{:else}
			<li class="py-2 text-muted">No focus time on this day.</li>
		{/each}
	</ul>
</div>
