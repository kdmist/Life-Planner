<script lang="ts">
	import { planner } from '#lib/store.svelte.ts';
</script>

<div class="pointer-events-none absolute inset-x-0 bottom-5 z-40 flex justify-center" role="status">
	{#if planner.toast}
		<div
			class="pointer-events-auto flex items-center gap-4 rounded-xl border border-line bg-[#1a2030] py-2 pr-2 pl-4 text-[13px] shadow-2xl shadow-black/70"
		>
			{planner.toast.message}
			{#if planner.toast.undo}
			<button
				class="rounded-md px-2.5 py-1 font-medium text-[#b3abff] hover:bg-white/8"
				onclick={planner.toast.undo}
			>
				Undo
			</button>
			{:else}
				<button
					class="rounded-md px-2.5 py-1 text-muted hover:bg-white/8 hover:text-white"
					onclick={() => (planner.toast = null)}
				>
					OK
				</button>
			{/if}
		</div>
	{/if}
</div>
