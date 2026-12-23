<script lang="ts">
	import EditorForm from '../EditorForm.svelte';
	import HuePicker from '../HuePicker.svelte';
	import MoneyInput from '../MoneyInput.svelte';
	import type { Budget, BudgetDraft, Money } from '#lib/planner.ts';
	import { field, fieldError, fieldLabel } from '#lib/ui.ts';

	let {
		budget,
		onsave,
		ondelete,
		oncancel
	}: {
		/** Left out for a new category */
		budget?: Budget;
		onsave: (draft: BudgetDraft) => void;
		ondelete: () => void;
		oncancel: () => void;
	} = $props();

	// svelte-ignore state_referenced_locally
	const start = budget;

	let name = $state(start?.name ?? '');
	let limit = $state<Money | undefined>(start?.limit);
	let color = $state(start?.hue ?? 'purple');
	let tried = $state(false);

	function submit() {
		tried = true;
		if (!name.trim()) return;
		onsave({ name: name.trim(), limit, hue: color });
	}
</script>

<EditorForm
	title={budget ? 'Edit category' : 'New category'}
	submitLabel={budget ? 'Save' : 'Add category'}
	onsubmit={submit}
	{oncancel}
	ondelete={budget && ondelete}
>
	<div>
		<label class={fieldLabel} for="budget-name">Category</label>
		<input
			id="budget-name"
			data-autofocus
			class={field}
			bind:value={name}
			placeholder="Food, transport, rent and bills…"
			maxlength="40"
			autocomplete="off"
		/>
		{#if tried && !name.trim()}
			<p class={fieldError} role="alert">Give the category a name.</p>
		{/if}
	</div>

	<MoneyInput label="Monthly limit" bind:value={limit} optional placeholder="Leave empty to only track" />

	<HuePicker bind:value={color} />
</EditorForm>
