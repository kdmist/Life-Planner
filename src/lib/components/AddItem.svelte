<script lang="ts">
	import { tick } from 'svelte';
	import Icon from './Icon.svelte';

	let { label, onadd }: { label: string; onadd: (text: string) => void } = $props();

	let open = $state(false);
	let text = $state('');
	let input = $state<HTMLInputElement>();

	async function show() {
		open = true;
		await tick();
		input?.focus();
	}

	function submit(e: SubmitEvent) {
		e.preventDefault();
		const value = text.trim();
		if (value) onadd(value);
		text = '';
		if (!value) open = false;
	}
</script>

{#if open}
	<form onsubmit={submit}>
		<input
			bind:this={input}
			bind:value={text}
			class="h-8.5 w-full rounded-md border border-line bg-canvas px-2.5 text-[13px] placeholder:text-muted"
			aria-label={label}
			placeholder="Type and press Enter"
			maxlength="60"
			onkeydown={(e) => e.key === 'Escape' && (open = false)}
			onblur={() => !text.trim() && (open = false)}
		/>
	</form>
{:else}
	<button
		class="flex h-8.5 items-center gap-2.5 rounded-md pr-2.5 pl-0.5 text-[13px] text-[#a9a4e8] hover:text-white"
		onclick={show}
	>
		<Icon name="plus" size={14} />{label}
	</button>
{/if}
