<script lang="ts">
	import EditorForm from '../EditorForm.svelte';
	import MoneyInput from '../MoneyInput.svelte';
	import { keptIns, type KeptIn, type Money, type Saving, type SavingDraft } from '#lib/planner.ts';
	import { field, fieldError, fieldLabel, picked, pill } from '#lib/ui.ts';

	let {
		saving,
		onsave,
		ondelete,
		oncancel
	}: {
		/** Left out for a new one */
		saving?: Saving;
		onsave: (draft: SavingDraft) => void;
		ondelete: () => void;
		oncancel: () => void;
	} = $props();

	// svelte-ignore state_referenced_locally
	const start = saving;

	let title = $state(start?.title ?? '');
	let target = $state<Money | undefined>(start?.target || undefined);
	let saved = $state<Money | undefined>(start?.saved || undefined);
	let keptIn = $state<KeptIn>(start?.keptIn ?? 'bank');
	let due = $state(start?.due ?? '');
	let tried = $state(false);

	function submit() {
		tried = true;
		if (!title.trim() || !target) return;
		onsave({ title: title.trim(), target, saved: saved ?? 0, keptIn, due: due || undefined });
	}
</script>

<EditorForm
	title={saving ? 'Edit saving' : 'New saving'}
	submitLabel={saving ? 'Save' : 'Add saving'}
	onsubmit={submit}
	{oncancel}
	ondelete={saving && ondelete}
>
	<div>
		<label class={fieldLabel} for="saving-title">Saving for</label>
		<input
			id="saving-title"
			data-autofocus
			class={field}
			bind:value={title}
			placeholder="Moving out, a laptop, an emergency fund…"
			maxlength="60"
			autocomplete="off"
		/>
		{#if tried && !title.trim()}
			<p class={fieldError} role="alert">Say what it is for.</p>
		{/if}
	</div>

	<div>
		<MoneyInput label="Target" bind:value={target} />
		{#if tried && !target}
			<p class={fieldError} role="alert">Enter the target.</p>
		{/if}
	</div>

	<MoneyInput label="Saved so far" bind:value={saved} placeholder="0" />

	<fieldset>
		<legend class={fieldLabel}>Kept in</legend>
		<div class="flex flex-wrap gap-1.5">
			{#each Object.keys(keptIns) as KeptIn[] as option (option)}
				<label class={[pill, keptIn === option && picked]}>
					<input
						type="radio"
						class="sr-only"
						name="saving-kept"
						checked={keptIn === option}
						onchange={() => (keptIn = option)}
					/>
					{keptIns[option]}
				</label>
			{/each}
		</div>
	</fieldset>

	<div>
		<label class={fieldLabel} for="saving-due">Target date</label>
		<input id="saving-due" type="date" class={field} bind:value={due} />
	</div>
</EditorForm>
