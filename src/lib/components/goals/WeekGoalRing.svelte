<script lang="ts">
	import Ring from '../Ring.svelte';
	import type { WeekGoal } from '#lib/planner.ts';
	import { planner } from '#lib/store.svelte.ts';

	let { goal }: { goal: WeekGoal } = $props();
</script>

<button
	class="rounded-full"
	title="Add 10%"
	aria-label="Add 10% to {goal.title}, now {goal.pct}%"
	onclick={() => planner.stepWeekGoal(goal)}
>
	<Ring pct={goal.pct} color={goal.hue} class="size-10.5 stroke-[3.5]">
		<span class="text-[10px] font-semibold">{goal.pct}%</span>
	</Ring>
</button>
