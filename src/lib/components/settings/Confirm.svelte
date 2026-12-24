<script lang="ts">
	import { quietButton } from '#lib/ui.ts';

	let {
		text,
		yes,
		no = 'Cancel',
		busy = false,
		onyes,
		oncancel
	}: {
		text: string;
		yes: string;
		no?: string;
		busy?: boolean;
		onyes: () => void;
		oncancel: () => void;
	} = $props();
</script>

<!-- type="button": this also sits inside forms, where a plain button would submit. -->
<div class="mt-4 rounded-xl border border-red/40 bg-red/10 p-4" role="alert">
	<p class="text-[13px]">{text}</p>
	<div class="mt-3 flex gap-2">
		<button
			type="button"
			class="h-9 rounded-lg bg-red px-3.5 text-[13px] font-medium text-white hover:bg-[#f0325c] disabled:opacity-60"
			disabled={busy}
			onclick={onyes}
		>
			{yes}
		</button>
		<button type="button" class={quietButton} onclick={oncancel}>{no}</button>
	</div>
</div>
