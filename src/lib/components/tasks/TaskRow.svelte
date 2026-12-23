<script lang="ts">
	import Checkbox from '../Checkbox.svelte';
	import Icon from '../Icon.svelte';
	import TagChip from '../TagChip.svelte';
	import { relativeDay } from '#lib/dates.ts';
	import { hue } from '#lib/hue.ts';
	import { priorities, type Task } from '#lib/planner.ts';
	import { planner } from '#lib/store.svelte.ts';

	let {
		task,
		active,
		showDue,
		onopen
	}: {
		task: Task;
		/** Open in the editor */
		active: boolean;
		/** Left out where the group heading already says the day */
		showDue: boolean;
		onopen: () => void;
	} = $props();
</script>

<li
	class={['flex items-center gap-1 px-4.5 text-[13.5px] hover:bg-white/3', active && 'bg-purple/15']}
>
	<Checkbox
		checked={!!task.doneOn}
		label="Done: {task.text}"
		onchange={() => planner.toggleTask(task)}
	/>
	<button
		class="flex min-h-12 min-w-0 flex-1 items-center gap-3 py-2 pl-2 text-left -outline-offset-2"
		onclick={onopen}
	>
		<span class="min-w-0 flex-1">
			<span class={['wrap-anywhere', task.doneOn && 'text-muted line-through']}>{task.text}</span>
			{#if task.notes}
				<span class="mt-0.5 line-clamp-1 text-xs text-muted">{task.notes}</span>
			{/if}
		</span>
		{#if showDue && task.due}
			<span
				class={['shrink-0 text-xs', planner.isLate(task) ? 'text-[#ff8095]' : 'text-muted']}
			>
				{relativeDay(task.due, planner.today)}
			</span>
		{/if}
		{#if task.priority}
			{const priority = $derived(priorities[task.priority])}
			<span class="shrink-0 text-(--c)" style={hue(priority.hue)} title="{priority.label} priority">
				<Icon name="flag" size={15} stroke={2} />
				<span class="sr-only">{priority.label} priority</span>
			</span>
		{/if}
		<TagChip name={task.tag} />
	</button>
</li>
