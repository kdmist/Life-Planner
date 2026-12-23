<script lang="ts">
	import Card from './Card.svelte';
	import MountainScene from './MountainScene.svelte';
</script>

<Card title="Motivational Card" icon="hexagon">
	<div
		class="relative h-42 overflow-hidden rounded-[10px] border border-line after:absolute after:inset-0 after:bg-linear-to-r after:from-canvas/75 after:to-canvas/15"
	>
		<MountainScene palette="night" />
		<p
			class="absolute top-1/2 left-4.5 z-10 -translate-y-1/2 text-lg leading-normal font-medium after:mt-3 after:block after:h-0.5 after:w-14 after:rounded-full after:bg-purple"
		>
			A little progress<br />each day adds up<br />to big results.
		</p>
	</div>
</Card>
