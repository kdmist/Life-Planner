<script lang="ts">
	import Logo from './Logo.svelte';
	import NavLinks from './NavLinks.svelte';
</script>

<!-- Wide screens only; TopBar takes its place on smaller ones. -->
<aside
	class="hidden flex-col rounded-br-xl border-r border-b border-hairline bg-side px-4 pt-6.5 pb-7 lg:flex"
>
	<div class="px-2.5 pb-6.5">
		<Logo class="mb-3.5 size-10" />
		<p class="text-xl font-bold tracking-tight">Life Planner</p>
		<p class="mt-1.5 text-xs text-muted [word-spacing:3px]">Plan · Focus · Achieve</p>
	</div>

	<NavLinks />

	<p
		class="mt-auto px-2.5 pt-10 text-[12.5px] leading-relaxed text-soft after:mt-3.5 after:block after:h-0.5 after:w-6 after:rounded-full after:bg-purple"
	>
		Small steps<br />every day create<br />big results.
	</p>
</aside>
