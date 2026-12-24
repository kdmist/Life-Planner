<script lang="ts">
	import { parseAmount } from '#lib/money.ts';
	import type { Money } from '#lib/planner.ts';
	import { planner } from '#lib/store.svelte.ts';
	import { field, fieldError, fieldLabel } from '#lib/ui.ts';

	let {
		label,
		value = $bindable(),
		id,
		placeholder = '0',
		autofocus = false,
		optional = false
	}: {
		label: string;
		/** Whole cents; undefined while empty or not a valid amount */
		value: Money | undefined;
		id?: string;
		placeholder?: string;
		autofocus?: boolean;
		/** Shows that the field may stay empty */
		optional?: boolean;
	} = $props();

	const generated = $props.id();
	const inputId = $derived(id ?? generated);

	// The field shows plain units ("1250", "1,250" or "12.50"); the planner keeps cents.
	let text = $state(value === undefined ? '' : String(value / 100));
	let left = $state(false);
	const invalid = $derived(parseAmount(text) === null);

	function oninput(e: Event & { currentTarget: HTMLInputElement }) {
		text = e.currentTarget.value;
		value = parseAmount(text) ?? undefined;
	}
</script>

<div>
	<label class={fieldLabel} for={inputId}>
		{label}
		<span class="text-muted">({planner.data.settings.currency}{optional ? ', optional' : ''})</span>
	</label>
	<input
		id={inputId}
		type="text"
		inputmode="decimal"
		class="{field} tabular-nums"
		value={text}
		{placeholder}
		autocomplete="off"
		aria-invalid={left && invalid ? true : undefined}
		data-autofocus={autofocus ? '' : undefined}
		{oninput}
		onblur={() => (left = true)}
	/>
	{#if left && invalid}
		<p class={fieldError} role="alert">Enter an amount like 1,250 or 12.50.</p>
	{/if}
</div>
