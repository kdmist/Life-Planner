<script lang="ts">
	import Avatar from './Avatar.svelte';
	import Icon from './Icon.svelte';
	import MountainScene from './MountainScene.svelte';
	import { formatDay } from '#lib/dates.ts';
	import { openSection, type Section } from '#lib/open.ts';
	import { scenes } from '#lib/planner.ts';
	import { planner } from '#lib/store.svelte.ts';

	export type SearchItem = {
		label: string;
		kind: string;
		section: Section;
		/** What to show first */
		target?: Omit<App.PageState, 'section'>;
	};
	let { items }: { items: SearchItem[] } = $props();

	const date = $derived(
		formatDay(planner.today, { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' })
	);

	const settings = $derived(planner.data.settings);
	const greeting = $derived.by(() => {
		const hour = planner.now.getHours();
		return hour < 5 || hour >= 18 ? 'Good evening' : hour < 12 ? 'Good morning' : 'Good afternoon';
	});

	let query = $state('');
	const results = $derived.by(() => {
		const q = query.trim().toLowerCase();
		return q ? items.filter((i) => i.label.toLowerCase().includes(q)).slice(0, 7) : [];
	});
</script>

<header class="relative z-10 h-55 border-b border-line md:h-75" id="home">
	<div
		class="absolute inset-0 overflow-hidden after:absolute after:inset-0 after:bg-linear-to-r after:from-canvas/80 after:via-canvas/25 after:to-transparent"
	>
		<MountainScene palette={settings.sky} hiker />
	</div>

	<div class="absolute inset-x-4 top-4 z-10 flex items-center justify-end gap-2 md:gap-3.5">
		<time class="hidden text-[12.5px] text-white md:block" datetime={planner.today}>{date}</time>
		<div
			class="relative flex h-9.5 flex-1 items-center gap-2 rounded-[10px] border border-line bg-side/90 px-3 text-muted focus-within:border-purple md:w-56 md:flex-none"
			role="search"
		>
			<Icon name="search" size={15} />
			<input
				type="search"
				class="min-w-0 flex-1 text-[13px] text-ink outline-none placeholder:text-muted"
				placeholder="Search anything…"
				aria-label="Search the planner"
				bind:value={query}
				onkeydown={(e) => e.key === 'Escape' && (query = '')}
			/>
			{#if query.trim()}
				<ul
					class="absolute top-full right-0 mt-1.5 w-75 max-w-full rounded-[10px] border border-line bg-raised p-1.5 text-[13px] shadow-2xl shadow-black/60 md:max-w-none"
				>
					{#each results as r, i (i)}
						<li>
							<a
								href="/{r.section}"
								class="flex justify-between gap-3 rounded-md px-2.5 py-2 text-ink hover:bg-over/8 focus-visible:bg-over/8"
								onclick={(e) => {
									query = '';
									openSection(e, r.section, r.target);
								}}
							>
								{r.label}<small class="text-xs text-muted">{r.kind}</small>
							</a>
						</li>
					{:else}
						<li class="px-2.5 py-2">Nothing matches “{query.trim()}”</li>
					{/each}
				</ul>
			{/if}
		</div>
		<button
			class="grid size-9 place-items-center rounded-lg text-white hover:bg-over/10"
			title="Change the sky"
			aria-label="Change the sky"
			onclick={() => (planner.data.settings.sky =
				scenes[(scenes.indexOf(settings.sky) + 1) % scenes.length])}
		>
			<Icon name="sun" size={19} />
		</button>
		<a
			href="/settings"
			class="hidden rounded-full hover:ring-2 hover:ring-over/30 lg:block"
			title="Settings"
			aria-label="Settings"
			onclick={(e) => openSection(e, 'settings')}
		>
			<Avatar class="size-8.5 text-xs" />
		</a>
	</div>

	<div class="absolute bottom-6 left-4.5 md:bottom-23 md:left-9">
		{#if settings.name.trim()}
			<p class="mb-1.5 text-sm text-soft md:text-base">{greeting}, {settings.name.trim()}</p>
		{/if}
		<h1 class="text-4xl font-bold tracking-tight md:text-5xl">Life Planner</h1>
		<p class="mt-3 flex gap-2.5 text-[13px] whitespace-nowrap md:gap-5 md:text-base">
			<span>Better Plans</span>·<span>Better Habits</span>·<span>A Bigger You</span>
		</p>
	</div>

	<p
		class="absolute right-8 bottom-8 hidden -rotate-9 text-center font-script text-white text-[32px] leading-none font-semibold text-shadow-lg/60 after:mt-1.5 after:ml-auto after:block after:h-0.5 after:w-18 after:rounded-full after:bg-purple md:block"
	>
		Discipline<br />today,<br />freedom<br />tomorrow.
	</p>
</header>
