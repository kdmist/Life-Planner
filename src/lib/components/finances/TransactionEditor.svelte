<script lang="ts">
	import EditorForm from '../EditorForm.svelte';
	import MoneyInput from '../MoneyInput.svelte';
	import Segmented from '../Segmented.svelte';
	import { addDays } from '#lib/dates.ts';
	import { hue } from '#lib/hue.ts';
	import { vias, type Flow, type Money, type TransactionDraft, type Via } from '#lib/planner.ts';
	import { planner } from '#lib/store.svelte.ts';
	import { field, fieldError, fieldLabel, picked, pill } from '#lib/ui.ts';

	let {
		initial,
		isNew,
		onsave,
		ondelete,
		oncancel
	}: {
		initial: TransactionDraft;
		isNew: boolean;
		onsave: (draft: TransactionDraft) => void;
		ondelete: () => void;
		oncancel: () => void;
	} = $props();

	// The parent makes a new editor for each item, so only the starting values matter.
	// svelte-ignore state_referenced_locally
	const start = initial;

	let flow = $state<Flow>(start.flow);
	let amount = $state<Money | undefined>(start.amount || undefined);
	let title = $state(start.title);
	let date = $state(start.date);
	let category = $state(start.category);
	let via = $state<Via>(start.via);
	let note = $state(start.note ?? '');
	let tried = $state(false);

	const quickDays = $derived([
		{ label: 'Today', day: planner.today },
		{ label: 'Yesterday', day: addDays(planner.today, -1) }
	]);

	function submit() {
		tried = true;
		if (!amount || !title.trim() || !date) return;
		onsave({
			flow,
			amount,
			title: title.trim(),
			date,
			category: flow === 'expense' ? category : undefined,
			via,
			note: note.trim() || undefined
		});
	}
</script>

<EditorForm
	title={isNew ? (flow === 'expense' ? 'New expense' : 'New income') : 'Edit'}
	submitLabel={isNew ? 'Log it' : 'Save'}
	onsubmit={submit}
	{oncancel}
	ondelete={isNew ? undefined : ondelete}
>
	<Segmented
		legend="What happened"
		options={[
			{ value: 'expense', label: 'Spent' },
			{ value: 'income', label: 'Received' }
		]}
		bind:value={flow}
	/>

	<div>
		<MoneyInput label="Amount" bind:value={amount} autofocus={isNew} />
		{#if tried && !amount}
			<p class={fieldError} role="alert">Enter an amount.</p>
		{/if}
	</div>

	<div>
		<label class={fieldLabel} for="tx-title">{flow === 'expense' ? 'What for' : 'From'}</label>
		<input
			id="tx-title"
			class={field}
			data-autofocus={isNew ? undefined : ''}
			bind:value={title}
			placeholder={flow === 'expense' ? 'Lunch, matatu, rent…' : 'Salary, a client, a refund…'}
			maxlength="80"
			autocomplete="off"
		/>
		{#if tried && !title.trim()}
			<p class={fieldError} role="alert">Say what it was.</p>
		{/if}
	</div>

	<div>
		<label class={fieldLabel} for="tx-date">When</label>
		<input id="tx-date" type="date" class={field} bind:value={date} />
		<div class="mt-2 flex flex-wrap gap-1.5">
			{#each quickDays as { label, day } (label)}
				<button
					type="button"
					class={[pill, date === day && picked]}
					aria-pressed={date === day}
					onclick={() => (date = day)}
				>
					{label}
				</button>
			{/each}
		</div>
	</div>

	{#if flow === 'expense'}
		<fieldset>
			<legend class={fieldLabel}>Category</legend>
			<div class="flex flex-wrap gap-1.5">
				{#each planner.data.budgets as budget (budget.id)}
					<label class={[pill, category === budget.id && picked]}>
						<input
							type="radio"
							class="sr-only"
							name="tx-category"
							checked={category === budget.id}
							onchange={() => (category = budget.id)}
						/>
						<span class="size-2 rounded-full bg-(--c)" style={hue(budget.hue)}></span>
						{budget.name}
					</label>
				{/each}
				<label class={[pill, !category && picked]}>
					<input
						type="radio"
						class="sr-only"
						name="tx-category"
						checked={!category}
						onchange={() => (category = undefined)}
					/>
					No category
				</label>
			</div>
		</fieldset>
	{/if}

	<Segmented
		legend={flow === 'expense' ? 'Paid with' : 'Received via'}
		options={(Object.keys(vias) as Via[]).map((value) => ({ value, label: vias[value] }))}
		bind:value={via}
	/>

	<div>
		<label class={fieldLabel} for="tx-note">Note</label>
		<input
			id="tx-note"
			class={field}
			bind:value={note}
			placeholder="Optional"
			maxlength="200"
			autocomplete="off"
		/>
	</div>
</EditorForm>
