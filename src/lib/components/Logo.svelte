<script lang="ts">
	let { class: size }: { class: string } = $props();
</script>

<svg class={size} viewBox="0 0 32 32" aria-hidden="true">
	<rect x="1.5" y="1.5" width="29" height="29" rx="7" fill="var(--color-ink)" />
	<path
		d="M10 9v14h6M18 23V9h3.5a3.5 3.5 0 0 1 0 7H18"
		fill="none"
		stroke="var(--color-panel)"
		stroke-width="2.6"
		stroke-linecap="round"
		stroke-linejoin="round"
	/>
</svg>
