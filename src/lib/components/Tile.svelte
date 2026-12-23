<script lang="ts">
	import { hue } from '#lib/hue.ts';
	import type { IconName } from '#lib/icons.ts';
	import type { Hue } from '#lib/planner.ts';
	import Icon from './Icon.svelte';

	let { icon, color }: { icon: IconName; color: Hue } = $props();
</script>

<span
	class="grid size-8.5 shrink-0 place-items-center rounded-[9px] bg-(--c) text-white max-[480px]:size-7"
	style={hue(color)}
>
	<Icon name={icon} />
</span>
