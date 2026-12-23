<script lang="ts">
	import EditorForm from '../EditorForm.svelte';
	import { addDays } from '#lib/dates.ts';
	import type { Plan, PlanDraft } from '#lib/planner.ts';
	import { planner } from '#lib/store.svelte.ts';
	import { field, fieldError, fieldLabel } from '#lib/ui.ts';

	let {
		plan,
		onsave,
		ondelete,
		oncancel
	}: {
		/** Left out for a new plan */
		plan?: Plan;
		onsave: (draft: PlanDraft) => void;
		ondelete: () => void;
		oncancel: () => void;
	} = $props();

	// The parent makes a new editor for each plan, so only the starting values matter.
	// svelte-ignore state_referenced_locally
	const start = plan;

	let title = $state(start?.title ?? '');
	let statement = $state(start?.statement ?? '');
	// A plan runs 90 days unless told otherwise.
	let from = $state(start?.start ?? planner.today);
	let to = $state(start?.end ?? addDays(planner.today, 89));
	let tried = $state(false);

	const datesOk = $derived(!!from && !!to && from <= to);

	function submit() {
		tried = true;
		if (!title.trim() || !datesOk) return;
		onsave({ title: title.trim(), statement: statement.trim(), start: from, end: to });
	}
</script>

<EditorForm
	title={plan ? 'Edit plan' : 'New plan'}
	submitLabel={plan ? 'Save' : 'Create plan'}
	onsubmit={submit}
	{oncancel}
	ondelete={plan && ondelete}
>
	<div>
		<label class={fieldLabel} for="plan-title">Plan</label>
		<input
			id="plan-title"
			data-autofocus
			class={field}
			bind:value={title}
			placeholder="90-day plan: January to March"
			maxlength="60"
			autocomplete="off"
		/>
		{#if tried && !title.trim()}
			<p class={fieldError} role="alert">Give the plan a name.</p>
		{/if}
	</div>

	<div>
		<label class={fieldLabel} for="plan-statement">The one goal</label>
		<textarea
			id="plan-statement"
			class="{field} h-20 resize-none py-2"
			bind:value={statement}
			placeholder="One sentence: what this plan is for"
			maxlength="300"
		></textarea>
	</div>

	<div class="grid grid-cols-2 gap-3">
		<div>
			<label class={fieldLabel} for="plan-start">Starts</label>
			<input id="plan-start" type="date" class={field} bind:value={from} />
		</div>
		<div>
			<label class={fieldLabel} for="plan-end">Ends</label>
			<input id="plan-end" type="date" class={field} bind:value={to} />
		</div>
	</div>
	{#if tried && !datesOk}
		<p class="{fieldError} -mt-2" role="alert">The plan needs a start and an end, in that order.</p>
	{/if}
</EditorForm>
