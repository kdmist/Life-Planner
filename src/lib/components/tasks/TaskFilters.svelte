<script lang="ts">
	import Bar from '../Bar.svelte';
	import Icon from '../Icon.svelte';
	import { hue } from '#lib/hue.ts';
	import { priorities, type Priority } from '#lib/planner.ts';
	import { planner } from '#lib/store.svelte.ts';

	let {
		tag = $bindable(),
		priority = $bindable()
	}: { tag: string | null; priority: Priority | null } = $props();

	const open = $derived(planner.data.tasks.filter((t) => !t.doneOn));
	const doneToday = $derived(planner.data.tasks.filter((t) => t.doneOn === planner.today).length);
	const today = $derived(doneToday + open.filter(planner.isDue).length);

	const levels: Priority[] = [3, 2, 1];
	const choice =
		'flex shrink-0 items-center gap-2 rounded-lg border border-line px-2.5 py-1.5 text-[13px] whitespace-nowrap text-soft hover:bg-white/5 hover:text-white aria-pressed:border-purple/50 aria-pressed:bg-purple/20 aria-pressed:text-white @4xl:w-full @4xl:border-transparent';
	const count = 'ml-auto text-xs text-muted';
	const heading = 'hidden px-2.5 pb-1.5 text-xs text-muted @4xl:block';
</script>

<div class="border-b border-line p-4.5 @4xl:border-0">
	<div>
		<p class="mb-2 flex items-baseline justify-between text-[13px]">
			<span class="font-semibold">Today</span>
			<span class="text-xs text-soft">
				{today ? `${doneToday} of ${today} done` : 'Nothing due'}
			</span>
		</p>
		<Bar pct={today ? (doneToday / today) * 100 : 0} color="green" />
	</div>

	<div
		class="mt-3.5 flex gap-2 overflow-x-auto [scrollbar-width:none] @4xl:mt-6 @4xl:flex-col @4xl:gap-5"
	>
		<div class="flex gap-2 @4xl:block" role="group" aria-label="Filter by tag">
			<p class={heading}>Tags</p>
			{#each planner.data.tags as t (t.name)}
				<button
					class={choice}
					aria-pressed={tag === t.name}
					onclick={() => (tag = tag === t.name ? null : t.name)}
				>
					<span class="size-2.5 rounded-full bg-(--c)" style={hue(t.hue)}></span>
					<span class="truncate">{t.name}</span>
					<span class={count}>{open.filter((task) => task.tag === t.name).length}</span>
				</button>
			{/each}
		</div>
		<div class="flex gap-2 @4xl:block" role="group" aria-label="Filter by priority">
			<p class={heading}>Priority</p>
			{#each levels as level (level)}
				<button
					class={choice}
					aria-pressed={priority === level}
					onclick={() => (priority = priority === level ? null : level)}
				>
					<span class="text-(--c)" style={hue(priorities[level].hue)}>
						<Icon name="flag" size={14} stroke={2} />
					</span>
					{priorities[level].label}
					<span class={count}>{open.filter((task) => task.priority === level).length}</span>
				</button>
			{/each}
		</div>
	</div>
</div>
