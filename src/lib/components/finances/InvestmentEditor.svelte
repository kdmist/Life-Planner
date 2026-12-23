<script lang="ts">
	import EditorForm from '../EditorForm.svelte';
	import MoneyInput from '../MoneyInput.svelte';
	import {
		investmentTypes,
		type Investment,
		type InvestmentDraft,
		type InvestmentType,
		type Money
	} from '#lib/planner.ts';
	import { field, fieldError, fieldLabel, picked, pill } from '#lib/ui.ts';

	let {
		investment,
		onsave,
		ondelete,
		oncancel
	}: {
		/** Left out for a new one */
		investment?: Investment;
		onsave: (draft: InvestmentDraft) => void;
		ondelete: () => void;
		oncancel: () => void;
	} = $props();

	// svelte-ignore state_referenced_locally
	const start = investment;

	let title = $state(start?.title ?? '');
	let type = $state<InvestmentType>(start?.type ?? 'mmf');
	let invested = $state<Money | undefined>(start?.invested || undefined);
	let value = $state<Money | undefined>(start?.value || undefined);
	let started = $state(start?.started ?? '');
	let tried = $state(false);

	function submit() {
		tried = true;
		if (!title.trim() || !invested) return;
		onsave({
			title: title.trim(),
			type,
			invested,
			value: value ?? invested,
			started: started || undefined
		});
	}
</script>

<EditorForm
	title={investment ? 'Edit investment' : 'New investment'}
	submitLabel={investment ? 'Save' : 'Add investment'}
	onsubmit={submit}
	{oncancel}
	ondelete={investment && ondelete}
>
	<div>
		<label class={fieldLabel} for="investment-title">Investment</label>
		<input
			id="investment-title"
			data-autofocus
			class={field}
			bind:value={title}
			placeholder="The fund, the SACCO, the shares…"
			maxlength="60"
			autocomplete="off"
		/>
		{#if tried && !title.trim()}
			<p class={fieldError} role="alert">Give it a name.</p>
		{/if}
	</div>

	<fieldset>
		<legend class={fieldLabel}>Type</legend>
		<div class="flex flex-wrap gap-1.5">
			{#each Object.keys(investmentTypes) as InvestmentType[] as option (option)}
				<label class={[pill, type === option && picked]}>
					<input
						type="radio"
						class="sr-only"
						name="investment-type"
						checked={type === option}
						onchange={() => (type = option)}
					/>
					{investmentTypes[option]}
				</label>
			{/each}
		</div>
	</fieldset>

	<div>
		<MoneyInput label="Amount invested" bind:value={invested} />
		{#if tried && !invested}
			<p class={fieldError} role="alert">Enter the amount.</p>
		{/if}
	</div>

	<MoneyInput label="Worth now" bind:value={value} placeholder="Same as invested" />

	<div>
		<label class={fieldLabel} for="investment-started">Started</label>
		<input id="investment-started" type="date" class={field} bind:value={started} />
	</div>
</EditorForm>
