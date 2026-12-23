<script lang="ts">
	import type { Money } from '#lib/planner.ts';
	import { planner } from '#lib/store.svelte.ts';
	import { field, fieldLabel } from '#lib/ui.ts';

	let {
		label,
		value = $bindable(),
		id,
		placeholder = '0',
		autofocus = false,
		optional = false
	}: {
		label: string;
		/** Whole cents; undefined while empty */
		value: Money | undefined;
		id?: string;
		placeholder?: string;
		autofocus?: boolean;
		/** Shows that the field may stay empty */
		optional?: boolean;
	} = $props();

	const generated = $props.id();
	const inputId = $derived(id ?? generated);

	// The field shows plain units ("1250" or "12.50"); the planner keeps cents.
	let text = $state(value === undefined ? '' : String(value / 100));

	function oninput(e: Event & { currentTarget: HTMLInputElement }) {
		text = e.currentTarget.value;
		const n = Number(text.replace(',', '.'));
		value = text.trim() === '' || Number.isNaN(n) ? undefined : Math.round(n * 100);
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
		data-autofocus={autofocus ? '' : undefined}
		{oninput}
	/>
</div>
