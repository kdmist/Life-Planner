<script lang="ts">
	import { hue } from '#lib/hue.ts';
	import { hues, type Hue } from '#lib/planner.ts';
	import { fieldLabel } from '#lib/ui.ts';

	let {
		value = $bindable(),
		none = false
	}: {
		value: Hue | undefined;
		/** Also offer no colour at all */
		none?: boolean;
	} = $props();

	const name = $props.id();
	const swatch =
		'size-7 cursor-pointer rounded-full border-2 border-transparent bg-clip-content p-0.5 has-checked:border-white has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-purple';
</script>

<fieldset>
	<legend class={fieldLabel}>Colour</legend>
	<div class="flex flex-wrap gap-2.5">
		{#if none}
			<label class="{swatch} bg-[#2a3145]">
				<input
					type="radio"
					class="sr-only"
					{name}
					checked={!value}
					onchange={() => (value = undefined)}
					aria-label="none"
				/>
			</label>
		{/if}
		{#each hues as h (h)}
			<label class="{swatch} bg-(--c)" style={hue(h)}>
				<input
					type="radio"
					class="sr-only"
					{name}
					checked={value === h}
					onchange={() => (value = h)}
					aria-label={h}
				/>
			</label>
		{/each}
	</div>
</fieldset>
