<script lang="ts">
	import EditorForm from '../EditorForm.svelte';
	import HuePicker from '../HuePicker.svelte';
	import type { WeekGoal, WeekGoalDraft } from '#lib/planner.ts';
	import { planner } from '#lib/store.svelte.ts';
	import { field, fieldLabel } from '#lib/ui.ts';

	let {
		goal,
		onsave,
		ondelete,
		oncancel
	}: {
		goal: WeekGoal;
		onsave: (draft: WeekGoalDraft) => void;
		ondelete: () => void;
		oncancel: () => void;
	} = $props();

	// The parent makes a new editor for each goal, so only the starting values matter.
	// svelte-ignore state_referenced_locally
	const start = goal;

	let title = $state(start.title);
	let pct = $state(start.pct);
	let color = $state(start.hue);
	let partOf = $state(start.goal ?? '');
	let tried = $state(false);

	function submit() {
		tried = true;
		if (title.trim()) onsave({ title: title.trim(), pct, hue: color, goal: partOf || undefined });
	}
</script>

<EditorForm title="Edit weekly goal" submitLabel="Save" onsubmit={submit} {oncancel} {ondelete}>
	<div>
		<label class={fieldLabel} for="week-goal-title">Goal</label>
		<input
			id="week-goal-title"
			data-autofocus
			class={field}
			bind:value={title}
			maxlength="60"
			autocomplete="off"
		/>
		{#if tried && !title.trim()}
			<p class="mt-1.5 text-xs text-[#ff8095]" role="alert">Give the goal a name.</p>
		{/if}
	</div>

	<div>
		<label class="{fieldLabel} flex justify-between" for="week-goal-pct">
			Progress <span class="text-ink">{pct}%</span>
		</label>
		<input
			id="week-goal-pct"
			type="range"
			class="w-full accent-purple"
			min="0"
			max="100"
			step="10"
			bind:value={pct}
		/>
	</div>

	<div>
		<label class={fieldLabel} for="week-goal-part">Helps with</label>
		<select id="week-goal-part" class={field} bind:value={partOf}>
			<option value="">No long-term goal</option>
			{#each planner.data.goals as g (g.id)}<option value={g.id}>{g.title}</option>{/each}
		</select>
	</div>

	<HuePicker bind:value={color} />
</EditorForm>
