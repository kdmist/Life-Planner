<script lang="ts">
	import { page } from '$app/state';
	import Icon from './Icon.svelte';
	import { PLANNER_GOOGLE_CLIENT_ID } from '$app/env/public';
	import { openSection } from '#lib/open.ts';
	import { nav } from '#lib/planner.ts';
	import { planner } from '#lib/store.svelte.ts';
	import { sync } from '#lib/sync.svelte.ts';

	const current = $derived(page.url.pathname);
</script>

<aside
	class="flex flex-col border-b border-hairline bg-side px-4 py-3.5 lg:rounded-br-xl lg:border-r lg:pt-6.5 lg:pb-7"
>
	<div class="flex items-center gap-2.5 pb-3 lg:block lg:px-2.5 lg:pb-6.5">
		<svg class="size-7.5 lg:mb-3.5 lg:size-10" viewBox="0 0 32 32" aria-hidden="true">
			<rect x="1.5" y="1.5" width="29" height="29" rx="7" fill="#fff" />
			<path
				d="M10 9v14h6M18 23V9h3.5a3.5 3.5 0 0 1 0 7H18"
				fill="none"
				stroke="#0b0d15"
				stroke-width="2.6"
				stroke-linecap="round"
				stroke-linejoin="round"
			/>
		</svg>
		<p class="text-xl font-bold tracking-tight">Life Planner</p>
		<p class="ml-auto text-xs text-muted [word-spacing:3px] lg:mt-1.5 lg:ml-0">
			Plan · Focus · Achieve
		</p>
	</div>

	<nav aria-label="Main">
		<ul class="flex gap-1 overflow-x-auto [scrollbar-width:none] lg:flex-col">
			{#each nav as item (item.label)}
				<li>
					<a
						href={item.href}
						class="flex items-center gap-3 rounded-[9px] border border-transparent px-3 py-2.5 whitespace-nowrap text-soft hover:bg-white/5 hover:text-white aria-[current]:border-purple/40 aria-[current]:bg-purple/25 aria-[current]:text-white"
						aria-current={current === item.href ? 'page' : undefined}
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
			class="mt-3 flex items-center gap-3 rounded-[9px] border border-line px-3 py-2.5 text-[12.5px] leading-snug text-soft hover:text-white lg:mt-5"
			onclick={(e) => openSection(e, 'settings')}
		>
			<span class="shrink-0"><Icon name={planner.account ? 'refresh' : 'user'} size={16} /></span>
			<span role="status">{sync.message || 'Sign in to sync your devices'}</span>
		</a>
	{/if}

	<p
		class="mt-auto hidden px-2.5 pt-10 text-[12.5px] leading-relaxed text-soft after:mt-3.5 after:block after:h-0.5 after:w-6 after:rounded-full after:bg-purple lg:block"
	>
		Small steps<br />every day create<br />big results.
	</p>
</aside>
