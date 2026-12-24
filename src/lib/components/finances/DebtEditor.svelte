<script lang="ts">
	import Checkbox from '../Checkbox.svelte';
	import EditorForm from '../EditorForm.svelte';
	import MoneyInput from '../MoneyInput.svelte';
	import Segmented from '../Segmented.svelte';
	import type { Debt, DebtDraft, Money } from '#lib/planner.ts';
	import { field, fieldError, fieldLabel } from '#lib/ui.ts';

	let {
		debt,
		onsave,
		ondelete,
		oncancel
	}: {
		/** Left out for a new debt */
		debt?: Debt;
		onsave: (draft: DebtDraft) => void;
		ondelete: () => void;
		oncancel: () => void;
	} = $props();

	// svelte-ignore state_referenced_locally
	const start = debt;

	let person = $state(start?.person ?? '');
	let direction = $state<Debt['direction']>(start?.direction ?? 'owe');
	let total = $state<Money | undefined>(start?.total || undefined);
	let paid = $state<Money | undefined>(start?.paid || undefined);
	let due = $state(start?.due ?? '');
	let settled = $state(start?.settled ?? false);
	let note = $state(start?.note ?? '');
	let tried = $state(false);
	const overpaid = $derived(!settled && !!total && (paid ?? 0) > total);

	function submit() {
		tried = true;
		if (!person.trim() || !total || overpaid) return;
		onsave({
			person: person.trim(),
			direction,
			total,
			paid: settled ? total : (paid ?? 0),
			due: due || undefined,
			settled: settled || undefined,
			note: note.trim() || undefined
		});
	}
</script>

<EditorForm
	title={debt ? 'Edit debt' : 'New debt'}
	submitLabel={debt ? 'Save' : 'Add debt'}
	onsubmit={submit}
	{oncancel}
	ondelete={debt && ondelete}
>
	<Segmented
		legend="Which way"
		options={[
			{ value: 'owe', label: 'I owe' },
			{ value: 'owed', label: 'Owed to me' }
		]}
		bind:value={direction}
	/>

	<div>
		<label class={fieldLabel} for="debt-person">{direction === 'owe' ? 'To whom' : 'Who'}</label>
		<input
			id="debt-person"
			data-autofocus
			class={field}
			bind:value={person}
			placeholder="A person, a SACCO, a shop…"
			maxlength="60"
			autocomplete="off"
		/>
		{#if tried && !person.trim()}
			<p class={fieldError} role="alert">Say who it is.</p>
		{/if}
	</div>

	<div>
		<MoneyInput label="Total" bind:value={total} />
		{#if tried && !total}
			<p class={fieldError} role="alert">Enter the amount.</p>
		{/if}
	</div>

	<div>
		<MoneyInput label="Paid so far" bind:value={paid} placeholder="0" />
		{#if tried && overpaid}
			<p class={fieldError} role="alert">Paid can’t be more than the total.</p>
		{/if}
	</div>

	<div>
		<label class={fieldLabel} for="debt-due">Due</label>
		<input id="debt-due" type="date" class={field} bind:value={due} />
	</div>

	<Checkbox checked={settled} onchange={() => (settled = !settled)}>Settled</Checkbox>

	<div>
		<label class={fieldLabel} for="debt-note">Note</label>
		<input
			id="debt-note"
			class={field}
			bind:value={note}
			placeholder="Optional"
			maxlength="200"
			autocomplete="off"
		/>
	</div>
</EditorForm>
