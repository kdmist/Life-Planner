<script lang="ts">
	import { onMount } from 'svelte';
	import Icon from '../Icon.svelte';
	import Confirm from './Confirm.svelte';
	import GoogleButton from './GoogleButton.svelte';
	import { goto } from '$app/navigation';
	import { planner } from '#lib/store.svelte.ts';
	import { sync } from '#lib/sync.svelte.ts';
	import { dangerButton, primaryButton, quietButton } from '#lib/ui.ts';

	let {
		confirming = $bindable()
	}: {
		/** The question that is open; the parent closes it with Escape */
		confirming: 'sign-out' | 'delete' | null;
	} = $props();

	let busy = $state(false);
	let error = $state('');
	let unsent = $state(0);
	/** The session is too old to delete the account with */
	let signInFirst = $state(false);
	let leaveOutDemo = $state(true);

	const account = $derived(planner.account);
	const own = $derived(account?.ask ? planner.browserItems() : []);
	/** Days a habit was done are not worth counting. */
	const count = $derived(own.filter((item) => item.kind !== 'habitDay').length);

	/** Runs one action at a time. */
	async function act(action: (actions: typeof import('#lib/account.ts')) => Promise<void>) {
		if (busy) return;
		busy = true;
		error = '';
		try {
			await action(await import('#lib/account.ts'));
		} catch {
			error = 'Something went wrong. Please try again.';
		}
		busy = false;
	}

	const signIn = (after?: 'delete') =>
		act(async ({ signIn }) => {
			error = await signIn(after);
		});

	const signOut = (force = false) =>
		act(async ({ signOut }) => {
			const result = await signOut(force);
			unsent = result.unsent ?? 0;
			confirming = unsent ? 'sign-out' : null;
			error = result.error ?? '';
		});

	const deleteAccount = () =>
		act(async ({ deleteAccount }) => {
			const result = await deleteAccount();
			signInFirst = !!result.again;
			if (!signInFirst) confirming = null;
			error = result.error ?? '';
		});

	// Back from Google
	onMount(() => {
		const query = new URLSearchParams(location.search);
		const after = ['signed-in', 'delete', 'failed'].find((name) => query.has(name));
		if (!after) return;
		goto('/settings', { replaceState: true });
		if (after === 'failed') error = 'You were not signed in. Nothing was changed.';
		else
			act(async ({ finishSignIn }) => {
				error = await finishSignIn();
				if (after === 'delete' && !error) confirming = 'delete';
			});
	});
</script>

{#if account}
	<div class="flex flex-wrap items-center gap-x-4 gap-y-3">
		<div class="mr-auto min-w-0 text-[13px]">
			<p class="truncate font-medium">{account.name}</p>
			<p class="truncate text-muted">{account.email}</p>
		</div>
		<button class={quietButton} disabled={busy} onclick={() => signOut()}>Sign out</button>
	</div>

	<p class="mt-3 flex items-center gap-2 text-[13px] text-soft" role="status">
		{#if sync.message}
			{sync.message}
		{:else}
			<span class="text-green"><Icon name="check" size={15} stroke={2.4} /></span>
			Your planner is on all devices where you sign in.
		{/if}
	</p>
	{#if sync.status === 'expired'}
		<div class="mt-3"><GoogleButton {busy} onclick={() => signIn()} /></div>
	{/if}

	{#if account.ask && count}
		<div class="mt-4 rounded-xl border border-purple/40 bg-purple/10 p-4">
			<p class="text-[13px]">
				Before you signed in, you added {count === 1 ? 'one thing' : `${count} things`} in this browser.
				Add {count === 1 ? 'it' : 'them'} to your account?
			</p>
			<label class="mt-3 flex cursor-pointer items-start gap-2.5 text-[13px] text-soft">
				<input type="checkbox" class="mt-0.5 size-4 accent-purple" bind:checked={leaveOutDemo} />
				Leave out the demo items, also the ones you changed
			</label>
			<div class="mt-3.5 flex gap-2">
				<button
					class={primaryButton}
					onclick={() => planner.addBrowserItems(leaveOutDemo ? 'add' : 'add-with-demo')}
				>
					Add to my account
				</button>
				<button class={quietButton} onclick={() => planner.addBrowserItems('leave')}>
					Leave {count === 1 ? 'it' : 'them'} out
				</button>
			</div>
		</div>
	{/if}

	{#if confirming === 'sign-out'}
		<Confirm
			text="{unsent === 1 ? 'One change has' : `${unsent} changes have`} not been sent to your account yet. If you sign out now, {unsent === 1 ? 'it is' : 'they are'} lost."
			yes="Sign out anyway"
			{busy}
			onyes={() => signOut(true)}
			oncancel={() => (confirming = null)}
		/>
	{:else if confirming === 'delete' && signInFirst}
		<div class="mt-4 rounded-xl border border-line p-4">
			<p class="mb-3 text-[13px]">
				To make sure it’s you, sign in again. Then you can delete your account.
			</p>
			<GoogleButton {busy} onclick={() => signIn('delete')} />
		</div>
	{:else if confirming === 'delete'}
		<Confirm
			text="Delete your account and everything in your planner, on all devices? This can’t be undone. You can export your data below first."
			yes="Delete my account"
			{busy}
			onyes={deleteAccount}
			oncancel={() => (confirming = null)}
		/>
	{:else}
		<button
			class="{dangerButton} mt-3 -ml-2.5"
			disabled={busy}
			onclick={() => {
				signInFirst = false;
				confirming = 'delete';
			}}
		>
			<Icon name="trash" size={15} />Delete my account
		</button>
	{/if}
{:else}
	<p class="mb-4 text-[13px] text-soft">
		Sign in to use your planner on all your devices. Without an account, it stays in this browser.
	</p>
	<GoogleButton {busy} onclick={() => signIn()} />
{/if}

{#if error}
	<p class="mt-3 text-xs text-[#ff8095]" role="alert">{error}</p>
{/if}
<p class="mt-4 text-xs text-muted">
	<a class="underline hover:text-white" href="/privacy">What we store, and who can see it</a>
</p>
