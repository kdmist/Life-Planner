<script lang="ts">
	import { planner } from '#lib/store.svelte.ts';
</script>

<div class="pointer-events-none absolute inset-x-0 bottom-5 z-40 flex justify-center" role="status">
	{#if planner.toast}
		<div
			class="pointer-events-auto flex items-center gap-4 rounded-xl border border-line bg-raised py-2 pr-2 pl-4 text-[13px] shadow-2xl shadow-black/70"
		>
			{planner.toast.message}
			{#if planner.toast.undo}
			<button
				class="rounded-md px-2.5 py-1 font-medium text-accent hover:bg-over/8"
				onclick={planner.toast.undo}
			>
				Undo
			</button>
			{:else}
				<button
					class="rounded-md px-2.5 py-1 text-muted hover:bg-over/8 hover:text-ink"
					onclick={() => (planner.toast = null)}
				>
					OK
				</button>
			{/if}
		</div>
	{/if}
</div>
