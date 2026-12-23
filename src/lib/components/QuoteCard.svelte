<script lang="ts">
	// x, y, rotation, scale of each leaf on the branch
	const leaves = [
		[150, 60, -50, 0.8],
		[168, 92, 28, 0.95],
		[140, 118, -62, 1.05],
		[160, 158, 34, 1.1],
		[128, 180, -58, 1.15],
		[150, 222, 40, 1.2]
	];
</script>

<figure
	class="relative flex min-h-60 flex-col justify-center overflow-hidden rounded-xl border border-line p-4.5"
>
	<svg
		class="absolute inset-0 size-full"
		viewBox="0 0 220 260" preserveAspectRatio="xMaxYMax slice" aria-hidden="true">
		<defs>
			<radialGradient id="quote-glow" cx="0.8" cy="0.45" r="0.7">
				<stop offset="0" stop-color="#3c5a2c" />
				<stop offset="1" stop-color="#0a0f0b" />
			</radialGradient>
			<linearGradient id="quote-leaf" x1="0" y1="1" x2="0" y2="0">
				<stop offset="0" stop-color="#1c3a1a" />
				<stop offset="1" stop-color="#7fae4e" />
			</linearGradient>
		</defs>
		<rect width="220" height="260" fill="url(#quote-glow)" />
		<path d="M136 262C146 200 162 130 158 40" fill="none" stroke="#35552a" stroke-width="3" />
		{#each leaves as [x, y, r, s] (y)}
			<g transform="translate({x} {y}) rotate({r}) scale({s})">
				<path d="M0 0C-17 -16 -15 -40 0 -58C15 -40 17 -16 0 0Z" fill="url(#quote-leaf)" />
				<path d="M0 0V-50" stroke="#b8d68a" stroke-opacity="0.35" />
			</g>
		{/each}
	</svg>
	<div class="absolute inset-0 bg-linear-to-r from-canvas/85 from-30% to-canvas/20"></div>
	<span class="relative h-8 font-serif text-6xl leading-none font-bold text-soft" aria-hidden="true">
		“
	</span>
	<blockquote class="relative text-[17px] leading-normal font-medium">
		Discipline<br />is the bridge<br />between goals<br />and achievement.
	</blockquote>
	<figcaption class="relative mt-3.5 text-[13px]">— Jim Rohn</figcaption>
</figure>
