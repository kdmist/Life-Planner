<script lang="ts">
	import type { Snippet } from 'svelte';
	import Sidebar from './Sidebar.svelte';
	import TopBar from './TopBar.svelte';

	let { title, children }: { title: string; children: Snippet } = $props();
</script>

<svelte:head>
	<title>{title} · Life Planner</title>
</svelte:head>

<!-- A section on a page of its own, as tall as the screen, with the sidebar next to it. -->
<div
	class="flex h-dvh flex-col lg:grid lg:grid-cols-[196px_minmax(0,1fr)] xl:grid-cols-[236px_minmax(0,1fr)]"
>
	<TopBar />
	<Sidebar />
	<main class="min-h-0 flex-1">{@render children()}</main>
</div>
