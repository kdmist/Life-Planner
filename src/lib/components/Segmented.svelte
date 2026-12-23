<script lang="ts" generics="T extends string | number">
	let {
		legend,
		options,
		disabled = false,
		value = $bindable()
	}: {
		legend: string;
		options: { value: T; label: string }[];
		disabled?: boolean;
		value: T;
	} = $props();

	const name = $props.id();
</script>

<fieldset {disabled} class="disabled:opacity-50">
	<legend class="mb-1.5 text-xs text-soft">{legend}</legend>
	<div class="flex rounded-[9px] border border-line bg-canvas p-[3px]">
		{#each options as option (option.value)}
			<label
				class="flex-1 cursor-pointer rounded-md py-1.5 text-center text-[12.5px] text-soft has-checked:bg-[#4f3fd6] has-checked:text-white has-focus-visible:outline-2 has-focus-visible:outline-purple"
			>
				<input
					type="radio"
					class="sr-only"
					{name}
					checked={value === option.value}
					onchange={() => (value = option.value)}
				/>{option.label}
			</label>
		{/each}
	</div>
</fieldset>
