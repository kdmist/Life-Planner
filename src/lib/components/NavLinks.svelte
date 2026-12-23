<script lang="ts">
	import { page } from '$app/state';
	import { PLANNER_GOOGLE_CLIENT_ID } from '$app/env/public';
	import { openSection } from '#lib/open.ts';
	import { nav } from '#lib/planner.ts';
	import { planner } from '#lib/store.svelte.ts';
	import { sync } from '#lib/sync.svelte.ts';
	import Icon from './Icon.svelte';

	/** `onfollow` runs when a link is used, also one to the page that is already open. */
	let { onfollow }: { onfollow?: () => void } = $props();

	const current = $derived(page.url.pathname);
</script>

<nav aria-label="Main">
	<ul class="flex flex-col gap-1">
		{#each nav as item (item.label)}
			<li>
				<a
					href={item.href}
					class="flex items-center gap-3 rounded-[9px] border border-transparent px-3 py-3 text-soft hover:bg-white/5 hover:text-white aria-[current]:border-purple/40 aria-[current]:bg-purple/25 aria-[current]:text-white max-lg:text-[15px] lg:py-2.5"
					aria-current={current === item.href ? 'page' : undefined}
					onclick={onfollow}
				>
					<Icon name={item.icon} />
					{item.label}
				</a>
			</li>
		{/each}
	</ul>
</nav>

{#if PLANNER_GOOGLE_CLIENT_ID && (sync.message || !planner.account)}
	<a
		href="/settings"
		class="mt-5 flex items-center gap-3 rounded-[9px] border border-line px-3 py-2.5 text-[12.5px] leading-snug text-soft hover:text-white"
		onclick={(e) => {
			onfollow?.();
			openSection(e, 'settings');
		}}
	>
		<span class="shrink-0"><Icon name={planner.account ? 'refresh' : 'user'} size={16} /></span>
		<span role="status">{sync.message || 'Sign in to sync your devices'}</span>
	</a>
{/if}
