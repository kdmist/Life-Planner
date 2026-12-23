<script lang="ts">
	import Card from './Card.svelte';
	import MountainScene from './MountainScene.svelte';
	import OpenLink from './OpenLink.svelte';
	import { formatDay } from '#lib/dates.ts';
	import { openSection } from '#lib/open.ts';
	import { headline, moods } from '#lib/planner.ts';
	import { planner } from '#lib/store.svelte.ts';
</script>

<Card title="Journal" icon="book" id="journal" class="flex flex-col">
	<ul class="-mt-2 mb-auto divide-y divide-hairline">
		{#each planner.journal.slice(0, 3) as entry (entry.id)}
			<li>
				<a
					href="/journal"
					class="-mx-2 flex items-center gap-3 rounded-lg px-2 py-3 hover:bg-white/3 sm:gap-4"
					onclick={(e) => openSection(e, 'journal', { item: entry.id })}
				>
					<time class="w-11 shrink-0 text-xs text-soft sm:w-21" datetime={entry.date}>
						{formatDay(entry.date, { day: 'numeric', month: 'short', year: 'numeric' })}
					</time>
					<div class="size-11.5 shrink-0 overflow-hidden rounded-lg">
						<MountainScene palette={entry.mood ? moods[entry.mood].scene : 'violet'} />
					</div>
					<div class="min-w-0">
						<h3 class="truncate text-[13px] font-medium">{headline(entry)}</h3>
						{#if entry.title.trim()}
							<p class="mt-1 line-clamp-2 text-xs text-muted">{entry.text}</p>
						{/if}
					</div>
				</a>
			</li>
		{:else}
			<li class="py-3 text-[13px] text-muted">Nothing written yet. How was today?</li>
		{/each}
	</ul>

	{#snippet footer()}<OpenLink section="journal" label="Open journal" />{/snippet}
</Card>
