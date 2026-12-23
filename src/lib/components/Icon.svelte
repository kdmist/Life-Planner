<script lang="ts">
	import { icons, type IconName } from '#lib/icons.ts';

	let { name, size = 18, stroke = 1.8 }: { name: IconName; size?: number; stroke?: number } =
		$props();
</script>

<svg
	width={size}
	height={size}
	viewBox="0 0 24 24"
	fill="none"
	stroke="currentColor"
	stroke-width={stroke}
	stroke-linecap="round"
	stroke-linejoin="round"
	aria-hidden="true"
>
	<!-- eslint-disable-next-line svelte/no-at-html-tags -- static markup from icons.ts -->
	{@html icons[name]}
</svg>
