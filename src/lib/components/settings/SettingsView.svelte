<script lang="ts">
	import { PLANNER_GOOGLE_CLIENT_ID } from '$app/env/public';
	import Avatar from '../Avatar.svelte';
	import HuePicker from '../HuePicker.svelte';
	import Icon from '../Icon.svelte';
	import MountainScene from '../MountainScene.svelte';
	import SectionView from '../SectionView.svelte';
	import Segmented from '../Segmented.svelte';
	import Account from './Account.svelte';
	import Confirm from './Confirm.svelte';
	import { currencies, scenes, type Theme } from '#lib/planner.ts';
	import { planner } from '#lib/store.svelte.ts';
	import { dangerButton, field, fieldLabel, quietButton } from '#lib/ui.ts';

	let { onclose }: { onclose?: () => void } = $props();

	const settings = $derived(planner.data.settings);
	const skyNames = { dusk: 'Dusk', violet: 'Violet', night: 'Night', dawn: 'Dawn' };
	const themeOptions: { value: Theme; label: string }[] = [
		{ value: 'dark', label: 'Dark' },
		{ value: 'light', label: 'Light' },
		{ value: 'system', label: 'Same as device' }
	];

	let photoError = $state('');
	let confirming = $state<'sample' | 'clear' | 'sign-out' | 'delete' | null>(null);
	const questions = $derived({
		sample: {
			text: 'Replace everything in your planner with the demo data?',
			yes: 'Load demo data',
			run: () => planner.loadSample()
		},
		clear: {
			text: planner.account
				? 'Delete everything in your planner, on all your devices, and start empty?'
				: 'Delete everything in your planner and start empty?',
			yes: 'Clear everything',
			run: () => planner.clearAll()
		}
	});

	function exportData() {
		const link = document.createElement('a');
		link.href = URL.createObjectURL(
			new Blob([planner.exported()], { type: 'application/json' })
		);
		link.download = `life-planner-${planner.today}.json`;
		link.click();
		setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
	}

	/** Keeps a small square of the picture, so it fits in the browser's storage. */
	async function choosePhoto(e: Event & { currentTarget: HTMLInputElement }) {
		const input = e.currentTarget;
		const file = input.files?.[0];
		if (!file) return;
		photoError = '';
		try {
			const image = await createImageBitmap(file);
			const side = Math.min(image.width, image.height);
			const canvas = document.createElement('canvas');
			canvas.width = canvas.height = 192;
			canvas
				.getContext('2d')!
				.drawImage(
					image,
					(image.width - side) / 2, (image.height - side) / 2, side, side,
					0, 0, 192, 192
				);
			planner.data.settings.photo = canvas.toDataURL('image/webp', 0.85);
		} catch {
			photoError = 'That file could not be read as a picture. Try a JPG or PNG.';
		}
		input.value = '';
	}
</script>

{#snippet group(title: string)}
	<h3 class="mb-4 text-[15px] font-semibold">{title}</h3>
{/snippet}

<SectionView
	title="Settings"
	icon="settings"
	back={confirming ? () => (confirming = null) : undefined}
	{onclose}
>
	<div class="mx-auto max-w-140 divide-y divide-line px-4.5 *:py-7">
		{#if PLANNER_GOOGLE_CLIENT_ID}
			<section>
				{@render group('Account')}
				<Account
					bind:confirming={
						() => (confirming === 'sign-out' || confirming === 'delete' ? confirming : null),
						(question) => (confirming = question)
					}
				/>
			</section>
		{/if}

		<section>
			{@render group('You')}
			<div class="flex items-center gap-4">
				<Avatar class="size-16 text-xl" />
				<div class="flex flex-wrap gap-1">
					<label
						class="{quietButton} flex cursor-pointer items-center gap-2 has-focus-visible:outline-2 has-focus-visible:outline-purple"
					>
						<Icon name="camera" size={16} />{settings.photo ? 'Change photo' : 'Add a photo'}
						<input type="file" accept="image/*" class="sr-only" onchange={choosePhoto} />
					</label>
					{#if settings.photo}
						<button
							class={quietButton}
							onclick={() => (planner.data.settings.photo = undefined)}
						>
							Remove
						</button>
					{/if}
				</div>
			</div>
			{#if photoError}
				<p class="mt-2 text-xs text-danger" role="alert">{photoError}</p>
			{/if}
			<div class="mt-5 space-y-5">
				<div>
					<label class={fieldLabel} for="settings-name">Name</label>
					<input
						id="settings-name"
						class={field}
						bind:value={planner.data.settings.name}
						placeholder="Shown on your homepage"
						maxlength="40"
						autocomplete="off"
					/>
				</div>
				{#if !settings.photo}
					<HuePicker none bind:value={planner.data.settings.avatar} />
				{/if}
			</div>
		</section>

		<section>
			{@render group('Appearance')}
			<div class="max-w-90">
				<Segmented legend="Theme" options={themeOptions} bind:value={planner.data.settings.theme} />
			</div>
		</section>

		<section>
			{@render group('Homepage and calendar')}
			<fieldset>
				<legend class={fieldLabel}>Sky</legend>
				<div class="grid grid-cols-2 gap-3 @xl:grid-cols-4">
					{#each scenes as scene (scene)}
						<label
							class="cursor-pointer overflow-hidden rounded-xl border-2 border-line text-center text-xs text-soft has-checked:border-purple has-checked:text-ink has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-purple"
						>
							<input
								type="radio"
								class="sr-only"
								name="sky"
								value={scene}
								bind:group={planner.data.settings.sky}
							/>
							<span class="block h-16"><MountainScene palette={scene} /></span>
							<span class="block py-1.5">{skyNames[scene]}</span>
						</label>
					{/each}
				</div>
			</fieldset>
			<div class="mt-5 max-w-70">
				<Segmented
					legend="Weeks start on"
					options={[
						{ value: 0, label: 'Sunday' },
						{ value: 1, label: 'Monday' }
					]}
					bind:value={planner.data.settings.weekStart}
				/>
			</div>
		</section>

		<section>
			{@render group('Finances')}
			<div class="max-w-70">
				<label class={fieldLabel} for="settings-currency">Currency</label>
				<select id="settings-currency" class={field} bind:value={planner.data.settings.currency}>
					{#each currencies as code (code)}
						<option value={code}>{code}</option>
					{/each}
				</select>
			</div>
			<p class="mt-2 text-xs text-muted">Amounts you already logged keep their numbers.</p>
		</section>

		<section>
			{@render group('Your data')}
			<p class="text-[13px] text-soft">
				{planner.account
					? 'Everything is in your account, with a copy in this browser.'
					: 'Everything is kept in this browser, on this device.'}
				Your name, photo and other settings stay when you clear your planner.
			</p>
			{#if confirming === 'sample' || confirming === 'clear'}
				{const question = $derived(questions[confirming])}
				<Confirm
					text={question.text}
					yes={question.yes}
					onyes={() => {
						question.run();
						confirming = null;
					}}
					oncancel={() => (confirming = null)}
				/>
			{:else}
				<div class="mt-3 -ml-3 flex flex-wrap gap-1">
					<button class={quietButton} onclick={exportData}>Export my data</button>
					{#if !planner.account}
						<button class={quietButton} onclick={() => (confirming = 'sample')}>
							Load the demo data
						</button>
					{/if}
					<button class={dangerButton} onclick={() => (confirming = 'clear')}>
						<Icon name="trash" size={15} />Clear everything
					</button>
				</div>
			{/if}
		</section>
	</div>
</SectionView>
