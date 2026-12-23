<script lang="ts">
	import Bar from './Bar.svelte';
	import Icon from './Icon.svelte';
	import OpenLink from './OpenLink.svelte';
	import Tile from './Tile.svelte';
	import { hue } from '#lib/hue.ts';
	import type { IconName } from '#lib/icons.ts';
	import type { Section } from '#lib/open.ts';
	import type { Hue } from '#lib/planner.ts';

	let {
		label,
		value,
		icon,
		badge,
		color,
		delta,
		progress,
		section
	}: {
		label: string;
		value: string;
		icon: IconName;
		badge: IconName;
		color: Hue;
		delta?: string;
		progress?: number;
		/** Shows an arrow that opens this section */
		section?: Section;
	} = $props();
</script>

<article
	class="rounded-xl border border-line bg-linear-160 from-[color-mix(in_oklab,var(--c)_10%,var(--color-raised))] to-panel to-70% px-4.5 py-4"
	style={hue(color)}
>
	<div class="mb-3.5 flex items-center justify-between">
		<Tile {icon} {color} />
		<span class="text-[color-mix(in_oklab,var(--c)_80%,var(--color-ink))]">
			<Icon name={badge} size={24} stroke={1.5} />
		</span>
	</div>
	<h2 class="text-[13.5px] font-medium">{label}</h2>
	<p class="mt-1 mb-2 text-[27px] leading-tight font-bold tracking-tight">{value}</p>
	<div class="flex min-h-4.5 items-center gap-1.5 text-xs text-soft">
		{#if progress !== undefined}
			<div class="mr-1 flex-1"><Bar pct={progress} {color} /></div>
			{progress}%
		{:else}
			<span class="text-green"><Icon name="arrowUp" size={13} stroke={2.2} /></span>
			{delta}
		{/if}
		{#if section}
			<span class="-my-1 -mr-2 ml-auto">
				<OpenLink {section} label="Open {section}" hideLabel />
			</span>
		{/if}
	</div>
</article>
