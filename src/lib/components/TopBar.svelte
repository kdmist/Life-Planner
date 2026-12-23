<script lang="ts">
	import { planner } from '#lib/store.svelte.ts';
	import { sync } from '#lib/sync.svelte.ts';
	import Avatar from './Avatar.svelte';
	import CloseButton from './CloseButton.svelte';
	import Icon from './Icon.svelte';
	import Logo from './Logo.svelte';
	import NavLinks from './NavLinks.svelte';

	let menu = $state<HTMLDialogElement>();
	const close = () => menu?.close();
</script>

<!-- A menu left open would block the page once the sidebar is back, as after turning a tablet. -->
<svelte:window onresize={() => matchMedia('(min-width: 64rem)').matches && close()} />

<!-- Small screens only; on wide ones there is room for Sidebar. -->
<header
	class="sticky top-0 z-20 flex h-14 shrink-0 items-center border-b border-hairline bg-side/95 pr-1.5 pl-4 backdrop-blur-sm lg:hidden"
>
	<a href="/" class="flex items-center gap-2.5 text-lg font-bold tracking-tight">
		<Logo class="size-7.5" />Life Planner
	</a>
	<button
		class="relative ml-auto grid size-11 place-items-center rounded-full hover:bg-white/8"
		aria-label={sync.message ? `Open menu. ${sync.message}` : 'Open menu'}
		aria-haspopup="dialog"
		onclick={() => menu?.showModal()}
	>
		<Icon name="menu" size={23} stroke={2} />
		{#if sync.message}
			<span class="absolute top-2 right-2 size-2.5 rounded-full border-2 border-side bg-orange"></span>
		{/if}
	</button>
</header>

<!-- The close button opens on the spot of the menu button. -->
<dialog
	bind:this={menu}
	class="my-0 mr-0 ml-auto h-dvh max-h-none w-[min(20rem,86vw)] max-w-none translate-x-full flex-col overflow-y-auto border-l border-line bg-side px-4 pb-6 text-ink outline-none transition-discrete duration-200 backdrop:bg-black/65 backdrop:backdrop-blur-xs open:flex open:translate-x-0 motion-safe:transition-[translate,display,overlay] motion-safe:starting:open:translate-x-full"
	aria-label="Menu"
	onpointerdown={(e) => e.target === menu && e.offsetX < 0 && close()}
>
	<div class="-mr-2.5 flex h-14 shrink-0 items-center justify-between pl-3">
		<p class="text-xs text-muted [word-spacing:3px]">Plan · Focus · Achieve</p>
		<CloseButton label="Close menu" onclick={close} />
	</div>

	<div class="pt-2">
		<NavLinks onfollow={close} />
	</div>

	{#if planner.account}
		<div class="mt-auto flex items-center gap-3 px-3 pt-8">
			<Avatar class="size-9 text-xs" />
			<div class="min-w-0">
				<p class="truncate">{planner.account.name}</p>
				<p class="truncate text-xs text-muted">{planner.account.email}</p>
			</div>
		</div>
	{/if}
</dialog>
