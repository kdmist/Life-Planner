<script lang="ts">
	import Card from './Card.svelte';
	import Icon from './Icon.svelte';
	import OpenLink from './OpenLink.svelte';
	import Tile from './Tile.svelte';
	import { formatDay, weekOf } from '#lib/dates.ts';
	import { isPlanned } from '#lib/habits.ts';
	import { planner } from '#lib/store.svelte.ts';

	const ROWS = 6;

	const month = $derived(formatDay(planner.today, { month: 'long', year: 'numeric' }));
	const week = $derived(
		weekOf(planner.today, planner.weekStart).map((day) => ({
			day,
			name: formatDay(day, { weekday: 'long' })
		}))
	);
	const more = $derived(planner.data.habits.length - ROWS);
</script>

<Card title="Habits Tracker" icon="leaf" iconClass="text-green" id="habits" class="flex flex-col">
	{#snippet actions()}<span class="text-xs text-soft">{month}</span>{/snippet}

	<table class="mb-auto w-full text-[13px]">
		<thead class="text-[12.5px]">
			<tr>
				<th scope="col" class="pb-2.5 text-left font-medium">Habit</th>
				{#each week as { day, name } (day)}
					<th scope="col" class="pb-2.5 font-medium">
						<abbr class="no-underline" title={name}>{name[0]}</abbr>
					</th>
				{/each}
			</tr>
		</thead>
		<tbody class="divide-y divide-hairline border-t border-hairline">
			{#each planner.data.habits.slice(0, ROWS) as habit (habit.id)}
				<tr>
					<th scope="row" class="text-left font-medium">
						<span class="flex items-center gap-2.5 py-2.5">
							<Tile icon={habit.icon} color={habit.hue} />
							<span class="wrap-break-word">{habit.name}</span>
						</span>
					</th>
					{#each week as { day, name } (day)}
						{const done = $derived(habit.done.includes(day))}
						<td class="text-center">
							<button
								class="group inline-grid h-8 w-6 place-items-center rounded-lg disabled:cursor-default disabled:opacity-50 sm:w-7"
								aria-pressed={done}
								disabled={day > planner.today || (!done && !isPlanned(habit, day))}
								aria-label="{habit.name}, {name}"
								onclick={() => planner.toggleHabit(habit, day)}
							>
								{#if done || isPlanned(habit, day)}
									<span
										class="grid size-5 place-items-center rounded-full border-[1.5px] border-dim text-transparent group-enabled:group-hover:border-green group-aria-pressed:border-green group-aria-pressed:bg-green group-aria-pressed:text-canvas"
									>
										<Icon name="check" size={12} stroke={3} />
									</span>
								{:else}
									<span class="size-1 rounded-full bg-dim" title="Not planned"></span>
								{/if}
							</button>
						</td>
					{/each}
				</tr>
			{:else}
				<tr><td colspan="8" class="py-3 text-muted">No habits yet. Open habits to add one.</td></tr>
			{/each}
		</tbody>
	</table>

	{#snippet footer()}
		<OpenLink section="habits" label={more > 0 ? `${more} more · Open habits` : 'Open habits'} />
	{/snippet}
</Card>
