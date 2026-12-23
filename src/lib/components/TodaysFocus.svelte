<script lang="ts">
	import AddItem from './AddItem.svelte';
	import Card from './Card.svelte';
	import Checkbox from './Checkbox.svelte';
	import OpenLink from './OpenLink.svelte';
	import TagChip from './TagChip.svelte';
	import { planner } from '#lib/store.svelte.ts';

	const ROWS = 6;

	// On a busy day, open tasks come before finished ones so they are not cut off.
	const shown = $derived.by(() => {
		const { focus } = planner;
		if (focus.length <= ROWS) return focus;
		return [...focus.filter((t) => !t.doneOn), ...focus.filter((t) => t.doneOn)].slice(0, ROWS);
	});
	const more = $derived(planner.focus.length - shown.length);
</script>

<Card title="Today's Focus" icon="target" id="tasks">
	{#snippet actions()}
		{#if planner.focus.some((t) => t.doneOn)}
			<button
				class="rounded-md px-1.5 py-1 text-xs text-muted hover:bg-white/5 hover:text-white"
				onclick={() => {
					for (const task of planner.focus) if (task.doneOn) task.cleared = true;
				}}
			>
				Clear done
			</button>
		{/if}
	{/snippet}

	<ul class="-mt-1 mb-2 divide-y divide-hairline border-b border-hairline text-[13px]">
		{#each shown as task (task.id)}
			<li class="flex items-center gap-2">
				<div class="min-w-0 flex-1">
					<Checkbox checked={!!task.doneOn} onchange={() => planner.toggleTask(task)}>
						{task.text}
					</Checkbox>
				</div>
				{#if planner.isLate(task)}<span class="text-[11px] text-[#ff8095]">Late</span>{/if}
				<TagChip name={task.tag} />
			</li>
		{:else}
			<li class="py-2.5 text-muted">All clear. Add something to focus on.</li>
		{/each}
	</ul>
	<AddItem
		label="Add new task"
		onadd={(text) => planner.addTask({ text, tag: 'Personal', due: planner.today })}
	/>

	{#snippet footer()}
		<OpenLink section="tasks" label={more > 0 ? `${more} more · Open tasks` : 'Open tasks'} />
	{/snippet}
</Card>
