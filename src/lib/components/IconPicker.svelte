<script lang="ts">
	import type { IconName } from '#lib/icons.ts';
	import { fieldLabel } from '#lib/ui.ts';
	import Icon from './Icon.svelte';

	let { options, value = $bindable() }: { options: IconName[]; value: IconName } = $props();

	const name = $props.id();
</script>

<fieldset>
	<legend class={fieldLabel}>Icon</legend>
	<div class="flex flex-wrap gap-1.5">
		{#each options as icon (icon)}
			<label
				class="grid size-9 cursor-pointer place-items-center rounded-lg border border-line text-soft hover:text-white has-checked:border-purple/60 has-checked:bg-purple/20 has-checked:text-white has-focus-visible:outline-2 has-focus-visible:outline-purple"
			>
				<input
					type="radio"
					class="sr-only"
					{name}
					checked={value === icon}
					onchange={() => (value = icon)}
					aria-label={icon}
				/>
				<Icon name={icon} />
			</label>
		{/each}
	</div>
</fieldset>
