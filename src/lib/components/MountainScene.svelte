<script lang="ts">
	// A hand-drawn SVG landscape used instead of stock photos.
	let {
		palette = 'dusk',
		hiker = false
	}: { palette?: 'dusk' | 'dawn' | 'violet' | 'night'; hiker?: boolean } = $props();

	const skies = {
		dusk: ['#070a16', '#18203d', '#3e3552', '#b8633a', '#f2a65a'],
		dawn: ['#1b1e33', '#3a3b5e', '#8a5a6a', '#e08a5a', '#ffd08a'],
		violet: ['#0c0a1e', '#241c4a', '#4b3577', '#8b5aa6', '#d99acb'],
		night: ['#05070f', '#0d1430', '#1b2550', '#33416f', '#5b6a95'],
	} as const;

	const stars = [
		[60, 30, 1], [140, 70, 0.8], [230, 22, 1.2], [320, 55, 0.7], [410, 18, 1], [500, 64, 0.8],
		[585, 28, 1.1], [690, 48, 0.7], [780, 16, 1], [870, 60, 0.9], [960, 26, 1.2], [1050, 52, 0.8], [1140, 20, 1],
	];

	const id = $props.id();
	const s = $derived(skies[palette]);
</script>

<svg class="size-full" viewBox="0 0 1200 420" preserveAspectRatio={hiker ? 'xMaxYMid slice' : 'xMidYMid slice'} aria-hidden="true">
	<defs>
		<linearGradient id="{id}-g" x1="0" y1="0" x2="0" y2="1">
			<stop offset="0" stop-color={s[0]} />
			<stop offset="0.35" stop-color={s[1]} />
			<stop offset="0.58" stop-color={s[2]} />
			<stop offset="0.74" stop-color={s[3]} />
			<stop offset="0.86" stop-color={s[4]} />
		</linearGradient>
		<radialGradient id="{id}-sun" cx="0.62" cy="0.72" r="0.45">
			<stop offset="0" stop-color={s[4]} stop-opacity="0.85" />
			<stop offset="1" stop-color={s[4]} stop-opacity="0" />
		</radialGradient>
		<filter id="{id}-blur" x="-10%" y="-50%" width="120%" height="200%">
			<feGaussianBlur stdDeviation="14" />
		</filter>
	</defs>

	<rect width="1200" height="420" fill="url(#{id}-g)" />
	<rect width="1200" height="420" fill="url(#{id}-sun)" />
	{#each stars as [x, y, r] (x)}
		<circle cx={x} cy={y} {r} fill="#fff" opacity="0.55" />
	{/each}

	<!-- far range -->
	<path
		d="M0 300 L80 252 L150 280 L230 205 L300 258 L380 186 L450 238 L520 198 L600 250 L680 212 L760 268 L840 226 L920 258 L1000 210 L1080 248 L1200 214 V420 H0Z"
		fill="#3b3552"
		opacity="0.55"
	/>
	<!-- mid range -->
	<path
		d="M0 338 L100 298 L190 330 L280 288 L360 322 L470 278 L560 330 L660 298 L760 338 L860 306 L960 344 L1060 318 L1200 338 V420 H0Z"
		fill="#1d1d31"
		opacity="0.9"
	/>
	<!-- fog -->
	<g filter="url(#{id}-blur)" opacity="0.5">
		<ellipse cx="260" cy="350" rx="320" ry="26" fill="#d8d6e6" />
		<ellipse cx="760" cy="362" rx="360" ry="24" fill="#d8d6e6" opacity="0.8" />
	</g>
	<!-- foreground cliff -->
	<path
		d="M720 420 L780 352 L840 304 L880 276 L906 262 L956 262 L990 282 L1040 322 L1110 352 L1200 370 V420Z"
		fill="#08090f"
	/>
	<path d="M0 420 L0 384 L120 372 L260 392 L380 384 L520 404 L640 398 L720 420Z" fill="#0b0c14" />

	{#if hiker}
			<g fill="#05060b" stroke="#05060b" stroke-linecap="round" stroke-linejoin="round">
			<circle cx="932" cy="177" r="6.5" stroke="none" />
			<path d="M925 173q7 -8 14 0z" stroke-width="2" />
			<path d="M925 188q7 -4 13 0l2 34h-16z" stroke-width="2" />
			<rect x="911" y="184" width="15" height="29" rx="5" stroke="none" />
			<path d="M937 190l7 14 5 11" fill="none" stroke-width="5" />
			<path d="M928 220l-3 21 -5 23M936 220l5 20 2 24" fill="none" stroke-width="7" />
			<path d="M950 208l5 56" fill="none" stroke-width="1.8" />
		</g>
	{/if}
</svg>
